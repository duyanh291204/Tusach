/* =====================================================================
   FILE: app-cloud-boot.js
   NỘI DUNG: Đồng bộ Supabase Cloud, gắn nút bộ lọc toàn app & khởi động initApp()
   ===================================================================== */
"use strict";

/* ===== cloud-sync.js (Supabase Auth + Storage Sync + Anti-Wipe Guard & Auto-Backup) ===== */

let _sbClient = null;
let _sbClientKey = "";
let _sbSdkPromise = null;
function loadSupabaseSdk() {
  if (window.supabase && typeof window.supabase.createClient === "function") {
    return Promise.resolve(window.supabase);
  }
  if (_sbSdkPromise) return _sbSdkPromise;
  _sbSdkPromise = new Promise((resolve, reject) => {
    const s = document.createElement("script");
    s.src = "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/dist/umd/supabase.min.js";
    s.crossOrigin = "anonymous";
    s.async = true;
    s.onload = () => {
      if (window.supabase && typeof window.supabase.createClient === "function") resolve(window.supabase);
      else {
        _sbSdkPromise = null;
        try { s.remove(); } catch {}
        reject(new Error("Không nạp được Supabase SDK."));
      }
    };
    s.onerror = () => {
      _sbSdkPromise = null;
      try { s.remove(); } catch {}
      reject(new Error("Lỗi mạng khi tải Supabase SDK."));
    };
    document.head.appendChild(s);
  });
  return _sbSdkPromise;
}
async function getSupabaseClient() {
  const url = String(state.cloudUrl || "").trim().replace(/\/+$/, "");
  const key = String(state.cloudAnonKey || "").trim();
  if (!url || !key) return null;
  const sig = url + "|" + key;
  if (_sbClient && _sbClientKey === sig) return _sbClient;
  const sdk = await loadSupabaseSdk();
  if (_sbClient && _sbClient.auth && typeof _sbClient.auth.stopAutoRefresh === "function") {
    try { _sbClient.auth.stopAutoRefresh(); } catch {}
  }
  _sbClient = sdk.createClient(url, key, {
    auth: { persistSession: true, autoRefreshToken: true },
  });
  _sbClientKey = sig;
  return _sbClient;
}
async function dataUrlToBlob(dataUrl) {
  const res = await fetch(dataUrl);
  return await res.blob();
}
function blobToDataUrl(blob) {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(r.result);
    r.onerror = reject;
    r.readAsDataURL(blob);
  });
}
function summarizeStateCounts(obj) {
  const series = Array.isArray(obj?.series) ? obj.series : [];
  const vols = series.reduce((sum, s) => {
    const secs = Array.isArray(s?.sections) ? s.sections : [];
    return sum + secs.reduce((a, sec) => a + (Array.isArray(sec?.volumes) ? sec.volumes.length : 0), 0);
  }, 0);
  const giftGroups = Array.isArray(obj?.giftGroups) ? obj.giftGroups : [];
  const gifts = giftGroups.reduce((sum, g) => sum + (Array.isArray(g?.gifts) ? g.gifts.length : 0), 0);
  const pinned = Array.isArray(obj?.pinned) ? obj.pinned.length : 0;
  const isEmpty = series.length === 0 && giftGroups.length === 0 && pinned === 0;
  return { series: series.length, vols, giftGroups: giftGroups.length, gifts, pinned, isEmpty };
}
function fmtCountsBrief(c) {
  const parts = [`${c.series} bộ`, `${c.vols} tập`];
  if (c.gifts > 0) parts.push(`${c.gifts} quà`);
  if (c.pinned > 0) parts.push(`${c.pinned} kèo`);
  return parts.join(" · ");
}
function fmtCloudBytes(bytes) {
  const b = Math.max(0, Number(bytes) || 0);
  if (b >= 1024 * 1024 * 1024) return (b / (1024 * 1024 * 1024)).toFixed(2) + " GB";
  if (b >= 1024 * 1024) return (b / (1024 * 1024)).toFixed(1) + " MB";
  if (b >= 1024) return Math.round(b / 1024) + " KB";
  return Math.round(b) + " B";
}
async function fetchCloudJsonSafe(sb, bucketName, path) {
  try {
    const { data, error } = await sb.storage.from(bucketName).download(path);
    if (error || !data) return { ok: false, rawText: "", parsed: null };
    const rawText = await data.text();
    const parsed = JSON.parse(rawText);
    return { ok: true, rawText, parsed };
  } catch {
    return { ok: false, rawText: "", parsed: null };
  }
}
let _cloudModalOpening = false;
async function openCloudSyncModal() {
  if (_cloudModalOpening) return;
  _cloudModalOpening = true;
  try {
    await _openCloudSyncModalInner();
  } finally {
    _cloudModalOpening = false;
  }
}
async function _openCloudSyncModalInner() {
  const modalTok = claimModalOpenToken();
  const hasCfg = Boolean((state.cloudUrl || "").trim() && (state.cloudAnonKey || "").trim());
  if (hasCfg && !modalBackdrop.classList.contains("open")) {
    showToast("Đang kết nối Cloud...", { duration: 4000 });
  }
  let currentUser = null;
  let initErr = "";
  let remoteMeta = null;
  let remoteCounts = null;
  let backupMeta = null;
  let backupCounts = null;

  const bucketName = "tusach-cloud";

  if (hasCfg) {
    try {
      const sb = await getSupabaseClient();
      if (!sb) throw new Error("URL hoặc Anon Key Supabase chưa hợp lệ.");
      const { data } = await sb.auth.getUser();
      currentUser = data?.user || null;
      if (currentUser) {
        const uidPrefix = currentUser.id;
        const [curRes, bakRes] = await Promise.all([
          fetchCloudJsonSafe(sb, bucketName, `${uidPrefix}/state.json`),
          fetchCloudJsonSafe(sb, bucketName, `${uidPrefix}/state.backup.json`),
        ]);
        if (curRes.ok && curRes.parsed) {
          remoteMeta = curRes.parsed;
          remoteCounts = summarizeStateCounts(remoteMeta);
        }
        if (bakRes.ok && bakRes.parsed) {
          backupMeta = bakRes.parsed;
          backupCounts = summarizeStateCounts(backupMeta);
        }
      }
    } catch (e) {
      initErr = e?.message || "Không kết nối được Supabase.";
    }
  }

  const localCounts = summarizeStateCounts(state);
  const lastSyncTxt = state.cloudLastSyncAt
    ? new Date(state.cloudLastSyncAt).toLocaleString("vi-VN")
    : "Chưa đồng bộ lần nào";
  const remoteUpdatedTxt = remoteMeta?.cloudLastSyncAt
    ? new Date(remoteMeta.cloudLastSyncAt).toLocaleString("vi-VN")
    : "";
  const backupUpdatedTxt = backupMeta?.cloudBackupAt || backupMeta?.cloudLastSyncAt
    ? new Date(backupMeta.cloudBackupAt || backupMeta.cloudLastSyncAt).toLocaleString("vi-VN")
    : "";

  const isLocalEmptyButCloudHasData = Boolean(localCounts.isEmpty && remoteCounts && !remoteCounts.isEmpty);
  const isLocalSmallerThanCloud = Boolean(
    remoteCounts &&
      !remoteCounts.isEmpty &&
      !localCounts.isEmpty &&
      (localCounts.series < remoteCounts.series || localCounts.vols < remoteCounts.vols)
  );

  const hasLocalPendingPush = typeof hasLocalUnsyncedCloudChanges === "function" && hasLocalUnsyncedCloudChanges();
  const cloudStatusBannerHtml = currentUser
    ? `<div class="concave-subbox" style="margin-top:8px; padding:8px 9px; font-size:11.5px; line-height:1.5;">
         <div><strong>Máy này:</strong> <span class="mono">${esc(fmtCountsBrief(localCounts))}</span></div>
         <div><strong>Trên Cloud:</strong> <span class="mono">${
           remoteCounts
             ? `${esc(fmtCountsBrief(remoteCounts))}${remoteUpdatedTxt ? ` (${esc(remoteUpdatedTxt)})` : ""}`
             : "Chưa có dữ liệu trên Cloud"
         }</span></div>
       </div>
       ${
         hasLocalPendingPush && !isLocalEmptyButCloudHasData
           ? `<div class="missing-strip" style="margin-top:8px; border-color:var(--forest); border-left-color:var(--forest); background:var(--forest-soft);">
                <strong>Máy này có thay đổi mới chưa đẩy lên Cloud.</strong> Bấm <strong>↑ Đẩy lên Cloud</strong> để đồng bộ sang các máy khác.
              </div>`
           : ""
       }
       ${
         isLocalEmptyButCloudHasData
           ? `<div class="missing-strip" style="margin-top:8px; border-color:var(--danger); border-left-color:var(--danger);">
                <strong>Đã khoá nút Đẩy lên Cloud:</strong> Máy này đang trống (0 bộ) nhưng trên Cloud đang có <strong>${esc(fmtCountsBrief(remoteCounts))}</strong>. Hãy bấm <strong>↓ Tải từ Cloud</strong> để lấy truyện về!
              </div>`
           : isLocalSmallerThanCloud
           ? `<div class="missing-strip" style="margin-top:8px;">
                <strong>Lưu ý:</strong> Máy này đang có ít bộ/tập hơn bản trên Cloud. Kiểm tra kỹ trước khi bấm Đẩy lên.
              </div>`
           : ""
       }`
    : "";

  const authBlockHtml = !hasCfg
    ? `<div class="missing-strip">
         <strong>Chưa kết nối máy chủ Cloud miễn phí (Supabase)</strong>
         <div class="small-muted" style="margin-top:4px;">
           Dán <strong>Project URL</strong> và <strong>Anon Public Key</strong> ở bên dưới để bật Đăng nhập & Đồng bộ nhiều máy (iPhone, iPad, Laptop).
         </div>
       </div>`
    : currentUser
    ? `<div class="quick-box" style="border-color:var(--forest); background:var(--forest-soft);">
         <div style="display:flex; justify-content:space-between; align-items:center; gap:8px;">
           <div>
             <div style="font-size:13px; font-weight:700; color:var(--forest);">Đã đăng nhập</div>
             <div class="mono" style="font-size:12px; margin-top:2px;">${esc(currentUser.email)}</div>
           </div>
           <button type="button" class="btn btn-sm" id="cloudLogoutBtn">Đăng xuất</button>
         </div>
         <div class="small-muted mono" style="margin-top:6px;">Đồng bộ gần nhất trên máy: ${esc(lastSyncTxt)}</div>
         ${cloudStatusBannerHtml}
         <div style="display:grid; grid-template-columns:minmax(0,1fr) minmax(0,1fr); gap:8px; margin-top:10px;">
           <button type="button" class="btn btn-sm ${isLocalEmptyButCloudHasData ? "" : "btn-primary"}" id="cloudPushBtn" ${
             isLocalEmptyButCloudHasData ? 'style="opacity:0.55;" title="Đã khoá vì máy đang trống"' : ""
           }>↑ Đẩy lên Cloud</button>
           <button type="button" class="btn btn-sm ${isLocalEmptyButCloudHasData ? "btn-primary" : ""}" id="cloudPullBtn">↓ Tải từ Cloud</button>
         </div>
         ${
           backupCounts && !backupCounts.isEmpty
             ? `<div style="margin-top:8px; padding-top:8px; border-top:1px dashed var(--line-strong); display:flex; justify-content:space-between; align-items:center; gap:8px; flex-wrap:wrap;">
                  <div class="small-muted" style="font-size:11px;">
                    Bản dự phòng Cloud gần nhất:<br/>
                    <span class="mono">${esc(fmtCountsBrief(backupCounts))}${backupUpdatedTxt ? ` · ${esc(backupUpdatedTxt)}` : ""}</span>
                  </div>
                  <button type="button" class="btn btn-sm" id="cloudRestoreBackupBtn">↺ Khôi phục bản cũ</button>
                </div>`
             : ""
         }
         <div style="margin-top:8px; padding-top:8px; border-top:1px dashed var(--line-strong); display:flex; justify-content:space-between; align-items:center; gap:8px; flex-wrap:wrap;">
           <div class="small-muted" style="font-size:11px;">
             Kho ảnh Cloud (giới hạn 1 GB):<br/>
             <span>Quét & xoá ảnh cũ không còn dùng</span>
           </div>
           <button type="button" class="btn btn-sm" id="cloudPruneImgsBtn">Dọn ảnh thừa</button>
         </div>
         <div id="cloudProgBox" class="small-muted mono" style="margin-top:8px; display:none;"></div>
       </div>`
    : `<form id="cloudAuthForm" class="quick-box form-grid" style="gap:9px;">
         <div class="quick-box-title">Đăng nhập / Đăng ký tài khoản</div>
         <div class="field">
           <label>Email</label>
           <input type="email" name="email" required placeholder="ban@email.com" />
         </div>
         <div class="field">
           <label>Mật khẩu (tối thiểu 6 ký tự)</label>
           <input type="password" name="password" required minlength="6" placeholder="••••••" />
         </div>
         <div style="display:flex; gap:8px;">
           <button type="submit" class="btn btn-sm btn-primary" data-authact="login" style="flex:1;">Đăng nhập</button>
           <button type="button" class="btn btn-sm" id="cloudSignUpBtn" style="flex:1;">Đăng ký mới</button>
         </div>
         <div id="cloudAuthStatus" class="small-muted" style="display:none;"></div>
       </form>`;

  const html = `
    <div class="form-grid">
      ${initErr ? `<div class="qc-status-box err">${esc(initErr)}</div>` : ""}
      ${authBlockHtml}

      <details ${hasCfg ? "" : "open"} class="concave-subbox" style="padding:9px 10px;">
        <summary style="font-size:12px; font-weight:600; cursor:pointer;">Cấu hình Supabase Cloud (miễn phí 1GB ảnh)</summary>
        <div class="form-grid" style="margin-top:9px; gap:8px;">
          <div class="small-muted" style="font-size:11.5px; line-height:1.5;">
            1. Tạo project miễn phí tại <a href="https://supabase.com" target="_blank" rel="noopener noreferrer" style="text-decoration:underline; font-weight:600;">supabase.com</a>.<br/>
            2. Vào <strong>Storage → New bucket</strong> tạo bucket tên <code>tusach-cloud</code> (Private).<br/>
            3. Vào <strong>SQL Editor</strong> chạy lệnh tạo quyền cho user tự lưu/đọc thư mục của mình:<br/>
            <code style="display:block; margin-top:4px; padding:6px; background:var(--surface-2); font-size:10.5px; word-break:break-all;">create policy "own_folder" on storage.objects for all to authenticated using (bucket_id = 'tusach-cloud' and (storage.foldername(name))[1] = auth.uid()::text) with check (bucket_id = 'tusach-cloud' and (storage.foldername(name))[1] = auth.uid()::text);</code>
            4. Copy <strong>Project URL</strong> & <strong>anon public key</strong> (Settings → API) dán vào đây:
          </div>
          <div class="field">
            <label>Supabase Project URL</label>
            <input type="url" id="cloudUrlIn" value="${esc(state.cloudUrl || "")}" placeholder="https://xxxx.supabase.co" />
          </div>
          <div class="field">
            <label>Supabase Anon Key</label>
            <input type="text" id="cloudKeyIn" value="${esc(state.cloudAnonKey || "")}" placeholder="eyJhbGciOi..." />
          </div>
          <button type="button" class="btn btn-sm btn-primary" id="saveCloudCfgBtn">Lưu cấu hình Cloud</button>
        </div>
      </details>
    </div>`;

  if (!isModalOpenTokenCurrent(modalTok)) return;
  openModal("Đăng nhập & Đồng bộ Cloud", html, (body) => {
    const saveCfgBtn = body.querySelector("#saveCloudCfgBtn");
    if (saveCfgBtn) {
      saveCfgBtn.addEventListener("click", () => {
        let rawUrl = (body.querySelector("#cloudUrlIn")?.value || "").trim().replace(/\/+$/, "");
        const dashMatch = rawUrl.match(/supabase\.com\/dashboard\/project\/([a-z0-9_-]+)/i);
        if (dashMatch) rawUrl = `https://${dashMatch[1]}.supabase.co`;
        state.cloudUrl = rawUrl;
        state.cloudAnonKey = (body.querySelector("#cloudKeyIn")?.value || "").replace(/\s+/g, "");
        _sbClient = null;
        _sbClientKey = "";
        saveState();
        SFX.success();
        showToast("Đã lưu cấu hình Cloud.");
        openCloudSyncModal();
      });
    }

    const authForm = body.querySelector("#cloudAuthForm");
    if (authForm) {
      const authStatus = body.querySelector("#cloudAuthStatus");
      const setAuthMsg = (msg, isErr = false) => {
        authStatus.style.display = "block";
        authStatus.style.color = isErr ? "var(--danger)" : "var(--forest)";
        authStatus.textContent = msg;
      };
      const runAuth = async (isSignUp) => {
        if (!authForm.reportValidity()) return;
        const fd = new FormData(authForm);
        const email = String(fd.get("email") || "").trim();
        const password = String(fd.get("password") || "");
        setAuthMsg(isSignUp ? "Đang tạo tài khoản..." : "Đang đăng nhập...");
        try {
          const sb = await getSupabaseClient();
          const res = isSignUp
            ? await sb.auth.signUp({ email, password })
            : await sb.auth.signInWithPassword({ email, password });
          if (res.error) throw res.error;
          SFX.success();
          if (isSignUp && !res.data?.session) {
            setAuthMsg("Đăng ký xong! Kiểm tra email xác nhận (hoặc tắt Confirm Email trong Supabase Auth) rồi đăng nhập.");
          } else {
            showToast("Đăng nhập thành công!");
            openCloudSyncModal();
          }
        } catch (err) {
          SFX.error();
          setAuthMsg("Lỗi: " + (err?.message || "Không thể đăng nhập"), true);
        }
      };
      authForm.addEventListener("submit", (e) => {
        e.preventDefault();
        runAuth(false);
      });
      body.querySelector("#cloudSignUpBtn")?.addEventListener("click", () => runAuth(true));
    }

    const logoutBtn = body.querySelector("#cloudLogoutBtn");
    if (logoutBtn) {
      logoutBtn.addEventListener("click", async () => {
        try {
          const sb = await getSupabaseClient();
          await sb.auth.signOut();
          SFX.close();
          showToast("Đã đăng xuất.");
          openCloudSyncModal();
        } catch {}
      });
    }

    const progBox = body.querySelector("#cloudProgBox");
    const setProg = (msg) => {
      if (!progBox) return;
      progBox.style.display = "block";
      progBox.textContent = msg;
    };

    const pushBtn = body.querySelector("#cloudPushBtn");
    const pullBtn = body.querySelector("#cloudPullBtn");
    const restoreBakBtn = body.querySelector("#cloudRestoreBackupBtn");
    const pruneImgsBtn = body.querySelector("#cloudPruneImgsBtn");
    let cloudOpBusy = false;
    const setCloudBusy = (busy) => {
      cloudOpBusy = busy;
      if (pushBtn) pushBtn.disabled = busy;
      if (pullBtn) pullBtn.disabled = busy;
      if (restoreBakBtn) restoreBakBtn.disabled = busy;
      if (pruneImgsBtn) pruneImgsBtn.disabled = busy;
    };

    const stripMissingImgRefs = (obj, missingSet) => {
      if (!obj || !missingSet || !missingSet.size) return;
      const clean = (ref) =>
        typeof ref === "string" && ref.startsWith("img:") && missingSet.has(ref.slice(4)) ? "" : ref;
      (obj.series || []).forEach((s) => {
        s.cover = clean(s.cover);
        (s.sections || []).forEach((sec) => {
          sec.image = clean(sec.image);
          (sec.volumes || []).forEach((v) => { v.image = clean(v.image); });
        });
      });
      (obj.giftGroups || []).forEach((g) => {
        g.cover = clean(g.cover);
        (g.gifts || []).forEach((it) => { it.image = clean(it.image); });
      });
      (obj.pinned || []).forEach((p) => {
        p.image = clean(p.image);
        if (p.volImages && typeof p.volImages === "object") {
          for (const k of Object.keys(p.volImages)) {
            const cleaned = clean(p.volImages[k]);
            if (cleaned) p.volImages[k] = cleaned;
            else delete p.volImages[k];
          }
        }
      });
    };

    const pullStateFromPath = async (filePath, triggerBtn, confirmMsg, doneLabel) => {
      if (cloudOpBusy) return;
      if (!(await appConfirm(confirmMsg, { title: "Tải từ Cloud", okText: "Tải & Ghi đè", danger: true }))) return;
      setCloudBusy(true);
      const startRevision = stateRevision;
      try {
        const sb = await getSupabaseClient();
        if (!sb) throw new Error("URL hoặc Anon Key Supabase chưa hợp lệ.");
        const uidPrefix = currentUser.id;
        setProg("Đang tải dữ liệu từ Cloud...");
        const { data: metaBlob, error: dlErr } = await sb.storage.from(bucketName).download(`${uidPrefix}/${filePath}`);
        if (dlErr) throw dlErr;
        const parsed = JSON.parse(await metaBlob.text());
        const migrated = keepLocalSecrets(migrateStateData(parsed));

        const neededKeys = [...collectReferencedImgKeys(migrated)];
        const localPool = state.images || {};
        const localIdbKeys = await getAllIdbImgKeysSet();
        const embeddedPool = migrated.images && typeof migrated.images === "object" ? migrated.images : {};
        migrated.images = {};

        const todo = [];
        const directToIdb = [];
        neededKeys.forEach((k) => {
          if (localIdbKeys.has(k)) return; // Đã nằm sẵn dưới IndexedDB máy -> không cần tải lại!
          if (localPool[k]) directToIdb.push([k, localPool[k]]);
          else if (embeddedPool[k]) directToIdb.push([k, embeddedPool[k]]);
          else todo.push(k);
        });

        let done = 0;
        let cursor = 0;
        let dlBuf = [];
        const flushDlBuf = async () => {
          if (!dlBuf.length) return;
          const batch = dlBuf;
          dlBuf = [];
          await idbSaveImagesOnly(batch);
          batch.forEach(([k, d]) => {
            savedIdbImgKeys.add(k);
            imgByteSizeMap.set(k, d.length);
          });
        };

        if (directToIdb.length) {
          for (let i = 0; i < directToIdb.length; i += 20) {
            const slice = directToIdb.slice(i, i + 20);
            await idbSaveImagesOnly(slice);
            slice.forEach(([k, d]) => {
              savedIdbImgKeys.add(k);
              imgByteSizeMap.set(k, d.length);
            });
          }
        }

        const missingRemoteKeys = new Set();
        const worker = async () => {
          while (cursor < todo.length) {
            const k = todo[cursor++];
            let imgBlob = null;
            let lastErr = null;
            for (let attempt = 0; attempt < 2; attempt++) {
              const { data, error } = await sb.storage.from(bucketName).download(`${uidPrefix}/images/${k}`);
              if (!error && data) { imgBlob = data; lastErr = null; break; }
              lastErr = error || new Error("Download error");
            }
            if (!imgBlob) {
              const errMsg = String(lastErr?.message || lastErr?.statusCode || "").toLowerCase();
              if (errMsg.includes("404") || errMsg.includes("not found") || errMsg.includes("object not found")) {
                missingRemoteKeys.add(k);
                setProg(`Đang tải ảnh từ Cloud (${++done}/${todo.length})...`);
                continue;
              }
              throw new Error("Lỗi mạng khi tải ảnh từ Cloud — đã huỷ để bảo vệ dữ liệu trên máy.");
            }
            const dataUrl = await blobToDataUrl(imgBlob);
            dlBuf.push([k, dataUrl]);
            if (dlBuf.length >= 12) await flushDlBuf();
            setProg(`Đang tải ảnh từ Cloud (${++done}/${todo.length})...`);
          }
        };
        await Promise.all(Array.from({ length: Math.min(4, todo.length) }, worker));
        await flushDlBuf();
        if (missingRemoteKeys.size > 0) stripMissingImgRefs(migrated, missingRemoteKeys);

        if (stateRevision !== startRevision) {
          const keepPull = await appConfirm(
            "Dữ liệu trên máy vừa thay đổi trong lúc đang tải từ Cloud. Bạn vẫn muốn ghi đè bằng bản Cloud vừa tải?",
            { title: "Dữ liệu máy vừa thay đổi", okText: "Vẫn ghi đè", danger: true }
          );
          if (!keepPull) {
            setProg("Đã huỷ ghi đè để giữ thay đổi mới trên máy.");
            return;
          }
        }
        pushUndo(doneLabel);
        invalidateImgBlobCache();
        state = keepDevicePrefs(migrated);
        state.cloudLastSyncAt = parsed.cloudLastSyncAt || new Date().toISOString();
        state.cloudSyncedFingerprint = typeof computeDataFingerprint === "function" ? computeDataFingerprint(state) : "";
        setCloudUpdateDot(false);
        pruneUndoImageBank();
        await ensureImgKeysLoaded(collectTopLevelImgKeys(state));
        saveState({ immediate: true });
        applyTheme();
        applyFxLevel();
        applyCatVisibility();
        renderAll();
        SFX.success();
        const c = summarizeStateCounts(state);
        setProg(`✓ Đã tải xong ${fmtCountsBrief(c)} từ Cloud!`);
        showToast(`Đã đồng bộ ${fmtCountsBrief(c)} từ Cloud về máy!`, { undoable: true });
        setTimeout(() => {
          if (modalBackdrop.classList.contains("open")) openCloudSyncModal();
        }, 350);
      } catch (err) {
        SFX.error();
        setProg("Lỗi tải Cloud: " + (err?.message || "Chưa có bản sao lưu trên Cloud."));
      } finally {
        setCloudBusy(false);
      }
    };

    if (pushBtn && currentUser) {
      pushBtn.addEventListener("click", async () => {
        if (cloudOpBusy) return;
        setCloudBusy(true);
        try {
          const sb = await getSupabaseClient();
          if (!sb) throw new Error("URL hoặc Anon Key Supabase chưa hợp lệ.");
          const uidPrefix = currentUser.id;
          const nowCounts = summarizeStateCounts(state);

          // Luôn kiểm tra trực tiếp dữ liệu mới nhất trên Cloud trước khi cho phép đẩy
          setProg("Đang kiểm tra dữ liệu hiện tại trên Cloud...");
          const liveRemote = await fetchCloudJsonSafe(sb, bucketName, `${uidPrefix}/state.json`);
          const liveRemoteCounts = liveRemote.ok && liveRemote.parsed ? summarizeStateCounts(liveRemote.parsed) : null;

          // 1. KHOÁ CỨNG: Không bao giờ cho đẩy tủ trống lên đè tủ đang có dữ liệu trên Cloud
          if (nowCounts.isEmpty) {
            SFX.error();
            if (liveRemoteCounts && !liveRemoteCounts.isEmpty) {
              setProg(`Đã chặn đẩy tủ trống! Trên Cloud đang có ${fmtCountsBrief(liveRemoteCounts)} — hãy bấm "↓ Tải từ Cloud".`);
              await appAlert(
                `Máy này đang trống (0 bộ truyện), trong khi trên Cloud đang lưu ${fmtCountsBrief(liveRemoteCounts)}.\n\nNếu muốn lấy truyện về máy này, hãy bấm nút "↓ Tải từ Cloud".`,
                { title: "Đã chặn đẩy tủ trống!", danger: true }
              );
            } else {
              setProg("Tủ sách trên máy đang trống (0 bộ), chưa có gì để đẩy lên Cloud.");
              showToast("Tủ đang trống, chưa có dữ liệu để đẩy lên Cloud.");
            }
            return;
          }

          // 2. HỎI XÁC NHẬN (cảnh báo mạnh nếu máy có ít dữ liệu hơn trên Cloud)
          let confirmText = `Đẩy dữ liệu máy này (${fmtCountsBrief(nowCounts)}) lên Cloud?`;
          if (liveRemoteCounts && !liveRemoteCounts.isEmpty) {
            const lostSeries = nowCounts.series < liveRemoteCounts.series;
            const lostVols = nowCounts.vols < liveRemoteCounts.vols;
            if (lostSeries || lostVols) {
              confirmText =
                `CẢNH BÁO DỮ LIỆU ÍT HƠN CLOUD!\n\n` +
                `• Trên Cloud hiện có: ${fmtCountsBrief(liveRemoteCounts)}\n` +
                `• Máy này hiện có: ${fmtCountsBrief(nowCounts)}\n\n` +
                `Bản cũ trên Cloud sẽ được tự động lưu vào mục Backup trước khi ghi đè. Bạn vẫn chắc chắn muốn đẩy lên?`;
            } else {
              confirmText =
                `Xác nhận đẩy lên Cloud?\n\n` +
                `• Máy này: ${fmtCountsBrief(nowCounts)}\n` +
                `• Bản Cloud hiện tại: ${fmtCountsBrief(liveRemoteCounts)} (sẽ tự lưu vào Backup trước khi ghi đè)`;
            }
          }
          const remoteSyncAt = (liveRemote.ok && liveRemote.parsed && liveRemote.parsed.cloudLastSyncAt) || "";
          const remoteFp =
            liveRemote.ok && liveRemote.parsed
              ? liveRemote.parsed.cloudDataFingerprint || computeDataFingerprint(liveRemote.parsed)
              : "";
          const remoteTimeNewer = Boolean(remoteSyncAt && remoteSyncAt > (state.cloudLastSyncAt || ""));
          const remoteContentDiverged = Boolean(
            remoteFp &&
              state.cloudSyncedFingerprint &&
              remoteFp !== state.cloudSyncedFingerprint &&
              remoteFp !== computeDataFingerprint(state)
          );
          if (
            (remoteTimeNewer || remoteContentDiverged) &&
            !(await appConfirm(
              "Cloud đã được máy khác cập nhật" +
                (remoteSyncAt ? " (" + new Date(remoteSyncAt).toLocaleString("vi-VN") + ")" : "") +
                " khác với lần đồng bộ cuối của máy này.\n\nĐẩy lên sẽ GHI ĐÈ thay đổi đó. Nên bấm Huỷ rồi \"↓ Tải từ Cloud\" trước. Vẫn đẩy lên?",
              { title: "Cloud có bản khác mới hơn!", okText: "Vẫn đẩy đè", danger: true }
            ))
          ) {
            setProg("Đã huỷ: Cloud có thay đổi mới hơn máy này.");
            return;
          }
          if (!(await appConfirm(confirmText, { title: "Đẩy dữ liệu lên Cloud", okText: "Đẩy lên Cloud", danger: false }))) {
            setProg("Đã huỷ đẩy lên Cloud.");
            return;
          }

          compactImagesInState(state);
          const allImgKeys = [...collectReferencedImgKeys(state)];

          // 3. TẢI TOÀN BỘ ẢNH MỚI LÊN CLOUD TRƯỚC (nếu rớt mạng giữa chừng thì bản backup cũ vẫn nguyên vẹn!)
          setProg("Đang kiểm tra ảnh trên Cloud...");
          const existingSet = new Set();
          let offset = 0;
          while (true) {
            const { data: listed, error: listErr } = await sb.storage
              .from(bucketName)
              .list(`${uidPrefix}/images`, { limit: 1000, offset });
            if (listErr) break;
            const batch = listed || [];
            batch.forEach((f) => existingSet.add(f.name));
            if (batch.length < 1000) break;
            offset += 1000;
          }

          const toUpload = allImgKeys.filter((k) => !existingSet.has(k));
          const missingLocalKeys = new Set();
          let uploadedCount = 0;
          let upDone = 0;
          let upCursor = 0;
          const upWorker = async () => {
            while (upCursor < toUpload.length) {
              const k = toUpload[upCursor++];
              const dataUrl = await getImageDataUrlAsync(k);
              if (!dataUrl) {
                missingLocalKeys.add(k);
                setProg(`Đang tải ảnh mới lên Cloud (${++upDone}/${toUpload.length})...`);
                continue;
              }
              const blob = await dataUrlToBlob(dataUrl);
              let lastUpErr = null;
              for (let attempt = 0; attempt < 2; attempt++) {
                const { error: upErr } = await sb.storage
                  .from(bucketName)
                  .upload(`${uidPrefix}/images/${k}`, blob, { upsert: true, contentType: blob.type || "image/jpeg" });
                if (!upErr) { lastUpErr = null; break; }
                lastUpErr = upErr;
              }
              if (lastUpErr) throw lastUpErr;
              uploadedCount++;
              setProg(`Đang tải ảnh mới lên Cloud (${++upDone}/${toUpload.length})...`);
            }
          };
          await Promise.all(Array.from({ length: Math.min(4, toUpload.length) }, upWorker));

          // 4. XOAY BACKUP AN TOÀN (tải backup -> upload upsert backup2, KHÔNG remove backup2 trước!)
          if (liveRemote.ok && liveRemote.parsed && liveRemoteCounts && !liveRemoteCounts.isEmpty) {
            setProg("Đang lưu bản dự phòng Cloud (state.backup.json)...");
            const backupPayload = {
              ...liveRemote.parsed,
              cloudBackupAt: new Date().toISOString(),
            };
            try {
              const bk = sb.storage.from(bucketName);
              const { data: prevBkBlob, error: prevBkErr } = await bk.download(`${uidPrefix}/state.backup.json`);
              if (!prevBkErr && prevBkBlob) {
                const { error: rotErr } = await bk.upload(`${uidPrefix}/state.backup2.json`, prevBkBlob, {
                  upsert: true,
                  contentType: "application/json",
                });
                if (rotErr) console.warn("Xoay backup2 thất bại:", rotErr);
              }
            } catch (rotEx) {
              console.warn("Xoay backup2 thất bại:", rotEx);
            }
            const backupBlob = new Blob([JSON.stringify(backupPayload)], { type: "application/json" });
            const { error: bakErr } = await sb.storage
              .from(bucketName)
              .upload(`${uidPrefix}/state.backup.json`, backupBlob, { upsert: true, contentType: "application/json" });
            if (bakErr) throw new Error("Không tạo được bản backup Cloud: " + bakErr.message);
          }

          setProg("Đang lưu dữ liệu tủ sách lên Cloud...");
          const syncNowIso = new Date().toISOString();
          const dataFp = typeof computeDataFingerprint === "function" ? computeDataFingerprint(state) : "";
          const metaOnly = structuredClone({
            ...state,
            images: {},
            cloudUrl: "",
            cloudAnonKey: "",
            cloudLastSyncAt: syncNowIso,
            cloudDataFingerprint: dataFp,
          });
          if (missingLocalKeys.size > 0) stripMissingImgRefs(metaOnly, missingLocalKeys);
          const jsonBlob = new Blob([JSON.stringify(metaOnly)], { type: "application/json" });
          const { error: metaErr } = await sb.storage
            .from(bucketName)
            .upload(`${uidPrefix}/state.json`, jsonBlob, { upsert: true, contentType: "application/json" });
          if (metaErr) throw metaErr;

          // Ghi thêm file meta.json siêu nhẹ (~120 bytes) để checkCloudFreshnessQuiet không phải tải cả state.json
          try {
            const tinyMeta = new Blob(
              [JSON.stringify({ cloudLastSyncAt: syncNowIso, cloudDataFingerprint: dataFp, series: nowCounts.series, vols: nowCounts.vols, gifts: nowCounts.gifts })],
              { type: "application/json" }
            );
            await sb.storage
              .from(bucketName)
              .upload(`${uidPrefix}/meta.json`, tinyMeta, { upsert: true, contentType: "application/json" });
          } catch {}

          state.cloudLastSyncAt = syncNowIso;
          state.cloudSyncedFingerprint = dataFp;
          setCloudUpdateDot(false);
          saveState({ immediate: true });
          SFX.success();
          setProg(
            `✓ Đã đẩy xong (${uploadedCount} ảnh mới + ${fmtCountsBrief(nowCounts)}` +
              (missingLocalKeys.size ? ` · bỏ ${missingLocalKeys.size} ref ảnh trống` : "") +
              ` · đã tự lưu Backup cũ).`
          );
          showToast("Đã đồng bộ lên Cloud an toàn!");
          setTimeout(() => {
            if (modalBackdrop.classList.contains("open")) openCloudSyncModal();
          }, 450);
        } catch (err) {
          SFX.error();
          setProg("Lỗi đẩy Cloud: " + (err?.message || "Kiểm tra lại bucket & policy tusach-cloud."));
        } finally {
          setCloudBusy(false);
        }
      });
    }

    if (pullBtn && currentUser) {
      pullBtn.addEventListener("click", () => {
        const msg = remoteCounts
          ? `Tải dữ liệu từ Cloud (${fmtCountsBrief(remoteCounts)}) về sẽ ghi đè dữ liệu hiện tại trên máy này (${fmtCountsBrief(localCounts)}). Tiếp tục?`
          : "Tải dữ liệu từ Cloud sẽ ghi đè dữ liệu hiện tại trên máy này. Tiếp tục?";
        pullStateFromPath("state.json", pullBtn, msg, "tải dữ liệu từ Cloud");
      });
    }
    if (restoreBakBtn && currentUser && backupCounts) {
      restoreBakBtn.addEventListener("click", () => {
        const msg =
          `Khôi phục bản dự phòng Cloud trước đó (${fmtCountsBrief(backupCounts)}) về máy này?\n\n` +
          `Dữ liệu hiện tại trên máy sẽ được thay bằng bản backup này (bạn vẫn có thể bấm Hoàn tác nếu đổi ý).`;
        pullStateFromPath("state.backup.json", restoreBakBtn, msg, "khôi phục bản Backup Cloud");
      });
    }

    if (pruneImgsBtn && currentUser) {
      pruneImgsBtn.addEventListener("click", async () => {
        if (cloudOpBusy) return;
        setCloudBusy(true);
        try {
          const sb = await getSupabaseClient();
          if (!sb) throw new Error("URL hoặc Anon Key Supabase chưa hợp lệ.");
          const uidPrefix = currentUser.id;

          setProg("Đang kiểm tra dữ liệu Cloud & bản dự phòng...");
          const [curRes, bakRes, bak2Res] = await Promise.all([
            fetchCloudJsonSafe(sb, bucketName, `${uidPrefix}/state.json`),
            fetchCloudJsonSafe(sb, bucketName, `${uidPrefix}/state.backup.json`),
            fetchCloudJsonSafe(sb, bucketName, `${uidPrefix}/state.backup2.json`),
          ]);

          if (!curRes.ok || !curRes.parsed) {
            SFX.error();
            setProg("Chưa có dữ liệu state.json hợp lệ trên Cloud — tạm huỷ để tránh xoá nhầm ảnh.");
            return;
          }

          const curKeys = collectReferencedImgKeys(curRes.parsed);
          const keepKeys = new Set(curKeys);
          let backupExtraCount = 0;
          [bakRes, bak2Res].forEach((res) => {
            if (res.ok && res.parsed) {
              collectReferencedImgKeys(res.parsed).forEach((k) => {
                if (!keepKeys.has(k)) backupExtraCount++;
                keepKeys.add(k);
              });
            }
          });
          // Bảo vệ thêm các ảnh mà máy hiện tại đang tham chiếu (phòng trường hợp chưa đẩy lên Cloud)
          collectReferencedImgKeys(state).forEach((k) => keepKeys.add(k));

          setProg("Đang quét danh sách file ảnh trên Cloud...");
          const remoteFiles = [];
          let offset = 0;
          while (true) {
            const { data: listed, error: listErr } = await sb.storage
              .from(bucketName)
              .list(`${uidPrefix}/images`, { limit: 1000, offset });
            if (listErr) throw listErr;
            const batch = listed || [];
            for (let i = 0; i < batch.length; i++) {
              const f = batch[i];
              if (!f || !f.name || f.id === null || f.name === ".emptyFolderPlaceholder") continue;
              const sz = Number(f.metadata?.size) || 0;
              remoteFiles.push({ name: f.name, size: sz });
            }
            if (batch.length < 1000) break;
            offset += 1000;
          }

          const totalBytes = remoteFiles.reduce((sum, f) => sum + f.size, 0);
          const orphans = remoteFiles.filter((f) => !keepKeys.has(f.name));
          const orphanBytes = orphans.reduce((sum, f) => sum + f.size, 0);

          if (!orphans.length) {
            SFX.pop();
            const sizePart = totalBytes > 0 ? ` · ${fmtCloudBytes(totalBytes)}` : "";
            const bakNote = backupExtraCount > 0 ? ` · đang bảo vệ ${backupExtraCount} ảnh cho Backup` : "";
            setProg(`✓ Kho ảnh Cloud đã sạch (${remoteFiles.length} ảnh${sizePart} · 0 ảnh thừa${bakNote}).`);
            showToast("Kho ảnh Cloud đã sạch, không có ảnh thừa nào!");
            return;
          }

          const totalSizeTxt = totalBytes > 0 ? ` (${fmtCloudBytes(totalBytes)})` : "";
          const orphanSizeTxt = orphanBytes > 0 ? ` (${fmtCloudBytes(orphanBytes)})` : "";
          const keepCount = remoteFiles.length - orphans.length;
          const confirmMsg =
            `Tìm thấy ${orphans.length} ảnh thừa trên Cloud${orphanSizeTxt} không còn được dùng trong tủ hiện tại hay các bản Backup.

` +
            `• Tổng ảnh Cloud hiện có: ${remoteFiles.length} ảnh${totalSizeTxt}
` +
            `• Giữ nguyên: ${keepCount} ảnh đang dùng & dự phòng
` +
            `• Xoá vĩnh viễn: ${orphans.length} ảnh thừa${orphanSizeTxt}

` +
            `Tiếp tục dọn dẹp kho ảnh Cloud?`;

          const ok = await appConfirm(confirmMsg, {
            title: "Dọn ảnh thừa trên Cloud",
            okText: `Xoá ${orphans.length} ảnh thừa`,
            danger: true,
          });
          if (!ok) {
            setProg("Đã huỷ dọn ảnh thừa trên Cloud.");
            return;
          }

          let deleted = 0;
          const BATCH_SIZE = 50;
          for (let i = 0; i < orphans.length; i += BATCH_SIZE) {
            const slice = orphans.slice(i, i + BATCH_SIZE);
            const paths = slice.map((f) => `${uidPrefix}/images/${f.name}`);
            setProg(`Đang xoá ảnh thừa trên Cloud (${deleted}/${orphans.length})...`);
            const { error: rmErr } = await sb.storage.from(bucketName).remove(paths);
            if (rmErr) throw rmErr;
            deleted += slice.length;
          }

          SFX.success();
          const freedTxt = orphanBytes > 0 ? ` (giải phóng ${fmtCloudBytes(orphanBytes)})` : "";
          setProg(`✓ Đã dọn xong ${deleted} ảnh thừa${freedTxt} · còn ${keepCount} ảnh trên Cloud.`);
          showToast(`Đã dọn ${deleted} ảnh thừa trên Cloud${freedTxt}!`);
        } catch (err) {
          SFX.error();
          setProg("Lỗi dọn ảnh Cloud: " + (err?.message || "Kiểm tra lại quyền xoá (policy) của bucket tusach-cloud."));
        } finally {
          setCloudBusy(false);
        }
      });
    }
  });
}
let _lastCloudQuietCheckAt = 0;
let _cloudQuietToastShownFor = "";
let _cloudRemoteNewer = false;
function hasLocalUnsyncedCloudChanges() {
  const hasCfg = Boolean((state.cloudUrl || "").trim() && (state.cloudAnonKey || "").trim());
  if (!hasCfg || !state.cloudLastSyncAt) return false;
  if (typeof computeDataFingerprint !== "function") return false;
  const curFp = computeDataFingerprint(state);
  return Boolean(curFp && state.cloudSyncedFingerprint && curFp !== state.cloudSyncedFingerprint);
}
function updateCloudIndicatorDot() {
  const dot = document.getElementById("cloudUpdateDot");
  const btn = document.getElementById("cloudSyncBtn");
  if (!dot) return;
  const localDirty = hasLocalUnsyncedCloudChanges();
  const remoteNewer = Boolean(_cloudRemoteNewer);
  const show = remoteNewer || localDirty;
  dot.classList.toggle("show", show);
  dot.classList.toggle("is-conflict", remoteNewer && localDirty);
  dot.classList.toggle("is-local", !remoteNewer && localDirty);
  if (btn) {
    if (remoteNewer && localDirty) btn.title = "Cloud có bản mới & máy cũng có thay đổi chưa đẩy";
    else if (remoteNewer) btn.title = "Trên Cloud có bản mới hơn — bấm để tải về";
    else if (localDirty) btn.title = "Máy có thay đổi mới chưa đẩy lên Cloud";
    else btn.title = "Đăng nhập & Đồng bộ Cloud";
  }
}
function setCloudUpdateDot(remoteNewer) {
  _cloudRemoteNewer = Boolean(remoteNewer);
  updateCloudIndicatorDot();
}
async function checkCloudFreshnessQuiet(force = false) {
  try {
    const hasCfg = Boolean((state.cloudUrl || "").trim() && (state.cloudAnonKey || "").trim());
    if (!hasCfg || document.hidden || !navigator.onLine) return;
    const now = Date.now();
    if (!force && now - _lastCloudQuietCheckAt < 5 * 60 * 1000) return;
    _lastCloudQuietCheckAt = now;

    const sb = await getSupabaseClient();
    if (!sb) return;
    const { data } = await sb.auth.getSession();
    const user = data?.session?.user;
    if (!user) {
      setCloudUpdateDot(false);
      return;
    }
    let res = await fetchCloudJsonSafe(sb, "tusach-cloud", `${user.id}/meta.json`);
    if (!res.ok || !res.parsed) {
      res = await fetchCloudJsonSafe(sb, "tusach-cloud", `${user.id}/state.json`);
    }
    const remoteAt = (res.ok && res.parsed && res.parsed.cloudLastSyncAt) || "";
    const remoteFp = (res.ok && res.parsed && res.parsed.cloudDataFingerprint) || "";
    const localAt = state.cloudLastSyncAt || "";
    const localFp = typeof computeDataFingerprint === "function" ? computeDataFingerprint(state) : "";
    const fpDiff = Boolean(remoteFp && state.cloudSyncedFingerprint && remoteFp !== state.cloudSyncedFingerprint && remoteFp !== localFp);
    const hasNewer = Boolean((remoteAt && remoteAt > localAt) || fpDiff);
    setCloudUpdateDot(hasNewer);
    if (hasNewer && _cloudQuietToastShownFor !== remoteAt && !modalBackdrop.classList.contains("open")) {
      _cloudQuietToastShownFor = remoteAt;
      showToast("Trên Cloud có bản mới hơn — bấm icon Đám mây để tải về!", { duration: 4200 });
    }
  } catch {}
}
document.addEventListener("visibilitychange", () => {
  if (document.visibilityState === "visible" && appReady) {
    setTimeout(() => checkCloudFreshnessQuiet(false), 1800);
  }
});
document.getElementById("cloudSyncBtn")?.addEventListener("click", openCloudSyncModal);
/* ===== app.js ===== */

