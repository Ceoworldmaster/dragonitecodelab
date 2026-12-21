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
      btn.innerHTML = on ? '<span>⚡ Nhẹ</span>' : '<span>✨ FX</span>';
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
        <span>🩺 Kiểm tra nhanh lỗi đề thi (${errs} lỗi · ${warns} cảnh báo)</span>
        <button type="button" class="pt-close" id="ptCloseBtn" aria-label="Đóng">✕</button>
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
        <button type="button" class="pt-top-btn" id="ptCopySinhtest">📋 Copy thông số Sinh Test</button>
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
    applySnapshot(undoStack.pop(), '↩ Đã hoàn tác đề thi (Undo)');
  }

  function doRedo() {
    if (!redoStack.length) {
      showMiniToast('Không còn bước để làm lại (Redo).');
      return;
    }
    if (lastSnapStr) undoStack.push(lastSnapStr);
    applySnapshot(redoStack.pop(), '↪ Đã làm lại đề thi (Redo)');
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
      { id: 'grid', label: '🗂 Lưới bài & thư mục (kéo thả giống Canva)', run: () => openSlideOrganizer() },
      { id: 'lint', label: '🩺 Kiểm tra nhanh lỗi đề thi (Exam Linter)', run: () => openLinterModal() },
      { id: 'multi', label: '👁 Xem trước nhiều bài cùng lúc (cả thư mục)', run: () => { closeModal(); toggleMultiPreview(); } },
      { id: 'printplain', label: '🖨 In thuần văn bản nhiều đề (Ctrl+Shift+P)', run: () => { closeModal(); triggerMultiPlainPrint(); } },
      { id: 'undo', label: '↩ Hoàn tác đề thi (Undo)', run: () => { closeModal(); doUndo(); } },
      { id: 'redo', label: '↪ Làm lại đề thi (Redo)', run: () => { closeModal(); doRedo(); } },
      { id: 'ai', label: '✨ Mở khung AI Studio', run: () => { closeModal(); const fab = document.getElementById('aisFab'); if (fab) fab.click(); } },
      { id: 'st', label: '🧪 Mở Phòng Sinh Test', run: () => { closeModal(); const b = document.getElementById('btnOpenSinhtest'); if (b) b.click(); } },
      { id: 'copy', label: '📋 Copy thông số đề cho Sinh Test', run: () => { closeModal(); copySinhtestMeta(); } },
      { id: 'bk', label: '⬇ Sao lưu toàn bộ dữ liệu (.json)', run: () => { closeModal(); const b = document.getElementById('sgBackupBtn'); if (b) b.click(); } },
      { id: 'cursor', label: '🐭 Bật / tắt chuột Pokémon', run: () => { closeModal(); togglePokemonCursor(); } },
      { id: 'lite', label: isLiteMode() ? '✨ Bật lại hiệu ứng nền Pokémon' : '⚡ Bật chế độ nhẹ (tắt nền động)', run: () => { closeModal(); applyLiteMode(!isLiteMode()); } },
    ];
    const probs = gatherProblems();

    modal.innerHTML = `
      <div class="pt-head">
        <span>⌘ Tìm nhanh &amp; Lệnh (Ctrl+K)</span>
        <button type="button" class="pt-close" id="ptCloseBtn" aria-label="Đóng">✕</button>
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
          html += `<button type="button" class="pt-item ${i === activeIdx ? 'active' : ''}" data-idx="${i}"><span>${esc(a.label)}</span></button>`;
        });
      }
      if (pMatch.length) {
        html += '<div class="pt-sec-lbl">Bài thi trong kho</div>';
        pMatch.forEach((p) => {
          const i = visibleItems.length;
          visibleItems.push({ kind: 'prob', item: p });
          html += `<button type="button" class="pt-item ${i === activeIdx ? 'active' : ''}" data-idx="${i}"><span>📄 ${esc(p.label)}</span><span class="pt-badge ok">Mở</span></button>`;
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

  // ---------- 7. Orphan "— HẾT —" Page-Break Warning ----------
  function checkOrphanFooter() {
    const badge = document.getElementById('v2Pages');
    if (!badge || !badge.parentElement) return;

    let pill = document.getElementById('ptOrphanPill');
    const sheet = document.getElementById('printSheet');
    const endMark = document.getElementById('efEndSingle');
    const pagesText = (badge.textContent || '').match(/\d+/);
    const pages = pagesText ? parseInt(pagesText[0], 10) : 1;

    let isOrphan = false;
    if (sheet && endMark && pages > 1) {
      // Approximate A4 height at 96 DPI (~1122px)
      const h = sheet.scrollHeight || 0;
      const rem = h % 1122;
      if (rem > 0 && rem < 115) isOrphan = true;
    }

    if (isOrphan) {
      if (!pill) {
        pill = document.createElement('span');
        pill.id = 'ptOrphanPill';
        pill.className = 'pt-orphan-pill no-print';
        pill.textContent = '⚠ — HẾT — có thể rớt lẻ';
        pill.title = 'Dòng cuối đề (— HẾT —) có thể bị đẩy lẻ sang đầu trang cuối. Hãy giảm nhẹ cỡ chữ hoặc lề trên/dưới.';
        badge.after(pill);
      }
    } else if (pill) {
      pill.remove();
    }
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
      showMiniToast(on ? '🐭 Đã bật chuột Pokémon' : '🖱️ Đã tắt chuột Pokémon (dùng chuột hệ thống)');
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
    showMiniToast(on ? '👁 Đang xem trước toàn bộ bài trong thư mục' : '📄 Đã quay lại xem trước 1 bài');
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
      '<span>👁 Xem nhiều bài</span>' +
      '<span class="pt-util-state" id="ptPmMultiState">1 BÀI</span>';
    multiBtn.onclick = () => {
      toggleMultiPreview();
      dd.classList.remove('open');
    };
    menu.appendChild(multiBtn);

    const colorAllBtn = document.createElement('button');
    colorAllBtn.type = 'button';
    colorAllBtn.className = 'pt-pm-item';
    colorAllBtn.innerHTML = '<span>🗂 Sắp xếp lưới bài (Canva)</span>';
    colorAllBtn.onclick = () => {
      dd.classList.remove('open');
      openSlideOrganizer();
    };
    menu.appendChild(colorAllBtn);

    const printColorAllBtn = document.createElement('button');
    printColorAllBtn.type = 'button';
    printColorAllBtn.className = 'pt-pm-item';
    printColorAllBtn.innerHTML = '<span>🖨 In gộp bản màu (chọn bài)</span>';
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
      '<span>🖨 In thuần nhiều đề</span>' +
      '<span class="pt-kbd">Ctrl+Shift+P</span>';
    plainAllBtn.onclick = () => {
      dd.classList.remove('open');
      triggerMultiPlainPrint();
    };
    menu.appendChild(plainAllBtn);

    const ansBtn = document.createElement('button');
    ansBtn.type = 'button';
    ansBtn.className = 'pt-pm-item';
    ansBtn.innerHTML = '<span>💡 Xuất PDF đáp án</span>';
    ansBtn.onclick = () => {
      dd.classList.remove('open');
      const b = document.getElementById('btnPrintAnswerKey');
      if (b) b.click();
    };
    menu.appendChild(ansBtn);

    const setupBtn = document.createElement('button');
    setupBtn.type = 'button';
    setupBtn.className = 'pt-pm-item';
    setupBtn.innerHTML = '<span>⚙ Lề / tỷ lệ trang in…</span>';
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
      btn.innerHTML = '<span>⌘</span><span class="pt-kbd">Ctrl+K</span>';
      btn.onclick = openPaletteModal;
      anchor.parentElement.insertBefore(btn, anchor);
    }

    if (!document.getElementById('ptUtilWrap')) {
      const wrap = document.createElement('div');
      wrap.id = 'ptUtilWrap';
      wrap.className = 'pt-util-wrap';
      wrap.innerHTML = `
        <button type="button" class="pt-top-btn" id="ptUtilToggle" title="Mở menu tiện ích">
          <span>⚙️ Tiện ích ▾</span>
        </button>
        <div class="pt-util-menu" role="menu">
          <button type="button" class="pt-util-item" id="ptUtilGrid"><span>🗂 Lưới bài &amp; thư mục (Canva)</span></button>
          <button type="button" class="pt-util-item" id="ptUtilLint"><span>🩺 Kiểm tra lỗi đề thi</span></button>
          <div class="pt-util-div"></div>
          <button type="button" class="pt-util-item" id="ptUtilCursor">
            <span>🐭 Chuột Pokémon</span>
            <span class="pt-util-state" id="ptUtilCursorState">BẬT</span>
          </button>
          <button type="button" class="pt-util-item" id="ptUtilFx">
            <span>✨ Hiệu ứng nền động</span>
            <span class="pt-util-state" id="ptUtilFxState">BẬT</span>
          </button>
          <div class="pt-util-div"></div>
          <button type="button" class="pt-util-item" id="ptUtilTour"><span>❓ Hướng dẫn Tour</span></button>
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
      wrap.querySelector('#ptUtilLint').onclick = () => { wrap.classList.remove('open'); openLinterModal(); };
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
        <span>🌐 Kết nối nhanh</span>
        <button type="button" class="pt-close" id="ptHubReset" title="Khôi phục danh sách mặc định" style="width:auto;padding:0 6px;font-size:.68rem">↺ Mặc định</button>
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
          <span>🗂 Lưới bài &amp; thư mục (kéo thả đổi thứ tự giống Canva)</span>
          <button type="button" class="pt-close" id="ptCloseBtn" aria-label="Đóng">✕</button>
        </div>
        <div class="pt-grid-folders" id="ptGridFolders">
          ${snap.folders
            .map(
              (f) => `
            <button type="button" class="pt-gfolder ${f.fi === fi ? 'active' : ''}" draggable="true" data-fi="${f.fi}">
              <span>📁 ${esc(f.name)}</span>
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

  function boot() {
    applyLiteMode(isLiteMode());
    mountTopbarButtons();
    mountQuickHub();
    mountLeftNavGridBtn();
    setTimeout(mountTopbarButtons, 350);
    setTimeout(mountLeftNavGridBtn, 450);
    setTimeout(mountIntoPrintDropdown, 600);
    setTimeout(mountIntoPrintDropdown, 1200);
    setTimeout(captureSnapshot, 600);
    setInterval(captureSnapshot, 3500);
    setTimeout(checkOrphanFooter, 700);
    setInterval(checkOrphanFooter, 2500);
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
