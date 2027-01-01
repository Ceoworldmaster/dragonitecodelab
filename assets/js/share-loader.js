/* =====================================================================
 * Native Share Loader for ?share=<id>[&owner=<token>]
 * Opens the REAL web app pre-loaded with the shared exam folder JSON
 * so 100% of settings, fonts, cover, overview, story, images, QR,
 * watermark, editing, and PDF printing match identically.
 * ===================================================================== */
(function () {
  'use strict';

  const MAIN_STORAGE_KEY = 'examBuilder_autosave_v2';
  const COPIED_TOAST_KEY = 'pokelab_sh_copied_toast';

  // On homepage load after copying an expired shared exam back, display a crisp confirmation toast
  const pendingToast = (() => {
    try { return sessionStorage.getItem(COPIED_TOAST_KEY) || ''; } catch { return ''; }
  })();
  if (pendingToast) {
    try { sessionStorage.removeItem(COPIED_TOAST_KEY); } catch {}
    const fireToast = () => {
      if (typeof window.showPokeToast === 'function') {
        window.showPokeToast(pendingToast, { tone: 'ok', duration: 5000 });
      }
    };
    if (document.readyState === 'complete') setTimeout(fireToast, 350);
    else window.addEventListener('load', () => setTimeout(fireToast, 450));
  }

  const params = new URLSearchParams(window.location.search);
  const shareId = (params.get('share') || '').trim();
  const hashStr = String(window.location.hash || '');
  const hashMatch = hashStr.match(/^#share=([A-Za-z0-9_-]+)$/);
  const staticHash = hashMatch ? hashMatch[1] : '';
  if (!shareId && !staticHash) return;

  const ownerToken = (params.get('owner') || '').trim();
  const apiBase = String(window.AI_STUDIO_API_BASE || '').trim().replace(/\/+$/, '');

  const SHARE_TEST_TTL_KEY = 'printpdf_share_test_ttl_v1';

  // Track shared test caches locally so they auto-delete the moment their share link expires
  function readShareTtlMap() {
    try { return JSON.parse(localStorage.getItem(SHARE_TEST_TTL_KEY) || '{}') || {}; } catch { return {}; }
  }
  function writeShareTtlMap(map) {
    try { localStorage.setItem(SHARE_TEST_TTL_KEY, JSON.stringify(map)); } catch {}
  }
  function registerShareTestTtl(id, expiresAt) {
    if (!id) return;
    const map = readShareTtlMap();
    map[id] = Number(expiresAt) || Date.now();
    writeShareTtlMap(map);
  }
  function purgeLocalTestsForShare(id) {
    if (!id) return;
    const map = readShareTtlMap();
    if (map[id] !== undefined) {
      delete map[id];
      writeShareTtlMap(map);
    }
    // Remove any cached test bundle in IndexedDB bound to this expired shareId
    try {
      if (typeof indexedDB !== 'undefined') {
        const req = indexedDB.open('pokelab_test_cache', 1);
        req.onsuccess = () => {
          const db = req.result;
          try {
            if (!db.objectStoreNames.contains('bundles')) { db.close(); return; }
            const tx = db.transaction('bundles', 'readwrite');
            const store = tx.objectStore('bundles');
            const curReq = store.openCursor();
            curReq.onsuccess = (ev) => {
              const cur = ev.target.result;
              if (!cur) return;
              if (cur.value && cur.value.shareId === id) cur.delete();
              cur.continue();
            };
            tx.oncomplete = () => db.close();
            tx.onerror = () => db.close();
          } catch { db.close(); }
        };
      }
    } catch {}
  }
  function sweepExpiredLocalShareTests() {
    const map = readShareTtlMap();
    const now = Date.now();
    Object.keys(map).forEach((id) => {
      if (Number(map[id]) <= now) purgeLocalTestsForShare(id);
    });
  }

  function toastNotify(msg, tone) {
    if (typeof window.showPokeToast === 'function') {
      window.showPokeToast(msg, { tone: tone || 'info', duration: 4800 });
    } else {
      alert(msg);
    }
  }

  async function decompressHashPayload(b64u) {
    const b64 = b64u.replace(/-/g, '+').replace(/_/g, '/');
    const pad = b64 + '==='.slice((b64.length + 3) % 4);
    const bin = atob(pad);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    const ds = new DecompressionStream('deflate-raw');
    const writer = ds.writable.getWriter();
    writer.write(bytes);
    writer.close();
    const txt = await new Response(ds.readable).text();
    return JSON.parse(txt);
  }

  function ensurePillCss() {
    if (document.getElementById('shLivePillCss')) return;
    const st = document.createElement('style');
    st.id = 'shLivePillCss';
    st.textContent = `
      #shLivePill {
        position: fixed;
        left: 16px;
        bottom: calc(var(--pkfb-h, 36px) + 12px);
        z-index: 9300;
        display: inline-flex;
        align-items: center;
        gap: .48rem;
        flex-wrap: nowrap;
        max-width: calc(100vw - 88px);
        padding: .42rem .52rem .42rem .66rem;
        border-radius: 999px;
        background: rgba(255, 255, 255, .96);
        color: #0F172A;
        border: 1px solid #CBD5E1;
        box-shadow: 0 10px 28px -8px rgba(15, 23, 42, .22), 0 1px 2px rgba(15, 23, 42, .06);
        backdrop-filter: blur(10px);
        font-family: 'Be Vietnam Pro', 'Fira Sans', system-ui, sans-serif;
        font-size: .74rem;
        font-weight: 700;
        line-height: 1.2;
      }
      html[data-theme="dark"] #shLivePill {
        background: rgba(15, 23, 42, .94);
        color: #F1F5F9;
        border-color: rgba(148, 163, 184, .28);
        box-shadow: 0 14px 34px -10px rgba(0, 0, 0, .75);
      }
      .sh-pill-role {
        display: inline-flex;
        align-items: center;
        gap: .28rem;
        padding: .18rem .52rem;
        border-radius: 999px;
        font-size: .67rem;
        font-weight: 800;
        white-space: nowrap;
        flex-shrink: 0;
        background: #EFF6FF;
        color: #1E3A8A;
      }
      .sh-pill-role.is-owner { background: #FEF3C7; color: #92400E; }
      .sh-pill-role.is-ro { background: #F1F5F9; color: #475569; }
      html[data-theme="dark"] .sh-pill-role { background: rgba(59, 130, 246, .22); color: #93C5FD; }
      html[data-theme="dark"] .sh-pill-role.is-owner { background: rgba(245, 158, 11, .22); color: #FDE68A; }
      html[data-theme="dark"] .sh-pill-role.is-ro { background: rgba(148, 163, 184, .2); color: #CBD5E1; }

      .sh-pill-title {
        max-width: 220px;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
        font-weight: 700;
        color: #0F172A;
      }
      html[data-theme="dark"] .sh-pill-title { color: #F8FAFC; }

      .sh-pill-cloud {
        display: inline-flex;
        align-items: center;
        gap: .28rem;
        padding: .18rem .5rem;
        border-radius: 999px;
        font-size: .68rem;
        font-weight: 700;
        white-space: nowrap;
        flex-shrink: 0;
        background: #EFF6FF;
        color: #1E3A8A;
      }
      .sh-pill-cloud.is-ok { background: #ECFDF5; color: #065F46; }
      .sh-pill-cloud.is-warn { background: #FFFBEB; color: #92400E; }
      .sh-pill-cloud.is-err { background: #FEF2F2; color: #991B1B; }
      html[data-theme="dark"] .sh-pill-cloud { background: rgba(59, 130, 246, .2); color: #93C5FD; }
      html[data-theme="dark"] .sh-pill-cloud.is-ok { background: rgba(16, 185, 129, .22); color: #6EE7B7; }
      html[data-theme="dark"] .sh-pill-cloud.is-warn { background: rgba(245, 158, 11, .22); color: #FDE68A; }
      html[data-theme="dark"] .sh-pill-cloud.is-err { background: rgba(239, 68, 68, .22); color: #FECACA; }

      .sh-pill-timer {
        display: inline-flex;
        align-items: center;
        gap: .26rem;
        font-family: 'JetBrains Mono', ui-monospace, monospace;
        font-size: .7rem;
        font-weight: 700;
        font-variant-numeric: tabular-nums;
        color: #334155;
        white-space: nowrap;
        flex-shrink: 0;
        padding: 0 .25rem;
      }
      html[data-theme="dark"] .sh-pill-timer { color: #CBD5E1; }

      .sh-pill-save {
        border: 0;
        border-radius: 999px;
        background: #1E3A8A;
        color: #FFFFFF;
        padding: .28rem .66rem;
        font-size: .7rem;
        font-weight: 700;
        cursor: pointer;
        white-space: nowrap;
        flex-shrink: 0;
        transition: background .14s ease;
      }
      .sh-pill-save:hover { background: #1E40AF; }
      html[data-theme="dark"] .sh-pill-save { background: #2563EB; }
      html[data-theme="dark"] .sh-pill-save:hover { background: #3B82F6; }

      .sh-pill-close {
        width: 24px;
        height: 24px;
        border-radius: 50%;
        border: 0;
        background: transparent;
        color: #64748B;
        cursor: pointer;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        font-size: .78rem;
        flex-shrink: 0;
        transition: background .13s ease, color .13s ease;
      }
      .sh-pill-close:hover { background: #F1F5F9; color: #0F172A; }
      html[data-theme="dark"] .sh-pill-close { color: #94A3B8; }
      html[data-theme="dark"] .sh-pill-close:hover { background: rgba(148, 163, 184, .18); color: #F8FAFC; }

      @media (max-width: 640px) {
        #shLivePill { left: 10px; max-width: calc(100vw - 20px); flex-wrap: wrap; border-radius: 14px; }
        .sh-pill-title { max-width: 140px; }
      }

      /* Collapsed state: sleek single time chip anchored at bottom-left */
      #shLivePill.is-collapsed {
        left: 16px;
        right: auto;
        bottom: calc(var(--pkfb-h, 36px) + 12px);
        padding: .34rem .62rem;
        gap: .36rem;
        cursor: pointer;
        max-width: none;
        flex-wrap: nowrap;
        border-radius: 999px;
      }
      #shLivePill.is-collapsed .sh-pill-role,
      #shLivePill.is-collapsed .sh-pill-title,
      #shLivePill.is-collapsed .sh-pill-cloud,
      #shLivePill.is-collapsed .sh-pill-save,
      #shLivePill.is-collapsed .sh-pill-close {
        display: none !important;
      }
      #shLivePill.is-collapsed .sh-pill-timer {
        padding: 0;
        font-size: .74rem;
        color: #0F172A;
      }
      html[data-theme="dark"] #shLivePill.is-collapsed .sh-pill-timer {
        color: #F8FAFC;
      }
      #shLivePill.is-collapsed::before {
        content: "";
        width: 7px;
        height: 7px;
        border-radius: 50%;
        background: #10B981;
        box-shadow: 0 0 0 3px rgba(16, 185, 129, .2);
        flex-shrink: 0;
      }
      #shLivePill.is-collapsed.is-warn::before {
        background: #F59E0B;
        box-shadow: 0 0 0 3px rgba(245, 158, 11, .25);
      }
      #shLivePill.is-collapsed.is-expired::before {
        background: #EF4444;
        box-shadow: 0 0 0 3px rgba(239, 68, 68, .25);
      }
      #shLivePill.is-collapsed:hover {
        border-color: #1E3A8A;
        box-shadow: 0 12px 30px -8px rgba(30, 58, 138, .28);
      }
      html[data-theme="dark"] #shLivePill.is-collapsed:hover {
        border-color: #60A5FA;
      }
      @media (max-width: 640px) {
        #shLivePill.is-collapsed {
          left: 10px;
          right: auto;
          bottom: calc(var(--pkfb-h, 36px) + 10px);
        }
      }
    `;
    document.head.appendChild(st);
  }

  function getHomeUrl() {
    return `${window.location.origin}${window.location.pathname}`;
  }

  function removeShareSessionStorage(id) {
    if (!id) return;
    try { localStorage.removeItem(`examBuilder_share_session_${id}`); } catch {}
    try { sessionStorage.removeItem(`pokelab_sh_pill_col_${id}`); } catch {}
  }

  function readCachedShareDraft(id) {
    if (!id) return null;
    try {
      const raw = localStorage.getItem(`examBuilder_share_session_${id}`);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      const first = parsed && Array.isArray(parsed.folders) ? parsed.folders[0] : null;
      if (first && Array.isArray(first.problems) && first.problems.length) {
        return {
          title: first.name || 'Đề chia sẻ',
          count: first.problems.length,
          folderData: first,
        };
      }
    } catch {}
    return null;
  }

  function captureLiveShareSnapshot(fallbackTitle) {
    try {
      if (typeof window.__exportShareFolder === 'function') {
        const snap = window.__exportShareFolder('folder');
        if (snap && snap.folderData && Array.isArray(snap.folderData.problems) && snap.folderData.problems.length) {
          return {
            title: snap.title || snap.folderData.name || fallbackTitle || 'Đề chia sẻ',
            count: snap.folderData.problems.length,
            folderData: snap.folderData,
          };
        }
      }
    } catch {}
    return readCachedShareDraft(shareId);
  }

  function copyFolderToMainHome(folderData, title) {
    if (!folderData || !Array.isArray(folderData.problems) || !folderData.problems.length) {
      throw new Error('Không có dữ liệu bài thi hợp lệ để sao chép.');
    }
    let main = { folders: [], activeFolderIdx: 0 };
    try {
      const raw = localStorage.getItem(MAIN_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && Array.isArray(parsed.folders)) main = parsed;
      }
    } catch {}

    const baseName = String(folderData.name || title || 'Đề chia sẻ').trim() || 'Đề chia sẻ';
    const copiedName = /\(Bản sao\)$/i.test(baseName) ? baseName : `${baseName} (Bản sao)`;
    const copiedFolder = {
      id: `local_copy_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      name: copiedName,
      examMeta: folderData.examMeta ? JSON.parse(JSON.stringify(folderData.examMeta)) : {},
      activeProblemIdx: Math.min(
        Math.max(0, Number(folderData.activeProblemIdx) || 0),
        folderData.problems.length - 1,
      ),
      problems: JSON.parse(JSON.stringify(folderData.problems)),
    };

    main.folders.unshift(copiedFolder);
    main.activeFolderIdx = 0;
    localStorage.setItem(MAIN_STORAGE_KEY, JSON.stringify(main));
    return copiedName;
  }

  function downloadSnapshotJson(snapshot) {
    try {
      const payload = JSON.stringify({
        version: 2,
        exportedAt: new Date().toISOString(),
        title: snapshot.title,
        folderData: snapshot.folderData,
      }, null, 2);
      const blob = new Blob([payload], { type: 'application/json;charset=utf-8' });
      const u = URL.createObjectURL(blob);
      const a = document.createElement('a');
      const slug = String(snapshot.title || 'de_chia_se').replace(/[^\w-]+/g, '_').slice(0, 36);
      a.href = u;
      a.download = `${slug}_backup.json`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(u), 2000);
    } catch {}
  }

  let expiredModalShown = false;
  function showExpiredModal({ title, reason, snapshot }) {
    if (expiredModalShown) return;
    expiredModalShown = true;

    const existingPill = document.getElementById('shLivePill');
    if (existingPill) existingPill.remove();

    if (!document.getElementById('shExpiredModalCss')) {
      const st = document.createElement('style');
      st.id = 'shExpiredModalCss';
      st.textContent = `
        #shExpBackdrop {
          position: fixed;
          inset: 0;
          z-index: 9900;
          background: rgba(15, 23, 42, .62);
          backdrop-filter: blur(8px);
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 20px 16px;
          animation: shExpFade .18s ease-out;
          font-family: 'Be Vietnam Pro', 'Fira Sans', system-ui, sans-serif;
        }
        @keyframes shExpFade { from { opacity: 0; } to { opacity: 1; } }
        @keyframes shExpPop { from { opacity: 0; transform: translateY(8px) scale(.97); } to { opacity: 1; transform: translateY(0) scale(1); } }
        .sh-exp-card {
          width: min(460px, 95vw);
          background: #FFFFFF;
          color: #0F172A;
          border: 1px solid #CBD5E1;
          border-top: 3px solid #D97706;
          border-radius: 14px;
          padding: 1.35rem 1.35rem 1.15rem;
          box-shadow: 0 28px 70px -18px rgba(15, 23, 42, .45);
          animation: shExpPop .2s cubic-bezier(.22, 1, .36, 1);
          display: flex;
          flex-direction: column;
          gap: .85rem;
        }
        html[data-theme="dark"] .sh-exp-card {
          background: #0F172A;
          color: #F1F5F9;
          border-color: rgba(148, 163, 184, .28);
          border-top-color: #F59E0B;
          box-shadow: 0 32px 80px -18px rgba(0, 0, 0, .85);
        }
        .sh-exp-head {
          display: flex;
          align-items: flex-start;
          gap: .78rem;
        }
        .sh-exp-ico {
          width: 40px;
          height: 40px;
          border-radius: 11px;
          background: #FEF3C7;
          color: #B45309;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          font-size: 1.05rem;
          flex-shrink: 0;
        }
        html[data-theme="dark"] .sh-exp-ico {
          background: rgba(245, 158, 11, .2);
          color: #FCD34D;
        }
        .sh-exp-title {
          font-size: 1rem;
          font-weight: 800;
          line-height: 1.25;
          color: #0F172A;
        }
        html[data-theme="dark"] .sh-exp-title { color: #F8FAFC; }
        .sh-exp-sub {
          font-size: .78rem;
          color: #475569;
          line-height: 1.48;
          margin-top: .22rem;
        }
        html[data-theme="dark"] .sh-exp-sub { color: #CBD5E1; }
        .sh-exp-meta {
          display: flex;
          align-items: center;
          gap: .5rem;
          flex-wrap: wrap;
          padding: .62rem .78rem;
          border-radius: 10px;
          background: #F8FAFC;
          border: 1px solid #E2E8F0;
          font-size: .76rem;
          color: #334155;
        }
        html[data-theme="dark"] .sh-exp-meta {
          background: #0B1224;
          border-color: rgba(148, 163, 184, .2);
          color: #E2E8F0;
        }
        .sh-exp-note {
          font-size: .73rem;
          color: #526071;
          line-height: 1.42;
          display: flex;
          align-items: flex-start;
          gap: .4rem;
        }
        .sh-exp-note i { margin-top: 2px; color: #1E3A8A; flex-shrink: 0; }
        html[data-theme="dark"] .sh-exp-note { color: #94A3B8; }
        html[data-theme="dark"] .sh-exp-note i { color: #60A5FA; }
        .sh-exp-err {
          font-size: .73rem;
          font-weight: 600;
          padding: .5rem .7rem;
          border-radius: 8px;
          background: #FEF2F2;
          border: 1px solid #FECACA;
          color: #991B1B;
        }
        html[data-theme="dark"] .sh-exp-err {
          background: rgba(239, 68, 68, .15);
          border-color: rgba(248, 113, 113, .45);
          color: #FECACA;
        }
        .sh-exp-actions {
          display: flex;
          align-items: center;
          justify-content: flex-end;
          gap: .5rem;
          flex-wrap: wrap;
          padding-top: .2rem;
        }
        .sh-exp-btn {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: .38rem;
          padding: .5rem .9rem;
          border-radius: 9px;
          border: 1px solid #CBD5E1;
          background: #FFFFFF;
          color: #1E293B;
          font-size: .78rem;
          font-weight: 700;
          cursor: pointer;
          white-space: nowrap;
          transition: background .14s ease, border-color .14s ease, color .14s ease;
        }
        .sh-exp-btn:hover { background: #F1F5F9; border-color: #94A3B8; }
        .sh-exp-btn.primary {
          background: #1E3A8A;
          border-color: #1E3A8A;
          color: #FFFFFF;
        }
        .sh-exp-btn.primary:hover { background: #1E40AF; border-color: #1E40AF; }
        html[data-theme="dark"] .sh-exp-btn {
          background: #1E293B;
          border-color: rgba(148, 163, 184, .28);
          color: #E2E8F0;
        }
        html[data-theme="dark"] .sh-exp-btn:hover { background: #273549; }
        html[data-theme="dark"] .sh-exp-btn.primary {
          background: #2563EB;
          border-color: #3B82F6;
          color: #FFFFFF;
        }
        html[data-theme="dark"] .sh-exp-btn.primary:hover { background: #3B82F6; }
        .sh-exp-btn:disabled { opacity: .6; cursor: not-allowed; }
      `;
      document.head.appendChild(st);
    }

    const bd = document.createElement('div');
    bd.id = 'shExpBackdrop';
    bd.className = 'no-print';
    bd.setAttribute('role', 'dialog');
    bd.setAttribute('aria-modal', 'true');

    const safeName = String((snapshot && snapshot.title) || title || 'Đề chia sẻ').replace(/[<>&"]/g, '');
    const hasSnap = Boolean(snapshot && snapshot.folderData && Array.isArray(snapshot.folderData.problems) && snapshot.folderData.problems.length);
    const safeReason = String(reason || (hasSnap
      ? 'Thời hạn truy cập liên kết đã kết thúc và bộ test tạm liên quan đã được dọn tự động.'
      : 'Liên kết này đã hết hạn hoặc không còn tồn tại trên máy chủ.')).replace(/[<>&"]/g, '');

    bd.innerHTML = `
      <div class="sh-exp-card">
        <div class="sh-exp-head">
          <span class="sh-exp-ico"><i class="fa-solid ${hasSnap ? 'fa-clock' : 'fa-lock'}"></i></span>
          <div>
            <div class="sh-exp-title">Liên kết chia sẻ đã hết hạn</div>
            <div class="sh-exp-sub">${safeReason}</div>
          </div>
        </div>
        ${hasSnap ? `
          <div class="sh-exp-meta">
            <i class="fa-regular fa-folder-open" style="color:#1E3A8A"></i>
            <b style="flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${safeName}</b>
            <span style="font-weight:700;opacity:.8">${snapshot.count} bài</span>
          </div>
          <div class="sh-exp-note">
            <i class="fa-solid fa-circle-info"></i>
            <span>Bạn có muốn sao chép toàn bộ đề này (kèm cấu hình bìa, LaTeX, ảnh &amp; lời giải) về <b>Trang chủ cá nhân</b> không? Dữ liệu cũ của bạn sẽ <b>không bị ghi đè</b>.</span>
          </div>
        ` : `
          <div class="sh-exp-note">
            <i class="fa-solid fa-arrow-left"></i>
            <span>Tự động quay về Trang chủ cá nhân sau <b id="shExpCnt">5</b> giây.</span>
          </div>
        `}
        <div id="shExpErr" style="display:none" class="sh-exp-err"></div>
        <div class="sh-exp-actions">
          ${hasSnap ? `
            <button type="button" class="sh-exp-btn" id="shExpHomeBtn">Về Trang chủ</button>
            <button type="button" class="sh-exp-btn primary" id="shExpCopyBtn"><i class="fa-solid fa-copy"></i> Sao chép về Trang chủ</button>
          ` : `
            <button type="button" class="sh-exp-btn primary" id="shExpHomeBtn"><i class="fa-solid fa-house"></i> Về Trang chủ ngay</button>
          `}
        </div>
      </div>
    `;
    document.body.appendChild(bd);

    let autoTimer = null;
    const goHome = () => {
      if (autoTimer) { clearInterval(autoTimer); autoTimer = null; }
      removeShareSessionStorage(shareId);
      window.location.replace(getHomeUrl());
    };

    const homeBtn = bd.querySelector('#shExpHomeBtn');
    if (homeBtn) homeBtn.onclick = goHome;

    if (!hasSnap) {
      let leftSec = 5;
      const cntEl = bd.querySelector('#shExpCnt');
      autoTimer = setInterval(() => {
        leftSec--;
        if (cntEl) cntEl.textContent = String(Math.max(0, leftSec));
        if (leftSec <= 0) goHome();
      }, 1000);
      return;
    }

    const copyBtn = bd.querySelector('#shExpCopyBtn');
    const errEl = bd.querySelector('#shExpErr');
    copyBtn.onclick = () => {
      copyBtn.disabled = true;
      copyBtn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Đang sao chép…';
      errEl.style.display = 'none';
      try {
        const copiedName = copyFolderToMainHome(snapshot.folderData, snapshot.title);
        try {
          sessionStorage.setItem(COPIED_TOAST_KEY, `Đã sao chép "${copiedName}" về Trang chủ cá nhân của bạn!`);
        } catch {}
        goHome();
      } catch (err) {
        copyBtn.disabled = false;
        copyBtn.innerHTML = '<i class="fa-solid fa-download"></i> Tải file .JSON dự phòng';
        errEl.style.display = 'block';
        errEl.textContent = `Không đủ dung lượng trình duyệt để lưu trực tiếp (${err && err.message ? err.message : err}). Hãy tải file .JSON dự phòng trước khi về Trang chủ.`;
        copyBtn.onclick = () => {
          downloadSnapshotJson(snapshot);
          copyBtn.innerHTML = '<i class="fa-solid fa-check"></i> Đã tải .JSON';
        };
      }
    };
  }

  function mountPill(meta) {
    ensurePillCss();
    let pill = document.getElementById('shLivePill');
    if (pill) pill.remove();

    pill = document.createElement('div');
    pill.id = 'shLivePill';
    pill.className = 'no-print';

    const canSave = meta.isOwner || meta.allowEdit;
    const hasCloudTest = Boolean(meta.testBundle && (meta.testBundle.mode === 'supabase' || meta.testBundle.mode === 'gdrive'));
    const roleCls = meta.isOwner ? 'is-owner' : (meta.allowEdit ? '' : 'is-ro');
    const roleIco = meta.isOwner ? 'fa-crown' : (meta.allowEdit ? 'fa-pen' : 'fa-eye');
    const roleTxt = meta.isOwner ? 'Chủ đề' : (meta.allowEdit ? 'Có thể sửa' : 'Chỉ xem');
    const safeTitle = String(meta.title || '').replace(/[<>&"]/g, '');
    const COLLAPSE_KEY = `pokelab_sh_pill_col_${shareId}`;

    pill.innerHTML =
      `<span class="sh-pill-role ${roleCls}"><i class="fa-solid ${roleIco}"></i> ${roleTxt}</span>` +
      (safeTitle ? `<span class="sh-pill-title" title="${safeTitle}">${safeTitle}</span>` : '') +
      `<span id="shPillCloud" class="sh-pill-cloud" style="display:${hasCloudTest ? 'inline-flex' : 'none'}"><i class="fa-solid fa-cloud-arrow-down fa-fade"></i> Đang tải test…</span>` +
      `<span id="shPillTimer" class="sh-pill-timer"><i class="fa-regular fa-clock"></i> …</span>` +
      (canSave ? '<button type="button" id="shPillSave" class="sh-pill-save"><i class="fa-solid fa-floppy-disk"></i> Lưu lên link</button>' : '') +
      '<button type="button" id="shPillClose" class="sh-pill-close" title="Thu gọn về ô thời gian góc trái" aria-label="Thu gọn"><i class="fa-solid fa-compress"></i></button>';

    const setCollapsed = (col) => {
      pill.classList.toggle('is-collapsed', col);
      pill.title = col ? 'Bấm để mở rộng thanh trạng thái chia sẻ' : '';
      try {
        if (col) sessionStorage.setItem(COLLAPSE_KEY, '1');
        else sessionStorage.removeItem(COLLAPSE_KEY);
      } catch {}
    };
    try {
      if (sessionStorage.getItem(COLLAPSE_KEY) === '1') setCollapsed(true);
    } catch {}

    document.body.appendChild(pill);

    const timerEl = pill.querySelector('#shPillTimer');
    let expiredHandled = false;
    function tick() {
      const left = Math.max(0, Math.floor((meta.expiresAt - Date.now()) / 1000));
      pill.classList.toggle('is-warn', left > 0 && left <= 300);
      pill.classList.toggle('is-expired', left <= 0);
      if (left <= 0) {
        timerEl.innerHTML = '<i class="fa-solid fa-lock"></i> Hết hạn';
        if (!expiredHandled) {
          expiredHandled = true;
          clearInterval(timerInt);
          if (saveBtn) { saveBtn.disabled = true; saveBtn.style.opacity = '.5'; }
          const snap = captureLiveShareSnapshot(meta.title);
          window.__activeShareSession = null;
          purgeLocalTestsForShare(shareId);
          showExpiredModal({ title: meta.title, snapshot: snap });
        }
        return;
      }
      const h = String(Math.floor(left / 3600)).padStart(2, '0');
      const m = String(Math.floor((left % 3600) / 60)).padStart(2, '0');
      const s = String(left % 60).padStart(2, '0');
      timerEl.innerHTML = `<i class="fa-regular fa-clock"></i> ${h}:${m}:${s}`;
    }
    tick();
    const timerInt = setInterval(tick, 1000);

    pill.querySelector('#shPillClose').onclick = (e) => {
      e.stopPropagation();
      setCollapsed(true);
    };
    pill.onclick = () => {
      if (pill.classList.contains('is-collapsed')) setCollapsed(false);
    };

    const saveBtn = pill.querySelector('#shPillSave');
    if (saveBtn) {
      saveBtn.onclick = async () => {
        if (typeof window.__exportShareFolder !== 'function') return;
        saveBtn.disabled = true;
        saveBtn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Đang lưu…';
        try {
          const exported = window.__exportShareFolder('folder');
          const r = await fetch(`${apiBase}/api/share/${encodeURIComponent(shareId)}/update`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              ownerToken,
              title: exported.title,
              folderData: exported.folderData,
            }),
          });
          const data = await r.json().catch(() => null);
          if (r.status === 404) {
            clearInterval(timerInt);
            window.__activeShareSession = null;
            purgeLocalTestsForShare(shareId);
            showExpiredModal({
              title: meta.title,
              reason: (data && data.error) || 'Chủ đề đã xóa hoặc liên kết vừa hết hạn.',
              snapshot: captureLiveShareSnapshot(meta.title),
            });
            return;
          }
          if (!r.ok || !data || !data.ok) {
            throw new Error((data && data.error) || `HTTP ${r.status}`);
          }
          saveBtn.innerHTML = '<i class="fa-solid fa-circle-check"></i> Đã lưu!';
          setTimeout(() => {
            saveBtn.innerHTML = '<i class="fa-solid fa-floppy-disk"></i> Lưu lên link';
          }, 1800);
        } catch (err) {
          alert('Không lưu được lên link chia sẻ: ' + (err && err.message ? err.message : err));
          saveBtn.innerHTML = '<i class="fa-solid fa-floppy-disk"></i> Lưu lên link';
        } finally {
          saveBtn.disabled = false;
        }
      };
    }
  }

  async function syncCloudTestsToLocal(testBundle, folderData, expAt) {
    const badge = document.getElementById('shPillCloud');
    const setBadge = (html, stateCls) => {
      if (!badge) return;
      badge.style.display = 'inline-flex';
      badge.className = `sh-pill-cloud${stateCls ? ' ' + stateCls : ''}`;
      badge.innerHTML = html;
    };
    if (!testBundle || (testBundle.mode !== 'supabase' && testBundle.mode !== 'gdrive')) return;

    // Wait briefly if deferred scripts are still finishing mount
    for (let i = 0; i < 20; i++) {
      if (window.PokeTestRelay && window.__examExport && typeof window.__examExport.unpackZipBlobForPreview === 'function') break;
      await new Promise((r) => setTimeout(r, 120));
    }
    const relay = window.PokeTestRelay;
    const kit = window.__examExport;
    if (!relay || !kit || typeof kit.unpackZipBlobForPreview !== 'function') {
      setBadge('<i class="fa-solid fa-cloud"></i> Sẵn sàng trên Cloud', 'is-warn');
      return;
    }

    try {
      const dl = await relay.receiveTestBundle({
        shareId,
        testBundle,
        onProgress: (_msg, pct) => {
          setBadge(`<i class="fa-solid fa-cloud-arrow-down fa-fade"></i> Tải test ${typeof pct === 'number' ? pct + '%' : '…'}`);
        },
      });
      const files = await kit.unpackZipBlobForPreview(dl.blob);
      const td = new TextDecoder('utf-8');
      const groups = new Map();
      const normCode = (v) => String(v || '').trim().replace(/^\d+_/, '').replace(/[^A-Za-z0-9_-]/g, '').toUpperCase();
      const getGroup = (code) => {
        const key = normCode(code) || 'PROB';
        if (!groups.has(key)) {
          groups.set(key, {
            problemCode: key,
            testsMap: new Map(),
            solutionCode: '',
            solutionLang: 'cpp',
            genPy: '',
            extraCodeFiles: [],
          });
        }
        return groups.get(key);
      };

      files.forEach((f) => {
        const path = String(f.name || '').replace(/\\/g, '/').replace(/^\/+/, '');
        if (!path) return;
        const slashIdx = path.indexOf('/');
        const topCode = slashIdx > 0 ? path.slice(0, slashIdx) : (dl.problemCode || 'PROB');
        const rest = slashIdx > 0 ? path.slice(slashIdx + 1) : path;
        const g = getGroup(topCode);
        const text = td.decode(f.data);

        const mTest = rest.match(/^tests\/TEST(\d+)\/([^/]+)\.(INP|OUT)$/i);
        if (mTest) {
          const num = parseInt(mTest[1], 10);
          const kind = mTest[3].toUpperCase();
          if (!g.testsMap.has(num)) g.testsMap.set(num, { input: '', output: null });
          const rec = g.testsMap.get(num);
          if (kind === 'INP') rec.input = text;
          else rec.output = text;
          return;
        }
        const mSol = rest.match(/^solve\.(cpp|py|js)$/i);
        if (mSol) {
          g.solutionCode = text;
          g.solutionLang = mSol[1].toLowerCase();
          return;
        }
        if (/^gen\.py$/i.test(rest)) {
          g.genPy = text;
          return;
        }
        g.extraCodeFiles.push({ path: `source/${rest}`, content: text });
      });

      const probs = (folderData && Array.isArray(folderData.problems)) ? folderData.problems : [];
      const folderName = (folderData && folderData.name) || '';
      const probByCode = new Map();
      probs.forEach((p, idx) => {
        const meta = (p && p.state && p.state.meta) || {};
        const fileRaw = String(meta['f-file'] || '').trim();
        const fileBase = fileRaw ? fileRaw.split('.')[0] : '';
        const c = normCode(meta['f-code'] || fileBase || (p && p.name) || '');
        if (c) probByCode.set(c, { title: String(meta['f-title'] || (p && p.name) || '').trim(), pi: idx });
      });

      let savedCount = 0;
      let totalTests = 0;
      for (const g of groups.values()) {
        const sortedNums = Array.from(g.testsMap.keys()).sort((a, b) => a - b);
        const tests = sortedNums.map((n) => g.testsMap.get(n));
        if (!tests.length) continue;
        let sizeBytes = 0;
        tests.forEach((t) => { sizeBytes += (t.input ? t.input.length : 0) + (t.output ? t.output.length : 0); });
        const matchedProb = probByCode.get(g.problemCode) || null;
        await relay.saveLocalTestBundle({
          key: `SHARE:${shareId}:${g.problemCode}`,
          cloudBundleId: testBundle.bundleId || '',
          problemCode: g.problemCode,
          folderName,
          title: matchedProb ? matchedProb.title : '',
          shareId,
          cloudMode: testBundle.mode,
          expiresAt: expAt,
          testCount: tests.length,
          sizeBytes,
          tests,
          solutionCode: g.solutionCode,
          solutionLang: g.solutionLang,
          genPy: g.genPy,
          extraCodeFiles: g.extraCodeFiles,
        });
        savedCount++;
        totalTests += tests.length;
      }

      if (totalTests > 0) {
        const srcName = testBundle.mode === 'gdrive' ? 'Google Drive' : 'Supabase';
        setBadge(`<i class="fa-solid fa-circle-check"></i> ${totalTests} test`, 'is-ok');
        toastNotify(`Đã tự động đồng bộ ${totalTests} test (${savedCount} bài) từ ${srcName} — sẵn sàng Xuất .ZIP!`, 'ok');
      } else {
        setBadge('<i class="fa-solid fa-cloud"></i> Gói test trống', '');
      }
    } catch (err) {
      setBadge('<i class="fa-solid fa-triangle-exclamation"></i> Lỗi tải test', 'is-err');
      toastNotify('Không tải được bộ test từ Cloud: ' + (err && err.message ? err.message : err), 'warn');
    }
  }

  async function loadSharedExam(attempt) {
    // ALWAYS wait until main app init() has finished (window.__mainInitDone)
    // so init()'s sample problem setup can NEVER overwrite the shared exam!
    if (!window.__mainInitDone || typeof window.__importShareFolder !== 'function') {
      if (attempt < 80) setTimeout(() => loadSharedExam(attempt + 1), 120);
      return;
    }
    try {
      let data = null;
      if (staticHash) {
        const parsed = await decompressHashPayload(staticHash);
        if (!parsed || !parsed.folderData) throw new Error('Dữ liệu link tĩnh bị hỏng hoặc không đầy đủ.');
        data = { ok: true, title: parsed.title || 'Đề chia sẻ tĩnh', folderData: parsed.folderData, isOwner: false, allowEdit: false };
      } else {
        const qs = ownerToken ? `?owner=${encodeURIComponent(ownerToken)}` : '';
        const r = await fetch(`${apiBase}/api/share/${encodeURIComponent(shareId)}${qs}`, { cache: 'no-store' });
        const raw = await r.text();
        try { data = raw ? JSON.parse(raw) : null; } catch { data = null; }
        if (!r.ok || !data || !data.ok) {
          purgeLocalTestsForShare(shareId);
          const draft = readCachedShareDraft(shareId);
          showExpiredModal({
            title: draft ? draft.title : '',
            reason: (data && data.error) || 'Liên kết chia sẻ đã hết hạn hoặc không còn tồn tại.',
            snapshot: draft,
          });
          return;
        }
      }
      const ok = window.__importShareFolder(data.folderData, shareId || 'static');
      if (ok) {
        if (staticHash) {
          toastNotify(`Đã mở link tĩnh: ${data.title || 'Đề chia sẻ'}`, 'ok');
          return;
        }
        const expAt = Number(data.expiresAt) || Date.now() + 3600_000;
        const testBundle = data.testBundle || null;
        window.__activeShareSession = {
          shareId,
          ownerToken,
          allowEdit: Boolean(data.allowEdit),
          isOwner: Boolean(data.isOwner),
          expiresAt: expAt,
          testBundle,
        };
        try {
          window.dispatchEvent(new CustomEvent('pokelab:share-session-ready', { detail: window.__activeShareSession }));
        } catch {}
        registerShareTestTtl(shareId, expAt);
        mountPill({
          title: data.title || '',
          isOwner: Boolean(data.isOwner),
          allowEdit: Boolean(data.allowEdit),
          expiresAt: expAt,
          testBundle,
        });
        if (testBundle && (testBundle.mode === 'supabase' || testBundle.mode === 'gdrive')) {
          syncCloudTestsToLocal(testBundle, data.folderData, expAt);
        }
      }
    } catch (err) {
      toastNotify('Không tải được đề chia sẻ: ' + (err && err.message ? err.message : 'Kiểm tra kết nối mạng.'), 'err');
    }
  }

  // Sweep any previously expired shared tests immediately on load
  sweepExpiredLocalShareTests();

  // Flag immediately so main init() knows a share link is being opened
  window.__shareLinkPending = true;

  if (document.readyState === 'complete') {
    setTimeout(() => loadSharedExam(0), 60);
  } else {
    window.addEventListener('load', () => setTimeout(() => loadSharedExam(0), 80));
  }
})();
