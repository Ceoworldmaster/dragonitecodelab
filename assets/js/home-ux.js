/* =========================================================================
 * PokéLab Studio — Progressive UX & Information Architecture Layer (home-ux.js)
 * Non-destructive enhancement on top of index.html:
 *   1. Clear natural Vietnamese/English section names & role grouping
 *   2. 5-step Workflow Strip (Tạo đề → Biên soạn → Hoàn thiện → Kiểm tra → Xuất bản)
 *   3. Quick Command Palette trigger pill (Ctrl+K)
 *   4. Smart Collapsible Sections (<details class="hux-fold">) for optional fields
 *   5. Live Save Status Indicator (Đang lưu… → Đã lưu HH:MM:SS)
 *   6. Responsive Mobile/Tablet Switcher (Biên soạn / Xem trước PDF)
 * NEVER deletes or renames any existing ID, data-tab, or data-panel!
 * ========================================================================= */
(function initHomeUX() {
  'use strict';
  if (window.__pokelabHomeUX) return;
  window.__pokelabHomeUX = true;

  const isEn = () =>
    (window.PokeUI && window.PokeUI.getLang ? window.PokeUI.getLang() === 'en' : document.documentElement.getAttribute('data-ui-lang') === 'en');

  const LABELS = {
    import:    { vi: 'Trợ lý AI',           en: 'AI Assistant',  tipVi: 'Trợ lý AI — Tạo đề, hỗ trợ nội dung & xử lý tài liệu', tipEn: 'AI Assistant — Create & parse exams' },
    meta:      { vi: 'Thông tin bài',       en: 'Problem Info',  tipVi: 'Tên bài, mã bài, giới hạn thời gian & bộ nhớ', tipEn: 'Title, code, time & memory limits' },
    body:      { vi: 'Đề bài',              en: 'Statement',     tipVi: 'Mô tả, yêu cầu, định dạng Input & Output', tipEn: 'Description, task, Input & Output format' },
    io:        { vi: 'Input / Output',      en: 'Samples',       tipVi: 'Các bộ test mẫu & giải thích', tipEn: 'Sample test cases & explanations' },
    sub:       { vi: 'Ràng buộc',           en: 'Constraints',   tipVi: 'Ràng buộc chung, Subtask & bảng chấm điểm', tipEn: 'Global constraints, subtasks & scoring' },
    solution:  { vi: 'Ghi chú & hướng dẫn', en: 'Notes & Guide', tipVi: 'Ghi chú bổ sung cho thí sinh / giáo viên', tipEn: 'Additional notes & guidance' },
    solx:      { vi: 'Lời giải',            en: 'Editorial',     tipVi: 'Ý tưởng giải, độ phức tạp & code mẫu', tipEn: 'Editorial idea, complexity & sample code' },
    watermark: { vi: 'Thiết lập tài liệu',  en: 'Document',      tipVi: 'Đầu đề, trang bìa, logo, đơn vị & watermark', tipEn: 'Header, cover, logo & watermark' },
  };

  function applyLabels() {
    const en = isEn();
    Object.entries(LABELS).forEach(([tab, info]) => {
      const btn = document.querySelector(`.poke-tab[data-tab="${tab}"]`);
      if (btn) {
        const lbl = btn.querySelector('.poke-tab-label');
        if (lbl) lbl.textContent = en ? info.en : info.vi;
        btn.title = en ? info.tipEn : info.tipVi;
        btn.setAttribute('aria-label', en ? info.en : info.vi);
      }
      const panel = document.querySelector(`#formPanel [data-panel="${tab}"]`);
      if (panel) {
        const head = panel.querySelector('.panel-heading');
        if (head) {
          const textNode = Array.from(head.childNodes).find((n) => n.nodeType === 3 && n.textContent.trim());
          if (textNode) textNode.textContent = en ? info.en : info.vi;
        }
      }
    });

    const metaLink = document.getElementById('pkMetaBrandLink');
    if (metaLink) {
      const sp = metaLink.querySelector('span');
      if (sp) {
        sp.innerHTML = en
          ? 'Header, cover, logo &amp; school name live in <b>Document → Header &amp; Footer</b>'
          : 'Đầu đề, trang bìa, logo &amp; đơn vị nằm ở <b>Thiết lập tài liệu → Đầu &amp; Cuối đề</b>';
      }
    }
  }

  function clickTab(tabName) {
    const btn = document.querySelector(`.poke-tab[data-tab="${tabName}"]`);
    if (btn) btn.click();
    if (window.innerWidth < 1024) document.body.classList.remove('hux-view-preview');
  }

  function mountWorkflowStrip() {
    const fp = document.getElementById('formPanel');
    const tabbar = fp && fp.querySelector('.poke-tabbar');
    if (!fp || !tabbar || document.getElementById('huxWorkflow')) return;

    const en = isEn();
    const strip = document.createElement('div');
    strip.id = 'huxWorkflow';
    strip.className = 'hux-wf no-print';
    strip.innerHTML = `
      <div class="hux-wf-steps" role="navigation" aria-label="Quy trình soạn đề">
        <button type="button" class="hux-step" data-step="create" title="${en ? 'Create or import exam' : 'Tạo thư mục, thêm bài hoặc nhập từ AI/JSON'}"><b>1</b><span>${en ? 'Create' : 'Tạo đề'}</span></button>
        <button type="button" class="hux-step on" data-step="edit" title="${en ? 'Edit problem statement' : 'Nhập thông tin, đề bài, IO & ràng buộc'}"><b>2</b><span>${en ? 'Write' : 'Biên soạn'}</span></button>
        <button type="button" class="hux-step" data-step="finish" title="${en ? 'Editorial & document settings' : 'Lời giải, code mẫu & thiết lập tài liệu'}"><b>3</b><span>${en ? 'Polish' : 'Hoàn thiện'}</span></button>
        <button type="button" class="hux-step" data-step="review" title="${en ? 'Inspect PDF preview' : 'Kiểm tra bản xem trước PDF'}"><b>4</b><span>${en ? 'Preview' : 'Kiểm tra'}</span></button>
        <button type="button" class="hux-step" data-step="export" title="${en ? 'Export PDF or Word' : 'Xuất PDF đề thi / đáp án'}"><b>5</b><span>${en ? 'Export' : 'Xuất bản'}</span></button>
      </div>
      <button type="button" class="hux-cmd-btn" id="huxCmdBtn" title="${en ? 'Quick search & commands (Ctrl+K)' : 'Tìm kiếm nhanh & lệnh (Ctrl+K)'}">
        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>
        <kbd>Ctrl K</kbd>
      </button>`;

    fp.insertBefore(strip, tabbar);

    const setStep = (step) => {
      strip.querySelectorAll('.hux-step').forEach((b) => b.classList.toggle('on', b.dataset.step === step));
    };

    strip.querySelectorAll('.hux-step').forEach((btn) => {
      btn.addEventListener('click', () => {
        const s = btn.dataset.step;
        if (s === 'create') clickTab('import');
        else if (s === 'edit') clickTab('meta');
        else if (s === 'finish') clickTab('solx');
        else if (s === 'review') {
          if (window.innerWidth < 1024) {
            document.body.classList.add('hux-view-preview');
            syncMobileSwitch();
          }
          const stage = document.getElementById('v2Stage');
          if (stage) stage.scrollIntoView({ behavior: 'smooth', block: 'start' });
          setStep('review');
        } else if (s === 'export') {
          const dd = document.getElementById('v2PrintDDBtn');
          const pr = document.getElementById('btnPrint');
          if (dd) dd.click();
          else if (pr) pr.click();
          setStep('export');
        }
      });
    });

    const cmdBtn = document.getElementById('huxCmdBtn');
    if (cmdBtn) {
      cmdBtn.addEventListener('click', () => {
        document.dispatchEvent(new KeyboardEvent('keydown', { key: 'k', ctrlKey: true, bubbles: true }));
      });
    }

    // Keep workflow step synced with active tab
    const syncStepFromTab = () => {
      const act = document.querySelector('#formPanel .poke-tab.active');
      const tab = act ? act.dataset.tab : 'meta';
      if (tab === 'import') setStep('create');
      else if (tab === 'solx' || tab === 'solution' || tab === 'watermark') setStep('finish');
      else setStep('edit');
    };
    tabbar.addEventListener('click', () => setTimeout(syncStepFromTab, 20));
    syncStepFromTab();
  }

  function wrapFold(targetEl, title, openByDefault) {
    if (!targetEl || !targetEl.parentNode || targetEl.closest('details.hux-fold')) return;
    const det = document.createElement('details');
    det.className = 'hux-fold';
    if (openByDefault) det.open = true;
    const sum = document.createElement('summary');
    sum.innerHTML = `<span class="hux-fold-t">${title}</span><span class="hux-fold-tag">Tùy chọn</span><svg class="hux-fold-chev" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>`;
    const body = document.createElement('div');
    body.className = 'hux-fold-body';
    targetEl.parentNode.insertBefore(det, targetEl);
    body.appendChild(targetEl);
    det.appendChild(sum);
    det.appendChild(body);
  }

  function mountCollapsibleSections() {
    // 1. Optional illustration image block inside "Đề bài" (Statement)
    const imgDrop = document.getElementById('f-desc-img-drop');
    const imgInput = document.getElementById('f-desc-img');
    if (imgDrop && imgDrop.parentElement && imgDrop.parentElement.parentElement) {
      const block = imgDrop.parentElement;
      const hasImg = !!(imgInput && imgInput.value && imgInput.value.trim());
      wrapFold(block, isEn() ? 'Illustration Image' : 'Ảnh minh họa', hasImg);
    }

    // 2. Optional Scoring table inside "Ràng buộc" (Constraints)
    const scoreBox = document.getElementById('scoreBox');
    const scoreChk = document.getElementById('score-enabled');
    if (scoreBox) {
      wrapFold(scoreBox, isEn() ? 'Scoring Table' : 'Bảng chấm điểm (Scoring)', !!(scoreChk && scoreChk.checked));
    }
  }

  function mountLiveSaveIndicator() {
    const ind = document.getElementById('autosaveIndicator');
    const fp = document.getElementById('formPanel');
    if (!ind || !fp) return;
    const lbl = ind.querySelector('span');
    let timer = null;
    const setSaved = () => {
      ind.classList.remove('hux-saving');
      const now = new Date();
      const t = now.toTimeString().slice(0, 8);
      if (lbl) lbl.textContent = isEn() ? 'Saved' : 'Đã lưu';
      ind.title = (isEn() ? 'Last saved at ' : 'Lần lưu gần nhất: ') + t;
    };
    const markSaving = () => {
      ind.classList.add('hux-saving');
      if (lbl) lbl.textContent = isEn() ? 'Saving…' : 'Đang lưu…';
      clearTimeout(timer);
      timer = setTimeout(setSaved, 700);
    };
    fp.addEventListener('input', markSaving, { passive: true });
    fp.addEventListener('change', markSaving, { passive: true });
  }

  function syncMobileSwitch() {
    const sw = document.getElementById('huxMobSwitch');
    if (!sw) return;
    const pv = document.body.classList.contains('hux-view-preview');
    sw.querySelectorAll('button').forEach((b) => {
      b.classList.toggle('on', (b.dataset.m === 'preview') === pv);
    });
  }

  function mountMobileSwitch() {
    const grid = document.getElementById('layoutGrid');
    if (!grid || document.getElementById('huxMobSwitch')) return;
    const sw = document.createElement('div');
    sw.id = 'huxMobSwitch';
    sw.className = 'hux-mob-sw no-print';
    sw.innerHTML = `
      <button type="button" data-m="edit" class="on">Biên soạn</button>
      <button type="button" data-m="preview">Xem trước PDF</button>`;
    grid.parentNode.insertBefore(sw, grid);
    sw.addEventListener('click', (e) => {
      const btn = e.target.closest('button[data-m]');
      if (!btn) return;
      document.body.classList.toggle('hux-view-preview', btn.dataset.m === 'preview');
      syncMobileSwitch();
    });
  }

  function boot() {
    applyLabels();
    mountWorkflowStrip();
    mountCollapsibleSections();
    mountLiveSaveIndicator();
    mountMobileSwitch();
    window.addEventListener('pokelab:ui-lang', () => setTimeout(applyLabels, 80));
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => setTimeout(boot, 180));
  } else {
    setTimeout(boot, 180);
  }
})();
