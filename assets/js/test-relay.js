/* =====================================================================
 * PokéLab Hybrid Test Relay (window.PokeTestRelay)
 * - Strategy 1 (Primary): Supabase Storage (free 1 GB, NO Visa card!)
 *   with automatic chunking (45 MB/part -> supports 200 MB+ test ZIPs!)
 *   and auto-deletion when the parent Share Link expires.
 * - Strategy 3 (Automatic Fallback): Direct WebRTC P2P (PeerJS)
 *   automatically activates whenever Supabase is full, unconfigured,
 *   or unreachable — 0 MB server/cloud storage used!
 * - Bonus: Shared IndexedDB cache (`pokelab_test_cache`) so `/` and
 *   `/sinhtest-studio` share test bundles offline on the same browser.
 * ===================================================================== */
(function () {
  'use strict';

  const IDB_NAME = 'pokelab_test_cache';
  const IDB_STORE = 'bundles';
  const P2P_CHUNK_BYTES = 256 * 1024; // 256 KB WebRTC-safe slice
  const PEERJS_CDN = 'https://unpkg.com/peerjs@1.5.4/dist/peerjs.min.js';

  const getApiBase = () => String(window.AI_STUDIO_API_BASE || window.__API_BASE__ || '').trim().replace(/\/+$/, '');

  // ---------- 1) Shared IndexedDB cache (`pokelab_test_cache`) ----------
  function openIdb() {
    return new Promise((resolve, reject) => {
      if (typeof indexedDB === 'undefined') { reject(new Error('IndexedDB không được hỗ trợ.')); return; }
      const req = indexedDB.open(IDB_NAME, 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(IDB_STORE)) {
          db.createObjectStore(IDB_STORE, { keyPath: 'key' });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error || new Error('Không mở được IndexedDB.'));
    });
  }

  async function saveLocalTestBundle(rec) {
    const db = await openIdb();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(IDB_STORE, 'readwrite');
      const key = rec.key || `${String(rec.problemCode || 'PROB').toUpperCase()}`;
      const row = Object.assign({}, rec, {
        key,
        problemCode: String(rec.problemCode || 'PROB').toUpperCase(),
        updatedAt: Date.now(),
        expiresAt: Number(rec.expiresAt) || (Date.now() + 24 * 3600_000),
      });
      tx.objectStore(IDB_STORE).put(row);
      tx.oncomplete = () => { db.close(); resolve(row); };
      tx.onerror = () => { db.close(); reject(tx.error); };
    });
  }

  async function loadLocalTestBundle(keyOrCode) {
    const db = await openIdb();
    return new Promise((resolve) => {
      const tx = db.transaction(IDB_STORE, 'readonly');
      const req = tx.objectStore(IDB_STORE).get(String(keyOrCode || '').toUpperCase());
      req.onsuccess = () => {
        const v = req.result || null;
        db.close();
        if (v && v.expiresAt && v.expiresAt <= Date.now()) {
          deleteLocalTestBundle(v.key).catch(() => {});
          resolve(null);
          return;
        }
        resolve(v);
      };
      req.onerror = () => { db.close(); resolve(null); };
    });
  }

  async function deleteLocalTestBundle(key) {
    const db = await openIdb();
    return new Promise((resolve) => {
      const tx = db.transaction(IDB_STORE, 'readwrite');
      tx.objectStore(IDB_STORE).delete(key);
      tx.oncomplete = () => { db.close(); resolve(true); };
      tx.onerror = () => { db.close(); resolve(false); };
    });
  }

  async function listLocalTestBundles() {
    const db = await openIdb();
    return new Promise((resolve) => {
      const out = [];
      const now = Date.now();
      const tx = db.transaction(IDB_STORE, 'readwrite');
      const req = tx.objectStore(IDB_STORE).openCursor();
      req.onsuccess = (ev) => {
        const cur = ev.target.result;
        if (!cur) return;
        const v = cur.value;
        if (v && v.expiresAt && v.expiresAt <= now) {
          cur.delete();
        } else if (v) {
          out.push(v);
        }
        cur.continue();
      };
      tx.oncomplete = () => { db.close(); resolve(out); };
      tx.onerror = () => { db.close(); resolve(out); };
    });
  }

  // ---------- 2) Capacity Preflight (Supabase -> Google Drive -> P2P) ----------
  async function checkCapacity(sizeBytes) {
    try {
      const r = await fetch(`${getApiBase()}/api/storage/preflight`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sizeBytes: Number(sizeBytes) || 0 }),
      });
      if (!r.ok) return { ok: true, mode: 'p2p', reason: r.status === 404 ? 'api_not_deployed' : `preflight_http_${r.status}` };
      const data = await r.json();
      if (!data || (data.mode !== 'supabase' && data.mode !== 'gdrive')) {
        return Object.assign({ ok: true, mode: 'p2p', reason: 'quota_full' }, data || {});
      }
      return data;
    } catch {
      return { ok: true, mode: 'p2p', reason: 'offline_or_unreachable' };
    }
  }

  async function uploadToGDriveResumable({ shareId, ownerToken, problemCode, blob, filename, onProgress }) {
    const prog = typeof onProgress === 'function' ? onProgress : () => {};
    prog('Đang khởi tạo tải lên Google Drive (15 GB free)…', 10);
    const initRes = await fetch(`${getApiBase()}/api/share/${encodeURIComponent(shareId)}/gdrive-upload`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ownerToken, problemCode, filename, sizeBytes: blob.size }),
    });
    const init = await initRes.json().catch(() => null);
    if (!init || init.mode !== 'gdrive' || !init.uploadUrl) {
      throw new Error((init && init.reason) || 'gdrive_unavailable');
    }

    // Upload directly browser -> Google Drive (supports 200 MB+ with real progress via XHR)
    const fileId = await new Promise((resolve, reject) => {
      const xhr = new XMLHttpRequest();
      xhr.open('PUT', init.uploadUrl, true);
      xhr.setRequestHeader('Content-Type', 'application/zip');
      xhr.upload.onprogress = (ev) => {
        if (ev.lengthComputable) {
          const pct = Math.min(94, Math.round(12 + (ev.loaded / ev.total) * 82));
          prog(`Đang tải lên Google Drive… ${pct}%`, pct);
        }
      };
      xhr.onload = () => {
        if (xhr.status >= 200 && xhr.status < 300) {
          try {
            const j = JSON.parse(xhr.responseText || '{}');
            if (j.id) resolve(j.id);
            else reject(new Error('Google Drive không trả về file id.'));
          } catch (e) {
            reject(e);
          }
        } else {
          reject(new Error(`Google Drive PUT HTTP ${xhr.status}`));
        }
      };
      xhr.onerror = () => reject(new Error('Lỗi mạng khi tải lên Google Drive (CORS hoặc mất kết nối).'));
      xhr.send(blob);
    });

    const commitRes = await fetch(`${getApiBase()}/api/share/${encodeURIComponent(shareId)}/gdrive-commit`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ownerToken, fileId, problemCode, filename, sizeBytes: blob.size }),
    });
    const committed = await commitRes.json().catch(() => null);
    if (!commitRes.ok || !committed || !committed.ok) {
      throw new Error((committed && committed.error) || 'Không gắn được file Google Drive vào link Share.');
    }
    prog('Đã lưu bộ test lên Google Drive (tự xóa khi link hết hạn)!', 100);
    return committed;
  }

  // ---------- 3) Lazy-load PeerJS for WebRTC P2P Fallback ----------
  let peerJsPromise = null;
  function loadPeerJs() {
    if (window.Peer) return Promise.resolve(window.Peer);
    if (peerJsPromise) return peerJsPromise;
    peerJsPromise = new Promise((resolve, reject) => {
      const s = document.createElement('script');
      s.src = PEERJS_CDN;
      s.crossOrigin = 'anonymous';
      s.onload = () => (window.Peer ? resolve(window.Peer) : reject(new Error('PeerJS không khởi tạo được.')));
      s.onerror = () => { peerJsPromise = null; reject(new Error('Không tải được thư viện WebRTC P2P.')); };
      document.head.appendChild(s);
    });
    return peerJsPromise;
  }

  const activePeers = new Map();
  function stopP2PSender(peerId) {
    const p = activePeers.get(peerId);
    if (p) {
      try { p.destroy(); } catch {}
      activePeers.delete(peerId);
    }
  }

  async function startP2PSender({ blob, filename, problemCode, shareId, expiresAt, onProgress }) {
    const Peer = await loadPeerJs();
    const rand = Math.random().toString(36).slice(2, 8);
    const peerId = `pkl-${String(shareId || 'tmp').replace(/[^a-zA-Z0-9]/g, '')}-${rand}`;
    const peer = new Peer(peerId, { debug: 0 });
    activePeers.set(peerId, peer);

    // Auto-destroy sender when the share link expires
    if (expiresAt && expiresAt > Date.now()) {
      const to = setTimeout(() => stopP2PSender(peerId), Math.min(24 * 3600_000, expiresAt - Date.now()));
      peer.on('close', () => clearTimeout(to));
    }

    await new Promise((resolve, reject) => {
      peer.on('open', () => resolve(peerId));
      peer.on('error', reject);
    });

    peer.on('connection', (conn) => {
      conn.on('open', async () => {
        try {
          const total = blob.size;
          conn.send({ type: 'meta', filename, problemCode, sizeBytes: total, chunkSize: P2P_CHUNK_BYTES });
          let offset = 0;
          let sent = 0;
          while (offset < total) {
            const slice = blob.slice(offset, offset + P2P_CHUNK_BYTES);
            const buf = await slice.arrayBuffer();
            conn.send({ type: 'chunk', offset, buf });
            offset += slice.size;
            sent += slice.size;
            if (onProgress) onProgress(`Đang gửi P2P trực tiếp… ${Math.round((sent / Math.max(1, total)) * 100)}%`, Math.round((sent / Math.max(1, total)) * 100));
            // Brief yield so browser UI stays smooth during 200 MB transfers
            if (sent % (P2P_CHUNK_BYTES * 8) === 0) await new Promise((r) => setTimeout(r, 8));
          }
          conn.send({ type: 'done' });
          if (onProgress) onProgress('Đã gửi xong bộ test qua P2P!', 100);
        } catch (err) {
          try { conn.send({ type: 'error', message: err.message || String(err) }); } catch {}
        }
      });
    });

    return {
      mode: 'p2p',
      peerId,
      filename,
      problemCode,
      sizeBytes: blob.size,
      stop: () => stopP2PSender(peerId),
    };
  }

  async function receiveP2PBundle({ peerId, onProgress }) {
    const Peer = await loadPeerJs();
    const peer = new Peer({ debug: 0 });
    return new Promise((resolve, reject) => {
      const chunks = [];
      let meta = null;
      let received = 0;

      const fail = (err) => {
        try { peer.destroy(); } catch {}
        reject(err instanceof Error ? err : new Error(String(err)));
      };
      peer.on('error', fail);
      peer.on('open', () => {
        const conn = peer.connect(peerId, { reliable: true });
        conn.on('error', fail);
        conn.on('data', (msg) => {
          if (!msg || typeof msg !== 'object') return;
          if (msg.type === 'meta') {
            meta = msg;
            if (onProgress) onProgress(`Đang nhận P2P ${msg.filename}…`, 2);
          } else if (msg.type === 'chunk') {
            chunks.push(msg.buf);
            received += msg.buf.byteLength || 0;
            const total = (meta && meta.sizeBytes) || 1;
            const pct = Math.min(99, Math.round((received / total) * 100));
            if (onProgress) onProgress(`Đang nhận P2P… ${pct}%`, pct);
          } else if (msg.type === 'done') {
            const blob = new Blob(chunks, { type: 'application/zip' });
            try { peer.destroy(); } catch {}
            if (onProgress) onProgress('Đã nhận đủ bộ test qua P2P!', 100);
            resolve({ blob, filename: (meta && meta.filename) || 'tests.zip', problemCode: (meta && meta.problemCode) || 'TESTS' });
          } else if (msg.type === 'error') {
            fail(new Error(msg.message || 'Lỗi truyền P2P.'));
          }
        });
      });
    });
  }

  // Generate or preserve a stable shared Cloud bundle ID so multiple share links reuse ONE Supabase object!
  function getOrCreateBundleId(problemCode, existingId) {
    const cleanExisting = String(existingId || '').trim().replace(/[^A-Za-z0-9_-]/g, '').slice(0, 64);
    if (cleanExisting && cleanExisting.length >= 6) return cleanExisting;
    const code = String(problemCode || 'PROB').trim().replace(/[^A-Za-z0-9_-]/g, '').toUpperCase().slice(0, 24) || 'PROB';
    const rand = Math.random().toString(36).slice(2, 10);
    return `${code}-${rand}`;
  }

  // ---------- 4) Unified Send: Reuse shared bundle -> Supabase -> GDrive -> Auto P2P fallback! ----------
  async function sendTestBundle({ shareId, ownerToken, problemCode, bundleId, forceUpload, blob, filename, expiresAt, onProgress }) {
    const prog = typeof onProgress === 'function' ? onProgress : () => {};
    if (!(blob instanceof Blob)) throw new Error('Dữ liệu bộ test không phải Blob hợp lệ.');

    const resolvedBundleId = getOrCreateBundleId(problemCode, bundleId);

    // Fast path: if this exact cloud bundle already exists on Supabase & caller didn't force an overwrite,
    // link the new Share URL directly to it (0 KB re-uploaded, reference-counted auto-delete!)
    if (shareId && bundleId && !forceUpload) {
      try {
        prog('Đang kiểm tra bộ test dùng chung trên Supabase…', 8);
        const linkRes = await fetch(`${getApiBase()}/api/share/${encodeURIComponent(shareId)}/cloud-link`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ ownerToken, bundleId: resolvedBundleId }),
        });
        const linked = await linkRes.json().catch(() => null);
        if (linkRes.ok && linked && linked.ok && linked.reused) {
          prog('Đã dùng chung bộ test trên Supabase (0 KB tải lại)!', 100);
          return {
            mode: 'supabase',
            reused: true,
            shareId,
            bundleId: linked.bundleId || resolvedBundleId,
            problemCode: linked.problemCode || problemCode,
            filename: linked.filename || filename,
            sizeBytes: linked.sizeBytes || blob.size,
            chunkCount: linked.chunkCount || 1,
            expiresAt: linked.expiresAt || expiresAt,
          };
        }
      } catch {}
    }

    prog('Đang kiểm tra dung lượng Supabase Storage…', 5);
    const cap = await checkCapacity(blob.size);

    let lastCloudErr = '';
    if (cap.mode === 'supabase' && shareId) {
      try {
        const initRes = await fetch(`${getApiBase()}/api/share/${encodeURIComponent(shareId)}/cloud-upload`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            ownerToken,
            problemCode,
            bundleId: resolvedBundleId,
            filename,
            sizeBytes: blob.size,
          }),
        });
        const init = await initRes.json().catch(() => null);
        if (!initRes.ok) {
          lastCloudErr = `cloud-upload HTTP ${initRes.status}`;
        } else if (init && init.mode === 'supabase' && Array.isArray(init.uploadUrls) && init.uploadUrls.length) {
          const chunkSize = Number(init.chunkBytes) || 45_000_000;
          const totalParts = init.uploadUrls.length;
          for (let i = 0; i < totalParts; i++) {
            const slice = blob.slice(i * chunkSize, (i + 1) * chunkSize);
            const pct = Math.round(10 + (i / totalParts) * 85);
            prog(`Đang tải mảnh ${i + 1}/${totalParts} lên Supabase…`, pct);
            const putRes = await fetch(init.uploadUrls[i], {
              method: 'PUT',
              headers: {
                'Content-Type': 'application/octet-stream',
                'x-upsert': 'true',
              },
              body: slice,
            });
            if (!putRes.ok) {
              const eTxt = await putRes.text().catch(() => '');
              throw new Error(`Supabase PUT HTTP ${putRes.status} ${eTxt.slice(0, 80)}`);
            }
          }
          prog('Đã lưu bộ test lên Supabase (tự xóa khi link hết hạn)!', 100);
          return {
            mode: 'supabase',
            reused: false,
            shareId,
            bundleId: init.bundleId || resolvedBundleId,
            problemCode,
            filename,
            sizeBytes: blob.size,
            chunkCount: totalParts,
            expiresAt: init.expiresAt,
          };
        } else if (init && init.reason) {
          lastCloudErr = init.detail ? `${init.reason}: ${init.detail}` : init.reason;
        }
      } catch (err) {
        lastCloudErr = err instanceof Error ? err.message : String(err);
        console.warn('[PokeTestRelay] Supabase upload failed, falling back:', lastCloudErr);
      }
    }

    // Fallback #1: Google Drive (15 GB free, NO Visa!)
    if ((cap.mode === 'gdrive' || cap.mode === 'supabase') && shareId) {
      try {
        if (cap.mode === 'supabase') {
          prog('Supabase lỗi hoặc đầy — tự chuyển sang Google Drive…', 12);
        }
        return await uploadToGDriveResumable({ shareId, ownerToken, problemCode, blob, filename, onProgress: prog });
      } catch (err) {
        console.warn('[PokeTestRelay] GDrive fallback failed:', err instanceof Error ? err.message : String(err));
      }
    }

    // Fallback #2: WebRTC P2P (0 MB cloud storage!) — show exact reason!
    const reasonTextMap = {
      quota_full: 'Supabase đã hết chỗ trống — tự chuyển sang P2P trực tiếp!',
      not_configured: 'Backend chưa gắn SUPABASE_URL / KEY — tạm chuyển sang P2P!',
      api_not_deployed: 'Backend chưa cập nhật /api/storage (404) — hãy redeploy server! Tạm chuyển sang P2P.',
      storage_unreachable: 'Không kết nối được Supabase — tạm chuyển sang P2P!',
      offline_or_unreachable: 'Không gọi được backend (offline hoặc chưa bật server) — tạm chuyển sang P2P!',
    };
    const reasonMsg = lastCloudErr
      ? `Lỗi tải Supabase (${lastCloudErr}) — tự chuyển sang P2P!`
      : (reasonTextMap[cap.reason] || `Tự chuyển sang P2P (${cap.reason || 'cloud unavailable'})`);
    prog(reasonMsg, 15);
    return startP2PSender({ blob, filename, problemCode, shareId, expiresAt, onProgress: prog });
  }

  // ---------- 5) Unified Receive ----------
  async function receiveTestBundle({ shareId, testBundle, peerId, onProgress }) {
    const prog = typeof onProgress === 'function' ? onProgress : () => {};
    if (testBundle && testBundle.mode === 'supabase' && shareId) {
      prog('Đang lấy link tải tạm từ Supabase…', 5);
      const r = await fetch(`${getApiBase()}/api/share/${encodeURIComponent(shareId)}/cloud-download`, { cache: 'no-store' });
      const data = await r.json().catch(() => null);
      if (!r.ok || !data || !data.ok || !Array.isArray(data.urls) || !data.urls.length) {
        throw new Error((data && data.error) || 'Bộ test đám mây không còn khả dụng.');
      }
      const parts = [];
      for (let i = 0; i < data.urls.length; i++) {
        prog(`Đang tải mảnh ${i + 1}/${data.urls.length} từ Supabase…`, Math.round(10 + (i / data.urls.length) * 85));
        const pr = await fetch(data.urls[i]);
        if (!pr.ok) throw new Error(`Lỗi tải mảnh ${i + 1} (${pr.status})`);
        parts.push(await pr.blob());
      }
      prog('Đã tải xong bộ test từ Supabase!', 100);
      return {
        blob: new Blob(parts, { type: 'application/zip' }),
        filename: data.filename || 'tests.zip',
        problemCode: data.problemCode || 'TESTS',
      };
    }
    if (testBundle && testBundle.mode === 'gdrive' && shareId) {
      prog('Đang tải bộ test từ Google Drive…', 10);
      const r = await fetch(`${getApiBase()}/api/share/${encodeURIComponent(shareId)}/gdrive-download`, { cache: 'no-store' });
      if (!r.ok) {
        const err = await r.json().catch(() => null);
        throw new Error((err && err.error) || `Lỗi tải Google Drive (${r.status})`);
      }
      const blob = await r.blob();
      prog('Đã tải xong bộ test từ Google Drive!', 100);
      return {
        blob,
        filename: testBundle.filename || 'tests.zip',
        problemCode: testBundle.problemCode || 'TESTS',
      };
    }
    if (peerId) {
      return receiveP2PBundle({ peerId, onProgress: prog });
    }
    throw new Error('Không tìm thấy nguồn tải bộ test (Supabase hoặc P2P).');
  }

  // Smart matcher: pairs a problem in `/` to its exact generated test bundle even when 2 folders share the same code!
  function findBestTestBundle(bundles, target) {
    if (!Array.isArray(bundles) || !bundles.length || !target) return null;
    const normCode = (v) => String(v || '').trim().replace(/^\d+_/, '').replace(/[^A-Za-z0-9_-]/g, '').toUpperCase();
    const normTxt = (v) => String(v || '').trim().toLowerCase().replace(/\s+/g, ' ');
    const tRaw = normCode(target.rawCode || target.code);
    const tFull = String(target.code || target.rawCode || '').trim().toUpperCase();
    const tTitle = normTxt(target.title);
    const tFolder = normTxt(target.folderName);
    const hasPos = typeof target.fi === 'number' && typeof target.pi === 'number';
    const tKey = hasPos ? `F${target.fi}:P${target.pi}:${tRaw}` : '';

    let best = null;
    let bestScore = 0;
    let bestReason = '';

    for (const b of bundles) {
      if (!b || !Array.isArray(b.tests) || !b.tests.length) continue;
      const bRaw = normCode(b.problemCode);
      const bTitle = normTxt(b.title);
      const bFolder = normTxt(b.folderName);
      let score = 0;
      let reason = '';

      if (tKey && (b.key === tKey || b.exportKey === tKey)) {
        score = 100; reason = 'Khớp chính xác';
      } else if (hasPos && b.folderIdx === target.fi && b.problemIdx === target.pi && bRaw === tRaw) {
        score = 95; reason = 'Khớp vị trí & mã';
      } else if (tTitle && bTitle && bTitle === tTitle && bRaw === tRaw) {
        score = 85; reason = 'Khớp tên & mã';
      } else if (tFolder && bFolder && bFolder === tFolder && bRaw === tRaw) {
        score = 75; reason = 'Khớp thư mục & mã';
      } else if (tFull && String(b.problemCode || '').toUpperCase() === tFull) {
        score = 65; reason = `Mã ${b.problemCode}`;
      } else if (tRaw && bRaw === tRaw) {
        score = 60; reason = `Mã ${b.problemCode}`;
      }

      if (score > bestScore || (score === bestScore && score > 0 && (b.updatedAt || 0) > ((best && best.updatedAt) || 0))) {
        best = b;
        bestScore = score;
        bestReason = reason;
      }
    }
    return best ? { bundle: best, score: bestScore, reason: bestReason } : null;
  }

  window.PokeTestRelay = {
    checkCapacity,
    getOrCreateBundleId,
    sendTestBundle,
    receiveTestBundle,
    stopP2PSender,
    saveLocalTestBundle,
    loadLocalTestBundle,
    deleteLocalTestBundle,
    listLocalTestBundles,
    findBestTestBundle,
  };
})();
