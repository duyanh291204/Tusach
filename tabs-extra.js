/* tabs-extra.js — Dán từ AI Chat, Tab 3 (Săn kèo), Tab 4 (Chi tiêu) & Cài đặt / Sao lưu */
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

  // 3. Khớp gần đúng an toàn theo ranh giới từ & tỷ lệ độ dài (tránh gộp nhầm Shin↔Shingeki hay Dragonball↔Dragonball Super)
  const isSafeFuzzyTitle = (aNorm, bNorm) => {
    if (!aNorm || !bNorm) return false;
    const aComp = aNorm.replace(/\s+/g, "");
    const bComp = bNorm.replace(/\s+/g, "");
    if (aComp === bComp) return true;
    const minLen = Math.min(aComp.length, bComp.length);
    const maxLen = Math.max(aComp.length, bComp.length);
    if (minLen < 5) return false;
    if (aComp + "s" === bComp || bComp + "s" === aComp) return true;
    if (minLen / maxLen < 0.78) return false;
    const shorter = aNorm.length <= bNorm.length ? aNorm : bNorm;
    const longer = aNorm.length <= bNorm.length ? bNorm : aNorm;
    if (!(` ${longer} `).includes(` ${shorter} `)) return false;
    const extra = (` ${longer} `).replace(` ${shorter} `, " ").trim();
    if (/\b(super|novel|gaiden|part|phan|movie|movies|zero|next|shippuden|boruto|gt|z|re|ii|iii|iv|2|3|4|special|artbook|fanbook|databook|spin)\b/.test(extra)) {
      return false;
    }
    return true;
  };
  if (cleanCompact.length >= 5) {
    hit = state.series.find((s) => {
      const st = normVN(s.title);
      if (isSafeFuzzyTitle(st, clean)) return true;
      const aliases = (s.aliases || "").split(",").map((a) => normVN(a)).filter(Boolean);
      return aliases.some((a) => isSafeFuzzyTitle(a, clean));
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

function _buildLibraryBlockForAi(includeLibrary = true, includeSections = false) {
  if (!includeLibrary || !Array.isArray(state.series) || !state.series.length) return "";
  const lines = state.series.map((s) => {
    const al = (s.aliases || "").trim();
    const base = al ? `${s.title} (${al})` : s.title;
    if (!includeSections) return base;
    const secs = (s.sections || []).map((x) => x.name).filter(Boolean);
    return secs.length ? `${base} [Mục: ${secs.join(", ")}]` : base;
  });
  return `\nDANH SÁCH CÁC BỘ ĐANG CÓ SẴN TRONG TỦ CỦA TÔI (nếu khớp, BẮT BUỘC ghi ĐÚNG Y HỆT tên bộ vào trường "title"):\n- ${lines.join("\n- ")}\n`;
}

function _buildPubDistRulesText() {
  const pubs = [];
  const seenPubs = new Set();
  [...KNOWN_PUBLISHERS_LIST, ...getAllPublishers()].forEach((p) => {
    const cleanP = stripPublisherPrefix(p) || p;
    const k = normVN(cleanP);
    if (!k || k === normVN("Khác") || matchKnownDistributor(cleanP) || seenPubs.has(k)) return;
    seenPubs.add(k);
    pubs.push(cleanP);
  });
  const dists = [];
  const seenDists = new Set();
  [...KNOWN_DISTRIBUTORS_LIST, ...getAllDistributors()].forEach((d) => {
    const cleanD = String(d || "").trim();
    const k = normVN(cleanD);
    if (!k || seenDists.has(k)) return;
    seenDists.add(k);
    dists.push(cleanD);
  });
  return {
    pubs,
    dists,
    ruleBlock: `LUẬT CỨNG PHÂN BIỆT NXB vs. ĐƠN VỊ PHÁT HÀNH (TUYỆT ĐỐI KHÔNG NHẦM):
- "publisher" (NXB): CHỈ ĐƯỢC chứa tên Nhà xuất bản thực thụ, KHÔNG ghi chữ "NXB"/"Nhà xuất bản": ${pubs.join(" | ")} (logo KĐ = Kim Đồng, mặt trời = Trẻ).
- "distributor" (Đơn vị phát hành / Công ty sách / Imprint): BẮT BUỘC điền các tên công ty sách vào đây, TUYỆT ĐỐI KHÔNG cho vào "publisher": ${dists.join(" | ")}.
- Luật đặc biệt:
  * "Wings Books" → BẮT BUỘC ghi "publisher": "Kim Đồng", "distributor": "Wings Books".
  * "Kim Đồng" hoặc "Trẻ" tự phát hành → điền vào "publisher", để "distributor": "".
  * Nếu trên ảnh/đơn chỉ thấy tên công ty sách (Nhã Nam, IPM, Amak, Hikari, Tsuki, Skybooks, Thái Hà...) mà không thấy tên NXB liên kết → điền đúng vào "distributor", để "publisher": "" (cấm tự bịa hoặc đẩy tên NPH vào "publisher").`,
  };
}

function buildAiChatPrompt(includeLibrary = true) {
  const cats = getBookCategories();
  const { ruleBlock } = _buildPubDistRulesText();
  const libBlock = _buildLibraryBlockForAi(includeLibrary, false);

  return `Bạn là trợ lý nhập liệu cho ứng dụng quản lý Tủ Sách cá nhân tại Việt Nam.
Hãy đọc toàn bộ truyện tranh (manga/manhwa/manhua/comic), light novel và sách có trong ảnh tôi gửi (ảnh chụp kệ đứng, chồng sách, chữ lộn ngược 180°, bìa trước/sau hoặc danh sách văn bản) và trích xuất ĐẦY ĐỦ thông tin chuẩn xác nhất.

QUY TẮC ĐỌC & BỔ SUNG THÔNG TIN:
1. "title": Tên bộ truyện / tên sách chuẩn tiếng Việt (loại bỏ số tập, "Tập X", "Bản đặc biệt", "Tái bản"). Nếu trùng bộ đang có trong tủ bên dưới thì BẮT BUỘC giữ nguyên tên trong tủ.
2. "author": Tên tác giả (tự bổ sung chuẩn xác nếu biết chắc).
3. ${ruleBlock}
4. "category": BẮT BUỘC chọn CHÍNH XÁC 1 ngăn kệ: ${cats.join(" | ")}.
5. "status": "Đang theo" | "Đã full" | "Tạm ngưng" (sách lẻ 1 tập hoặc trọn bộ để "Đã full").
6. "totalVolumes": Tổng số tập trọn bộ nếu biết (sách lẻ để 1; chưa rõ để 0).
7. "section": Phiên bản / Mục: "Bản thường" | "Limited" | "Boxset" | "Light Novel" | "Artbook" | "Bìa cứng" | "Tái bản".
8. "volumes": Gom các cuốn cùng 1 bộ + cùng phiên bản thành 1 phần tử. Ghi dạng gọn: "1", "1-12", hoặc "1-5, 7, 9-11". Nếu từng tập có giá/ghi chú riêng, có thể dùng mảng object: [{"number":1,"title":"","coverPrice":45000,"paidPrice":38000,"note":""}].
9. "coverPrice": Giá bìa / 1 tập (VNĐ, số nguyên VD 45000; không rõ để 0).
10. "paidPrice": Thực chi / 1 tập (VNĐ, số nguyên) nếu có; không có để 0.
11. "date": Ngày mua dạng "YYYY-MM-DD" nếu có; không có để "".
12. "note": Ghi chú ngắn (obi, bọc sách, tình trạng...); không có để "".
13. "gifts": Mảng tên quà kèm nếu thấy (VD: ["Standee acrylic", "Bookmark PVC"]); không có để [].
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

function buildAiOrderPrompt(includeLibrary = true) {
  const cats = getBookCategories();
  const { ruleBlock } = _buildPubDistRulesText();
  const libBlock = _buildLibraryBlockForAi(includeLibrary, true);

  return `Bạn là trợ lý bóc tách HÓA ĐƠN GIẤY & ẢNH CHỤP ĐƠN SÀN TMĐT (Shopee / Tiki / Fahasa / TikTok Shop / nhà sách) cho ứng dụng quản lý Tủ Sách tại Việt Nam.
Tôi có thể gửi 1 hoặc nhiều ảnh nối tiếp của cùng 1 đơn hàng (danh sách sản phẩm + phần tổng thanh toán cuối đơn). Hãy đọc toàn bộ sách/truyện và thông tin thanh toán, KHÔNG tự chia voucher phức tạp (app sẽ tự chia ngược giá thực trả chuẩn từng nghìn đồng bằng công thức).

QUY TẮC BÓC TÁCH ĐƠN HÀNG:
1. "orderMeta":
   - "platform": Tên sàn / nhà sách (VD: "Shopee", "Fahasa", "Tiki", "TikTok Shop", "Nhà sách").
   - "orderDate": Ngày đặt / ngày in hóa đơn dạng "YYYY-MM-DD" (nếu không thấy để "").
   - "subtotalBeforeVoucher": Tổng tiền hàng trước khi trừ mã giảm giá sàn/xu (số nguyên VNĐ, 0 nếu không rõ).
   - "shippingFee": Phí vận chuyển thực phải trả sau khi trừ freeship (số nguyên VNĐ, 0 nếu freeship).
   - "voucherDiscount": Tổng tiền giảm từ voucher sàn / voucher shop / xu (số nguyên VNĐ, 0 nếu không rõ).
   - "finalPaid": TỔNG THANH TOÁN cuối cùng người mua thực trả cho cả đơn (số nguyên VNĐ — trường quan trọng nhất!).
2. "items": Mảng từng dòng sách trong đơn (bỏ qua phụ kiện bọc sách, phí đóng gói, túi nilon không phải sách):
   - "title": Tên bộ chuẩn tiếng Việt (bỏ số tập, "Combo", "[Tặng kèm...]", "Bản đặc biệt"). Nếu khớp bộ đang có trong tủ bên dưới thì BẮT BUỘC ghi đúng tên trong tủ.
   - "author": Tác giả (nếu biết).
   - ${ruleBlock}
   - "category": BẮT BUỘC chọn 1 ngăn kệ: ${cats.join(" | ")}.
   - "section": Chọn đúng mục hiện có nếu khớp, hoặc "Bản thường" | "Limited" | "Boxset" | "Light Novel" | "Artbook" | "Bìa cứng" | "Tái bản".
   - "volumes": Số tập chuẩn. Nếu dòng là combo "Tập 1-5" hay "Vol 1, 2, 3" ghi "1-5" hoặc "1, 2, 3" (app tự tách thành 5 tập); sách lẻ không có tập ghi "1".
   - "coverPrice": Giá bìa / giá niêm yết gạch ngang của 1 CUỐN (số nguyên VNĐ; nếu combo ghi tổng giá bìa thì chia cho số cuốn trong combo; không thấy để 0).
   - "listedPrice": Giá hiển thị trên dòng đơn hàng cho 1 CUỐN trước khi trừ voucher toàn sàn (số nguyên VNĐ; nếu combo 5 tập giá 150000 thì ghi 30000; nếu là hóa đơn giấy đã giảm theo từng dòng thì ghi đúng giá dòng đó).
   - "paidPrice": Chỉ điền nếu đơn ghi sẵn giá thực trả cuối của riêng cuốn đó, còn nếu có voucher chung cả đơn thì để 0 để app tự chia ngược chuẩn theo "finalPaid".
   - "gifts": Mảng quà tặng kèm nếu tên sản phẩm có ghi (VD: ["Bookmark PVC", "Postcard"]); không có để [].
   - "note": Ghi chú ngắn (VD: "Đơn Shopee", "Kèm bọc sách").
${libBlock}
CHỈ TRẢ VỀ ĐÚNG 1 KHỐI MÃ JSON DUY NHẤT (nằm trong \`\`\`json ... \`\`\`), KHÔNG giải thích dài dòng:
\`\`\`json
{
  "orderMeta": {
    "platform": "Shopee",
    "orderDate": "${todayISO()}",
    "subtotalBeforeVoucher": 240000,
    "shippingFee": 0,
    "voucherDiscount": 45000,
    "finalPaid": 195000
  },
  "items": [
    {
      "title": "Tên bộ sách",
      "author": "",
      "publisher": "Kim Đồng",
      "distributor": "",
      "category": "${cats[0]}",
      "section": "Bản thường",
      "volumes": "1-3",
      "coverPrice": 45000,
      "listedPrice": 40000,
      "paidPrice": 0,
      "gifts": [],
      "note": ""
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

  const rawMeta = data && typeof data === "object" && !Array.isArray(data)
    ? (data.orderMeta || data.order_meta || data.order || null)
    : null;
  let orderMeta = null;
  if (rawMeta && typeof rawMeta === "object") {
    const finalPaid = parseMoneyVal(rawMeta.finalPaid ?? rawMeta.final_paid ?? rawMeta.totalPaid ?? rawMeta.total_paid ?? 0);
    const shippingFee = parseMoneyVal(rawMeta.shippingFee ?? rawMeta.shipping_fee ?? rawMeta.ship ?? 0);
    const voucherDiscount = parseMoneyVal(rawMeta.voucherDiscount ?? rawMeta.voucher_discount ?? rawMeta.voucher ?? 0);
    const subtotalBeforeVoucher = parseMoneyVal(rawMeta.subtotalBeforeVoucher ?? rawMeta.subtotal_before_voucher ?? rawMeta.subtotal ?? 0);
    const rawOrdDate = String(rawMeta.orderDate ?? rawMeta.order_date ?? rawMeta.date ?? "").trim();
    const orderDate = /^\d{4}-\d{2}-\d{2}$/.test(rawOrdDate) ? rawOrdDate : "";
    const platform = String(rawMeta.platform || rawMeta.store || "").trim();
    if (finalPaid > 0 || subtotalBeforeVoucher > 0 || voucherDiscount > 0 || platform || orderDate) {
      orderMeta = { platform, orderDate, subtotalBeforeVoucher, shippingFee, voucherDiscount, finalPaid };
    }
  }

  const parsed = [];
  for (const it of rawList) {
    if (!it || typeof it !== "object") continue;
    const rawTitle = String(it.title || it.seriesTitle || it.series_title || it.name || it.raw_name || "").trim();
    if (!rawTitle) continue;

    const matchedS =
      (it.matched_series_id && state.series.find((x) => x.id === it.matched_series_id)) ||
      findMatchingSeriesByTitle(rawTitle);
    const title = matchedS ? matchedS.title : rawTitle;
    const author = String(it.author || matchedS?.author || "").trim();
    const normPD = normalizePublisherDistributor(
      it.publisher || matchedS?.publisher || "",
      it.distributor || matchedS?.distributor || "",
      matchedS?.publisher || "Khác"
    );
    const publisher = normPD.publisher || "Khác";
    const distributor = normPD.distributor || "";
    const pubDistFixed = Boolean(normPD.fixed);
    const category = normalizeBookCategory(it.category, matchedS?.category || "Truyện");
    const section = String(it.section || it.section_suggestion || it.editionHint || it.edition || "Bản thường").trim() || "Bản thường";
    const coverPrice = parseMoneyVal(it.coverPrice ?? it.cover_price ?? it.price ?? 0);
    const listedPrice = parseMoneyVal(it.listedPrice ?? it.listed_price ?? 0);
    const paidPrice = parseMoneyVal(it.paidPrice ?? it.paid_price ?? 0);
    const totalVolumes = Math.max(0, Math.round(Number(it.totalVolumes ?? it.total_volumes) || 0));
    const rawDate = String(it.date || orderMeta?.orderDate || "").trim();
    const dateStr = /^\d{4}-\d{2}-\d{2}$/.test(rawDate) ? rawDate : "";
    const note = String(it.note || (orderMeta?.platform ? `Đơn ${orderMeta.platform}` : "")).trim();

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
    } else if (Array.isArray(it.volume_numbers) && it.volume_numbers.length) {
      volNums = parseVolumesSpec(it.volume_numbers.join(","));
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
      listedPrice,
      paidPrice,
      pubDistFixed,
      date: dateStr,
      note,
      gifts,
      matchedSeriesId: matchedS ? matchedS.id : "",
    });
  }

  if (!parsed.length) {
    throw new Error("Không tìm thấy đầu sách/truyện hợp lệ nào trong JSON.");
  }
  if (orderMeta) parsed.orderMeta = orderMeta;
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

function openAiPasteModal(initialText = "", initialMode = "shelf") {
  const libCount = (state.series || []).length;
  let aiMode = initialMode === "order" ? "order" : "shelf";

  const html = `
    <div class="form-grid">
      <div class="seg" id="aiModeSeg" style="width:100%;">
        <button type="button" data-aimode="shelf" class="${aiMode === "shelf" ? "active" : ""}" style="flex:1;">Quét kệ / Bìa sách</button>
        <button type="button" data-aimode="order" class="${aiMode === "order" ? "active" : ""}" style="flex:1;">Quét hóa đơn / Đơn sàn</button>
      </div>

      <div class="quick-box">
        <div class="quick-box-head">
          <span class="quick-box-title">Bước 1 · Copy Prompt gửi cho AI Chat</span>
        </div>
        <div class="small-muted" id="aiModeDesc" style="margin-bottom:8px;"></div>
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

  openModal(aiMode === "order" ? "Quét hóa đơn / Đơn sàn TMĐT" : "Dán từ AI Chat", html, (body) => {
    const modeSeg = body.querySelector("#aiModeSeg");
    const modeDesc = body.querySelector("#aiModeDesc");
    const incLibChk = body.querySelector("#aiPromptIncLibChk");
    const promptPre = body.querySelector("#aiPromptPreview");
    const copyBtn = body.querySelector("#aiCopyPromptBtn");
    const jsonIn = body.querySelector("#aiJsonInput");
    const statusBox = body.querySelector("#aiPasteStatusBox");
    const nextBtn = body.querySelector("#aiParseNextBtn");

    let latestParsed = null;

    const getCurPrompt = () => {
      const incLib = Boolean(!incLibChk || incLibChk.checked);
      return aiMode === "order" ? buildAiOrderPrompt(incLib) : buildAiChatPrompt(incLib);
    };
    const syncPromptPreview = () => {
      if (modeDesc) {
        modeDesc.innerHTML = aiMode === "order"
          ? 'Gửi Prompt này kèm <strong>ảnh chụp đơn Shopee / Tiki / Fahasa / hóa đơn giấy</strong> (gửi nhiều ảnh nối tiếp cũng được) cho <strong>Gemini / ChatGPT</strong> → app tự tách combo, khóa cứng NXB vs NPH và <strong>chia ngược giá thực trả từng cuốn</strong> khớp tổng thanh toán.'
          : 'Gửi Prompt này kèm ảnh kệ, ảnh bìa hoặc danh sách cho <strong>Gemini / ChatGPT</strong> → AI đọc đầy đủ tên bộ, tác giả, NXB, nhà phát hành (tự tách chuẩn không nhầm), ngăn kệ, số tập, giá bìa & quà kèm.';
      }
      if (copyBtn) {
        copyBtn.textContent = aiMode === "order" ? "Copy Prompt Quét Hóa Đơn / Đơn Sàn" : "Copy Prompt chuẩn cho AI";
      }
      if (promptPre) promptPre.textContent = getCurPrompt();
    };
    syncPromptPreview();
    if (incLibChk) incLibChk.addEventListener("change", syncPromptPreview);
    if (modeSeg) {
      modeSeg.addEventListener("click", (e) => {
        const btn = e.target.closest("button[data-aimode]");
        if (!btn) return;
        aiMode = btn.dataset.aimode === "order" ? "order" : "shelf";
        modeSeg.querySelectorAll("button[data-aimode]").forEach((b) => b.classList.toggle("active", b === btn));
        const mTitle = document.getElementById("modalTitle");
        if (mTitle) mTitle.textContent = aiMode === "order" ? "Quét hóa đơn / Đơn sàn TMĐT" : "Dán từ AI Chat";
        SFX.filter();
        syncPromptPreview();
      });
    }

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
        const om = items.orderMeta;
        const omBadge = om && om.finalPaid > 0
          ? ` · Tổng đơn <strong>${fmtMoney(om.finalPaid)}</strong>${om.shippingFee ? ` (ship ${fmtMoney(om.shippingFee)})` : ""}`
          : "";
        statusBox.className = "qc-status-box ok";
        statusBox.innerHTML = `Nhận diện chuẩn <strong>${items.length} bộ</strong> (${totalVols} tập)${
          matched ? ` · Khớp sẵn <strong>${matched}</strong> bộ` : ""
        }${omBadge}. Bấm <strong>Xem trước & Nhập</strong> để kiểm tra!`;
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
      openAiPasteConfirmModal(latestParsed, jsonIn.value, latestParsed.orderMeta || null, aiMode);
    });
  });
}

// Alias giữ tương thích nếu có chỗ nào gọi tên cũ
function openQuickCoverModal() {
  openAiPasteModal();
}

function openAiPasteConfirmModal(items, rawSourceText = "", orderMeta = null, sourceMode = "shelf") {
  const last = { ...DEFAULT_STATE.lastEntry, ...(state.lastEntry || {}) };
  const om = orderMeta || items?.orderMeta || null;
  const hasOrderPanel = Boolean((om && (om.finalPaid > 0 || om.subtotalBeforeVoucher > 0)) || sourceMode === "order");
  const validPubs = getAllPublishers();
  const validDists = getAllDistributors();
  const validCats = getBookCategories();

  // Kiểm tra trùng tập sẵn có cho từng dòng
  const rowDupInfo = items.map((it) => {
    const s = it.matchedSeriesId ? state.series.find((x) => x.id === it.matchedSeriesId) : null;
    if (!s) return { dupNums: [], allDup: false };
    const sec = (s.sections || []).find((x) => normVN(x.name) === normVN(it.section || "Bản thường"));
    if (!sec) return { dupNums: [], allDup: false };
    const ex = new Set((sec.volumes || []).map((v) => Number(v.number)));
    const dupNums = (it.volNums || []).filter((n) => ex.has(n));
    return { dupNums, allDup: dupNums.length > 0 && dupNums.length === (it.volNums || []).length };
  });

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

      <div class="quick-box order-alloc-box" id="orderAllocBox" style="${hasOrderPanel ? "" : "display:none;"}">
        <div class="quick-box-head" style="margin-bottom:6px;">
          <span class="quick-box-title">Chia ngược giá thực trả theo tổng đơn${om?.platform ? ` (${esc(om.platform)})` : ""}</span>
          <button type="button" class="btn btn-sm" id="orderReallocBtn" style="height:24px; font-size:11px; padding:0 8px;">Chia lại giá</button>
        </div>
        <div class="order-alloc-stats mono" id="orderAllocSummary"></div>
        <div class="form-row-2" style="margin-top:6px;">
          <div class="field" style="gap:3px;">
            <label style="font-size:11px;">Tổng thanh toán đơn (VNĐ)</label>
            <input type="number" min="0" id="orderFinalPaidIn" class="mono" value="${om?.finalPaid || ""}" placeholder="VD: 195000" />
          </div>
          <div class="field" style="gap:3px;">
            <label style="font-size:11px;">Phí ship trong tổng trên (VNĐ)</label>
            <input type="number" min="0" id="orderShipFeeIn" class="mono" value="${om?.shippingFee || 0}" placeholder="0" />
          </div>
        </div>
        <label class="check-inline" style="margin-top:6px; font-size:12px;">
          <input type="checkbox" id="orderIncludeShipChk" />
          <span>Tính gộp phí ship vào giá sách (mặc định tách phí ship ra)</span>
        </label>
      </div>
      ${
        hasOrderPanel
          ? ""
          : `<div style="display:flex; justify-content:flex-end;">
               <button type="button" class="btn btn-sm" id="showOrderAllocBtn" style="height:26px; font-size:11.5px;">÷ Chia ngược từ tổng hóa đơn</button>
             </div>`
      }

      <div class="qc-batch-list">
        ${items
          .map((it, i) => {
            const dup = rowDupInfo[i] || { dupNums: [], allDup: false };
            const badge = dup.allDup
              ? `<span class="tag tag-amber">Đã có trong tủ</span>`
              : it.matchedSeriesId
              ? `<span class="tag tag-forest">Khớp tủ</span>`
              : `<span class="tag tag-amber">Bộ mới</span>`;
            const defPrice = it.coverPrice > 0 ? it.coverPrice : "";
            const defPaid = it.paidPrice > 0 ? it.paidPrice : "";
            return `
              <div class="qc-batch-row ${dup.allDup ? "is-dup-warn" : ""}" data-airow-idx="${i}">
                <input type="checkbox" name="pick_${i}" id="aipick_${i}" ${dup.allDup ? "" : "checked"} style="margin-top:4px;" />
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
                  ${
                    dup.dupNums.length
                      ? `<div class="small-muted" style="font-size:11px; color:var(--amber, #c97a16);">⚠ Tập đã có sẵn trong mục này: ${esc(formatVolumesSpec(dup.dupNums))}</div>`
                      : ""
                  }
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
          <input name="date" id="aiDateIn" type="date" value="${esc(om?.orderDate || todayISO())}" />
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
        if (pSel && sObj.publisher) {
          const pVal = findCanonicalPublisher(sObj.publisher);
          if (![...pSel.options].some((o) => o.value === pVal)) pSel.add(new Option(pVal, pVal));
          pSel.value = pVal;
        }
        if (dSel && sObj.distributor) {
          const dVal = findCanonicalDistributor(sObj.distributor);
          if (dVal && ![...dSel.options].some((o) => o.value === dVal)) dSel.add(new Option(`NPH: ${dVal}`, dVal));
          dSel.value = dVal;
        }
        if (cSel && sObj.category) {
          const cVal = normalizeBookCategory(sObj.category, "Truyện");
          if (![...cSel.options].some((o) => o.value === cVal)) cSel.add(new Option(cVal, cVal));
          cSel.value = cVal;
        }
      });
    });

    if (typeof setModalDirtyGuard === "function") {
      setModalDirtyGuard(() => "Đóng bảng sẽ bỏ danh sách vừa dán. Tiếp tục?");
    }

    body.querySelector("#aiBackPasteBtn").addEventListener("click", () => {
      openAiPasteModal(rawSourceText, sourceMode);
    });

    const globalDiscEl = body.querySelector("#aiGlobalDiscIn");
    const getGlobalDisc = () => Math.min(100, Math.max(0, Number(globalDiscEl?.value) || 0));
    const allocatedLastVolDelta = new Map();
    let _refreshOrderSummary = () => {};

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
          allocatedLastVolDelta.delete(i);
          ckEl.value = String(pct);
          ppEl.value = String(Math.round(cp * (1 - pct / 100)));
          SFX.filter();
          syncItemCkUI(i);
          _refreshOrderSummary();
        });
      });

      ckEl.addEventListener("input", () => {
        allocatedLastVolDelta.delete(i);
        const raw = String(ckEl.value || "").trim();
        if (raw === "") {
          ppEl.value = "";
        } else {
          const pct = Math.min(100, Math.max(0, Number(raw) || 0));
          const cp = String(cpEl.value || "").trim() !== "" ? Math.max(0, Math.round(Number(cpEl.value) || 0)) : (last.coverPrice || 35000);
          ppEl.value = String(Math.round(cp * (1 - pct / 100)));
        }
        syncItemCkUI(i);
        _refreshOrderSummary();
      });

      cpEl.addEventListener("input", () => {
        allocatedLastVolDelta.delete(i);
        const rawCk = String(ckEl.value || "").trim();
        if (rawCk !== "") {
          const pct = Math.min(100, Math.max(0, Number(rawCk) || 0));
          const cp = String(cpEl.value || "").trim() !== "" ? Math.max(0, Math.round(Number(cpEl.value) || 0)) : (last.coverPrice || 35000);
          ppEl.value = String(Math.round(cp * (1 - pct / 100)));
        }
        syncItemCkUI(i);
        _refreshOrderSummary();
      });

      ppEl.addEventListener("input", () => {
        allocatedLastVolDelta.delete(i);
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
        _refreshOrderSummary();
      });

      syncItemCkUI(i);
    }

    if (globalDiscEl) {
      globalDiscEl.addEventListener("input", () => {
        for (let i = 0; i < items.length; i++) syncItemCkUI(i);
        _refreshOrderSummary();
      });
    }

    // Engine chia ngược giá thực trả chuẩn từng cuốn (làm tròn bậc 500đ, bù sai số cuốn cuối để khớp tuyệt đối)
    const orderBoxEl = body.querySelector("#orderAllocBox");
    const orderSummaryEl = body.querySelector("#orderAllocSummary");
    const orderFinalPaidEl = body.querySelector("#orderFinalPaidIn");
    const orderShipFeeEl = body.querySelector("#orderShipFeeIn");
    const orderIncShipEl = body.querySelector("#orderIncludeShipChk");
    const orderReallocBtn = body.querySelector("#orderReallocBtn");
    const showOrderAllocBtn = body.querySelector("#showOrderAllocBtn");

    const updateOrderSummaryOnly = () => {
      if (!orderSummaryEl) return;
      let sumCover = 0;
      let sumPaid = 0;
      let sumVols = 0;
      for (let i = 0; i < items.length; i++) {
        const pickEl = body.querySelector(`#aipick_${i}`);
        if (pickEl && !pickEl.checked) continue;
        const volsRaw = body.querySelector(`[name="vols_${i}"]`)?.value || items[i].volSpec || "1";
        const vCount = Math.max(1, parseVolumesSpec(volsRaw).length);
        const rawCpStr = String(body.querySelector(`#aicp_${i}`)?.value || "").trim();
        const cp = rawCpStr !== "" ? Math.max(0, Math.round(Number(rawCpStr) || 0)) : (last.coverPrice || 35000);
        const ppRaw = String(body.querySelector(`#aipp_${i}`)?.value || "").trim();
        const pp = ppRaw !== "" ? Math.max(0, Math.round(Number(ppRaw) || 0)) : Math.round(cp * (1 - getGlobalDisc() / 100));
        sumCover += cp * vCount;
        sumPaid += pp * vCount + (allocatedLastVolDelta.get(i) || 0);
        sumVols += vCount;
      }
      const saved = Math.max(0, sumCover - sumPaid);
      const savedPct = sumCover > 0 ? Math.round((saved / sumCover) * 1000) / 10 : 0;
      orderSummaryEl.innerHTML =
        `<span>${sumVols} cuốn</span> · Bìa <strong>${fmtMoney(sumCover)}</strong> · Thực trả <strong>${fmtMoney(sumPaid)}</strong>` +
        (sumCover > 0 ? ` · Tiết kiệm <strong style="color:var(--forest, #2e7d32);">${fmtMoney(saved)} (${savedPct}%)</strong>` : "");
    };
    _refreshOrderSummary = updateOrderSummaryOnly;

    const reallocateOrderPrices = () => {
      allocatedLastVolDelta.clear();
      const finalPaid = Math.max(0, Math.round(Number(orderFinalPaidEl?.value) || 0));
      const shipFee = Math.max(0, Math.round(Number(orderShipFeeEl?.value) || 0));
      const incShip = Boolean(orderIncShipEl?.checked);
      const targetTotal = Math.max(0, incShip ? finalPaid : finalPaid - shipFee);
      if (targetTotal <= 0) {
        updateOrderSummaryOnly();
        return;
      }
      const rows = [];
      let sumWeight = 0;
      for (let i = 0; i < items.length; i++) {
        const pickEl = body.querySelector(`#aipick_${i}`);
        if (pickEl && !pickEl.checked) continue;
        const volsRaw = body.querySelector(`[name="vols_${i}"]`)?.value || items[i].volSpec || "1";
        const vCount = Math.max(1, parseVolumesSpec(volsRaw).length);
        const cp = Math.max(0, Math.round(Number(body.querySelector(`#aicp_${i}`)?.value) || 0));
        const unitW = items[i].listedPrice > 0 ? items[i].listedPrice : cp > 0 ? cp : 0;
        const rowW = unitW * vCount;
        rows.push({ idx: i, vCount, unitW, rowW });
        sumWeight += rowW;
      }
      if (!rows.length) {
        updateOrderSummaryOnly();
        return;
      }
      const totalBooks = rows.reduce((a, r) => a + r.vCount, 0);
      let runningSum = 0;
      rows.forEach((r) => {
        const sharePerBook = sumWeight > 0
          ? (targetTotal * (r.unitW / sumWeight))
          : (targetTotal / totalBooks);
        const roundedUnit = Math.max(0, Math.round(sharePerBook / 500) * 500);
        r.allocUnit = roundedUnit;
        runningSum += roundedUnit * r.vCount;
      });
      const diff = targetTotal - runningSum;
      const lastRow = rows[rows.length - 1];
      if (lastRow && diff !== 0) {
        if (lastRow.vCount === 1) {
          lastRow.allocUnit = Math.max(0, lastRow.allocUnit + diff);
        } else {
          allocatedLastVolDelta.set(lastRow.idx, diff);
        }
      }
      rows.forEach((r) => {
        const ppEl = body.querySelector(`#aipp_${r.idx}`);
        const ckEl = body.querySelector(`#aick_${r.idx}`);
        const cpEl = body.querySelector(`#aicp_${r.idx}`);
        if (ppEl) ppEl.value = String(r.allocUnit);
        const cp = Math.max(0, Math.round(Number(cpEl?.value) || 0));
        if (ckEl) {
          if (cp > 0 && r.allocUnit <= cp) {
            ckEl.value = String(Math.round(((cp - r.allocUnit) / cp) * 1000) / 10);
          } else {
            ckEl.value = "";
          }
        }
        syncItemCkUI(r.idx);
      });
      updateOrderSummaryOnly();
    };

    if (showOrderAllocBtn && orderBoxEl) {
      showOrderAllocBtn.addEventListener("click", () => {
        SFX.open();
        orderBoxEl.style.display = "";
        showOrderAllocBtn.style.display = "none";
        updateOrderSummaryOnly();
        orderFinalPaidEl?.focus();
      });
    }
    if (orderFinalPaidEl) orderFinalPaidEl.addEventListener("input", reallocateOrderPrices);
    if (orderShipFeeEl) orderShipFeeEl.addEventListener("input", reallocateOrderPrices);
    if (orderIncShipEl) orderIncShipEl.addEventListener("change", reallocateOrderPrices);
    if (orderReallocBtn) {
      orderReallocBtn.addEventListener("click", () => {
        SFX.filter();
        reallocateOrderPrices();
        showToast("Đã chia ngược giá thực trả khớp tổng đơn!");
      });
    }
    for (let i = 0; i < items.length; i++) {
      body.querySelector(`#aipick_${i}`)?.addEventListener("change", () => {
        if (Number(orderFinalPaidEl?.value) > 0) reallocateOrderPrices();
        else updateOrderSummaryOnly();
      });
      body.querySelector(`[name="vols_${i}"]`)?.addEventListener("input", () => {
        if (Number(orderFinalPaidEl?.value) > 0) reallocateOrderPrices();
        else updateOrderSummaryOnly();
      });
    }
    if (hasOrderPanel) {
      if (om?.finalPaid > 0) reallocateOrderPrices();
      else updateOrderSummaryOnly();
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
        const normSubmitPD = normalizePublisherDistributor(
          String(fd.get(`pub_${i}`) || "Khác"),
          String(fd.get(`dist_${i}`) || "").trim(),
          "Khác"
        );
        const publisher = registerCustomPublisher(normSubmitPD.publisher || "Khác");
        const distributor = normSubmitPD.distributor ? registerCustomDistributor(normSubmitPD.distributor) : "";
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
          lastVolDelta: allocatedLastVolDelta.get(i) || 0,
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

        it.volNums.forEach((num, vIdx) => {
          if (skipDup && existingSet.has(num)) {
            skippedVols++;
            return;
          }
          const det = it.orig.volDetails?.get(num);
          const vCp = det && det.coverPrice > 0 ? det.coverPrice : it.coverPrice;
          let vPp =
            det && det.paidPrice > 0
              ? det.paidPrice
              : det && det.coverPrice > 0
              ? Math.round(det.coverPrice * (1 - (it.itemDisc ?? disc) / 100))
              : it.paidPrice;
          if (vIdx === it.volNums.length - 1 && it.lastVolDelta) {
            vPp = Math.max(0, vPp + it.lastVolDelta);
          }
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
      closeModal({ silent: true });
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
                        sanitizeHttpUrl(it.url)
                          ? `<a class="btn btn-sm" href="${esc(sanitizeHttpUrl(it.url))}" target="_blank" rel="noopener noreferrer" style="margin-left:auto;">Link</a>`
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
    const pinSearchIn = body.querySelector("#pinSeriesSearchIn");
    if (typeof wireCoverStripSearch === "function") {
      wireCoverStripSearch(pinSearchIn, covStrip);
    }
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
      SFX.del();
      if (undoPinImgBtn && clearedPinImgBackup) undoPinImgBtn.style.display = "";
      showToast("Đã xoá ảnh kèo săn — bấm 'Hoàn tác ảnh' nếu lỡ tay.");
    });

    undoPinImgBtn.addEventListener("click", () => {
      if (!clearedPinImgBackup) return;
      setPinPreview(clearedPinImgBackup);
      clearedPinImgBackup = "";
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
        url: sanitizeHttpUrl(fd.get("url")),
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
      closeModal({ silent: true });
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
    const qiSearchIn = body.querySelector("#qiSeriesSearchIn");
    if (typeof wireCoverStripSearch === "function") {
      wireCoverStripSearch(qiSearchIn, qiStrip);
    }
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
      closeModal({ silent: true });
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
                saleCover: 0,
                salePaid: 0,
                lastDate: "",
                fallbackImg: "",
              };
              seriesMap.set(s.id, rec);
            }
            rec.vols.push(v);
            if (sec.name) rec.secNames.add(sec.name);
            const vp = Number(v.paidPrice) || 0;
            const vc = Number(v.coverPrice) || 0;
            rec.paid += vp;
            rec.cover += vc;
            if (vc > 0 && vp > 0) {
              rec.saleCover += vc;
              rec.salePaid += vp;
            }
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
        saleCover: rec.saleCover,
        salePaid: rec.salePaid,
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
      let spent = 0, cover = 0, saleCover = 0, salePaid = 0;
      vols.forEach((v) => {
        const vp = Number(v.paidPrice) || 0;
        const vc = Number(v.coverPrice) || 0;
        spent += vp;
        cover += vc;
        if (vc > 0 && vp > 0) { saleCover += vc; salePaid += vp; }
      });
      totalUnitCount += vols.length;
      rows.push({
        kind: "series",
        seriesId: s.id,
        title: s.title,
        sub: `${s.category} · ${(s.sections || []).length} mục`,
        rightSub: `${vols.length} tập`,
        paid: spent,
        cover,
        saleCover,
        salePaid,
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
        let spent = 0, cover = 0, saleCover = 0, salePaid = 0;
        vols.forEach((v) => {
          const vp = Number(v.paidPrice) || 0;
          const vc = Number(v.coverPrice) || 0;
          spent += vp;
          cover += vc;
          if (vc > 0 && vp > 0) { saleCover += vc; salePaid += vp; }
        });
        totalUnitCount += vols.length;
        rows.push({
          kind: "series",
          seriesId: s.id,
          title: s.title,
          sub: `${s.publisher} · ${(s.sections || []).length} mục`,
          rightSub: `${vols.length} tập`,
          paid: spent,
          cover,
          saleCover,
          salePaid,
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
  const totalSaleCover = rows.reduce((a, r) => a + (r.saleCover || 0), 0);
  const totalSalePaid = rows.reduce((a, r) => a + (r.salePaid || 0), 0);
  const saved = totalSaleCover - totalSalePaid;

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
  const baseBudgetTxt =
    thisMonthSpent > limit
      ? `Đã vượt hạn mức tháng ${fmtMoney(thisMonthSpent - limit)}`
      : `Còn dư ${fmtMoney(limit - thisMonthSpent)} trong tháng này (${pct}%)`;
  document.getElementById("budgetNote").textContent = legacySummary
    ? `${baseBudgetTxt}${legacySummary}`
    : `${baseBudgetTxt}.`;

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
        <div class="qc-status-box err" id="iosItpWarnBox" style="display:none; font-size:12px;">
          ⚠ Đang mở trên tab Safari thường — iOS ITP có thể tự dọn IndexedDB nếu 7 ngày không mở. Hãy dùng nút <strong>Chia sẻ → Thêm vào MH chính</strong> và mở từ icon app!
        </div>
        <div class="small-muted">Dữ liệu lưu trên <strong>IndexedDB</strong> (có Persistent Storage & Thumbnail WebP 2 độ phân giải). Nên sao lưu định kỳ mỗi 14 ngày.</div>
        <div class="small-muted mono" id="lastBackupMeta"></div>
        <div style="display:flex; flex-wrap:wrap; gap:8px;">
          <button class="btn btn-sm btn-primary" id="exportJsonBtn">Lưu đầy đủ (kèm ảnh)</button>
          <button class="btn btn-sm" id="exportLightJsonBtn" title="File siêu nhẹ chỉ vài trăm KB, lưu iCloud trong 1 giây">Backup nhanh (chỉ chữ)</button>
          <button class="btn btn-sm" id="optimizeImgsBtn" title="Nén ảnh nặng + tạo Thumbnail WebP 260px cho kệ mượt">Tối ưu ảnh & Thumb</button>
          <button class="btn btn-sm btn-danger" id="cancelOptimizeBtn" style="display:none;">Hủy nén</button>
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
        SFX.filter();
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
    if (orig) imgByteSizeMap.set(k, orig.length);
    if (orig && orig.length >= 180000) {
      const nextUrl = await recompressDataUrl(orig, 960, 1440, 0.85);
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
        activeKey = newKey;
        activeData = nextUrl;
        optimizedCount++;
        savedIdbImgKeys.delete(k);
        invalidateImgBlobCache(k);
        if (isLiveState && topKeys.has(k)) {
          cacheBlobUrlForKey(newKey, nextUrl);
        }
      }
    }
    if (isLiveState && activeData && topKeys.has(k) && typeof generateThumbDataUrl === "function") {
      try {
        const hasTh = await idbGet("th:" + activeKey);
        if (!hasTh) {
          const thData = await generateThumbDataUrl(activeData, 260, 0.78);
          if (thData) {
            await idbSet("th:" + activeKey, thData);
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
    (targetState.pinned || []).forEach((p) => { p.image = remapRef(p.image); });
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

document.getElementById("importFileInput").addEventListener("change", async (e) => {
  const file = e.target.files?.[0];
  e.target.value = "";
  if (!file) return;
  const sizeMB = file.size / (1024 * 1024);
  const curSeriesCnt = (state.series || []).length;
  const curGiftCnt = (state.giftGroups || []).length;
  if (curSeriesCnt > 0 || curGiftCnt > 0) {
    const okImp = await appConfirm(
      `Nhập file "${file.name}" (${sizeMB.toFixed(1)} MB) sẽ THAY THẾ toàn bộ dữ liệu hiện tại trên máy (${curSeriesCnt} bộ sách, ${curGiftCnt} bộ quà).\n\nBạn vẫn có thể bấm Hoàn tác nếu đổi ý. Tiếp tục?`,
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
      pushUndo("nhập file sao lưu");
      const migrated = keepLocalSecrets(migrateStateData(parsed));
      compactImagesInState(migrated);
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
    pushUndo("nhập file sao lưu");
    const isMetaOnlyBackup = Boolean(parsed.__tusach_meta_only);
    const migrated = keepLocalSecrets(migrateStateData(parsed));
    compactImagesInState(migrated);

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
      (migrated.pinned || []).forEach((p) => { p.image = cleanDeadRef(p.image); });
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
/* tusach-tabs-extra-v78 */
