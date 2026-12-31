/* =====================================================================
 * Native Share Loader for ?share=<id>[&owner=<token>]
 * Opens the REAL web app pre-loaded with the shared exam folder JSON
 * so 100% of settings, fonts, cover, overview, story, images, QR,
 * watermark, editing, and PDF printing match identically.
 * ===================================================================== */
(function () {
  'use strict';

  const params = new URLSearchParams(window.location.search);
  const shareId = (params.get('share') || '').trim();
  const hashStr = String(window.location.hash || '');
  const hashMatch = hashStr.match(/^#share=([A-Za-z0-9_-]+)$/);
  const staticHash = hashMatch ? hashMatch[1] : '';
  if (!shareId && !staticHash) return;

  const ownerToken = (params.get('owner') || '').trim();
  const apiBase = String(window.AI_STUDIO_API_BASE || '').trim().replace(/\/+$/, '');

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

  function mountPill(meta) {
    let pill = document.getElementById('shLivePill');
    if (pill) pill.remove();

    pill = document.createElement('div');
    pill.id = 'shLivePill';
    pill.className = 'no-print';
    pill.style.cssText = [
      'position:fixed',
      'left:18px',
      'bottom:18px',
      'z-index:96',
      'display:inline-flex',
      'align-items:center',
      'gap:.55rem',
      'flex-wrap:wrap',
      'max-width:calc(100vw - 36px)',
      'padding:.5rem .78rem',
      'border-radius:10px',
      'background:#0F172A',
      'color:#F8FAFC',
      'border:2px solid ' + (meta.isOwner ? '#FACC15' : '#3B82F6'),
      'box-shadow:4px 4px 0 rgba(2,6,23,.45)',
      'font-size:.76rem',
      'font-weight:700',
    ].join(';');

    const canSave = meta.isOwner || meta.allowEdit;
    pill.innerHTML =
      `<span style="color:${meta.isOwner ? '#FACC15' : '#60A5FA'}">` +
      `<i class="fa-solid ${meta.isOwner ? 'fa-crown' : 'fa-link'}"></i> ` +
      `${meta.isOwner ? 'Chủ đề · FULL' : 'Đề chia sẻ'}` +
      `${meta.title ? `: <b style="color:#F8FAFC">${String(meta.title).replace(/[<>&"]/g, '')}</b>` : ''}` +
      `</span>` +
      `<span id="shPillTimer" style="color:#FDE047;font-variant-numeric:tabular-nums">…</span>` +
      (canSave
        ? '<button type="button" id="shPillSave" style="border:0;border-radius:6px;background:#EF4444;color:#fff;padding:.26rem .62rem;font-size:.72rem;font-weight:800;cursor:pointer"><i class="fa-solid fa-floppy-disk"></i> Lưu lên link</button>'
        : '') +
      '<button type="button" id="shPillClose" title="Ẩn thanh trạng thái" style="border:0;background:transparent;color:#94A3B8;cursor:pointer;font-size:.82rem;padding:0 2px"><i class="fa-solid fa-xmark"></i></button>';

    document.body.appendChild(pill);

    const timerEl = pill.querySelector('#shPillTimer');
    function tick() {
      const left = Math.max(0, Math.floor((meta.expiresAt - Date.now()) / 1000));
      if (left <= 0) {
        timerEl.innerHTML = '<i class="fa-solid fa-lock"></i> Đã hết hạn';
        return;
      }
      const h = String(Math.floor(left / 3600)).padStart(2, '0');
      const m = String(Math.floor((left % 3600) / 60)).padStart(2, '0');
      const s = String(left % 60).padStart(2, '0');
      timerEl.innerHTML = `<i class="fa-regular fa-clock"></i> ${h}:${m}:${s}`;
    }
    tick();
    const timerInt = setInterval(tick, 1000);

    pill.querySelector('#shPillClose').onclick = () => {
      clearInterval(timerInt);
      pill.remove();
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
          toastNotify((data && data.error) || 'Liên kết chia sẻ đã hết hạn hoặc không tồn tại.', 'err');
          return;
        }
      }
      const ok = window.__importShareFolder(data.folderData, shareId || 'static');
      if (ok) {
        if (staticHash) {
          toastNotify(`Đã mở link tĩnh: ${data.title || 'Đề chia sẻ'}`, 'ok');
          return;
        }
        mountPill({
          title: data.title || '',
          isOwner: Boolean(data.isOwner),
          allowEdit: Boolean(data.allowEdit),
          expiresAt: Number(data.expiresAt) || Date.now() + 3600_000,
        });
      }
    } catch (err) {
      toastNotify('Không tải được đề chia sẻ: ' + (err && err.message ? err.message : 'Kiểm tra kết nối mạng.'), 'err');
    }
  }

  // Flag immediately so main init() knows a share link is being opened
  window.__shareLinkPending = true;

  if (document.readyState === 'complete') {
    setTimeout(() => loadSharedExam(0), 60);
  } else {
    window.addEventListener('load', () => setTimeout(() => loadSharedExam(0), 80));
  }
})();
