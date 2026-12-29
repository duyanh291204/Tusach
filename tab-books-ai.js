/* =====================================================================
   FILE: tab-books-ai.js
   NỘI DUNG: Tab Tủ sách: dán từ AI Chat, quét đơn sàn & chia ngược giá
   ===================================================================== */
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
      const rawFrom = Number(it.fromVol);
      const f = Number.isFinite(rawFrom) ? Math.max(0, rawFrom) : 1;
      const rawTo = Number(it.toVol);
      const t = Number.isFinite(rawTo) ? Math.max(f, rawTo) : f;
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
        const btn = (e.target && e.target.closest ? e.target.closest("button[data-aimode]") : null);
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
      <div class="qc-status-box ok" id="aiPasteStatusBox">
        Sẵn sàng nhập <strong>${items.length} bộ</strong> (${totalVolsEst} tập) · Khớp tủ <strong>${matchedCount}</strong> · Bộ mới <strong>${newCount}</strong>${
          totalGiftsFound ? ` · Kèm <strong>${totalGiftsFound}</strong> quà` : ""
        }. Chỉnh nhanh thông tin bên dưới nếu cần:
      </div>
      <input type="file" id="aiRowCoverFileIn" accept="image/*" style="display:none;" />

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
            const matchedS = it.matchedSeriesId ? state.series.find((x) => x.id === it.matchedSeriesId) : null;
            const initCovSrc = matchedS?.cover ? resolveImg(matchedS.cover) : "";
            return `
              <div class="qc-batch-row ${dup.allDup ? "is-dup-warn" : ""}" data-airow-idx="${i}">
                <input type="checkbox" name="pick_${i}" id="aipick_${i}" ${dup.allDup ? "" : "checked"} style="margin-top:4px;" />
                <div style="min-width:0; display:flex; flex-direction:column; gap:5px;">
                  <div style="display:flex; gap:5px; align-items:center;">
                    <button type="button" class="ai-row-cover-slot" data-aicov-btn="${i}" title="Chạm để gắn ảnh bìa cho bộ này">
                      ${initCovSrc ? `<img src="${esc(initCovSrc)}" alt="" />` : `<span>+ Bìa</span>`}
                    </button>
                    <select name="ser_${i}" data-aiser-idx="${i}" class="qc-mini-in" style="flex:1;">
                      ${seriesOptsHtml(it.matchedSeriesId)}
                    </select>
                    ${badge}
                    <button type="button" class="ai-row-del-btn" data-aidel-row="${i}" title="Xoá dòng này khỏi danh sách" aria-label="Xoá dòng này">×</button>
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

      <div class="field">
        <label>Nhãn kỷ niệm đợt mua (tuỳ chọn)</label>
        <input type="text" name="memoryTag" id="aiMemoryTagIn" placeholder="VD: Hội sách Fahasa, Đơn Shopee 11.11..." />
      </div>

      <label class="check-inline">
        <input type="checkbox" id="aiMarkReadChk" />
        <span>Đánh dấu các tập vừa nhập là Đã đọc</span>
      </label>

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
    const deletedRows = new Set();
    const rowCovers = new Map();
    let pendingCoverRowIdx = -1;
    const rowCovFileIn = body.querySelector("#aiRowCoverFileIn");

    body.querySelectorAll("[data-aicov-btn]").forEach((btn) => {
      btn.addEventListener("click", () => {
        pendingCoverRowIdx = Number(btn.dataset.aicovBtn);
        rowCovFileIn?.click();
      });
    });
    if (rowCovFileIn) {
      rowCovFileIn.addEventListener("change", async (e) => {
        const file = e.target.files?.[0];
        e.target.value = "";
        const idx = pendingCoverRowIdx;
        pendingCoverRowIdx = -1;
        if (!file || idx < 0 || deletedRows.has(idx)) return;
        const cropped = await openImageCropper(file, {
          ratio: 2 / 3,
          maxW: 760,
          maxH: 1140,
          quality: 0.85,
          title: "Cắt ảnh bìa",
        });
        if (!cropped || !body.isConnected) return;
        rowCovers.set(idx, cropped);
        const slotBtn = body.querySelector(`[data-aicov-btn="${idx}"]`);
        if (slotBtn) {
          slotBtn.classList.add("has-img");
          slotBtn.innerHTML = `<img src="${esc(cropped)}" alt="" />`;
        }
        SFX.pop();
      });
    }

    body.querySelectorAll("[data-aiser-idx]").forEach((sel) => {
      sel.addEventListener("change", () => {
        const idx = sel.dataset.aiserIdx;
        const idxNum = Number(idx);
        const sObj = sel.value !== "__new__" ? state.series.find((x) => x.id === sel.value) : null;
        const slotBtn = body.querySelector(`[data-aicov-btn="${idx}"]`);
        if (slotBtn && !rowCovers.has(idxNum)) {
          const exCov = sObj?.cover ? resolveImg(sObj.cover) : "";
          slotBtn.innerHTML = exCov ? `<img src="${esc(exCov)}" alt="" />` : `<span>+ Bìa</span>`;
        }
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
    const allocatedVolDeltas = new Map();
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
          allocatedVolDeltas.delete(i);
          ckEl.value = String(pct);
          ppEl.value = String(Math.round(cp * (1 - pct / 100)));
          SFX.filter();
          syncItemCkUI(i);
          _refreshOrderSummary();
        });
      });

      ckEl.addEventListener("input", () => {
        allocatedVolDeltas.delete(i);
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
        allocatedVolDeltas.delete(i);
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
        allocatedVolDeltas.delete(i);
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
        if (deletedRows.has(i)) continue;
        const pickEl = body.querySelector(`#aipick_${i}`);
        if (pickEl && !pickEl.checked) continue;
        const volsRaw = body.querySelector(`[name="vols_${i}"]`)?.value || items[i].volSpec || "1";
        const vCount = Math.max(1, parseVolumesSpec(volsRaw).length);
        const rawCpStr = String(body.querySelector(`#aicp_${i}`)?.value || "").trim();
        const cp = rawCpStr !== "" ? Math.max(0, Math.round(Number(rawCpStr) || 0)) : (last.coverPrice || 35000);
        const ppRaw = String(body.querySelector(`#aipp_${i}`)?.value || "").trim();
        const pp = ppRaw !== "" ? Math.max(0, Math.round(Number(ppRaw) || 0)) : Math.round(cp * (1 - getGlobalDisc() / 100));
        const dArr = allocatedVolDeltas.get(i);
        const dSum = Array.isArray(dArr) ? dArr.reduce((a, b) => a + b, 0) : 0;
        sumCover += cp * vCount;
        sumPaid += pp * vCount + dSum;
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
      allocatedVolDeltas.clear();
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
        if (deletedRows.has(i)) continue;
        const pickEl = body.querySelector(`#aipick_${i}`);
        if (pickEl && !pickEl.checked) continue;
        const volsRaw = body.querySelector(`[name="vols_${i}"]`)?.value || items[i].volSpec || "1";
        const vCount = Math.max(1, parseVolumesSpec(volsRaw).length);
        const cp = Math.max(0, Math.round(Number(body.querySelector(`#aicp_${i}`)?.value) || 0));
        const unitW = items[i].listedPrice > 0 ? items[i].listedPrice : cp > 0 ? cp : 0;
        const rowW = unitW * vCount;
        rows.push({ idx: i, vCount, unitW, rowW, allocUnit: 0 });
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
      let diff = targetTotal - runningSum;
      if (diff !== 0) {
        if (rows.length === 1 && rows[0].vCount === 1) {
          rows[0].allocUnit = Math.max(0, rows[0].allocUnit + diff);
        } else {
          const uniform500 = Math.trunc(diff / totalBooks / 500) * 500;
          if (uniform500 !== 0) {
            rows.forEach((r) => {
              const shifted = Math.max(0, r.allocUnit + uniform500);
              const actualShift = shifted - r.allocUnit;
              r.allocUnit = shifted;
              diff -= actualShift * r.vCount;
            });
          }
          if (diff !== 0) {
            const slots = [];
            rows.forEach((r) => {
              const arr = new Array(r.vCount).fill(0);
              allocatedVolDeltas.set(r.idx, arr);
              for (let v = 0; v < r.vCount; v++) {
                slots.push({ row: r, arr, v });
              }
            });
            const stepSign = diff > 0 ? 1 : -1;
            let rem = diff;
            if (Math.abs(rem) >= 500 && slots.length > 0) {
              const step500Count = Math.trunc(Math.abs(rem) / 500);
              let sIdx = 0;
              let guard = 0;
              let placed = 0;
              while (placed < step500Count && guard < step500Count * slots.length + 10) {
                const sl = slots[sIdx % slots.length];
                if (sl.row.allocUnit + sl.arr[sl.v] + stepSign * 500 >= 0) {
                  sl.arr[sl.v] += stepSign * 500;
                  rem -= stepSign * 500;
                  placed++;
                }
                sIdx++;
                guard++;
              }
            }
            if (rem !== 0 && slots.length > 0) {
              const base = Math.trunc(rem / slots.length);
              let leftover = rem - base * slots.length;
              for (let k = 0; k < slots.length; k++) {
                const sl = slots[k];
                let add = base;
                if (leftover !== 0) {
                  add += stepSign;
                  leftover -= stepSign;
                }
                if (sl.row.allocUnit + sl.arr[sl.v] + add >= 0) {
                  sl.arr[sl.v] += add;
                } else {
                  const clipped = -sl.row.allocUnit - sl.arr[sl.v];
                  sl.arr[sl.v] += clipped;
                  leftover += add - clipped;
                }
              }
            }
          }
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
    body.querySelectorAll("[data-aidel-row]").forEach((delBtn) => {
      delBtn.addEventListener("click", () => {
        const idx = Number(delBtn.dataset.aidelRow);
        if (deletedRows.has(idx)) return;
        deletedRows.add(idx);
        const pickEl = body.querySelector(`#aipick_${idx}`);
        if (pickEl) pickEl.checked = false;
        allocatedVolDeltas.delete(idx);
        rowCovers.delete(idx);
        body.querySelector(`[data-airow-idx="${idx}"]`)?.remove();
        const remainRows = items.length - deletedRows.size;
        const statusBox = body.querySelector("#aiPasteStatusBox");
        if (statusBox) {
          statusBox.innerHTML = remainRows > 0
            ? `Còn <strong>${remainRows} bộ</strong> trong danh sách chờ nhập. Chỉnh nhanh thông tin bên dưới nếu cần:`
            : `Đã xoá hết các dòng trong danh sách. Bấm <strong>← Dán lại</strong> để dán danh sách mới.`;
        }
        SFX.del();
        if (Number(orderFinalPaidEl?.value) > 0) reallocateOrderPrices();
        else updateOrderSummaryOnly();
      });
    });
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
    const aiLegacyEl = body.querySelector("#aiLegacyChk");
    let aiDateTouched = false;
    if (aiDateEl) {
      aiDateEl.addEventListener("change", () => {
        aiDateTouched = true;
        if (aiLegacyEl && aiLegacyEl.checked) {
          aiLegacyEl.checked = false;
          showToast("Đã bỏ 'Mua từ trước' để đồng bộ ngày mới vào Kỷ niệm.");
        }
      });
    }

    body.querySelector("#aiPasteConfirmForm").addEventListener("submit", (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      const disc = Math.min(100, Math.max(0, Number(fd.get("discount")) || 0));
      const defDate = String(fd.get("date") || "").trim() || todayISO();
      const isLegacy = Boolean(body.querySelector("#aiLegacyChk")?.checked);
      const skipDup = Boolean(body.querySelector("#aiSkipDupChk")?.checked);
      const updateMeta = Boolean(body.querySelector("#aiUpdateMetaChk")?.checked);
      const importGifts = Boolean(body.querySelector("#aiImportGiftsChk")?.checked);
      const batchMemoryTag = String(body.querySelector("#aiMemoryTagIn")?.value || "").trim();
      const markReadOnImport = Boolean(body.querySelector("#aiMarkReadChk")?.checked);
      const defDateCustom = !isLegacy && Boolean(aiDateTouched || defDate !== todayISO());

      const picked = [];
      for (let i = 0; i < items.length; i++) {
        if (deletedRows.has(i)) continue;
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
          volDeltas: allocatedVolDeltas.get(i) || [],
          attachedCover: rowCovers.get(i) || "",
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
            cover: it.attachedCover || "",
            createdAt: itemDate,
            sections: [],
          };
          state.series.unshift(s);
          createdSeries++;
        } else {
          if (it.attachedCover) s.cover = it.attachedCover;
          if (updateMeta) {
            if (it.author && !s.author) s.author = it.author;
            if (it.distributor && !s.distributor) s.distributor = it.distributor;
            if (it.totalVolumes && !s.totalVolumes) s.totalVolumes = it.totalVolumes;
            if (it.status === "Đã full" && s.status !== "Đã full") s.status = "Đã full";
            if (it.note && !s.note) s.note = it.note;
          }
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
          const vDelta = Array.isArray(it.volDeltas) && vIdx < it.volDeltas.length ? (Number(it.volDeltas[vIdx]) || 0) : 0;
          if (vDelta) {
            vPp = Math.max(0, vPp + vDelta);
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
            memoryTag: batchMemoryTag,
            isLegacy,
            isRead: markReadOnImport,
            readDate: markReadOnImport ? vDate : "",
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
