/* =====================================================================
 * Power Tools Suite for Trình soạn đề thi Tin học
 * Includes:
 *   1. Exam Linter ("Kiểm tra nhanh lỗi đề thi")
 *   2. Ctrl+K Global Command Palette & Problem Search
 *   3. Exam-level Undo / Redo (Ctrl+Z / Ctrl+Y outside text inputs)
 *   4. Orphan "— HẾT —" page-break warning badge
 *   5. Lite / Projector Mode toggle (disables heavy animations/cursor)
 *   6. Copy problem metadata for Sinh Test
 *   7. 7-day Auto-backup reminder toast
 * ===================================================================== */
(function () {
  'use strict';

  const LITE_KEY = 'printpdf_lite_mode_v1';
  const BACKUP_AT_KEY = 'printpdf_last_backup_at';
  const BACKUP_REMIND_MS = 7 * 24 * 60 * 60 * 1000;

  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function normVi(s) {
    return String(s || '')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/đ/g, 'd')
      .replace(/Đ/g, 'D')
      .toLowerCase();
  }

  function getBridgeState() {
    try {
      const b = window.__aiStudioBridge;
      return b && b.getCurrentState ? b.getCurrentState() : null;
    } catch {
      return null;
    }
  }

  // ---------- 1. Lite / Projector Mode ----------
  function isLiteMode() {
    try { return localStorage.getItem(LITE_KEY) === '1'; } catch { return false; }
  }

  function applyLiteMode(on) {
    document.body.classList.toggle('ui-lite-mode', !!on);
    try { localStorage.setItem(LITE_KEY, on ? '1' : '0'); } catch {}
    const btn = document.getElementById('ptLiteBtn');
    if (btn) {
      btn.classList.toggle('on', !!on);
      btn.innerHTML = on
        ? '<i class="fa-solid fa-bolt"></i><span>Nhẹ</span>'
        : '<i class="fa-solid fa-wand-magic-sparkles"></i><span>FX</span>';
      btn.title = on ? 'Đang bật chế độ nhẹ (tắt nền động & con trỏ Pokémon)' : 'Bật chế độ nhẹ cho máy yếu / máy chiếu';
    }
  }

  // ---------- 2. Exam Linter ----------
  function countUnmatchedDollar(text) {
    if (!text) return 0;
    // Strip escaped \$ and code fences ```...```
    const cleaned = String(text)
      .replace(/```[\s\S]*?```/g, '')
      .replace(/\\\$/g, '')
      .replace(/\$\$/g, '');
    const m = cleaned.match(/\$/g);
    return m ? m.length % 2 : 0;
  }

  function runExamLinter() {
    const st = getBridgeState();
    const val = (id) => {
      const el = document.getElementById(id);
      return el ? String(el.value || '').trim() : '';
    };
    const meta = (st && st.meta) || {};
    const body = (st && st.body) || {};
    const subs = (st && Array.isArray(st.sub) ? st.sub : []);
    const ios = (st && Array.isArray(st.io) ? st.io : []);

    const title = meta['f-title'] || val('f-title');
    const file = meta['f-file'] || val('f-file');
    const code = meta['f-code'] || val('f-code');
    const time = meta['f-time'] || val('f-time');
    const mem = meta['f-mem'] || val('f-mem');

    const issues = [];
    const add = (level, msg, targetId, detail) => issues.push({ level, msg, targetId, detail: detail || '' });

    if (!title) add('err', 'Thiêu tiêu đề bài', 'f-title', 'Hãy nhập tên bài thi.');
    else add('ok', `Tiêu đề: ${title}`, 'f-title');

    if (!code) add('warn', 'Thiếu mã bài (code)', 'f-code', 'Nên điền mã bài viết hoa, vd: WAVEDASH.');
    if (!file) add('warn', 'Thiếu tên file dữ liệu (.INP/.OUT)', 'f-file', 'Vd: BAI1.* hoặc BAI1.INP / BAI1.OUT.');
    if (!time) add('warn', 'Thiếu giới hạn thời gian', 'f-time', 'Vd: 1 giây / test.');
    if (!mem) add('warn', 'Thiếu giới hạn bộ nhớ', 'f-mem', 'Vd: 256 MB.');

    const fieldsToCheck = [
      ['Mô tả', 'f-desc', body['f-desc'] || val('f-desc')],
      ['Yêu cầu', 'f-requirement', body['f-requirement'] || val('f-requirement')],
      ['Định dạng Input', 'f-input-req', body['f-input-req'] || val('f-input-req')],
      ['Định dạng Output', 'f-output-req', body['f-output-req'] || val('f-output-req')],
      ['Ràng buộc chung', 'f-gcons', body['f-gcons'] || val('f-gcons')],
      ['Ghi chú', 'f-note', (st && st.note && st.note['f-note']) || val('f-note')],
    ];

    fieldsToCheck.forEach(([label, id, txt]) => {
      if (countUnmatchedDollar(txt)) {
        add('err', `Dấu $ bị lẻ ở "${label}"`, id, 'Có thể bạn quên đóng công thức LaTeX $...$');
      }
    });

    if (!(body['f-desc'] || val('f-desc')) && !(body['f-requirement'] || val('f-requirement'))) {
      add('warn', 'Cả Mô tả và Yêu cầu đều đang trống', 'f-desc');
    }

    // Subtask check
    if (subs.length) {
      let sum = 0;
      let numericCount = 0;
      let badMath = false;
      subs.forEach((s) => {
        if (countUnmatchedDollar(s.cond) || countUnmatchedDollar(s.desc)) badMath = true;
        const pct = String(s.desc || '').match(/(\d+(?:[.,]\d+)?)\s*%/);
        if (pct) {
          sum += parseFloat(pct[1].replace(',', '.'));
          numericCount++;
        }
      });
      if (badMath) add('err', 'Dấu $ bị lẻ trong phần Subtask', null, 'Kiểm tra lại công thức ràng buộc subtask.');
      if (numericCount === subs.length && numericCount > 0) {
        if (Math.abs(sum - 100) > 0.01) {
          add('warn', `Tổng % các subtask là ${sum}% (khác 100%)`, null, 'Hãy kiểm tra lại phân bổ điểm.');
        } else {
          add('ok', `Tổng điểm ${subs.length} subtask = 100%`, null);
        }
      }
    }

    // Sample test check
    const validIO = ios.filter((t) => String(t.input || '').trim() || String(t.output || '').trim());
    if (!validIO.length) {
      add('warn', 'Chưa có test mẫu nào', null, 'Nên thêm ít nhất 1 cặp Input / Output mẫu.');
    } else {
      const half = validIO.filter((t) => !String(t.input || '').trim() || !String(t.output || '').trim());
      if (half.length) {
        add('warn', `Có ${half.length} test mẫu thiếu Input hoặc Output`, null);
      } else {
        add('ok', `Có ${validIO.length} test mẫu đầy đủ`, null);
      }
    }

    return issues;
  }

  // ---------- 3. Shared Modal Helper ----------
  function ensureBackdrop() {
    let bd = document.getElementById('ptBackdrop');
    if (bd) return bd;
    bd = document.createElement('div');
    bd.id = 'ptBackdrop';
    bd.className = 'pt-backdrop no-print';
    bd.innerHTML = '<div class="pt-modal" id="ptModal" role="dialog" aria-modal="true"></div>';
    document.body.appendChild(bd);
    bd.addEventListener('click', (e) => {
      if (e.target === bd) closeModal();
    });
    return bd;
  }

  function closeModal() {
    const bd = document.getElementById('ptBackdrop');
    if (bd) bd.classList.remove('open');
  }

  function openLinterModal() {
    const bd = ensureBackdrop();
    const modal = bd.querySelector('#ptModal');
    const issues = runExamLinter();
    const errs = issues.filter((x) => x.level === 'err').length;
    const warns = issues.filter((x) => x.level === 'warn').length;

    modal.innerHTML = `
      <div class="pt-head">
        <span><i class="fa-solid fa-stethoscope"></i> Kiểm tra nhanh lỗi đề thi (${errs} lỗi · ${warns} cảnh báo)</span>
        <button type="button" class="pt-close" id="ptCloseBtn" aria-label="Đóng"><i class="fa-solid fa-xmark"></i></button>
      </div>
      <div class="pt-list">
        ${issues
          .map((it) => {
            const label = it.level === 'err' ? 'LỖI' : it.level === 'warn' ? 'CHÚ Ý' : 'ỔN';
            return `
              <button type="button" class="pt-item" data-jump="${esc(it.targetId || '')}">
                <div style="min-width:0">
                  <div style="font-weight:700">${esc(it.msg)}</div>
                  ${it.detail ? `<div style="font-size:.72rem;opacity:.75;margin-top:2px">${esc(it.detail)}</div>` : ''}
                </div>
                <span class="pt-badge ${it.level}">${label}</span>
              </button>
            `;
          })
          .join('')}
      </div>
      <div class="pt-foot">
        <span>Bấm vào dòng có lỗi để nhảy tới ô nhập tương ứng</span>
        <button type="button" class="pt-top-btn" id="ptCopySinhtest"><i class="fa-regular fa-copy"></i> Copy thông số Sinh Test</button>
      </div>
    `;

    modal.querySelector('#ptCloseBtn').onclick = closeModal;
    modal.querySelector('#ptCopySinhtest').onclick = copySinhtestMeta;
    modal.querySelectorAll('[data-jump]').forEach((btn) => {
      btn.onclick = () => {
        const id = btn.dataset.jump;
        if (!id) return;
        const target = document.getElementById(id);
        closeModal();
        if (target) {
          target.scrollIntoView({ behavior: 'smooth', block: 'center' });
          setTimeout(() => target.focus(), 200);
        }
      };
    });

    bd.classList.add('open');
  }

  // ---------- 4. Copy Problem Metadata for Sinh Test ----------
  async function copySinhtestMeta() {
    const st = getBridgeState();
    const meta = (st && st.meta) || {};
    const title = meta['f-title'] || (document.getElementById('f-title') || {}).value || '';
    const code = meta['f-code'] || (document.getElementById('f-code') || {}).value || '';
    const file = meta['f-file'] || (document.getElementById('f-file') || {}).value || '';
    const time = meta['f-time'] || (document.getElementById('f-time') || {}).value || '';
    const mem = meta['f-mem'] || (document.getElementById('f-mem') || {}).value || '';
    const summary = `Bài: ${title || '(chưa tên)'} | Mã: ${code || '—'} | File: ${file || '—'} | TL: ${time || '—'} | ML: ${mem || '—'}`;
    try {
      await navigator.clipboard.writeText(summary);
      showMiniToast(`Đã copy thông số Sinh Test: ${esc(code || title || 'OK')}`);
    } catch {
      alert(summary);
    }
  }

  function showMiniToast(msg) {
    if (typeof window.showPokeToast === 'function') {
      window.showPokeToast(msg, { html: true });
      return;
    }
    let t = document.getElementById('ptToast');
    if (!t) {
      t = document.createElement('div');
      t.id = 'ptToast';
      t.className = 'no-print';
      t.style.cssText = 'position:fixed;right:20px;bottom:84px;z-index:130;background:#0F172A;color:#F8FAFC;padding:.55rem .9rem;border-radius:10px;font-size:.78rem;font-weight:600;box-shadow:0 12px 28px -8px rgba(15,23,42,.5);max-width:340px';
      document.body.appendChild(t);
    }
    t.innerHTML = msg;
    t.style.opacity = '1';
    clearTimeout(t._timer);
    t._timer = setTimeout(() => { t.style.opacity = '0'; }, 2800);
  }

  // ---------- 5. Exam-level Undo / Redo Stack ----------
  const undoStack = [];
  const redoStack = [];
  let lastSnapStr = '';
  const MAX_SNAPS = 25;

  function captureSnapshot() {
    const st = getBridgeState();
    if (!st) return;
    const str = JSON.stringify(st);
    if (str === lastSnapStr) return;
    if (lastSnapStr) {
      undoStack.push(lastSnapStr);
      if (undoStack.length > MAX_SNAPS) undoStack.shift();
      redoStack.length = 0;
    }
    lastSnapStr = str;
  }

  function applySnapshot(str, label) {
    const b = window.__aiStudioBridge;
    if (!b || !b.applyToCurrent) return;
    try {
      const obj = JSON.parse(str);
      lastSnapStr = str;
      b.applyToCurrent(obj, (obj.meta && obj.meta['f-title']) || 'Bài đang mở');
      showMiniToast(label);
    } catch {
      // ignore
    }
  }

  function doUndo() {
    if (!undoStack.length) {
      showMiniToast('Không còn bước để hoàn tác (Undo).');
      return;
    }
    if (lastSnapStr) redoStack.push(lastSnapStr);
    applySnapshot(undoStack.pop(), '<i class="fa-solid fa-rotate-left"></i> Đã hoàn tác đề thi (Undo)');
  }

  function doRedo() {
    if (!redoStack.length) {
      showMiniToast('Không còn bước để làm lại (Redo).');
      return;
    }
    if (lastSnapStr) undoStack.push(lastSnapStr);
    applySnapshot(redoStack.pop(), '<i class="fa-solid fa-rotate-right"></i> Đã làm lại đề thi (Redo)');
  }

  // ---------- 6. Ctrl+K Command Palette & Global Search ----------
  function gatherProblems() {
    const out = [];
    // Harvest clickable problem items in the sidebar/library list
    document.querySelectorAll('#dirList [data-fi][data-pi], #fileList [data-pi], .prob-item, .file-item').forEach((el) => {
      const text = (el.textContent || '').trim().replace(/\s+/g, ' ');
      if (!text || text.length > 140) return;
      out.push({ label: text, el });
    });
    return out;
  }

  function openPaletteModal() {
    const bd = ensureBackdrop();
    const modal = bd.querySelector('#ptModal');

    const actions = [
      { id: 'md', ico: 'fa-brands fa-markdown', label: 'Xuất Markdown chuẩn OJ (VNOJ / DMOJ / CF)', run: () => openMarkdownExportModal() },
      { id: 'share', ico: 'fa-solid fa-link', label: 'Share đề online (link tạm 1h–6h + QR)', run: () => openShareModal() },
      { id: 'shuffle', ico: 'fa-solid fa-shuffle', label: 'Trộn nhiều mã đề (101, 102, 103…)', run: () => openVariantShuffler() },
      { id: 'grid', ico: 'fa-solid fa-table-cells-large', label: 'Lưới bài & thư mục (kéo thả giống Canva)', run: () => openSlideOrganizer() },
      { id: 'lint', ico: 'fa-solid fa-stethoscope', label: 'Kiểm tra nhanh lỗi đề thi (Exam Linter)', run: () => openLinterModal() },
      { id: 'multi', ico: 'fa-regular fa-eye', label: 'Xem trước nhiều bài cùng lúc (cả thư mục)', run: () => { closeModal(); toggleMultiPreview(); } },
      { id: 'printplain', ico: 'fa-solid fa-print', label: 'In thuần văn bản nhiều đề (Ctrl+Shift+P)', run: () => { closeModal(); triggerMultiPlainPrint(); } },
      { id: 'undo', ico: 'fa-solid fa-rotate-left', label: 'Hoàn tác đề thi (Undo)', run: () => { closeModal(); doUndo(); } },
      { id: 'redo', ico: 'fa-solid fa-rotate-right', label: 'Làm lại đề thi (Redo)', run: () => { closeModal(); doRedo(); } },
      { id: 'ai', ico: 'fa-solid fa-wand-magic-sparkles', label: 'Mở khung AI Studio', run: () => { closeModal(); const fab = document.getElementById('aisFab'); if (fab) fab.click(); } },
      { id: 'st', ico: 'fa-solid fa-flask', label: 'Mở Phòng Sinh Test (g++ Render)', run: () => { closeModal(); const b = document.getElementById('btnOpenSinhtest'); if (b) b.click(); } },
      { id: 'stbr', ico: 'fa-solid fa-cubes', label: 'Sinh test kéo thả / Code Gen (/sinhtest-studio)', run: () => { closeModal(); const c = (document.getElementById('f-code')?.value || document.getElementById('f-file')?.value || '').replace(/\.\*$/, '').trim(); window.open(`/sinhtest-studio${c ? `?code=${encodeURIComponent(c)}` : ''}`, '_blank', 'noopener'); } },
      { id: 'copy', ico: 'fa-regular fa-copy', label: 'Copy thông số đề cho Sinh Test', run: () => { closeModal(); copySinhtestMeta(); } },
      { id: 'bk', ico: 'fa-solid fa-download', label: 'Sao lưu toàn bộ dữ liệu (.json)', run: () => { closeModal(); const b = document.getElementById('sgBackupBtn'); if (b) b.click(); } },
      { id: 'cursor', ico: 'fa-solid fa-computer-mouse', label: 'Bật / tắt chuột Pokémon', run: () => { closeModal(); togglePokemonCursor(); } },
      { id: 'lite', ico: isLiteMode() ? 'fa-solid fa-wand-magic-sparkles' : 'fa-solid fa-bolt', label: isLiteMode() ? 'Bật lại hiệu ứng nền Pokémon' : 'Bật chế độ nhẹ (tắt nền động)', run: () => { closeModal(); applyLiteMode(!isLiteMode()); } },
    ];
    const probs = gatherProblems();

    modal.innerHTML = `
      <div class="pt-head">
        <span><i class="fa-solid fa-magnifying-glass"></i> Tìm nhanh &amp; Lệnh (Ctrl+K)</span>
        <button type="button" class="pt-close" id="ptCloseBtn" aria-label="Đóng"><i class="fa-solid fa-xmark"></i></button>
      </div>
      <div class="pt-search-wrap">
        <input type="search" class="pt-search" id="ptSearch" placeholder="Gõ tên bài, lệnh, kiểm tra lỗi, sao lưu…">
      </div>
      <div class="pt-list" id="ptPaletteList"></div>
      <div class="pt-foot">
        <span>↑ ↓ để chọn · Enter để chạy · Esc để đóng</span>
        <span>${probs.length ? `${probs.length} bài` : 'Tất cả lệnh nhanh'}</span>
      </div>
    `;

    const inp = modal.querySelector('#ptSearch');
    const listEl = modal.querySelector('#ptPaletteList');
    modal.querySelector('#ptCloseBtn').onclick = closeModal;

    let visibleItems = [];
    let activeIdx = 0;

    function renderList() {
      const q = normVi(inp.value.trim());
      const aMatch = actions.filter((a) => !q || normVi(a.label).includes(q));
      const pMatch = probs.filter((p) => !q || normVi(p.label).includes(q)).slice(0, 12);

      visibleItems = [];
      let html = '';
      if (aMatch.length) {
        html += '<div class="pt-sec-lbl">Lệnh nhanh</div>';
        aMatch.forEach((a) => {
          const i = visibleItems.length;
          visibleItems.push({ kind: 'act', item: a });
          html += `<button type="button" class="pt-item ${i === activeIdx ? 'active' : ''}" data-idx="${i}"><span><i class="${esc(a.ico || 'fa-solid fa-bolt')}" style="width:18px;text-align:center;margin-right:.35rem;opacity:.85"></i>${esc(a.label)}</span></button>`;
        });
      }
      if (pMatch.length) {
        html += '<div class="pt-sec-lbl">Bài thi trong kho</div>';
        pMatch.forEach((p) => {
          const i = visibleItems.length;
          visibleItems.push({ kind: 'prob', item: p });
          html += `<button type="button" class="pt-item ${i === activeIdx ? 'active' : ''}" data-idx="${i}"><span><i class="fa-regular fa-file-lines" style="width:18px;text-align:center;margin-right:.35rem;opacity:.8"></i>${esc(p.label)}</span><span class="pt-badge ok">Mở</span></button>`;
        });
      }
      if (!visibleItems.length) {
        html = '<div style="padding:1rem;text-align:center;font-size:.8rem;color:#64748B">Không tìm thấy kết quả phù hợp.</div>';
      }
      listEl.innerHTML = html;
      listEl.querySelectorAll('[data-idx]').forEach((btn) => {
        btn.onclick = () => runEntry(+btn.dataset.idx);
      });
    }

    function runEntry(idx) {
      const entry = visibleItems[idx];
      if (!entry) return;
      if (entry.kind === 'act') entry.item.run();
      else {
        closeModal();
        entry.item.el.click();
      }
    }

    inp.addEventListener('input', () => { activeIdx = 0; renderList(); });
    inp.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        activeIdx = Math.min(Math.max(0, visibleItems.length - 1), activeIdx + 1);
        renderList();
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        activeIdx = Math.max(0, activeIdx - 1);
        renderList();
      } else if (e.key === 'Enter') {
        e.preventDefault();
        runEntry(activeIdx);
      }
    });

    renderList();
    bd.classList.add('open');
    setTimeout(() => inp.focus(), 40);
  }

  // ---------- 7. Orphan "— HẾT —" warning removed by user request ----------
  function checkOrphanFooter() {
    const pill = document.getElementById('ptOrphanPill');
    if (pill) pill.remove();
  }

  // ---------- 8. 7-day Auto-Backup Reminder ----------
  function checkBackupReminder() {
    try {
      if (sessionStorage.getItem('pt_bk_reminded') === '1') return;
      const hasData = localStorage.length > 2;
      if (!hasData) return;
      const last = Number(localStorage.getItem(BACKUP_AT_KEY) || 0);
      if (Date.now() - last < BACKUP_REMIND_MS) return;

      sessionStorage.setItem('pt_bk_reminded', '1');
      const toast = document.createElement('div');
      toast.className = 'no-print';
      toast.style.cssText = 'position:fixed;left:18px;bottom:18px;z-index:92;max-width:350px;background:#EFF6FF;color:#1E3A8A;border:1px solid #BFDBFE;border-radius:12px;padding:.65rem .9rem;font-size:.77rem;line-height:1.45;box-shadow:0 12px 28px -10px rgba(37,99,235,.32);display:flex;align-items:center;gap:.6rem';
      toast.innerHTML =
        '<span style="flex:1">Đã hơn 7 ngày bạn chưa sao lưu kho đề thi. Lưu 1 bản JSON dự phòng nhé?</span>' +
        '<button type="button" id="ptBkNow" style="background:#2563EB;color:#fff;border:0;border-radius:8px;padding:.3rem .6rem;font-size:.72rem;font-weight:700;cursor:pointer;white-space:nowrap">Sao lưu</button>' +
        '<button type="button" id="ptBkDismiss" style="background:none;border:0;color:inherit;font-weight:800;cursor:pointer">✕</button>';
      document.body.appendChild(toast);
      toast.querySelector('#ptBkNow').onclick = () => {
        const btn = document.getElementById('sgBackupBtn');
        if (btn) btn.click();
        toast.remove();
      };
      toast.querySelector('#ptBkDismiss').onclick = () => toast.remove();
    } catch {
      // ignore
    }
  }

  function isCursorOn() {
    return window.__pokeCursor && window.__pokeCursor.isEnabled
      ? window.__pokeCursor.isEnabled()
      : localStorage.getItem('printpdf_poke_cursor_off') !== '1';
  }

  function togglePokemonCursor() {
    if (window.__pokeCursor && window.__pokeCursor.toggle) {
      const on = window.__pokeCursor.toggle();
      showMiniToast(on ? '<i class="fa-solid fa-computer-mouse"></i> Đã bật chuột Pokémon' : '<i class="fa-solid fa-computer-mouse"></i> Đã tắt chuột Pokémon (dùng chuột hệ thống)');
      syncUtilStates();
    }
  }

  function toggleMultiPreview() {
    if (typeof window.__previewMultiPlain !== 'function') return;
    const on = window.__previewMultiPlain();
    const stateEl = document.getElementById('ptPmMultiState');
    if (stateEl) {
      stateEl.textContent = on ? 'CẢ THƯ MỤC' : '1 BÀI';
      stateEl.classList.toggle('on', on);
    }
    syncUtilStates();
    showMiniToast(on ? '<i class="fa-regular fa-eye"></i> Đang xem trước toàn bộ bài trong thư mục' : '<i class="fa-regular fa-file-lines"></i> Đã quay lại xem trước 1 bài');
  }

  function triggerMultiPlainPrint() {
    const b = document.getElementById('btnPrintPlain');
    if (b) b.click();
  }

  function syncUtilStates() {
    const curState = document.getElementById('ptUtilCursorState');
    if (curState) {
      const on = isCursorOn();
      curState.textContent = on ? 'BẬT' : 'TẮT';
      curState.classList.toggle('on', on);
    }
    const fxState = document.getElementById('ptUtilFxState');
    if (fxState) {
      const on = !isLiteMode();
      fxState.textContent = on ? 'BẬT' : 'TẮT';
      fxState.classList.toggle('on', on);
    }
  }

  function mountIntoPrintDropdown() {
    const dd = document.getElementById('v2PrintDD');
    const menu = dd && dd.querySelector('.v2-print-menu');
    if (!menu || document.getElementById('ptPmMultiBtn')) return;

    const div = document.createElement('div');
    div.className = 'pt-pm-div';
    menu.appendChild(div);

    const multiBtn = document.createElement('button');
    multiBtn.type = 'button';
    multiBtn.id = 'ptPmMultiBtn';
    multiBtn.className = 'pt-pm-item';
    multiBtn.innerHTML =
      '<span><i class="fa-regular fa-eye" style="width:16px"></i> Xem nhiều bài</span>' +
      '<span class="pt-util-state" id="ptPmMultiState">1 BÀI</span>';
    multiBtn.onclick = () => {
      toggleMultiPreview();
      dd.classList.remove('open');
    };
    menu.appendChild(multiBtn);

    const colorAllBtn = document.createElement('button');
    colorAllBtn.type = 'button';
    colorAllBtn.className = 'pt-pm-item';
    colorAllBtn.innerHTML = '<span><i class="fa-solid fa-table-cells-large" style="width:16px"></i> Sắp xếp lưới bài (Canva)</span>';
    colorAllBtn.onclick = () => {
      dd.classList.remove('open');
      openSlideOrganizer();
    };
    menu.appendChild(colorAllBtn);

    const printColorAllBtn = document.createElement('button');
    printColorAllBtn.type = 'button';
    printColorAllBtn.className = 'pt-pm-item';
    printColorAllBtn.innerHTML = '<span><i class="fa-solid fa-print" style="width:16px"></i> In gộp bản màu (chọn bài)</span>';
    printColorAllBtn.onclick = () => {
      dd.classList.remove('open');
      const b = document.getElementById('btnPrintAll');
      if (b) b.click();
    };
    menu.appendChild(printColorAllBtn);

    const plainAllBtn = document.createElement('button');
    plainAllBtn.type = 'button';
    plainAllBtn.className = 'pt-pm-item';
    plainAllBtn.innerHTML =
      '<span><i class="fa-solid fa-print" style="width:16px"></i> In thuần nhiều đề</span>' +
      '<span class="pt-kbd">Ctrl+Shift+P</span>';
    plainAllBtn.onclick = () => {
      dd.classList.remove('open');
      triggerMultiPlainPrint();
    };
    menu.appendChild(plainAllBtn);

    const shuffleBtn = document.createElement('button');
    shuffleBtn.type = 'button';
    shuffleBtn.className = 'pt-pm-item';
    shuffleBtn.innerHTML = '<span><i class="fa-solid fa-shuffle" style="width:16px"></i> Trộn nhiều mã đề (101, 102…)</span>';
    shuffleBtn.onclick = () => {
      dd.classList.remove('open');
      openVariantShuffler();
    };
    menu.appendChild(shuffleBtn);

    const shareBtn = document.createElement('button');
    shareBtn.type = 'button';
    shareBtn.className = 'pt-pm-item';
    shareBtn.innerHTML = '<span><i class="fa-solid fa-link" style="width:16px"></i> Share link tạm (1h–6h)</span>';
    shareBtn.onclick = () => {
      dd.classList.remove('open');
      openShareModal();
    };
    menu.appendChild(shareBtn);

    const mdBtn = document.createElement('button');
    mdBtn.type = 'button';
    mdBtn.className = 'pt-pm-item';
    mdBtn.innerHTML = '<span><i class="fa-brands fa-markdown" style="width:16px"></i> Xuất Markdown (VNOJ/OJ)</span>';
    mdBtn.onclick = () => {
      dd.classList.remove('open');
      openMarkdownExportModal();
    };
    menu.appendChild(mdBtn);

    const ansBtn = document.createElement('button');
    ansBtn.type = 'button';
    ansBtn.className = 'pt-pm-item';
    ansBtn.innerHTML = '<span><i class="fa-regular fa-lightbulb" style="width:16px"></i> Xuất PDF đáp án</span>';
    ansBtn.onclick = () => {
      dd.classList.remove('open');
      const b = document.getElementById('btnPrintAnswerKey');
      if (b) b.click();
    };
    menu.appendChild(ansBtn);

    const setupBtn = document.createElement('button');
    setupBtn.type = 'button';
    setupBtn.className = 'pt-pm-item';
    setupBtn.innerHTML = '<span><i class="fa-solid fa-sliders" style="width:16px"></i> Lề / tỷ lệ trang in…</span>';
    setupBtn.onclick = () => {
      dd.classList.remove('open');
      const b = document.getElementById('btnPrintSetup');
      if (b) b.click();
    };
    menu.appendChild(setupBtn);
  }

  // ---------- Mount Smart Compact Topbar (⌘ Ctrl+K + Tiện ích ▾) ----------
  function mountTopbarButtons() {
    const anchor = document.getElementById('btnOpenSinhtest') || document.getElementById('btnStartTour') || document.getElementById('btnThemeToggle');
    if (!anchor || !anchor.parentElement) return;

    if (!document.getElementById('ptSearchBtn')) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.id = 'ptSearchBtn';
      btn.className = 'pt-top-btn';
      btn.title = 'Tìm nhanh & Lệnh (Ctrl+K)';
      btn.innerHTML = '<i class="fa-solid fa-magnifying-glass"></i><span class="pt-kbd">Ctrl+K</span>';
      btn.onclick = openPaletteModal;
      anchor.parentElement.insertBefore(btn, anchor);
    }

    if (!document.getElementById('ptUtilWrap')) {
      const wrap = document.createElement('div');
      wrap.id = 'ptUtilWrap';
      wrap.className = 'pt-util-wrap';
      wrap.innerHTML = `
        <button type="button" class="pt-top-btn" id="ptUtilToggle" title="Mở menu tiện ích">
          <i class="fa-solid fa-gear"></i><span>Tiện ích</span><i class="fa-solid fa-chevron-down" style="font-size:.62rem"></i>
        </button>
        <div class="pt-util-menu" role="menu">
          <button type="button" class="pt-util-item" id="ptUtilGrid"><span><i class="fa-solid fa-table-cells-large" style="width:16px"></i> Lưới bài &amp; thư mục (Canva)</span></button>
          <button type="button" class="pt-util-item" id="ptUtilShuffle"><span><i class="fa-solid fa-shuffle" style="width:16px"></i> Trộn nhiều mã đề (101, 102…)</span></button>
          <button type="button" class="pt-util-item" id="ptUtilShare"><span><i class="fa-solid fa-link" style="width:16px"></i> Share link tạm (1h–6h)</span></button>
          <button type="button" class="pt-util-item" id="ptUtilMd"><span><i class="fa-brands fa-markdown" style="width:16px"></i> Xuất Markdown (VNOJ/OJ)</span></button>
          <button type="button" class="pt-util-item" id="ptUtilLint"><span><i class="fa-solid fa-stethoscope" style="width:16px"></i> Kiểm tra lỗi đề thi</span></button>
          <button type="button" class="pt-util-item" id="ptUtilBrowserGen"><span><i class="fa-solid fa-cubes" style="width:16px"></i> Sinh test kéo thả (Trình duyệt)</span></button>
          <div class="pt-util-div"></div>
          <button type="button" class="pt-util-item" id="ptUtilCursor">
            <span><i class="fa-solid fa-computer-mouse" style="width:16px"></i> Chuột Pokémon</span>
            <span class="pt-util-state" id="ptUtilCursorState">BẬT</span>
          </button>
          <button type="button" class="pt-util-item" id="ptUtilFx">
            <span><i class="fa-solid fa-wand-magic-sparkles" style="width:16px"></i> Hiệu ứng nền động</span>
            <span class="pt-util-state" id="ptUtilFxState">BẬT</span>
          </button>
          <div class="pt-util-div"></div>
          <button type="button" class="pt-util-item" id="ptUtilTour"><span><i class="fa-regular fa-circle-question" style="width:16px"></i> Hướng dẫn Tour</span></button>
        </div>
      `;
      anchor.parentElement.insertBefore(wrap, anchor);

      const toggle = wrap.querySelector('#ptUtilToggle');
      toggle.onclick = (e) => {
        e.stopPropagation();
        syncUtilStates();
        wrap.classList.toggle('open');
      };
      document.addEventListener('click', (e) => {
        if (!wrap.contains(e.target)) wrap.classList.remove('open');
      });

      wrap.querySelector('#ptUtilGrid').onclick = () => { wrap.classList.remove('open'); openSlideOrganizer(); };
      wrap.querySelector('#ptUtilShuffle').onclick = () => { wrap.classList.remove('open'); openVariantShuffler(); };
      wrap.querySelector('#ptUtilShare').onclick = () => { wrap.classList.remove('open'); openShareModal(); };
      wrap.querySelector('#ptUtilMd').onclick = () => { wrap.classList.remove('open'); openMarkdownExportModal(); };
      wrap.querySelector('#ptUtilLint').onclick = () => { wrap.classList.remove('open'); openLinterModal(); };
      wrap.querySelector('#ptUtilBrowserGen').onclick = () => {
        wrap.classList.remove('open');
        const c = (document.getElementById('f-code')?.value || document.getElementById('f-file')?.value || '').replace(/\.\*$/, '').trim();
        window.open(`/sinhtest-studio${c ? `?code=${encodeURIComponent(c)}` : ''}`, '_blank', 'noopener');
      };
      wrap.querySelector('#ptUtilCursor').onclick = () => togglePokemonCursor();
      wrap.querySelector('#ptUtilFx').onclick = () => { applyLiteMode(!isLiteMode()); syncUtilStates(); };
      wrap.querySelector('#ptUtilTour').onclick = () => {
        wrap.classList.remove('open');
        const t = document.getElementById('btnStartTour');
        if (t) t.click();
      };
      syncUtilStates();
    }

    mountIntoPrintDropdown();
  }

  // ---------- 9. Floating Multitask Quick-Connect Hub (above AI FAB) ----------
  const HUB_KEY = 'printpdf_hub_links_v1';
  const DEFAULT_HUB_LINKS = [
    { name: 'Yuantiji', url: 'https://yuantiji.ac/', ico: '📘', builtin: true },
    { name: 'Dragonite Library', url: 'https://dragonitelibrary.vercel.app/', ico: '🐉', builtin: true },
    { name: 'Codeforces', url: 'https://codeforces.com/', ico: '🏆', builtin: true },
    { name: 'CSES Problem Set', url: 'https://cses.fi/problemset/', ico: '📚', builtin: true },
    { name: 'VNOJ', url: 'https://oj.vnoi.info/', ico: '🇻🇳', builtin: true },
  ];

  function loadHubLinks() {
    try {
      const saved = JSON.parse(localStorage.getItem(HUB_KEY) || 'null');
      if (Array.isArray(saved) && saved.length) return saved;
    } catch {
      // ignore
    }
    return DEFAULT_HUB_LINKS.slice();
  }

  function saveHubLinks(list) {
    try {
      localStorage.setItem(HUB_KEY, JSON.stringify(list));
    } catch {
      // ignore
    }
  }

  function mountQuickHub() {
    if (document.getElementById('ptHubFab')) return;

    const fab = document.createElement('button');
    fab.type = 'button';
    fab.id = 'ptHubFab';
    fab.className = 'pt-hub-fab no-print';
    fab.title = 'Kết nối nhanh đa nhiệm (Yuantiji, Dragonite Library, ...)';
    fab.setAttribute('aria-label', 'Mở menu kết nối nhanh');
    fab.innerHTML = '<i class="fa-solid fa-grid-2" aria-hidden="true"></i><svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="3" y="3" width="7" height="7" rx="2"/><rect x="14" y="3" width="7" height="7" rx="2"/><rect x="3" y="14" width="7" height="7" rx="2"/><rect x="14" y="14" width="7" height="7" rx="2"/></svg>';

    const pop = document.createElement('div');
    pop.id = 'ptHubPop';
    pop.className = 'pt-hub-pop no-print';
    pop.innerHTML = `
      <div class="pt-hub-head">
        <span><i class="fa-solid fa-globe"></i> Kết nối nhanh</span>
        <button type="button" class="pt-close" id="ptHubReset" title="Khôi phục danh sách mặc định" style="width:auto;padding:0 6px;font-size:.68rem"><i class="fa-solid fa-rotate-left"></i> Mặc định</button>
      </div>
      <div class="pt-hub-list" id="ptHubList"></div>
      <form class="pt-hub-add" id="ptHubForm">
        <input type="text" id="ptHubName" placeholder="Tên web (vd: AtCoder)" maxlength="40" required>
        <input type="url" id="ptHubUrl" placeholder="https://..." required>
        <button type="submit" class="pt-hub-add-btn">+ Thêm liên kết</button>
      </form>
    `;

    document.body.appendChild(fab);
    document.body.appendChild(pop);

    // Ensure only the crisp inline SVG shows (in case FontAwesome lacks fa-grid-2)
    const oldIco = fab.querySelector('i');
    if (oldIco) oldIco.remove();

    const listEl = pop.querySelector('#ptHubList');
    const formEl = pop.querySelector('#ptHubForm');
    const nameInp = pop.querySelector('#ptHubName');
    const urlInp = pop.querySelector('#ptHubUrl');

    function getFaviconUrl(rawUrl) {
      try {
        const u = new URL(rawUrl);
        return `https://www.google.com/s2/favicons?domain=${encodeURIComponent(u.hostname)}&sz=64`;
      } catch {
        return '';
      }
    }

    function renderHub() {
      const links = loadHubLinks();
      listEl.innerHTML = links
        .map(
          (item, i) => {
            const fav = getFaviconUrl(item.url);
            const fallback = esc(item.ico || '🔗');
            const icoHtml = fav
              ? `<img class="pt-hub-fav" src="${esc(fav)}" alt="" loading="lazy" onerror="this.remove();this.parentElement.textContent='${fallback}'">`
              : fallback;
            return `
          <div style="display:flex;align-items:center;gap:2px">
            <a class="pt-hub-link" href="${esc(item.url)}" target="_blank" rel="noopener noreferrer" style="flex:1;min-width:0">
              <span class="pt-hub-link-main">
                <span class="pt-hub-ico-box">${icoHtml}</span>
                <span style="min-width:0;overflow:hidden">
                  <span style="display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(item.name)}</span>
                  <span class="pt-hub-link-url">${esc(String(item.url).replace(/^https?:\/\//, ''))}</span>
                </span>
              </span>
            </a>
            <button type="button" class="pt-hub-del" data-del="${i}" title="Xoá liên kết">✕</button>
          </div>`;
          },
        )
        .join('');

      listEl.querySelectorAll('[data-del]').forEach((btn) => {
        btn.onclick = (e) => {
          e.stopPropagation();
          const idx = +btn.dataset.del;
          const next = loadHubLinks().filter((_, j) => j !== idx);
          saveHubLinks(next);
          renderHub();
        };
      });
    }

    function closeHub() {
      pop.classList.remove('open');
      fab.classList.remove('open');
    }

    fab.onclick = (e) => {
      e.stopPropagation();
      const willOpen = !pop.classList.contains('open');
      pop.classList.toggle('open', willOpen);
      fab.classList.toggle('open', willOpen);
    };

    document.addEventListener('click', (e) => {
      if (!pop.contains(e.target) && !fab.contains(e.target)) closeHub();
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') closeHub();
    });

    formEl.addEventListener('submit', (e) => {
      e.preventDefault();
      const name = nameInp.value.trim();
      let url = urlInp.value.trim();
      if (!name || !url) return;
      if (!/^https?:\/\//i.test(url)) url = `https://${url}`;
      const list = loadHubLinks();
      list.push({ name, url, ico: '🔗' });
      saveHubLinks(list);
      nameInp.value = '';
      urlInp.value = '';
      renderHub();
    });

    pop.querySelector('#ptHubReset').onclick = () => {
      saveHubLinks(DEFAULT_HUB_LINKS.slice());
      renderHub();
    };

    renderHub();
  }

  // ---------- 10. Canva-style Slide Grid Organizer (Problems & Folders) ----------
  function openSlideOrganizer() {
    const bridge = window.__slideOrganizerBridge;
    if (!bridge) {
      showMiniToast('Chưa sẵn sàng dữ liệu thư mục — thử lại sau 1 giây.');
      return;
    }
    const bd = ensureBackdrop();
    const modal = bd.querySelector('#ptModal');
    modal.classList.add('pt-grid-modal');

    let dragKind = '';
    let dragFrom = -1;

    function renderGrid() {
      const snap = bridge.getAll();
      const fi = snap.activeFolderIdx;
      const curFolder = snap.folders[fi] || { name: '', problems: [], activeProblemIdx: 0 };

      modal.innerHTML = `
        <div class="pt-head">
          <span><i class="fa-solid fa-table-cells-large"></i> Lưới bài &amp; thư mục (kéo thả đổi thứ tự giống Canva)</span>
          <button type="button" class="pt-close" id="ptCloseBtn" aria-label="Đóng"><i class="fa-solid fa-xmark"></i></button>
        </div>
        <div class="pt-grid-folders" id="ptGridFolders">
          ${snap.folders
            .map(
              (f) => `
            <button type="button" class="pt-gfolder ${f.fi === fi ? 'active' : ''}" draggable="true" data-fi="${f.fi}">
              <span><i class="fa-regular fa-folder"></i> ${esc(f.name)}</span>
              <span style="opacity:.75;font-size:.68rem">(${f.problems.length})</span>
            </button>`,
            )
            .join('')}
        </div>
        <div class="pt-grid-body" id="ptGridBody">
          ${curFolder.problems
            .map(
              (p) => `
            <div class="pt-slide ${p.pi === curFolder.activeProblemIdx ? 'active' : ''}" draggable="true" data-pi="${p.pi}">
              <div style="display:flex;flex-direction:column;min-height:0;flex:1">
                <div style="display:flex;align-items:center;justify-content:space-between">
                  <span class="pt-slide-num">#${p.pi + 1}</span>
                  <span style="font-size:.62rem;font-weight:700;color:#64748B">${esc(p.code || '')}</span>
                </div>
                <div class="pt-slide-title">${esc(p.name)}</div>
                <div class="pt-slide-meta">${esc(p.file || 'Chưa đặt tên file')}${p.time ? ` · ${esc(p.time)}` : ''}</div>
                ${(() => {
                  const ptg = window.__problemTags;
                  if (!ptg || !p.metaTags) return '';
                  const mt = ptg.normalize(p.metaTags);
                  const badges = [];
                  if (mt.difficulty) {
                    const d = ptg.getDiffInfo(mt.difficulty);
                    badges.push(`<span class="ptg-mini" style="--tc:${d.color}">${esc(d.label)}</span>`);
                  }
                  mt.tags.slice(0, 3).forEach((t) => {
                    badges.push(`<span class="ptg-mini" style="--tc:${ptg.getTagColor(t)}">${esc(t)}</span>`);
                  });
                  return badges.length ? `<div class="ptg-chip-tags" style="margin:.18rem 0 .25rem">${badges.join('')}</div>` : '';
                })()}
                <div class="pt-slide-pv">${p.snippet ? esc(p.snippet) : '<span style="opacity:.55;font-style:italic">Chưa có nội dung mô tả…</span>'}</div>
              </div>
              <div class="pt-slide-foot">
                <span>${p.subs} sub · ${p.ios} test</span>
                <span style="display:inline-flex;gap:3px">
                  <button type="button" class="pt-slide-mv" data-mv="-1" data-idx="${p.pi}" ${p.pi === 0 ? 'disabled' : ''} title="Chuyển sang trái">←</button>
                  <button type="button" class="pt-slide-mv" data-mv="1" data-idx="${p.pi}" ${p.pi === curFolder.problems.length - 1 ? 'disabled' : ''} title="Chuyển sang phải">→</button>
                </span>
              </div>
            </div>`,
            )
            .join('')}
        </div>
        <div class="pt-foot">
          <span>Kéo thả ô vuông hoặc bấm ← → để đổi thứ tự nhanh · Bấm vào ô để mở bài</span>
          <span>Thư mục: <b>${esc(curFolder.name)}</b> (${curFolder.problems.length} bài)</span>
        </div>
      `;

      modal.querySelector('#ptCloseBtn').onclick = () => {
        modal.classList.remove('pt-grid-modal');
        closeModal();
      };

      // Folder click & drag reorder
      modal.querySelectorAll('.pt-gfolder').forEach((el) => {
        const fIdx = +el.dataset.fi;
        el.onclick = () => {
          bridge.switchFolder(fIdx);
          renderGrid();
        };
        el.addEventListener('dragstart', (e) => {
          dragKind = 'folder';
          dragFrom = fIdx;
          e.dataTransfer.effectAllowed = 'move';
        });
        el.addEventListener('dragover', (e) => {
          if (dragKind !== 'folder') return;
          e.preventDefault();
          el.classList.add('drag-over');
        });
        el.addEventListener('dragleave', () => el.classList.remove('drag-over'));
        el.addEventListener('drop', (e) => {
          if (dragKind !== 'folder') return;
          e.preventDefault();
          el.classList.remove('drag-over');
          if (dragFrom !== -1 && dragFrom !== fIdx) {
            bridge.reorderFolder(dragFrom, fIdx);
            renderGrid();
          }
          dragKind = '';
          dragFrom = -1;
        });
      });

      // Slide cards click, move buttons & drag reorder
      modal.querySelectorAll('.pt-slide-mv').forEach((btn) => {
        btn.onclick = (e) => {
          e.stopPropagation();
          const idx = +btn.dataset.idx;
          const dir = +btn.dataset.mv;
          bridge.reorderProblem(fi, idx, idx + dir);
          renderGrid();
        };
      });

      modal.querySelectorAll('.pt-slide').forEach((card) => {
        const pIdx = +card.dataset.pi;
        card.onclick = () => {
          bridge.openProblem(fi, pIdx);
          modal.classList.remove('pt-grid-modal');
          closeModal();
        };
        card.addEventListener('dragstart', (e) => {
          dragKind = 'prob';
          dragFrom = pIdx;
          card.classList.add('dragging');
          e.dataTransfer.effectAllowed = 'move';
        });
        card.addEventListener('dragend', () => {
          card.classList.remove('dragging');
          modal.querySelectorAll('.drag-over').forEach((x) => x.classList.remove('drag-over'));
        });
        card.addEventListener('dragover', (e) => {
          if (dragKind !== 'prob') return;
          e.preventDefault();
          card.classList.add('drag-over');
        });
        card.addEventListener('dragleave', () => card.classList.remove('drag-over'));
        card.addEventListener('drop', (e) => {
          if (dragKind !== 'prob') return;
          e.preventDefault();
          card.classList.remove('drag-over');
          if (dragFrom !== -1 && dragFrom !== pIdx) {
            bridge.reorderProblem(fi, dragFrom, pIdx);
            renderGrid();
          }
          dragKind = '';
          dragFrom = -1;
        });
      });
    }

    bd.addEventListener('click', (e) => {
      if (e.target === bd) modal.classList.remove('pt-grid-modal');
    }, { once: true });

    renderGrid();
    bd.classList.add('open');
  }

  function mountLeftNavGridBtn() {
    if (document.getElementById('ptNavGridBtn')) return;
    const dock = document.getElementById('navDock');
    if (!dock) return;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.id = 'ptNavGridBtn';
    btn.className = 'pt-nav-grid-btn no-print';
    btn.title = 'Lưới bài & thư mục (kéo thả giống Canva)';
    btn.innerHTML = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/></svg><span>Lưới</span>';
    btn.onclick = openSlideOrganizer;
    dock.appendChild(btn);
  }

  // ---------- 11. Multi-Variant Exam Shuffler (101, 102, 103...) ----------
  function shuffleArray(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = a[i];
      a[i] = a[j];
      a[j] = tmp;
    }
    return a;
  }

  function openVariantShuffler() {
    const bridge = window.__slideOrganizerBridge;
    if (!bridge || typeof window.__printExamVariants !== 'function') {
      showMiniToast('Chưa sẵn sàng dữ liệu đề — thử lại sau 1 giây.');
      return;
    }
    const snap = bridge.getAll();
    const folder = snap.folders[snap.activeFolderIdx] || { name: '', problems: [] };
    const probs = folder.problems || [];
    if (probs.length < 2) {
      showMiniToast('Cần ít nhất 2 bài trong thư mục đang mở để trộn mã đề.');
      return;
    }

    const bd = ensureBackdrop();
    const modal = bd.querySelector('#ptModal');
    modal.classList.add('pt-grid-modal');

    let variants = [];
    let codesText = '101, 102, 103';
    let keepFirst = false;
    let printMode = 'plain';

    function generateVariants() {
      const rawCodes = codesText.split(/[,\s;]+/).map((s) => s.trim()).filter(Boolean);
      const codes = rawCodes.length ? rawCodes : ['101', '102', '103'];
      const baseIdx = probs.map((_, i) => i);
      const used = new Set();
      variants = codes.map((code) => {
        let order;
        let tries = 0;
        do {
          if (keepFirst && baseIdx.length > 2) {
            order = [baseIdx[0]].concat(shuffleArray(baseIdx.slice(1)));
          } else {
            order = shuffleArray(baseIdx);
          }
          tries++;
        } while (used.has(order.join(',')) && tries < 20);
        used.add(order.join(','));
        return { code, order };
      });
    }

    function renderModal() {
      modal.innerHTML = `
        <div class="pt-head">
          <span><i class="fa-solid fa-shuffle"></i> Trộn nhiều mã đề — Thư mục: ${esc(folder.name)} (${probs.length} bài)</span>
          <button type="button" class="pt-close" id="ptCloseBtn" aria-label="Đóng"><i class="fa-solid fa-xmark"></i></button>
        </div>
        <div style="padding:.85rem 1rem;border-bottom:1px solid #E2E8F0;display:flex;flex-wrap:wrap;gap:.65rem;align-items:flex-end">
          <label style="flex:1 1 200px;font-size:.74rem;font-weight:700;display:flex;flex-direction:column;gap:.25rem">
            <span>Danh sách mã đề (ngăn cách dấu phẩy)</span>
            <input type="text" id="ptVarCodes" class="pt-search" style="padding:.4rem .65rem;font-size:.82rem" value="${esc(codesText)}" placeholder="101, 102, 103">
          </label>
          <label style="font-size:.74rem;font-weight:700;display:flex;flex-direction:column;gap:.25rem">
            <span>Kiểu in</span>
            <select id="ptVarMode" class="pt-search" style="padding:.4rem .65rem;font-size:.8rem">
              <option value="plain" ${printMode === 'plain' ? 'selected' : ''}>Văn bản thuần (giấy)</option>
              <option value="color" ${printMode === 'color' ? 'selected' : ''}>Bản màu</option>
            </select>
          </label>
          <label style="display:inline-flex;align-items:center;gap:.35rem;font-size:.76rem;font-weight:700;height:34px;cursor:pointer">
            <input type="checkbox" id="ptVarKeep1" ${keepFirst ? 'checked' : ''}>
            <span>Giữ nguyên Bài 1</span>
          </label>
          <button type="button" class="pt-top-btn" id="ptVarReshuffle" style="height:34px"><i class="fa-solid fa-shuffle"></i> Xáo lại</button>
        </div>
        <div class="pt-list" style="padding:.8rem 1rem;gap:.55rem">
          ${variants
            .map(
              (v, vi) => `
            <div style="border:1px solid #CBD5E1;border-radius:12px;padding:.65rem .8rem;display:flex;align-items:center;justify-content:space-between;gap:.75rem;flex-wrap:wrap">
              <div style="min-width:0;flex:1">
                <div style="display:inline-flex;align-items:center;gap:.45rem;margin-bottom:.3rem">
                  <span style="background:#0F172A;color:#FFFFFF;font-size:.74rem;font-weight:900;padding:2px 9px;border-radius:6px;letter-spacing:.05em">MÃ ĐỀ ${esc(v.code)}</span>
                </div>
                <div style="display:flex;flex-wrap:wrap;gap:.35rem;font-size:.75rem">
                  ${v.order.map((pi, k) => `<span style="background:rgba(59,130,246,.12);color:#1D4ED8;padding:2px 7px;border-radius:6px;font-weight:700">Câu ${k + 1}: ${esc(probs[pi] ? probs[pi].name : `#${pi + 1}`)}</span>`).join('')}
                </div>
              </div>
              <button type="button" class="pt-top-btn" data-print-one="${vi}"><i class="fa-solid fa-print"></i> In mã ${esc(v.code)}</button>
            </div>`,
            )
            .join('')}
        </div>
        <div class="pt-foot" style="flex-wrap:wrap;gap:.5rem">
          <button type="button" class="pt-top-btn" id="ptVarCopyMap"><i class="fa-regular fa-copy"></i> Copy bảng đối chiếu</button>
          <div style="display:flex;gap:.45rem">
            <button type="button" class="pt-top-btn" id="ptVarCancel">Đóng</button>
            <button type="button" class="pt-top-btn on" id="ptVarPrintAll" style="background:#2563EB;border-color:#2563EB;color:#FFFFFF"><i class="fa-solid fa-print"></i> In tất cả ${variants.length} mã đề</button>
          </div>
        </div>
      `;

      const close = () => {
        modal.classList.remove('pt-grid-modal');
        closeModal();
      };
      modal.querySelector('#ptCloseBtn').onclick = close;
      modal.querySelector('#ptVarCancel').onclick = close;
      modal.querySelector('#ptVarCodes').oninput = (e) => { codesText = e.target.value; };
      modal.querySelector('#ptVarMode').onchange = (e) => { printMode = e.target.value; };
      modal.querySelector('#ptVarKeep1').onchange = (e) => {
        keepFirst = e.target.checked;
        generateVariants();
        renderModal();
      };
      modal.querySelector('#ptVarReshuffle').onclick = () => {
        generateVariants();
        renderModal();
      };
      modal.querySelectorAll('[data-print-one]').forEach((btn) => {
        btn.onclick = () => {
          const v = variants[+btn.dataset.printOne];
          close();
          if (v) window.__printExamVariants([v], printMode);
        };
      });
      modal.querySelector('#ptVarPrintAll').onclick = () => {
        const snapshot = variants.slice();
        const mode = printMode;
        close();
        window.__printExamVariants(snapshot, mode);
      };
      modal.querySelector('#ptVarCopyMap').onclick = async () => {
        const lines = variants.map((v) =>
          `MÃ ĐỀ ${v.code}: ` + v.order.map((pi, k) => `Câu ${k + 1}=${probs[pi] ? probs[pi].name : `#${pi + 1}`}`).join(' | '),
        );
        try {
          await navigator.clipboard.writeText(lines.join('\n'));
          showMiniToast('Đã copy bảng đối chiếu mã đề!');
        } catch {
          alert(lines.join('\n'));
        }
      };
    }

    bd.addEventListener('click', (e) => {
      if (e.target === bd) modal.classList.remove('pt-grid-modal');
    }, { once: true });

    generateVariants();
    renderModal();
    bd.classList.add('open');
  }

  // ---------- 12. Upgraded Share Link Studio (?share=<id> + serverless #share=<deflate>) ----------
  async function compressToHashUrl(payload) {
    const jsonBytes = new TextEncoder().encode(JSON.stringify(payload));
    if (typeof CompressionStream === 'function') {
      const cs = new CompressionStream('deflate-raw');
      const writer = cs.writable.getWriter();
      writer.write(jsonBytes);
      writer.close();
      const buf = new Uint8Array(await new Response(cs.readable).arrayBuffer());
      let bin = '';
      for (let i = 0; i < buf.length; i++) bin += String.fromCharCode(buf[i]);
      const b64 = btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
      return `${window.location.origin}${window.location.pathname}#share=${b64}`;
    }
    throw new Error('Trình duyệt không hỗ trợ nén link tĩnh (CompressionStream).');
  }

  function formatBytes(n) {
    if (!Number.isFinite(n) || n <= 0) return '0 B';
    if (n < 1024) return `${n} B`;
    if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
    return `${(n / (1024 * 1024)).toFixed(2)} MB`;
  }

  function renderShareResultBox(resBox, { url, ownerUrl, badgeText, title, sizeText, isStatic }) {
    const qrHtml = (window.PokeQR && typeof window.PokeQR.renderHtml === 'function')
      ? window.PokeQR.renderHtml(url, { size: 110, variant: 'accent', alt: 'QR Share PokéLab' })
      : `<img src="https://api.qrserver.com/v1/create-qr-code/?size=240x240&ecc=H&margin=2&color=0C4A6E&bgcolor=FFFFFF&data=${encodeURIComponent(url)}" alt="QR Share" width="110" height="110" style="border-radius:10px;background:#fff;padding:4px">`;

    const isDark = document.documentElement.dataset.theme === 'dark';
    const cardBg = isDark ? 'rgba(16,185,129,.10)' : '#ECFDF5';
    const cardBd = isDark ? 'rgba(52,211,153,.45)' : '#86EFAC';
    const cardFg = isDark ? '#D1FAE5' : '#065F46';

    resBox.innerHTML = `
      <div style="border:1.5px solid ${cardBd};background:${cardBg};color:${cardFg};border-radius:14px;padding:.9rem;display:flex;gap:1rem;align-items:center;flex-wrap:wrap">
        <div style="display:flex;flex-direction:column;align-items:center;gap:.4rem">
          ${qrHtml}
          <button type="button" class="pt-top-btn" id="ptShDlQrBtn" style="font-size:.68rem;padding:.24rem .58rem"><i class="fa-solid fa-download"></i> Tải QR PNG</button>
        </div>
        <div style="flex:1;min-width:210px;display:flex;flex-direction:column;gap:.48rem">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:.4rem;flex-wrap:wrap">
            <span style="font-size:.78rem;font-weight:800"><i class="fa-solid fa-circle-check"></i> ${esc(badgeText)}</span>
            ${sizeText ? `<span style="font-family:'JetBrains Mono',monospace;font-size:.66rem;padding:2px 6px;border-radius:6px;background:rgba(14,165,233,.16);color:${isDark ? '#7DD3FC' : '#0369A1'}">${esc(sizeText)}</span>` : ''}
          </div>
          <input type="text" readonly value="${esc(url)}" class="pt-search" style="padding:.4rem .58rem;font-size:.74rem;font-family:'JetBrains Mono',monospace" id="ptShUrlOut">
          <div style="display:flex;gap:.4rem;flex-wrap:wrap">
            <button type="button" class="pt-top-btn" id="ptShCopyBtn" style="background:#0EA5E9;border-color:#0EA5E9;color:#fff"><i class="fa-regular fa-copy"></i> Copy link</button>
            <button type="button" class="pt-top-btn" id="ptShMsgBtn"><i class="fa-regular fa-comment-dots"></i> Copy lời nhắn</button>
            <a class="pt-top-btn" href="${esc(url)}" target="_blank" rel="noopener noreferrer" style="text-decoration:none"><i class="fa-solid fa-arrow-up-right-from-square"></i> Mở xem</a>
            ${ownerUrl ? `<a class="pt-top-btn" href="${esc(ownerUrl)}" target="_blank" rel="noopener noreferrer" style="text-decoration:none;border-color:#F59E0B;color:${isDark ? '#FDE68A' : '#B45309'};background:${isDark ? 'rgba(245,158,11,.15)' : '#FFFBEB'}"><i class="fa-solid fa-crown"></i> Quyền Chủ đề</a>` : ''}
          </div>
          <div style="font-size:.69rem;opacity:.8">${isStatic ? 'Link tĩnh nén trực tiếp trong URL — mở được mãi mãi mà không phụ thuộc thời hạn server.' : 'QR chuẩn EC-H (có logo PokéLab ở giữa) quét cực nhạy trên iPhone / Android / Zalo.'}</div>
        </div>
      </div>
    `;

    const doCopy = async (txt, msg) => {
      try {
        await navigator.clipboard.writeText(txt);
        showMiniToast(msg);
      } catch {
        const inp = resBox.querySelector('#ptShUrlOut');
        if (inp) { inp.value = txt; inp.select(); document.execCommand('copy'); }
        showMiniToast(msg);
      }
    };
    resBox.querySelector('#ptShCopyBtn').onclick = () => doCopy(url, '<i class="fa-regular fa-copy"></i> Đã copy link chia sẻ!');
    resBox.querySelector('#ptShMsgBtn').onclick = () => {
      const msg = `📘 Đề thi PokéLab Studio: ${title || 'Bài thi'}\n🔗 Mở trực tiếp & chỉnh sửa/in PDF:\n${url}`;
      doCopy(msg, '<i class="fa-regular fa-comment-dots"></i> Đã copy lời nhắn kèm link!');
    };
    resBox.querySelector('#ptShDlQrBtn').onclick = async (e) => {
      const b = e.currentTarget;
      b.disabled = true;
      b.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Đang tạo…';
      try {
        if (window.PokeQR && typeof window.PokeQR.downloadPng === 'function') {
          await window.PokeQR.downloadPng(url, `QR_${String(title || 'pokelab').replace(/[^\w-]+/g, '_').slice(0, 32)}.png`, { pixelSize: 560, accent: true });
          showMiniToast('<i class="fa-solid fa-download"></i> Đã tải ảnh QR có logo!');
        }
      } catch (err) {
        showMiniToast('Không tải được ảnh QR: ' + (err && err.message ? err.message : err));
      } finally {
        b.disabled = false;
        b.innerHTML = '<i class="fa-solid fa-download"></i> Tải QR PNG';
      }
    };
  }

  function openShareModal() {
    if (typeof window.__exportShareFolder !== 'function') {
      showMiniToast('Chưa sẵn sàng dữ liệu đề — thử lại sau 1 giây.');
      return;
    }
    const bd = ensureBackdrop();
    const modal = bd.querySelector('#ptModal');
    const apiBase = String(window.AI_STUDIO_API_BASE || '').trim().replace(/\/+$/, '');
    const isDark = document.documentElement.dataset.theme === 'dark';

    const curSnap = window.__exportShareFolder('current');
    const folSnap = window.__exportShareFolder('folder');
    let shareMode = 'server'; // 'server' | 'static'

    modal.innerHTML = `
      <div class="pt-head">
        <span><i class="fa-solid fa-share-nodes" style="color:#38BDF8"></i> Chia sẻ đề thi &amp; Mã QR PokéLab</span>
        <button type="button" class="pt-close" id="ptCloseBtn" aria-label="Đóng"><i class="fa-solid fa-xmark"></i></button>
      </div>
      <div style="padding:.95rem 1rem;display:flex;flex-direction:column;gap:.78rem;overflow-y:auto">
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:.45rem;padding:4px;border-radius:10px;background:${isDark ? 'rgba(15,23,42,.85)' : '#F1F5F9'};border:1px solid ${isDark ? 'rgba(148,163,184,.2)' : '#E2E8F0'}">
          <button type="button" id="ptShTabSrv" class="pt-top-btn on" style="justify-content:center;border-radius:7px"><i class="fa-solid fa-cloud"></i> Link tạm Online</button>
          <button type="button" id="ptShTabStatic" class="pt-top-btn" style="justify-content:center;border-radius:7px"><i class="fa-solid fa-infinity"></i> Link tĩnh nén URL</button>
        </div>

        <div id="ptShHint" style="font-size:.75rem;color:${isDark ? '#BAE6FD' : '#1E40AF'};line-height:1.45;background:${isDark ? 'rgba(14,165,233,.12)' : '#EFF6FF'};border:1px solid ${isDark ? 'rgba(56,189,248,.35)' : '#BFDBFE'};border-radius:10px;padding:.58rem .78rem">
          <i class="fa-solid fa-circle-info"></i> Link ngắn gọn, lưu tạm trên máy chủ (30p–24h). Người nhận mở <b>đúng web gốc</b> với 100% nội dung, LaTeX, ảnh, watermark &amp; QR.
        </div>

        <div style="display:grid;grid-template-columns:1fr 1fr;gap:.6rem">
          <label style="font-size:.74rem;font-weight:700;display:flex;flex-direction:column;gap:.25rem">
            <span>Phạm vi chia sẻ</span>
            <select id="ptShScope" class="pt-search" style="padding:.44rem .55rem;font-size:.78rem">
              <option value="current" selected>Chỉ bài đang mở (${esc(curSnap.title)})</option>
              <option value="folder">Cả thư mục: ${esc(folSnap.folderData.name)} (${folSnap.count} bài)</option>
            </select>
          </label>
          <label id="ptShTtlWrap" style="font-size:.74rem;font-weight:700;display:flex;flex-direction:column;gap:.25rem">
            <span>Thời hạn link</span>
            <select id="ptShTtl" class="pt-search" style="padding:.44rem .55rem;font-size:.78rem">
              <option value="30">30 phút</option>
              <option value="60">1 giờ</option>
              <option value="120" selected>2 giờ</option>
              <option value="360">6 giờ</option>
              <option value="1440">24 giờ</option>
            </select>
          </label>
        </div>

        <label id="ptShEditWrap" style="display:inline-flex;align-items:center;gap:.45rem;font-size:.76rem;font-weight:700;cursor:pointer">
          <input type="checkbox" id="ptShAllowEdit" checked>
          <span>Cho phép người nhận lưu chỉnh sửa ngược lên link tạm</span>
        </label>

        <div id="ptShResult"></div>
      </div>
      <div class="pt-foot">
        <span style="font-size:.7rem;opacity:.7">QR có logo PokéLab · Không bị Google index</span>
        <button type="button" class="pt-top-btn on" id="ptShCreateBtn" style="background:#0EA5E9;border-color:#0EA5E9;color:#FFFFFF"><i class="fa-solid fa-link"></i> Tạo link &amp; QR</button>
      </div>
    `;

    modal.querySelector('#ptCloseBtn').onclick = closeModal;
    const resBox = modal.querySelector('#ptShResult');
    const createBtn = modal.querySelector('#ptShCreateBtn');
    const tabSrv = modal.querySelector('#ptShTabSrv');
    const tabStatic = modal.querySelector('#ptShTabStatic');
    const ttlWrap = modal.querySelector('#ptShTtlWrap');
    const editWrap = modal.querySelector('#ptShEditWrap');
    const hint = modal.querySelector('#ptShHint');

    const switchMode = (m) => {
      shareMode = m;
      tabSrv.classList.toggle('on', m === 'server');
      tabStatic.classList.toggle('on', m === 'static');
      ttlWrap.style.display = m === 'server' ? '' : 'none';
      editWrap.style.display = m === 'server' ? 'inline-flex' : 'none';
      hint.innerHTML = m === 'server'
        ? '<i class="fa-solid fa-circle-info"></i> Link ngắn gọn, lưu tạm trên máy chủ (30p–24h). Người nhận mở <b>đúng web gốc</b> với 100% nội dung, LaTeX, ảnh, watermark &amp; QR.'
        : '<i class="fa-solid fa-infinity"></i> Nén trực tiếp toàn bộ đề vào URL (<code>#share=...</code>) — <b>không cần server, không bao giờ hết hạn</b>! Khuyên dùng cho đề gọn nhẹ (không chứa nhiều ảnh lớn).';
      resBox.innerHTML = '';
    };
    tabSrv.onclick = () => switchMode('server');
    tabStatic.onclick = () => switchMode('static');

    createBtn.onclick = async () => {
      createBtn.disabled = true;
      createBtn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Đang tạo…';
      resBox.innerHTML = '';
      try {
        const exported = window.__exportShareFolder(modal.querySelector('#ptShScope').value);
        if (shareMode === 'static') {
          const url = await compressToHashUrl({ v: 1, title: exported.title, folderData: exported.folderData });
          const approxKb = formatBytes(url.length);
          if (url.length > 28000) {
            throw new Error(`Link tĩnh quá dài (${approxKb} — do đề có ảnh lớn). Hãy chuyển sang "Link tạm Online" để tạo link ngắn gọn & QR dễ quét!`);
          }
          renderShareResultBox(resBox, {
            url,
            ownerUrl: '',
            badgeText: 'Đã tạo link tĩnh vĩnh viễn!',
            title: exported.title,
            sizeText: `URL ${approxKb}`,
            isStatic: true,
          });
          return;
        }

        const frontendOrigin = window.location.origin + window.location.pathname;
        const payload = {
          title: exported.title,
          folderData: exported.folderData,
          frontendOrigin,
          ttlMinutes: Number(modal.querySelector('#ptShTtl').value) || 120,
          allowEdit: modal.querySelector('#ptShAllowEdit').checked,
        };
        const r = await fetch(`${apiBase}/api/share`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
        const rawText = await r.text();
        let data = null;
        try { data = rawText ? JSON.parse(rawText) : null; } catch { data = null; }
        if (!r.ok || !data || !data.ok) {
          throw new Error((data && data.error) || `Không kết nối được /api/share (HTTP ${r.status}). Thử chuyển sang tab "Link tĩnh nén URL" để tạo ngay không cần server!`);
        }
        const expTime = new Date(data.expiresAt).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });
        renderShareResultBox(resBox, {
          url: data.url,
          ownerUrl: data.ownerUrl,
          badgeText: `Đã tạo link tạm (hết hạn lúc ${expTime})`,
          title: exported.title,
          sizeText: data.byteSize ? formatBytes(data.byteSize) : '',
          isStatic: false,
        });
      } catch (err) {
        const bgErr = isDark ? 'rgba(239,68,68,.12)' : '#FEF2F2';
        const bdErr = isDark ? 'rgba(248,113,113,.45)' : '#FECACA';
        const fgErr = isDark ? '#FECACA' : '#991B1B';
        resBox.innerHTML = `<div style="border:1px solid ${bdErr};background:${bgErr};color:${fgErr};border-radius:10px;padding:.65rem .8rem;font-size:.76rem;font-weight:600"><i class="fa-solid fa-triangle-exclamation"></i> ${esc(err instanceof Error ? err.message : 'Không thể tạo link chia sẻ.')}</div>`;
      } finally {
        createBtn.disabled = false;
        createBtn.innerHTML = '<i class="fa-solid fa-link"></i> Tạo lại link &amp; QR';
      }
    };

    bd.classList.add('open');
  }

  // ---------- 13. Live Render Backend Status Pill on Topbar ----------
  function mountRenderStatusPill() {
    // Yield to the unified global Render Status Manager when loaded across all pages
    if (window.__renderStatus || document.getElementById('rsGlobalPill') || document.getElementById('ptRenderPill')) return;
    const brandBlock = document.querySelector('header.poke-topbar .poke-title');
    const host = brandBlock && brandBlock.parentElement && brandBlock.parentElement.parentElement;
    if (!host) return;

    const pill = document.createElement('button');
    pill.type = 'button';
    pill.id = 'ptRenderPill';
    pill.className = 'pt-render-pill checking no-print';
    pill.innerHTML =
      '<span class="pt-render-dot"></span>' +
      '<span class="pt-r-txt">Render: đang kiểm tra…</span>' +
      '<span class="pt-ram-wrap" id="ptRamWrap" style="display:none">' +
      '<span class="pt-ram-bar"><span class="pt-ram-fill" id="ptRamFill" style="width:0%"></span></span>' +
      '<span id="ptRamTxt">--%</span>' +
      '</span>';
    pill.title = 'Trạng thái máy chủ Render & RAM trống — bấm để kiểm tra / đánh thức ngay';
    host.appendChild(pill);

    const apiBase = String(window.AI_STUDIO_API_BASE || '').trim().replace(/\/+$/, '');
    const healthUrl = `${apiBase}/api/health`;
    const isRemoteHost =
      Boolean(apiBase) ||
      Boolean(location.hostname && !/^(localhost|127\.0\.0\.1|::1)$/i.test(location.hostname));
    const MAX_WAKE_ATTEMPTS = 15;
    const WAKE_INTERVAL_MS = 3500;
    const WAKE_TIMEOUT_MS = 10000;
    const PING_TIMEOUT_MS = 7000;

    let busy = false;
    let waking = false;
    let wakeCancelled = false;
    let userCancelledWake = false;
    let wakeCtrl = null;
    let wakeTick = null;
    let lastState = 'checking'; // 'checking' | 'ok' | 'warn' | 'err' | 'waking'
    let isOfflineOrSleeping = false;
    let lastOkAt = 0;

    const label = apiBase ? 'Render' : 'Server';
    const okLabel = apiBase ? 'Render' : 'Local';

    function renderOnlineUI(data, ms) {
      lastOkAt = Date.now();
      userCancelledWake = false;
      const txtEl = pill.querySelector('.pt-r-txt');
      const ramWrap = pill.querySelector('#ptRamWrap');
      const ramFill = pill.querySelector('#ptRamFill');
      const ramTxt = pill.querySelector('#ptRamTxt');

      let ramHint = '';
      if (data && data.memory && typeof data.memory.freePct === 'number') {
        const m = data.memory;
        const color = m.freePct >= 40 ? '#10B981' : m.freePct >= 20 ? '#F59E0B' : '#EF4444';
        ramWrap.style.display = 'inline-flex';
        ramFill.style.display = 'block';
        ramFill.style.width = `${Math.max(4, Math.min(100, m.freePct))}%`;
        ramFill.style.backgroundColor = color;
        ramTxt.textContent = `Trống ${m.freePct}%`;
        ramTxt.style.color = color;
        ramHint = ` · RAM trống ${m.freeMB}/${m.totalMB} MB (đang dùng ${m.usedMB} MB)`;
      } else {
        ramWrap.style.display = 'none';
      }

      isOfflineOrSleeping = false;
      if (data && data.configured === false) {
        lastState = 'warn';
        pill.className = 'pt-render-pill warn no-print';
        txtEl.textContent = `${okLabel}: thiếu key · ${ms}ms`;
        pill.title = `${okLabel} đang chạy (${ms}ms) nhưng chưa cấu hình GEMINI_API_KEY${ramHint}. Bấm để kiểm tra lại.`;
      } else {
        lastState = 'ok';
        pill.className = 'pt-render-pill ok no-print';
        txtEl.textContent = `${okLabel}: Online · ${ms}ms`;
        pill.title = `${okLabel} hoạt động tốt (${ms}ms)${data.model ? ` · Model: ${data.model}` : ''}${ramHint}. Bấm để ping lại.`;
      }
    }

    async function probeHealth(timeoutMs, externalCtrl) {
      const t0 = performance.now();
      const ctrl = externalCtrl || new AbortController();
      const to = setTimeout(() => ctrl.abort(), timeoutMs);
      try {
        const res = await fetch(healthUrl, { cache: 'no-store', signal: ctrl.signal });
        clearTimeout(to);
        const ms = Math.round(performance.now() - t0);
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = await res.json().catch(() => ({}));
        return { ok: true, data, ms };
      } catch (err) {
        clearTimeout(to);
        return { ok: false, err };
      }
    }

    function stopWakeTimers() {
      if (wakeTick) {
        clearInterval(wakeTick);
        wakeTick = null;
      }
      if (wakeCtrl) {
        try { wakeCtrl.abort(); } catch {}
        wakeCtrl = null;
      }
    }

    function cancelWake(silent) {
      if (!waking) return;
      wakeCancelled = true;
      userCancelledWake = true;
      waking = false;
      stopWakeTimers();
      busy = false;
      const txtEl = pill.querySelector('.pt-r-txt');
      lastState = 'err';
      isOfflineOrSleeping = true;
      pill.className = 'pt-render-pill err no-print';
      txtEl.textContent = `${label}: Offline`;
      pill.title = `Đã dừng đánh thức ${label}. Bấm để tự động đánh thức lại.`;
      if (!silent) showMiniToast(`Đã dừng đánh thức ${label}.`);
    }

    async function wakeRender(opts) {
      const isAuto = Boolean(opts && opts.isAuto);
      if (waking) return;
      waking = true;
      wakeCancelled = false;
      if (!isAuto) userCancelledWake = false;
      busy = true;
      lastState = 'waking';

      const txtEl = pill.querySelector('.pt-r-txt');
      const ramWrap = pill.querySelector('#ptRamWrap');
      ramWrap.style.display = 'none';

      const startAt = Date.now();
      let attempt = 1;

      const updateWakeUI = () => {
        if (!waking) return;
        const sec = Math.max(1, Math.floor((Date.now() - startAt) / 1000));
        pill.className = 'pt-render-pill waking no-print';
        txtEl.textContent = `${label}: đang đánh thức… ${attempt}/${MAX_WAKE_ATTEMPTS} (${sec}s)`;
        pill.title = `Đang gửi tín hiệu đánh thức ${label} (lần ${attempt}/${MAX_WAKE_ATTEMPTS}, ${sec}s). Bấm lại để huỷ.`;
      };

      updateWakeUI();
      showMiniToast(
        isAuto
          ? `⚡ ${label} đang ngủ — tự động đánh thức ngay… (15–45s)`
          : `⚡ Đang tự động đánh thức ${label}… (thường mất 15–45s)`,
      );
      wakeTick = setInterval(updateWakeUI, 1000);

      // Fire a lightweight wake ping to the root URL too if pointing at remote Render
      if (apiBase) {
        fetch(`${apiBase}/`, { mode: 'no-cors', cache: 'no-store' }).catch(() => {});
      }

      for (attempt = 1; attempt <= MAX_WAKE_ATTEMPTS; attempt++) {
        if (wakeCancelled) return;
        updateWakeUI();
        wakeCtrl = new AbortController();
        const r = await probeHealth(WAKE_TIMEOUT_MS, wakeCtrl);
        wakeCtrl = null;
        if (wakeCancelled) return;

        if (r.ok) {
          const totalSec = Math.max(1, Math.round((Date.now() - startAt) / 1000));
          waking = false;
          stopWakeTimers();
          busy = false;
          renderOnlineUI(r.data, r.ms);
          showMiniToast(`✅ ${okLabel} đã thức dậy sau ${totalSec}s (${r.ms}ms)!`);
          return;
        }

        if (attempt < MAX_WAKE_ATTEMPTS) {
          await new Promise((resolve) => setTimeout(resolve, WAKE_INTERVAL_MS));
        }
      }

      waking = false;
      stopWakeTimers();
      busy = false;
      lastState = 'err';
      isOfflineOrSleeping = true;
      pill.className = 'pt-render-pill err no-print';
      txtEl.textContent = `${label}: Offline`;
      pill.title = `Chưa đánh thức được ${label} sau ${MAX_WAKE_ATTEMPTS} lần thử. Bấm để thử đánh thức lại.`;
      showMiniToast(`Chưa đánh thức được ${label}. Bạn bấm vào thanh trạng thái để thử lại nhé.`);
    }

    async function ping(opts) {
      const allowAutoWake = Boolean(opts && opts.allowAutoWake);
      if (waking || busy) return;
      busy = true;
      lastState = 'checking';
      const txtEl = pill.querySelector('.pt-r-txt');
      const ramWrap = pill.querySelector('#ptRamWrap');
      pill.className = 'pt-render-pill checking no-print';
      txtEl.textContent = apiBase ? 'Render: đang ping…' : 'Server: đang ping…';

      const r = await probeHealth(PING_TIMEOUT_MS);
      busy = false;

      if (r.ok) {
        renderOnlineUI(r.data, r.ms);
        return;
      }

      ramWrap.style.display = 'none';
      const isTimeout = r.err && r.err.name === 'AbortError';
      isOfflineOrSleeping = true;
      lastState = isTimeout ? 'warn' : 'err';
      pill.className = isTimeout ? 'pt-render-pill warn no-print' : 'pt-render-pill err no-print';
      txtEl.textContent = isTimeout ? `${label}: đang ngủ…` : `${label}: Offline`;
      pill.title = isTimeout
        ? `${label} đang ngủ / phản hồi chậm. Bấm để tự động đánh thức ngay!`
        : `Không kết nối được ${label}. Bấm để tự động đánh thức ngay!`;

      if (allowAutoWake && !userCancelledWake) {
        wakeRender({ isAuto: Boolean(opts && opts.isAuto) });
      }
    }

    pill.onclick = () => {
      if (waking) {
        cancelWake(false);
        return;
      }
      if (isOfflineOrSleeping) {
        wakeRender({ isAuto: false });
        return;
      }
      ping({ allowAutoWake: true, isAuto: false });
    };

    window.__renderWake = {
      ping: (opts) => ping(opts),
      wake: () => wakeRender({ isAuto: false }),
      cancel: () => cancelWake(true),
      getState: () => lastState,
    };

    // Fire a zero-latency root wake ping immediately on remote Render so boot starts in parallel
    if (apiBase) {
      fetch(`${apiBase}/`, { mode: 'no-cors', cache: 'no-store' }).catch(() => {});
    }

    // Automatically wake sleeping Render immediately when opening the web app
    ping({ allowAutoWake: isRemoteHost, isAuto: true });

    // Re-check & auto-wake when returning to a tab after Render may have gone idle (>10 min)
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState !== 'visible' || waking || busy) return;
      if (isRemoteHost && !userCancelledWake && (!lastOkAt || Date.now() - lastOkAt > 10 * 60_000)) {
        ping({ allowAutoWake: true, isAuto: true });
      }
    });

    setInterval(() => {
      if (document.visibilityState === 'visible' && !waking) {
        ping({ allowAutoWake: isRemoteHost && !userCancelledWake, isAuto: true });
      }
    }, 45_000);
  }

  // ---------- 14. Clean OJ Markdown Exporter (VNOJ / DMOJ / Codeforces) ----------
  function cleanMdText(raw) {
    return String(raw || '')
      .replace(/\[\/?(?:ul|ol|align[^\]]*)\]/gi, '')
      .replace(/\r\n/g, '\n')
      .trim();
  }

  function buildProblemMarkdown() {
    const st = getBridgeState() || {};
    const val = (id) => {
      const el = document.getElementById(id);
      return el ? String(el.value || '').trim() : '';
    };
    const meta = st.meta || {};
    const body = st.body || {};
    const title = meta['f-title'] || val('f-title') || 'Bài toán';
    const code = meta['f-code'] || val('f-code') || '';
    const file = meta['f-file'] || val('f-file') || '';
    const time = meta['f-time'] || val('f-time') || '';
    const mem = meta['f-mem'] || val('f-mem') || '';

    const out = [];
    out.push(`# ${title}${code ? ` (${code})` : ''}`);
    const limits = [];
    if (time) limits.push(`**Giới hạn thời gian:** ${time}`);
    if (mem) limits.push(`**Giới hạn bộ nhớ:** ${mem}`);
    if (file) limits.push(`**Tệp dữ liệu:** \`${file}\``);
    if (limits.length) out.push(limits.join(' · '));
    if (window.__problemTags && st.metaTags) {
      const mt = window.__problemTags.normalize(st.metaTags);
      const tLine = [];
      if (mt.difficulty) tLine.push(`**Độ khó:** ${window.__problemTags.getDiffInfo(mt.difficulty).label}`);
      if (mt.tags.length) tLine.push(`**Tags:** ${mt.tags.map((t) => `\`${t}\``).join(', ')}`);
      if (mt.algo) tLine.push(`**Thuật toán:** ${mt.algo}`);
      if (tLine.length) out.push(tLine.join(' · '));
    }

    const addSec = (h, content) => {
      const c = cleanMdText(content);
      if (c) out.push(`## ${h}\n\n${c}`);
    };
    addSec('Mô tả', body['f-desc'] || val('f-desc'));
    addSec('Yêu cầu', body['f-requirement'] || val('f-requirement'));
    addSec('Dữ liệu vào (Input)', body['f-input-req'] || val('f-input-req'));
    addSec('Dữ liệu ra (Output)', body['f-output-req'] || val('f-output-req'));
    addSec('Ràng buộc chung', body['f-gcons'] || val('f-gcons'));

    const subs = Array.isArray(st.sub) ? st.sub : [];
    if (subs.length) {
      out.push(
        `## Ràng buộc & Subtask\n\n` +
        subs.map((s, i) => `- **Subtask ${i + 1}${s.desc ? ` (${cleanMdText(s.desc)})` : ''}:** ${cleanMdText(s.cond)}`).join('\n'),
      );
    }

    const ios = (Array.isArray(st.io) ? st.io : []).filter((t) => cleanMdText(t.input) || cleanMdText(t.output));
    if (ios.length) {
      const sampleBlocks = ios.map((t, i) => {
        const parts = [
          `### Ví dụ ${i + 1}`,
          `**Input**\n\`\`\`\n${String(t.input || '').trim()}\n\`\`\``,
          `**Output**\n\`\`\`\n${String(t.output || '').trim()}\n\`\`\``,
        ];
        if (cleanMdText(t.explain)) parts.push(`**Giải thích:** ${cleanMdText(t.explain)}`);
        return parts.join('\n\n');
      });
      out.push(`## Ví dụ mẫu\n\n${sampleBlocks.join('\n\n')}`);
    }

    addSec('Ghi chú', (st.note && st.note['f-note']) || val('f-note'));
    return {
      slug: normVi(code || title).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'de-bai',
      markdown: out.join('\n\n') + '\n',
    };
  }

  function openMarkdownExportModal() {
    const bd = ensureBackdrop();
    const modal = bd.querySelector('#ptModal');
    const built = buildProblemMarkdown();

    modal.innerHTML = `
      <div class="pt-head">
        <span><i class="fa-brands fa-markdown"></i> Xuất Markdown chuẩn OJ (VNOJ / DMOJ / Codeforces)</span>
        <button type="button" class="pt-close" id="ptCloseBtn" aria-label="Đóng"><i class="fa-solid fa-xmark"></i></button>
      </div>
      <div style="padding:.85rem 1rem;display:flex;flex-direction:column;gap:.55rem;flex:1;min-height:0">
        <div style="font-size:.75rem;color:#64748B">Giữ nguyên công thức LaTeX <code>$...$</code>, Subtask và khối code Input/Output mẫu — sẵn sàng dán lên VNOJ / DMOJ / GitHub / Notion.</div>
        <textarea id="ptMdOut" class="pt-search" readonly rows="15" style="font-family:var(--font-mono,'JetBrains Mono',monospace);font-size:.76rem;line-height:1.5;resize:vertical;flex:1"></textarea>
      </div>
      <div class="pt-foot">
        <span style="font-size:.7rem;color:#64748B">${built.markdown.length} ký tự</span>
        <div style="display:flex;gap:.45rem">
          <button type="button" class="pt-top-btn" id="ptMdDl"><i class="fa-solid fa-download"></i> Tải .md</button>
          <button type="button" class="pt-top-btn on" id="ptMdCopy" style="background:#2563EB;border-color:#2563EB;color:#FFFFFF"><i class="fa-regular fa-copy"></i> Copy Markdown</button>
        </div>
      </div>
    `;

    const ta = modal.querySelector('#ptMdOut');
    ta.value = built.markdown;
    modal.querySelector('#ptCloseBtn').onclick = closeModal;
    modal.querySelector('#ptMdCopy').onclick = async () => {
      try {
        await navigator.clipboard.writeText(ta.value);
        showMiniToast('<i class="fa-regular fa-copy"></i> Đã copy Markdown chuẩn OJ!');
      } catch {
        ta.select();
        document.execCommand('copy');
      }
    };
    modal.querySelector('#ptMdDl').onclick = () => {
      const blob = new Blob([ta.value], { type: 'text/markdown;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${built.slug}.md`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    };

    bd.classList.add('open');
  }

  function boot() {
    applyLiteMode(isLiteMode());
    mountTopbarButtons();
    mountQuickHub();
    mountLeftNavGridBtn();
    // Legacy #ptRenderPill retired — unified #rsGlobalPill in render-status.js owns Render status across all pages
    setTimeout(mountTopbarButtons, 350);
    setTimeout(mountLeftNavGridBtn, 450);
    setTimeout(mountIntoPrintDropdown, 600);
    setTimeout(mountIntoPrintDropdown, 1200);
    let lastTypeAt = 0;
    let snapDirty = false;
    document.addEventListener('input', () => { lastTypeAt = Date.now(); snapDirty = true; }, { passive: true });
    document.addEventListener('change', () => { snapDirty = true; }, { passive: true });
    setTimeout(captureSnapshot, 1800);
    setInterval(() => {
      if (!snapDirty || document.hidden || Date.now() - lastTypeAt < 2500) return;
      snapDirty = false;
      captureSnapshot();
    }, 20000);
    setTimeout(checkBackupReminder, 2500);

    document.addEventListener('keydown', (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        openPaletteModal();
        return;
      }
      if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === 'p') {
        e.preventDefault();
        triggerMultiPlainPrint();
        return;
      }
      if (e.key === 'Escape') {
        closeModal();
        const uw = document.getElementById('ptUtilWrap');
        if (uw) uw.classList.remove('open');
        return;
      }
      const tag = (e.target && e.target.tagName || '').toLowerCase();
      const editingText = tag === 'input' || tag === 'textarea' || (e.target && e.target.isContentEditable);
      if (!editingText && (e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z' && !e.shiftKey) {
        e.preventDefault();
        doUndo();
      } else if (!editingText && (e.ctrlKey || e.metaKey) && (e.key.toLowerCase() === 'y' || (e.shiftKey && e.key.toLowerCase() === 'z'))) {
        e.preventDefault();
        doRedo();
      }
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => setTimeout(boot, 160));
  } else {
    setTimeout(boot, 160);
  }
})();
