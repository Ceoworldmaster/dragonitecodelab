/* =====================================================================
 * LaTeX Snippet Bar & Real-Time Backslash (\) Autocomplete
 * - Shows a compact floating LaTeX bar when focused in any math/statement
 *   editor field (automatically skips code boxes & raw IO data).
 * - Typing `\` opens an instant filtered autocomplete popup:
 *     ArrowUp / ArrowDown -> select
 *     Tab / Enter         -> insert (cursor lands right inside `{}`)
 *     Esc                 -> close
 * - 100% non-destructive, dispatches real `input` events so previews
 *   and autosave update immediately.
 * ===================================================================== */
(function () {
  'use strict';

  const SNIPPETS = [
    // group: 'basic' | 'calc' | 'matrix'
    { g: 'basic', sym: '$x$', cmd: '$|$', label: 'Toán dòng', title: 'Bọc công thức trong $...$' },
    { g: 'basic', sym: '$$', cmd: '$$|$$', label: 'Toán khối', title: 'Công thức cả dòng $$...$$' },
    { g: 'basic', sym: '≤', cmd: '\\le ', label: 'Nhỏ hơn =' },
    { g: 'basic', sym: '≥', cmd: '\\ge ', label: 'Lớn hơn =' },
    { g: 'basic', sym: '≠', cmd: '\\ne ', label: 'Khác' },
    { g: 'basic', sym: '×', cmd: '\\times ', label: 'Nhân' },
    { g: 'basic', sym: '·', cmd: '\\cdot ', label: 'Chấm nhân' },
    { g: 'basic', sym: '…', cmd: '\\dots ', label: 'Ba chấm' },
    { g: 'basic', sym: '⋯', cmd: '\\cdots ', label: 'Giữa' },
    { g: 'basic', sym: 'aₙ', cmd: 'a_1, a_2, \\dots, a_n', label: 'Dãy a₁..aₙ' },
    { g: 'basic', sym: '∞', cmd: '\\infty ', label: 'Vô cùng' },
    { g: 'basic', sym: '∈', cmd: '\\in ', label: 'Thuộc' },
    { g: 'basic', sym: '⇒', cmd: '\\Rightarrow ', label: 'Suy ra' },
    { g: 'basic', sym: '⇔', cmd: '\\Leftrightarrow ', label: 'Tương đương' },

    { g: 'calc', sym: 'a/b', cmd: '\\frac{|}{}', label: 'Phân số' },
    { g: 'calc', sym: '√x', cmd: '\\sqrt{|}', label: 'Căn bậc 2' },
    { g: 'calc', sym: '∑', cmd: '\\sum_{i=1}^{n} |', label: 'Tổng' },
    { g: 'calc', sym: '∏', cmd: '\\prod_{i=1}^{n} |', label: 'Tích' },
    { g: 'calc', sym: 'Cₙᵏ', cmd: '\\binom{n}{k}', label: 'Tổ hợp' },
    { g: 'calc', sym: '⌊x⌋', cmd: '\\lfloor | \\rfloor', label: 'Sàn' },
    { g: 'calc', sym: '⌈x⌉', cmd: '\\lceil | \\rceil', label: 'Trần' },
    { g: 'calc', sym: 'mod', cmd: '\\bmod ', label: 'Chia dư' },
    { g: 'calc', sym: '≡', cmd: '\\equiv ', label: 'Đồng dư' },
    { g: 'calc', sym: '∀', cmd: '\\forall ', label: 'Với mọi' },
    { g: 'calc', sym: '∃', cmd: '\\exists ', label: 'Tồn tại' },
    { g: 'calc', sym: '⊆', cmd: '\\subseteq ', label: 'Tập con' },
    { g: 'calc', sym: '∪', cmd: '\\cup ', label: 'Hợp' },
    { g: 'calc', sym: '∩', cmd: '\\cap ', label: 'Giao' },
    { g: 'calc', sym: 'log', cmd: '\\log_2(|)', label: 'Logarit' },
    { g: 'calc', sym: 'max', cmd: '\\max(|)', label: 'Lớn nhất' },
    { g: 'calc', sym: 'min', cmd: '\\min(|)', label: 'Nhỏ nhất' },
    { g: 'calc', sym: 'gcd', cmd: '\\gcd(|)', label: 'ƯCLN' },

    { g: 'matrix', sym: '[ ]', cmd: '\\begin{pmatrix} | & b \\\\ c & d \\end{pmatrix}', label: 'Ma trận ()' },
    { g: 'matrix', sym: '⟦ ⟧', cmd: '\\begin{bmatrix} | & b \\\\ c & d \\end{bmatrix}', label: 'Ma trận []' },
    { g: 'matrix', sym: '{ }', cmd: '\\begin{cases} | & \\text{nếu } \\\\ 0 & \\text{ngược lại} \\end{cases}', label: 'Chia trường hợp' },
    { g: 'matrix', sym: '→', cmd: '\\xrightarrow{|}', label: 'Mũi tên chữ' },
    { g: 'matrix', sym: 'txt', cmd: '\\text{|}', label: 'Chữ thường' },
    { g: 'matrix', sym: 'O(n)', cmd: 'O(|)', label: 'Độ phức tạp' },
    { g: 'matrix', sym: '±', cmd: '\\pm ', label: 'Cộng trừ' },
    { g: 'matrix', sym: '≈', cmd: '\\approx ', label: 'Xấp xỉ' },
  ];

  // Commands specifically searched when typing `\`
  const AC_COMMANDS = SNIPPETS.filter((s) => s.cmd.startsWith('\\'));

  const ALLOWED_IDS = new Set([
    'f-desc',
    'f-requirement',
    'f-input-req',
    'f-output-req',
    'f-gcons',
    'f-note',
    'f-title',
    'story-body',
    'story-note',
    'ov-notes',
    'cover-notes',
  ]);

  function isMathField(el) {
    if (!el || (el.tagName !== 'TEXTAREA' && el.tagName !== 'INPUT')) return false;
    if (el.type && el.type !== 'text' && el.tagName === 'INPUT') return false;
    if (el.readOnly || el.disabled) return false;
    // Skip code editors & raw IO sample input/output
    if (el.id === 'f-sol-code' || el.classList.contains('sd-code') || el.dataset.role === 'input' || el.dataset.role === 'output') {
      return false;
    }
    if (el.closest && (el.closest('.lx-bar') || el.closest('.lx-ac') || el.closest('#ptModal') || el.closest('#aisBackdrop'))) {
      return false;
    }
    if (ALLOWED_IDS.has(el.id)) return true;
    if (el.closest && (el.closest('#ioList') || el.closest('#subList') || el.closest('[data-panel="solx"]') || el.closest('#formPanel'))) {
      return el.tagName === 'TEXTAREA' || el.dataset.role === 'explain' || el.classList.contains('sub-cond');
    }
    return false;
  }

  let activeEl = null;
  let activeGroup = 'basic';
  let barEl = null;
  let acEl = null;
  let acItems = [];
  let acIdx = 0;
  let acMatch = null; // { start, end }
  let hideBarTimer = null;
  let barDismissed = false;

  function ensureUI() {
    if (!barEl) {
      barEl = document.createElement('div');
      barEl.id = 'lxSnippetBar';
      barEl.className = 'lx-bar no-print';
      barEl.addEventListener('mousedown', (e) => e.preventDefault());
      document.body.appendChild(barEl);
      renderBar();
    }
    if (!acEl) {
      acEl = document.createElement('div');
      acEl.id = 'lxAutocomplete';
      acEl.className = 'lx-ac no-print';
      acEl.addEventListener('mousedown', (e) => e.preventDefault());
      document.body.appendChild(acEl);
    }
  }

  function insertSnippet(el, template, replaceRange) {
    if (!el) return;
    const val = el.value;
    const start = replaceRange ? replaceRange.start : (el.selectionStart || 0);
    const end = replaceRange ? replaceRange.end : (el.selectionEnd || 0);
    const selected = replaceRange ? '' : val.slice(start, end);

    const pipeIdx = template.indexOf('|');
    let inserted;
    let caretPos;
    if (pipeIdx !== -1) {
      inserted = template.slice(0, pipeIdx) + selected + template.slice(pipeIdx + 1);
      caretPos = start + pipeIdx + selected.length;
    } else {
      inserted = template;
      caretPos = start + inserted.length;
    }

    el.value = val.slice(0, start) + inserted + val.slice(end);
    el.focus();
    el.setSelectionRange(caretPos, caretPos);
    el.dispatchEvent(new Event('input', { bubbles: true }));
    el.dispatchEvent(new Event('change', { bubbles: true }));
  }

  function renderBar() {
    if (!barEl) return;
    const list = SNIPPETS.filter((s) => s.g === activeGroup);
    barEl.innerHTML =
      `<span class="lx-brand"><i class="fa-solid fa-square-root-variable"></i> LaTeX</span>` +
      `<button type="button" class="lx-tab ${activeGroup === 'basic' ? 'on' : ''}" data-lg="basic">Cơ bản</button>` +
      `<button type="button" class="lx-tab ${activeGroup === 'calc' ? 'on' : ''}" data-lg="calc">Tổ hợp</button>` +
      `<button type="button" class="lx-tab ${activeGroup === 'matrix' ? 'on' : ''}" data-lg="matrix">Ma trận</button>` +
      `<span class="lx-sep"></span>` +
      `<div class="lx-scroll">` +
      list
        .map(
          (s, i) =>
            `<button type="button" class="lx-chip" data-li="${i}" title="${s.label} — ${s.cmd.replace('|', '')}">${s.sym}</button>`,
        )
        .join('') +
      `</div>` +
      `<button type="button" class="lx-close" id="lxHideBtn" title="Ẩn thanh LaTeX"><i class="fa-solid fa-xmark"></i></button>`;

    barEl.querySelectorAll('[data-lg]').forEach((btn) => {
      btn.onclick = () => {
        activeGroup = btn.dataset.lg;
        renderBar();
      };
    });
    barEl.querySelectorAll('[data-li]').forEach((btn) => {
      btn.onclick = () => {
        const s = list[Number(btn.dataset.li)];
        if (s && activeEl) insertSnippet(activeEl, s.cmd);
      };
    });
    const hideBtn = barEl.querySelector('#lxHideBtn');
    if (hideBtn) {
      hideBtn.onclick = () => {
        barDismissed = true;
        barEl.classList.remove('show');
      };
    }
  }

  function closeAC() {
    acItems = [];
    acMatch = null;
    if (acEl) acEl.classList.remove('open');
  }

  function renderAC() {
    if (!acEl || !activeEl || !acItems.length) {
      closeAC();
      return;
    }
    acEl.innerHTML = acItems
      .map(
        (s, i) =>
          `<button type="button" class="lx-ac-item ${i === acIdx ? 'on' : ''}" data-ai="${i}">` +
          `<span class="lx-ac-sym">${s.sym}</span>` +
          `<span class="lx-ac-cmd">${s.cmd.replace('|', '').trim()}</span>` +
          `<span class="lx-ac-lbl">${s.label}</span>` +
          `</button>`,
      )
      .join('');

    acEl.querySelectorAll('[data-ai]').forEach((btn) => {
      btn.onclick = () => {
        const pick = acItems[Number(btn.dataset.ai)];
        if (pick && activeEl && acMatch) {
          insertSnippet(activeEl, pick.cmd, acMatch);
        }
        closeAC();
      };
    });

    // Position neatly right below (or above) focused input
    const r = activeEl.getBoundingClientRect();
    const w = Math.min(300, window.innerWidth - 20);
    const left = Math.min(Math.max(10, r.left + 12), window.innerWidth - w - 10);
    const preferTop = r.bottom + 245 > window.innerHeight && r.top > 200;
    acEl.style.left = `${Math.round(left)}px`;
    if (preferTop) {
      acEl.style.top = 'auto';
      acEl.style.bottom = `${Math.round(window.innerHeight - r.top + 6)}px`;
    } else {
      acEl.style.bottom = 'auto';
      acEl.style.top = `${Math.round(Math.min(window.innerHeight - 250, r.bottom + 6))}px`;
    }
    acEl.classList.add('open');

    const activeRow = acEl.querySelector('.lx-ac-item.on');
    if (activeRow && activeRow.scrollIntoView) activeRow.scrollIntoView({ block: 'nearest' });
  }

  function checkAutocomplete(el) {
    if (!el) return;
    const pos = el.selectionStart || 0;
    if (pos !== (el.selectionEnd || 0)) {
      closeAC();
      return;
    }
    const before = el.value.slice(0, pos);
    const m = before.match(/(\\[a-zA-Z]*)$/);
    if (!m) {
      closeAC();
      return;
    }
    const token = m[1].toLowerCase();
    const rawKey = token.slice(1);
    const matches = AC_COMMANDS.filter((s) => {
      const cmdLow = s.cmd.toLowerCase();
      return cmdLow.startsWith(token) || (rawKey.length >= 2 && cmdLow.includes(rawKey));
    }).slice(0, 10);
    if (!matches.length) {
      closeAC();
      return;
    }
    acItems = matches;
    acIdx = 0;
    acMatch = { start: pos - m[1].length, end: pos };
    renderAC();
  }

  document.addEventListener('focusin', (e) => {
    if (!isMathField(e.target)) return;
    clearTimeout(hideBarTimer);
    activeEl = e.target;
    barDismissed = false;
    ensureUI();
    barEl.classList.add('show');
  });

  document.addEventListener('focusout', () => {
    hideBarTimer = setTimeout(() => {
      closeAC();
      if (barEl) barEl.classList.remove('show');
    }, 140);
  });

  document.addEventListener('input', (e) => {
    if (e.target === activeEl && isMathField(e.target)) {
      ensureUI();
      checkAutocomplete(e.target);
    }
  });

  document.addEventListener('keydown', (e) => {
    if (!acEl || !acEl.classList.contains('open') || !acItems.length) return;
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      acIdx = (acIdx + 1) % acItems.length;
      renderAC();
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      acIdx = (acIdx - 1 + acItems.length) % acItems.length;
      renderAC();
    } else if (e.key === 'Tab' || e.key === 'Enter') {
      e.preventDefault();
      const pick = acItems[acIdx];
      if (pick && activeEl && acMatch) insertSnippet(activeEl, pick.cmd, acMatch);
      closeAC();
    } else if (e.key === 'Escape') {
      e.preventDefault();
      closeAC();
    }
  });

  document.addEventListener('click', (e) => {
    if (acEl && acEl.classList.contains('open') && e.target !== activeEl && !acEl.contains(e.target)) {
      closeAC();
    }
  });

  window.addEventListener('scroll', () => {
    if (acEl && acEl.classList.contains('open')) closeAC();
  }, true);
})();
