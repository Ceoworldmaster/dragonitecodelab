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
        if (window.__examExport && window.__examExport.openPackageModal) {
          window.__examExport.openPackageModal('zip');
        } else if (window.__examExport && window.__examExport.downloadContestZip) {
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

    const pickSolPoke = () => {
      if (window.PokeDexRand && typeof window.PokeDexRand.pick === 'function') {
        return window.PokeDexRand.pick();
      }
      const id = Math.floor(Math.random() * 1000) + 1;
      const code = `#${String(id).padStart(3, '0')}`;
      return { id, code, name: `Pokémon ${code}`, label: `${code} POKÉMON`, url: `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/${id}.png`, color: '#EC4899', glow: 'rgba(236,72,153,.52)', soft: 'rgba(236,72,153,.18)' };
    };

    const SUB_COLORS = ['#A855F7', '#EC4899', '#10B981', '#0EA5E9', '#F59E0B', '#6366F1'];
    const bar = document.createElement('div');
    bar.id = 'solExpandBar';
    bar.className = 'sol-expand-bar no-print';
    bar.innerHTML =
      '<div class="sol-expand-brand">' +
        '<span class="sol-exp-mascot"><img id="solExpMascotImg" src="https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/151.png" alt="Pokémon" onerror="this.src=\'assets/img/logomain.png\'"></span>' +
        '<span class="sol-expand-title"><span>Không gian soạn lời giải</span><small id="solExpMeta">Chế độ tập trung</small></span>' +
      '</div>' +
      '<div class="sol-exp-actions">' +
        '<button type="button" id="btnSolSplitToggle" class="sol-split-btn" title="Bật/tắt xem trước song song"><i class="fa-solid fa-table-columns"></i><span>Chia đôi</span></button>' +
      '</div>';

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.id = 'btnSolExpand';
    btn.className = 'sol-expand-btn no-print';
    btn.title = 'Mở rộng Lời giải ra cửa sổ riêng';
    btn.setAttribute('aria-label', 'Mở rộng Lời giải ra cửa sổ riêng');
    bar.querySelector('.sol-exp-actions').appendChild(btn);

    const placeholder = document.createElement('div');
    placeholder.className = 'hidden';

    const backdrop = document.createElement('div');
    backdrop.className = 'sol-expand-backdrop no-print';
    backdrop.setAttribute('role', 'dialog');
    backdrop.setAttribute('aria-modal', 'true');
    backdrop.setAttribute('aria-label', 'Cửa sổ soạn Lời giải');
    document.body.appendChild(backdrop);

    // Left IDE Tree Navigator (shown only when expanded)
    const treePane = document.createElement('aside');
    treePane.id = 'solTreePane';
    treePane.className = 'sol-tree-pane hidden';
    treePane.innerHTML =
      '<div class="sol-tree-head">' +
        '<span><i class="fa-solid fa-sitemap"></i> CẤU TRÚC</span>' +
        '<button type="button" class="sol-tree-all" id="btnSolShowAll" title="Hiện tất cả hoặc chỉ hiện mục đang chọn">Tất cả</button>' +
      '</div>' +
      '<div class="sol-tree-list" id="solTreeList"></div>' +
      '<div class="sol-tree-foot">' +
        '<button type="button" class="sol-tree-add sub" data-tadd="sub"><i class="fa-solid fa-plus"></i> Subtask</button>' +
        '<button type="button" class="sol-tree-add note" data-tadd="note"><i class="fa-solid fa-plus"></i> Nhận xét</button>' +
      '</div>';

    let expanded = false;
    let splitOn = false;
    let syncTimer = null;
    let activeKey = 'intro'; // 'all' | 'intro' | 'qi' | 'empty' | 'sub:<id>'
    let collapsedSubs = new Set();
    let bodyObserver = null;
    let pendingSelectLast = false;

    const splitBtn = bar.querySelector('#btnSolSplitToggle');
    const wbMain = document.createElement('div');
    wbMain.className = 'sol-wb-main';
    const livePrev = document.createElement('div');
    livePrev.id = 'solExpLivePrev';
    livePrev.className = 'sol-exp-live-prev hidden';
    livePrev.innerHTML = '<div class="sol-exp-pv-head"><span><i class="fa-regular fa-eye"></i> Xem trước trực tiếp</span><span class="sol-exp-pv-badge" id="solExpPvCount">0 mục</span></div><div class="sol-exp-pv-body" id="solExpPvBody"></div>';

    function subIdOf(subEl, idx) {
      const inp = subEl.querySelector('input[data-f="title"]');
      return (inp && inp.dataset && inp.dataset.id) ? inp.dataset.id : `idx-${idx}`;
    }

    function applyTreeVisibility() {
      const body = document.getElementById('solxBody');
      if (!body) return;
      const kids = Array.from(body.children);
      const hasSubs = body.querySelectorAll(':scope > .sol-sub').length > 0;
      if (!expanded || activeKey === 'all') {
        body.classList.remove('sol-tree-filtered');
        kids.forEach((el) => el.removeAttribute('data-sol-vis'));
        return;
      }
      body.classList.add('sol-tree-filtered');
      kids.forEach((el) => {
        const isCtrl = el.classList.contains('sol-ctrl-card') || el.classList.contains('sol-intro');
        const isQi = el.classList.contains('sol-qi-card');
        const isEmpty = el.classList.contains('sol-empty-clean') || el.classList.contains('sol-empty');
        let show = false;
        if (activeKey === 'intro') {
          show = isCtrl || el.classList.contains('sol-cheat') || (!hasSubs && isEmpty);
        } else if (activeKey === 'qi') {
          show = isCtrl || isQi;
        } else if (activeKey === 'empty') {
          show = isCtrl || isEmpty || el.classList.contains('sol-add') || el.classList.contains('sol-cheat');
        } else if (activeKey.startsWith('sub:')) {
          const wantId = activeKey.slice(4);
          if (el.classList.contains('sol-sub')) {
            const idx = Array.from(body.querySelectorAll(':scope > .sol-sub')).indexOf(el);
            show = subIdOf(el, idx) === wantId;
          }
        }
        el.setAttribute('data-sol-vis', show ? '1' : '0');
      });
    }

    function renderTree(scrollToBlk) {
      const list = treePane.querySelector('#solTreeList');
      const allBtn = treePane.querySelector('#btnSolShowAll');
      const body = document.getElementById('solxBody');
      if (!list || !body) return;

      const subs = Array.from(body.querySelectorAll(':scope > .sol-sub'));
      if (pendingSelectLast && subs.length) {
        pendingSelectLast = false;
        activeKey = `sub:${subIdOf(subs[subs.length - 1], subs.length - 1)}`;
      }
      // Validate activeKey if a subtask was deleted
      if (activeKey.startsWith('sub:')) {
        const want = activeKey.slice(4);
        const exists = subs.some((el, i) => subIdOf(el, i) === want);
        if (!exists) activeKey = subs.length ? `sub:${subIdOf(subs[0], 0)}` : 'intro';
      }
      if (activeKey === 'empty' && subs.length) {
        activeKey = `sub:${subIdOf(subs[0], 0)}`;
      }

      if (allBtn) allBtn.classList.toggle('on', activeKey === 'all');

      const frag = document.createDocumentFragment();
      const makeItem = (cls, color, iconCls, label, key, badgeTxt) => {
        const row = document.createElement('button');
        row.type = 'button';
        row.className = `sol-t-item ${cls || ''}${activeKey === key ? ' on' : ''}`.trim();
        row.style.setProperty('--tc', color);
        row.innerHTML =
          `<i class="${iconCls}"></i>` +
          `<span class="sol-t-lbl"></span>` +
          (badgeTxt ? `<em class="sol-t-cnt">${badgeTxt}</em>` : '');
        row.querySelector('.sol-t-lbl').textContent = label;
        row.onclick = () => {
          activeKey = key;
          if (key === 'qi') {
            const qiBtn = body.querySelector('[data-a="qi-toggle"]');
            if (qiBtn && !body.querySelector('#solQiTa')) qiBtn.click();
          }
          renderTree();
          applyTreeVisibility();
          if (solxHost) solxHost.scrollTop = 0;
        };
        return row;
      };

      const headLbl = document.createElement('div');
      headLbl.className = 'sol-t-grp';
      headLbl.innerHTML = '<span>Thiết lập</span>';
      frag.appendChild(headLbl);

      const introInput = body.querySelector('input[data-id="head"]');
      const introTitle = (introInput && introInput.value.trim()) || 'Tổng quan & Tiêu đề';
      frag.appendChild(makeItem('', '#1E3A8A', 'fa-regular fa-lightbulb', introTitle, 'intro'));
      frag.appendChild(makeItem('', '#0F766E', 'fa-solid fa-bolt', 'Nhập nhanh (###)', 'qi'));

      const subGrp = document.createElement('div');
      subGrp.className = 'sol-t-grp';
      subGrp.innerHTML = `<span>Các mục lời giải</span><em class="sol-t-cnt">${subs.length}</em>`;
      frag.appendChild(subGrp);

      if (!subs.length) {
        frag.appendChild(makeItem('empty-hint', '#64748B', 'fa-solid fa-plus', 'Tạo subtask đầu tiên', 'empty'));
      } else {
        subs.forEach((subEl, ui) => {
          const sid = subIdOf(subEl, ui);
          const color = SUB_COLORS[ui % SUB_COLORS.length];
          const isNote = Boolean(subEl.querySelector('.sol-row .sol-tag.t'));
          const titleInp = subEl.querySelector('input[data-f="title"]');
          const numEl = subEl.querySelector('.sol-no');
          const rawTitle = (titleInp && titleInp.value.trim()) || (isNote ? 'Nhận xét chung' : `Subtask ${ui + 1}`);
          const badge = isNote ? 'NX' : ((numEl && numEl.textContent.trim()) || `#${ui + 1}`);
          const blks = Array.from(subEl.querySelectorAll('.sol-blk-ed'));
          const isCol = collapsedSubs.has(sid);

          const wrap = document.createElement('div');
          wrap.className = 'sol-t-subwrap';

          const row = document.createElement('div');
          row.className = `sol-t-item sub${activeKey === `sub:${sid}` ? ' on' : ''}`;
          row.style.setProperty('--tc', color);
          row.innerHTML =
            `<span class="sol-t-chev" title="Thu gọn / mở rộng">${isCol ? '▸' : '▾'}</span>` +
            `<em class="sol-t-no">${badge}</em>` +
            `<span class="sol-t-lbl"></span>` +
            `<em class="sol-t-cnt">${blks.length}</em>`;
          row.querySelector('.sol-t-lbl').textContent = rawTitle;

          row.querySelector('.sol-t-chev').onclick = (e) => {
            e.stopPropagation();
            if (collapsedSubs.has(sid)) collapsedSubs.delete(sid);
            else collapsedSubs.add(sid);
            renderTree();
          };
          row.onclick = () => {
            activeKey = `sub:${sid}`;
            renderTree();
            applyTreeVisibility();
            if (solxHost) solxHost.scrollTop = 0;
          };
          wrap.appendChild(row);

          if (!isCol && blks.length) {
            blks.forEach((bEl, bi) => {
              const isCode = Boolean(bEl.querySelector('.sol-tag.c'));
              const langSel = bEl.querySelector('select.sol-lang');
              const langTxt = langSel ? langSel.value.toUpperCase() : 'CODE';
              const capInp = bEl.querySelector('input[data-f="caption"]');
              const lbl = isCode
                ? `Code ${langTxt}${capInp && capInp.value.trim() ? ' · ' + capInp.value.trim() : ''}`
                : `Ý giải ${bi + 1}`;
              const child = document.createElement('button');
              child.type = 'button';
              child.className = `sol-t-child ${isCode ? 'code' : 'txt'}`;
              child.style.setProperty('--tc', isCode ? '#A855F7' : '#38BDF8');
              child.innerHTML = `<i class="${isCode ? 'fa-solid fa-code' : 'fa-solid fa-align-left'}"></i><span class="sol-t-lbl"></span>`;
              child.querySelector('.sol-t-lbl').textContent = lbl;
              child.onclick = () => {
                activeKey = `sub:${sid}`;
                renderTree();
                applyTreeVisibility();
                setTimeout(() => {
                  // Ensure subtask inside editor is expanded if collapsed
                  const curSub = Array.from(body.querySelectorAll(':scope > .sol-sub'))[ui];
                  if (!curSub) return;
                  const curBlks = Array.from(curSub.querySelectorAll('.sol-blk-ed'));
                  if (!curBlks.length) {
                    const tog = curSub.querySelector('[data-a="toggle"]');
                    if (tog) tog.click();
                  }
                  setTimeout(() => {
                    const target = Array.from((Array.from(body.querySelectorAll(':scope > .sol-sub'))[ui] || curSub).querySelectorAll('.sol-blk-ed'))[bi];
                    if (target) {
                      target.scrollIntoView({ behavior: 'smooth', block: 'center' });
                      target.classList.remove('sol-blk-pulse');
                      void target.offsetWidth;
                      target.classList.add('sol-blk-pulse');
                    }
                  }, 40);
                }, 30);
              };
              wrap.appendChild(child);
            });
          }

          frag.appendChild(wrap);
        });
      }

      list.innerHTML = '';
      list.appendChild(frag);
      applyTreeVisibility();
      if (scrollToBlk) scrollToBlk();
    }

    function triggerAddFromTree(kind) {
      const body = document.getElementById('solxBody');
      if (!body) return;
      pendingSelectLast = true;
      const direct = body.querySelector(`[data-a="${kind === 'note' ? 'note-add' : 'sub-add'}"]`);
      if (direct) { direct.click(); return; }
      const menuBtn = body.querySelector('[data-a="add-menu"]');
      if (menuBtn) {
        menuBtn.click();
        setTimeout(() => {
          const btn2 = body.querySelector(`[data-a="${kind === 'note' ? 'note-add' : 'sub-add'}"]`);
          if (btn2) btn2.click();
        }, 25);
      }
    }

    treePane.querySelector('#btnSolShowAll').onclick = () => {
      activeKey = activeKey === 'all' ? 'intro' : 'all';
      renderTree();
      applyTreeVisibility();
    };
    treePane.querySelectorAll('[data-tadd]').forEach((b) => {
      b.onclick = () => triggerAddFromTree(b.dataset.tadd);
    });

    function syncLiveMeta() {
      const n = panel.querySelectorAll('#solxBody .sol-sub').length;
      const meta = bar.querySelector('#solExpMeta');
      const cnt = livePrev.querySelector('#solExpPvCount');
      const tVal = (document.getElementById('f-title') || {}).value || '';
      if (meta) {
        meta.textContent = expanded
          ? `${tVal ? tVal.trim() + ' · ' : ''}${n > 0 ? `${n} mục lời giải` : 'Chưa có lời giải'}`
          : 'Chế độ tập trung';
      }
      if (cnt) cnt.textContent = n > 0 ? `${n} mục` : 'Trống';
      const stat = document.getElementById('pkStat_solx');
      if (stat) {
        stat.textContent = n > 0 ? `${n} mục lời giải` : 'Chưa có lời giải';
        stat.classList.toggle('is-ok', n > 0);
        stat.classList.toggle('is-empty', n === 0);
      }
    }

    function syncLivePreview() {
      if (!expanded || !splitOn) return;
      const pvBody = livePrev.querySelector('#solExpPvBody');
      const src = document.getElementById('solPreview');
      if (!pvBody) return;
      if (src && src.innerHTML.trim()) {
        pvBody.innerHTML = src.innerHTML;
      } else {
        pvBody.innerHTML = '<div class="sol-exp-pv-empty"><i class="fa-solid fa-wand-magic-sparkles"></i><p>Chưa có nội dung xem trước.<br>Hãy thêm Subtask bên trái để thấy kết quả ngay!</p></div>';
      }
    }

    function syncSplit() {
      panel.classList.toggle('sol-split-active', expanded && splitOn);
      livePrev.classList.toggle('hidden', !(expanded && splitOn));
      if (splitBtn) splitBtn.classList.toggle('on', splitOn);
      if (expanded && splitOn) {
        if (livePrev.parentNode !== wbMain) wbMain.appendChild(livePrev);
        syncLivePreview();
      }
    }

    if (splitBtn) {
      splitBtn.addEventListener('click', () => {
        splitOn = !splitOn;
        syncSplit();
      });
    }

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
        const pk = pickSolPoke();
        const mi = bar.querySelector('#solExpMascotImg');
        if (mi) {
          mi.dataset.pkRandDone = '1';
          mi.src = pk.url;
          mi.alt = pk.name;
          mi.title = pk.label || pk.name;
        }
        // Keep header & panel strictly clean (no inline neon gradient overrides)
        bar.style.background = '';
        bar.style.borderBottomColor = '';
        panel.style.boxShadow = '';

        panel.parentNode.insertBefore(placeholder, panel);
        backdrop.appendChild(panel);
        backdrop.classList.add('open');
        document.body.style.overflow = 'hidden';

        // Strict 2-row Flex Shell: [#solExpandBar] + [.sol-wb-main (treePane | solxHost | livePrev)]
        if (wbMain.parentNode !== panel) panel.appendChild(wbMain);
        if (treePane.parentNode !== wbMain) wbMain.appendChild(treePane);
        if (solxHost && solxHost.parentNode !== wbMain) wbMain.appendChild(solxHost);
        if (livePrev.parentNode !== wbMain) wbMain.appendChild(livePrev);
        treePane.classList.remove('hidden');

        // Default selection: first subtask if exists, else intro
        const firstSub = panel.querySelector('#solxBody > .sol-sub');
        activeKey = firstSub ? `sub:${subIdOf(firstSub, 0)}` : 'intro';

        renderTree();
        applyTreeVisibility();
        syncSplit();
        syncLiveMeta();

        // Watch #solxBody mutations so tree auto-updates when adding/deleting/moving blocks
        const body = document.getElementById('solxBody');
        if (body && !bodyObserver) {
          bodyObserver = new MutationObserver(() => {
            if (expanded) {
              renderTree();
              syncLiveMeta();
              syncLivePreview();
            }
          });
          bodyObserver.observe(body, { childList: true });
        }
      } else {
        backdrop.classList.remove('open');
        panel.classList.remove('sol-split-active');
        treePane.classList.add('hidden');
        livePrev.classList.add('hidden');
        if (bodyObserver) { bodyObserver.disconnect(); bodyObserver = null; }
        if (solxHost && solxHost.parentNode === wbMain) panel.appendChild(solxHost);
        if (wbMain.parentNode === panel) wbMain.remove();
        applyTreeVisibility();
        if (placeholder.parentNode) {
          placeholder.parentNode.insertBefore(panel, placeholder);
          placeholder.remove();
        }
        document.body.style.overflow = '';
      }
      syncBtn();
    }

    panel.addEventListener('input', () => {
      clearTimeout(syncTimer);
      syncTimer = setTimeout(() => {
        syncLiveMeta();
        if (expanded) renderTree();
        syncLivePreview();
      }, 220);
    });
    panel.addEventListener('click', () => {
      setTimeout(() => { syncLiveMeta(); syncLivePreview(); }, 120);
    });

    btn.addEventListener('click', () => setExpanded(!expanded));
    backdrop.addEventListener('click', (e) => {
      if (e.target === backdrop) {
        setExpanded(false);
        return;
      }
      // Auto-close modal when user clicks "Chỉ lời giải" / "Đề + lời giải" / "Cài đặt in lời giải"
      if (expanded && e.target.closest('.sol-view-row button, [data-sol-view], [data-a="print-cfg"], [data-a="goprint"]')) {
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
    syncLiveMeta();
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
      const bundle = window.__aiStudioBridge && typeof window.__aiStudioBridge.getExportBundle === 'function'
        ? window.__aiStudioBridge.getExportBundle()
        : null;
      const fi = bundle ? (bundle.activeFolderIdx || 0) : 0;
      const pi = bundle ? (bundle.activeProblemIdx || 0) : 0;
      const folderName = (bundle && Array.isArray(bundle.folders) && bundle.folders[fi] && bundle.folders[fi].name) || '';
      const rawCode = String(meta['f-code'] || code.trim() || 'PROB').trim().replace(/[^A-Za-z0-9_-]/g, '').toUpperCase() || 'PROB';
      const exportKey = `F${fi}:P${pi}:${rawCode}`;
      qs.set('fi', String(fi));
      qs.set('pi', String(pi));
      qs.set('fkey', exportKey);
      // Forward active Share session so collaborators (allowEdit=true) overwrite the SAME cloud test bundle!
      const shSes = window.__activeShareSession || null;
      const curQs = new URLSearchParams(window.location.search);
      const actShare = (shSes && shSes.shareId) || curQs.get('share') || '';
      const actOwner = (shSes && shSes.ownerToken) || curQs.get('owner') || '';
      if (actShare) qs.set('share', actShare);
      if (actOwner) qs.set('owner', actOwner);
      const ctx = {
        folderIdx: fi,
        problemIdx: pi,
        folderName,
        exportKey,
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
