/* =====================================================================
 * LocalStorage Quota Guard & Backup Helper
 * - Tracks UTF-16 usage vs ~5 MB browser quota
 * - Mounts compact card in Setting tab (#formPanel [data-panel="watermark"])
 * - Provides 1-click JSON backup & AI history cleanup
 * - Alerts user only when usage >= 80% or QuotaExceededError fires
 * ===================================================================== */
(function () {
  'use strict';

  const QUOTA_BYTES = 5 * 1024 * 1024; // ~5 MB standard browser localStorage cap
  const AI_SESSION_KEY = 'printpdf_ai_session_v1';
  const WARN_RATIO = 0.8;

  function measureStorage() {
    let totalBytes = 0;
    const entries = [];
    try {
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i) || '';
        const v = localStorage.getItem(k) || '';
        const bytes = (k.length + v.length) * 2;
        totalBytes += bytes;
        entries.push({ key: k, bytes });
      }
    } catch {
      return { totalBytes: 0, ratio: 0, entries: [], error: true };
    }
    entries.sort((a, b) => b.bytes - a.bytes);
    return {
      totalBytes,
      ratio: Math.min(1, totalBytes / QUOTA_BYTES),
      entries,
      error: false,
    };
  }

  function fmtBytes(b) {
    if (b < 1024) return `${b} B`;
    if (b < 1024 * 1024) return `${(b / 1024).toFixed(1)} KB`;
    return `${(b / 1024 / 1024).toFixed(2)} MB`;
  }

  function downloadBackupJson() {
    const dump = {
      exportedAt: new Date().toISOString(),
      origin: location.origin,
      data: {},
    };
    try {
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (!k) continue;
        dump.data[k] = localStorage.getItem(k);
      }
    } catch {
      alert('Không đọc được dữ liệu lưu trữ trình duyệt.');
      return;
    }
    const blob = new Blob([JSON.stringify(dump, null, 2)], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    const stamp = new Date().toISOString().slice(0, 10);
    a.href = url;
    a.download = `printpdf-backup-${stamp}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    try { localStorage.setItem('printpdf_last_backup_at', String(Date.now())); } catch {}
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function showToast(msg, level) {
    if (typeof window.showPokeToast === 'function') {
      window.showPokeToast(msg, { tone: level === 'err' ? 'err' : 'warn', duration: 6000 });
      return;
    }
    let el = document.getElementById('sgToast');
    if (!el) {
      el = document.createElement('div');
      el.id = 'sgToast';
      el.className = 'no-print';
      el.style.cssText = [
        'position:fixed',
        'left:18px',
        'bottom:18px',
        'z-index:95',
        'max-width:340px',
        'padding:.65rem .9rem',
        'border-radius:12px',
        'font-size:.78rem',
        'font-weight:600',
        'line-height:1.45',
        'box-shadow:0 12px 30px -10px rgba(15,23,42,.35)',
        'display:flex',
        'align-items:flex-start',
        'gap:.5rem',
        'border:1px solid',
      ].join(';');
      document.body.appendChild(el);
    }
    if (level === 'err') {
      el.style.background = '#FEF2F2';
      el.style.borderColor = '#FECACA';
      el.style.color = '#991B1B';
    } else {
      el.style.background = '#FFFBEB';
      el.style.borderColor = '#FDE68A';
      el.style.color = '#92400E';
    }
    el.innerHTML =
      `<span style="flex:1">${msg}</span>` +
      '<button type="button" aria-label="Đóng" style="background:none;border:0;color:inherit;font-weight:800;cursor:pointer;padding:0 2px">✕</button>';
    el.querySelector('button').onclick = () => el.remove();
  }

  function mountCard() {
    const wmPanel = document.querySelector('#formPanel [data-panel="watermark"]');
    if (!wmPanel || document.getElementById('sgCard')) return;

    const card = document.createElement('div');
    card.id = 'sgCard';
    card.className = 'v2-card';
    card.innerHTML = `
      <div class="v2-card-t" style="justify-content:space-between">
        <span style="display:inline-flex;align-items:center;gap:.4rem">
          <svg class="v2-ic" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 6h16v4H4z"/><path d="M4 14h16v4H4z"/><circle cx="8" cy="8" r=".8"/><circle cx="8" cy="16" r=".8"/></svg>
          Dung lượng &amp; Sao lưu dữ liệu
        </span>
        <span id="sgPct" style="font-size:.74rem;font-weight:800;color:#64748B">0%</span>
      </div>
      <div style="width:100%;height:8px;border-radius:999px;background:rgba(148,163,184,.25);overflow:hidden;margin:.2rem 0 .45rem">
        <div id="sgBar" style="height:100%;width:2%;border-radius:999px;background:#10B981;transition:width .25s ease,background .25s ease"></div>
      </div>
      <div id="sgMeta" style="font-size:.74rem;color:#64748B;line-height:1.45;margin-bottom:.55rem">Đang tính toán…</div>
      <div style="display:flex;gap:.4rem;flex-wrap:wrap">
        <button type="button" class="ef-mini-btn" id="sgBackupBtn" title="Tải toàn bộ dữ liệu đề thi &amp; cài đặt về máy dạng .json"><i class="fa-solid fa-download"></i> Sao lưu JSON</button>
        <button type="button" class="ef-mini-btn" id="sgClearAiBtn" title="Giải phóng bộ nhớ bằng cách xoá lịch sử phiên AI"><i class="fa-solid fa-broom"></i> Dọn lịch sử AI</button>
        <button type="button" class="ef-mini-btn" id="sgRefreshBtn" title="Đo lại dung lượng"><i class="fa-solid fa-rotate"></i> Đo lại</button>
      </div>
    `;
    wmPanel.appendChild(card);

    const pctEl = card.querySelector('#sgPct');
    const barEl = card.querySelector('#sgBar');
    const metaEl = card.querySelector('#sgMeta');

    function refresh() {
      const m = measureStorage();
      const pct = Math.round(m.ratio * 100);
      const color = pct >= 85 ? '#EF4444' : pct >= 65 ? '#F59E0B' : '#10B981';
      pctEl.textContent = `${pct}%`;
      pctEl.style.color = color;
      barEl.style.width = `${Math.max(2, pct)}%`;
      barEl.style.background = color;

      const aiBytes = (m.entries.find((e) => e.key === AI_SESSION_KEY) || { bytes: 0 }).bytes;
      metaEl.innerHTML =
        `Đang dùng <b>${fmtBytes(m.totalBytes)}</b> / <b>${fmtBytes(QUOTA_BYTES)}</b> (${m.entries.length} mục).` +
        (aiBytes > 0 ? ` Lịch sử AI: <b>${fmtBytes(aiBytes)}</b>.` : '') +
        (m.ratio >= WARN_RATIO ? ' <b style="color:#DC2626">Bộ nhớ sắp đầy — nên sao lưu &amp; dọn bớt!</b>' : '');
    }

    card.querySelector('#sgBackupBtn').addEventListener('click', downloadBackupJson);
    card.querySelector('#sgClearAiBtn').addEventListener('click', () => {
      try {
        localStorage.removeItem(AI_SESSION_KEY);
      } catch {
        // ignore
      }
      refresh();
      metaEl.innerHTML += ' <b style="color:#059669">Đã dọn lịch sử AI!</b>';
    });
    card.querySelector('#sgRefreshBtn').addEventListener('click', refresh);

    refresh();
    window.__storageGuardRefresh = refresh;
  }

  function installQuotaErrorHook() {
    window.addEventListener('error', (ev) => {
      const msg = String((ev && ev.message) || '');
      if (/QuotaExceededError|exceeded the quota/i.test(msg)) {
        showToast(
          'Bộ nhớ trình duyệt đã đầy! Hãy bấm <b>Sao lưu JSON</b> và <b>Dọn lịch sử AI</b> trong tab <b>Setting</b> để tránh mất đề.',
          'err',
        );
      }
    });
  }

  function boot() {
    mountCard();
    installQuotaErrorHook();
    const m = measureStorage();
    if (m.ratio >= WARN_RATIO) {
      showToast(
        `Dung lượng lưu trữ đạt <b>${Math.round(m.ratio * 100)}%</b> (${fmtBytes(m.totalBytes)} / 5 MB). Bạn nên mở tab <b>Setting</b> để <b>Sao lưu JSON</b> hoặc dọn lịch sử AI.`,
        'warn',
      );
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => setTimeout(boot, 180));
  } else {
    setTimeout(boot, 180);
  }
})();
