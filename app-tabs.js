"use strict";

/* ===== ai-paste.js ===== */

// ============================
// NHẬP SÁCH TỪ AI CHAT (GEMINI / CHATGPT) — KHÔNG CẦN API KEY, 0 LỖI 429, ĐỌC FULL THÔNG TIN
// ============================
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

  // 3. Khớp gần đúng (chứa nhau hoặc bỏ 's' cuối)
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

function stripPublisherPrefix(raw) {
  const clean = String(raw || "").trim().replace(/\s+/g, " ");
  if (!clean) return "";
  return clean.replace(/^(?:nhà\s+xuất\s+bản|nha\s+xuat\s+ban|nxb)\.?\s+/i, "").trim() || clean;
}

function buildAiChatPrompt(includeLibrary = true) {
  const cats = getBookCategories();
  const pubs = [];
  const seenPubs = new Set();
  getAllPublishers().forEach((p) => {
    const cleanP = stripPublisherPrefix(p) || p;
    const k = normVN(cleanP);
    if (!k || seenPubs.has(k)) return;
    seenPubs.add(k);
    pubs.push(cleanP);
  });
  const dists = getAllDistributors();
  const libTitles = includeLibrary
    ? (state.series || []).map((s) => {
        const al = (s.aliases || "").trim();
        return al ? `${s.title} (${al})` : s.title;
      })
    : [];

  const libBlock = libTitles.length
    ? `\nDANH SÁCH CÁC BỘ ĐANG CÓ SẴN TRONG TỦ CỦA TÔI (nếu sách/truyện trong ảnh thuộc bộ nào dưới đây, BẮT BUỘC ghi ĐÚNG Y HỆT tên bộ đó vào trường "title"):\n- ${libTitles.join("\n- ")}\n`
    : "";

  return `Bạn là trợ lý nhập liệu cho ứng dụng quản lý Tủ Sách cá nhân tại Việt Nam.
Hãy đọc toàn bộ truyện tranh (manga/manhwa/manhua/comic), light novel và sách có trong ảnh tôi gửi (kể cả ảnh chụp cả tầng kệ đứng, chồng sách xếp ngang, chữ bị lộn ngược 180°, bìa trước/sau, ảnh chụp đơn hàng hoặc danh sách văn bản) và trích xuất ĐẦY ĐỦ thông tin chuẩn xác nhất.

QUY TẮC ĐỌC & BỔ SUNG THÔNG TIN:
1. "title": Tên bộ truyện / tên sách chuẩn tiếng Việt (loại bỏ số tập, chữ "Tập X", "Bản đặc biệt", "Tái bản"). Nếu trùng bộ đang có trong tủ bên dưới thì BẮT BUỘC giữ nguyên tên trong tủ.
2. "author": Tên tác giả. Nếu ảnh bị mờ/che nhưng bạn biết chắc chắn tác giả của tác phẩm đó, hãy tự điền chuẩn xác.
3. "publisher": Nhà xuất bản — TUYỆT ĐỐI KHÔNG ghi tiền tố "NXB" hay "Nhà xuất bản", chỉ ghi tên ngắn gọn (VD: "Hội Nhà Văn", "Văn Học", "Hà Nội", "Thế Giới", "Dân Trí", "Thanh Niên", "Lao Động", "Kim Đồng", "Trẻ", "Tự xuất bản"). Lưu ý: Nhã Nam, IPM, Skybooks, Amak, First News, Thái Hà... là nhà phát hành (ghi vào "distributor"), không phải NXB. Ưu tiên khớp: ${pubs.join(" | ")} (logo KĐ = Kim Đồng, mặt trời/Trẻ = Trẻ).
4. "distributor": Nhà phát hành / công ty sách (${dists.length ? `ưu tiên khớp: ${dists.join(" | ")} hoặc ` : ""}tên công ty sách như Nhã Nam, IPM, Skybooks, Wings Books, Amak, Hikari, Tsuki, First News, Thái Hà, AZ Việt Nam...). Nếu NXB tự phát hành (Kim Đồng, Trẻ) hoặc không rõ thì để "".
5. "category": BẮT BUỘC chọn CHÍNH XÁC 1 ngăn kệ trong danh sách: ${cats.join(" | ")}.
6. "status": "Đang theo" | "Đã full" | "Tạm ngưng" (sách lẻ 1 tập hoặc bộ đã gom trọn bộ thì để "Đã full").
7. "totalVolumes": Tổng số tập trọn bộ nếu biết (sách lẻ 1 tập để 1; chưa rõ hoặc đang phát hành dài kỳ để 0).
8. "section": Phiên bản / Mục trong bộ: "Bản thường" | "Limited" | "Boxset" | "Light Novel" | "Artbook" | "Bìa cứng" | "Tái bản".
9. "volumes": Các tập có trong ảnh/danh sách.
   - Gom các cuốn cùng 1 bộ + cùng phiên bản thành 1 phần tử.
   - Ghi dạng chuỗi gọn: "1" (1 tập), "1-12" (liên tiếp), hoặc "1-5, 7, 9-11" (nếu thiếu tập giữa / có tập 0 hoặc .5).
   - Nếu từng tập trong cùng bộ có giá/tiêu đề/ghi chú riêng biệt, có thể ghi mảng object: [{"number":1,"title":"","coverPrice":45000,"paidPrice":38000,"note":""}].
10. "coverPrice": Giá bìa / 1 tập (VNĐ, số nguyên VD 45000). Nếu không thấy và không chắc thì để 0.
11. "paidPrice": Thực chi / 1 tập (VNĐ, số nguyên) nếu tôi có nhắn giá mua / chụp đơn hàng; không có thì để 0.
12. "date": Ngày mua dạng "YYYY-MM-DD" nếu có thông tin; không có để "".
13. "note": Ghi chú ngắn gọn nếu thấy (obi, bọc sách, bản in đặc biệt, tình trạng...); không có để "".
14. "gifts": Mảng tên quà kèm nếu thấy (VD: ["Standee acrylic", "Bookmark PVC"]); không có để [].
${libBlock}
CHỈ TRẢ VỀ ĐÚNG 1 KHỐI MÃ JSON DUY NHẤT (nằm trong \`\`\`json ... \`\`\`), KHÔNG giải thích dài dòng:
\`\`\`json
{
  "items": [
    {
      "title": "Tên bộ truyện hoặc tên sách",
      "author": "Tên tác giả",
      "publisher": "Kim Đồng",
      "distributor": "",
      "category": "${cats[0]}",
      "status": "Đang theo",
      "totalVolumes": 0,
      "section": "Bản thường",
      "volumes": "1-3",
      "coverPrice": 45000,
      "paidPrice": 0,
      "date": "",
      "note": "",
      "gifts": []
    }
  ]
}
\`\`\``;
}

function cleanJsonString(str) {
  return String(str || "")
    .replace(/^\uFEFF/, "")
    .replace(/,\s*([}\]])/g, "$1")
    .trim();
}

function extractJsonFromText(rawText) {
  const src = String(rawText || "").trim();
  if (!src) throw new Error("Chưa có dữ liệu JSON để đọc.");

  // 1. Ưu tiên lấy các khối ```json ... ``` hoặc ``` ... ``` (lấy khối hợp lệ cuối cùng nếu AI có giải thích ví dụ ở trên)
  const fenceMatches = [...src.matchAll(/```(?:json)?\s*([\s\S]*?)```/gi)];
  for (let i = fenceMatches.length - 1; i >= 0; i--) {
    try {
      return JSON.parse(cleanJsonString(fenceMatches[i][1]));
    } catch {}
  }

  // 2. Thử parse trực tiếp toàn bộ chuỗi
  const cleaned = cleanJsonString(src.replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/i, ""));
  try {
    return JSON.parse(cleaned);
  } catch {}

  // 3. Cắt từ dấu { hoặc [ đầu tiên tới dấu } hoặc ] cuối cùng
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
    try {
      return JSON.parse(cleanJsonString(cleaned.slice(start, end + 1)));
    } catch {}
  }

  // 4. Cứu hộ mảng JSON bị cắt cụt ở cuối
  const arrIdx = cleaned.indexOf("[");
  if (arrIdx !== -1) {
    const recovered = [];
    let depth = 0;
    let inStr = false;
    let escNext = false;
    let objStart = -1;
    for (let i = arrIdx + 1; i < cleaned.length; i++) {
      const ch = cleaned[i];
      if (inStr) {
        if (escNext) escNext = false;
        else if (ch === "\\") escNext = true;
        else if (ch === '"') inStr = false;
        continue;
      }
      if (ch === '"') { inStr = true; continue; }
      if (ch === "{") {
        if (depth === 0) objStart = i;
        depth++;
      } else if (ch === "}") {
        depth--;
        if (depth === 0 && objStart !== -1) {
          try {
            recovered.push(JSON.parse(cleanJsonString(cleaned.slice(objStart, i + 1))));
          } catch {}
          objStart = -1;
        }
      }
    }
    if (recovered.length) return { items: recovered };
  }

  throw new Error("Không tìm thấy khối JSON hợp lệ. Hãy copy đúng đoạn JSON từ AI chat nhé.");
}

