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
  };

  function getCfg() {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}') || {};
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

  function buildEndBlockHTML(cfg) {
    if (!cfg.showEndMark && !cfg.showEndNote) return '';
    const word = (cfg.endText || 'HẾT').trim() || 'HẾT';
    const note = (cfg.endNote || '').trim();
    return (
      (cfg.showEndMark
        ? `<div class="ef-end-line"><span class="ef-end-word">${esc(word)}</span></div>`
        : '') +
      (cfg.showEndNote && note ? `<div class="ef-end-note">${esc(note)}</div>` : '')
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
    if (el.innerHTML !== html) {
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
      const plainDoc = allBox.querySelector('.plain-doc .pl-zoom') || allBox.querySelector('.plain-doc');
      const sheets = allBox.querySelectorAll('.print-sheet');
      const target = plainDoc || (sheets.length ? sheets[sheets.length - 1] : allBox);
      const stale = allBox.querySelector('#efEndAll');
      if (stale && stale.parentNode !== target) stale.remove();
      syncEndBlockInto(target, 'efEndAll');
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

  function applyAutoPageIfEnabled() {
    const cfg = getCfg();
    const input = document.getElementById('f-header-pages');
    if (!input) return;
    if (cfg.autoPages) {
      const next = extractAutoPageCount();
      if (input.value !== next) {
        input.value = next;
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
        '<span>📅</span>' +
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
            <button type="button" class="ef-mini-btn" id="efResetNoteBtn">↺ Khôi phục mặc định</button>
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

    // Re-sync end block whenever #printSheet or #plainPreview updates
    ['printSheet', 'plainPreview', 'printAllContainer'].forEach((id) => {
      const node = document.getElementById(id);
      if (!node) return;
      new MutationObserver((muts) => {
        const onlySelf = muts.every((m) =>
          Array.from(m.addedNodes).concat(Array.from(m.removedNodes)).every((n) => n && n.classList && n.classList.contains('ef-end-block')),
        );
        if (!onlySelf) syncAllEndBlocks();
      }).observe(node, { childList: true });
    });

    // Listen for Computer Modern toggle (.pl-fontcm) so sample preview & end block update immediately
    document.addEventListener('change', (e) => {
      if (e.target && e.target.closest && e.target.closest('.pl-fontcm')) {
        setTimeout(syncAllEndBlocks, 40);
      }
    });

    // Ensure beforeprint always has up-to-date auto page count & end block
    window.addEventListener('beforeprint', () => {
      applyAutoPageIfEnabled();
      syncAllEndBlocks();
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => setTimeout(boot, 120));
  } else {
    setTimeout(boot, 120);
  }
})();
