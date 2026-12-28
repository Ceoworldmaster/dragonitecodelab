/* =====================================================================
 * Outer App Theme Controller (Light / Dark Mode)
 * Persists user preference, syncs AI Studio automatically via event.
 * ===================================================================== */
(function () {
  'use strict';

  const THEME_KEY = 'printpdf_ui_theme_v1';

  const SUN_SVG =
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
    '<circle cx="12" cy="12" r="4"></circle>' +
    '<path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"></path>' +
    '</svg>';

  const MOON_SVG =
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
    '<path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"></path>' +
    '</svg>';

  function getCurrentTheme() {
    return document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light';
  }

  function applyTheme(next, broadcast) {
    const theme = next === 'dark' ? 'dark' : 'light';
    document.documentElement.dataset.theme = theme;
    try {
      localStorage.setItem(THEME_KEY, theme);
    } catch {
      // ignore storage errors
    }
    const btn = document.getElementById('btnThemeToggle');
    if (btn) {
      btn.innerHTML = theme === 'dark' ? SUN_SVG : MOON_SVG;
      const tip = theme === 'dark' ? 'Chuyển giao diện sáng' : 'Chuyển giao diện tối (Dark Mode)';
      btn.setAttribute('aria-label', tip);
      btn.setAttribute('data-tip', tip);
      btn.setAttribute('title', tip);
    }
    if (broadcast !== false) {
      window.dispatchEvent(new CustomEvent('printpdf-theme-change', { detail: { theme } }));
    }
  }

  window.__uiTheme = {
    get: getCurrentTheme,
    set: (t) => applyTheme(t, true),
    toggle: () => applyTheme(getCurrentTheme() === 'dark' ? 'light' : 'dark', true),
  };

  function mountToggleButton() {
    if (document.getElementById('btnThemeToggle')) {
      applyTheme(getCurrentTheme(), false);
      return;
    }
    const anchor = document.getElementById('togglePanel') || document.getElementById('btnPrint');
    if (!anchor || !anchor.parentElement) return;

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.id = 'btnThemeToggle';
    btn.className = 'icon-btn';
    btn.addEventListener('click', () => window.__uiTheme.toggle());
    anchor.parentElement.insertBefore(btn, anchor);
    applyTheme(getCurrentTheme(), false);
  }

  function mountPreviewZoom() {
    const bar = document.querySelector('.v2-prevbar');
    if (!bar || document.getElementById('v2ZoomGrp')) return;

    const ZOOM_KEY = 'printpdf_preview_zoom_v1';
    const MIN_Z = 0.5;
    const MAX_Z = 1.5;
    const STEP = 0.1;

    function calcFitZoom() {
      const stage = document.getElementById('v2Stage');
      const avail = stage ? stage.clientWidth - 24 : window.innerWidth - 620;
      if (avail <= 0) return 0.85;
      const z = Math.min(1, Math.max(MIN_Z, avail / 810));
      return Math.round(z * 20) / 20;
    }

    let zoom = parseFloat(localStorage.getItem(ZOOM_KEY) || '');
    if (!Number.isFinite(zoom) || zoom < MIN_Z || zoom > MAX_Z) {
      zoom = calcFitZoom();
    }

    const grp = document.createElement('div');
    grp.className = 'v2-zoom-grp';
    grp.id = 'v2ZoomGrp';
    grp.innerHTML =
      '<button type="button" class="v2-zoom-btn" id="v2ZoomOut" title="Thu nhỏ xem trước" aria-label="Thu nhỏ xem trước">−</button>' +
      '<button type="button" class="v2-zoom-val" id="v2ZoomVal" title="Bấm để vừa khung / 100%" aria-label="Đặt lại tỷ lệ xem trước"></button>' +
      '<button type="button" class="v2-zoom-btn" id="v2ZoomIn" title="Phóng to xem trước" aria-label="Phóng to xem trước">+</button>';

    // 1) Group all print buttons into a single clean dropdown "In / Xuất PDF ▾" on the topbar
    const printBtns = Array.from(bar.querySelectorAll('.v2-pbtn'));
    if (printBtns.length && !document.getElementById('v2PrintDD')) {
      const dd = document.createElement('div');
      dd.className = 'v2-print-dd';
      dd.id = 'v2PrintDD';
      dd.innerHTML =
        '<button type="button" class="v2-print-trigger" id="v2PrintDDBtn" aria-haspopup="menu">' +
        '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9V3h12v6M6 18H4a1 1 0 0 1-1-1v-6a1 1 0 0 1 1-1h16a1 1 0 0 1 1 1v6a1 1 0 0 1-1 1h-2M6 14h12v7H6v-7Z"/></svg>' +
        '<span>In / Xuất</span>' +
        '<svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9l6 6 6-6"/></svg>' +
        '</button>' +
        '<div class="v2-print-menu" role="menu"></div>';

      const menu = dd.querySelector('.v2-print-menu');
      const labels = {
        v2PrintColor: 'In bản màu',
        v2PrintPlain: 'In văn bản thuần',
      };
      printBtns.forEach((btn) => {
        if (labels[btn.id]) {
          const span = btn.querySelector('.v2-lbl');
          if (span) span.textContent = labels[btn.id];
          else btn.insertAdjacentHTML('beforeend', `<span class="v2-lbl">${labels[btn.id]}</span>`);
        }
        btn.classList.remove('v2-ionly', 'pri');
        menu.appendChild(btn);
        btn.addEventListener('click', () => dd.classList.remove('open'));
      });

      // Extra high-value exports: Word (.docx), Contest Package (.zip) & Verify Samples
      const extraSep = document.createElement('div');
      extraSep.style.cssText = 'height:1px;background:rgba(148,163,184,.25);margin:4px 6px;';
      menu.appendChild(extraSep);

      const mkMenuItem = (id, iconCls, label, onClick) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.id = id;
        b.className = 'v2-pbtn';
        b.innerHTML = `<i class="${iconCls}" style="width:14px;text-align:center"></i><span class="v2-lbl">${label}</span>`;
        b.addEventListener('click', () => { dd.classList.remove('open'); onClick(); });
        menu.appendChild(b);
      };
      mkMenuItem('v2ExportDocx', 'fa-regular fa-file-word', 'Xuất Word (.docx)', () => {
        if (window.__examExport && window.__examExport.downloadDocx) {
          const scope = window.__examExport.readExportScope ? window.__examExport.readExportScope('folder') : null;
          if (scope) {
            window.__examExport.downloadDocx(scope.problems, {
              docTitle: scope.title,
              filename: scope.slug,
              examMeta: scope.examMeta,
              includeSolution: scope.problems.some((p) => p.hasSolution),
              pageBreakEach: true,
            });
          } else {
            window.__examExport.downloadDocx();
          }
        }
      });
      mkMenuItem('v2ExportPkgZip', 'fa-solid fa-box-archive', 'Gói bài thi (.zip)', () => {
        if (window.__examExport && window.__examExport.downloadContestZip) {
          window.__examExport.downloadContestZip({ scope: 'folder', autoToast: true });
        }
      });
      mkMenuItem('v2VerifySamples', 'fa-solid fa-clipboard-check', 'Kiểm tra test mẫu', () => {
        const qs = saveTestgenContext();
        const suffix = qs.toString() ? `?${qs.toString()}&verify=1` : '?verify=1';
        window.open(`/sinhtest-studio${suffix}`, '_blank', 'noopener');
      });

      const trigger = dd.querySelector('#v2PrintDDBtn');
      trigger.addEventListener('click', (e) => {
        e.stopPropagation();
        dd.classList.toggle('open');
      });
      document.addEventListener('click', (e) => {
        if (!dd.contains(e.target)) dd.classList.remove('open');
      });
      bar.appendChild(dd);
    }

    // 2) Move Zoom + Fit + Page Breaks into a sleek floating pill dock at the bottom of the preview stage
    const stage = document.getElementById('v2Stage');
    const previewParent = (stage && stage.parentElement) || bar.parentElement;
    if (previewParent && !document.getElementById('v2FloatDock')) {
      const dock = document.createElement('div');
      dock.id = 'v2FloatDock';
      dock.className = 'no-print';
      dock.appendChild(grp);

      const fitBtn = document.getElementById('v2FitBtn');
      const brkBtn = document.getElementById('v2BrkBtn');
      if (fitBtn || brkBtn) {
        const sep = document.createElement('span');
        sep.className = 'v2-dock-sep';
        dock.appendChild(sep);
        if (fitBtn) dock.appendChild(fitBtn);
        if (brkBtn) dock.appendChild(brkBtn);
      }
      previewParent.appendChild(dock);
    } else {
      bar.appendChild(grp);
    }

    const lbl = grp.querySelector('#v2ZoomVal');

    function applyZoom(val, persist) {
      zoom = Math.round(Math.min(MAX_Z, Math.max(MIN_Z, val)) * 100) / 100;
      document.documentElement.style.setProperty('--pv-zoom', String(zoom));
      lbl.textContent = `${Math.round(zoom * 100)}%`;
      if (persist !== false) {
        try {
          localStorage.setItem(ZOOM_KEY, String(zoom));
        } catch {
          // ignore
        }
      }
    }

    grp.querySelector('#v2ZoomOut').addEventListener('click', () => applyZoom(zoom - STEP));
    grp.querySelector('#v2ZoomIn').addEventListener('click', () => applyZoom(zoom + STEP));
    lbl.addEventListener('click', () => {
      const fit = calcFitZoom();
      applyZoom(Math.abs(zoom - fit) < 0.03 ? 1 : fit);
    });

    applyZoom(zoom, false);
  }

  function mountSolutionExpand() {
    const panel = document.querySelector('#formPanel [data-panel="solx"]');
    if (!panel || document.getElementById('btnSolExpand')) return;
    const solxHost = document.getElementById('solxHost');

    const bar = document.createElement('div');
    bar.id = 'solExpandBar';
    bar.className = 'sol-expand-bar no-print';
    bar.innerHTML = '<span class="sol-expand-title"><i class="fa-solid fa-lightbulb"></i><span>Soạn lời giải &amp; code mẫu</span></span>';

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.id = 'btnSolExpand';
    btn.className = 'sol-expand-btn no-print';
    btn.title = 'Mở rộng Lời giải ra cửa sổ riêng';
    btn.setAttribute('aria-label', 'Mở rộng Lời giải ra cửa sổ riêng');
    bar.appendChild(btn);

    const placeholder = document.createElement('div');
    placeholder.className = 'hidden';

    const backdrop = document.createElement('div');
    backdrop.className = 'sol-expand-backdrop no-print';
    backdrop.setAttribute('role', 'dialog');
    backdrop.setAttribute('aria-modal', 'true');
    backdrop.setAttribute('aria-label', 'Cửa sổ soạn Lời giải');
    document.body.appendChild(backdrop);

    let expanded = false;

    function syncBtn() {
      btn.innerHTML = expanded
        ? '<i class="fa-solid fa-compress"></i><span>Thu gọn (Esc)</span>'
        : '<i class="fa-solid fa-expand"></i><span>Cửa sổ riêng</span>';
      btn.title = expanded ? 'Đưa Lời giải về thanh bên (Esc)' : 'Mở rộng Lời giải ra cửa sổ riêng';
    }

    function setExpanded(next) {
      if (expanded === !!next) return;
      expanded = !!next;
      if (expanded) {
        panel.parentNode.insertBefore(placeholder, panel);
        backdrop.appendChild(panel);
        backdrop.classList.add('open');
        document.body.style.overflow = 'hidden';
      } else {
        backdrop.classList.remove('open');
        if (placeholder.parentNode) {
          placeholder.parentNode.insertBefore(panel, placeholder);
          placeholder.remove();
        }
        document.body.style.overflow = '';
      }
      syncBtn();
    }

    btn.addEventListener('click', () => setExpanded(!expanded));
    backdrop.addEventListener('click', (e) => {
      if (e.target === backdrop) {
        setExpanded(false);
        return;
      }
      // Auto-close modal when user clicks "Chỉ lời giải" / "Đề + lời giải" / "Cài đặt in lời giải"
      // so they immediately see the preview or print settings behind the modal.
      if (expanded && e.target.closest('.sol-view-row button, [data-sol-view], [data-a="print-cfg"]')) {
        setTimeout(() => setExpanded(false), 60);
      }
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && expanded) setExpanded(false);
    });

    if (solxHost && solxHost.parentNode === panel) {
      panel.insertBefore(bar, solxHost);
    } else {
      panel.prepend(bar);
    }
    syncBtn();
  }

  function mountSinhtestButton() {
    if (document.getElementById('btnOpenSinhtest')) return;
    const anchor = document.getElementById('btnStartTour') || document.getElementById('btnThemeToggle') || document.getElementById('togglePanel') || document.getElementById('btnPrint');
    if (!anchor || !anchor.parentElement) return;

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.id = 'btnOpenSinhtest';
    btn.className = 'chip-btn';
    btn.title = 'Mở Phòng Sinh Test (Python + Linux g++ trên Render)';
    btn.setAttribute('aria-label', 'Mở PokéLab Sinh Test Studio');
    btn.title = 'Mở Sinh bộ test kéo thả & Code Gen (/sinhtest-studio)';
    btn.innerHTML =
      '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      '<polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"></polygon>' +
      '</svg>' +
      '<span>Sinh test</span>';
    btn.addEventListener('click', () => {
      const qs = saveTestgenContext();
      const suffix = qs.toString() ? `?${qs.toString()}` : '';
      window.open(`/sinhtest-studio${suffix}`, '_blank', 'noopener');
    });
    anchor.parentElement.insertBefore(btn, anchor);

    // Place standalone Stress Test button right beside "Sinh test"
    if (!document.getElementById('btnOpenStress')) {
      const sBtn = document.createElement('button');
      sBtn.type = 'button';
      sBtn.id = 'btnOpenStress';
      sBtn.className = 'chip-btn';
      sBtn.title = 'Mở trang Stress Test riêng (đối chiếu Code chuẩn ↔ Code trâu)';
      sBtn.setAttribute('aria-label', 'Mở PokéLab Stress Arena');
      sBtn.style.cssText = 'background:linear-gradient(135deg,#E11D48,#F97316);color:#fff;border:1.5px solid #9F1239;font-weight:800;';
      sBtn.innerHTML = '<i class="fa-solid fa-scale-balanced" style="font-size:12px"></i><span>Stress</span>';
      sBtn.addEventListener('click', () => {
        saveTestgenContext();
        window.open('/stress-test', '_blank', 'noopener');
      });
      btn.parentElement.insertBefore(sBtn, btn.nextSibling);
    }
  }

  function saveTestgenContext() {
    const qs = new URLSearchParams();
    const val = (id) => (document.getElementById(id) || {}).value || '';
    const code = val('f-code');
    const file = val('f-file');
    if (code.trim()) qs.set('code', code.trim());
    if (file.trim()) qs.set('file', file.trim());
    try {
      const st = window.__aiStudioBridge && typeof window.__aiStudioBridge.getCurrentState === 'function'
        ? window.__aiStudioBridge.getCurrentState()
        : null;
      const meta = (st && st.meta) || {};
      const body = (st && st.body) || {};
      const validSamples = (st && Array.isArray(st.io))
        ? st.io.filter((t) => (t.input || '').trim() || (t.output || '').trim())
        : [];
      const ctx = {
        org: meta['f-org'] || val('f-org'),
        orgSub: meta['f-org-sub'] || val('f-org-sub'),
        code: meta['f-code'] || code.trim(),
        file: meta['f-file'] || file.trim(),
        title: meta['f-title'] || val('f-title'),
        timeLimit: meta['f-time'] || val('f-time'),
        memLimit: meta['f-mem'] || val('f-mem'),
        desc: body['f-desc'] || val('f-desc'),
        req: body['f-req'] || val('f-req'),
        inputSpec: body['f-input-req'] || val('f-input-req'),
        outputSpec: body['f-output-req'] || val('f-output-req'),
        constraints: body['f-gcons'] || val('f-gcons'),
        note: body['f-note'] || val('f-note'),
        sampleInput: validSamples[0] ? (validSamples[0].input || '') : '',
        sampleOutput: validSamples[0] ? (validSamples[0].output || '') : '',
        samples: validSamples,
        subtaskList: (st && Array.isArray(st.sub)) ? st.sub : [],
        subtasks: (st && Array.isArray(st.sub) && st.sub.length)
          ? st.sub.map((s, i) => {
            const d = String(s.desc || '').replace(/:+\s*$/, '').trim() || `Subtask ${i + 1}`;
            const c = String(s.cond || '').trim();
            return c ? `${d}: ${c}` : d;
          }).join('\n')
          : '',
      };
      localStorage.setItem('pokelab_testgen_context_v1', JSON.stringify(ctx));
    } catch {}
    return qs;
  }

  function boot() {
    mountToggleButton();
    mountPreviewZoom();
    mountSolutionExpand();
    mountSinhtestButton();
    // Retry briefly in case index.html builds .v2-prevbar after DOMContentLoaded
    if (!document.getElementById('v2ZoomGrp')) {
      setTimeout(mountPreviewZoom, 150);
      setTimeout(mountPreviewZoom, 600);
    }
    if (!document.getElementById('btnSolExpand')) {
      setTimeout(mountSolutionExpand, 200);
    }
    if (!document.getElementById('btnOpenSinhtest')) {
      setTimeout(mountSinhtestButton, 300);
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