function parseVolumesSpec(spec) {
  const nums = [];
  const seen = new Set();
  const pushNum = (val) => {
    const n = Number(val);
    if (!Number.isFinite(n) || n < 0 || n > 9999) return;
    if (seen.has(n) || nums.length >= 200) return;
    seen.add(n);
    nums.push(n);
  };

  if (Array.isArray(spec)) {
    spec.forEach((el) => {
      if (typeof el === "number" || typeof el === "string") {
        parseVolumesSpec(String(el)).forEach(pushNum);
      } else if (el && typeof el === "object") {
        pushNum(el.number ?? el.vol ?? el.volumeNumber ?? 1);
      }
    });
  } else if (typeof spec === "number") {
    pushNum(spec);
  } else if (typeof spec === "string") {
    const tokens = spec
      .replace(/tập|tap|vol\.?|#|quyển/gi, " ")
      .split(/[,;|\n]+/)
      .map((s) => s.trim())
      .filter(Boolean);
    for (const tk of tokens) {
      const rangeM = tk.match(/^(\d+(?:\.\d+)?)\s*[-–~→đến]+\s*(\d+(?:\.\d+)?)$/i);
      if (rangeM) {
        const a = Number(rangeM[1]);
        const b = Number(rangeM[2]);
        if (Number.isFinite(a) && Number.isFinite(b) && b >= a && b - a <= 200) {
          if (Number.isInteger(a) && Number.isInteger(b)) {
            for (let n = a; n <= b; n++) pushNum(n);
          } else {
            pushNum(a);
            pushNum(b);
          }
        }
      } else {
        const singleM = tk.match(/(\d+(?:\.\d+)?)/);
        if (singleM) pushNum(Number(singleM[1]));
      }
    }
  }

  nums.sort((a, b) => a - b);
  return nums.length ? nums : [1];
}

function formatVolumesSpec(nums) {
  const arr = [...new Set((nums || []).map(Number).filter((n) => Number.isFinite(n)))].sort((a, b) => a - b);
  if (!arr.length) return "1";
  const parts = [];
  let i = 0;
  while (i < arr.length) {
    let j = i;
    while (
      j + 1 < arr.length &&
      Number.isInteger(arr[j]) &&
      Number.isInteger(arr[j + 1]) &&
      arr[j + 1] === arr[j] + 1
    ) {
      j++;
    }
    if (j - i >= 2) {
      parts.push(`${arr[i]}-${arr[j]}`);
    } else if (j - i === 1) {
      parts.push(`${arr[i]}, ${arr[j]}`);
    } else {
      parts.push(String(arr[i]));
    }
    i = j + 1;
  }
  return parts.join(", ");
}

function parseMoneyVal(v) {
  if (typeof v === "number" && Number.isFinite(v)) return Math.max(0, Math.round(v));
  const raw = String(v || "").trim().toLowerCase();
  if (!raw) return 0;
  const kMatch = raw.match(/^(\d+(?:[.,]\d+)?)\s*k$/);
  if (kMatch) return Math.round(Number(kMatch[1].replace(",", ".")) * 1000);
  const digits = raw.replace(/[^\d]/g, "");
  return digits ? Math.max(0, Number(digits)) : 0;
}

function normalizeStatusVal(raw) {
  const low = normVN(raw || "");
  if (/full|hoan thanh|het|du bo|complete/.test(low)) return "Đã full";
  if (/ngung|drop|tam/.test(low)) return "Tạm ngưng";
  return "Đang theo";
}

function parseAiChatPayload(rawText) {
  const data = extractJsonFromText(rawText);
  let rawList = [];
  if (Array.isArray(data)) rawList = data;
  else if (Array.isArray(data?.items)) rawList = data.items;
  else if (Array.isArray(data?.books)) rawList = data.books;
  else if (Array.isArray(data?.series)) rawList = data.series;
  else if (Array.isArray(data?.data)) rawList = data.data;
  else if (data && typeof data === "object" && (data.title || data.seriesTitle || data.name)) rawList = [data];

  if (!rawList.length) {
    throw new Error("Khối JSON chưa có cuốn sách/truyện nào trong mảng items.");
  }

  const parsed = [];
  for (const it of rawList) {
    if (!it || typeof it !== "object") continue;
    const rawTitle = String(it.title || it.seriesTitle || it.name || "").trim();
    if (!rawTitle) continue;

    const matchedS = findMatchingSeriesByTitle(rawTitle);
    const title = matchedS ? matchedS.title : rawTitle;
    const author = String(it.author || matchedS?.author || "").trim();
    const cleanPub = stripPublisherPrefix(it.publisher);
    const publisher = findCanonicalPublisher(cleanPub || matchedS?.publisher || getSafeDefaultPublisher());
    const distributor = findCanonicalDistributor(it.distributor || matchedS?.distributor || "");
    const category = normalizeBookCategory(it.category, matchedS?.category || "Truyện");
    const section = String(it.section || it.editionHint || it.edition || "Bản thường").trim() || "Bản thường";
    const coverPrice = parseMoneyVal(it.coverPrice ?? it.price ?? 0);
    const paidPrice = parseMoneyVal(it.paidPrice ?? 0);
    const totalVolumes = Math.max(0, Math.round(Number(it.totalVolumes) || 0));
    const dateStr = /^\d{4}-\d{2}-\d{2}$/.test(String(it.date || "").trim()) ? String(it.date).trim() : "";
    const note = String(it.note || "").trim();

    // Tách danh sách tập + chi tiết từng tập nếu AI trả mảng object
    const volDetails = new Map();
    let volNums = [];
    if (Array.isArray(it.volumes) && it.volumes.length && typeof it.volumes[0] === "object") {
      it.volumes.forEach((vObj) => {
        const n = Number(vObj?.number ?? vObj?.vol ?? vObj?.volumeNumber);
        if (!Number.isFinite(n)) return;
        volNums.push(n);
        volDetails.set(n, {
          title: String(vObj.title || "").trim(),
          coverPrice: parseMoneyVal(vObj.coverPrice ?? vObj.price ?? 0),
          paidPrice: parseMoneyVal(vObj.paidPrice ?? 0),
          date: /^\d{4}-\d{2}-\d{2}$/.test(String(vObj.date || "").trim()) ? String(vObj.date).trim() : "",
          note: String(vObj.note || "").trim(),
        });
      });
      volNums = [...new Set(volNums)].sort((a, b) => a - b);
    } else if (it.volumes !== undefined && it.volumes !== null && String(it.volumes).trim() !== "") {
      volNums = parseVolumesSpec(it.volumes);
    } else if (it.fromVol !== undefined || it.toVol !== undefined) {
      const f = Math.max(0, Number(it.fromVol) || 1);
      const t = Math.max(f, Number(it.toVol) || f);
      volNums = parseVolumesSpec(f === t ? String(f) : `${f}-${t}`);
    } else if (it.volumeNumber !== undefined) {
      volNums = parseVolumesSpec(it.volumeNumber);
    } else {
      volNums = [1];
    }

    const status = it.status
      ? normalizeStatusVal(it.status)
      : matchedS?.status || (totalVolumes === 1 && volNums.length === 1 ? "Đã full" : "Đang theo");

    const gifts = Array.isArray(it.gifts)
      ? it.gifts.map((g) => String(g || "").trim()).filter(Boolean)
      : typeof it.gifts === "string" && it.gifts.trim()
      ? it.gifts.split(/[,;]+/).map((g) => g.trim()).filter(Boolean)
      : [];

    parsed.push({
      title,
      author,
      publisher,
      distributor,
      category,
      status,
      totalVolumes: totalVolumes || matchedS?.totalVolumes || 0,
      section,
      volNums,
      volSpec: formatVolumesSpec(volNums),
      volDetails,
      coverPrice,
      paidPrice,
      date: dateStr,
      note,
      gifts,
      matchedSeriesId: matchedS ? matchedS.id : "",
    });
  }

  if (!parsed.length) {
    throw new Error("Không tìm thấy đầu sách/truyện hợp lệ nào trong JSON.");
  }
  return parsed;
}

function copyTextToClipboard(text) {
  if (navigator.clipboard && navigator.clipboard.writeText) {
    return navigator.clipboard.writeText(text).catch(() => fallbackCopyText(text));
  }
  return Promise.resolve(fallbackCopyText(text));
}

function fallbackCopyText(text) {
  const ta = document.createElement("textarea");
  ta.value = text;
  ta.style.position = "fixed";
  ta.style.opacity = "0";
  document.body.appendChild(ta);
  ta.focus();
  ta.select();
  try { document.execCommand("copy"); } catch {}
  ta.remove();
}

function openAiPasteModal(initialText = "") {
  const libCount = (state.series || []).length;

  const html = `
    <div class="form-grid">
      <div class="quick-box">
        <div class="quick-box-head">
          <span class="quick-box-title">Bước 1 · Copy Prompt gửi cho AI Chat</span>
        </div>
        <div class="small-muted" style="margin-bottom:8px;">
          Gửi Prompt này kèm ảnh kệ, ảnh bìa hoặc danh sách cho <strong>Gemini / ChatGPT</strong> → AI đọc đầy đủ tên bộ, tác giả, NXB, nhà phát hành, ngăn kệ, số tập, giá bìa & quà kèm.
        </div>
        ${
          libCount
            ? `<label class="check-inline" style="margin-bottom:8px;">
                 <input type="checkbox" id="aiPromptIncLibChk" checked />
                 <span>Kèm danh sách ${libCount} bộ đang có trong tủ để AI tự khớp đúng tên</span>
               </label>`
            : ""
        }
        <button type="button" class="btn btn-primary" id="aiCopyPromptBtn" style="width:100%;">
          Copy Prompt chuẩn cho AI
        </button>
        <details style="margin-top:8px;">
          <summary class="small-muted" style="cursor:pointer; font-size:11.5px;">Xem trước nội dung Prompt</summary>
          <pre class="ai-prompt-pre mono" id="aiPromptPreview"></pre>
        </details>
      </div>

      <div class="quick-box">
        <div class="quick-box-head">
          <span class="quick-box-title">Bước 2 · Dán kết quả JSON từ AI</span>
          <div style="display:flex; gap:5px;">
            <button type="button" class="btn btn-sm" id="aiPasteClipBtn" style="height:26px; font-size:11.5px;">Dán nhanh</button>
            <button type="button" class="btn btn-sm" id="aiClearTextBtn" style="height:26px; font-size:11.5px;">Xoá</button>
          </div>
        </div>
        <textarea id="aiJsonInput" class="bulk-textarea" placeholder='Dán toàn bộ tin nhắn hoặc khối JSON mà Gemini / ChatGPT vừa trả về vào đây...' style="min-height:150px;">${esc(initialText)}</textarea>
      </div>

      <div class="qc-status-box" id="aiPasteStatusBox" style="display:none;"></div>

      <div class="modal-actions" style="justify-content:space-between;">
        <button type="button" class="btn btn-sm" id="aiPasteCloseBtn">Đóng</button>
        <button type="button" class="btn btn-sm btn-primary" id="aiParseNextBtn" disabled>Xem trước & Nhập vào Tủ →</button>
      </div>
    </div>`;

  openModal("Dán từ AI Chat", html, (body) => {
    const incLibChk = body.querySelector("#aiPromptIncLibChk");
    const promptPre = body.querySelector("#aiPromptPreview");
    const copyBtn = body.querySelector("#aiCopyPromptBtn");
    const jsonIn = body.querySelector("#aiJsonInput");
    const statusBox = body.querySelector("#aiPasteStatusBox");
    const nextBtn = body.querySelector("#aiParseNextBtn");

    let latestParsed = null;

    const getCurPrompt = () => buildAiChatPrompt(Boolean(!incLibChk || incLibChk.checked));
    const syncPromptPreview = () => {
      if (promptPre) promptPre.textContent = getCurPrompt();
    };
    syncPromptPreview();
    if (incLibChk) incLibChk.addEventListener("change", syncPromptPreview);

    copyBtn.addEventListener("click", async () => {
      await copyTextToClipboard(getCurPrompt());
      SFX.success();
      const oldTxt = copyBtn.textContent;
      copyBtn.textContent = "✓ Đã copy Prompt — dán vào Gemini / ChatGPT!";
      showToast("Đã copy Prompt chuẩn! Gửi kèm ảnh sách cho AI nhé.");
      setTimeout(() => {
        if (copyBtn.isConnected) copyBtn.textContent = oldTxt;
      }, 2200);
    });

    const validateLive = () => {
      const raw = (jsonIn.value || "").trim();
      if (!raw) {
        latestParsed = null;
        statusBox.style.display = "none";
        nextBtn.disabled = true;
        return;
      }
      try {
        const items = parseAiChatPayload(raw);
        latestParsed = items;
        const totalVols = items.reduce((acc, it) => acc + it.volNums.length, 0);
        const matched = items.filter((it) => it.matchedSeriesId).length;
        statusBox.className = "qc-status-box ok";
        statusBox.innerHTML = `Nhận diện chuẩn <strong>${items.length} bộ</strong> (${totalVols} tập)${
          matched ? ` · Khớp sẵn <strong>${matched}</strong> bộ trong tủ` : ""
        }. Bấm <strong>Xem trước & Nhập</strong> để kiểm tra!`;
        statusBox.style.display = "block";
        nextBtn.disabled = false;
      } catch (err) {
        latestParsed = null;
        statusBox.className = "qc-status-box err";
        statusBox.textContent = err?.message || "JSON chưa hợp lệ.";
        statusBox.style.display = "block";
        nextBtn.disabled = true;
      }
    };

    jsonIn.addEventListener("input", validateLive);
    if (initialText) validateLive();

    body.querySelector("#aiPasteClipBtn").addEventListener("click", async () => {
      try {
        if (!navigator.clipboard || !navigator.clipboard.readText) {
          showToast("Hãy nhấn giữ vào ô bên dưới rồi chọn Dán (Paste) nhé.");
          jsonIn.focus();
          return;
        }
        const clip = await navigator.clipboard.readText();
        if (!clip || !clip.trim()) {
          SFX.error();
          showToast("Khay nhớ tạm đang trống.");
          return;
        }
        jsonIn.value = clip;
        validateLive();
        if (latestParsed) SFX.pop();
        else SFX.error();
      } catch {
        showToast("Trình duyệt chặn đọc tự động — nhấn giữ vào ô rồi chọn Dán nhé.");
        jsonIn.focus();
      }
    });

    body.querySelector("#aiClearTextBtn").addEventListener("click", () => {
      jsonIn.value = "";
      validateLive();
      jsonIn.focus();
    });

    body.querySelector("#aiPasteCloseBtn").addEventListener("click", requestCloseModal);

    nextBtn.addEventListener("click", () => {
      validateLive();
      if (!latestParsed || !latestParsed.length) {
        SFX.error();
        return;
      }
      SFX.openBook();
      openAiPasteConfirmModal(latestParsed, jsonIn.value);
    });
  });
}

// Alias giữ tương thích nếu có chỗ nào gọi tên cũ
function openQuickCoverModal() {
  openAiPasteModal();
}

function openAiPasteConfirmModal(items, rawSourceText = "") {
  const last = { ...DEFAULT_STATE.lastEntry, ...(state.lastEntry || {}) };
  const validPubs = getAllPublishers();
  const validDists = getAllDistributors();
  const validCats = getBookCategories();

  items.forEach((it) => {
    if (it.publisher && !validPubs.some((p) => normVN(p) === normVN(it.publisher))) {
      validPubs.splice(validPubs.length - 1, 0, it.publisher);
    }
    if (it.distributor && !validDists.some((d) => normVN(d) === normVN(it.distributor))) {
      validDists.push(it.distributor);
    }
  });

  const matchedCount = items.filter((x) => x.matchedSeriesId).length;
  const newCount = items.length - matchedCount;
  const totalVolsEst = items.reduce((a, x) => a + x.volNums.length, 0);
  const totalGiftsFound = items.reduce((a, x) => a + (x.gifts?.length || 0), 0);

  const seriesOptsHtml = (selectedId) =>
    `<option value="__new__" ${!selectedId ? "selected" : ""}>+ Tạo bộ mới</option>` +
    state.series
      .map((s) => `<option value="${esc(s.id)}" ${s.id === selectedId ? "selected" : ""}>Khớp: ${esc(s.title)}</option>`)
      .join("");

  const html = `
    <form id="aiPasteConfirmForm" class="form-grid">
      <div class="qc-status-box ok">
        Sẵn sàng nhập <strong>${items.length} bộ</strong> (${totalVolsEst} tập) · Khớp tủ <strong>${matchedCount}</strong> · Bộ mới <strong>${newCount}</strong>${
          totalGiftsFound ? ` · Kèm <strong>${totalGiftsFound}</strong> quà` : ""
        }. Chỉnh nhanh thông tin bên dưới nếu cần:
      </div>

      <div class="qc-batch-list">
        ${items
          .map((it, i) => {
            const badge = it.matchedSeriesId
              ? `<span class="tag tag-forest">Khớp tủ</span>`
              : `<span class="tag tag-amber">Bộ mới</span>`;
            const defPrice = it.coverPrice > 0 ? it.coverPrice : "";
            const defPaid = it.paidPrice > 0 ? it.paidPrice : "";
            return `
              <div class="qc-batch-row">
                <input type="checkbox" name="pick_${i}" checked style="margin-top:4px;" />
                <div style="min-width:0; display:flex; flex-direction:column; gap:5px;">
                  <div style="display:flex; gap:5px; align-items:center;">
                    <select name="ser_${i}" data-aiser-idx="${i}" class="qc-mini-in" style="flex:1;">
                      ${seriesOptsHtml(it.matchedSeriesId)}
                    </select>
                    ${badge}
                  </div>
                  <input type="text" name="title_${i}" id="aititle_${i}" value="${esc(it.title)}" placeholder="Tên bộ truyện / đầu sách *" class="qc-mini-in" style="font-weight:600; background:var(--surface) !important;" />
                  <div class="qc-mini-grid">
                    <input type="text" name="author_${i}" id="aiauthor_${i}" value="${esc(it.author)}" placeholder="Tác giả..." class="qc-mini-in" />
                    <input type="text" name="sec_${i}" id="aisec_${i}" value="${esc(it.section)}" placeholder="Mục (Bản thường...)" class="qc-mini-in" />
                  </div>
                  <div class="qc-mini-grid">
                    <select name="pub_${i}" id="aipub_${i}" class="qc-mini-in">
                      ${validPubs.map((p) => `<option value="${esc(p)}" ${normVN(it.publisher) === normVN(p) ? "selected" : ""}>${esc(p)}</option>`).join("")}
                    </select>
                    <select name="dist_${i}" id="aidist_${i}" class="qc-mini-in">
                      <option value="">NPH: Không / Tự PH</option>
                      ${validDists.map((d) => `<option value="${esc(d)}" ${it.distributor && normVN(it.distributor) === normVN(d) ? "selected" : ""}>NPH: ${esc(d)}</option>`).join("")}
                    </select>
                  </div>
                  <div class="qc-mini-grid">
                    <select name="cat_${i}" id="aicat_${i}" class="qc-mini-in">
                      ${validCats.map((c) => `<option value="${esc(c)}" ${normVN(it.category) === normVN(c) ? "selected" : ""}>${esc(c)}</option>`).join("")}
                    </select>
                    <select name="status_${i}" id="aistatus_${i}" class="qc-mini-in">
                      ${["Đang theo", "Đã full", "Tạm ngưng"].map((st) => `<option value="${st}" ${it.status === st ? "selected" : ""}>${st}</option>`).join("")}
                    </select>
                  </div>
                  <div class="qc-mini-grid">
                    <div style="display:flex; align-items:center; gap:4px;">
                      <span class="small-muted" style="font-size:11px; white-space:nowrap;">Tập</span>
                      <input type="text" name="vols_${i}" value="${esc(it.volSpec)}" placeholder="1 hoặc 1-10" class="qc-mini-in mono" />
                    </div>
                    <div style="display:flex; align-items:center; gap:4px;">
                      <span class="small-muted" style="font-size:11px; white-space:nowrap;">Tổng</span>
                      <input type="number" min="0" name="tot_${i}" value="${it.totalVolumes || ""}" placeholder="Trọn bộ" class="qc-mini-in mono" />
                    </div>
                  </div>
                  <div class="qc-mini-grid">
                    <div style="display:flex; align-items:center; gap:4px;">
                      <span class="small-muted" style="font-size:11px; white-space:nowrap;">Bìa</span>
                      <input type="number" min="0" name="cprice_${i}" id="aicp_${i}" data-aicp-idx="${i}" value="${defPrice}" placeholder="${last.coverPrice || 35000}" class="qc-mini-in mono" style="text-align:right;" />
                    </div>
                    <div style="display:flex; align-items:center; gap:4px;">
                      <span class="small-muted" style="font-size:11px; white-space:nowrap;">Chi</span>
                      <input type="number" min="0" name="pprice_${i}" id="aipp_${i}" data-aipp-idx="${i}" value="${defPaid}" placeholder="Tự tính CK" class="qc-mini-in mono" style="text-align:right;" />
                    </div>
                  </div>
                  <div class="ai-ck-strip" data-aick-row="${i}">
                    <span class="small-muted" style="font-size:10.5px; white-space:nowrap;">CK</span>
                    <input type="number" min="0" max="100" step="0.5" name="ck_${i}" id="aick_${i}" data-aick-idx="${i}" value="" placeholder="${last.discount ?? 15}%" class="qc-mini-in mono ai-ck-in" />
                    <div class="ai-ck-chips">
                      ${CK_PRESETS.map((pct) => `<button type="button" class="ck-btn mono ai-ck-chip" data-aick-btn="${i}" data-aick-pct="${pct}">-${pct}%</button>`).join("")}
                    </div>
                  </div>
                  <input type="text" name="note_${i}" value="${esc(it.note)}" placeholder="Ghi chú (obi, bản in, tình trạng...)" class="qc-mini-in" />
                  ${
                    it.gifts && it.gifts.length
                      ? `<div class="small-muted" style="font-size:11px; color:var(--accent);">Quà kèm: ${esc(it.gifts.join(", "))}</div>`
                      : ""
                  }
                </div>
              </div>`;
          })
          .join("")}
      </div>

      <div class="form-row-2">
        <div class="field">
          <label>Chiết khấu chung (%)</label>
          <input name="discount" id="aiGlobalDiscIn" type="number" min="0" max="100" value="${last.discount ?? 15}" />
        </div>
        <div class="field">
          <label>Ngày mua mặc định</label>
          <input name="date" id="aiDateIn" type="date" value="${todayISO()}" />
        </div>
      </div>

      <label class="check-inline">
        <input type="checkbox" id="aiSkipDupChk" checked />
        <span>Bỏ qua tập đã có sẵn trong mục (chống trùng tập)</span>
      </label>

      <label class="check-inline">
        <input type="checkbox" id="aiUpdateMetaChk" checked />
        <span>Bổ sung tác giả, NPH, tổng tập nếu bộ đã có còn trống</span>
      </label>

      ${
        totalGiftsFound
          ? `<label class="check-inline">
               <input type="checkbox" id="aiImportGiftsChk" checked />
               <span>Tự thêm ${totalGiftsFound} quà kèm vào tab Quà & Đồ</span>
             </label>`
          : ""
      }

      <label class="check-inline">
        <input type="checkbox" id="aiLegacyChk" />
        <span>Mua từ trước (không tính vào hạn mức tháng & Kỷ niệm Tháng/Năm)</span>
      </label>

      <div class="modal-actions" style="justify-content:space-between;">
        <button type="button" class="btn btn-sm" id="aiBackPasteBtn">← Dán lại</button>
        <button type="submit" class="btn btn-sm btn-primary">Nhập tất cả vào Tủ</button>
      </div>
    </form>`;

  openModal(`Xem trước nhập ${items.length} bộ từ AI`, html, (body) => {
    body.querySelectorAll("[data-aiser-idx]").forEach((sel) => {
      sel.addEventListener("change", () => {
        const idx = sel.dataset.aiserIdx;
        const sObj = sel.value !== "__new__" ? state.series.find((x) => x.id === sel.value) : null;
        if (!sObj) return;
        const tIn = body.querySelector(`#aititle_${idx}`);
        const aIn = body.querySelector(`#aiauthor_${idx}`);
        const pSel = body.querySelector(`#aipub_${idx}`);
        const dSel = body.querySelector(`#aidist_${idx}`);
        const cSel = body.querySelector(`#aicat_${idx}`);
        if (tIn) tIn.value = sObj.title || "";
        if (aIn && !aIn.value.trim() && sObj.author) aIn.value = sObj.author;
        if (pSel && sObj.publisher) pSel.value = findCanonicalPublisher(sObj.publisher);
        if (dSel && sObj.distributor) dSel.value = findCanonicalDistributor(sObj.distributor);
        if (cSel && sObj.category) cSel.value = normalizeBookCategory(sObj.category, "Truyện");
      });
    });

    if (typeof setModalDirtyGuard === "function") {
      setModalDirtyGuard(() => "Đóng bảng sẽ bỏ danh sách vừa dán. Tiếp tục?");
    }

    body.querySelector("#aiBackPasteBtn").addEventListener("click", () => {
      openAiPasteModal(rawSourceText);
    });

    const globalDiscEl = body.querySelector("#aiGlobalDiscIn");
    const getGlobalDisc = () => Math.min(100, Math.max(0, Number(globalDiscEl?.value) || 0));

    const syncItemCkUI = (idx) => {
      const cpEl = body.querySelector(`#aicp_${idx}`);
      const ppEl = body.querySelector(`#aipp_${idx}`);
      const ckEl = body.querySelector(`#aick_${idx}`);
      const rowEl = body.querySelector(`[data-aick-row="${idx}"]`);
      if (!cpEl || !ppEl || !ckEl || !rowEl) return;

      const rawCp = String(cpEl.value || "").trim();
      const cp = rawCp !== "" ? Math.max(0, Math.round(Number(rawCp) || 0)) : (last.coverPrice || 35000);
      const gDisc = getGlobalDisc();
      ckEl.placeholder = `${gDisc}%`;
      if (cp > 0) {
        ppEl.placeholder = `=${Math.round(cp * (1 - gDisc / 100)).toLocaleString("vi-VN")}đ`;
      } else {
        ppEl.placeholder = "Tự tính CK";
      }

      const rawPp = String(ppEl.value || "").trim();
      const pp = rawPp !== "" ? Math.max(0, Math.round(Number(rawPp) || 0)) : null;
      const rawCk = String(ckEl.value || "").trim();
      const ckNum = rawCk !== "" ? Number(rawCk) : null;
      rowEl.querySelectorAll("[data-aick-pct]").forEach((btn) => {
        const p = Number(btn.dataset.aickPct);
        const matchByCk = ckNum !== null && Math.abs(ckNum - p) < 0.05;
        const matchByPp = ckNum === null && pp !== null && cp > 0 && pp === Math.round(cp * (1 - p / 100));
        btn.classList.toggle("active", Boolean(matchByCk || matchByPp));
      });
    };

    for (let i = 0; i < items.length; i++) {
      const cpEl = body.querySelector(`#aicp_${i}`);
      const ppEl = body.querySelector(`#aipp_${i}`);
      const ckEl = body.querySelector(`#aick_${i}`);
      const rowEl = body.querySelector(`[data-aick-row="${i}"]`);
      if (!cpEl || !ppEl || !ckEl || !rowEl) continue;

      // Nếu AI đã trả cả giá bìa + thực chi thì tự suy ngược % CK hiển thị sẵn
      const initCp = Math.max(0, Math.round(Number(cpEl.value) || 0));
      const initPp = String(ppEl.value || "").trim() !== "" ? Math.max(0, Math.round(Number(ppEl.value) || 0)) : null;
      if (initCp > 0 && initPp !== null && initPp <= initCp) {
        const pct = Math.round(((initCp - initPp) / initCp) * 1000) / 10;
        ckEl.value = String(pct);
      }

      rowEl.querySelectorAll("[data-aick-pct]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const pct = Number(btn.dataset.aickPct);
          const cp = String(cpEl.value || "").trim() !== "" ? Math.max(0, Math.round(Number(cpEl.value) || 0)) : (last.coverPrice || 35000);
          ckEl.value = String(pct);
          ppEl.value = String(Math.round(cp * (1 - pct / 100)));
          SFX.filter();
          syncItemCkUI(i);
        });
      });

      ckEl.addEventListener("input", () => {
        const raw = String(ckEl.value || "").trim();
        if (raw === "") {
          ppEl.value = "";
        } else {
          const pct = Math.min(100, Math.max(0, Number(raw) || 0));
          const cp = String(cpEl.value || "").trim() !== "" ? Math.max(0, Math.round(Number(cpEl.value) || 0)) : (last.coverPrice || 35000);
          ppEl.value = String(Math.round(cp * (1 - pct / 100)));
        }
        syncItemCkUI(i);
      });

      cpEl.addEventListener("input", () => {
        const rawCk = String(ckEl.value || "").trim();
        if (rawCk !== "") {
          const pct = Math.min(100, Math.max(0, Number(rawCk) || 0));
          const cp = String(cpEl.value || "").trim() !== "" ? Math.max(0, Math.round(Number(cpEl.value) || 0)) : (last.coverPrice || 35000);
          ppEl.value = String(Math.round(cp * (1 - pct / 100)));
        }
        syncItemCkUI(i);
      });

      ppEl.addEventListener("input", () => {
        const rawPp = String(ppEl.value || "").trim();
        const cp = String(cpEl.value || "").trim() !== "" ? Math.max(0, Math.round(Number(cpEl.value) || 0)) : (last.coverPrice || 35000);
        if (rawPp === "") {
          ckEl.value = "";
        } else if (cp > 0) {
          const pp = Math.max(0, Math.round(Number(rawPp) || 0));
          if (pp <= cp) {
            ckEl.value = String(Math.round(((cp - pp) / cp) * 1000) / 10);
          } else {
            ckEl.value = "";
          }
        }
        syncItemCkUI(i);
      });

      syncItemCkUI(i);
    }

    if (globalDiscEl) {
      globalDiscEl.addEventListener("input", () => {
        for (let i = 0; i < items.length; i++) syncItemCkUI(i);
      });
    }

    const aiDateEl = body.querySelector("#aiDateIn");
    let aiDateTouched = false;
    if (aiDateEl) aiDateEl.addEventListener("change", () => { aiDateTouched = true; });

    body.querySelector("#aiPasteConfirmForm").addEventListener("submit", (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      const disc = Math.min(100, Math.max(0, Number(fd.get("discount")) || 0));
      const defDate = String(fd.get("date") || "").trim() || todayISO();
      const isLegacy = Boolean(body.querySelector("#aiLegacyChk")?.checked);
      const skipDup = Boolean(body.querySelector("#aiSkipDupChk")?.checked);
      const updateMeta = Boolean(body.querySelector("#aiUpdateMetaChk")?.checked);
      const importGifts = Boolean(body.querySelector("#aiImportGiftsChk")?.checked);
      const defDateCustom = !isLegacy && Boolean(aiDateTouched || defDate !== todayISO());

      const picked = [];
      for (let i = 0; i < items.length; i++) {
        if (!fd.get(`pick_${i}`)) continue;
        const orig = items[i];
        const serId = String(fd.get(`ser_${i}`) || "__new__");
        const title = String(fd.get(`title_${i}`) || "").trim();
        if (serId === "__new__" && !title) continue;
        const author = String(fd.get(`author_${i}`) || "").trim();
        const secName = String(fd.get(`sec_${i}`) || "Bản thường").trim() || "Bản thường";
        const publisher = registerCustomPublisher(String(fd.get(`pub_${i}`) || "Khác"));
        const rawDist = String(fd.get(`dist_${i}`) || "").trim();
        const distributor = rawDist ? registerCustomDistributor(rawDist) : "";
        const category = normalizeBookCategory(String(fd.get(`cat_${i}`) || orig.category || "Truyện"));
        const status = normalizeStatusVal(String(fd.get(`status_${i}`) || orig.status || "Đang theo"));
        const totalVolumes = Math.max(0, Math.round(Number(fd.get(`tot_${i}`)) || 0));
        const volNums = parseVolumesSpec(String(fd.get(`vols_${i}`) || orig.volSpec || "1"));
        const rawCp = String(fd.get(`cprice_${i}`) || "").trim();
        const coverPrice = rawCp !== "" ? Math.max(0, Math.round(Number(rawCp) || 0)) : (last.coverPrice || 35000);
        const rawCk = String(fd.get(`ck_${i}`) || "").trim();
        const itemDisc = rawCk !== "" ? Math.min(100, Math.max(0, Number(rawCk) || 0)) : disc;
        const rawPp = String(fd.get(`pprice_${i}`) || "").trim();
        const paidPrice = rawPp !== "" && Number.isFinite(Number(rawPp)) && Number(rawPp) >= 0
          ? Math.round(Number(rawPp))
          : Math.round(coverPrice * (1 - itemDisc / 100));
        const note = String(fd.get(`note_${i}`) || "").trim();
        picked.push({
          orig,
          serId,
          title,
          author,
          secName,
          publisher,
          distributor,
          category,
          status,
          totalVolumes,
          volNums,
          coverPrice,
          paidPrice,
          itemDisc,
          note,
        });
      }

      if (!picked.length) {
        SFX.error();
        showToast("Chọn ít nhất 1 bộ hợp lệ để nhập vào Tủ nhé.");
        return;
      }

      pushUndo(`nhập ${picked.length} bộ từ AI Chat`);
      let createdSeries = 0;
      let addedVols = 0;
      let skippedVols = 0;
      let addedGifts = 0;

      picked.forEach((it) => {
        const itemDate = it.orig.date || defDate;
        const itemDateCustom = Boolean(it.orig.date || defDateCustom);
        let s = it.serId !== "__new__"
          ? state.series.find((x) => x.id === it.serId)
          : findMatchingSeriesByTitle(it.title);

        if (!s) {
          s = {
            id: uid(),
            title: it.title,
            author: it.author,
            publisher: it.publisher,
            distributor: it.distributor,
            spineLabelMode: "pub",
            category: it.category,
            status: it.status,
            totalVolumes: it.totalVolumes || 0,
            aliases: "",
            note: it.note,
            cover: "",
            createdAt: itemDate,
            sections: [],
          };
          state.series.unshift(s);
          createdSeries++;
        } else if (updateMeta) {
          if (it.author && !s.author) s.author = it.author;
          if (it.distributor && !s.distributor) s.distributor = it.distributor;
          if (it.totalVolumes && !s.totalVolumes) s.totalVolumes = it.totalVolumes;
          if (it.status === "Đã full" && s.status !== "Đã full") s.status = "Đã full";
          if (it.note && !s.note) s.note = it.note;
        }

        s.sections = s.sections || [];
        let sec = s.sections.find((x) => normVN(x.name) === normVN(it.secName));
        if (!sec) {
          sec = { id: uid(), name: it.secName, image: "", note: "", volumes: [] };
          s.sections.push(sec);
        }
        sec.volumes = sec.volumes || [];
        const existingSet = new Set(sec.volumes.map((v) => Number(v.number)));

        it.volNums.forEach((num) => {
          if (skipDup && existingSet.has(num)) {
            skippedVols++;
            return;
          }
          const det = it.orig.volDetails?.get(num);
          const vCp = det && det.coverPrice > 0 ? det.coverPrice : it.coverPrice;
          const vPp =
            det && det.paidPrice > 0
              ? det.paidPrice
              : det && det.coverPrice > 0
              ? Math.round(det.coverPrice * (1 - (it.itemDisc ?? disc) / 100))
              : it.paidPrice;
          const vDate = (det && det.date) || itemDate;
          sec.volumes.push({
            id: uid(),
            number: num,
            title: (det && det.title) || "",
            coverPrice: vCp,
            paidPrice: vPp,
            date: vDate,
            dateCustom: !isLegacy && Boolean((det && det.date) || itemDateCustom),
            isLegacy,
            image: "",
            note: (det && det.note) || (it.volNums.length === 1 ? it.note : ""),
            groupId: "",
            groupLabel: "",
          });
          existingSet.add(num);
          addedVols++;
        });

        if (importGifts && it.orig.gifts && it.orig.gifts.length) {
          let group = state.giftGroups.find((g) => normVN(g.title) === normVN(s.title));
          if (!group) {
            group = {
              id: uid(),
              title: s.title,
              publisher: s.publisher || it.publisher || "Khác",
              cover: s.cover || "",
              note: "",
              createdAt: itemDate,
              gifts: [],
            };
            state.giftGroups.unshift(group);
          }
          group.gifts = group.gifts || [];
          it.orig.gifts.forEach((gName) => {
            group.gifts.unshift({
              id: uid(),
              name: gName,
              quantity: 1,
              price: 0,
              source: "Kèm bản ĐB",
              status: "Đã có",
              date: itemDate,
              dateCustom: !isLegacy && Boolean(itemDateCustom),
              isLegacy,
              image: "",
              note: `Kèm ${s.title}`,
            });
            addedGifts++;
          });
        }
      });

      saveState();
      renderAll();
      closeModal();
      SFX.success();
      spawnCelebration(undefined, undefined, 24);
      notifyNoriEvent("added");
      showToast(
        `Đã nhập ${addedVols} tập` +
          (createdSeries ? ` (${createdSeries} bộ mới)` : "") +
          (addedGifts ? ` · +${addedGifts} quà` : "") +
          (skippedVols ? ` · bỏ qua ${skippedVols} tập trùng` : "") +
          "!",
        { undoable: true, duration: 4200 }
      );
    });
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
let cabinetPage = 0;
let cabinetItemHalf = 37;
const CAB_PAGE_SIZE = 36;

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

    sp.el.style.transform = `translate3d(${(px - cabinetItemHalf).toFixed(1)}px, ${(py - cabinetItemHalf).toFixed(1)}px, 0) scale(${scale.toFixed(3)})`;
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
  gearDrop: { mix: 0, dir: -1, bounceT: 0, returning: false },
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
      if (typeof isSciFiSurface === "function" && isSciFiSurface()) {
        const sp = getSciFiPropPalette();
        const sz = p.size * (0.58 + (1 - a) * 0.42);
        ctx.fillStyle = `rgba(${sp.saberRgb || sp.ledRgb}, ${(a * 0.72).toFixed(2)})`;
        ctx.fillRect(p.x - sz * 0.5, p.y - sz * 0.5, sz, sz);
      } else if (typeof isChiikawaSurface === "function" && isChiikawaSurface()) {
        const cp = getChiikawaPropPalette();
        ctx.fillStyle = `rgba(${cp.sparkRgb}, ${(a * 0.72).toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * (0.55 + (1 - a) * 0.45), 0, Math.PI * 2);
        ctx.fill();
        if (a > 0.35 && typeof drawNoriSparkle === "function") {
          drawNoriSparkle(ctx, p.x, p.y - 1, p.size * 0.72, a * 0.88);
        }
      } else if (typeof isChiikawaSurface === "function" && isChiikawaSurface()) {
      const cp = getChiikawaPropPalette();
      ctx.rotate(ws * (0.42 + Math.sin(cabCat.timer * 10.5) * 0.32));
      if (cp.isMomonga) {
        // Momonga cầm quả đào hồng lắc lắc lau kính
        ctx.fillStyle = "#FFB4C6";
        ctx.strokeStyle = outlineCol;
        ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.arc(0, 0, 4.2, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = "#76C99E";
        ctx.beginPath(); ctx.ellipse(2.4, -3.8, 2.6, 1.3, -0.5, 0, Math.PI * 2); ctx.fill();
      } else {
        // Sasumata hồng/xanh hoặc gậy 2 đầu Usagi quẹt bọt sao
        ctx.strokeStyle = cp.weapon;
        ctx.lineWidth = 2.0;
        ctx.beginPath(); ctx.moveTo(-ws * 4.5, 3.6); ctx.lineTo(ws * 4.2, -3.2); ctx.stroke();
        if (cp.isUsagi) {
          ctx.fillStyle = "#FFE17D";
          ctx.beginPath(); ctx.arc(ws * 4.6, -3.5, 2.0, 0, Math.PI * 2); ctx.fill();
        } else {
          ctx.strokeStyle = cp.weapon;
          ctx.lineWidth = 1.6;
          ctx.beginPath(); ctx.arc(ws * 5.2, -4.0, 2.6, 0.3, Math.PI * 1.45); ctx.stroke();
        }
      }
      if (typeof drawNoriSparkle === "function") drawNoriSparkle(ctx, ws * 5.4, -4.2, 3.4, 0.94);
    } else if (typeof isLotrSurface === "function" && isLotrSurface()) {
        const lp = getLotrPropPalette();
        ctx.fillStyle = `rgba(${lp.emberRgb}, ${(a * 0.72).toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * (0.52 + (1 - a) * 0.45), 0, Math.PI * 2);
        ctx.fill();
        if (a > 0.38 && typeof drawNoriSparkle === "function") {
          drawNoriSparkle(ctx, p.x, p.y - 1, p.size * 0.65, a * 0.82);
        }
      } else if (typeof isWizardSurface === "function" && isWizardSurface()) {
        const wp = getWizardPropPalette();
        ctx.fillStyle = `rgba(${wp.magicRgb}, ${(a * 0.62).toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * (0.55 + (1 - a) * 0.45), 0, Math.PI * 2);
        ctx.fill();
        if (a > 0.35 && typeof drawNoriSparkle === "function") {
          drawNoriSparkle(ctx, p.x, p.y - 1, p.size * 0.7, a * 0.85);
        }
      } else {
        ctx.fillStyle = isDark
          ? `rgba(225, 220, 212, ${(a * 0.34).toFixed(2)})`
          : `rgba(140, 130, 118, ${(a * 0.34).toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * (0.7 + (1 - a) * 0.7), 0, Math.PI * 2);
        ctx.fill();
      }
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

function drawClassicCabinetLed(ctx, w, h, isDark, isMid) {
  // Ánh đèn LED tủ kính chuẩn bản gốc (3 lớp loang mịn)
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
}

function buildCabinetStaticBgUrl(themeId, stageW, stageH, surfaceId) {
  const key = themeId || "light";
  const rawSurf = surfaceId || (typeof getUiSurfaceId === "function" ? getUiSurfaceId() : (document.documentElement.getAttribute("data-surface") || "classic"));
  // Dập nổi (emboss) và Kính lõm (glass) dùng Y HỆT nội thất + đèn LED + ánh sáng sàn gương của bản Ban đầu (classic)
  const surf = (rawSurf === "scifi" || rawSurf === "manga" || rawSurf === "wizard" || rawSurf === "lotr" || rawSurf === "chiikawa") ? rawSurf : "classic";
  const { w, h } = getCabinetBgDims(stageW, stageH);
  const rawDpr = typeof window !== "undefined" ? (window.devicePixelRatio || 2) : 2;
  const bgDpr = w <= 500 ? Math.min(3, Math.max(2, Math.round(rawDpr))) : 2;
  const cacheKey = `${surf}_${key}_${w}x${h}@${bgDpr}`;
  if (_cabBgCache.has(cacheKey)) return _cabBgCache.get(cacheKey);
  if (_cabBgCache.size > 24) _cabBgCache.clear();
  const c = document.createElement("canvas");
  c.width = Math.round(w * bgDpr);
  c.height = Math.round(h * bgDpr);
  const ctx = c.getContext("2d");
  ctx.setTransform(bgDpr, 0, 0, bgDpr, 0, 0);

  const isDark = key === "dark";
  const isMid = key === "midnight";
  const fh = Math.round(Math.max(54, Math.min(64, h * 0.135)));
  const fy = h - fh;

  // =========================================================================
  // 0. PHONG CÁCH TƯƠNG LAI (DYSTOPIAN BRUTALIST — BUỒNG CÁCH LY BÊ-TÔNG & THÉP ĐẶC)
  //    Tường mảng khối kiến trúc đặc ruột + đèn máng công nghiệp + bệ thép vạch cảnh báo
  // =========================================================================
  if (surf === "scifi") {
    // Nội thất 4 Chiến tuyến STAR WARS: Death Star (dark) · Rebel Base (midnight) · Stormtrooper (light) · Tatooine (sand)
    const isSand = key === "sand";
    const swMode = isDark ? "deathstar" : isMid ? "rebel" : isSand ? "tatooine" : "stormtrooper";
    const sw =
      swMode === "deathstar"
        ? {
            tagL: "DEATH STAR // SECTOR-04", tagR: "IMPERIAL",
            wallTop: "#06080D", wallMid: "#0E121B", wallBot: "#07090F",
            panelFill: "#141923", seamCol: "#283242", hiCol: "rgba(255,255,255,0.09)",
            accHex: "#FF2E3A", accRgb: "255,46,58", coreRgb: "255,220,224",
            win0: "#020308", win1: "#090D18", win2: "#160B12",
            fl0: "#080A10", fl1: "#131823", fl2: "#05070B",
            padFill: "#1A202D", padInner: "#080B10",
            txtCol: "rgba(220,230,245,0.52)",
          }
        : swMode === "rebel"
        ? {
            tagL: "REBEL BASE // YAVIN-4", tagR: "ALLIANCE",
            wallTop: "#040915", wallMid: "#0B162C", wallBot: "#050B18",
            panelFill: "#10203C", seamCol: "#233E68", hiCol: "rgba(170,225,255,0.14)",
            accHex: "#38BDF8", accRgb: "56,189,248", coreRgb: "224,248,255",
            win0: "#020612", win1: "#08152E", win2: "#10284A",
            fl0: "#050B18", fl1: "#0F1E38", fl2: "#030710",
            padFill: "#152848", padInner: "#060F20",
            txtCol: "rgba(192,232,255,0.56)",
          }
        : swMode === "tatooine"
        ? {
            tagL: "TATOOINE // MOS EISLEY", tagR: "OUTER RIM",
            wallTop: "#3B2D1E", wallMid: "#523F2B", wallBot: "#36281A",
            panelFill: "#644D35", seamCol: "#8C6F4E", hiCol: "rgba(255,232,190,0.22)",
            accHex: "#F59E0B", accRgb: "245,158,11", coreRgb: "255,244,206",
            win0: "#6E4226", win1: "#C47A3C", win2: "#F2C078",
            fl0: "#34271A", fl1: "#4C3A27", fl2: "#261C12",
            padFill: "#5C4732", padInner: "#281D13",
            txtCol: "rgba(255,236,198,0.68)",
          }
        : {
            tagL: "TANTIVE IV // DECK-01", tagR: "STORMTROOPER",
            wallTop: "#CFD8E4", wallMid: "#E4EBF4", wallBot: "#C6D1DF",
            panelFill: "#F2F6FB", seamCol: "#8A9BB0", hiCol: "rgba(255,255,255,0.85)",
            accHex: "#D92626", accRgb: "217,38,38", coreRgb: "255,242,242",
            win0: "#141D2B", win1: "#1E2B3E", win2: "#2C3D54",
            fl0: "#AEBCCE", fl1: "#C9D5E4", fl2: "#99A9BE",
            padFill: "#222E40", padInner: "#101722",
            txtCol: "rgba(24,36,54,0.60)",
          };

    // 1. Nền khoang tàu Star Wars
    const wg = ctx.createLinearGradient(0, 0, 0, fy);
    wg.addColorStop(0, sw.wallTop);
    wg.addColorStop(0.55, sw.wallMid);
    wg.addColorStop(1, sw.wallBot);
    ctx.fillStyle = wg;
    ctx.fillRect(0, 0, w, fy);

    // 2. Hai vách hành lang vát góc 45° kiểu Star Wars + dải đèn sọc Death Star / Tantive IV!
    const sideW = Math.round(w * 0.145);
    const ch = 22;
    ctx.fillStyle = sw.panelFill;
    ctx.beginPath();
    ctx.moveTo(0, 0); ctx.lineTo(sideW + ch, 0); ctx.lineTo(sideW, ch); ctx.lineTo(sideW, fy - ch); ctx.lineTo(sideW + ch, fy); ctx.lineTo(0, fy);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = sw.seamCol; ctx.lineWidth = 1.25; ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(w, 0); ctx.lineTo(w - sideW - ch, 0); ctx.lineTo(w - sideW, ch); ctx.lineTo(w - sideW, fy - ch); ctx.lineTo(w - sideW - ch, fy); ctx.lineTo(w, fy);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Ô đèn sọc hành lang Death Star / Imperial đặc trưng trên 2 vách bên
    const drawWallLightSlits = (sx) => {
      const slitW = Math.max(8, Math.round(sideW * 0.42));
      const slitH = 7;
      const startY = 34;
      const endY = fy - 28;
      for (let yy = startY; yy < endY; yy += 16) {
        ctx.fillStyle = swMode === "stormtrooper" ? "rgba(30,44,64,0.22)" : "rgba(0,0,0,0.45)";
        ctx.fillRect(sx - slitW * 0.5, yy, slitW, slitH);
        ctx.fillStyle = swMode === "tatooine" ? "rgba(255,212,130,0.42)" : swMode === "rebel" ? "rgba(120,210,255,0.42)" : swMode === "deathstar" ? "rgba(255,244,244,0.42)" : "rgba(255,255,255,0.88)";
        ctx.fillRect(sx - slitW * 0.5 + 1.5, yy + 1.5, slitW - 3, slitH - 3);
      }
    };
    drawWallLightSlits(sideW * 0.48);
    drawWallLightSlits(w - sideW * 0.48);

    // 3. Cửa sổ quan sát hình thang vát góc ở giữa khoang tàu (Viewport)
    const bx1 = sideW + 14, bx2 = w - sideW - 14, by1 = 20, by2 = fy - 12, bch = 18;
    const traceViewport = () => {
      ctx.beginPath();
      ctx.moveTo(bx1 + bch, by1); ctx.lineTo(bx2 - bch, by1);
      ctx.lineTo(bx2, by1 + bch); ctx.lineTo(bx2, by2);
      ctx.lineTo(bx1, by2); ctx.lineTo(bx1, by1 + bch);
      ctx.closePath();
    };
    ctx.save();
    traceViewport();
    const winG = ctx.createLinearGradient(0, by1, 0, by2);
    winG.addColorStop(0, sw.win0);
    winG.addColorStop(0.55, sw.win1);
    winG.addColorStop(1, sw.win2);
    ctx.fillStyle = winG;
    ctx.fill();
    ctx.clip();

    const vw = bx2 - bx1;
    const vh = by2 - by1;
    const vcx = (bx1 + bx2) * 0.5;
    const vcy = (by1 + by2) * 0.5;

    if (swMode === "tatooine") {
      // HAI MẶT TRỜI LẶN TATOOINE (BINARY SUNS) + CỒN CÁT + BÓNG TÀU MILLENNIUM FALCON!
      const sun1X = vcx - vw * 0.14, sun1Y = by1 + vh * 0.34, sun1R = Math.min(vw * 0.12, 26);
      const sun2X = vcx + vw * 0.16, sun2Y = by1 + vh * 0.50, sun2R = Math.min(vw * 0.085, 19);
      [[sun1X, sun1Y, sun1R, "#FFF4CE", "#F59E0B"], [sun2X, sun2Y, sun2R, "#FFE8B8", "#EA580C"]].forEach(([sx, sy, sr, c0, c1]) => {
        const sg = ctx.createRadialGradient(sx, sy, sr * 0.2, sx, sy, sr * 2.4);
        sg.addColorStop(0, c0);
        sg.addColorStop(0.4, c1);
        sg.addColorStop(1, "rgba(245,158,11,0)");
        ctx.fillStyle = sg;
        ctx.beginPath(); ctx.arc(sx, sy, sr * 2.4, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = c0;
        ctx.beginPath(); ctx.arc(sx, sy, sr, 0, Math.PI * 2); ctx.fill();
      });

      // Cồn cát sa mạc Tatooine 2 lớp
      ctx.fillStyle = "rgba(128, 72, 30, 0.72)";
      ctx.beginPath();
      ctx.moveTo(bx1, by2);
      ctx.quadraticCurveTo(bx1 + vw * 0.28, by2 - vh * 0.32, bx1 + vw * 0.58, by2 - vh * 0.18);
      ctx.quadraticCurveTo(bx1 + vw * 0.82, by2 - vh * 0.28, bx2, by2 - vh * 0.16);
      ctx.lineTo(bx2, by2); ctx.closePath(); ctx.fill();

      ctx.fillStyle = "rgba(74, 42, 18, 0.88)";
      ctx.beginPath();
      ctx.moveTo(bx1, by2);
      ctx.quadraticCurveTo(bx1 + vw * 0.35, by2 - vh * 0.18, bx1 + vw * 0.70, by2 - vh * 0.10);
      ctx.quadraticCurveTo(bx1 + vw * 0.88, by2 - vh * 0.16, bx2, by2 - vh * 0.08);
      ctx.lineTo(bx2, by2); ctx.closePath(); ctx.fill();

      // Bóng tàu Millennium Falcon bay nghiêng ngang bầu trời sa mạc!
      const fx = vcx + vw * 0.18, fyM = by1 + vh * 0.25;
      ctx.save();
      ctx.translate(fx, fyM);
      ctx.rotate(-0.22);
      ctx.fillStyle = "rgba(42, 22, 10, 0.82)";
      ctx.beginPath();
      ctx.arc(0, 0, 12, 0.35, Math.PI * 2 - 0.35);
      ctx.lineTo(18, -3.5); ctx.lineTo(18, -1.2); ctx.lineTo(9, -0.8);
      ctx.lineTo(9, 0.8); ctx.lineTo(18, 1.2); ctx.lineTo(18, 3.5);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = "#7CE8FF";
      ctx.fillRect(-13.5, -3.5, 2.5, 7);
      ctx.restore();
    } else {
      // Không gian vũ trụ đầy sao sắc nét
      let seed = 0x53544152 ^ swMode.charCodeAt(0);
      for (let i = 0; i < 66; i++) {
        seed = (seed * 1664525 + 1013904223) >>> 0;
        const sx = bx1 + ((seed % 1000) / 1000) * vw;
        seed = (seed * 1664525 + 1013904223) >>> 0;
        const sy = by1 + ((seed % 1000) / 1000) * vh;
        const sr = i % 8 === 0 ? 1.45 : i % 3 === 0 ? 0.95 : 0.6;
        ctx.fillStyle = i % 7 === 0 ? `rgba(${sw.coreRgb},0.88)` : "rgba(225,238,255,0.68)";
        ctx.beginPath(); ctx.arc(sx, sy, sr, 0, Math.PI * 2); ctx.fill();
      }

      if (swMode === "deathstar" || swMode === "stormtrooper") {
        // TRẠM CHIẾN ĐẤU DEATH STAR Ở GÓC TRÊN PHẢI + 2 TÀU TIE FIGHTER!
        const dsR = Math.min(vw * 0.22, vh * 0.28, 52);
        const dsX = bx2 - dsR * 1.15;
        const dsY = by1 + dsR * 1.05;
        const dsG = ctx.createRadialGradient(dsX - dsR * 0.35, dsY - dsR * 0.35, dsR * 0.1, dsX, dsY, dsR);
        dsG.addColorStop(0, swMode === "stormtrooper" ? "#9EB0C6" : "#4A566B");
        dsG.addColorStop(0.65, swMode === "stormtrooper" ? "#5A6C82" : "#222A38");
        dsG.addColorStop(1, "#0C1018");
        ctx.fillStyle = dsG;
        ctx.beginPath(); ctx.arc(dsX, dsY, dsR, 0, Math.PI * 2); ctx.fill();
        // Rãnh xích đạo Death Star
        ctx.strokeStyle = "rgba(0,0,0,0.68)";
        ctx.lineWidth = 2.4;
        ctx.beginPath(); ctx.moveTo(dsX - dsR, dsY + 1); ctx.lineTo(dsX + dsR, dsY + 1); ctx.stroke();
        // Chảo bắn Superlaser lõm đặc trưng của Death Star!
        const dishX = dsX - dsR * 0.32, dishY = dsY - dsR * 0.34, dishR = dsR * 0.28;
        ctx.fillStyle = "rgba(8,12,20,0.58)";
        ctx.strokeStyle = "rgba(180,200,224,0.42)";
        ctx.lineWidth = 1.0;
        ctx.beginPath(); ctx.arc(dishX, dishY, dishR, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.beginPath(); ctx.arc(dishX, dishY, dishR * 0.42, 0, Math.PI * 2); ctx.stroke();

        // 2 phi cơ TIE Fighter cánh lục giác bay tuần tra
        const drawTie = (tx, ty, ts) => {
          ctx.save(); ctx.translate(tx, ty); ctx.scale(ts, ts);
          ctx.strokeStyle = swMode === "stormtrooper" ? "#DCE6F2" : "#9AA8BE";
          ctx.fillStyle = "#141A24";
          ctx.lineWidth = 1.4;
          ctx.beginPath(); ctx.moveTo(-10, 0); ctx.lineTo(10, 0); ctx.stroke();
          ctx.beginPath(); ctx.arc(0, 0, 3.6, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
          [-10, 10].forEach((wx) => {
            ctx.beginPath();
            ctx.moveTo(wx, -9); ctx.lineTo(wx + (wx < 0 ? -2.2 : 2.2), -5);
            ctx.lineTo(wx + (wx < 0 ? -2.2 : 2.2), 5); ctx.lineTo(wx, 9);
            ctx.stroke();
          });
          ctx.restore();
        };
        drawTie(bx1 + vw * 0.22, by1 + vh * 0.28, 1.05);
        drawTie(bx1 + vw * 0.36, by1 + vh * 0.19, 0.72);
      } else {
        // REBEL BASE: HÀNH TINH KHÍ KHỔNG LỒ YAVIN PRIME + 2 CHIẾN ĐẤU CƠ X-WING!
        const yvR = Math.min(vw * 0.26, vh * 0.32, 62);
        const yvX = bx1 + yvR * 0.92;
        const yvY = by1 + yvR * 0.95;
        const yvG = ctx.createRadialGradient(yvX - yvR * 0.3, yvY - yvR * 0.3, 4, yvX, yvY, yvR);
        yvG.addColorStop(0, "#E07B48");
        yvG.addColorStop(0.55, "#8C3222");
        yvG.addColorStop(1, "#1C0C14");
        ctx.fillStyle = yvG;
        ctx.beginPath(); ctx.arc(yvX, yvY, yvR, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = "rgba(255,204,160,0.22)";
        ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.arc(yvX, yvY, yvR, 0, Math.PI * 2); ctx.stroke();

        // 2 phi cơ X-Wing sải cánh chữ X + động cơ ánh hồng cam
        const drawXWing = (xx, xy, xs) => {
          ctx.save(); ctx.translate(xx, xy); ctx.scale(xs, xs);
          ctx.strokeStyle = "#CBE8FF";
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.moveTo(-12, -6); ctx.lineTo(12, 6);
          ctx.moveTo(-12, 6); ctx.lineTo(12, -6);
          ctx.stroke();
          ctx.fillStyle = "#E8F6FF";
          ctx.beginPath(); ctx.ellipse(0, 0, 2.8, 3.6, 0, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = "#FF6B54";
          [[-4, -2], [4, -2], [-4, 2], [4, 2]].forEach(([ex, ey]) => {
            ctx.beginPath(); ctx.arc(ex, ey, 1.3, 0, Math.PI * 2); ctx.fill();
          });
          ctx.restore();
        };
        drawXWing(bx2 - vw * 0.24, by1 + vh * 0.28, 1.1);
        drawXWing(bx2 - vw * 0.38, by1 + vh * 0.20, 0.78);
      }
    }

    // 4. HÌNH CHIẾU HOLOGRAM HUY HIỆU PHE STAR WARS NGAY GIỮA CỬA SỔ TỦ KÍNH!
    const embR = Math.min(vw * 0.24, vh * 0.30, 56);
    ctx.save();
    ctx.translate(vcx, vcy + 6);
    const eGlow = ctx.createRadialGradient(0, 0, 4, 0, 0, embR * 1.45);
    eGlow.addColorStop(0, `rgba(${sw.accRgb}, 0.26)`);
    eGlow.addColorStop(0.6, `rgba(${sw.accRgb}, 0.08)`);
    eGlow.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = eGlow;
    ctx.beginPath(); ctx.arc(0, 0, embR * 1.45, 0, Math.PI * 2); ctx.fill();

    ctx.strokeStyle = `rgba(${sw.accRgb}, 0.62)`;
    ctx.fillStyle = `rgba(${sw.accRgb}, 0.24)`;
    if (swMode === "deathstar" || swMode === "stormtrooper") {
      // HUY HIỆU BÁNH RĂNG ĐẾ CHẾ (GALACTIC EMPIRE 6-SPOKE COG)
      ctx.lineWidth = 2.0;
      ctx.beginPath(); ctx.arc(0, 0, embR * 0.92, 0, Math.PI * 2); ctx.stroke();
      ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.arc(0, 0, embR * 0.72, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.arc(0, 0, embR * 0.24, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      for (let i = 0; i < 6; i++) {
        const a = (Math.PI * 2 * i) / 6;
        ctx.save();
        ctx.rotate(a);
        ctx.beginPath();
        ctx.moveTo(-embR * 0.13, -embR * 0.26);
        ctx.lineTo(-embR * 0.22, -embR * 0.72);
        ctx.lineTo(embR * 0.22, -embR * 0.72);
        ctx.lineTo(embR * 0.13, -embR * 0.26);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
    } else if (swMode === "rebel") {
      // HUY HIỆU CHIM LỬA KHÁNG CHIẾN (REBEL ALLIANCE STARBIRD)
      ctx.lineWidth = 1.9;
      ctx.beginPath();
      ctx.arc(0, 0, embR * 0.92, 0, Math.PI * 2);
      ctx.stroke();
      const s = embR / 44;
      ctx.save();
      ctx.scale(s, s);
      ctx.beginPath();
      ctx.moveTo(0, -34);
      ctx.lineTo(5, -20);
      ctx.lineTo(13, -24);
      ctx.lineTo(8, -8);
      ctx.bezierCurveTo(22, -16, 26, -30, 18, -36);
      ctx.bezierCurveTo(38, -24, 40, 10, 18, 28);
      ctx.bezierCurveTo(10, 34, 4, 36, 0, 36);
      ctx.bezierCurveTo(-4, 36, -10, 34, -18, 28);
      ctx.bezierCurveTo(-40, 10, -38, -24, -18, -36);
      ctx.bezierCurveTo(-26, -30, -22, -16, -8, -8);
      ctx.lineTo(-13, -24);
      ctx.lineTo(-5, -20);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    } else {
      // TATOOINE / MANDALORIAN MYTHOSAUR CREST
      ctx.lineWidth = 1.9;
      ctx.beginPath(); ctx.arc(0, 0, embR * 0.92, 0, Math.PI * 2); ctx.stroke();
      const s = embR / 44;
      ctx.save();
      ctx.scale(s, s);
      ctx.beginPath();
      ctx.moveTo(0, -28);
      ctx.bezierCurveTo(16, -28, 26, -18, 24, -4);
      ctx.bezierCurveTo(22, 8, 12, 14, 10, 28);
      ctx.lineTo(4, 34);
      ctx.lineTo(2, 16);
      ctx.lineTo(-2, 16);
      ctx.lineTo(-4, 34);
      ctx.lineTo(-10, 28);
      ctx.bezierCurveTo(-12, 14, -22, 8, -24, -4);
      ctx.bezierCurveTo(-26, -18, -16, -28, 0, -28);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Hốc mắt & khe mũi Mythosaur
      ctx.fillStyle = "rgba(42, 24, 12, 0.72)";
      ctx.beginPath();
      ctx.ellipse(-9, -6, 4.5, 3.2, 0.25, 0, Math.PI * 2);
      ctx.ellipse(9, -6, 4.5, 3.2, -0.25, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();

    // Khung thanh giằng kính buồng lái Star Wars mảnh chéo 2 góc trên
    ctx.strokeStyle = sw.seamCol;
    ctx.globalAlpha = 0.55;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(bx1 + bch, by1); ctx.lineTo(bx1 + vw * 0.22, by2);
    ctx.moveTo(bx2 - bch, by1); ctx.lineTo(bx2 - vw * 0.22, by2);
    ctx.stroke();
    ctx.globalAlpha = 1;
    ctx.restore();

    // Viền khung cửa sổ quan sát
    traceViewport();
    ctx.strokeStyle = sw.seamCol;
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // 4 góc kẹp HUD nhắm bắn X-Wing / TIE sắc nét
    const bk = 11;
    ctx.strokeStyle = sw.accHex; ctx.globalAlpha = 0.78; ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(bx1 + 8, by1 + 22 + bk); ctx.lineTo(bx1 + 8, by1 + 22); ctx.lineTo(bx1 + 8 + bk, by1 + 22);
    ctx.moveTo(bx2 - 8 - bk, by1 + 22); ctx.lineTo(bx2 - 8, by1 + 22); ctx.lineTo(bx2 - 8, by1 + 22 + bk);
    ctx.moveTo(bx1 + 8, by2 - 10 - bk); ctx.lineTo(bx1 + 8, by2 - 10); ctx.lineTo(bx1 + 8 + bk, by2 - 10);
    ctx.moveTo(bx2 - 8 - bk, by2 - 10); ctx.lineTo(bx2 - 8, by2 - 10); ctx.lineTo(bx2 - 8, by2 - 10 - bk);
    ctx.stroke();
    ctx.globalAlpha = 1;

    // Đèn tín hiệu HUD góc trên + tên Chiến tuyến Star Wars
    ctx.fillStyle = sw.accHex;
    ctx.beginPath(); ctx.arc(14, 14, 2.6, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(w - 14, 14, 2.6, 0, Math.PI * 2); ctx.fill();

    ctx.fillStyle = sw.txtCol;
    ctx.font = '700 8.5px "IBM Plex Mono", monospace';
    ctx.textAlign = "left";
    ctx.fillText(sw.tagL, 22, 16.5);
    ctx.textAlign = "right";
    ctx.fillText(sw.tagR, w - 22, 16.5);

    // 5. SÀN KHOANG TÀU & BỆ PHÓNG HOLOGRAM LỤC GIÁC
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, fy, w, fh);
    ctx.clip();

    const flG = ctx.createLinearGradient(0, fy, 0, h);
    flG.addColorStop(0, sw.fl0);
    flG.addColorStop(0.5, sw.fl1);
    flG.addColorStop(1, sw.fl2);
    ctx.fillStyle = flG;
    ctx.fillRect(0, fy, w, fh);

    ctx.strokeStyle = sw.seamCol; ctx.globalAlpha = 0.6; ctx.lineWidth = 1;
    const vpX = w * 0.5, vpY = fy - fh * 1.5;
    for (let i = -4; i <= 4; i++) {
      const bx = vpX + i * (w / 6);
      const tx = vpX + (bx - vpX) * ((fy - vpY) / (h - vpY));
      ctx.beginPath();
      ctx.moveTo(tx, fy);
      ctx.lineTo(bx, h);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;

    const padX = w * 0.5;
    const padY = fy + fh * 0.54;
    const pw = Math.min(w * 0.44, 185);
    const ph = fh * 0.34;

    ctx.beginPath();
    ctx.moveTo(padX - pw * 0.72, padY - ph);
    ctx.lineTo(padX + pw * 0.72, padY - ph);
    ctx.lineTo(padX + pw, padY);
    ctx.lineTo(padX + pw * 0.72, padY + ph);
    ctx.lineTo(padX - pw * 0.72, padY + ph);
    ctx.lineTo(padX - pw, padY);
    ctx.closePath();
    ctx.fillStyle = sw.padFill;
    ctx.fill();
    ctx.strokeStyle = sw.accHex;
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(padX - pw * 0.54, padY - ph * 0.55);
    ctx.lineTo(padX + pw * 0.54, padY - ph * 0.55);
    ctx.lineTo(padX + pw * 0.74, padY);
    ctx.lineTo(padX + pw * 0.54, padY + ph * 0.55);
    ctx.lineTo(padX - pw * 0.54, padY + ph * 0.55);
    ctx.lineTo(padX - pw * 0.74, padY);
    ctx.closePath();
    ctx.fillStyle = sw.padInner;
    ctx.fill();

    const padHalo = ctx.createRadialGradient(padX, padY, 4, padX, padY, pw * 0.96);
    padHalo.addColorStop(0, `rgba(${sw.accRgb}, 0.50)`);
    padHalo.addColorStop(0.5, `rgba(${sw.accRgb}, 0.16)`);
    padHalo.addColorStop(1, `rgba(${sw.accRgb}, 0)`);
    ctx.fillStyle = padHalo;
    ctx.fillRect(padX - pw, fy, pw * 2, fh);

    // Thanh lõi phát sáng Lightsaber giữa bệ phóng
    ctx.fillStyle = `rgba(${sw.accRgb}, 0.96)`;
    ctx.fillRect(padX - pw * 0.38, padY - 2.0, pw * 0.76, 4.0);
    ctx.fillStyle = `rgba(${sw.coreRgb}, 0.98)`;
    ctx.fillRect(padX - pw * 0.24, padY - 0.8, pw * 0.48, 1.6);
    ctx.restore();

    ctx.fillStyle = sw.seamCol;
    ctx.fillRect(0, fy, w, 1.5);
    ctx.fillStyle = sw.accHex;
    ctx.fillRect(w * 0.5 - 38, fy, 76, 1.8);

    // 6. LUỒNG SÁNG HOLOGRAM R2-D2 HẮT MỀM TỪ BỆ LÊN KHOANG
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(padX - pw * 0.76, padY - 1);
    ctx.lineTo(padX + pw * 0.76, padY - 1);
    ctx.lineTo(w * 0.90, 12);
    ctx.lineTo(w * 0.10, 12);
    ctx.closePath();
    const upBeamWide = ctx.createLinearGradient(0, padY, 0, 12);
    upBeamWide.addColorStop(0, `rgba(${sw.accRgb}, 0.28)`);
    upBeamWide.addColorStop(0.32, `rgba(${sw.accRgb}, 0.13)`);
    upBeamWide.addColorStop(0.68, `rgba(${sw.accRgb}, 0.04)`);
    upBeamWide.addColorStop(1, `rgba(${sw.accRgb}, 0)`);
    ctx.fillStyle = upBeamWide;
    ctx.fill();
    ctx.restore();

    ctx.save();
    ctx.translate(padX, padY - 4);
    ctx.scale(1.18, 0.48);
    const upBloomR = Math.min(w * 0.48, 250);
    const upBloom = ctx.createRadialGradient(0, 0, 6, 0, 0, upBloomR);
    upBloom.addColorStop(0, `rgba(${sw.coreRgb}, 0.36)`);
    upBloom.addColorStop(0.38, `rgba(${sw.accRgb}, 0.20)`);
    upBloom.addColorStop(0.76, `rgba(${sw.accRgb}, 0.045)`);
    upBloom.addColorStop(1, `rgba(${sw.accRgb}, 0)`);
    ctx.fillStyle = upBloom;
    ctx.beginPath();
    ctx.arc(0, 0, upBloomR, Math.PI, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    const url = c.toDataURL("image/png");
    releaseCanvas(c);
    _cabBgCache.set(cacheKey, url);
    return url;
  }

  // =========================================================================
  // 0B. PHONG CÁCH PHÙ THỦY (HOGWARTS GREAT HALL · NẾN BAY · CHẬU TƯỞNG KÝ PENSIEVE)
  // =========================================================================

  // =========================================================================
  // 0C. PHONG CÁCH TRUNG ĐỊA — ARGONATH (PILLARS OF THE KINGS · MORDOR · ANDUIN · RIVENDELL)
  // =========================================================================
  if (surf === "lotr") {
    const cx = w * 0.5;

    // Bảng màu 4 cấp chiaroscuro (kiểu poster khắc đá screenprint cực sắc nét!)
    // Giấy ấm: chuẩn tông Poster Argonath gốc (Trời xanh cổ vịt mờ sương · Đá vôi vàng kem · Bóng mực rêu đậm)
    // Đèn bàn: Mordor (Núi lửa Mount Doom phun trào giữa hẻm · Đá obsidian · Ánh lửa hắt cam rực)
    // Xanh đêm: Rivendell (Đêm trăng bạc & 7 ngôi sao Gondor · Đá hoa cương xanh bạc)
    const pal = isDark
      ? {
          sky0: "#070405", sky1: "#1D0C0A", sky2: "#521A0D", sky3: "#9B3412", sky4: "#D4581C",
          farMt: "rgba(34, 14, 10, 0.72)", midMt: "rgba(22, 10, 8, 0.88)",
          vInk: "#090606", vDark: "#211614", vMid: "#432B23", vHi: "#864C34", vSpec: "#F29C4B",
          rim: "rgba(255, 162, 68, 0.88)", mist: "rgba(255, 114, 42, 0.30)",
          fl0: "#170907", fl1: "#2A100A", fl2: "#0E0504",
          rvEdge: "rgba(232, 72, 18, 0.52)", rvCore: "rgba(255, 224, 112, 0.92)",
          ripple: "rgba(255, 232, 148, 0.52)", grain: "rgba(255, 170, 96, 0.05)",
        }
      : isMid
      ? {
          sky0: "#030814", sky1: "#0B1730", sky2: "#183058", sky3: "#2E5488", sky4: "#668BB8",
          farMt: "rgba(20, 42, 76, 0.58)", midMt: "rgba(12, 26, 52, 0.80)",
          vInk: "#060C18", vDark: "#152540", vMid: "#334E78", vHi: "#7B9EC8", vSpec: "#CFE6FF",
          rim: "rgba(222, 242, 255, 0.84)", mist: "rgba(176, 218, 255, 0.28)",
          fl0: "#081428", fl1: "#13294B", fl2: "#050D1C",
          rvEdge: "rgba(140, 196, 252, 0.34)", rvCore: "rgba(238, 249, 255, 0.84)",
          ripple: "rgba(228, 244, 255, 0.44)", grain: "rgba(216, 238, 255, 0.045)",
        }
      : {
          sky0: "#5C898C", sky1: "#7EA39E", sky2: "#B2BBA2", sky3: "#D8CCA4", sky4: "#EEE1B8",
          farMt: "rgba(116, 134, 122, 0.42)", midMt: "rgba(68, 86, 76, 0.56)",
          vInk: "#131916", vDark: "#38433B", vMid: "#7E836E", vHi: "#C8C19F", vSpec: "#EAE2BE",
          rim: "rgba(250, 243, 212, 0.82)", mist: "rgba(236, 228, 194, 0.42)",
          fl0: "#243836", fl1: "#3E5B56", fl2: "#152321",
          rvEdge: "rgba(196, 206, 178, 0.40)", rvCore: "rgba(246, 238, 204, 0.88)",
          ripple: "rgba(244, 238, 212, 0.48)", grain: "rgba(30, 36, 28, 0.045)",
        };

    // 1. BẦU TRỜI HẺM SÔNG ANDUIN / MORDOR / RIVENDELL
    const skyG = ctx.createLinearGradient(0, 0, 0, fy);
    skyG.addColorStop(0, pal.sky0);
    skyG.addColorStop(0.28, pal.sky1);
    skyG.addColorStop(0.58, pal.sky2);
    skyG.addColorStop(0.84, pal.sky3);
    skyG.addColorStop(1, pal.sky4);
    ctx.fillStyle = skyG;
    ctx.fillRect(0, 0, w, fy);

    // Mây nhẹ / Sao trời + Chòm 7 sao Gondor / Mây tro Mordor
    if (isMid) {
      let seed = 0x4152474f;
      for (let i = 0; i < 72; i++) {
        seed = (seed * 1664525 + 1013904223) >>> 0;
        const sx = ((seed % 1000) / 1000) * w;
        seed = (seed * 1664525 + 1013904223) >>> 0;
        const sy = 10 + ((seed % 1000) / 1000) * (fy * 0.56);
        const sr = i % 9 === 0 ? 1.45 : i % 3 === 0 ? 0.9 : 0.55;
        ctx.fillStyle = i % 9 === 0 ? "rgba(244,250,255,0.92)" : "rgba(196,226,255,0.55)";
        ctx.beginPath();
        ctx.arc(sx, sy, sr, 0, Math.PI * 2);
        ctx.fill();
      }
      const starArcR = Math.min(w * 0.14, 56);
      const starArcY = fy * 0.28;
      for (let k = -3; k <= 3; k++) {
        const ang = -Math.PI * 0.5 + k * 0.34;
        const sx = cx + Math.cos(ang) * starArcR;
        const sy = starArcY + Math.sin(ang) * (starArcR * 0.5) + 14;
        ctx.fillStyle = "#F2F8FF";
        ctx.beginPath();
        ctx.arc(sx, sy, k === 0 ? 1.8 : 1.25, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = "rgba(192, 228, 255, 0.72)";
        ctx.lineWidth = 0.65;
        ctx.beginPath();
        ctx.moveTo(sx - 3, sy); ctx.lineTo(sx + 3, sy);
        ctx.moveTo(sx, sy - 3); ctx.lineTo(sx, sy + 3);
        ctx.stroke();
      }
    } else if (isDark) {
      [
        { x: cx - w * 0.14, y: fy * 0.16, r: w * 0.26, a: 0.52 },
        { x: cx + w * 0.15, y: fy * 0.19, r: w * 0.24, a: 0.46 },
        { x: cx, y: fy * 0.10, r: w * 0.32, a: 0.60 },
      ].forEach((cl) => {
        const cg = ctx.createRadialGradient(cl.x, cl.y, 6, cl.x, cl.y, cl.r);
        cg.addColorStop(0, `rgba(18, 8, 8, ${cl.a})`);
        cg.addColorStop(0.65, `rgba(34, 12, 10, ${(cl.a * 0.48).toFixed(2)})`);
        cg.addColorStop(1, "rgba(34, 12, 10, 0)");
        ctx.fillStyle = cg;
        ctx.fillRect(0, 0, w, fy * 0.56);
      });
    } else {
      // Dải mây hoàng hôn ngang mảnh nhẹ kiểu poster tranh in cổ điển
      ctx.fillStyle = "rgba(246, 238, 206, 0.24)";
      ctx.beginPath();
      ctx.ellipse(cx + w * 0.04, fy * 0.56, w * 0.32, 12, -0.03, 0, Math.PI * 2);
      ctx.ellipse(cx - w * 0.08, fy * 0.44, w * 0.22, 8, 0.02, 0, Math.PI * 2);
      ctx.fill();
    }

    // 2. DÃY NÚI MỜ SƯƠNG PHÍA XA TRONG KHE HẺM (HOẶC MOUNT DOOM Ở MORDOR)
    if (isDark) {
      const peakY = fy * 0.40;
      const peakW = Math.min(w * 0.28, 148);
      // Cột khói tro bốc từ đỉnh Mount Doom
      [
        { x: cx, y: fy * 0.33, r: 24, a: 0.65 },
        { x: cx - 7, y: fy * 0.24, r: 32, a: 0.52 },
        { x: cx + 9, y: fy * 0.15, r: 40, a: 0.38 },
      ].forEach((p) => {
        const pg = ctx.createRadialGradient(p.x, p.y, 3, p.x, p.y, p.r);
        pg.addColorStop(0, `rgba(20, 9, 8, ${p.a})`);
        pg.addColorStop(1, "rgba(20, 9, 8, 0)");
        ctx.fillStyle = pg;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
      });

      const mtG = ctx.createLinearGradient(cx, peakY, cx, fy);
      mtG.addColorStop(0, "#2E150F");
      mtG.addColorStop(0.5, "#1A0D0B");
      mtG.addColorStop(1, "#0E0706");
      ctx.fillStyle = mtG;
      ctx.beginPath();
      ctx.moveTo(cx - peakW, fy);
      ctx.lineTo(cx - peakW * 0.42, fy * 0.62);
      ctx.lineTo(cx - 11, peakY + 4);
      ctx.lineTo(cx - 5, peakY);
      ctx.lineTo(cx + 6, peakY + 1.5);
      ctx.lineTo(cx + 13, peakY + 5);
      ctx.lineTo(cx + peakW * 0.44, fy * 0.64);
      ctx.lineTo(cx + peakW, fy);
      ctx.closePath();
      ctx.fill();

      const craterG = ctx.createRadialGradient(cx + 1, peakY + 2, 2, cx + 1, peakY + 2, 24);
      craterG.addColorStop(0, "rgba(255, 248, 196, 0.96)");
      craterG.addColorStop(0.32, "rgba(255, 138, 42, 0.78)");
      craterG.addColorStop(1, "rgba(228, 64, 16, 0)");
      ctx.fillStyle = craterG;
      ctx.beginPath();
      ctx.arc(cx + 1, peakY + 2, 24, 0, Math.PI * 2);
      ctx.fill();

      ctx.lineCap = "round";
      ctx.strokeStyle = "rgba(255, 108, 28, 0.78)";
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(cx - 1, peakY + 4);
      ctx.quadraticCurveTo(cx - 9, peakY + 24, cx - 16, peakY + 56);
      ctx.moveTo(cx + 3, peakY + 4);
      ctx.quadraticCurveTo(cx + 8, peakY + 26, cx + 14, peakY + 62);
      ctx.stroke();
    } else {
      // Sườn núi xa mờ sương trong khe sông Anduin y như poster gốc
      ctx.fillStyle = pal.farMt;
      ctx.beginPath();
      ctx.moveTo(w * 0.16, fy);
      ctx.lineTo(w * 0.34, fy * 0.60);
      ctx.lineTo(w * 0.48, fy * 0.72);
      ctx.lineTo(w * 0.66, fy * 0.56);
      ctx.lineTo(w * 0.86, fy);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = pal.midMt;
      ctx.beginPath();
      ctx.moveTo(w * 0.24, fy);
      ctx.lineTo(w * 0.42, fy * 0.72);
      ctx.lineTo(cx, fy * 0.82);
      ctx.lineTo(w * 0.64, fy * 0.68);
      ctx.lineTo(w * 0.82, fy);
      ctx.closePath();
      ctx.fill();
    }

    // Luồng sáng hẻm núi từ chân trời giữa 2 tượng
    const glowG = ctx.createRadialGradient(cx, fy * 0.78, 8, cx, fy * 0.72, Math.min(w * 0.36, 175));
    glowG.addColorStop(0, pal.mist);
    glowG.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = glowG;
    ctx.fillRect(0, fy * 0.2, w, fy * 0.8);

    // 3. HAI BỨC TƯỢNG ARGONATH ĐỐI DIỆN THẲNG NGƯỜI XEM — GIƠ TAY TRÁI RA TRƯỚC ("DỪNG BƯỚC!")
    // Bám sát thần thái poster bản gốc:
    // - Cả 2 tượng quay mặt thẳng (hơi chếch 3/4) nhìn xuống dòng sông & người xem
    // - Đều giơ bàn tay mở thẳng đứng CAO HƠN ĐỈNH MŨ, lòng bàn tay hướng thẳng ra trước, ống tay áo choàng rủ dọc đồ sộ như cột đá!
    // - Mũ giáp Gondor có cánh ôm gọn 2 bên, hốc mắt đổ bóng đen sâu uy nghiêm, sống mũi & cằm/râu bắt sáng sắc nét
    // - Tượng trái (gần hơn, oai vệ): thân giáp thắt lưng + vách đá tiền cảnh tối cắt chéo tạo chiều sâu
    // - Tượng phải (xa hơn nhẹ, có râu dài): tay phải nắm chặt chuôi trường kiếm dựng thẳng ngay trước ngực!
    const drawFrontArgonathKing = (cfg) => {
      const { x, baseY, sc, isBearded, hasSword, hasForeCliff, armOnRight } = cfg;
      // armOnRight = true: tay giơ lên nằm ở bên +X (y hệt cả 2 tượng trong poster gốc!)
      // litDir: hướng nguồn sáng chính (từ khe sông trung tâm hắt lên tượng!)
      const s = sc;
      const litSide = x < cx ? 1 : -1;

      ctx.save();
      ctx.translate(x, baseY);
      ctx.scale(s, s);

      // 3A. Chấn đá & vách núi tự nhiên đỡ dưới chân tượng (liền khối núi đá!)
      ctx.fillStyle = pal.vDark;
      ctx.beginPath();
      ctx.moveTo(-58, 6);
      ctx.lineTo(-52, -32);
      ctx.lineTo(-34, -44);
      ctx.lineTo(32, -40);
      ctx.lineTo(44, -18);
      ctx.lineTo(52, 6);
      ctx.closePath();
      ctx.fill();

      // Mặt đá sáng trên bệ phía hướng sông
      ctx.fillStyle = pal.vMid;
      ctx.beginPath();
      ctx.moveTo(litSide > 0 ? 4 : -48, -40);
      ctx.lineTo(litSide > 0 ? 32 : -12, -38);
      ctx.lineTo(litSide > 0 ? 44 : -6, -16);
      ctx.lineTo(litSide > 0 ? 50 : -52, 6);
      ctx.lineTo(litSide > 0 ? 12 : -22, 6);
      ctx.closePath();
      ctx.fill();

      // 3B. THÂN TƯỢNG ĐỒ SỘ CHẠM KHẮC TỪ ĐÁ (y = -18 lên tới vai -180)
      const torsoG = ctx.createLinearGradient(litSide > 0 ? -42 : 42, -160, litSide > 0 ? 34 : -34, -30);
      torsoG.addColorStop(0, pal.vInk);
      torsoG.addColorStop(0.28, pal.vDark);
      torsoG.addColorStop(0.66, pal.vMid);
      torsoG.addColorStop(1, pal.vHi);

      // Khối thân + áo choàng chính (hình trụ hùng vĩ hơi thuôn lên vai)
      ctx.fillStyle = torsoG;
      ctx.beginPath();
      ctx.moveTo(-36, -16);
      ctx.lineTo(-38, -124);
      ctx.quadraticCurveTo(-36, -162, -20, -178);
      ctx.lineTo(22, -178);
      ctx.quadraticCurveTo(36, -162, 34, -118);
      ctx.lineTo(32, -16);
      ctx.closePath();
      ctx.fill();

      // Bàn chân đá đặt trên bệ đá sát mép sông (như tượng trái trong poster!)
      if (!hasSword) {
        ctx.fillStyle = pal.vMid;
        ctx.beginPath();
        ctx.moveTo(6, -18);
        ctx.lineTo(26, -18);
        ctx.quadraticCurveTo(34, -10, 32, -2);
        ctx.lineTo(6, -2);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = pal.vInk;
        ctx.fillRect(6, -5, 26, 3);
      }

      // 3C. ÁO GIÁP NGỰC, THẮT LƯNG & NẾP ÁO DỌC CHẠM KHẮC CHIAROSCURO
      if (!hasSword) {
        // Tượng trái: ngực giáp sáng nổi rõ + đai thắt lưng vuông có khóa giữa
        const chestG = ctx.createLinearGradient(-26, -168, 8, -108);
        chestG.addColorStop(0, pal.vHi);
        chestG.addColorStop(0.55, pal.vMid);
        chestG.addColorStop(1, pal.vDark);
        ctx.fillStyle = chestG;
        ctx.beginPath();
        ctx.moveTo(-24, -166);
        ctx.quadraticCurveTo(-8, -174, 8, -164);
        ctx.lineTo(4, -116);
        ctx.lineTo(-24, -116);
        ctx.closePath();
        ctx.fill();

        // Viền cổ áo giáp chữ V
        ctx.strokeStyle = pal.vDark;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(-22, -162);
        ctx.quadraticCurveTo(-8, -154, 6, -162);
        ctx.stroke();

        // Thắt lưng đá bản lớn & khóa thắt lưng
        ctx.fillStyle = pal.vMid;
        ctx.fillRect(-26, -118, 30, 8.5);
        ctx.fillStyle = pal.vInk;
        ctx.fillRect(-26, -110.5, 30, 2.2);
        ctx.fillStyle = pal.vSpec;
        ctx.fillRect(-17, -117.5, 8.5, 7);
        ctx.strokeStyle = pal.vInk;
        ctx.lineWidth = 1.2;
        ctx.strokeRect(-17, -117.5, 8.5, 7);

        // Nếp váy giáp trước đùi
        ctx.fillStyle = pal.vHi;
        ctx.beginPath();
        ctx.moveTo(-23, -108);
        ctx.lineTo(0, -108);
        ctx.lineTo(-4, -52);
        ctx.lineTo(-24, -64);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = pal.vDark;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(-12, -106); ctx.lineTo(-14, -58);
        ctx.moveTo(-4, -106); ctx.lineTo(-6, -54);
        ctx.stroke();
      } else {
        // Tượng phải: các nếp áo choàng dọc khắc sâu chạy thẳng từ ngực xuống chân đá
        const robeCols = [-32, -24, -16, -8, 0, 8];
        robeCols.forEach((rx, idx) => {
          ctx.fillStyle = idx % 2 === 0 ? pal.vHi : pal.vMid;
          ctx.fillRect(rx, -148, 5.5, 128);
          ctx.fillStyle = pal.vInk;
          ctx.globalAlpha = 0.68;
          ctx.fillRect(rx + 5.2, -148, 2.2, 128);
          ctx.globalAlpha = 1;
        });

        // Tay phải nắm chuôi trường kiếm dựng thẳng ngay trước ngực (cực ngầu như poster gốc!)
        // Lưỡi kiếm bản rộng chạy dọc xuống thân áo
        ctx.fillStyle = pal.vMid;
        ctx.beginPath();
        ctx.moveTo(-15.5, -102);
        ctx.lineTo(-8.5, -102);
        ctx.lineTo(-9.5, -34);
        ctx.lineTo(-12, -24);
        ctx.lineTo(-14.5, -34);
        ctx.closePath();
        ctx.fill();
        // Sống kiếm sáng 1 nửa, tối 1 nửa tạo cạnh kim loại sắc
        ctx.fillStyle = pal.vSpec;
        ctx.beginPath();
        ctx.moveTo(-15.5, -102);
        ctx.lineTo(-12, -102);
        ctx.lineTo(-12, -24);
        ctx.lineTo(-14.5, -34);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = pal.vInk;
        ctx.fillRect(-12, -102, 1.3, 74);

        // Thanh chắn tay (Crossguard) bản dày ngang ngực
        ctx.fillStyle = pal.vHi;
        ctx.beginPath();
        ctx.moveTo(-25, -105);
        ctx.lineTo(1, -105);
        ctx.lineTo(-1, -100);
        ctx.lineTo(-23, -100);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = pal.vInk;
        ctx.fillRect(-23, -100.5, 22, 2.2);

        // Chuôi kiếm + quả đấm pommel phía trên bàn tay
        ctx.fillStyle = pal.vDark;
        ctx.fillRect(-14.5, -124, 5, 19);
        ctx.fillStyle = pal.vHi;
        ctx.beginPath();
        ctx.arc(-12, -125, 3.6, 0, Math.PI * 2);
        ctx.fill();

        // Cánh tay phải gấp ngang ngực & bàn tay đá nắm chặt chuôi kiếm
        ctx.fillStyle = pal.vHi;
        ctx.beginPath();
        ctx.moveTo(-36, -138);
        ctx.quadraticCurveTo(-40, -116, -24, -110);
        ctx.lineTo(-6, -110);
        ctx.lineTo(-6, -120);
        ctx.lineTo(-22, -120);
        ctx.lineTo(-24, -142);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = pal.vInk;
        ctx.beginPath();
        ctx.moveTo(-38, -112);
        ctx.lineTo(-6, -110);
        ctx.lineTo(-6, -106);
        ctx.lineTo(-34, -106);
        ctx.closePath();
        ctx.fill();
        // Các đốt ngón tay nắm chuôi
        ctx.strokeStyle = pal.vDark;
        ctx.lineWidth = 1.0;
        [-118, -115.5, -113].forEach((ky) => {
          ctx.beginPath();
          ctx.moveTo(-16, ky); ctx.lineTo(-7, ky);
          ctx.stroke();
        });
      }

      // 3D. ĐẦU TƯỢNG & MŨ GIÁP CÁNH GONDOR NHÌN THẲNG (FRONT-FACING — MẮT ĐỔ BÓNG ĐEN SÂU!)
      const headX = -4;
      const headY = -196;

      // Cổ đá tối phía dưới cằm
      ctx.fillStyle = pal.vInk;
      ctx.fillRect(headX - 8, headY + 12, 16, 12);

      // Khuôn mặt đá (cằm / hàm / râu dài)
      ctx.fillStyle = pal.vMid;
      ctx.beginPath();
      ctx.moveTo(headX - 10, headY - 2);
      ctx.lineTo(headX + 10, headY - 2);
      ctx.lineTo(headX + 8.5, headY + 11);
      ctx.lineTo(headX, headY + 15.5);
      ctx.lineTo(headX - 8.5, headY + 11);
      ctx.closePath();
      ctx.fill();

      // Mảng sáng 1 bên má, sống mũi & môi nghiêm nghị
      ctx.fillStyle = pal.vHi;
      ctx.beginPath();
      ctx.moveTo(headX - 2, headY - 1);
      ctx.lineTo(headX + 4, headY - 1);
      ctx.lineTo(headX + 3, headY + 14);
      ctx.lineTo(headX - 6, headY + 11);
      ctx.closePath();
      ctx.fill();

      // HỐC MẮT BÓNG ĐEN SÂU ĐẶC TRƯNG TƯỢNG ĐÁ (không vẽ mắt tròn hoạt hình!)
      ctx.fillStyle = pal.vInk;
      ctx.beginPath();
      ctx.moveTo(headX - 10, headY - 3);
      ctx.lineTo(headX + 10, headY - 3);
      ctx.lineTo(headX + 9, headY + 4.2);
      ctx.lineTo(headX + 2.2, headY + 3.2);
      ctx.lineTo(headX, headY + 1.0);
      ctx.lineTo(headX - 2.2, headY + 3.2);
      ctx.lineTo(headX - 9, headY + 4.2);
      ctx.closePath();
      ctx.fill();

      // Sống mũi thẳng & miệng tạc đá
      ctx.fillStyle = pal.vSpec;
      ctx.fillRect(headX - 1.1, headY + 0.5, 2.2, 6.2);
      ctx.fillStyle = pal.vInk;
      ctx.fillRect(headX - 3.8, headY + 9.4, 7.6, 1.3);

      // Nếu là tượng có râu (tượng phải): bộ râu đá dài chạm rãnh dọc xuống ngực!
      if (isBearded) {
        ctx.fillStyle = pal.vMid;
        ctx.beginPath();
        ctx.moveTo(headX - 9, headY + 8);
        ctx.lineTo(headX + 9, headY + 8);
        ctx.lineTo(headX + 7, headY + 26);
        ctx.lineTo(headX, headY + 33);
        ctx.lineTo(headX - 7, headY + 26);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = pal.vHi;
        ctx.beginPath();
        ctx.moveTo(headX - 7, headY + 9);
        ctx.lineTo(headX + 1, headY + 9);
        ctx.lineTo(headX - 1, headY + 31);
        ctx.lineTo(headX - 6.5, headY + 25);
        ctx.closePath();
        ctx.fill();

        ctx.strokeStyle = pal.vInk;
        ctx.lineWidth = 1.0;
        [-4.5, -1.5, 1.8, 4.8].forEach((bx) => {
          ctx.beginPath();
          ctx.moveTo(headX + bx, headY + 10);
          ctx.lineTo(headX + bx * 0.72, headY + 28);
          ctx.stroke();
        });
      }

      // Mũ giáp Gondor nhìn thẳng (vòm đỉnh nhọn + 2 tấm bảo vệ má + đôi cánh đá ôm 2 bên!)
      // 2 cánh đá dựng đứng sát 2 bên thái dương
      ctx.fillStyle = pal.vHi;
      ctx.beginPath();
      ctx.moveTo(headX - 12, headY + 2);
      ctx.lineTo(headX - 15.5, headY - 19);
      ctx.lineTo(headX - 11.5, headY - 12);
      ctx.lineTo(headX - 10, headY + 2);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = pal.vDark;
      ctx.beginPath();
      ctx.moveTo(headX + 12, headY + 2);
      ctx.lineTo(headX + 15.5, headY - 17);
      ctx.lineTo(headX + 11.5, headY - 11);
      ctx.lineTo(headX + 10, headY + 2);
      ctx.closePath();
      ctx.fill();

      // Vòm mũ giáp chính & sống giữa nổi khối
      const helmG = ctx.createLinearGradient(headX - 13, headY - 22, headX + 13, headY + 4);
      helmG.addColorStop(0, pal.vSpec);
      helmG.addColorStop(0.45, pal.vHi);
      helmG.addColorStop(0.75, pal.vMid);
      helmG.addColorStop(1, pal.vDark);
      ctx.fillStyle = helmG;
      ctx.beginPath();
      ctx.moveTo(headX - 13.5, headY + 13);   // đáy giáp má trái
      ctx.lineTo(headX - 13.8, headY - 6);
      ctx.quadraticCurveTo(headX - 12, headY - 18, headX, headY - 24.5); // đỉnh nhọn mũ Gondor
      ctx.quadraticCurveTo(headX + 12, headY - 18, headX + 13.8, headY - 6);
      ctx.lineTo(headX + 13.5, headY + 13);   // đáy giáp má phải
      ctx.lineTo(headX + 9.2, headY + 11);
      ctx.lineTo(headX + 9.8, headY - 2.5);
      ctx.lineTo(headX, headY - 5.5);         // mũi nhọn vòm trán chữ V
      ctx.lineTo(headX - 9.8, headY - 2.5);
      ctx.lineTo(headX - 9.2, headY + 11);
      ctx.closePath();
      ctx.fill();

      // Sống giữa mũ giáp & đường gờ bóng sắc nét
      ctx.strokeStyle = pal.vInk;
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(headX, headY - 24);
      ctx.lineTo(headX, headY - 5.5);
      ctx.moveTo(headX - 10, headY - 2.5);
      ctx.lineTo(headX, headY - 5.5);
      ctx.lineTo(headX + 10, headY - 2.5);
      ctx.stroke();

      // 3E. CÁNH TAY GIƠ THẲNG RA TRƯỚC & ỐNG TAY ÁO CHOÀNG RỦ DỌC KHỔNG LỒ (ĐẶC SẢN ARGONATH!)
      // Tay đặt ở bên +X (giơ lên phía trước, lòng bàn tay đối diện người xem!)
      const ax = armOnRight ? 23 : -23;
      const aDir = armOnRight ? 1 : -1;

      // Màn vải tay áo choàng đá khổng lồ rủ THẲNG ĐỨNG từ cổ tay xuống tận gối (5-6 nếp cột đá siêu ấn tượng!)
      const sleeveTopY = -204;
      const sleeveBotY = -30;
      const sleeveLeft = ax - 20;
      const sleeveRight = ax + 14;

      // Bóng sâu nhất phía trong nếp tay áo
      ctx.fillStyle = pal.vInk;
      ctx.beginPath();
      ctx.moveTo(sleeveLeft - 3, sleeveTopY + 14);
      ctx.lineTo(sleeveRight + 2, sleeveTopY + 8);
      ctx.lineTo(sleeveRight + 4, sleeveBotY);
      ctx.lineTo(sleeveLeft - 5, sleeveBotY + 4);
      ctx.closePath();
      ctx.fill();

      // Khối cột tay áo với 6 nếp gấp dọc chiaroscuro sáng-tối đan xen (y hệt poster!)
      const numPleats = 6;
      const pleatW = (sleeveRight - sleeveLeft) / numPleats;
      for (let i = 0; i < numPleats; i++) {
        const px1 = sleeveLeft + i * pleatW;
        const frac = i / (numPleats - 1);
        const topDrop = (1 - frac) * 16;
        const pTop = sleeveTopY + 6 + topDrop;
        const pBot = sleeveBotY - (frac > 0.65 ? (frac - 0.65) * 28 : 0);

        // Nửa nếp bắt sáng -> tối dần sang mép ngoài
        ctx.fillStyle = i <= 1 ? pal.vSpec : i <= 3 ? pal.vHi : i === 4 ? pal.vMid : pal.vDark;
        ctx.beginPath();
        ctx.moveTo(px1, pTop);
        ctx.lineTo(px1 + pleatW * 0.72, pTop - 1.5);
        ctx.lineTo(px1 + pleatW * 0.68, pBot);
        ctx.lineTo(px1 - 1.2, pBot + 2);
        ctx.closePath();
        ctx.fill();

        // Rãnh bóng mực sâu tách từng nếp áo
        ctx.fillStyle = pal.vInk;
        ctx.globalAlpha = i >= 4 ? 0.88 : 0.72;
        ctx.fillRect(px1 + pleatW * 0.68, pTop, pleatW * 0.34, pBot - pTop);
        ctx.globalAlpha = 1;
      }

      // Lòng tối sâu ngay dưới ống tay áo (góc tối dưới cổ tay)
      ctx.fillStyle = pal.vInk;
      ctx.beginPath();
      ctx.ellipse(ax + 1, sleeveTopY + 6, 11.5, 4.8, -0.08, 0, Math.PI * 2);
      ctx.fill();

      // Cổ tay giáp đá (2 vòng băng chạm khắc ngang)
      const wristY = -205;
      ctx.fillStyle = pal.vMid;
      ctx.fillRect(ax - 8.5, wristY - 6, 17, 11);
      ctx.fillStyle = pal.vHi;
      ctx.fillRect(ax - 8.5, wristY - 6, 7.5, 11);
      ctx.fillStyle = pal.vInk;
      ctx.fillRect(ax - 8.5, wristY - 1.5, 17, 1.8);
      ctx.fillRect(ax - 8.5, wristY + 3.5, 17, 2.0);

      // BÀN TAY MỞ HƯỚNG THẲNG VỀ NGƯỜI XEM ("HALT!" — CAO VƯỢT ĐỈNH MŨ!)
      const palmG = ctx.createLinearGradient(ax - 10, wristY - 38, ax + 11, wristY - 6);
      palmG.addColorStop(0, pal.vSpec);
      palmG.addColorStop(0.45, pal.vHi);
      palmG.addColorStop(0.78, pal.vMid);
      palmG.addColorStop(1, pal.vDark);

      ctx.fillStyle = palmG;
      ctx.beginPath();
      // Gốc lòng bàn tay (trên cổ tay)
      ctx.moveTo(ax - 8.2, wristY - 6);
      // Ngón cái nằm phía TRONG (gần đầu tượng hơn, chuẩn giải phẫu bàn tay trái giơ lòng ra trước!)
      ctx.lineTo(ax - 12.6 * aDir, wristY - 15.5);
      ctx.quadraticCurveTo(ax - 14.0 * aDir, wristY - 23.0, ax - 10.6 * aDir, wristY - 24.5);
      ctx.quadraticCurveTo(ax - 7.8 * aDir, wristY - 24.0, ax - 6.8 * aDir, wristY - 18.5);
      // 4 ngón tay thẳng đứng khép sát uy nghi (Trỏ - Giữa cao nhất - Áp út - Út)
      ctx.lineTo(ax - 6.6 * aDir, wristY - 34.0);
      ctx.quadraticCurveTo(ax - 5.2 * aDir, wristY - 37.2, ax - 3.6 * aDir, wristY - 34.5);
      ctx.lineTo(ax - 3.2 * aDir, wristY - 37.5);
      ctx.quadraticCurveTo(ax - 1.4 * aDir, wristY - 40.5, ax + 0.5 * aDir, wristY - 37.2);
      ctx.lineTo(ax + 1.0 * aDir, wristY - 35.8);
      ctx.quadraticCurveTo(ax + 2.8 * aDir, wristY - 38.4, ax + 4.4 * aDir, wristY - 35.2);
      ctx.lineTo(ax + 4.8 * aDir, wristY - 30.8);
      ctx.quadraticCurveTo(ax + 6.6 * aDir, wristY - 33.2, ax + 8.0 * aDir, wristY - 29.5);
      // Cạnh ngoài bàn tay xuống cổ tay
      ctx.lineTo(ax + 8.4 * aDir, wristY - 12.5);
      ctx.lineTo(ax + 7.4 * aDir, wristY - 6);
      ctx.closePath();
      ctx.fill();

      // Đường khắc tách 4 ngón tay + đường chỉ lòng bàn tay & bóng cạnh ngoài bàn tay
      ctx.strokeStyle = pal.vInk;
      ctx.lineWidth = 1.05;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(ax - 3.4 * aDir, wristY - 34.5); ctx.lineTo(ax - 3.4 * aDir, wristY - 20.5);
      ctx.moveTo(ax + 0.6 * aDir, wristY - 36.8); ctx.lineTo(ax + 0.4 * aDir, wristY - 20.5);
      ctx.moveTo(ax + 4.4 * aDir, wristY - 34.5); ctx.lineTo(ax + 4.1 * aDir, wristY - 20.0);
      // Nếp gấp lòng bàn tay & gò ngón cái
      ctx.moveTo(ax - 6.5 * aDir, wristY - 19.5);
      ctx.quadraticCurveTo(ax, wristY - 18.2, ax + 6.5 * aDir, wristY - 19.8);
      ctx.moveTo(ax - 6.8 * aDir, wristY - 18.2);
      ctx.quadraticCurveTo(ax - 2.0 * aDir, wristY - 13.5, ax - 3.5 * aDir, wristY - 7.5);
      ctx.stroke();

      // Viền bóng tối dọc cạnh ngoài bàn tay & viền sáng rìa trong
      ctx.strokeStyle = pal.rim;
      ctx.lineWidth = 1.15;
      ctx.beginPath();
      ctx.moveTo(ax - 12.4 * aDir, wristY - 15.8);
      ctx.quadraticCurveTo(ax - 13.6 * aDir, wristY - 22.8, ax - 10.6 * aDir, wristY - 24.3);
      ctx.moveTo(ax - 6.4 * aDir, wristY - 33.8);
      ctx.quadraticCurveTo(ax - 5.2 * aDir, wristY - 37.0, ax - 3.6 * aDir, wristY - 34.5);
      ctx.moveTo(ax - 3.1 * aDir, wristY - 37.4);
      ctx.quadraticCurveTo(ax - 1.4 * aDir, wristY - 40.3, ax + 0.4 * aDir, wristY - 37.2);
      ctx.stroke();

      // 3F. Vết nứt đá & chấm vân phong hóa kiểu tranh khắc poster (deterministic, sắc nét!)
      ctx.strokeStyle = pal.vInk;
      ctx.globalAlpha = 0.42;
      ctx.lineWidth = 0.85;
      ctx.beginPath();
      ctx.moveTo(-26, -86); ctx.lineTo(-18, -82); ctx.lineTo(-14, -85);
      ctx.moveTo(4, -52); ctx.lineTo(14, -48); ctx.lineTo(19, -51);
      ctx.moveTo(-10, -34); ctx.lineTo(2, -28);
      ctx.stroke();
      ctx.globalAlpha = 1;

      // 3G. Tay phải tượng trái chống đốc vũ khí trên vách đá + vách núi 2 bên hẻm sông chuẩn phim LOTR
      if (hasForeCliff) {
        // Tay phải vươn nhẹ sang trái nắm đốc vũ khí cắm trên vách đá (giống cảnh Cổng Argonath trong phim!)
        ctx.fillStyle = pal.vMid;
        ctx.beginPath();
        ctx.moveTo(-34, -150);
        ctx.lineTo(-54, -122);
        ctx.lineTo(-52, -110);
        ctx.lineTo(-30, -126);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = pal.vHi;
        ctx.beginPath();
        ctx.arc(-53, -116, 4.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = pal.vInk;
        ctx.beginPath();
        ctx.moveTo(-110, 12);
        ctx.lineTo(-110, -116);
        ctx.lineTo(-56, -112);
        ctx.lineTo(-34, -88);
        ctx.lineTo(-22, -52);
        ctx.lineTo(-28, -22);
        ctx.lineTo(-12, 12);
        ctx.closePath();
        ctx.fill();
      } else {
        // Vách núi hẻm sông ôm phía ngoài tượng phải
        ctx.fillStyle = pal.vInk;
        ctx.beginPath();
        ctx.moveTo(32, -122);
        ctx.lineTo(115, -142);
        ctx.lineTo(115, 12);
        ctx.lineTo(22, 12);
        ctx.lineTo(30, -48);
        ctx.closePath();
        ctx.fill();
      }

      ctx.restore();
    };

    // Hai tượng Vua Argonath (Isildur & Anárion) CAO BẰNG NHAU TUYỆT ĐỐI, đối xứng hai bên hẻm sông Anduin!
    const statScale = Math.min(w / 320, fy / 260, 1.44);
    const leftX = Math.max(60, Math.min(w * 0.21, 185));
    const rightX = w - Math.max(68, Math.min(w * 0.21, 185));

    drawFrontArgonathKing({
      x: rightX,
      baseY: fy + 2,
      sc: statScale,
      isBearded: true,
      hasSword: true,
      hasForeCliff: false,
      armOnRight: true,
    });

    drawFrontArgonathKing({
      x: leftX,
      baseY: fy + 2,
      sc: statScale,
      isBearded: false,
      hasSword: false,
      hasForeCliff: true,
      armOnRight: true,
    });

    // 4. Sương mù mỏng ở chân hẻm núi + hạt nhiễu giấy poster tinh tế
    const mistG = ctx.createLinearGradient(0, fy * 0.68, 0, fy);
    mistG.addColorStop(0, "rgba(0,0,0,0)");
    mistG.addColorStop(1, pal.mist);
    ctx.fillStyle = mistG;
    ctx.fillRect(0, fy * 0.68, w, fy * 0.32);

    const topVig = ctx.createLinearGradient(0, 0, 0, 28);
    topVig.addColorStop(0, isDark ? "rgba(6, 4, 4, 0.56)" : isMid ? "rgba(2, 6, 16, 0.50)" : "rgba(24, 38, 36, 0.24)");
    topVig.addColorStop(1, "rgba(0, 0, 0, 0)");
    ctx.fillStyle = topVig;
    ctx.fillRect(0, 0, w, 28);

    // 5. SÀN TỦ KÍNH: DÒNG SÔNG ANDUIN / SÔNG LỬA MORDOR / HỒ TRĂNG RIVENDELL + THUYỀN HỘI ĐỒNG NHẪN
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, fy, w, fh);
    ctx.clip();

    const flG = ctx.createLinearGradient(0, fy, 0, h);
    flG.addColorStop(0, pal.fl0);
    flG.addColorStop(0.48, pal.fl1);
    flG.addColorStop(1, pal.fl2);
    ctx.fillStyle = flG;
    ctx.fillRect(0, fy, w, fh);

    // Dải phản chiếu ánh sáng ở giữa lòng sông
    const riverW = Math.min(w * 0.44, 210);
    const rvG = ctx.createLinearGradient(cx - riverW, fy, cx + riverW, fy);
    rvG.addColorStop(0, "rgba(0,0,0,0)");
    rvG.addColorStop(0.25, pal.rvEdge);
    rvG.addColorStop(0.5, pal.rvCore);
    rvG.addColorStop(0.75, pal.rvEdge);
    rvG.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = rvG;
    ctx.beginPath();
    ctx.moveTo(cx - riverW * 0.36, fy);
    ctx.lineTo(cx + riverW * 0.36, fy);
    ctx.lineTo(cx + riverW, h);
    ctx.lineTo(cx - riverW, h);
    ctx.closePath();
    ctx.fill();

    // Bóng đổ hai vách núi & tượng Argonath hắt xuống hai bên mặt sông
    const sideRefW = Math.max(58, Math.min(w * 0.30, 175));
    const lRef = ctx.createLinearGradient(0, fy, sideRefW, fy);
    lRef.addColorStop(0, "rgba(6, 10, 9, 0.80)");
    lRef.addColorStop(0.65, "rgba(10, 14, 13, 0.36)");
    lRef.addColorStop(1, "rgba(0, 0, 0, 0)");
    ctx.fillStyle = lRef;
    ctx.fillRect(0, fy, sideRefW, fh);

    const rRef = ctx.createLinearGradient(w, fy, w - sideRefW, fy);
    rRef.addColorStop(0, "rgba(6, 10, 9, 0.80)");
    rRef.addColorStop(0.65, "rgba(10, 14, 13, 0.36)");
    rRef.addColorStop(1, "rgba(0, 0, 0, 0)");
    ctx.fillStyle = rRef;
    ctx.fillRect(w - sideRefW, fy, sideRefW, fh);

    // Gợn sóng lăn tăn ngang mặt nước
    ctx.strokeStyle = pal.ripple;
    ctx.lineWidth = 1.0;
    for (let i = 0; i < 8; i++) {
      const ry = fy + 5 + i * (fh / 7.8);
      const rw = (16 + i * 12) * (w > 500 ? 1.35 : 1);
      const shift = i % 2 === 0 ? -6 : 6;
      ctx.beginPath();
      ctx.moveTo(cx - rw * 0.5 + shift, ry);
      ctx.lineTo(cx + rw * 0.5 + shift, ry);
      ctx.stroke();
    }

    // 2 chiếc thuyền của Hội Đồng Nhẫn chèo giữa dòng sông (có bóng người & mái chèo nhỏ xíu như poster!)
    const drawBoat = (bx, by, bs) => {
      ctx.save();
      ctx.translate(bx, by);
      ctx.scale(bs, bs);
      // Bóng thuyền trên mặt nước
      ctx.fillStyle = "rgba(0, 0, 0, 0.38)";
      ctx.beginPath();
      ctx.ellipse(0, 3.2, 9.5, 1.8, 0, 0, Math.PI * 2);
      ctx.fill();
      // Thân thuyền gỗ
      ctx.fillStyle = pal.vInk;
      ctx.beginPath();
      ctx.moveTo(-9, -1.2);
      ctx.quadraticCurveTo(0, 4.2, 9, -1.2);
      ctx.quadraticCurveTo(0, 0.2, -9, -1.2);
      ctx.closePath();
      ctx.fill();
      // 3 bóng người ngồi trong thuyền
      ctx.beginPath();
      ctx.arc(-3.5, -2.5, 1.5, 0, Math.PI * 2);
      ctx.arc(0, -3.0, 1.6, 0, Math.PI * 2);
      ctx.arc(3.5, -2.2, 1.4, 0, Math.PI * 2);
      ctx.fill();
      // Mái chèo chạm mặt nước
      ctx.strokeStyle = pal.vInk;
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      ctx.moveTo(3, -1); ctx.lineTo(11, 3.2);
      ctx.stroke();
      ctx.restore();
    };
    drawBoat(cx - 24, fy + fh * 0.36, 0.96);
    drawBoat(cx + 2, fy + fh * 0.42, 1.05);
    drawBoat(cx + 27, fy + fh * 0.34, 0.90);
    ctx.restore();

    // Đường mép nước chân hẻm núi
    ctx.fillStyle = pal.rim;
    ctx.globalAlpha = 0.55;
    ctx.fillRect(0, fy, w, 1.2);
    ctx.globalAlpha = 1;

    const url = c.toDataURL("image/png");
    releaseCanvas(c);
    _cabBgCache.set(cacheKey, url);
    return url;
  }

  if (surf === "wizard") {
    // Nội thất 4 Nhà Hogwarts: Gryffindor (dark) · Slytherin (emerald) · Ravenclaw (midnight) · Hufflepuff (light)
    // Mỗi nhà có kiến trúc cửa sổ Gothic, cờ treo 2 bên trụ đá, Chậu Tưởng Ký Pensieve & Logo Gia huy riêng ở trung tâm!
    const houseId = key === "emerald" ? "slytherin" : key === "midnight" ? "ravenclaw" : key === "dark" ? "gryffindor" : "hufflepuff";
    const hc =
      houseId === "slytherin"
        ? {
            name: "SLYTHERIN",
            wallTop: "#05110B", wallMid: "#0C2117", wallBot: "#05100A",
            pillarFill: "#071810", pillarHi: "rgba(182,232,208,0.18)",
            stoneLine: "rgba(164,226,196,0.055)",
            archStroke: "rgba(196,220,228,0.56)", stoneBevel: "rgba(2,8,5,0.78)",
            sky0: "#030D08", sky1: "#0B261A", sky2: "#164832",
            gridStroke: "rgba(176,232,204,0.095)", mullion: "rgba(6,20,14,0.86)",
            starCol: "rgba(214,248,232,0.78)",
            magicRgb: "138,236,186", warmRgb: "38,158,104", coreCol: "rgba(232,255,244,0.92)",
            metalHex: "#C8DCE2", metalHi: "#F0FAFC", metalDark: "#5A7680",
            pri: "#16623C", priDark: "#0A331E", sec: "#D4E6EC",
            bannerA: "#16623C", bannerB: "#C8DCE2",
            fl0: "#04100A", fl1: "#0C2418", fl2: "#030A06",
          }
        : houseId === "ravenclaw"
        ? {
            name: "RAVENCLAW",
            wallTop: "#050B18", wallMid: "#0C1832", wallBot: "#060D1D",
            pillarFill: "#081226", pillarHi: "rgba(186,222,255,0.18)",
            stoneLine: "rgba(180,214,255,0.05)",
            archStroke: "rgba(218,168,94,0.56)", stoneBevel: "rgba(2,5,14,0.78)",
            sky0: "#030714", sky1: "#0C1D42", sky2: "#193870",
            gridStroke: "rgba(170,210,255,0.095)", mullion: "rgba(10,22,46,0.86)",
            starCol: "rgba(228,244,255,0.86)",
            magicRgb: "174,220,255", warmRgb: "92,154,238", coreCol: "rgba(245,252,255,0.92)",
            metalHex: "#D8A256", metalHi: "#FAE0A8", metalDark: "#7C5620",
            pri: "#1C4688", priDark: "#0D244C", sec: "#E2AE62",
            bannerA: "#1C4688", bannerB: "#D8A256",
            fl0: "#050C1C", fl1: "#0F2040", fl2: "#040814",
          }
        : houseId === "hufflepuff"
        ? {
            name: "HUFFLEPUFF",
            wallTop: "#1F180D", wallMid: "#332714", wallBot: "#1B150B",
            pillarFill: "#251D10", pillarHi: "rgba(255,224,116,0.22)",
            stoneLine: "rgba(255,226,128,0.06)",
            archStroke: "rgba(242,190,52,0.62)", stoneBevel: "rgba(14,10,4,0.74)",
            sky0: "#1D160B", sky1: "#423212", sky2: "#7A5B14",
            gridStroke: "rgba(255,224,116,0.10)", mullion: "rgba(24,18,10,0.84)",
            starCol: "rgba(255,244,184,0.72)",
            magicRgb: "255,218,86", warmRgb: "226,164,28", coreCol: "rgba(255,252,226,0.94)",
            metalHex: "#F0BC32", metalHi: "#FFF2AE", metalDark: "#8A6208",
            pri: "#EAB422", priDark: "#9E7208", sec: "#221D15",
            bannerA: "#E8B020", bannerB: "#1F1A13",
            fl0: "#19130A", fl1: "#2D2312", fl2: "#130E07",
          }
        : {
            name: "GRYFFINDOR",
            wallTop: "#160709", wallMid: "#280C10", wallBot: "#150608",
            pillarFill: "#1E090C", pillarHi: "rgba(255,212,118,0.18)",
            stoneLine: "rgba(255,216,142,0.05)",
            archStroke: "rgba(240,192,76,0.58)", stoneBevel: "rgba(10,2,3,0.78)",
            sky0: "#140609", sky1: "#3C0E14", sky2: "#6E1A1E",
            gridStroke: "rgba(255,216,134,0.095)", mullion: "rgba(24,7,9,0.86)",
            starCol: "rgba(255,238,186,0.74)",
            magicRgb: "255,204,96", warmRgb: "212,72,54", coreCol: "rgba(255,250,224,0.94)",
            metalHex: "#ECC048", metalHi: "#FFF1B2", metalDark: "#8C6014",
            pri: "#9E1C22", priDark: "#5A0D11", sec: "#F2C652",
            bannerA: "#9E1C22", bannerB: "#F0C24A",
            fl0: "#140608", fl1: "#280D11", fl2: "#0E0406",
          };

    // 1. Nền tường đá lâu đài mang sắc thái riêng của Nhà
    const wg = ctx.createLinearGradient(0, 0, 0, fy);
    wg.addColorStop(0, hc.wallTop);
    wg.addColorStop(0.55, hc.wallMid);
    wg.addColorStop(1, hc.wallBot);
    ctx.fillStyle = wg;
    ctx.fillRect(0, 0, w, fy);

    ctx.strokeStyle = hc.stoneLine;
    ctx.lineWidth = 1;
    for (let y = 26; y < fy; y += 26) {
      ctx.beginPath();
      ctx.moveTo(0, y + 0.5);
      ctx.lineTo(w, y + 0.5);
      ctx.stroke();
      const rowOff = (Math.floor(y / 26) % 2) * 28;
      for (let x = rowOff; x < w; x += 56) {
        ctx.beginPath();
        ctx.moveTo(x + 0.5, y);
        ctx.lineTo(x + 0.5, y + 26);
        ctx.stroke();
      }
    }

    // 2. Cửa sổ Vòm Nhọn Gothic ở trung tâm
    const tracePointedArch = (acx, topY, halfW, botY) => {
      const springY = topY + Math.min((botY - topY) * 0.44, halfW * 0.96);
      ctx.beginPath();
      ctx.moveTo(acx - halfW, botY);
      ctx.lineTo(acx - halfW, springY);
      ctx.quadraticCurveTo(acx - halfW, topY + (springY - topY) * 0.24, acx, topY);
      ctx.quadraticCurveTo(acx + halfW, topY + (springY - topY) * 0.24, acx + halfW, springY);
      ctx.lineTo(acx + halfW, botY);
      ctx.closePath();
    };

    const archHW = Math.min(w * 0.39, 256);
    const archTop = 14;
    ctx.save();
    tracePointedArch(w * 0.5, archTop, archHW, fy);
    const skyG = ctx.createLinearGradient(0, archTop, 0, fy);
    skyG.addColorStop(0, hc.sky0);
    skyG.addColorStop(0.52, hc.sky1);
    skyG.addColorStop(1, hc.sky2);
    ctx.fillStyle = skyG;
    ctx.fill();

    ctx.save();
    ctx.clip();

    // Bụi sao / ánh sáng hồ ngầm bên trong khung cửa sổ
    let seed = 0x484f4757 ^ houseId.charCodeAt(0);
    const starCnt = houseId === "ravenclaw" ? 68 : 44;
    for (let i = 0; i < starCnt; i++) {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      const sx = (w * 0.5 - archHW) + ((seed % 1000) / 1000) * (archHW * 2);
      seed = (seed * 1664525 + 1013904223) >>> 0;
      const sy = archTop + 10 + ((seed % 1000) / 1000) * (fy * 0.68);
      const sr = i % 6 === 0 ? 1.45 : i % 3 === 0 ? 1.0 : 0.65;
      ctx.fillStyle = hc.starCol;
      ctx.beginPath();
      ctx.arc(sx, sy, sr, 0, Math.PI * 2);
      ctx.fill();
    }

    // Lưới ô kính chì hình thoi tinh xảo
    ctx.strokeStyle = hc.gridStroke;
    ctx.lineWidth = 0.75;
    const diaStep = 18;
    for (let d = -fy; d < archHW * 2 + fy; d += diaStep) {
      ctx.beginPath();
      ctx.moveTo(w * 0.5 - archHW + d, archTop);
      ctx.lineTo(w * 0.5 - archHW + d - fy * 0.65, fy);
      ctx.moveTo(w * 0.5 - archHW + d, archTop);
      ctx.lineTo(w * 0.5 - archHW + d + fy * 0.65, fy);
      ctx.stroke();
    }

    // Thanh chia ô kính Gothic hai bên (chừa thoáng chính giữa để đặt Gia Huy Nhà Hogwarts thật nổi bật!)
    ctx.strokeStyle = hc.mullion;
    ctx.lineWidth = 3.0;
    const sideMullions = [w * 0.5 - archHW * 0.56, w * 0.5 + archHW * 0.56];
    sideMullions.forEach((mx) => {
      ctx.beginPath();
      ctx.moveTo(mx, archTop + 26);
      ctx.lineTo(mx, fy);
      ctx.stroke();
    });
    [fy * 0.80].forEach((ty) => {
      ctx.beginPath();
      ctx.moveTo(w * 0.5 - archHW, ty);
      ctx.lineTo(w * 0.5 + archHW, ty);
      ctx.stroke();
    });
    ctx.strokeStyle = hc.archStroke;
    ctx.lineWidth = 0.8;
    sideMullions.forEach((mx) => {
      ctx.beginPath();
      ctx.moveTo(mx, archTop + 26);
      ctx.lineTo(mx, fy);
      ctx.stroke();
    });
    ctx.restore();

    // Viền đá & kim loại quanh vòm nhọn
    ctx.strokeStyle = hc.stoneBevel;
    ctx.lineWidth = 5.5;
    ctx.stroke();
    ctx.strokeStyle = hc.archStroke;
    ctx.lineWidth = 1.6;
    ctx.stroke();

    tracePointedArch(w * 0.5, archTop + 8, archHW - 8, fy);
    ctx.strokeStyle = hc.archStroke;
    ctx.lineWidth = 0.85;
    ctx.stroke();
    ctx.restore();

    // 3. Hai trụ cột đá Gothic + Cờ treo màu sắc đặc trưng của từng Nhà ở 2 bên tủ kính!
    const pilW = Math.max(16, Math.round(w * 0.055));
    ctx.fillStyle = hc.pillarFill;
    ctx.fillRect(0, 0, pilW, fy);
    ctx.fillRect(w - pilW, 0, pilW, fy);
    ctx.fillStyle = hc.pillarHi;
    ctx.fillRect(pilW - 2, 0, 2, fy);
    ctx.fillRect(w - pilW, 0, 2, fy);
    ctx.fillStyle = hc.metalHex;
    ctx.globalAlpha = 0.48;
    ctx.fillRect(0, 26, pilW, 2);
    ctx.fillRect(w - pilW, 26, pilW, 2);
    ctx.fillRect(0, fy - 14, pilW, 2);
    ctx.fillRect(w - pilW, fy - 14, pilW, 2);
    ctx.globalAlpha = 1;

    // Cờ phướn đuôi én 2 bên trái/phải mang 2 sọc màu chuẩn Nhà
    const drawSideBanner = (bx, bw, bh) => {
      ctx.save();
      ctx.translate(bx, 22);
      // Thanh treo đồng
      ctx.fillStyle = hc.metalHex;
      ctx.fillRect(-bw * 0.62, -2.5, bw * 1.24, 3);
      // Thân cờ đuôi én
      ctx.beginPath();
      ctx.moveTo(-bw * 0.5, 0);
      ctx.lineTo(bw * 0.5, 0);
      ctx.lineTo(bw * 0.5, bh);
      ctx.lineTo(0, bh - 12);
      ctx.lineTo(-bw * 0.5, bh);
      ctx.closePath();
      ctx.fillStyle = hc.bannerA;
      ctx.fill();
      // 2 sọc màu phụ dọc thân cờ
      ctx.save();
      ctx.clip();
      ctx.fillStyle = hc.bannerB;
      ctx.globalAlpha = 0.88;
      ctx.fillRect(-bw * 0.28, 0, bw * 0.14, bh);
      ctx.fillRect(bw * 0.14, 0, bw * 0.14, bh);
      // Bóng gấp nếp vải tinh tế
      const foldG = ctx.createLinearGradient(-bw * 0.5, 0, bw * 0.5, 0);
      foldG.addColorStop(0, "rgba(0,0,0,0.28)");
      foldG.addColorStop(0.5, "rgba(255,255,255,0.08)");
      foldG.addColorStop(1, "rgba(0,0,0,0.34)");
      ctx.globalAlpha = 1;
      ctx.fillStyle = foldG;
      ctx.fillRect(-bw * 0.5, 0, bw, bh);
      ctx.restore();
      // Viền chỉ kim loại
      ctx.strokeStyle = hc.metalHex;
      ctx.lineWidth = 1.1;
      ctx.stroke();
      ctx.restore();
    };
    const banW = Math.max(18, Math.min(34, Math.round(w * 0.056)));
    const banH = Math.min(138, Math.round(fy * 0.42));
    const banOff = Math.max(pilW + banW * 0.72, Math.round((w * 0.5 - archHW) * 0.52));
    if (w >= 340) {
      drawSideBanner(banOff, banW, banH);
      drawSideBanner(w - banOff, banW, banH);
    }

    // 4. LOGO GIA HUY NHÀ HOGWARTS (KHIÊN + LINH VẬT + CUỘN TÊN NHÀ) NGAY CHÍNH GIỮA TỦ KÍNH!
    const drawHogwartsHouseCrest = (ccx, ccy, sc) => {
      ctx.save();
      ctx.translate(ccx, ccy);
      ctx.scale(sc, sc);
      ctx.lineCap = "round";
      ctx.lineJoin = "round";

      // Hào quang nền dịu sau tấm khiên
      const haloG = ctx.createRadialGradient(0, -4, 8, 0, -4, 78);
      haloG.addColorStop(0, `rgba(${hc.magicRgb}, 0.28)`);
      haloG.addColorStop(0.55, `rgba(${hc.warmRgb}, 0.12)`);
      haloG.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = haloG;
      ctx.beginPath();
      ctx.arc(0, -4, 78, 0, Math.PI * 2);
      ctx.fill();

      // Vòng hoa văn tròn mảnh bao quanh khiên
      ctx.strokeStyle = hc.archStroke;
      ctx.lineWidth = 1.0;
      ctx.setLineDash([3, 4]);
      ctx.beginPath();
      ctx.arc(0, -4, 58, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);

      // Hình dáng Khiên Gia Huy (Heater Shield)
      const traceShield = (inset = 0) => {
        const hw = 42 - inset;
        const topY = -50 + inset;
        const midY = -6;
        const botY = 46 - inset * 1.25;
        ctx.beginPath();
        ctx.moveTo(0, topY - 4 + inset * 0.4);
        ctx.quadraticCurveTo(hw * 0.55, topY + 2, hw, topY + 6);
        ctx.lineTo(hw, midY);
        ctx.quadraticCurveTo(hw, botY - 12, 0, botY);
        ctx.quadraticCurveTo(-hw, botY - 12, -hw, midY);
        ctx.lineTo(-hw, topY + 6);
        ctx.quadraticCurveTo(-hw * 0.55, topY + 2, 0, topY - 4 + inset * 0.4);
        ctx.closePath();
      };

      // Bóng đổ sau khiên
      ctx.save();
      ctx.translate(0, 4);
      traceShield(0);
      ctx.fillStyle = "rgba(0,0,0,0.48)";
      ctx.fill();
      ctx.restore();

      // Nền khiên theo màu nhà + sọc huy hiệu chéo subtle
      ctx.save();
      traceShield(0);
      const shG = ctx.createLinearGradient(-42, -52, 42, 46);
      shG.addColorStop(0, hc.pri);
      shG.addColorStop(0.55, hc.priDark);
      shG.addColorStop(1, hc.priDark);
      ctx.fillStyle = shG;
      ctx.fill();

      ctx.clip();
      // Họa tiết chia 4 phần / sọc chéo quý tộc trong lòng khiên
      ctx.fillStyle = houseId === "hufflepuff" ? "rgba(30,24,16,0.16)" : "rgba(255,255,255,0.065)";
      ctx.fillRect(0, -56, 46, 52);
      ctx.fillRect(-46, -4, 46, 56);
      ctx.fillStyle = "rgba(0,0,0,0.16)";
      ctx.beginPath();
      ctx.moveTo(-44, -52); ctx.lineTo(44, -52); ctx.lineTo(44, -36); ctx.lineTo(-44, -14); ctx.closePath();
      ctx.fill();

      // LINH VẬT CHÍNH CỦA TỪNG NHÀ (VECTOR SẮC NÉT, ĐỘ TƯƠNG PHẢN CAO!)
      if (houseId === "gryffindor") {
        // SƯ TỬ GRYFFINDOR (Vàng kim rực rỡ + Vương miện nhỏ)
        ctx.fillStyle = hc.metalHex;
        ctx.strokeStyle = "#3E080B";
        ctx.lineWidth = 1.6;
        // Bờm sư tử tỏa hào quang 12 cánh
        ctx.beginPath();
        const manePts = 14;
        for (let i = 0; i < manePts * 2; i++) {
          const ang = -Math.PI * 0.5 + (i * Math.PI) / manePts;
          const rad = i % 2 === 0 ? 29 : 21.5;
          const mx = Math.cos(ang) * rad;
          const my = -4 + Math.sin(ang) * rad * 1.04;
          if (i === 0) ctx.moveTo(mx, my);
          else ctx.lineTo(mx, my);
        }
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Khuôn mặt sư tử uy nghi
        ctx.fillStyle = hc.metalHi;
        ctx.beginPath();
        ctx.moveTo(-14, -13);
        ctx.quadraticCurveTo(0, -21, 14, -13);
        ctx.lineTo(12, 5);
        ctx.quadraticCurveTo(0, 16, -12, 5);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Tai tròn
        ctx.fillStyle = hc.metalHex;
        ctx.beginPath();
        ctx.arc(-13, -15, 4.2, 0, Math.PI * 2);
        ctx.arc(13, -15, 4.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Mắt sắc, mũi tam giác & bộ ria oai vệ
        ctx.fillStyle = "#48090D";
        ctx.beginPath();
        ctx.moveTo(-10, -7); ctx.lineTo(-3.5, -4.5); ctx.lineTo(-9, -3); ctx.closePath();
        ctx.moveTo(10, -7); ctx.lineTo(3.5, -4.5); ctx.lineTo(9, -3); ctx.closePath();
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(-4.5, 1); ctx.lineTo(4.5, 1); ctx.lineTo(0, 6.5); ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = "#48090D";
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(0, 6.5); ctx.lineTo(0, 9.5);
        ctx.moveTo(-6, 9.5); ctx.quadraticCurveTo(0, 13.5, 6, 9.5);
        ctx.stroke();

        // Vương miện 3 đỉnh trên đầu sư tử
        ctx.fillStyle = hc.metalHi;
        ctx.strokeStyle = "#48090D";
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(-10, -27); ctx.lineTo(-8, -35); ctx.lineTo(-3, -30);
        ctx.lineTo(0, -37); ctx.lineTo(3, -30); ctx.lineTo(8, -35); ctx.lineTo(10, -27);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      } else if (houseId === "slytherin") {
        // MÃNG XÀ SLYTHERIN (Bạc sáng uốn chữ S uyển chuyển + lưỡi chẻ đôi)
        const traceSnakeBody = () => {
          ctx.beginPath();
          ctx.moveTo(11, -28);
          ctx.bezierCurveTo(-10, -36, -24, -22, -18, -10);
          ctx.bezierCurveTo(-12, 2, 20, -2, 19, 13);
          ctx.bezierCurveTo(18, 28, -6, 33, -16, 25);
          ctx.bezierCurveTo(-22, 20, -20, 12, -12, 13);
        };
        traceSnakeBody();
        ctx.strokeStyle = "#04180D";
        ctx.lineWidth = 13.5;
        ctx.stroke();

        const snG = ctx.createLinearGradient(-22, -32, 22, 30);
        snG.addColorStop(0, "#F4FCFE");
        snG.addColorStop(0.5, "#C2D8E0");
        snG.addColorStop(1, "#7F9EA8");
        traceSnakeBody();
        ctx.strokeStyle = snG;
        ctx.lineWidth = 9.2;
        ctx.stroke();

        // Sống lưng ánh bạc
        traceSnakeBody();
        ctx.strokeStyle = "rgba(255,255,255,0.72)";
        ctx.lineWidth = 1.8;
        ctx.stroke();

        // Vảy bụng rắn mảnh dọc đường cong
        ctx.strokeStyle = "rgba(8,38,22,0.42)";
        ctx.lineWidth = 1.1;
        [[-15, -17], [-6, -7], [8, -1], [15, 11], [6, 22], [-7, 25]].forEach(([vx, vy]) => {
          ctx.beginPath();
          ctx.moveTo(vx - 3, vy - 1.5);
          ctx.lineTo(vx + 3, vy + 1.5);
          ctx.stroke();
        });

        // Đầu rắn sắc sảo hướng sang phải + mắt lục bảo + lưỡi chẻ đôi
        ctx.fillStyle = "#EEF9FC";
        ctx.strokeStyle = "#04180D";
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(5, -33);
        ctx.lineTo(22, -29);
        ctx.lineTo(18, -20);
        ctx.lineTo(5, -22);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = "#18C972";
        ctx.beginPath();
        ctx.arc(14.5, -27.5, 1.8, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = "#9AF8CA";
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.moveTo(22, -25.5); ctx.lineTo(29, -26.5);
        ctx.moveTo(26, -26); ctx.lineTo(30, -29.5);
        ctx.moveTo(26, -26); ctx.lineTo(30, -23);
        ctx.stroke();
      } else if (houseId === "ravenclaw") {
        // ĐẠI BÀNG RAVENCLAW (Đồng ánh kim sải rộng đôi cánh & đuôi quạt)
        const egG = ctx.createLinearGradient(-32, -32, 32, 32);
        egG.addColorStop(0, "#FCE2A8");
        egG.addColorStop(0.5, "#DFA856");
        egG.addColorStop(1, "#9A6B28");
        ctx.fillStyle = egG;
        ctx.strokeStyle = "#091732";
        ctx.lineWidth = 1.5;

        // Cánh trái & cánh phải sải rộng 3 tầng lông
        ctx.beginPath();
        ctx.moveTo(0, -14);
        ctx.quadraticCurveTo(-14, -28, -32, -22);
        ctx.lineTo(-27, -12);
        ctx.lineTo(-31, -6);
        ctx.lineTo(-23, -1);
        ctx.lineTo(-26, 6);
        ctx.quadraticCurveTo(-15, 7, -7, 1);
        // Đuôi quạt 3 mũi
        ctx.lineTo(-10, 22);
        ctx.lineTo(-15, 29);
        ctx.lineTo(-5, 26);
        ctx.lineTo(0, 34);
        ctx.lineTo(5, 26);
        ctx.lineTo(15, 29);
        ctx.lineTo(10, 22);
        ctx.lineTo(7, 1);
        ctx.quadraticCurveTo(15, 7, 26, 6);
        ctx.lineTo(23, -1);
        ctx.lineTo(31, -6);
        ctx.lineTo(27, -12);
        ctx.lineTo(32, -22);
        ctx.quadraticCurveTo(14, -28, 0, -14);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Đầu đại bàng & mỏ quặp hướng phải
        ctx.fillStyle = "#FFF0C6";
        ctx.beginPath();
        ctx.moveTo(-5, -13);
        ctx.quadraticCurveTo(-3, -29, 7, -26);
        ctx.lineTo(14, -21);
        ctx.lineTo(7, -18);
        ctx.lineTo(6, -11);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = "#091732";
        ctx.beginPath();
        ctx.arc(4.5, -22.5, 1.5, 0, Math.PI * 2);
        ctx.fill();

        // Gân lông cánh sắc nét
        ctx.strokeStyle = "#091732";
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.moveTo(-25, -15); ctx.lineTo(-10, -8);
        ctx.moveTo(-22, -6); ctx.lineTo(-9, -3);
        ctx.moveTo(25, -15); ctx.lineTo(10, -8);
        ctx.moveTo(22, -6); ctx.lineTo(9, -3);
        ctx.stroke();
      } else {
        // LỬNG HUFFLEPUFF (Sọc đen-trắng đặc trưng trên nền vàng mật ong!)
        // 2 tai tròn đen viền kem
        ctx.fillStyle = "#1E1912";
        ctx.strokeStyle = "#14100B";
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(-18, -22, 7.5, 0, Math.PI * 2);
        ctx.arc(18, -22, 7.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = "#FFF7DC";
        ctx.beginPath();
        ctx.arc(-18, -22, 3.6, 0, Math.PI * 2);
        ctx.arc(18, -22, 3.6, 0, Math.PI * 2);
        ctx.fill();

        // Mặt lửng hình thuôn vững chãi màu trắng kem
        ctx.fillStyle = "#FFF7DF";
        ctx.strokeStyle = "#1C1711";
        ctx.lineWidth = 2.0;
        ctx.beginPath();
        ctx.moveTo(-22, -10);
        ctx.bezierCurveTo(-22, -26, -12, -30, 0, -30);
        ctx.bezierCurveTo(12, -30, 22, -26, 22, -10);
        ctx.bezierCurveTo(22, 10, 12, 23, 0, 28);
        ctx.bezierCurveTo(-12, 23, -22, 10, -22, -10);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // 2 dải sọc đen huyền thoại chạy dọc 2 bên mặt Lửng
        ctx.fillStyle = "#1E1912";
        ctx.beginPath();
        ctx.moveTo(-18, -20);
        ctx.quadraticCurveTo(-8, -20, -6.5, -4);
        ctx.quadraticCurveTo(-7, 10, -11, 16);
        ctx.quadraticCurveTo(-20, 7, -21, -9);
        ctx.closePath();
        ctx.fill();

        ctx.beginPath();
        ctx.moveTo(18, -20);
        ctx.quadraticCurveTo(8, -20, 6.5, -4);
        ctx.quadraticCurveTo(7, 10, 11, 16);
        ctx.quadraticCurveTo(20, 7, 21, -9);
        ctx.closePath();
        ctx.fill();

        // Đôi mắt ánh vàng sáng tinh anh + mũi đen tròn
        ctx.fillStyle = "#FFE06A";
        ctx.beginPath();
        ctx.arc(-12.2, -5.5, 2.5, 0, Math.PI * 2);
        ctx.arc(12.2, -5.5, 2.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#1A150F";
        ctx.beginPath();
        ctx.ellipse(0, 14.5, 7.5, 5.2, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "rgba(255,255,255,0.38)";
        ctx.beginPath();
        ctx.ellipse(0, 12.8, 3.0, 1.3, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      // Khung viền kim loại 2 lớp quanh tấm khiên
      traceShield(0);
      ctx.strokeStyle = hc.metalDark;
      ctx.lineWidth = 4.2;
      ctx.stroke();
      ctx.strokeStyle = hc.metalHex;
      ctx.lineWidth = 2.2;
      ctx.stroke();

      traceShield(3.8);
      ctx.strokeStyle = hc.metalHi;
      ctx.globalAlpha = 0.52;
      ctx.lineWidth = 0.9;
      ctx.stroke();
      ctx.globalAlpha = 1;

      // Dải ruy-băng cuộn ghi TÊN NHÀ dưới chân khiên (GRYFFINDOR / SLYTHERIN / RAVENCLAW / HUFFLEPUFF)
      const rbY = 53;
      const rbW = 54;
      const rbH = 15;
      // 2 đuôi cuộn phía sau
      ctx.fillStyle = hc.priDark;
      ctx.strokeStyle = hc.metalHex;
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(-rbW - 8, rbY - 1); ctx.lineTo(-rbW + 4, rbY - 1); ctx.lineTo(-rbW + 4, rbY + rbH + 3);
      ctx.lineTo(-rbW - 8, rbY + rbH + 3); ctx.lineTo(-rbW - 3, rbY + rbH * 0.5 + 1); ctx.closePath();
      ctx.fill(); ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(rbW + 8, rbY - 1); ctx.lineTo(rbW - 4, rbY - 1); ctx.lineTo(rbW - 4, rbY + rbH + 3);
      ctx.lineTo(rbW + 8, rbY + rbH + 3); ctx.lineTo(rbW + 3, rbY + rbH * 0.5 + 1); ctx.closePath();
      ctx.fill(); ctx.stroke();

      // Thân ruy-băng chính
      ctx.fillStyle = houseId === "hufflepuff" ? "#211B13" : hc.priDark;
      ctx.beginPath();
      ctx.roundRect(-rbW, rbY - 4, rbW * 2, rbH, 3);
      ctx.fill();
      ctx.strokeStyle = hc.metalHex;
      ctx.lineWidth = 1.3;
      ctx.stroke();

      ctx.fillStyle = hc.metalHi;
      ctx.font = '700 9.6px "Cormorant Garamond", Georgia, serif';
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(hc.name, 0, rbY + 3.8);

      ctx.restore();
    };

    const crestSc = Math.min(w / 320, fy / 295, 1.28);
    drawHogwartsHouseCrest(w * 0.5, fy * 0.45, crestSc);

    // 5. BLEND ÁNH SÁNG PHÉP THUẬT 3 LỚP TỪ ĐỈNH TỦ (THEO MÀU NHÀ)
    ctx.save();
    ctx.scale(1.32, 1.0);
    const lx = (w * 0.5) / 1.32;
    const outerLight = ctx.createRadialGradient(lx, -8, 10, lx, 16, Math.max(w * 0.64, fy * 0.96));
    outerLight.addColorStop(0, `rgba(${hc.magicRgb}, 0.40)`);
    outerLight.addColorStop(0.24, `rgba(${hc.magicRgb}, 0.21)`);
    outerLight.addColorStop(0.52, `rgba(${hc.warmRgb}, 0.10)`);
    outerLight.addColorStop(0.80, `rgba(${hc.warmRgb}, 0.028)`);
    outerLight.addColorStop(1, `rgba(${hc.warmRgb}, 0)`);
    ctx.fillStyle = outerLight;
    ctx.fillRect(0, 0, w, fy);
    ctx.restore();

    ctx.save();
    ctx.translate(w * 0.5, 4);
    ctx.scale(1.22, 0.26);
    const midLightR = Math.min(w * 0.46, 360);
    const midLight = ctx.createRadialGradient(0, 0, 4, 0, 0, midLightR);
    midLight.addColorStop(0, hc.coreCol);
    midLight.addColorStop(0.38, `rgba(${hc.magicRgb}, 0.28)`);
    midLight.addColorStop(0.75, `rgba(${hc.warmRgb}, 0.08)`);
    midLight.addColorStop(1, `rgba(${hc.warmRgb}, 0)`);
    ctx.fillStyle = midLight;
    ctx.beginPath();
    ctx.arc(0, 0, midLightR, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    ctx.save();
    ctx.translate(w * 0.5, 2.5);
    ctx.scale(1.0, 0.045);
    const coreLightR = Math.min(w * 0.44, 320);
    const coreLight = ctx.createRadialGradient(0, 0, 6, 0, 0, coreLightR);
    coreLight.addColorStop(0, hc.coreCol);
    coreLight.addColorStop(0.45, `rgba(${hc.magicRgb}, 0.58)`);
    coreLight.addColorStop(0.82, `rgba(${hc.warmRgb}, 0.15)`);
    coreLight.addColorStop(1, `rgba(${hc.warmRgb}, 0)`);
    ctx.fillStyle = coreLight;
    ctx.beginPath();
    ctx.arc(0, 0, coreLightR, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Vignette tối 4 góc
    const vig = ctx.createRadialGradient(w * 0.5, fy * 0.46, 26, w * 0.5, fy * 0.48, Math.max(w * 0.64, fy * 0.76));
    vig.addColorStop(0, "rgba(0,0,0,0)");
    vig.addColorStop(0.62, "rgba(0,0,0,0.08)");
    vig.addColorStop(1, "rgba(4,2,2,0.58)");
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, w, fy);

    // 6. SÀN ĐÁ LÂU ĐÀI & CHẬU TƯỞNG KÝ (PENSIEVE) PHÁT SƯƠNG PHÉP THUẬT THEO MÀU NHÀ
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, fy, w, fh);
    ctx.clip();

    const flG = ctx.createLinearGradient(0, fy, 0, h);
    flG.addColorStop(0, hc.fl0);
    flG.addColorStop(0.48, hc.fl1);
    flG.addColorStop(1, hc.fl2);
    ctx.fillStyle = flG;
    ctx.fillRect(0, fy, w, fh);

    ctx.strokeStyle = hc.gridStroke;
    ctx.lineWidth = 1;
    const vpX = w * 0.5, vpY = fy - fh * 1.6;
    for (let i = -4; i <= 4; i++) {
      const bx = vpX + i * (w / 5.5);
      const tx = vpX + (bx - vpX) * ((fy - vpY) / (h - vpY));
      ctx.beginPath();
      ctx.moveTo(tx, fy);
      ctx.lineTo(bx, h);
      ctx.stroke();
    }

    const px = w * 0.5;
    const py = fy + fh * 0.54;
    const prx = Math.min(w * 0.40, 185);
    const pry = fh * 0.36;

    ctx.save();
    ctx.translate(px, py);
    ctx.scale(1, pry / prx);
    const penGlow = ctx.createRadialGradient(0, 0, 6, 0, 0, prx * 1.18);
    penGlow.addColorStop(0, `rgba(${hc.magicRgb}, 0.56)`);
    penGlow.addColorStop(0.45, `rgba(${hc.magicRgb}, 0.24)`);
    penGlow.addColorStop(1, `rgba(${hc.magicRgb}, 0)`);
    ctx.fillStyle = penGlow;
    ctx.beginPath();
    ctx.arc(0, 0, prx * 1.18, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = hc.metalHex;
    ctx.globalAlpha = 0.88;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(0, 0, prx * 0.86, 0, Math.PI * 2);
    ctx.stroke();

    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.arc(0, 0, prx * 0.66, 0, Math.PI * 2);
    ctx.stroke();

    for (let i = 0; i < 16; i++) {
      const a = (Math.PI * 2 * i) / 16;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * prx * 0.69, Math.sin(a) * prx * 0.69);
      ctx.lineTo(Math.cos(a) * prx * 0.83, Math.sin(a) * prx * 0.83);
      ctx.stroke();
    }
    ctx.restore();
    ctx.restore();

    ctx.fillStyle = hc.metalHex;
    ctx.globalAlpha = 0.55;
    ctx.fillRect(0, fy, w, 1.5);
    ctx.globalAlpha = 1;

    // Luồng sương phép thuật hắt mềm từ Chậu Tưởng Ký lên cụm quà 3D
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(px - prx * 0.70, py - 2);
    ctx.lineTo(px + prx * 0.70, py - 2);
    ctx.lineTo(w * 0.82, fy * 0.24);
    ctx.lineTo(w * 0.18, fy * 0.24);
    ctx.closePath();
    const penBeam = ctx.createLinearGradient(0, py, 0, fy * 0.24);
    penBeam.addColorStop(0, `rgba(${hc.magicRgb}, 0.28)`);
    penBeam.addColorStop(0.45, `rgba(${hc.magicRgb}, 0.10)`);
    penBeam.addColorStop(1, `rgba(${hc.magicRgb}, 0)`);
    ctx.fillStyle = penBeam;
    ctx.fill();
    ctx.restore();

    const url = c.toDataURL("image/png");
    releaseCanvas(c);
    _cabBgCache.set(cacheKey, url);
    return url;
  }


  // =========================================================================
  // 0D. PHONG CÁCH CHIIKAWA (CHIIKAWA · USAGI · MOMONGA · HACHIWARE)
  // =========================================================================
  if (surf === "chiikawa") {
    const cx = w * 0.5;
    const isSand = key === "sand";
    const isIce = key === "ice";
    const mode = isMid ? "hachiware" : isSand ? "usagi" : isIce ? "momonga" : "chiikawa";
    const ink = mode === "hachiware" ? "#263B54" : mode === "momonga" ? "#344E68" : mode === "usagi" ? "#4D3922" : "#4A3832";

    if (mode === "hachiware") {
      // HANG ĐÁ HACHIWARE NGẮM SAO ĐÊM + CÂY ĐÀN GUITAR DỰNG GÓC HANG!
      const skyG = ctx.createLinearGradient(0, 0, 0, fy);
      skyG.addColorStop(0, "#081224");
      skyG.addColorStop(0.55, "#122442");
      skyG.addColorStop(1, "#1D3860");
      ctx.fillStyle = skyG;
      ctx.fillRect(0, 0, w, fy);

      // Bầu trời đầy sao & trăng lưỡi liềm vàng ấm
      let sd = 0x48414348;
      for (let i = 0; i < 64; i++) {
        sd = (sd * 1664525 + 1013904223) >>> 0;
        const sx = ((sd % 1000) / 1000) * w;
        sd = (sd * 1664525 + 1013904223) >>> 0;
        const sy = 14 + ((sd % 1000) / 1000) * (fy * 0.65);
        const sr = i % 7 === 0 ? 1.6 : i % 3 === 0 ? 1.05 : 0.65;
        ctx.fillStyle = i % 5 === 0 ? "rgba(255,242,178,0.90)" : "rgba(220,240,255,0.72)";
        ctx.beginPath(); ctx.arc(sx, sy, sr, 0, Math.PI * 2); ctx.fill();
      }
      // Trăng lưỡi liềm
      const mx = cx + w * 0.16, my = fy * 0.24;
      const mg = ctx.createRadialGradient(mx, my, 4, mx, my, 38);
      mg.addColorStop(0, "rgba(255,244,186,0.42)");
      mg.addColorStop(1, "rgba(255,244,186,0)");
      ctx.fillStyle = mg;
      ctx.beginPath(); ctx.arc(mx, my, 38, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#FFF4BC";
      ctx.beginPath(); ctx.arc(mx, my, 15, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#10213D";
      ctx.beginPath(); ctx.arc(mx + 6.5, my - 3, 13, 0, Math.PI * 2); ctx.fill();

      // Đồi cỏ đêm xa mờ ngoài cửa hang
      ctx.fillStyle = "#162C4A";
      ctx.beginPath();
      ctx.moveTo(0, fy);
      ctx.quadraticCurveTo(w * 0.30, fy - 42, cx, fy - 24);
      ctx.quadraticCurveTo(w * 0.72, fy - 12, w, fy - 36);
      ctx.lineTo(w, fy); ctx.closePath(); ctx.fill();

      // Vòm hang đá Hachiware ôm 2 bên & đỉnh tủ
      ctx.fillStyle = "#1D2A3D";
      ctx.beginPath();
      ctx.moveTo(0, 0); ctx.lineTo(w, 0); ctx.lineTo(w, fy);
      ctx.lineTo(w - Math.max(28, w * 0.12), fy);
      ctx.quadraticCurveTo(w - Math.max(22, w * 0.10), fy * 0.20, cx, 26);
      ctx.quadraticCurveTo(Math.max(22, w * 0.10), fy * 0.20, Math.max(28, w * 0.12), fy);
      ctx.lineTo(0, fy); ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = "#3E5678";
      ctx.lineWidth = 2.0;
      ctx.stroke();

      // Cây đàn Guitar gỗ ấm của Hachiware dựng nghiêng góc trái hang!
      ctx.save();
      const gx = Math.max(38, w * 0.13);
      const gy = fy - 10;
      ctx.translate(gx, gy);
      ctx.rotate(0.18);
      // Cần đàn
      ctx.fillStyle = "#6E492D";
      ctx.strokeStyle = "#221710";
      ctx.lineWidth = 1.4;
      ctx.fillRect(-3.5, -72, 7, 40);
      ctx.strokeRect(-3.5, -72, 7, 40);
      ctx.fillStyle = "#8C5E3A";
      ctx.beginPath(); ctx.roundRect(-5.5, -84, 11, 13, 2.5); ctx.fill(); ctx.stroke();
      // Thùng đàn số 8
      ctx.fillStyle = "#D49B5E";
      ctx.beginPath();
      ctx.ellipse(0, -14, 17, 15, 0, 0, Math.PI * 2);
      ctx.ellipse(0, -31, 12.5, 11.5, 0, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();
      // Lỗ thoát âm & dây đàn
      ctx.fillStyle = "#4A2E1A";
      ctx.beginPath(); ctx.arc(0, -24, 5.2, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#3D2514";
      ctx.fillRect(-6.5, -13, 13, 3.2);
      ctx.restore();

      // Sàn đá ấm cúng + tấm thảm tròn xanh da trời của Hachiware
      const flG = ctx.createLinearGradient(0, fy, 0, h);
      flG.addColorStop(0, "#152338");
      flG.addColorStop(1, "#0B1524");
      ctx.fillStyle = flG;
      ctx.fillRect(0, fy, w, fh);

      ctx.fillStyle = "rgba(92, 179, 248, 0.24)";
      ctx.strokeStyle = "rgba(138, 206, 255, 0.56)";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.ellipse(cx, fy + fh * 0.52, Math.min(w * 0.36, 156), fh * 0.32, 0, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();

      // Đèn ngủ ấm hắt nhẹ từ đỉnh vòm hang
      const lg = ctx.createRadialGradient(cx, 16, 4, cx, 36, Math.min(w * 0.55, 250));
      lg.addColorStop(0, "rgba(255, 240, 186, 0.32)");
      lg.addColorStop(0.5, "rgba(92, 179, 248, 0.12)");
      lg.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = lg;
      ctx.fillRect(0, 0, w, fy);
    } else if (mode === "momonga") {
      // RỪNG BẠC HÀ / XANH LƠ PASTEL NGUYÊN BẢN CỦA MOMONGA + ĐĨA ĐÀO HỒNG CHÍN MỌNG!
      const skyG = ctx.createLinearGradient(0, 0, 0, fy);
      skyG.addColorStop(0, "#CBE8FA");
      skyG.addColorStop(0.55, "#E8F6FE");
      skyG.addColorStop(1, "#FFFFFF");
      ctx.fillStyle = skyG;
      ctx.fillRect(0, 0, w, fy);

      // Đám mây bông trắng mềm nét vẽ tay
      const drawCloud = (clx, cly, sc) => {
        ctx.save(); ctx.translate(clx, cly); ctx.scale(sc, sc);
        ctx.fillStyle = "#FFFFFF";
        ctx.strokeStyle = "rgba(52,78,104,0.34)";
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.arc(-18, 2, 12, Math.PI * 0.5, Math.PI * 1.6);
        ctx.arc(-4, -5, 15, Math.PI * 1.05, Math.PI * 1.92);
        ctx.arc(14, -2, 13, Math.PI * 1.15, Math.PI * 0.45);
        ctx.closePath();
        ctx.fill(); ctx.stroke();
        ctx.restore();
      };
      drawCloud(w * 0.22, fy * 0.24, 1.05);
      drawCloud(w * 0.78, fy * 0.19, 0.92);

      // Tán cây pastel xanh băng 2 bên rừng
      ctx.fillStyle = "#B7DFF5";
      ctx.beginPath();
      ctx.moveTo(0, fy);
      ctx.quadraticCurveTo(w * 0.25, fy - 70, w * 0.56, fy - 24);
      ctx.quadraticCurveTo(w * 0.80, fy - 58, w, fy - 28);
      ctx.lineTo(w, fy); ctx.closePath(); ctx.fill();

      ctx.fillStyle = "#D6EEF9";
      ctx.beginPath();
      ctx.moveTo(0, fy);
      ctx.quadraticCurveTo(w * 0.35, fy - 34, w * 0.68, fy - 18);
      ctx.quadraticCurveTo(w * 0.88, fy - 30, w, fy - 16);
      ctx.lineTo(w, fy); ctx.closePath(); ctx.fill();

      // Quả Đào Hồng khổng lồ (món khoái khẩu / biểu tượng Momonga) nằm bên phải đồi!
      const px = w * 0.78, py = fy - 26;
      const pG = ctx.createRadialGradient(px - 8, py - 8, 4, px, py, 28);
      pG.addColorStop(0, "#FFF2F4");
      pG.addColorStop(0.55, "#FFB8C9");
      pG.addColorStop(1, "#EE88A2");
      ctx.fillStyle = pG;
      ctx.strokeStyle = ink;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(px, py - 22);
      ctx.bezierCurveTo(px + 26, py - 24, px + 30, py + 12, px, py + 24);
      ctx.bezierCurveTo(px - 30, py + 12, px - 26, py - 24, px, py - 22);
      ctx.fill(); ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(px, py - 21);
      ctx.quadraticCurveTo(px + 5, py - 4, px - 1, py + 18);
      ctx.stroke();
      // 2 chiếc lá xanh mát trên cuống đào
      ctx.fillStyle = "#76C99E";
      ctx.beginPath();
      ctx.ellipse(px + 10, py - 23, 9, 4.5, -0.45, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();

      // Sàn cỏ trắng xanh sạch tinh + khăn dã ngoại sọc xanh lơ
      const flG = ctx.createLinearGradient(0, fy, 0, h);
      flG.addColorStop(0, "#DCEFF9");
      flG.addColorStop(1, "#C3E2F4");
      ctx.fillStyle = flG;
      ctx.fillRect(0, fy, w, fh);

      ctx.fillStyle = "rgba(255,255,255,0.78)";
      ctx.strokeStyle = "#6EBCE8";
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.ellipse(cx, fy + fh * 0.52, Math.min(w * 0.38, 166), fh * 0.30, 0, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();
    } else if (mode === "usagi") {
      // TIỆC BÁNH MÌ & PUDDING NGẬP NẮNG VÀNG CỦA USAGI ("YAHA!")
      const skyG = ctx.createLinearGradient(0, 0, 0, fy);
      skyG.addColorStop(0, "#FCE69E");
      skyG.addColorStop(0.55, "#FFF4CE");
      skyG.addColorStop(1, "#FFFDF2");
      ctx.fillStyle = skyG;
      ctx.fillRect(0, 0, w, fy);

      // Mặt trời nắng dịu
      const sunX = w * 0.82, sunY = fy * 0.22;
      const sg = ctx.createRadialGradient(sunX, sunY, 6, sunX, sunY, 56);
      sg.addColorStop(0, "rgba(255,248,196,0.95)");
      sg.addColorStop(0.5, "rgba(248,200,82,0.34)");
      sg.addColorStop(1, "rgba(248,200,82,0)");
      ctx.fillStyle = sg;
      ctx.beginPath(); ctx.arc(sunX, sunY, 56, 0, Math.PI * 2); ctx.fill();

      // Đồi bánh mì & đồi nắng ấm
      ctx.fillStyle = "#F5D98C";
      ctx.beginPath();
      ctx.moveTo(0, fy);
      ctx.quadraticCurveTo(w * 0.28, fy - 62, w * 0.58, fy - 20);
      ctx.quadraticCurveTo(w * 0.82, fy - 46, w, fy - 24);
      ctx.lineTo(w, fy); ctx.closePath(); ctx.fill();

      // Ổ bánh Pudding khổng lồ bên trái & Bánh mì tròn khổng lồ bên phải!
      const drawGiantPudding = (px, py, sc) => {
        ctx.save(); ctx.translate(px, py); ctx.scale(sc, sc);
        ctx.fillStyle = "#FDE38A";
        ctx.strokeStyle = ink;
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(-36, 0); ctx.lineTo(-24, -36);
        ctx.quadraticCurveTo(0, -44, 24, -36);
        ctx.lineTo(36, 0); ctx.closePath();
        ctx.fill(); ctx.stroke();
        // Lớp caramel chảy bóng
        ctx.fillStyle = "#A8591C";
        ctx.beginPath();
        ctx.moveTo(-24, -36);
        ctx.quadraticCurveTo(0, -44, 24, -36);
        ctx.lineTo(27, -24);
        ctx.quadraticCurveTo(18, -16, 12, -24);
        ctx.quadraticCurveTo(4, -14, -4, -23);
        ctx.quadraticCurveTo(-14, -14, -27, -24);
        ctx.closePath();
        ctx.fill(); ctx.stroke();
        ctx.restore();
      };
      drawGiantPudding(w * 0.22, fy - 4, 1.0);
      drawGiantPudding(w * 0.78, fy - 4, 0.76);

      // Sàn bàn gỗ nắng ấm + khăn trải sọc caro vàng kem
      const flG = ctx.createLinearGradient(0, fy, 0, h);
      flG.addColorStop(0, "#EBD08A");
      flG.addColorStop(1, "#D9B462");
      ctx.fillStyle = flG;
      ctx.fillRect(0, fy, w, fh);

      ctx.fillStyle = "rgba(255,252,238,0.75)";
      ctx.strokeStyle = "#C98924";
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.ellipse(cx, fy + fh * 0.52, Math.min(w * 0.38, 166), fh * 0.30, 0, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();
    } else {
      // THẢO NGUYÊN CHIIKAWA: TRỜI XANH KEM SÁNG + ĐỒI CỎ + ĐỒI BÁNH PUDDING KHỔNG LỒ!
      const skyG = ctx.createLinearGradient(0, 0, 0, fy);
      skyG.addColorStop(0, "#D6EEFD");
      skyG.addColorStop(0.55, "#F4F9FF");
      skyG.addColorStop(1, "#FFFBF2");
      ctx.fillStyle = skyG;
      ctx.fillRect(0, 0, w, fy);

      // Mây trắng vẽ tay
      const drawCloud = (clx, cly, sc) => {
        ctx.save(); ctx.translate(clx, cly); ctx.scale(sc, sc);
        ctx.fillStyle = "#FFFFFF";
        ctx.strokeStyle = "rgba(74,56,50,0.28)";
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.arc(-18, 2, 12, Math.PI * 0.5, Math.PI * 1.6);
        ctx.arc(-3, -6, 15, Math.PI * 1.05, Math.PI * 1.92);
        ctx.arc(15, -1, 13, Math.PI * 1.15, Math.PI * 0.45);
        ctx.closePath();
        ctx.fill(); ctx.stroke();
        ctx.restore();
      };
      drawCloud(w * 0.20, fy * 0.22, 1.0);
      drawCloud(w * 0.78, fy * 0.26, 0.88);

      // 2 lớp đồi cỏ xanh non màu nước
      ctx.fillStyle = "#C4E6AE";
      ctx.beginPath();
      ctx.moveTo(0, fy);
      ctx.quadraticCurveTo(w * 0.28, fy - 62, w * 0.58, fy - 24);
      ctx.quadraticCurveTo(w * 0.82, fy - 54, w, fy - 22);
      ctx.lineTo(w, fy); ctx.closePath(); ctx.fill();

      ctx.fillStyle = "#AEE092";
      ctx.beginPath();
      ctx.moveTo(0, fy);
      ctx.quadraticCurveTo(w * 0.34, fy - 34, w * 0.70, fy - 16);
      ctx.quadraticCurveTo(w * 0.90, fy - 28, w, fy - 14);
      ctx.lineTo(w, fy); ctx.closePath(); ctx.fill();

      // Bánh Pudding caramel khổng lồ biểu tượng Chiikawa nằm trên đồi bên phải
      const px = w * 0.76, py = fy - 10;
      ctx.save();
      ctx.translate(px, py);
      ctx.fillStyle = "#FCE38A";
      ctx.strokeStyle = ink;
      ctx.lineWidth = 1.7;
      ctx.beginPath();
      ctx.moveTo(-34, 0); ctx.lineTo(-22, -32);
      ctx.quadraticCurveTo(0, -40, 22, -32);
      ctx.lineTo(34, 0); ctx.closePath();
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = "#9E5220";
      ctx.beginPath();
      ctx.moveTo(-22, -32);
      ctx.quadraticCurveTo(0, -40, 22, -32);
      ctx.lineTo(25, -21);
      ctx.quadraticCurveTo(16, -14, 10, -21);
      ctx.quadraticCurveTo(2, -13, -6, -21);
      ctx.quadraticCurveTo(-15, -13, -25, -21);
      ctx.closePath();
      ctx.fill(); ctx.stroke();
      ctx.restore();

      // Cây cỏ 3 lá & hoa hồng nhỏ bên trái đồi
      ctx.strokeStyle = ink;
      ctx.lineWidth = 1.3;
      [[w * 0.16, fy - 14], [w * 0.28, fy - 20]].forEach(([fx, fy0]) => {
        ctx.beginPath();
        ctx.moveTo(fx, fy0 + 7); ctx.lineTo(fx, fy0);
        ctx.stroke();
        ctx.fillStyle = "#F598AE";
        ctx.beginPath(); ctx.arc(fx, fy0 - 1, 3.8, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = "#FFF4B2";
        ctx.beginPath(); ctx.arc(fx, fy0 - 1, 1.4, 0, Math.PI * 2); ctx.fill();
      });

      // Sàn gỗ picnic kem ấm + thảm tròn hồng dâu
      const flG = ctx.createLinearGradient(0, fy, 0, h);
      flG.addColorStop(0, "#EED7BA");
      flG.addColorStop(1, "#DFC19C");
      ctx.fillStyle = flG;
      ctx.fillRect(0, fy, w, fh);

      ctx.fillStyle = "rgba(255,244,247,0.82)";
      ctx.strokeStyle = "#F28CA3";
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.ellipse(cx, fy + fh * 0.52, Math.min(w * 0.38, 166), fh * 0.30, 0, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();
    }

    // Đường chân nền nét mực mảnh Nagano
    ctx.fillStyle = ink;
    ctx.globalAlpha = mode === "hachiware" ? 0.55 : 0.45;
    ctx.fillRect(0, fy - 0.5, w, 1.5);
    ctx.globalAlpha = 1;

    const url = c.toDataURL("image/png");
    releaseCanvas(c);
    _cabBgCache.set(cacheKey, url);
    return url;
  }

  // =========================================================================
  // 1. PHONG CÁCH BÓNG CỨNG (MANGA / COMIC FIGURE DISPLAY BOX)
  //    Nền giấy chấm bi screentone + tia sáng đồ họa + sàn kẻ lưới phối cảnh
  // =========================================================================
  if (surf === "manga") {
    const wallBg = isDark ? "#171513" : isMid ? "#0E1726" : "#F5E7C8";
    const wallDot = isDark ? "rgba(239,226,202,0.11)" : isMid ? "rgba(216,232,252,0.12)" : "rgba(44,29,17,0.10)";
    const beamCol = isDark ? "rgba(227,121,78,0.12)" : isMid ? "rgba(91,163,236,0.14)" : "rgba(255,251,241,0.58)";
    const inkCol = isDark ? "#EFE2CA" : isMid ? "#D8E8FC" : "#2C1D11";
    const gridCol = isDark ? "rgba(239,226,202,0.28)" : isMid ? "rgba(155,196,246,0.30)" : "rgba(44,29,17,0.24)";
    const floorBg = isDark ? "#23201C" : isMid ? "#16243A" : "#E8D2A4";
    const floorBot = isDark ? "#181613" : isMid ? "#0F1A2C" : "#DBBE84";
    const shadowCol = isDark ? "rgba(0,0,0,0.55)" : isMid ? "rgba(3,7,14,0.58)" : "rgba(44,29,17,0.28)";

    // Nền tường phẳng comic
    ctx.fillStyle = wallBg;
    ctx.fillRect(0, 0, w, fy);

    // Chùm sáng spotlight hình thang đồ họa từ đỉnh tủ
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(w * 0.12, 0);
    ctx.lineTo(w * 0.88, 0);
    ctx.lineTo(w * 0.98, fy);
    ctx.lineTo(w * 0.02, fy);
    ctx.closePath();
    ctx.fillStyle = beamCol;
    ctx.fill();
    ctx.restore();

    // Chấm bi halftone / screentone sắc gọn
    ctx.fillStyle = wallDot;
    const step = 11;
    for (let y = 6; y < fy - 4; y += step) {
      const shift = (Math.floor(y / step) % 2) * (step * 0.5);
      for (let x = 5 + shift; x < w - 4; x += step) {
        ctx.beginPath();
        ctx.arc(x, y, 1.35, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Khung panel comic mảnh phía sau
    ctx.strokeStyle = gridCol;
    ctx.lineWidth = 1.5;
    ctx.strokeRect(12, 12, w - 24, fy - 22);

    // Đèn thanh comic đỉnh tủ (dài rộng hơn)
    ctx.fillStyle = isDark ? "#E3794E" : isMid ? "#5BA3EC" : "#E86A38";
    ctx.fillRect(w * 0.12, 0, w * 0.76, 5.5);
    ctx.strokeStyle = inkCol;
    ctx.lineWidth = 1.5;
    ctx.strokeRect(w * 0.12, 0.75, w * 0.76, 5.0);

    // Sàn tủ kính: Lưới phối cảnh Comic (Perspective Grid)
    const flGrad = ctx.createLinearGradient(0, fy, 0, h);
    flGrad.addColorStop(0, floorBg);
    flGrad.addColorStop(1, floorBot);
    ctx.fillStyle = flGrad;
    ctx.fillRect(0, fy, w, fh);

    ctx.save();
    ctx.beginPath();
    ctx.rect(0, fy, w, fh);
    ctx.clip();
    ctx.strokeStyle = gridCol;
    ctx.lineWidth = 1.15;

    // Đường kẻ ngang chia chiều sâu
    const hRows = [0.22, 0.50, 0.80];
    hRows.forEach((f) => {
      const yy = Math.round(fy + fh * f) + 0.5;
      ctx.beginPath();
      ctx.moveTo(0, yy);
      ctx.lineTo(w, yy);
      ctx.stroke();
    });

    // Đường kẻ dọc tụ về tâm phối cảnh
    const vpX = w * 0.5;
    const vpY = fy - fh * 1.45;
    const cols = Math.max(8, Math.round(w / 44));
    for (let i = -cols; i <= cols; i++) {
      const botX = vpX + i * (w / cols) * 1.15;
      const topX = vpX + (botX - vpX) * ((fy - vpY) / (h - vpY));
      ctx.beginPath();
      ctx.moveTo(topX, fy);
      ctx.lineTo(botX, h);
      ctx.stroke();
    }

    // Bóng đổ khối cứng kiểu comic dưới cụm vật phẩm
    ctx.fillStyle = shadowCol;
    ctx.beginPath();
    ctx.ellipse(w * 0.5, fy + fh * 0.52, Math.min(118, w * 0.30), fh * 0.17, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Đường chân tường mực cứng 2px tách rõ vách và sàn
    ctx.fillStyle = inkCol;
    ctx.fillRect(0, fy - 1, w, 2);

    const url = c.toDataURL("image/png");
    releaseCanvas(c);
    _cabBgCache.set(cacheKey, url);
    return url;
  }

  // =========================================================================
  // 5. PHONG CÁCH BAN ĐẦU (CLASSIC — VÁCH GỖ SỌC DỌC + VÒM ĐÈN + SÀN GƯƠNG SƠN MÀI)
  // =========================================================================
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

  // 4. Hốc vòm kính phía sau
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

  // 6. Ánh đèn tủ kính loang cực mịn
  drawClassicCabinetLed(ctx, w, h, isDark, isMid);

  // 7. Đáy tủ kính kiểu SÀN BÓNG (gương sơn mài/kính bóng)
  const backAo = ctx.createLinearGradient(0, fy - 16, 0, fy);
  backAo.addColorStop(0, "rgba(0,0,0,0)");
  backAo.addColorStop(1, isDark ? "rgba(0,0,0,0.62)" : isMid ? "rgba(2,6,14,0.64)" : "rgba(68,42,14,0.38)");
  ctx.fillStyle = backAo;
  ctx.fillRect(0, fy - 16, w, 16);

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

  const diagSheen = ctx.createLinearGradient(w * 0.14, fy, w * 0.72, h);
  diagSheen.addColorStop(0, "rgba(255,255,255,0)");
  diagSheen.addColorStop(0.36, "rgba(255,255,255,0)");
  diagSheen.addColorStop(0.48, isMid ? "rgba(235,246,255,0.11)" : isDark ? "rgba(255,246,220,0.095)" : "rgba(255,252,240,0.18)");
  diagSheen.addColorStop(0.56, isMid ? "rgba(235,246,255,0.04)" : isDark ? "rgba(255,246,220,0.035)" : "rgba(255,252,240,0.06)");
  diagSheen.addColorStop(0.68, "rgba(255,255,255,0)");
  diagSheen.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = diagSheen;
  ctx.fillRect(0, fy, w, fh);

  const sideFloorVig = ctx.createLinearGradient(0, 0, w, 0);
  const edgeCol = isDark ? "rgba(0,0,0,0.62)" : isMid ? "rgba(2,6,14,0.58)" : "rgba(62,38,12,0.36)";
  sideFloorVig.addColorStop(0, edgeCol);
  sideFloorVig.addColorStop(0.24, "rgba(0,0,0,0)");
  sideFloorVig.addColorStop(0.76, "rgba(0,0,0,0)");
  sideFloorVig.addColorStop(1, edgeCol);
  ctx.fillStyle = sideFloorVig;
  ctx.fillRect(0, fy, w, fh);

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

  const rimGrad = ctx.createLinearGradient(0, 0, w, 0);
  rimGrad.addColorStop(0, "rgba(255,255,255,0)");
  rimGrad.addColorStop(0.22, isMid ? "rgba(210,234,255,0.12)" : isDark ? "rgba(255,238,194,0.12)" : "rgba(255,250,232,0.22)");
  rimGrad.addColorStop(0.5, isMid ? "rgba(246,252,255,0.34)" : isDark ? "rgba(255,246,210,0.32)" : "rgba(255,254,242,0.52)");
  rimGrad.addColorStop(0.78, isMid ? "rgba(210,234,255,0.12)" : isDark ? "rgba(255,238,194,0.12)" : "rgba(255,250,232,0.22)");
  rimGrad.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = rimGrad;
  ctx.fillRect(0, fy, w, 1.5);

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
  const surfId = (typeof getUiSurfaceId === "function" ? getUiSurfaceId() : (document.documentElement.getAttribute("data-surface") || "classic"));
  const { w, h } = getCabinetBgDims(sw, sh);
  const sig = `${surfId}_${themeId}_${w}x${h}`;
  if (img.dataset.bgSig === sig && img.getAttribute("src")) return;
  img.dataset.bgSig = sig;
  img.src = buildCabinetStaticBgUrl(themeId, sw, sh, surfId);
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

  if (key === "light") {
    // Tone Giấy ấm: hạt sáng kim sa & ngôi sao 4 cánh trắng-vàng nắng trong trẻo (không pha nâu đục)
    if (isStar) {
      // Quầng nắng vàng tươi mềm dịu
      const g = sctx.createRadialGradient(14, 14, 0, 14, 14, 12.5);
      g.addColorStop(0, "rgba(255,255,255,0.98)");
      g.addColorStop(0.32, "rgba(255,242,168,0.68)");
      g.addColorStop(0.68, "rgba(255,220,96,0.22)");
      g.addColorStop(1, "rgba(255,220,96,0)");
      sctx.fillStyle = g;
      sctx.fillRect(0, 0, 28, 28);

      // Ngôi sao 4 cánh ✦ thanh mảnh sắc gọn (lõi trắng tinh + viền ánh vàng tươi rực sáng)
      sctx.save();
      sctx.translate(14, 14);
      sctx.beginPath();
      sctx.moveTo(0, -11.5);
      sctx.quadraticCurveTo(0.8, -0.8, 11.5, 0);
      sctx.quadraticCurveTo(0.8, 0.8, 0, 11.5);
      sctx.quadraticCurveTo(-0.8, 0.8, -11.5, 0);
      sctx.quadraticCurveTo(-0.8, -0.8, 0, -11.5);
      sctx.closePath();
      sctx.fillStyle = "#FFFFFF";
      sctx.fill();
      sctx.strokeStyle = "rgba(255,204,58,0.85)";
      sctx.lineWidth = 1.05;
      sctx.stroke();
      sctx.restore();
    } else {
      // Hạt kim sa nhỏ trong veo: lõi trắng sáng + hào quang vàng nắng nhẹ, cực sạch
      const g = sctx.createRadialGradient(14, 14, 0, 14, 14, 11.5);
      g.addColorStop(0, "rgba(255,255,255,0.98)");
      g.addColorStop(0.28, "rgba(255,244,180,0.78)");
      g.addColorStop(0.58, "rgba(255,214,82,0.34)");
      g.addColorStop(1, "rgba(255,214,82,0)");
      sctx.fillStyle = g;
      sctx.fillRect(0, 0, 28, 28);

      // Chấm sáng trắng tinh ở tâm
      sctx.fillStyle = "#FFFFFF";
      sctx.beginPath();
      sctx.arc(14, 14, 2.2, 0, Math.PI * 2);
      sctx.fill();
    }
    cabDust.sprites[ck] = sc;
    return sc;
  }

  if (key.startsWith("scifi_")) {
    const isScifiLight = key === "scifi_light" || key === "scifi_sand";
    const rgb = key === "scifi_mid" ? "56,189,248" : key === "scifi_dark" ? "255,46,58" : key === "scifi_sand" ? "245,158,11" : "217,38,38";
    const g = sctx.createRadialGradient(14, 14, 0, 14, 14, 12.5);
    g.addColorStop(0, "rgba(255,255,255,0.96)");
    g.addColorStop(0.28, `rgba(${rgb},${isScifiLight ? 0.78 : 0.68})`);
    g.addColorStop(0.65, `rgba(${rgb},0.20)`);
    g.addColorStop(1, `rgba(${rgb},0)`);
    sctx.fillStyle = g;
    sctx.fillRect(0, 0, 28, 28);
    if (isStar) {
      // Hạt năng lượng hình thoi/chữ thập sắc kiểu Hologram
      sctx.strokeStyle = isScifiLight ? `rgba(${rgb},0.92)` : "rgba(255,255,255,0.88)";
      sctx.lineWidth = 1.3;
      sctx.beginPath();
      sctx.moveTo(14, 5); sctx.lineTo(14, 23);
      sctx.moveTo(5, 14); sctx.lineTo(23, 14);
      sctx.stroke();
    } else {
      sctx.fillStyle = "#FFFFFF";
      sctx.fillRect(12.5, 12.5, 3, 3);
    }
    cabDust.sprites[ck] = sc;
    return sc;
  }

  if (key.startsWith("chiikawa_")) {
    const isCkMid = key === "chiikawa_mid";
    const isCkIce = key === "chiikawa_ice";
    const isCkSand = key === "chiikawa_sand";
    const rgb = isCkMid ? "128,204,255" : isCkIce ? "126,198,242" : isCkSand ? "244,186,62" : "248,146,172";
    const g = sctx.createRadialGradient(14, 14, 0, 14, 14, 12.5);
    g.addColorStop(0, "rgba(255,255,255,0.98)");
    g.addColorStop(0.34, `rgba(${rgb},0.76)`);
    g.addColorStop(0.70, `rgba(${rgb},0.20)`);
    g.addColorStop(1, `rgba(${rgb},0)`);
    sctx.fillStyle = g;
    sctx.fillRect(0, 0, 28, 28);
    if (isStar) {
      sctx.save();
      sctx.translate(14, 14);
      sctx.beginPath();
      sctx.moveTo(0, -10.5);
      sctx.quadraticCurveTo(1.2, -1.2, 10.5, 0);
      sctx.quadraticCurveTo(1.2, 1.2, 0, 10.5);
      sctx.quadraticCurveTo(-1.2, 1.2, -10.5, 0);
      sctx.quadraticCurveTo(-1.2, -1.2, 0, -10.5);
      sctx.closePath();
      sctx.fillStyle = "#FFFFFF";
      sctx.fill();
      sctx.strokeStyle = `rgba(${rgb},0.85)`;
      sctx.lineWidth = 1.0;
      sctx.stroke();
      sctx.restore();
    } else {
      sctx.fillStyle = "#FFFFFF";
      sctx.beginPath();
      sctx.arc(14, 14, 2.3, 0, Math.PI * 2);
      sctx.fill();
    }
    cabDust.sprites[ck] = sc;
    return sc;
  }

    if (key.startsWith("lotr_")) {
    const isLtDark = key === "lotr_dark";
    const isLtMid = key === "lotr_mid";
    const rgb = isLtDark ? "255,112,38" : isLtMid ? "196,230,255" : "248,214,104";
    const g = sctx.createRadialGradient(14, 14, 0, 14, 14, 13);
    g.addColorStop(0, isLtDark ? "rgba(255,244,186,0.98)" : "rgba(255,255,252,0.98)");
    g.addColorStop(0.32, `rgba(${rgb},0.82)`);
    g.addColorStop(0.68, `rgba(${rgb},0.24)`);
    g.addColorStop(1, `rgba(${rgb},0)`);
    sctx.fillStyle = g;
    sctx.fillRect(0, 0, 28, 28);
    if (isStar) {
      sctx.save();
      sctx.translate(14, 14);
      sctx.beginPath();
      sctx.moveTo(0, -10.5);
      sctx.quadraticCurveTo(1.0, -1.0, 10.5, 0);
      sctx.quadraticCurveTo(1.0, 1.0, 0, 10.5);
      sctx.quadraticCurveTo(-1.0, 1.0, -10.5, 0);
      sctx.quadraticCurveTo(-1.0, -1.0, 0, -10.5);
      sctx.closePath();
      sctx.fillStyle = isLtDark ? "#FFE8A4" : "#FFFFFF";
      sctx.fill();
      sctx.restore();
    } else {
      sctx.fillStyle = isLtDark ? "#FFD684" : "#FFFDF6";
      sctx.beginPath();
      sctx.arc(14, 14, 2.2, 0, Math.PI * 2);
      sctx.fill();
    }
    cabDust.sprites[ck] = sc;
    return sc;
  }

  if (key.startsWith("wizard_")) {
    const isWzMid = key === "wizard_mid";
    const isWzEme = key === "wizard_emerald";
    const isWzDark = key === "wizard_dark";
    const rgb = isWzEme ? "138,236,186" : isWzMid ? "184,224,255" : isWzDark ? "255,196,86" : "255,216,74";
    const g = sctx.createRadialGradient(14, 14, 0, 14, 14, 13);
    g.addColorStop(0, "rgba(255,255,250,0.98)");
    g.addColorStop(0.32, `rgba(${rgb},0.78)`);
    g.addColorStop(0.68, `rgba(${rgb},0.22)`);
    g.addColorStop(1, `rgba(${rgb},0)`);
    sctx.fillStyle = g;
    sctx.fillRect(0, 0, 28, 28);
    if (isStar) {
      sctx.save();
      sctx.translate(14, 14);
      sctx.beginPath();
      sctx.moveTo(0, -11.5);
      sctx.quadraticCurveTo(1.1, -1.1, 11.5, 0);
      sctx.quadraticCurveTo(1.1, 1.1, 0, 11.5);
      sctx.quadraticCurveTo(-1.1, 1.1, -11.5, 0);
      sctx.quadraticCurveTo(-1.1, -1.1, 0, -11.5);
      sctx.closePath();
      sctx.fillStyle = "#FFFFFF";
      sctx.fill();
      sctx.restore();
    } else {
      sctx.fillStyle = "#FFFDF4";
      sctx.beginPath();
      sctx.arc(14, 14, 2.2, 0, Math.PI * 2);
      sctx.fill();
    }
    cabDust.sprites[ck] = sc;
    return sc;
  }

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
  const curSurfAttr = document.documentElement.getAttribute("data-surface");
  const isSciFiCab = curSurfAttr === "scifi";
  const isWizardCab = curSurfAttr === "wizard";
  const isLotrCab = curSurfAttr === "lotr";
  const isChiikawaCab = curSurfAttr === "chiikawa";
  const baseKey = curThemeAttr === "emerald" ? "emerald" : curThemeAttr === "sand" ? "sand" : curThemeAttr === "ice" ? "ice" : curThemeAttr === "midnight" ? "mid" : curThemeAttr === "dark" ? "dark" : "light";
  const spriteKey = isSciFiCab ? `scifi_${baseKey}` : isWizardCab ? `wizard_${baseKey}` : isLotrCab ? `lotr_${baseKey}` : isChiikawaCab ? `chiikawa_${baseKey}` : baseKey;
  const spriteDot = getDustSprite(spriteKey, false);
  const spriteStar = getDustSprite(spriteKey, true);
  const w = cabDust.w;
  const h = cabDust.h;

  const isLightDust = (baseKey === "light" || baseKey === "sand" || baseKey === "ice") && !isWizardCab && !isLotrCab;
  ctx.save();
  ctx.globalCompositeOperation = isLightDust ? "source-over" : "lighter";
  for (let i = 0; i < cabDust.motes.length; i++) {
    const m = cabDust.motes[i];
    m.t += m.speed * (isSciFiCab || (isLotrCab && baseKey === "dark") ? 1.45 : 1.0) * stepDt;
    if (m.t > 1) {
      m.t -= 1;
      m.spread = (Math.random() * 2 - 1) * 0.98;
    }

    // Sci-Fi, Phù thủy & Trung Địa: tàn lửa Mordor / đom đóm Anduin / bụi phép thuật bay ngược từ đáy lên!
    const riseUp = isSciFiCab || isWizardCab || isLotrCab;
    const coneHalfW = riseUp ? w * (0.24 + m.t * 0.26) : w * (0.37 + m.t * 0.14);
    const sway = Math.sin(cabDust.clock * m.swayFreq + m.swayPhase) * (isSciFiCab ? m.swayAmp * 0.55 : m.swayAmp);
    const px = w * 0.5 + m.spread * coneHalfW + sway;
    const py = riseUp ? h * 0.90 - m.t * (h * 0.84) : 6 + m.t * (h * 0.86);

    const vFade = Math.sin(Math.min(1, m.t) * Math.PI);
    const rawPulse = 0.5 + 0.5 * Math.sin(cabDust.clock * m.twinkleFreq + m.twinklePhase);
    const alpha = isLightDust
      ? Math.min(0.95, vFade * (0.34 + 0.62 * rawPulse * rawPulse))
      : Math.min(0.68, vFade * (0.24 + 0.44 * rawPulse));
    if (alpha < 0.04) continue;

    const useStar = m.isStar && rawPulse > (isLightDust ? 0.44 : 0.62);
    const sz = isLightDust
      ? m.r * (useStar ? 8.8 + rawPulse * 4.2 : 4.2 + rawPulse * 2.4)
      : m.r * (useStar ? 8.2 + rawPulse * 3.2 : 6.0 + rawPulse * 3.0);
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
  cabCat.gearDrop = { mix: 0, dir: -1, bounceT: 0, returning: false };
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
  cabCat._resetDt = true;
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
  const cabGearMoving = Boolean(
    cabCat.gearDrop &&
    ((cabCat.gearDrop.mix > 0.005 && cabCat.gearDrop.mix < 0.995) ||
      (cabCat.gearDrop.bounceT > 0 && cabCat.gearDrop.bounceT < 1))
  );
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
    !cabGearMoving &&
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
  const shouldCabDropGear =
    (cabCat.phase === "sit" && !cabCat.isPetting && cabCat.bellyTimer > 0.28) ||
    isNightCabSleep ||
    (cabCat.phase === "sit" && cabCat.isPetting && typeof isDarthVaderNori === "function" && isDarthVaderNori());
  if (typeof stepNoriGearDrop === "function") {
    stepNoriGearDrop(cabCat.gearDrop, shouldCabDropGear, dt, cabCat.x, cabCat.w);
  }
  const cabGearDetached = Boolean(cabCat.gearDrop && cabCat.gearDrop.mix > 0.005);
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
        cabCat.pounceBackView = false;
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

  const drawCabGearOverlay = (anchorY = cabCat.h - 4, faceShiftX = 0) => {
    if (!cabGearDetached || typeof drawNoriDroppedGear !== "function") return;
    drawNoriDroppedGear(ctx, {
      gear: cabCat.gearDrop,
      catX: cabCat.x,
      groundY: cabCat.h - 4,
      headX: cabCat.x - 0.6,
      headY: anchorY - 9.7 * 1.84,
      faceX: cabCat.x + faceShiftX,
      faceY: anchorY - 9.7 * 1.14,
      clock: cabCat.clock,
      outlineCol: outlineNow,
      canvasW: cabCat.w,
    });
  };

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
      skipHat: cabGearDetached,
      skipVisor: cabGearDetached,
      faceDraw: drawPettingHappyFace,
    });
    drawCabGearOverlay(cabCat.h - 4, 0);
    drawCabCatParticles(ctx, outlineNow, false);
    return;
  }
  if (cabCat.phase === "sit" && cabCat.bellyTimer > 0 && typeof drawExactBellyUpNori === "function") {
    const bElapsed = Math.max(0, 3.4 - cabCat.bellyTimer);
    const bIn = Math.min(1, bElapsed / 0.26);
    const bOut = Math.min(1, cabCat.bellyTimer / 0.30);
    const bEnv = bIn * bOut;
    drawExactBellyUpNori(ctx, {
      x: cabCat.x,
      y: cabCat.h - 4,
      clock: cabCat.clock,
      isPetting: false,
      scaleX: 1 + (1 - bEnv) * 0.12,
      scaleY: 0.88 + bEnv * 0.12,
    });
    drawCabGearOverlay(cabCat.h - 4, 0);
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
    drawCabGearOverlay(cabCat.h - 4, 0);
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

  // Khóa tọa độ bàn tay theo công thức hình học (tránh gọi getBoundingClientRect() mỗi frame gây forced reflow trên iOS!)
  const realDoorEdgeX = Math.max(cabCat.w * 0.5, Math.min(cabCat.w - 0.5, cabCat.x + pawReachX));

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

  // Khăn lau kính (hoặc Đũa phép làm phép Scourgify bắn tia sao ở theme Phù thủy!)
  if (isWiping) {
    const ws = cabCat.wipeSide || 1;
    const wyOff = cabCat.wipeYOff || 0;
    const clothX = ws * (rx * 0.98 + Math.cos(cabCat.timer * 10.5) * 4.4);
    const clothY = -ry * 1.36 + wyOff + Math.sin(cabCat.timer * 10.5) * 3.0;
    ctx.save();
    ctx.translate(clothX, clothY);
    if (typeof isSciFiSurface === "function" && isSciFiSurface()) {
      // Quẹt kiếm Laser Lightsaber phát sáng cùng màu theme Star Wars!
      const sp = getSciFiPropPalette();
      ctx.rotate(ws * (0.48 + Math.sin(cabCat.timer * 10.5) * 0.34));
      ctx.strokeStyle = sp.metalDark;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(-ws * 4.4, 3.6);
      ctx.lineTo(-ws * 1.4, 1.2);
      ctx.stroke();
      ctx.strokeStyle = sp.rim;
      ctx.lineWidth = 1.4;
      ctx.stroke();
      ctx.strokeStyle = `rgba(${sp.saberRgb || sp.ledRgb}, 0.50)`;
      ctx.lineWidth = 5.0;
      ctx.beginPath();
      ctx.moveTo(-ws * 1.2, 1.0);
      ctx.lineTo(ws * 7.4, -6.0);
      ctx.stroke();
      ctx.strokeStyle = sp.saber || sp.led;
      ctx.lineWidth = 2.6;
      ctx.stroke();
      ctx.strokeStyle = "#FFFFFF";
      ctx.lineWidth = 1.1;
      ctx.stroke();
    } else if (typeof isLotrSurface === "function" && isLotrSurface()) {
      // Lọ ánh sáng Galadriel (Phial of Galadriel) phát sáng xanh bạc quét kính!
      ctx.rotate(ws * (0.35 + Math.sin(cabCat.timer * 10.5) * 0.25));
      ctx.fillStyle = "#D8F2FF";
      ctx.strokeStyle = outlineCol;
      ctx.lineWidth = 1.15;
      ctx.beginPath();
      ctx.moveTo(0, -4.6);
      ctx.quadraticCurveTo(3.2, -1.0, 2.2, 3.6);
      ctx.quadraticCurveTo(0, 5.2, -2.2, 3.6);
      ctx.quadraticCurveTo(-3.2, -1.0, 0, -4.6);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#FFFFFF";
      ctx.beginPath();
      ctx.arc(0, 0.2, 1.5, 0, Math.PI * 2);
      ctx.fill();
      if (typeof drawNoriSparkle === "function") {
        drawNoriSparkle(ctx, ws * 3.8, -3.2, 3.5, 0.95);
      }
    } else if (typeof isWizardSurface === "function" && isWizardSurface()) {
      const wp = getWizardPropPalette();
      ctx.rotate(ws * (0.45 + Math.sin(cabCat.timer * 10.5) * 0.34));
      // Đũa phép gỗ sồi chạm khắc + đầu đũa lóe bùa Scourgify
      ctx.strokeStyle = wp.wand;
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      ctx.moveTo(-ws * 4.2, 3.2);
      ctx.lineTo(ws * 4.6, -3.6);
      ctx.stroke();
      ctx.fillStyle = wp.lumos;
      ctx.beginPath();
      ctx.arc(ws * 4.8, -3.8, 2.0, 0, Math.PI * 2);
      ctx.fill();
      if (typeof drawNoriSparkle === "function") {
        drawNoriSparkle(ctx, ws * 5.2, -4.0, 3.4, 0.95);
      }
    } else {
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
    }
    ctx.restore();
  }

  if (typeof drawNoriChiikawaBackTail === "function") {
    drawNoriChiikawaBackTail(ctx, rx, ry, outlineCol, cabCat.clock, cabCat.dir);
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

  if (isOpening || isWiping) {
    if (typeof drawNoriWizardScarf === "function") {
      drawNoriWizardScarf(ctx, rx, ry, 0, outlineCol, cabCat.clock, true);
    }
    if (typeof drawNoriLotrCloak === "function") {
      drawNoriLotrCloak(ctx, rx, ry, 0, outlineCol, cabCat.clock, true);
    }
    if (typeof drawNoriChiikawaOutfit === "function") {
      drawNoriChiikawaOutfit(ctx, rx, ry, 0, outlineCol, cabCat.clock, true, cabGearDetached);
    }
    if (typeof drawNoriDarthVaderSuit === "function") {
      drawNoriDarthVaderSuit(ctx, rx, ry, 0, outlineCol, cabCat.clock, true);
    }
    if (!cabGearDetached && typeof drawNoriWizardHat === "function") {
      drawNoriWizardHat(ctx, rx, ry, outlineCol, cabCat.clock, 0);
    }
    if (!cabGearDetached && typeof drawNoriLotrRing === "function") {
      drawNoriLotrRing(ctx, rx, ry, outlineCol, cabCat.clock, 0);
    }
    if (!cabGearDetached && typeof drawNoriDarthVaderHelmet === "function") {
      drawNoriDarthVaderHelmet(ctx, 0, ry, cabCat.clock, true);
    }
    // Quay lưng về phía màn hình (đẩy mở cửa / lau kính) + đuôi nhỏ ngoe nguẩy nhịp nhàng!
    const wag = isOpening
      ? Math.sin(cabCat.timer * 24) * 0.38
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

    // VÒNG LÔNG BỤNG KHÁC MÀU Y HỆT BÊN TỦ SÁCH (vẽ nửa elip trực tiếp, bỏ ctx.clip() tránh stencil GPU!)
    ctx.fillStyle = pal.belly;
    ctx.beginPath();
    ctx.ellipse(lookX * 0.55, 0, rx * 0.45, ry * 0.55, 0, Math.PI, 0);
    ctx.closePath();
    ctx.fill();

    if (typeof drawNoriWizardScarf === "function") {
      drawNoriWizardScarf(ctx, rx, ry, lookX, outlineCol, cabCat.clock, false);
    }
    if (typeof drawNoriLotrCloak === "function") {
      drawNoriLotrCloak(ctx, rx, ry, lookX, outlineCol, cabCat.clock, false);
    }
    if (typeof drawNoriChiikawaOutfit === "function") {
      drawNoriChiikawaOutfit(ctx, rx, ry, lookX, outlineCol, cabCat.clock, false, cabGearDetached);
    }
    if (typeof drawNoriDarthVaderSuit === "function") {
      drawNoriDarthVaderSuit(ctx, rx, ry, lookX, outlineCol, cabCat.clock, false);
    }
    if (!cabGearDetached && typeof drawNoriWizardHat === "function") {
      drawNoriWizardHat(ctx, rx, ry, outlineCol, cabCat.clock, 0);
    }
    if (!cabGearDetached && typeof drawNoriLotrRing === "function") {
      drawNoriLotrRing(ctx, rx, ry, outlineCol, cabCat.clock, 0);
    }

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
    if (!cabGearDetached && typeof drawNoriSciFiVisor === "function") {
      drawNoriSciFiVisor(ctx, cabCat.clock);
    }
    if (typeof drawNoriWizardFaceGear === "function") {
      drawNoriWizardFaceGear(ctx, pal, cabCat.clock);
    }
    ctx.restore();

    if (!cabGearDetached && typeof drawNoriDarthVaderHelmet === "function") {
      drawNoriDarthVaderHelmet(ctx, lookX, ry, cabCat.clock, false);
    }

    // Kiếm Laser Lightsaber cùng màu theme Star Wars trên tay Nori Tủ Kính!
    if (typeof drawNoriLightsaber === "function" && typeof isSciFiSurface === "function" && isSciFiSurface()) {
      // Khi đang nắm mép cửa kính bên phải để kéo đóng -> chuyển kiếm sang tay trái (-1) để khỏi đụng cửa!
      const sSide =
        isGrabbing || isPulling
          ? -1
          : isPouncing
          ? (cabCat.pounceMoteSide || -1)
          : isRunning
          ? cabCat.dir
          : -1;
      const sSwing =
        isPouncing && pJump > 0.1
          ? sSide * (-0.42 + Math.sin(pT * 28) * 0.25)
          : isSit && (mood === "love" || mood === "happy" || mood === "proud")
          ? Math.sin(cabCat.clock * 14) * 0.26
          : 0;
      drawNoriLightsaber(ctx, {
        rx,
        ry,
        side: sSide,
        clock: cabCat.clock,
        swing: sSwing,
        length: 17.0,
        moveMix: isRunning ? 1 : 0,
        pawColor: pal.body,
        outlineCol,
      });
    }
    if (typeof drawNoriChiikawaWeapon === "function" && typeof isChiikawaSurface === "function" && isChiikawaSurface()) {
      const wSide = (isGrabbing || isPulling) ? -1 : isPouncing ? (cabCat.pounceMoteSide || -1) : isRunning ? cabCat.dir : -1;
      const wSwing = isPouncing && pJump > 0.1 ? wSide * (-0.36 + Math.sin(pT * 26) * 0.22) : isSit && (mood === "love" || mood === "happy" || mood === "proud") ? Math.sin(cabCat.clock * 14) * 0.24 : 0;
      drawNoriChiikawaWeapon(ctx, {
        rx,
        ry,
        side: wSide,
        clock: cabCat.clock,
        swing: wSwing,
        moveMix: isRunning ? 1 : 0,
        pawColor: pal.body,
        outlineCol,
      });
    }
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
      if (typeof isSciFiSurface === "function" && isSciFiSurface()) {
        // Quả cầu tập huấn Jedi Training Remote (Marksman-H) bay lơ lửng trêu Nori!
        const sp = getSciFiPropPalette();
        const mg = ctx.createRadialGradient(mx, my, 0.5, mx, my, 9.0);
        mg.addColorStop(0, `rgba(${sp.coreRgb || "255, 255, 255"}, 0.85)`);
        mg.addColorStop(0.45, `rgba(${sp.ledRgb}, 0.36)`);
        mg.addColorStop(1, `rgba(${sp.ledRgb}, 0)`);
        ctx.fillStyle = mg;
        ctx.beginPath(); ctx.arc(mx, my, 9.0, 0, Math.PI * 2); ctx.fill();

        const sg = ctx.createRadialGradient(mx - 1.2, my - 1.2, 0.4, mx, my, 3.8);
        sg.addColorStop(0, "#E4ECF6");
        sg.addColorStop(0.6, "#8899AE");
        sg.addColorStop(1, "#394658");
        ctx.fillStyle = sg;
        ctx.strokeStyle = "#141C28";
        ctx.lineWidth = 0.85;
        ctx.beginPath(); ctx.arc(mx, my, 3.6, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        // Rãnh xích đạo & các mắt bắn laser đỏ/xanh đặc trưng
        ctx.strokeStyle = "rgba(20,28,40,0.65)";
        ctx.lineWidth = 0.7;
        ctx.beginPath(); ctx.moveTo(mx - 3.4, my); ctx.lineTo(mx + 3.4, my); ctx.stroke();
        ctx.fillStyle = sp.led;
        ctx.beginPath();
        ctx.arc(mx - 1.3, my - 1.3, 0.9, 0, Math.PI * 2);
        ctx.arc(mx + 1.5, my + 1.1, 0.85, 0, Math.PI * 2);
        ctx.fill();
      } else if (typeof isChiikawaSurface === "function" && isChiikawaSurface()) {
        const cp = getChiikawaPropPalette();
        const mg = ctx.createRadialGradient(mx, my, 0.5, mx, my, 9.0);
        mg.addColorStop(0, "rgba(255,255,255,0.94)");
        mg.addColorStop(0.5, `rgba(${cp.sparkRgb},0.36)`);
        mg.addColorStop(1, `rgba(${cp.sparkRgb},0)`);
        ctx.fillStyle = mg;
        ctx.beginPath(); ctx.arc(mx, my, 9.0, 0, Math.PI * 2); ctx.fill();
        if (cp.isMomonga) {
          // Quả đào hồng chín mọng bay trêu Momonga!
          ctx.fillStyle = "#FFB6C8";
          ctx.strokeStyle = outlineCol;
          ctx.lineWidth = 0.95;
          ctx.beginPath();
          ctx.moveTo(mx, my - 3.8);
          ctx.bezierCurveTo(mx + 4.8, my - 4.0, mx + 4.8, my + 3.0, mx, my + 4.2);
          ctx.bezierCurveTo(mx - 4.8, my + 3.0, mx - 4.8, my - 4.0, mx, my - 3.8);
          ctx.fill(); ctx.stroke();
          ctx.fillStyle = "#6FC998";
          ctx.beginPath(); ctx.ellipse(mx + 2.0, my - 4.0, 2.2, 1.1, -0.45, 0, Math.PI * 2); ctx.fill();
        } else if (cp.isHachiware) {
          // Ngôi sao nhỏ Hoshi phát sáng!
          if (typeof drawNoriSparkle === "function") drawNoriSparkle(ctx, mx, my, 4.4, mAlpha);
        } else {
          // Chiếc bánh Pudding mini lơ lửng trêu Chiikawa / Usagi!
          ctx.fillStyle = "#FDE084";
          ctx.strokeStyle = outlineCol;
          ctx.lineWidth = 0.9;
          ctx.beginPath();
          ctx.moveTo(mx - 4.2, my + 2.8); ctx.lineTo(mx - 2.8, my - 2.6);
          ctx.lineTo(mx + 2.8, my - 2.6); ctx.lineTo(mx + 4.2, my + 2.8);
          ctx.closePath(); ctx.fill(); ctx.stroke();
          ctx.fillStyle = "#A8591C";
          ctx.beginPath();
          ctx.ellipse(mx, my - 2.4, 3.0, 1.3, 0, 0, Math.PI * 2);
          ctx.fill();
        }
      } else if (typeof isLotrSurface === "function" && isLotrSurface()) {
        // Con bướm đêm trắng phát sáng của Gandalf vỗ cánh trêu Nori!
        const flap = Math.sin(cabCat.clock * 32) * 0.55;
        const mg = ctx.createRadialGradient(mx, my, 0.5, mx, my, 9.0);
        mg.addColorStop(0, "rgba(232, 248, 255, 0.92)");
        mg.addColorStop(0.48, "rgba(154, 214, 255, 0.36)");
        mg.addColorStop(1, "rgba(154, 214, 255, 0)");
        ctx.fillStyle = mg;
        ctx.beginPath();
        ctx.arc(mx, my, 9.0, 0, Math.PI * 2);
        ctx.fill();
        [-1, 1].forEach((side) => {
          ctx.save();
          ctx.translate(mx + side * 1.4, my);
          ctx.rotate(side * (-0.25 + flap));
          ctx.fillStyle = "rgba(244, 250, 255, 0.94)";
          ctx.strokeStyle = "rgba(96, 134, 178, 0.72)";
          ctx.lineWidth = 0.7;
          ctx.beginPath();
          ctx.ellipse(side * 3.4, -1.0, 3.8, 2.2, side * -0.22, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.restore();
        });
        ctx.fillStyle = "#5B6A7A";
        ctx.beginPath();
        ctx.ellipse(mx, my + 0.4, 1.1, 2.5, 0, 0, Math.PI * 2);
        ctx.fill();
      } else if (typeof isWizardSurface === "function" && isWizardSurface()) {
        // Trái bóng Golden Snitch vàng có đôi cánh trắng vỗ phành phạch trêu Nori!
        const flap = Math.sin(cabCat.clock * 38) * 0.55;
        const mg = ctx.createRadialGradient(mx, my, 0.5, mx, my, 8.5);
        mg.addColorStop(0, "rgba(255, 248, 200, 0.92)");
        mg.addColorStop(0.45, "rgba(255, 208, 86, 0.36)");
        mg.addColorStop(1, "rgba(255, 208, 86, 0)");
        ctx.fillStyle = mg;
        ctx.beginPath();
        ctx.arc(mx, my, 8.5, 0, Math.PI * 2);
        ctx.fill();

        // 2 cánh trắng mảnh vỗ nhanh 2 bên bóng Snitch
        [-1, 1].forEach((side) => {
          ctx.save();
          ctx.translate(mx + side * 2.2, my - 0.5);
          ctx.rotate(side * (-0.35 + flap));
          ctx.fillStyle = "rgba(255, 253, 248, 0.92)";
          ctx.strokeStyle = "rgba(120, 92, 42, 0.72)";
          ctx.lineWidth = 0.75;
          ctx.beginPath();
          ctx.ellipse(side * 3.8, -0.6, 4.1, 1.55, side * -0.18, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.restore();
        });

        // Thân bóng vàng Snitch
        const sg = ctx.createRadialGradient(mx - 0.8, my - 0.8, 0.3, mx, my, 2.9);
        sg.addColorStop(0, "#FFF9D6");
        sg.addColorStop(0.55, "#F2BE3E");
        sg.addColorStop(1, "#A87416");
        ctx.fillStyle = sg;
        ctx.strokeStyle = "#4A3210";
        ctx.lineWidth = 0.85;
        ctx.beginPath();
        ctx.arc(mx, my, 2.7, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      } else {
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
      }
      ctx.restore();
    }
  }

  drawCabGearOverlay(groundY - bounce, 0);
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
      (!cabCat.gearDrop || cabCat.gearDrop.mix <= 0.005 || (cabCat.gearDrop.mix >= 0.995 && (cabCat.gearDrop.bounceT <= 0 || cabCat.gearDrop.bounceT >= 1))) &&
      (!cabCat.particles || cabCat.particles.length === 0);
    if (isIdleClosed && now - lastTs < 48) {
      cabCat._wasIdleClosed = true;
      cabinetAnimId = requestAnimationFrame(tick);
      return;
    }
    const rawDt = (now - lastTs) / 1000;
    const capDt = cabCat._resetDt || (!isIdleClosed && cabCat._wasIdleClosed) ? 0.016 : (isIdleClosed ? 0.055 : 0.033);
    const dt = Math.min(capDt, Math.max(0.004, rawDt));
    cabCat._resetDt = false;
    cabCat._wasIdleClosed = isIdleClosed;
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

  let list = state.giftGroups.filter((g) => {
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

  if (filters.merchSort === "name") {
    list = [...list].sort((a, b) => VI_COLLATOR.compare(a.title || "", b.title || ""));
  } else if (filters.merchSort === "qty") {
    const qtyMap = new Map(list.map((g) => [g.id, getGroupGiftStats(g).qty]));
    list = [...list].sort((a, b) => (qtyMap.get(b.id) || 0) - (qtyMap.get(a.id) || 0));
  } else if (filters.merchSort === "spent") {
    const spMap = new Map(list.map((g) => [g.id, getGroupGiftStats(g).spent]));
    list = [...list].sort((a, b) => (spMap.get(b.id) || 0) - (spMap.get(a.id) || 0));
  }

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

    const totalCabPages = Math.max(1, Math.ceil(allCards.length / CAB_PAGE_SIZE));
    if (cabinetPage >= totalCabPages) cabinetPage = totalCabPages - 1;
    if (cabinetPage < 0) cabinetPage = 0;
    const pageStart = cabinetPage * CAB_PAGE_SIZE;
    const pageCards = allCards.slice(pageStart, pageStart + CAB_PAGE_SIZE);
    const cabItemSz = pageCards.length >= 29 ? 56 : pageCards.length >= 19 ? 64 : 74;
    cabinetItemHalf = cabItemSz * 0.5;

    const missingCabRefs = [];
    pageCards.forEach(({ g, it }) => {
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

    const itemsHtml = pageCards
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

    const cabPagerHtml =
      totalCabPages > 1
        ? `<div class="cab-pager">
             <button type="button" class="btn btn-sm" id="cabPrevPageBtn" style="height:26px;" ${cabinetPage <= 0 ? "disabled" : ""}>‹ Tủ trước</button>
             <span class="mono small-muted">Tủ ${cabinetPage + 1}/${totalCabPages} · ${pageCards.length}/${allCards.length} món</span>
             <button type="button" class="btn btn-sm" id="cabNextPageBtn" style="height:26px;" ${cabinetPage >= totalCabPages - 1 ? "disabled" : ""}>Tủ sau ›</button>
           </div>`
        : "";

    container.innerHTML = `
      <div class="cabinet-wrap" style="--cab-item-sz:${cabItemSz}px;">
        <div class="cabinet-frame ${cabinetIsOpen ? "is-open" : ""} ${state.catEnabled === false ? "no-cat" : ""}" id="giftCabinetFrame">
          <div class="cabinet-stage" id="giftCabinetStage">
            <img class="cabinet-static-bg" id="cabinetStaticBg" src="${buildCabinetStaticBgUrl(document.documentElement.getAttribute("data-theme") || state.theme || "light", 0, 0, getUiSurfaceId())}" alt="" decoding="async" />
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
        ${cabPagerHtml}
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

    const prevCabBtn = container.querySelector("#cabPrevPageBtn");
    if (prevCabBtn) {
      prevCabBtn.addEventListener("click", () => {
        if (cabinetPage <= 0) return;
        cabinetPage--;
        SFX.filter();
        renderMerch();
      });
    }
    const nextCabBtn = container.querySelector("#cabNextPageBtn");
    if (nextCabBtn) {
      nextCabBtn.addEventListener("click", () => {
        if (cabinetPage >= totalCabPages - 1) return;
        cabinetPage++;
        SFX.filter();
        renderMerch();
      });
    }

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
async function openGiftGroupForm(groupId = null) {
  const modalTok = claimModalOpenToken();
  const g = groupId ? state.giftGroups.find((x) => x.id === groupId) : null;
  if (g) {
    const linked = findLinkedSeriesForGiftGroup(g);
    await ensureImgKeysLoaded([g.cover, linked?.cover]);
    if (!isModalOpenTokenCurrent(modalTok)) return;
  }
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

    body.querySelector("#cancelGgBtn").addEventListener("click", async () => {
      if (typeof checkModalDiscardConfirmed === "function" && !(await checkModalDiscardConfirmed())) return;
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
  const modalTok = claimModalOpenToken();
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
  if (!isModalOpenTokenCurrent(modalTok)) return;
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
        <div style="display:flex; justify-content:space-between; align-items:flex-start; gap:8px;">
          <div style="font-size:15px; font-weight:700; line-height:1.3; min-width:0;">${esc(g.title)}</div>
          <div class="view-menu-wrap" id="giftGroupActionsWrap">
            <button type="button" class="btn btn-sm crumb-icon-btn" id="giftGroupActionsToggleBtn" title="Tuỳ chọn bộ quà" aria-label="Tuỳ chọn bộ quà" aria-expanded="false">
              <svg viewBox="0 0 24 24"><circle cx="12" cy="5" r="1.6" fill="currentColor" stroke="none"/><circle cx="12" cy="12" r="1.6" fill="currentColor" stroke="none"/><circle cx="12" cy="19" r="1.6" fill="currentColor" stroke="none"/></svg>
            </button>
            <div class="view-pop sec-action-pop" id="giftGroupActionsMenu">
              <button type="button" id="editGiftGroupBtn">
                <svg viewBox="0 0 24 24"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
                <span>Sửa thông tin</span>
              </button>
              <div class="sec-pop-sep"></div>
              <button type="button" class="is-danger" id="delGiftGroupBtn">
                <svg viewBox="0 0 24 24"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/><path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/></svg>
                <span>Xoá bộ quà</span>
              </button>
            </div>
          </div>
        </div>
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
    ${g.note ? `<div class="small-muted concave-subbox" style="margin-top:8px; padding:7px 9px;">${esc(g.note)}</div>` : ""}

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

    ${listHtml}`;

  let cleanupGgMenu = null;
  openModal(`Quà — ${g.title}`, html, (body) => {
    const ggActWrap = body.querySelector("#giftGroupActionsWrap");
    const ggActBtn = body.querySelector("#giftGroupActionsToggleBtn");
    const ggActMenu = body.querySelector("#giftGroupActionsMenu");
    const closeGgMenu = () => {
      if (ggActMenu) ggActMenu.classList.remove("open");
      if (ggActBtn) {
        ggActBtn.classList.remove("is-open");
        ggActBtn.setAttribute("aria-expanded", "false");
      }
    };
    if (ggActBtn && ggActMenu) {
      ggActBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        const willOpen = !ggActMenu.classList.contains("open");
        ggActMenu.classList.toggle("open", willOpen);
        ggActBtn.classList.toggle("is-open", willOpen);
        ggActBtn.setAttribute("aria-expanded", willOpen ? "true" : "false");
        SFX.filter();
      });
      const onDocClick = (e) => {
        if (ggActWrap && !ggActWrap.contains(e.target)) closeGgMenu();
      };
      document.addEventListener("click", onDocClick);
      cleanupGgMenu = () => document.removeEventListener("click", onDocClick);
    }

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
    body.querySelector("#editGiftGroupBtn").addEventListener("click", () => {
      closeGgMenu();
      openGiftGroupForm(groupId);
    });
    body.querySelector("#delGiftGroupBtn").addEventListener("click", async () => {
      closeGgMenu();
      if (!(await appConfirm(`Xoá "${g.title}" cùng toàn bộ ${st.qty} quà bên trong?`, { danger: true }))) return;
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
  }, () => {
    if (typeof cleanupGgMenu === "function") cleanupGgMenu();
  });
}

// Thêm / Sửa từng món quà trong Truyện tranh/Sách có quà
async function openGiftItemForm(groupId, giftId = null) {
  const modalTok = claimModalOpenToken();
  const g = state.giftGroups.find((x) => x.id === groupId);
  if (!g) return;
  const it = giftId ? (g.gifts || []).find((x) => x.id === giftId) : null;
  await ensureImgKeysLoaded([it?.image, g.cover]);
  if (!isModalOpenTokenCurrent(modalTok)) return;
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
        <span>Mua / nhận từ trước (không tính vào hạn mức tháng & Kỷ niệm Tháng/Năm)</span>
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
      delBtn.addEventListener("click", async () => {
        if (!(await appConfirm(`Xoá quà "${it.name}"?`, { danger: true }))) return;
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
        dateCustom: !giftIsLegacyVal && Boolean(giftDateTouched || it?.dateCustom || (chosenGiftDate !== baselineGiftDate)),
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

  let filteredWish = allWishlist.filter((p) => {
    if (!matchPub(p.publisher || "Khác")) return false;
    if (q && !normVN(`${p.title} ${p.publisher} ${p.gift || ""} ${p.note || ""}`).includes(q)) return false;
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
    btn.addEventListener("click", async () => {
      const item = state.pinned.find((x) => x.id === btn.dataset.delWish);
      if (!item) return;
      if (!(await appConfirm(`Xoá kèo "${item.title}" khỏi Wishlist?`, { danger: true }))) return;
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

async function openManualPinForm(editId = null) {
  const modalTok = claimModalOpenToken();
  const existing = editId ? state.pinned.find((x) => x.id === editId) : null;
  if (existing?.image) {
    await ensureImgKeysLoaded([existing.image]);
    if (!isModalOpenTokenCurrent(modalTok)) return;
  }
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
          ${renderPublisherSelectFieldHtml({ name: "publisher", id: "pinPubSel", selected: existing?.publisher || matchedInit?.publisher || getSafeDefaultPublisher() })}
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
          ? `<div class="concave-subbox" style="display:flex; align-items:center; gap:10px; padding:8px 10px;">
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
        <span>Mua từ trước (không tính vào hạn mức tháng & Kỷ niệm Tháng/Năm)</span>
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
    body.querySelector("#quickImportForm").addEventListener("submit", async (e) => {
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
            if (!(await appConfirm(`Mục "${preSecName}" đã có sẵn Tập ${dupTxt}. Vẫn muốn nhập thêm?`, { title: "Trùng số tập" }))) return;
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
            dateCustom: !qiIsLegacy,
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
            dateCustom: !qiIsLegacy,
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
              dateCustom: !qiIsLegacy,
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
          dateCustom: !qiIsLegacy,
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


let spendingMonthsRange = "6"; // "6" | "12" | "all"

async function openSpendingDrilldown(kind, key, label) {
  const modalTok = claimModalOpenToken();
  const rows = [];
  let totalUnitCount = 0;

  if (kind === "month") {
    const seriesMap = new Map();
    (state.series || []).forEach((s) => {
      (s.sections || []).forEach((sec) => {
        (sec.volumes || []).forEach((v) => {
          if (!v.isLegacy && (v.date || "").slice(0, 7) === key) {
            let rec = seriesMap.get(s.id);
            if (!rec) {
              rec = {
                kind: "series",
                series: s,
                seriesId: s.id,
                vols: [],
                secNames: new Set(),
                paid: 0,
                cover: 0,
                lastDate: "",
                fallbackImg: "",
              };
              seriesMap.set(s.id, rec);
            }
            rec.vols.push(v);
            if (sec.name) rec.secNames.add(sec.name);
            rec.paid += Number(v.paidPrice) || 0;
            rec.cover += Number(v.coverPrice) || 0;
            if ((v.date || "") > rec.lastDate) rec.lastDate = v.date || "";
            if (!rec.fallbackImg && v.image) rec.fallbackImg = v.image;
          }
        });
      });
    });

    seriesMap.forEach((rec) => {
      const s = rec.series;
      const rangeTxt = formatVolRangesCompact(rec.vols);
      const secPart = rec.secNames.size === 1 ? [...rec.secNames][0] : `${rec.secNames.size} mục`;
      totalUnitCount += rec.vols.length;
      rows.push({
        kind: "series",
        seriesId: s.id,
        title: s.title,
        sub: `${s.publisher} · ${secPart}${rangeTxt ? ` · ${rangeTxt}` : ""}`,
        rightSub: `${rec.vols.length} tập`,
        paid: rec.paid,
        cover: rec.cover,
        date: rec.lastDate,
        publisher: s.publisher,
        coverRef: s.cover || rec.fallbackImg || "",
        posY: getCoverPosY(s),
      });
    });

    const giftMap = new Map();
    (state.giftGroups || []).forEach((g) => {
      (g.gifts || []).forEach((m) => {
        if (!m.isLegacy && (m.date || "").slice(0, 7) === key) {
          let rec = giftMap.get(g.id);
          if (!rec) {
            rec = {
              kind: "group",
              group: g,
              groupId: g.id,
              qty: 0,
              names: [],
              paid: 0,
              lastDate: "",
              fallbackImg: "",
            };
            giftMap.set(g.id, rec);
          }
          rec.qty += Math.max(1, Number(m.quantity) || 1);
          if (m.name && rec.names.length < 3) rec.names.push(m.name);
          rec.paid += Number(m.price) || 0;
          if ((m.date || "") > rec.lastDate) rec.lastDate = m.date || "";
          if (!rec.fallbackImg && m.image) rec.fallbackImg = m.image;
        }
      });
    });

    giftMap.forEach((rec) => {
      const g = rec.group;
      const linked = findLinkedSeriesForGiftGroup(g);
      totalUnitCount += rec.qty;
      rows.push({
        kind: "group",
        groupId: g.id,
        title: `Quà: ${g.title}`,
        sub: `Quà & Đồ · ${g.publisher}${rec.names.length ? ` · ${rec.names.join(", ")}` : ""}`,
        rightSub: `${rec.qty} quà`,
        paid: rec.paid,
        cover: rec.paid,
        date: rec.lastDate,
        publisher: g.publisher,
        coverRef: (g.customCover && g.cover) || linked?.cover || g.cover || rec.fallbackImg || "",
        posY: getGiftGroupCoverPosY(g),
      });
    });

    rows.sort((a, b) => b.paid - a.paid || (b.date || "").localeCompare(a.date || ""));
  } else if (kind === "pub") {
    (state.series || []).forEach((s) => {
      if (findCanonicalPublisher(s.publisher) !== key) return;
      const vols = getAllSeriesVolumes(s);
      const spent = vols.reduce((a, v) => a + (Number(v.paidPrice) || 0), 0);
      const cover = vols.reduce((a, v) => a + (Number(v.coverPrice) || 0), 0);
      totalUnitCount += vols.length;
      rows.push({
        kind: "series",
        seriesId: s.id,
        title: s.title,
        sub: `${s.category} · ${(s.sections || []).length} mục`,
        rightSub: `${vols.length} tập`,
        paid: spent,
        cover,
        publisher: s.publisher,
        coverRef: s.cover || "",
        posY: getCoverPosY(s),
      });
    });
    (state.giftGroups || []).forEach((g) => {
      if (findCanonicalPublisher(g.publisher) !== key) return;
      const st = getGroupGiftStats(g);
      const linked = findLinkedSeriesForGiftGroup(g);
      totalUnitCount += st.qty;
      rows.push({
        kind: "group",
        groupId: g.id,
        title: `Quà: ${g.title}`,
        sub: `Quà & Đồ · ${st.itemCount} loại`,
        rightSub: `${st.qty} quà`,
        paid: st.spent,
        cover: st.spent,
        publisher: g.publisher,
        coverRef: (g.customCover && g.cover) || linked?.cover || g.cover || "",
        posY: getGiftGroupCoverPosY(g),
      });
    });
    rows.sort((a, b) => b.paid - a.paid);
  } else if (kind === "cat") {
    if (key === "Quà & Đồ") {
      (state.giftGroups || []).forEach((g) => {
        const st = getGroupGiftStats(g);
        const linked = findLinkedSeriesForGiftGroup(g);
        totalUnitCount += st.qty;
        rows.push({
          kind: "group",
          groupId: g.id,
          title: g.title,
          sub: `${g.publisher} · ${st.itemCount} loại quà`,
          rightSub: `${st.qty} quà`,
          paid: st.spent,
          cover: st.spent,
          publisher: g.publisher,
          coverRef: (g.customCover && g.cover) || linked?.cover || g.cover || "",
          posY: getGiftGroupCoverPosY(g),
        });
      });
    } else {
      (state.series || []).forEach((s) => {
        if (findCanonicalBookCategory(s.category) !== key) return;
        const vols = getAllSeriesVolumes(s);
        const spent = vols.reduce((a, v) => a + (Number(v.paidPrice) || 0), 0);
        const cover = vols.reduce((a, v) => a + (Number(v.coverPrice) || 0), 0);
        totalUnitCount += vols.length;
        rows.push({
          kind: "series",
          seriesId: s.id,
          title: s.title,
          sub: `${s.publisher} · ${(s.sections || []).length} mục`,
          rightSub: `${vols.length} tập`,
          paid: spent,
          cover,
          publisher: s.publisher,
          coverRef: s.cover || "",
          posY: getCoverPosY(s),
        });
      });
    }
    rows.sort((a, b) => b.paid - a.paid);
  }

  const refsToLoad = rows.map((r) => r.coverRef).filter(Boolean);
  if (refsToLoad.length) {
    await ensureImgKeysLoaded(refsToLoad);
    if (!isModalOpenTokenCurrent(modalTok)) return;
  }

  const totalPaid = rows.reduce((a, r) => a + r.paid, 0);
  const totalCover = rows.reduce((a, r) => a + r.cover, 0);
  const saved = totalCover - totalPaid;

  const listHtml = rows.length
    ? `<div class="drill-list">${rows
        .map((r, idx) => {
          const imgSrc = resolveImg(r.coverRef);
          const posY = typeof r.posY === "number" ? r.posY : 25;
          const borderAccent = !imgSrc && r.publisher ? `style="border-left:3px solid ${pubColorVar(r.publisher)}"` : "";
          return `
          <button type="button" class="drill-item ${imgSrc ? "has-bg-cover" : ""}" ${borderAccent} data-drill-idx="${idx}">
            ${imgSrc ? `<div class="row-bg-cover"><img src="${esc(imgSrc)}" style="object-position:center ${posY}%;" alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer" /></div>` : ""}
            <div style="min-width:0; flex:1;">
              <div class="row-text-scrim">
                <div style="font-size:13.5px; font-weight:600; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${esc(r.title)}</div>
                <div class="small-muted" style="font-size:11px; margin-top:2px; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${esc(r.sub)}</div>
              </div>
            </div>
            <div class="row-text-scrim is-right" style="text-align:right; align-items:flex-end; flex-shrink:0;">
              <div class="mono" style="font-size:13px; font-weight:600;">${fmtMoney(r.paid)}</div>
              ${r.rightSub ? `<div class="small-muted mono" style="font-size:10.5px; margin-top:2px;">${esc(r.rightSub)}</div>` : ""}
            </div>
          </button>`;
        })
        .join("")}</div>`
    : `<div class="empty" style="padding:20px;">
         <div class="empty-title" style="font-size:13px;">Chưa có khoản chi nào</div>
         <div class="empty-desc" style="margin-bottom:0;">Không tìm thấy sách hoặc quà nào trong mục này.</div>
       </div>`;

  const html = `
    <div class="form-grid" style="gap:10px;">
      <div class="boxset-hint mono">
        ${rows.length} bộ (${totalUnitCount} tập/món) · Tổng thực chi <strong>${fmtMoney(totalPaid)}</strong>${
          saved > 0 ? ` · Tiết kiệm ${fmtMoney(saved)}` : ""
        }
      </div>
      ${listHtml}
    </div>`;

  const prefix = kind === "month" ? "Chi tiêu" : kind === "pub" ? "NXB" : "Danh mục";
  openModal(`${prefix}: ${label}`, html, (body) => {
    body.querySelectorAll("[data-drill-idx]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const r = rows[Number(btn.dataset.drillIdx)];
        if (!r) return;
        SFX.openBook();
        if (r.kind === "series") {
          openSeriesDetail(r.seriesId);
        } else if (r.kind === "group") {
          openGiftGroupDetail(r.groupId);
        }
      });
    });
  });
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
  const allMonthTotals = {};

  const now = new Date();
  const currentYM = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
  allMonthTotals[currentYM] = 0;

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
        if (/^\d{4}-\d{2}$/.test(ym)) {
          allMonthTotals[ym] = (allMonthTotals[ym] || 0) + p;
        }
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
        if (/^\d{4}-\d{2}$/.test(ym)) {
          allMonthTotals[ym] = (allMonthTotals[ym] || 0) + p;
        }
      }
    });
  });

  const monthTotals = allMonthTotals;
  let displayMonths = [];
  if (spendingMonthsRange === "all") {
    displayMonths = Object.keys(allMonthTotals)
      .filter((ym) => ym === currentYM || (allMonthTotals[ym] || 0) > 0)
      .sort((a, b) => b.localeCompare(a));
  } else {
    const countM = spendingMonthsRange === "12" ? 12 : 6;
    for (let i = countM - 1; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const ym = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
      if (!allMonthTotals.hasOwnProperty(ym)) allMonthTotals[ym] = 0;
      displayMonths.push(ym);
    }
  }
  const mTitleEl = document.getElementById("chartMonthsTitle");
  if (mTitleEl) {
    mTitleEl.textContent =
      spendingMonthsRange === "all"
        ? `Chi tiêu toàn bộ (${displayMonths.length} tháng)`
        : spendingMonthsRange === "12"
        ? "Chi tiêu 12 tháng gần nhất"
        : "Chi tiêu 6 tháng gần nhất";
  }
  document.querySelectorAll("#spendMonthsSeg button[data-sm]").forEach((b) => {
    b.classList.toggle("active", b.dataset.sm === spendingMonthsRange);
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
  const isOverBudget = limit === 0 ? thisMonthSpent > 0 : thisMonthSpent >= limit;
  const isWarnBudget = !isOverBudget && limit > 0 && thisMonthSpent / limit >= 0.5;
  bar.classList.toggle("warn", isWarnBudget);
  bar.classList.toggle("over", isOverBudget);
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

  // Helper for interactive bar lists (chạm vào cột để soi chi tiết từng cuốn & quà!)
  function renderBars(elId, entries, drillKind) {
    const max = Math.max(...entries.map((e) => e.val), 1);
    const wrapEl = document.getElementById(elId);
    wrapEl.innerHTML = entries
      .map((e, idx) => {
        const targetPct = Math.round((e.val / max) * 100);
        const initPct = animateSpending && isRichFx() ? 0 : targetPct;
        return `
      <div class="bar-row is-clickable" data-bar-idx="${idx}" title="Chạm để xem chi tiết ${esc(e.label)}">
        <span style="overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">${esc(e.label)}</span>
        <div class="bar-track"><div class="bar-fill" data-target-w="${targetPct}" style="width:${initPct}%; transition-delay:${idx * 30}ms"></div></div>
        <span class="bar-val mono">${fmtMoney(e.val)}</span>
        <span class="bar-row-chev">›</span>
      </div>`;
      })
      .join("");
    wrapEl.querySelectorAll("[data-bar-idx]").forEach((rowEl) => {
      rowEl.addEventListener("click", () => {
        const entry = entries[Number(rowEl.dataset.barIdx)];
        if (!entry) return;
        SFX.openBook();
        openSpendingDrilldown(drillKind, entry.key, entry.label);
      });
    });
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
    displayMonths.map((ym) => ({ key: ym, label: `T${ym.slice(5)}/${ym.slice(2, 4)}`, val: monthTotals[ym] || 0 })),
    "month"
  );
  renderBars(
    "chartPublishers",
    Object.entries(pubTotals).map(([k, v]) => ({ key: k, label: k, val: v })),
    "pub"
  );
  renderBars(
    "chartCategories",
    Object.entries(catTotals).map(([k, v]) => ({ key: k, label: k, val: v })),
    "cat"
  );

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
      btn.addEventListener("click", async () => {
        const p = state.pinned.find((x) => x.id === btn.dataset.editPinPrice);
        if (!p) return;
        const val = await appPrompt(`Nhập số tiền dự chi (VNĐ) cho "${p.title}":`, String(p.estPrice || 0), {
          title: "Đổi tiền dự chi",
          inputMode: "numeric",
        });
        if (val === null) return;
        pushUndo(`đổi dự chi "${p.title}"`);
        p.estPrice = Math.max(0, Number(val.replace(/[^\d]/g, "")) || 0);
        saveState();
        renderSpending();
        showToast("Đã cập nhật dự chi.", { undoable: true });
      });
    });
    pinContainer.querySelectorAll("[data-unpin]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const targetPin = state.pinned.find((x) => x.id === btn.dataset.unpin);
        if (!(await appConfirm(`Bỏ "${targetPin ? targetPin.title : "mục này"}" khỏi dự chi?`, { danger: true }))) return;
        pushUndo(`bỏ ghim "${targetPin ? targetPin.title : "dự chi"}"`);
        state.pinned = state.pinned.filter((x) => x.id !== btn.dataset.unpin);
        saveState();
        renderMerch();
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
let _settingsActiveTab = "ui"; // "ui" | "catalog" | "data"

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
                  <button type="button" class="chip ${getUiSurfaceId() === sf.id ? "active" : ""}" data-surf="${sf.id}">${sf.label}</button>`).join("")}
              </div>
            </div>
            <div class="surface-col">
              <div class="surface-col-head">Phim ảnh</div>
              <div class="surface-col-list">
                ${SURFACE_LIST.filter((sf) => sf.group === "movie").map((sf) => `
                  <button type="button" class="chip ${getUiSurfaceId() === sf.id ? "active" : ""}" data-surf="${sf.id}">${sf.label}</button>`).join("")}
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
          <div class="concave-subbox" style="display:flex; align-items:center; justify-content:space-between; gap:8px; margin-top:8px; padding:6px 9px;">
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
        <div class="small-muted">Dữ liệu lưu trên <strong>IndexedDB</strong> (chống tràn 5MB Safari) và tự chống trùng ảnh. Nên xuất 1 file sao lưu vào iCloud Drive mỗi tháng.</div>
        <div class="small-muted mono" id="lastBackupMeta"></div>
        <div style="display:flex; flex-wrap:wrap; gap:8px;">
          <button class="btn btn-sm btn-primary" id="exportJsonBtn">Lưu iCloud / Xuất .json</button>
          <button class="btn btn-sm" id="optimizeImgsBtn" title="Tối ưu ảnh về chuẩn 760×1140 WebP/JPEG 85%">Tối ưu ảnh</button>
          <button class="btn btn-sm" id="importJsonBtn">Nhập file (.json)</button>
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
        const btn = e.target.closest("button[data-stab]");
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
        const btn = e.target.closest("button[data-stitle]");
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
        const btn = e.target.closest("button[data-themeid]");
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
        const btn = e.target.closest("button[data-surf]");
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
      closeModal();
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
/* tusach-tabs-v67 */