// ============================
// EVENT WIRING
// ============================
const tabButtons = [...document.querySelectorAll(".tab-btn")];
const tabIndicator = document.getElementById("tabIndicator");
function updateTabIndicator(idx) {
  if (tabIndicator) {
    tabIndicator.style.transform = `translateX(${idx * 100}%)`;
  }
}
tabButtons.forEach((btn, idx) => {
  btn.addEventListener("click", () => {
    const tab = btn.dataset.tab;
    SFX.tab(tab);
    tabButtons.forEach((b) => b.classList.toggle("active", b === btn));
    updateTabIndicator(idx);
    document.querySelectorAll(".view").forEach((v) => v.classList.toggle("active", v.id === `view-${tab}`));
    window.scrollTo({ top: 0, behavior: isRichFx() ? "smooth" : "auto" });
    if (typeof trimNonTopLevelBlobCache === "function") trimNonTopLevelBlobCache();
    if (tab === "spending") {
      _dirtyTabs.spending = false;
      renderSpending(true);
    }
    if (tab === "news") {
      _dirtyTabs.news = false;
      renderNews();
    }
    if (tab === "books") {
      if (_dirtyTabs.books) {
        _dirtyTabs.books = false;
        renderBooks();
      }
      resizeCatCanvas();
      ensureCatLoop();
      checkNoriBudgetMood();
    } else {
      stopCatLoop();
    }
    const fabWrapEl = document.getElementById("booksFabWrap");
    if (fabWrapEl) {
      fabWrapEl.classList.toggle("hidden", tab !== "books");
      fabWrapEl.classList.remove("open");
      document.getElementById("booksFabBackdrop")?.classList.remove("open");
      document.getElementById("booksFabBtn")?.setAttribute("aria-expanded", "false");
    }
    if (tab === "merch") {
      if ((state.merchView || "list") !== "gallery" || _dirtyTabs.merch) {
        _dirtyTabs.merch = false;
        renderMerch();
      } else {
        resumeCabinetOrbitIfVisible();
      }
    } else stopCabinetOrbit();
  });
});
document.getElementById("ambientQuickBtn")?.addEventListener("click", () => {
  if (typeof cycleAmbientSoundscape === "function") {
    const info = cycleAmbientSoundscape();
    showToast(info.id === "off" ? "Đã tắt âm thanh không gian." : `Không gian: ${info.fullLabel}`);
  }
});
document.getElementById("themeBtn").addEventListener("click", (e) => {
  const list = typeof getThemeListForSurface === "function" ? getThemeListForSurface() : THEME_LIST;
  const curIdx = list.findIndex((t) => t.id === state.theme);
  const nextTheme = list[(curIdx + 1) % list.length] || list[0];
  SFX.lamp(nextTheme.dark);
  triggerThemeWash(e.currentTarget, nextTheme.dark);
  state.theme = nextTheme.id;
  saveState();
  applyTheme();
  showToast(typeof getThemeToastText === "function" ? getThemeToastText(nextTheme.id) : `Bảng màu: ${nextTheme.label}`);
});
document.getElementById("undoBtn")?.addEventListener("click", () => performUndo());
document.getElementById("markLegacyBtn").addEventListener("click", openMarkLegacyModal);
document.getElementById("settingsBtn").addEventListener("click", () => openSettingsModal("ui"));
const booksFabWrap = document.getElementById("booksFabWrap");
const booksFabBtn = document.getElementById("booksFabBtn");
const booksFabBackdrop = document.getElementById("booksFabBackdrop");
const closeBooksFab = () => {
  if (!booksFabWrap) return;
  booksFabWrap.classList.remove("open");
  if (booksFabBackdrop) booksFabBackdrop.classList.remove("open");
  if (booksFabBtn) booksFabBtn.setAttribute("aria-expanded", "false");
};
if (booksFabBtn) {
  booksFabBtn.addEventListener("click", () => {
    const next = !booksFabWrap.classList.contains("open");
    SFX.filter();
    booksFabWrap.classList.toggle("open", next);
    if (booksFabBackdrop) booksFabBackdrop.classList.toggle("open", next);
    booksFabBtn.setAttribute("aria-expanded", String(next));
  });
}
if (booksFabBackdrop) booksFabBackdrop.addEventListener("click", () => { SFX.close(); closeBooksFab(); });
document.getElementById("bookstoreCheckBtn")?.addEventListener("click", () => {
  SFX.openBook();
  openBookstoreCheckModal();
});
document.getElementById("bookstoreFabBtn")?.addEventListener("click", () => {
  closeBooksFab();
  SFX.openBook();
  openBookstoreCheckModal();
});
document.getElementById("orderScanFabBtn")?.addEventListener("click", () => {
  closeBooksFab();
  SFX.openBook();
  openAiPasteModal("", "order");
});
document.getElementById("quickCoverBtn").addEventListener("click", () => {
  closeBooksFab();
  openAiPasteModal("", "shelf");
});
document.getElementById("addSeriesBtn").addEventListener("click", () => {
  closeBooksFab();
  openSeriesForm();
});
// Lọc panel & 4-squares view popover
const bookFilterToggleBtn = document.getElementById("bookFilterToggleBtn");
const bookFilterPanel = document.getElementById("bookFilterPanel");
const bookFilterDot = document.getElementById("bookFilterDot");
const bookFilterResetBtn = document.getElementById("bookFilterResetBtn");
const bookViewToggleBtn = document.getElementById("bookViewToggleBtn");
const bookViewPop = document.getElementById("bookViewSeg");
function syncBookFilterBadge() {
  const hasFilter = filters.bookPub !== "Tất cả" || filters.bookSort !== "recent" || (filters.bookReadFilter && filters.bookReadFilter !== "all");
  if (bookFilterDot) bookFilterDot.classList.toggle("show", hasFilter);
  if (bookFilterToggleBtn) bookFilterToggleBtn.classList.toggle("has-active", hasFilter);
  if (bookFilterResetBtn) bookFilterResetBtn.style.display = hasFilter ? "" : "none";
}
if (bookFilterToggleBtn && bookFilterPanel) {
  bookFilterToggleBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    const next = !bookFilterPanel.classList.contains("open");
    bookFilterPanel.classList.toggle("open", next);
    bookFilterToggleBtn.classList.toggle("is-open", next);
    bookFilterToggleBtn.setAttribute("aria-expanded", String(next));
    SFX.filter();
    if (bookViewPop) {
      bookViewPop.classList.remove("open");
      bookViewToggleBtn?.classList.remove("is-open");
    }
  });
}
if (bookFilterResetBtn) {
  bookFilterResetBtn.addEventListener("click", () => {
    filters.bookPub = "Tất cả";
    filters.bookSort = "recent";
    filters.bookReadFilter = "all";
    document.querySelectorAll("#bookPubChips .chip").forEach((c) => c.classList.toggle("active", c.dataset.pub === "Tất cả"));
    document.querySelectorAll("#bookQuickFilterChips .chip").forEach((c) => c.classList.toggle("active", c.dataset.bq === "all"));
    const sortEl = document.getElementById("bookSortSel");
    if (sortEl) sortEl.value = "recent";
    SFX.undo();
    syncBookFilterBadge();
    renderBooks();
  });
}
document.getElementById("bookQuickFilterChips")?.addEventListener("click", (e) => {
  const btn = e.target && e.target.closest ? e.target.closest("button[data-bq]") : null;
  if (!btn) return;
  filters.bookReadFilter = btn.dataset.bq;
  document.querySelectorAll("#bookQuickFilterChips .chip").forEach((c) => c.classList.toggle("active", c === btn));
  SFX.filter();
  syncBookFilterBadge();
  renderBooks();
});
if (bookViewToggleBtn && bookViewPop) {
  bookViewToggleBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    const next = !bookViewPop.classList.contains("open");
    bookViewPop.classList.toggle("open", next);
    bookViewToggleBtn.classList.toggle("is-open", next);
    bookViewToggleBtn.setAttribute("aria-expanded", String(next));
    SFX.filter();
    if (next && bookFilterPanel) {
      bookFilterPanel.classList.remove("open");
      bookFilterToggleBtn?.classList.remove("is-open");
      bookFilterToggleBtn?.setAttribute("aria-expanded", "false");
    }
  });
}
// Công tắc Hiện / Ẩn chữ gáy nhanh trong bảng Lọc chế độ Kệ
const shelfTitleQuickSeg = document.getElementById("shelfTitleQuickSeg");
if (shelfTitleQuickSeg) {
  shelfTitleQuickSeg.addEventListener("click", (e) => {
    const btn = (e.target && e.target.closest ? e.target.closest("button[data-stitle]") : null);
    if (!btn) return;
    state.shelfShowTitleOnCover = btn.dataset.stitle === "on";
    saveState();
    SFX.filter();
    renderBooks({ skipAnim: true, preserveScroll: true });
  });
}
// Bảng Lọc đồng bộ cho Tab 2 (Quà & Đồ) & Tab 3 (Săn kèo)
const merchFilterToggleBtn = document.getElementById("merchFilterToggleBtn");
const merchFilterPanel = document.getElementById("merchFilterPanel");
const merchFilterDot = document.getElementById("merchFilterDot");
const merchFilterResetBtn = document.getElementById("merchFilterResetBtn");
const merchSortSel = document.getElementById("merchSortSel");
function syncMerchFilterBadge() {
  const hasFilter = filters.merchPub !== "Tất cả" || filters.merchSort !== "recent";
  if (merchFilterDot) merchFilterDot.classList.toggle("show", hasFilter);
  if (merchFilterToggleBtn) merchFilterToggleBtn.classList.toggle("has-active", hasFilter);
  if (merchFilterResetBtn) merchFilterResetBtn.style.display = hasFilter ? "" : "none";
}
if (merchFilterToggleBtn && merchFilterPanel) {
  merchFilterToggleBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    const next = !merchFilterPanel.classList.contains("open");
    merchFilterPanel.classList.toggle("open", next);
    merchFilterToggleBtn.classList.toggle("is-open", next);
    merchFilterToggleBtn.setAttribute("aria-expanded", String(next));
    SFX.filter();
  });
}
if (merchSortSel) {
  merchSortSel.addEventListener("change", (e) => {
    filters.merchSort = e.target.value;
    SFX.filter();
    syncMerchFilterBadge();
    renderMerch();
  });
}
if (merchFilterResetBtn) {
  merchFilterResetBtn.addEventListener("click", () => {
    filters.merchPub = "Tất cả";
    filters.merchSort = "recent";
    document.querySelectorAll("#merchPubChips .chip").forEach((c) => c.classList.toggle("active", c.dataset.pub === "Tất cả"));
    if (merchSortSel) merchSortSel.value = "recent";
    SFX.undo();
    syncMerchFilterBadge();
    renderMerch();
  });
}
const newsFilterToggleBtn = document.getElementById("newsFilterToggleBtn");
const newsFilterPanel = document.getElementById("newsFilterPanel");
const newsFilterDot = document.getElementById("newsFilterDot");
const newsFilterResetBtn = document.getElementById("newsFilterResetBtn");
const newsSortSel = document.getElementById("newsSortSel");
function syncNewsFilterBadge() {
  const hasFilter = filters.newsPub !== "Tất cả" || filters.newsSort !== "recent";
  if (newsFilterDot) newsFilterDot.classList.toggle("show", hasFilter);
  if (newsFilterToggleBtn) newsFilterToggleBtn.classList.toggle("has-active", hasFilter);
  if (newsFilterResetBtn) newsFilterResetBtn.style.display = hasFilter ? "" : "none";
}
if (newsFilterToggleBtn && newsFilterPanel) {
  newsFilterToggleBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    const next = !newsFilterPanel.classList.contains("open");
    newsFilterPanel.classList.toggle("open", next);
    newsFilterToggleBtn.classList.toggle("is-open", next);
    newsFilterToggleBtn.setAttribute("aria-expanded", String(next));
    SFX.filter();
  });
}
if (newsSortSel) {
  newsSortSel.addEventListener("change", (e) => {
    filters.newsSort = e.target.value;
    SFX.filter();
    syncNewsFilterBadge();
    renderNews();
  });
}
if (newsFilterResetBtn) {
  newsFilterResetBtn.addEventListener("click", () => {
    filters.newsPub = "Tất cả";
    filters.newsSort = "recent";
    document.querySelectorAll("#newsPubChips .chip").forEach((c) => c.classList.toggle("active", c.dataset.pub === "Tất cả"));
    if (newsSortSel) newsSortSel.value = "recent";
    SFX.undo();
    syncNewsFilterBadge();
    renderNews();
  });
}
const spendLegacyScopeSeg = document.getElementById("spendLegacyScopeSeg");
if (spendLegacyScopeSeg) {
  spendLegacyScopeSeg.addEventListener("click", (e) => {
    const btn = e.target && e.target.closest ? e.target.closest("button[data-sscope]") : null;
    if (!btn) return;
    state.spendingExcludeLegacy = btn.dataset.sscope === "new";
    saveState();
    spendLegacyScopeSeg.querySelectorAll("button").forEach((b) => b.classList.toggle("active", b === btn));
    SFX.filter();
    renderSpending(true);
  });
}
// Chuyển khung thời gian biểu đồ Chi tiêu (6T / 12T / Tất cả)
const spendMonthsSeg = document.getElementById("spendMonthsSeg");
if (spendMonthsSeg) {
  spendMonthsSeg.addEventListener("click", (e) => {
    const btn = (e.target && e.target.closest ? e.target.closest("button[data-sm]") : null);
    if (!btn) return;
    if (typeof spendingMonthsRange !== "undefined") {
      spendingMonthsRange = btn.dataset.sm;
    }
    SFX.filter();
    renderSpending(true);
  });
}
// Tự đóng bảng Lọc & menu View khi chạm ra ngoài trên cả 3 tab
document.addEventListener("click", (e) => {
  if (bookViewPop && bookViewPop.classList.contains("open") && !(e.target && e.target.closest && e.target.closest("#bookViewWrap"))) {
    bookViewPop.classList.remove("open");
    bookViewToggleBtn?.classList.remove("is-open");
    bookViewToggleBtn?.setAttribute("aria-expanded", "false");
  }
  if (bookFilterPanel && bookFilterPanel.classList.contains("open") && !(e.target && e.target.closest && e.target.closest("#bookFilterPanel, #bookFilterToggleBtn"))) {
    bookFilterPanel.classList.remove("open");
    bookFilterToggleBtn?.classList.remove("is-open");
    bookFilterToggleBtn?.setAttribute("aria-expanded", "false");
  }
  if (merchFilterPanel && merchFilterPanel.classList.contains("open") && !(e.target && e.target.closest && e.target.closest("#merchFilterPanel, #merchFilterToggleBtn"))) {
    merchFilterPanel.classList.remove("open");
    merchFilterToggleBtn?.classList.remove("is-open");
    merchFilterToggleBtn?.setAttribute("aria-expanded", "false");
  }
  if (newsFilterPanel && newsFilterPanel.classList.contains("open") && !(e.target && e.target.closest && e.target.closest("#newsFilterPanel, #newsFilterToggleBtn"))) {
    newsFilterPanel.classList.remove("open");
    newsFilterToggleBtn?.classList.remove("is-open");
    newsFilterToggleBtn?.setAttribute("aria-expanded", "false");
  }
});
// Làm mờ nhẹ nút FAB (+) trong lúc đang cuộn trang để khỏi rối & trượt tay
let _fabScrollTimer = 0;
window.addEventListener("scroll", () => {
  const fw = document.getElementById("booksFabWrap");
  if (!fw || fw.classList.contains("hidden") || fw.classList.contains("open")) return;
  fw.classList.add("is-scrolling-dim");
  clearTimeout(_fabScrollTimer);
  _fabScrollTimer = setTimeout(() => {
    fw.classList.remove("is-scrolling-dim");
  }, 320);
}, { passive: true });
document.getElementById("addGiftGroupBtn").addEventListener("click", () => openGiftGroupForm());
document.getElementById("manualPinBtn").addEventListener("click", () => openManualPinForm());
document.getElementById("editBudgetBtn").addEventListener("click", async () => {
  const val = await appPrompt("Nhập hạn mức chi tiêu tháng (VNĐ, có thể đặt 0):", String(getMonthlyBudgetLimit()), {
    title: "Đổi hạn mức tháng",
    inputMode: "numeric",
  });
  if (val === null) return;
  const digits = val.replace(/[^\d]/g, "");
  if (!digits) return;
  const num = Number(digits);
  if (Number.isFinite(num) && num >= 0) {
    state.budgetLimit = num;
    saveState();
    renderSpending();
    showToast(`Đã đặt hạn mức ${fmtMoney(num)}/tháng.`);
  }
});
let _groupRenderRaf = 0;
document.getElementById("bookGroupSwitch").addEventListener("click", (e) => {
  const btn = (e.target && e.target.closest ? e.target.closest("button[data-group]") : null);
  if (!btn) return;
  const sw = e.currentTarget;
  const btns = [...sw.querySelectorAll("button[data-group]")];
  const grp = btn.dataset.group;
  const idx = Math.max(0, btns.indexOf(btn));
  SFX.groupSwitch(idx, btns.length);
  onNoriTabSwitch(grp);
  if (filters.bookGroup === grp) return;
  filters.bookGroup = grp;
  btns.forEach((b) => b.classList.toggle("active", b === btn));
  clearTimeout(_groupRenderRaf);
  scheduleAfterNoriMove(() => renderBooks({ skipAnim: true }), 2200);
});
document.getElementById("bookSortSel").addEventListener("change", (e) => {
  filters.bookSort = e.target.value;
  SFX.filter();
  syncBookFilterBadge();
  renderBooks();
});
let _bookSearchTimer = 0;
document.getElementById("bookSearch").addEventListener("input", (e) => {
  filters.bookSearch = e.target.value;
  clearTimeout(_bookSearchTimer);
  _bookSearchTimer = setTimeout(() => renderBooks(), 110);
});
document.getElementById("bookPubChips").addEventListener("click", (e) => {
  const btn = (e.target && e.target.closest ? e.target.closest(".chip") : null);
  if (!btn) return;
  filters.bookPub = btn.dataset.pub;
  document.querySelectorAll("#bookPubChips .chip").forEach((c) => c.classList.toggle("active", c === btn));
  syncBookFilterBadge();
  renderBooks();
});
document.getElementById("bookViewSeg").addEventListener("click", (e) => {
  const btn = (e.target && e.target.closest ? e.target.closest("button") : null);
  if (!btn) return;
  state.bookView = btn.dataset.mode;
  saveState();
  SFX.filter();
  document.querySelectorAll("#bookViewSeg button").forEach((b) => b.classList.toggle("active", b === btn));
  if (bookViewPop) {
    bookViewPop.classList.remove("open");
    bookViewToggleBtn?.classList.remove("is-open");
    bookViewToggleBtn?.setAttribute("aria-expanded", "false");
  }
  renderBooks();
});
let _merchSearchTimer = 0;
document.getElementById("merchSearch").addEventListener("input", (e) => {
  filters.merchSearch = e.target.value;
  clearTimeout(_merchSearchTimer);
  _merchSearchTimer = setTimeout(() => renderMerch(), 110);
});
const merchViewSeg = document.getElementById("merchViewSeg");
if (merchViewSeg) {
  merchViewSeg.addEventListener("click", (e) => {
    const btn = (e.target && e.target.closest ? e.target.closest("button[data-mmode]") : null);
    if (!btn) return;
    state.merchView = btn.dataset.mmode;
    saveState();
    renderMerch();
  });
}
document.getElementById("merchPubChips").addEventListener("click", (e) => {
  const btn = (e.target && e.target.closest ? e.target.closest(".chip") : null);
  if (!btn) return;
  filters.merchPub = btn.dataset.pub;
  document.querySelectorAll("#merchPubChips .chip").forEach((c) => c.classList.toggle("active", c === btn));
  syncMerchFilterBadge();
  renderMerch();
});
document.getElementById("newsPubChips").addEventListener("click", (e) => {
  const btn = (e.target && e.target.closest ? e.target.closest(".chip") : null);
  if (!btn) return;
  filters.newsPub = btn.dataset.pub;
  document.querySelectorAll("#newsPubChips .chip").forEach((c) => c.classList.toggle("active", c === btn));
  syncNewsFilterBadge();
  renderNews();
});
const wishlistSearchEl = document.getElementById("wishlistSearch");
let _wishSearchTimer = 0;
if (wishlistSearchEl) {
  wishlistSearchEl.addEventListener("input", (e) => {
    filters.wishlistSearch = e.target.value;
    clearTimeout(_wishSearchTimer);
    _wishSearchTimer = setTimeout(() => renderNews(), 110);
  });
}
document.getElementById("newsScopeSwitch").addEventListener("click", (e) => {
  const btn = (e.target && e.target.closest ? e.target.closest("button[data-scope]") : null);
  if (!btn) return;
  filters.newsScope = btn.dataset.scope;
  document.querySelectorAll("#newsScopeSwitch button").forEach((b) => b.classList.toggle("active", b === btn));
  renderNews();
});
const newsViewSeg = document.getElementById("newsViewSeg");
if (newsViewSeg) {
  newsViewSeg.addEventListener("click", (e) => {
    const btn = (e.target && e.target.closest ? e.target.closest("button[data-nmode]") : null);
    if (!btn) return;
    const nextMode = btn.dataset.nmode === "grid" ? "grid" : "list";
    if ((state.newsView || "list") === nextMode) return;
    state.newsView = nextMode;
    saveState();
    SFX.filter();
    renderNews();
  });
}
const _dirtyTabs = { books: false, merch: false, news: false, spending: false };
function renderAll() {
  updateHeaderSummary();
  if (typeof renderBookGroupSwitch === "function") renderBookGroupSwitch();
  if (typeof renderPublisherFilterChips === "function") renderPublisherFilterChips();
  if (typeof syncBookFilterBadge === "function") syncBookFilterBadge();
  document.querySelectorAll("#bookViewSeg button").forEach((b) =>
    b.classList.toggle("active", b.dataset.mode === state.bookView)
  );
  const activeView = document.querySelector(".view.active")?.id || "view-books";
  if (activeView === "view-books") { _dirtyTabs.books = false; renderBooks(); } else _dirtyTabs.books = true;
  if (activeView === "view-merch") { _dirtyTabs.merch = false; renderMerch(); } else _dirtyTabs.merch = true;
  if (activeView === "view-news") { _dirtyTabs.news = false; renderNews(); } else _dirtyTabs.news = true;
  if (activeView === "view-spending") { _dirtyTabs.spending = false; renderSpending(); } else _dirtyTabs.spending = true;
}
function showStorageBlocker(msg) {
  if (document.getElementById("storageBlocker")) return;
  const d = document.createElement("div");
  d.id = "storageBlocker";
  d.style.cssText = "position:fixed;inset:0;z-index:99999;background:var(--bg,#fff);color:var(--ink,#000);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;padding:24px;text-align:center;font:14px/1.5 sans-serif;";
  const p = document.createElement("div");
  p.style.maxWidth = "320px";
  p.textContent = msg;
  const btn = document.createElement("button");
  btn.type = "button";
  btn.className = "btn btn-primary";
  btn.textContent = "Thử lại";
  btn.addEventListener("click", () => location.reload());
  d.append(p, btn);
  document.body.appendChild(d);
}
async function initApp() {
  let ok = false;
  try {
    ok = await loadStateAsync();
  } catch (e) {
    console.error(e);
  }
  try { applyTheme(); } catch (e) { console.error(e); }
  try { applyFxLevel(); } catch (e) { console.error(e); }
  if (typeof applyCatVisibility === "function") {
    try { applyCatVisibility(); } catch (e) { console.error(e); }
  }
  if (ok) {
    if (state.cloudLastSyncAt && !state.cloudSyncedFingerprint && typeof computeDataFingerprint === "function") {
      state.cloudSyncedFingerprint = computeDataFingerprint(state);
    }
    updateUndoBtnUI();
    if (typeof syncAmbientButtonUI === "function") syncAmbientButtonUI();
    if (typeof syncAudioMixerGains === "function") syncAudioMixerGains();
    if (typeof updateCloudIndicatorDot === "function") updateCloudIndicatorDot();
    if (typeof requestPersistentStorageSafe === "function") requestPersistentStorageSafe();
    if (typeof updateSettingsBackupDot === "function") updateSettingsBackupDot();
    renderAll();
    setTimeout(pruneOrphanIdbImages, 8000);
    setTimeout(() => {
      if (typeof checkCloudFreshnessQuiet === "function") checkCloudFreshnessQuiet();
    }, 3500);
  } else {
    showStorageBlocker("Chưa đọc được kho dữ liệu nên app tạm khoá để không ghi đè dữ liệu của bạn. Hãy tắt hẳn app rồi mở lại.");
  }
}
initApp();
// ============================
// TỐI ƯU PC & IPAD (PHÍM TẮT + CUỘN NGANG BẰNG CON LĂN CHUỘT)
// ============================
document.addEventListener("keydown", (e) => {
  const tag = e.target && e.target.tagName ? e.target.tagName.toLowerCase() : "";
  const isTyping = tag === "input" || tag === "textarea" || tag === "select" || e.target?.isContentEditable;
  const cropBd = document.getElementById("cropBackdrop");
  const dlgBd = document.getElementById("appDialogBackdrop");
  const isModalOpen = Boolean(
    (modalBackdrop && modalBackdrop.classList.contains("open")) ||
    (cropBd && cropBd.classList.contains("open")) ||
    (dlgBd && dlgBd.classList.contains("open"))
  );

  // Ctrl+Z / Cmd+Z hoàn tác nhanh trên PC & iPad (khi không đang gõ chữ và không mở modal)
  if ((e.ctrlKey || e.metaKey) && !e.shiftKey && (e.key === "z" || e.key === "Z")) {
    if (!isTyping && !isModalOpen && typeof undoStack !== "undefined" && undoStack.length > 0) {
      e.preventDefault();
      performUndo();
    }
    return;
  }

  if (isTyping || isModalOpen || e.ctrlKey || e.metaKey || e.altKey) return;

  // Nhấn "/" để nhảy ngay vào ô tìm kiếm của tab hiện tại
  if (e.key === "/") {
    const activeView = document.querySelector(".view.active");
    const searchEl = activeView && activeView.querySelector(".search-input");
    if (searchEl) {
      e.preventDefault();
      searchEl.focus();
      searchEl.select?.();
    }
    return;
  }

  // Nhấn 1-4 để chuyển nhanh giữa 4 tab chính
  if (e.key >= "1" && e.key <= "4") {
    const idx = Number(e.key) - 1;
    const btn = tabButtons[idx];
    if (btn) {
      e.preventDefault();
      btn.click();
    }
  }
});
// Hỗ trợ cuộn ngang mượt bằng con lăn chuột trên PC cho dải chip lọc & dải ảnh chọn bộ
document.addEventListener(
  "wheel",
  (e) => {
    if (Math.abs(e.deltaY) <= Math.abs(e.deltaX)) return;
    const scroller = e.target && e.target.closest ? e.target.closest(".pin-cover-strip, .chip-row") : null;
    if (!scroller || scroller.scrollWidth <= scroller.clientWidth + 4) return;
    const canLeft = scroller.scrollLeft > 0;
    const canRight = scroller.scrollLeft + scroller.clientWidth < scroller.scrollWidth - 1;
    if ((e.deltaY < 0 && canLeft) || (e.deltaY > 0 && canRight)) {
      e.preventDefault();
      scroller.scrollLeft += e.deltaY;
    }
  },
  { passive: false }
);
function updateSettingsBackupDot() {
  const dot = document.getElementById("settingsBackupDot");
  if (!dot) return;
  const overdue = typeof isBackupOverdue === "function" && isBackupOverdue(14);
  dot.classList.toggle("show", Boolean(overdue));
}
// Tự ẩn thanh điều hướng đáy + FAB gọn gàng khi bàn phím ảo mở trên điện thoại
(function initKeyboardDockAutoHide() {
  const setKbOpen = (on) => {
    document.body.classList.toggle("kb-open", Boolean(on));
  };
  document.addEventListener("focusin", (e) => {
    const t = e.target;
    if (!t || !t.tagName) return;
    const tag = t.tagName.toLowerCase();
    if (tag === "input" || tag === "textarea" || t.isContentEditable) {
      const type = (t.type || "").toLowerCase();
      if (!["checkbox", "radio", "range", "button", "submit", "file", "color"].includes(type)) {
        setKbOpen(true);
      }
    }
  });
  document.addEventListener("focusout", () => {
    setTimeout(() => {
      const ae = document.activeElement;
      const tag = ae && ae.tagName ? ae.tagName.toLowerCase() : "";
      if (tag !== "input" && tag !== "textarea" && !ae?.isContentEditable) {
        setKbOpen(false);
      }
    }, 80);
  });
  if (window.visualViewport) {
    let baseH = window.visualViewport.height;
    let lastW = window.innerWidth;
    const isInputFocused = () => {
      const ae = document.activeElement;
      if (!ae || !ae.tagName) return false;
      const tag = ae.tagName.toLowerCase();
      if (tag === "textarea" || ae.isContentEditable) return true;
      if (tag === "input") {
        const tp = (ae.type || "").toLowerCase();
        return !["checkbox", "radio", "range", "button", "submit", "file", "color"].includes(tp);
      }
      return false;
    };
    const resetViewportBase = () => {
      lastW = window.innerWidth;
      baseH = window.visualViewport.height;
      if (!isInputFocused()) setKbOpen(false);
    };
    window.addEventListener("orientationchange", () => setTimeout(resetViewportBase, 220), { passive: true });
    window.visualViewport.addEventListener("resize", () => {
      const curW = window.innerWidth;
      const h = window.visualViewport.height;
      if (Math.abs(curW - lastW) > 40) {
        lastW = curW;
        baseH = h;
        if (!isInputFocused()) setKbOpen(false);
        return;
      }
      if (h > baseH) baseH = h;
      if (baseH - h > 150 && isInputFocused()) setKbOpen(true);
      else if (baseH - h < 80 || !isInputFocused()) setKbOpen(false);
    });
  }
})();
// ============================
// ĐĂNG KÝ SERVICE WORKER OFFLINE (NETWORK-FIRST: CÓ MẠNG LẤY BẢN MỚI, MẤT MẠNG DÙNG CACHE)
// ============================
if ("serviceWorker" in navigator && location.protocol.indexOf("http") === 0) {
  window.addEventListener("load", () => {
    navigator.serviceWorker
      .register("./sw.js?v=120", { updateViaCache: "none" })
      .then((reg) => {
        try { reg.update(); } catch {}
      })
      .catch(() => {});
  });
}
