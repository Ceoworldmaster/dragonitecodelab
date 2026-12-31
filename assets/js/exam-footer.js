/* =====================================================================
 * Exam Date Picker + Auto/Manual Page Count + "— HẾT —" End-of-Exam Block
 * + Toggleable Closing Notice (default: không sử dụng tài liệu / không giải thích thêm)
 * Works seamlessly on #printSheet, #plainPreview, and #printAllContainer!
 * ===================================================================== */
(function () {
  'use strict';

  const STORAGE_KEY = 'printpdf_exam_footer_v1';
  const DEFAULT_NOTE = '- Thí sinh không được sử dụng tài liệu.\n- Giám thị không giải thích gì thêm.';

  const DEFAULTS = {
    autoPages: false, // false = nhập tay (#f-header-pages), true = tự điền theo số trang ước tính
    showEndMark: true,
    endText: 'HẾT',
    showEndNote: true,
    endNote: DEFAULT_NOTE,
    showQr: false,
    qrUrl: 'https://pokelabstudio.vercel.app/pokelabstudiothanks',
    qrLabel: 'Cảm ơn bạn đã dùng PokéLab Studio!',
    qrSize: 76,
  };

  function getCfg() {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}') || {};
      // Auto-fill when empty or migrate untouched old default QR URL & label to PokéLab Studio Thanks page
      if (!String(saved.qrUrl || '').trim() || saved.qrUrl === 'https://dragonitelibrary.vercel.app/' || saved.qrUrl === 'https://dragonitelibrary.vercel.app') {
        saved.qrUrl = DEFAULTS.qrUrl;
      }
      if (!String(saved.qrLabel || '').trim() || saved.qrLabel === 'Quét để nộp bài / xem lời giải') {
        saved.qrLabel = DEFAULTS.qrLabel;
      }
      return Object.assign({}, DEFAULTS, saved);
    } catch {
      return Object.assign({}, DEFAULTS);
    }
  }

  function saveCfg(patch) {
    const next = Object.assign({}, getCfg(), patch);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
    return next;
  }

  function esc(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function formatDateDDMMYYYY(dateObj) {
    const d = String(dateObj.getDate()).padStart(2, '0');
    const m = String(dateObj.getMonth() + 1).padStart(2, '0');
    const y = dateObj.getFullYear();
    return `${d}/${m}/${y}`;
  }

  function buildQrImgUrl(raw) {
    if (window.PokeQR && typeof window.PokeQR.buildQrUrl === 'function') {
      return window.PokeQR.buildQrUrl(raw, { pixelSize: 280, color: '0F172A', margin: 2 });
    }
    const clean = String(raw || '').trim();
    if (!clean) return '';
    return `https://api.qrserver.com/v1/create-qr-code/?size=280x280&ecc=H&margin=2&color=0F172A&bgcolor=FFFFFF&data=${encodeURIComponent(clean)}`;
  }

  function getPrintLang() {
    try {
      const o = JSON.parse(localStorage.getItem('techai_print_opts_v1') || '{}') || {};
      return (o.lang === 'en' || o.lang === 'bi') ? o.lang : 'vi';
    } catch { return 'vi'; }
  }

  function buildEndBlockHTML(cfg) {
    const hasQr = Boolean(cfg.showQr && String(cfg.qrUrl || '').trim());
    if (!cfg.showEndMark && !cfg.showEndNote && !hasQr) return '';
    const lang = getPrintLang();
    const isEn = lang === 'en';
    const rawWord = (cfg.endText || 'HẾT').trim() || 'HẾT';
    const word = (isEn && /^HẾT$/i.test(rawWord)) ? 'END' : rawWord;
    const rawNote = (cfg.endNote || '').trim();
    const note = (isEn && rawNote === DEFAULT_NOTE.trim())
      ? '- Candidates are not allowed to use reference materials.\n- Proctors will not provide further explanation.'
      : rawNote;
    const rawLbl = (cfg.qrLabel || '').trim();
    const qrLbl = (isEn && /^Cảm ơn bạn đã dùng PokéLab\s*Studio!?$/i.test(rawLbl))
      ? 'Thank you for using PokéLab Studio!'
      : rawLbl;
    const sz = Math.min(128, Math.max(54, Number(cfg.qrSize) || 78));
    const qrInner = window.PokeQR && typeof window.PokeQR.renderHtml === 'function'
      ? window.PokeQR.renderHtml(cfg.qrUrl, { size: sz, variant: 'print', alt: isEn ? 'QR Code' : 'QR nộp bài / lời giải' })
      : `<img class="ef-qr-img" src="${esc(buildQrImgUrl(cfg.qrUrl))}" alt="${isEn ? 'QR Code' : 'QR nộp bài / lời giải'}" width="${sz}" height="${sz}">`;
    const qrHtml = hasQr
      ? `<div class="ef-qr-wrap" style="--ef-qr-sz:${sz}px">` +
        qrInner +
        `${qrLbl ? `<span class="ef-qr-lbl">${esc(qrLbl)}</span>` : ''}` +
        `</div>`
      : '';
    return (
      (cfg.showEndMark
        ? `<div class="ef-end-line"><span class="ef-end-word">${esc(word)}</span></div>`
        : '') +
      (cfg.showEndNote && note ? `<div class="ef-end-note">${esc(note)}</div>` : '') +
      (qrHtml ? `<div>${qrHtml}</div>` : '')
    );
  }

  function syncEndBlockInto(container, id) {
    if (!container) return;
    const cfg = getCfg();
    const existing = container.querySelector(`#${id}`);
    const html = buildEndBlockHTML(cfg);

    if (!html) {
      if (existing) existing.remove();
      return;
    }

    const el = existing || document.createElement('div');
    el.id = id;
    el.className = 'ef-end-block';
    // Compare raw template signature (NOT el.innerHTML!) because browsers normalize style/attr spacing
    // and comparing normalized innerHTML caused constant QR teardown/flicker!
    if (el.dataset.efHtmlSig !== html) {
      el.dataset.efHtmlSig = html;
      el.innerHTML = html;
    }
    if (el.parentNode !== container || container.lastElementChild !== el) {
      container.appendChild(el);
    }
  }

  const PLAIN_FONT_KEY = 'techai_plain_font_v2';

  function isPlainFontCm() {
    try {
      return localStorage.getItem(PLAIN_FONT_KEY) === '1';
    } catch {
      return false;
    }
  }

  function syncAllEndBlocks() {
    const cmOn = isPlainFontCm();
    syncEndBlockInto(document.getElementById('printSheet'), 'efEndSingle');

    const plain = document.getElementById('plainPreview');
    if (plain) {
      const target = plain.querySelector('.plain-doc .pl-zoom') || plain.querySelector('.plain-doc') || plain;
      syncEndBlockInto(target, 'efEndPlain');
    }

    const allBox = document.getElementById('printAllContainer');
    if (allBox && allBox.children.length) {
      if (allBox.dataset.efManual === '1') {
        const stale = allBox.querySelector('#efEndAll');
        if (stale) stale.remove();
      } else {
        // Strip any cloned #efEndSingle / extra .ef-end-block carried over from #printSheet clones
        allBox.querySelectorAll('.ef-end-block').forEach((node) => {
          if (node.id !== 'efEndAll') node.remove();
        });
        const plainDoc = allBox.querySelector('.plain-doc .pl-zoom') || allBox.querySelector('.plain-doc');
        const sheets = allBox.querySelectorAll('.print-sheet');
        const target = plainDoc || (sheets.length ? sheets[sheets.length - 1] : allBox);
        const stale = allBox.querySelector('#efEndAll');
        if (stale && stale.parentNode !== target) stale.remove();
        syncEndBlockInto(target, 'efEndAll');
      }
    }

    const sample = document.getElementById('efSamplePreview');
    if (sample) {
      sample.classList.toggle('cm-all', cmOn);
    }
  }

  function extractAutoPageCount() {
    const badge = document.getElementById('v2Pages');
    if (badge) {
      const m = (badge.textContent || '').match(/\d+/);
      if (m) return String(Math.max(1, parseInt(m[0], 10))).padStart(2, '0');
    }
    return '01';
  }

  let _lastAutoVal = '';
  let _lastAutoAt = 0;
  function applyAutoPageIfEnabled() {
    const cfg = getCfg();
    const input = document.getElementById('f-header-pages');
    if (!input) return;
    if (cfg.autoPages) {
      const next = extractAutoPageCount();
      if (input.value !== next) {
        const now = Date.now();
        // Anti-oscillation guard: prevent N ↔ N±1 ping-pong loop when end-block sits near page break
        if (_lastAutoVal && next !== _lastAutoVal && now - _lastAutoAt < 1800) {
          return;
        }
        _lastAutoVal = next;
        _lastAutoAt = now;
        input.value = next;
        window.__efUpdatingPagesUntil = Date.now() + 350;
        input.dispatchEvent(new Event('input', { bubbles: true }));
      }
      input.readOnly = true;
      input.style.opacity = '.78';
    } else {
      input.readOnly = false;
      input.style.opacity = '';
    }
  }

  // ---------- 1. Enhance Date & Page Count controls inside #examHeaderSettingsBox ----------
  function enhanceHeaderControls() {
    // Date picker beside #f-header-day
    const dayInp = document.getElementById('f-header-day');
    if (dayInp && !document.getElementById('efDateTools')) {
      const tools = document.createElement('div');
      tools.id = 'efDateTools';
      tools.className = 'ef-inline-tools no-print';
      tools.innerHTML =
        '<label class="ef-date-native" title="Chọn ngày từ lịch">' +
        '<i class="fa-regular fa-calendar" aria-hidden="true"></i>' +
        '<input type="date" id="efDatePicker" aria-label="Chọn ngày thi">' +
        '</label>' +
        '<button type="button" class="ef-mini-btn" id="efTodayBtn" title="Điền ngày hôm nay">Hôm nay</button>';

      dayInp.after(tools);

      tools.querySelector('#efDatePicker').addEventListener('change', (e) => {
        if (!e.target.value) return;
        const [y, m, d] = e.target.value.split('-');
        dayInp.value = `${d}/${m}/${y}`;
        dayInp.dispatchEvent(new Event('input', { bubbles: true }));
        dayInp.dispatchEvent(new Event('change', { bubbles: true }));
      });
      tools.querySelector('#efTodayBtn').addEventListener('click', () => {
        dayInp.value = formatDateDDMMYYYY(new Date());
        dayInp.dispatchEvent(new Event('input', { bubbles: true }));
        dayInp.dispatchEvent(new Event('change', { bubbles: true }));
      });
    }

    // Auto / Manual page count toggle beside #f-header-pages
    const pgInp = document.getElementById('f-header-pages');
    if (pgInp && !document.getElementById('efPagesTools')) {
      const cfg = getCfg();
      const tools = document.createElement('div');
      tools.id = 'efPagesTools';
      tools.className = 'ef-inline-tools no-print';
      tools.innerHTML =
        `<button type="button" class="ef-mini-btn ${cfg.autoPages ? 'on' : ''}" id="efAutoPagesBtn">Tự điền số trang</button>` +
        `<button type="button" class="ef-mini-btn ${!cfg.autoPages ? 'on' : ''}" id="efManualPagesBtn">Nhập tay</button>`;

      pgInp.after(tools);

      const autoBtn = tools.querySelector('#efAutoPagesBtn');
      const manBtn = tools.querySelector('#efManualPagesBtn');
      const syncBtns = (isAuto) => {
        autoBtn.classList.toggle('on', isAuto);
        manBtn.classList.toggle('on', !isAuto);
      };

      autoBtn.addEventListener('click', () => {
        saveCfg({ autoPages: true });
        syncBtns(true);
        applyAutoPageIfEnabled();
      });
      manBtn.addEventListener('click', () => {
        saveCfg({ autoPages: false });
        syncBtns(false);
        applyAutoPageIfEnabled();
        pgInp.focus();
      });

      applyAutoPageIfEnabled();
    }
  }

  // ---------- 2. Mount "Cuối đề (— HẾT — & Ghi chú)" card inside Setting tab ----------
  function mountEndSettingsCard() {
    const wmPanel = document.querySelector('#formPanel [data-panel="watermark"]');
    if (!wmPanel || document.getElementById('efSettingsCard')) return;

    const cfg = getCfg();
    const card = document.createElement('div');
    card.id = 'efSettingsCard';
    card.className = 'v2-card';
    card.innerHTML = `
      <div class="v2-card-t">
        <svg class="v2-ic" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 12h5m6 0h5"/><path d="M12 9l3 3-3 3-3-3z"/></svg>
        Cuối đề thi (— HẾT — &amp; Lưu ý)
      </div>
      <div style="display:flex;flex-direction:column;gap:.6rem">
        <label class="v2-switch">
          <span>Hiện chữ — HẾT — kèm đường kẻ 2 bên</span>
          <input type="checkbox" id="efShowMark" ${cfg.showEndMark ? 'checked' : ''}>
        </label>
        <label class="v2-f">
          <span>Chữ kết thúc đề</span>
          <input type="text" id="efEndText" value="${esc(cfg.endText)}" placeholder="HẾT">
        </label>
        <label class="v2-switch" style="margin-top:.25rem">
          <span>Hiện văn bản cuối đề (sau chữ HẾT)</span>
          <input type="checkbox" id="efShowNote" ${cfg.showEndNote ? 'checked' : ''}>
        </label>
        <div id="efNoteWrap" style="${cfg.showEndNote ? '' : 'opacity:.45;pointer-events:none;'}transition:opacity .15s">
          <textarea id="efEndNote" class="ef-note-ta" rows="2" placeholder="${esc(DEFAULT_NOTE)}">${esc(cfg.endNote)}</textarea>
          <div class="ef-inline-tools">
            <button type="button" class="ef-mini-btn" id="efResetNoteBtn"><i class="fa-solid fa-rotate-left"></i> Khôi phục mặc định</button>
          </div>
        </div>
        <div style="border-top:1px dashed #CBD5E1;margin:.2rem 0"></div>
        <label class="v2-switch">
          <span>Hiện mã QR nộp bài / lời giải cuối đề</span>
          <input type="checkbox" id="efShowQr" ${cfg.showQr ? 'checked' : ''}>
        </label>
        <div id="efQrWrap" style="display:flex;flex-direction:column;gap:.45rem;${cfg.showQr ? '' : 'opacity:.45;pointer-events:none;'}transition:opacity .15s">
          <label class="v2-f">
            <span>Link đích (Mặc định: PokéLab Studio Thanks, hoặc link nộp bài / lời giải…)</span>
            <input type="url" id="efQrUrl" value="${esc(cfg.qrUrl)}" placeholder="https://pokelabstudio.vercel.app/pokelabstudiothanks">
          </label>
          <div style="display:grid;grid-template-columns:1fr 96px;gap:.45rem">
            <label class="v2-f">
              <span>Nhãn dưới mã QR</span>
              <input type="text" id="efQrLabel" value="${esc(cfg.qrLabel)}" placeholder="Cảm ơn bạn đã dùng PokéLab Studio!">
            </label>
            <label class="v2-f">
              <span>Cỡ QR</span>
              <select id="efQrSize" style="height:34px;border:1px solid #CBD5E1;border-radius:8px;padding:0 .4rem">
                <option value="64" ${Number(cfg.qrSize) === 64 ? 'selected' : ''}>Nhỏ (64px)</option>
                <option value="76" ${!cfg.qrSize || Number(cfg.qrSize) === 76 ? 'selected' : ''}>Vừa (76px)</option>
                <option value="96" ${Number(cfg.qrSize) === 96 ? 'selected' : ''}>Lớn (96px)</option>
              </select>
            </label>
          </div>
        </div>
        <div class="ef-preview-sample" id="efSamplePreview"></div>
      </div>
    `;

    wmPanel.appendChild(card);

    const markChk = card.querySelector('#efShowMark');
    const textInp = card.querySelector('#efEndText');
    const noteChk = card.querySelector('#efShowNote');
    const noteWrap = card.querySelector('#efNoteWrap');
    const noteTa = card.querySelector('#efEndNote');
    const resetBtn = card.querySelector('#efResetNoteBtn');
    const qrChk = card.querySelector('#efShowQr');
    const qrWrap = card.querySelector('#efQrWrap');
    const qrUrlInp = card.querySelector('#efQrUrl');
    const qrLblInp = card.querySelector('#efQrLabel');
    const qrSizeSel = card.querySelector('#efQrSize');
    const sample = card.querySelector('#efSamplePreview');

    function updatePreview() {
      const cur = getCfg();
      const html = buildEndBlockHTML(cur);
      sample.innerHTML = html
        ? `<div class="ef-end-block">${html}</div>`
        : '<div style="font-size:.74rem;color:#64748B;text-align:center">Đã tắt phần cuối đề.</div>';
      syncAllEndBlocks();
    }

    markChk.addEventListener('change', () => {
      saveCfg({ showEndMark: markChk.checked });
      updatePreview();
    });
    textInp.addEventListener('input', () => {
      saveCfg({ endText: textInp.value });
      updatePreview();
    });
    noteChk.addEventListener('change', () => {
      saveCfg({ showEndNote: noteChk.checked });
      noteWrap.style.opacity = noteChk.checked ? '' : '.45';
      noteWrap.style.pointerEvents = noteChk.checked ? '' : 'none';
      updatePreview();
    });
    noteTa.addEventListener('input', () => {
      saveCfg({ endNote: noteTa.value });
      updatePreview();
    });
    resetBtn.addEventListener('click', () => {
      noteTa.value = DEFAULT_NOTE;
      saveCfg({ endNote: DEFAULT_NOTE, showEndNote: true, showEndMark: true, endText: 'HẾT' });
      markChk.checked = true;
      noteChk.checked = true;
      textInp.value = 'HẾT';
      noteWrap.style.opacity = '';
      noteWrap.style.pointerEvents = '';
      updatePreview();
    });
    qrChk.addEventListener('change', () => {
      const patch = { showQr: qrChk.checked };
      if (qrChk.checked && !qrUrlInp.value.trim()) {
        qrUrlInp.value = DEFAULTS.qrUrl;
        patch.qrUrl = DEFAULTS.qrUrl;
      }
      saveCfg(patch);
      qrWrap.style.opacity = qrChk.checked ? '' : '.45';
      qrWrap.style.pointerEvents = qrChk.checked ? '' : 'none';
      updatePreview();
    });
    qrUrlInp.addEventListener('input', () => {
      saveCfg({ qrUrl: qrUrlInp.value });
      updatePreview();
    });
    qrLblInp.addEventListener('input', () => {
      saveCfg({ qrLabel: qrLblInp.value });
      updatePreview();
    });
    qrSizeSel.addEventListener('change', () => {
      saveCfg({ qrSize: Number(qrSizeSel.value) || 76 });
      updatePreview();
    });

    updatePreview();
  }

  function boot() {
    enhanceHeaderControls();
    mountEndSettingsCard();
    syncAllEndBlocks();

    // Observe #v2Pages for auto page-count updates
    const pagesBadge = document.getElementById('v2Pages');
    if (pagesBadge) {
      new MutationObserver(() => applyAutoPageIfEnabled()).observe(pagesBadge, {
        childList: true,
        characterData: true,
        subtree: true,
      });
    }

    // Re-sync end block whenever #printSheet or #plainPreview updates (debounced to cut lag!)
    let endSyncTimer = null;
    const scheduleEndSync = () => {
      clearTimeout(endSyncTimer);
      endSyncTimer = setTimeout(syncAllEndBlocks, 180);
    };
    ['printSheet', 'plainPreview', 'printAllContainer'].forEach((id) => {
      const node = document.getElementById(id);
      if (!node) return;
      new MutationObserver((muts) => {
        const onlySelf = muts.every((m) =>
          Array.from(m.addedNodes).concat(Array.from(m.removedNodes)).every((n) =>
            n && n.classList && (n.classList.contains('ef-end-block') || n.classList.contains('sd-solpv')),
          ),
        );
        if (!onlySelf) scheduleEndSync();
      }).observe(node, { childList: true });
    });

    // Listen for Computer Modern toggle (.pl-fontcm) and language toggle so end block updates cleanly
    document.addEventListener('change', (e) => {
      if (e.target && e.target.closest && (e.target.closest('.pl-fontcm') || e.target.closest('.po-seg[data-po="lang"]'))) {
        setTimeout(syncAllEndBlocks, 60);
      }
    });
    window.addEventListener('pokelab:ui-lang', () => setTimeout(syncAllEndBlocks, 80));

    // Ensure beforeprint always has up-to-date auto page count & end block
    window.addEventListener('beforeprint', () => {
      applyAutoPageIfEnabled();
      syncAllEndBlocks();
    });
    window.addEventListener('afterprint', () => {
      const allBox = document.getElementById('printAllContainer');
      if (allBox) delete allBox.dataset.efManual;
    });
  }

  window.__syncEndBlockNow = syncAllEndBlocks;
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => setTimeout(boot, 120));
  } else {
    setTimeout(boot, 120);
  }
})();
