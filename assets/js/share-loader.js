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
  if (!shareId) return;

  const ownerToken = (params.get('owner') || '').trim();
  const apiBase = String(window.AI_STUDIO_API_BASE || '').trim().replace(/\/+$/, '');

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
      const qs = ownerToken ? `?owner=${encodeURIComponent(ownerToken)}` : '';
      const r = await fetch(`${apiBase}/api/share/${encodeURIComponent(shareId)}${qs}`, { cache: 'no-store' });
      const raw = await r.text();
      let data = null;
      try { data = raw ? JSON.parse(raw) : null; } catch { data = null; }
      if (!r.ok || !data || !data.ok) {
        alert((data && data.error) || 'Liên kết chia sẻ đã hết hạn hoặc không tồn tại.');
        return;
      }
      const ok = window.__importShareFolder(data.folderData, shareId);
      if (ok) {
        mountPill({
          title: data.title || '',
          isOwner: Boolean(data.isOwner),
          allowEdit: Boolean(data.allowEdit),
          expiresAt: Number(data.expiresAt) || Date.now() + 3600_000,
        });
      }
    } catch (err) {
      alert('Không tải được đề chia sẻ: ' + (err && err.message ? err.message : 'Kiểm tra kết nối backend.'));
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
