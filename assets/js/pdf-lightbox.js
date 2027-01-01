/* =========================================================================
 * PokéLab Studio — Fullscreen PDF Preview Viewer (macOS Preview Style)
 * Non-destructive live clone of #printSheet / #plainPreview with:
 *   • Collapsible miniature A4 page thumbnails (click to jump, auto-sync!)
 *   • Live zoom (-, %, +, Fit Width)
 *   • Mode switch (Bản màu / Thuần văn bản)
 *   • Built-in text search with highlight & Enter to jump
 *   • Keyboard navigation (Esc, ↑/↓/PgUp/PgDn, +/-, 0, S, Ctrl+F)
 * ========================================================================= */
(function initPdfLightbox() {
  'use strict';
  if (window.PokePdfViewer) return;

  const A4_W = 794;
  const A4_H = 1122;
  const THUMB_W = 122;
  const THUMB_SCALE = THUMB_W / A4_W;

  let ov = null;
  let win = null;
  let canvas = null;
  let rail = null;
  let paperHost = null;
  let sheetWrap = null;
  let zoom = 0.75;
  let mode = 'color'; // 'color' | 'plain'
  let multi = false;  // false = 1 problem, true = full folder
  let totalPages = 1;
  let curPage = 1;
  let pageOffsets = [0];
  let hits = [];
  let hitIdx = -1;

  const isOpen = () => !!(ov && ov.classList.contains('open'));
  const getProblemCount = () => {
    try { return typeof window.__getFolderProblemCount === 'function' ? Number(window.__getFolderProblemCount()) || 1 : 1; }
    catch { return 1; }
  };
  const isHostMultiActive = () => {
    const cm = document.getElementById('colorMultiPreview');
    return !!(cm && !cm.classList.contains('hidden') && cm.querySelector('.pt-cm-page'));
  };

  function getDocName() {
    if (multi) {
      const cnt = getProblemCount();
      return `ca-de-${cnt}-bai.pdf`;
    }
    const code = (document.getElementById('f-code')?.value || '').trim();
    const title = (document.getElementById('f-title')?.value || '').trim();
    return (code || title || 'de-thi') + '.pdf';
  }

  function buildUI() {
    if (ov) return;
    ov = document.createElement('div');
    ov.id = 'plbOverlay';
    ov.className = 'no-print';
    ov.setAttribute('role', 'dialog');
    ov.setAttribute('aria-modal', 'true');
    ov.setAttribute('aria-label', 'Xem trước PDF phóng to');
    ov.innerHTML = `
      <div class="plb-win" id="plbWin">
        <header class="plb-bar">
          <div class="plb-bar-l">
            <div class="plb-dots" aria-hidden="true">
              <button type="button" class="plb-dot r" data-plb="close" title="Đóng (Esc)"></button>
              <button type="button" class="plb-dot y" data-plb="rail" title="Ẩn / hiện trang thu nhỏ (S)"></button>
              <button type="button" class="plb-dot g" data-plb="fit" title="Vừa khung / 100% (0)"></button>
            </div>
            <button type="button" class="plb-btn on" id="plbRailBtn" data-plb="rail" title="Ẩn / hiện trang thu nhỏ (S)">
              <i class="fa-solid fa-table-columns"></i>
            </button>
            <div class="plb-title-blk">
              <span class="plb-doc-name" id="plbDocName">de-thi.pdf</span>
              <span class="plb-page-meta" id="plbPageMeta">Trang 1 / 1</span>
            </div>
          </div>
          <div class="plb-bar-c">
            <div class="plb-seg" id="plbModeSeg">
              <button type="button" data-plbm="color" class="on">Bản màu</button>
              <button type="button" data-plbm="plain">Thuần</button>
            </div>
            <button type="button" class="plb-btn" id="plbMultiBtn" data-plb="multi" title="Chuyển giữa xem 1 bài đang mở và toàn bộ các bài trong thư mục">
              <i class="fa-solid fa-layer-group"></i><span id="plbMultiTxt">Cả đề</span>
            </button>
            <button type="button" class="plb-btn" data-plb="zout" title="Thu nhỏ (-)"><i class="fa-solid fa-magnifying-glass-minus"></i></button>
            <span class="plb-zoom-val" id="plbZoomVal">75%</span>
            <button type="button" class="plb-btn" data-plb="zin" title="Phóng to (+)"><i class="fa-solid fa-magnifying-glass-plus"></i></button>
            <button type="button" class="plb-btn" data-plb="fit" title="Vừa khung (0)">Vừa khung</button>
          </div>
          <div class="plb-bar-r">
            <div class="plb-search-wrap">
              <i class="fa-solid fa-magnifying-glass"></i>
              <input type="search" class="plb-search" id="plbSearch" placeholder="Tìm trong đề…" autocomplete="off">
            </div>
            <button type="button" class="plb-btn pri" data-plb="print" title="In / Xuất PDF">
              <i class="fa-solid fa-print"></i><span>In PDF</span>
            </button>
            <button type="button" class="plb-btn" data-plb="close" title="Đóng (Esc)" aria-label="Đóng">
              <i class="fa-solid fa-xmark"></i>
            </button>
          </div>
        </header>
        <div class="plb-body">
          <aside class="plb-rail" id="plbRail" aria-label="Danh sách trang"></aside>
          <div class="plb-canvas" id="plbCanvas">
            <div class="plb-sheet-wrap" id="plbSheetWrap">
              <div class="plb-paper" id="plbPaper"></div>
            </div>
          </div>
        </div>
      </div>`;
    document.body.appendChild(ov);

    win = ov.querySelector('#plbWin');
    canvas = ov.querySelector('#plbCanvas');
    rail = ov.querySelector('#plbRail');
    paperHost = ov.querySelector('#plbPaper');
    sheetWrap = ov.querySelector('#plbSheetWrap');

    ov.addEventListener('click', (e) => {
      if (e.target === ov) { close(); return; }
      const act = e.target.closest('[data-plb]')?.dataset.plb;
      if (act === 'close') close();
      else if (act === 'rail') toggleRail();
      else if (act === 'multi') toggleMulti();
      else if (act === 'zin') setZoom(zoom + 0.1);
      else if (act === 'zout') setZoom(zoom - 0.1);
      else if (act === 'fit') fitWidth();
      else if (act === 'print') {
        close();
        setTimeout(() => {
          const id = mode === 'plain' ? 'btnPrintPlain' : (multi ? 'btnPrintAll' : 'btnPrint');
          document.getElementById(id)?.click();
        }, 120);
      }
      const mBtn = e.target.closest('[data-plbm]');
      if (mBtn) {
        switchMode(mBtn.dataset.plbm);
      }
    });

    const searchInp = ov.querySelector('#plbSearch');
    searchInp.addEventListener('input', () => runSearch(searchInp.value));
    searchInp.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && hits.length) {
        e.preventDefault();
        hitIdx = (hitIdx + (e.shiftKey ? -1 : 1) + hits.length) % hits.length;
        focusHit();
      }
    });

    let raf = 0;
    canvas.addEventListener('scroll', () => {
      if (raf) return;
      raf = requestAnimationFrame(() => {
        raf = 0;
        syncCurrentPage();
      });
    }, { passive: true });
  }

  function stripIds(node) {
    if (node.removeAttribute) node.removeAttribute('id');
    node.querySelectorAll('[id]').forEach((el) => el.removeAttribute('id'));
    node.querySelectorAll('script').forEach((el) => el.remove());
  }

  function syncMultiBtn() {
    const btn = ov?.querySelector('#plbMultiBtn');
    const txt = ov?.querySelector('#plbMultiTxt');
    if (!btn || !txt) return;
    const cnt = getProblemCount();
    btn.classList.toggle('on', multi);
    txt.textContent = multi ? `Cả đề (${cnt})` : '1 bài';
    btn.title = multi
      ? `Đang xem toàn bộ ${cnt} bài — bấm để về 1 bài đang mở`
      : `Đang xem 1 bài — bấm để xem cả đề (${cnt} bài)`;
  }

  function waitAndRender(checkFn, loadingMsg) {
    paperHost.innerHTML = `<div style="padding:48px;text-align:center;color:#64748B;">${loadingMsg}</div>`;
    let tries = 0;
    const poll = () => {
      if (checkFn() || ++tries > 16) {
        renderDocument();
        return;
      }
      setTimeout(poll, 110);
    };
    setTimeout(poll, 120);
  }

  function toggleMulti() {
    const want = !multi;
    multi = want;
    syncMultiBtn();
    if (typeof window.__previewMultiPlain === 'function') {
      window.__previewMultiPlain(want);
    }
    if (want) {
      if (mode === 'plain') {
        waitAndRender(() => !!document.querySelector('#plainPreview .plain-doc'), 'Đang dựng cả đề (văn bản thuần)…');
      } else {
        waitAndRender(() => !!document.querySelector('#colorMultiPreview .pt-cm-page'), 'Đang dựng cả đề (bản màu)…');
      }
      return;
    }
    setTimeout(renderDocument, 120);
  }

  function switchMode(nextMode) {
    mode = nextMode;
    ov.querySelectorAll('#plbModeSeg button').forEach((b) => b.classList.toggle('on', b.dataset.plbm === mode));
    const segBtn = document.querySelector(`#v2ModeSeg button[data-m="${mode}"]`);
    if (segBtn && !segBtn.classList.contains('on')) {
      segBtn.click();
    }
    if (mode === 'plain') {
      waitAndRender(() => !!document.querySelector('#plainPreview .plain-doc'), 'Đang dựng bản văn bản thuần…');
      return;
    }
    if (multi) {
      waitAndRender(() => !!document.querySelector('#colorMultiPreview .pt-cm-page'), 'Đang dựng cả đề (bản màu)…');
      return;
    }
    setTimeout(renderDocument, 100);
  }

  function buildClone() {
    if (mode === 'color' && multi) {
      const cm = document.getElementById('colorMultiPreview');
      if (cm && cm.querySelector('.pt-cm-page')) {
        const cl = cm.cloneNode(true);
        cl.classList.remove('hidden');
        cl.classList.add('plb-multi-host');
        cl.style.display = 'flex';
        cl.style.flexDirection = 'column';
        cl.style.gap = '28px';
        cl.style.width = A4_W + 'px';
        cl.style.maxWidth = A4_W + 'px';
        cl.style.background = 'transparent';
        stripIds(cl);
        return { node: cl, isMultiColor: true };
      }
    }
    const src = mode === 'plain'
      ? document.getElementById('plainPreview')
      : document.getElementById('printSheet');
    if (!src) return null;
    if (mode === 'plain' && !src.querySelector('.plain-doc')) return null;

    // Include live Cover / Story front pages (#colorSingleFront) when viewing 1-problem Color mode!
    if (mode === 'color' && !multi) {
      const sf = document.getElementById('colorSingleFront');
      if (sf && !sf.classList.contains('hidden') && sf.querySelector('.pt-cm-page')) {
        const wrap = document.createElement('div');
        wrap.className = 'plb-multi-host';
        wrap.style.display = 'flex';
        wrap.style.flexDirection = 'column';
        wrap.style.gap = '28px';
        wrap.style.width = A4_W + 'px';
        wrap.style.maxWidth = A4_W + 'px';
        wrap.style.background = 'transparent';
        sf.querySelectorAll(':scope > .pt-cm-page').forEach((pg) => wrap.appendChild(pg.cloneNode(true)));
        const probPg = document.createElement('div');
        probPg.className = 'pt-cm-page';
        const pClone = src.cloneNode(true);
        pClone.style.display = 'block';
        pClone.style.width = A4_W + 'px';
        pClone.style.maxWidth = A4_W + 'px';
        pClone.style.margin = '0';
        pClone.style.boxShadow = 'none';
        pClone.style.border = '0';
        pClone.style.background = '#FFFFFF';
        probPg.appendChild(pClone);
        wrap.appendChild(probPg);
        stripIds(wrap);
        return { node: wrap, isMultiColor: true };
      }
    }
    const cl = src.cloneNode(true);
    cl.style.display = 'block';
    cl.style.width = A4_W + 'px';
    cl.style.maxWidth = A4_W + 'px';
    cl.style.margin = '0';
    cl.style.boxShadow = 'none';
    cl.style.border = '0';
    cl.style.background = '#FFFFFF';
    if (mode === 'plain') {
      cl.classList.add('plb-plain-host');
      cl.style.padding = '16mm 14mm 18mm';
    }
    stripIds(cl);
    return { node: cl, isMultiColor: false };
  }

  function renderDocument() {
    if (!paperHost) return;
    ov.querySelector('#plbDocName').textContent = getDocName();
    ov.querySelectorAll('#plbModeSeg button').forEach((b) => b.classList.toggle('on', b.dataset.plbm === mode));
    syncMultiBtn();

    clearSearch();
    paperHost.innerHTML = '';
    const built = buildClone();
    if (!built) {
      paperHost.innerHTML = '<div style="padding:48px;text-align:center;color:#64748B;">Chưa có nội dung xem trước.</div>';
      return;
    }
    const { node: clone, isMultiColor } = built;
    paperHost.classList.toggle('is-multi-color', isMultiColor);
    paperHost.appendChild(clone);

    requestAnimationFrame(() => {
      paperHost.querySelectorAll('.plb-page-guide').forEach((g) => g.remove());
      rail.innerHTML = '';
      pageOffsets = [];

      if (isMultiColor) {
        const sheets = Array.from(clone.querySelectorAll(':scope > .pt-cm-page'));
        totalPages = Math.max(1, sheets.length);
        sheets.forEach((sh, idx) => {
          pageOffsets.push(sh.offsetTop);
          const p = idx + 1;
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'plb-thumb' + (p === 1 ? ' on' : '');
          btn.dataset.page = String(p);
          btn.innerHTML = `
            <div class="plb-thumb-frame">
              <div class="plb-thumb-inner" style="transform:scale(${THUMB_SCALE.toFixed(4)})"></div>
            </div>
            <span class="plb-thumb-num">${p}</span>`;
          btn.querySelector('.plb-thumb-inner').appendChild(sh.cloneNode(true));
          btn.addEventListener('click', () => goToPage(p));
          rail.appendChild(btn);
        });
      } else {
        const h = Math.max(A4_H, Math.ceil(paperHost.scrollHeight));
        totalPages = Math.max(1, Math.ceil((h - 8) / A4_H));
        for (let p = 1; p < totalPages; p++) {
          const g = document.createElement('div');
          g.className = 'plb-page-guide';
          g.style.top = (p * A4_H) + 'px';
          g.innerHTML = `<span>Trang ${p + 1}</span>`;
          paperHost.appendChild(g);
        }
        for (let p = 1; p <= totalPages; p++) {
          pageOffsets.push((p - 1) * A4_H);
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'plb-thumb' + (p === 1 ? ' on' : '');
          btn.dataset.page = String(p);
          btn.innerHTML = `
            <div class="plb-thumb-frame">
              <div class="plb-thumb-inner" style="transform:translateY(-${((p - 1) * A4_H * THUMB_SCALE).toFixed(2)}px) scale(${THUMB_SCALE.toFixed(4)})"></div>
            </div>
            <span class="plb-thumb-num">${p}</span>`;
          btn.querySelector('.plb-thumb-inner').appendChild(clone.cloneNode(true));
          btn.addEventListener('click', () => goToPage(p));
          rail.appendChild(btn);
        }
      }

      curPage = 1;
      updateMeta();
      applyZoom();
      canvas.scrollTop = 0;
    });
  }

  function applyZoom() {
    if (!sheetWrap || !paperHost) return;
    zoom = Math.max(0.45, Math.min(2.0, Math.round(zoom * 20) / 20));
    sheetWrap.style.width = Math.round(A4_W * zoom) + 'px';
    const rawH = Math.max(A4_H, paperHost.scrollHeight);
    sheetWrap.style.height = Math.round(rawH * zoom) + 'px';
    paperHost.style.transform = `scale(${zoom})`;
    paperHost.style.transformOrigin = 'top left';
    ov.querySelector('#plbZoomVal').textContent = Math.round(zoom * 100) + '%';
  }

  function setZoom(z) {
    zoom = z;
    applyZoom();
    syncCurrentPage();
  }

  function fitWidth() {
    if (!canvas) return;
    const avail = canvas.clientWidth - 64;
    if (avail <= 0) { setZoom(0.9); return; }
    setZoom(Math.min(1.25, Math.max(0.5, avail / A4_W)));
  }

  function toggleRail() {
    if (!win) return;
    const closed = win.classList.toggle('no-rail');
    ov.querySelector('#plbRailBtn')?.classList.toggle('on', !closed);
    setTimeout(applyZoom, 190);
  }

  function goToPage(p) {
    curPage = Math.max(1, Math.min(totalPages, p));
    const offset = pageOffsets[curPage - 1] != null ? pageOffsets[curPage - 1] : (curPage - 1) * A4_H;
    canvas.scrollTo({ top: offset * zoom, behavior: 'smooth' });
    updateMeta();
  }

  function syncCurrentPage() {
    if (!canvas || !pageOffsets.length) return;
    const probeY = (canvas.scrollTop + 180) / zoom;
    let p = 1;
    for (let i = 0; i < pageOffsets.length; i++) {
      if (probeY >= pageOffsets[i]) p = i + 1;
    }
    if (p !== curPage) {
      curPage = p;
      updateMeta();
    }
  }

  function updateMeta() {
    if (!ov) return;
    ov.querySelector('#plbPageMeta').textContent = `Trang ${curPage} / ${totalPages}`;
    rail.querySelectorAll('.plb-thumb').forEach((b) => {
      const on = Number(b.dataset.page) === curPage;
      b.classList.toggle('on', on);
      if (on) b.scrollIntoView({ block: 'nearest' });
    });
  }

  function clearSearch() {
    hits = [];
    hitIdx = -1;
    if (!paperHost) return;
    paperHost.querySelectorAll('mark.plb-hit').forEach((m) => {
      m.replaceWith(document.createTextNode(m.textContent));
    });
    paperHost.normalize();
  }

  function runSearch(qRaw) {
    clearSearch();
    const q = (qRaw || '').trim();
    if (q.length < 2 || !paperHost) return;
    const lower = q.toLowerCase();
    const walker = document.createTreeWalker(paperHost, NodeFilter.SHOW_TEXT, {
      acceptNode: (n) => {
        if (!n.nodeValue || !n.nodeValue.trim()) return NodeFilter.FILTER_REJECT;
        const p = n.parentElement;
        if (!p || p.closest('.katex, style, script, .plb-page-guide')) return NodeFilter.FILTER_REJECT;
        return n.nodeValue.toLowerCase().includes(lower) ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT;
      },
    });
    const nodes = [];
    while (walker.nextNode()) nodes.push(walker.currentNode);
    for (const node of nodes) {
      const txt = node.nodeValue;
      const idx = txt.toLowerCase().indexOf(lower);
      if (idx < 0) continue;
      const frag = document.createDocumentFragment();
      frag.appendChild(document.createTextNode(txt.slice(0, idx)));
      const mk = document.createElement('mark');
      mk.className = 'plb-hit';
      mk.textContent = txt.slice(idx, idx + q.length);
      frag.appendChild(mk);
      frag.appendChild(document.createTextNode(txt.slice(idx + q.length)));
      node.parentNode.replaceChild(frag, node);
      hits.push(mk);
    }
    if (hits.length) {
      hitIdx = 0;
      focusHit();
    }
  }

  function focusHit() {
    hits.forEach((h, i) => h.classList.toggle('cur', i === hitIdx));
    const cur = hits[hitIdx];
    if (cur) cur.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }

  function open(preferredMode) {
    buildUI();
    zoom = 0.75;
    multi = isHostMultiActive();
    const targetMode = preferredMode || (document.body.classList.contains('v2-plain-view') ? 'plain' : 'color');
    ov.classList.add('open');
    document.body.style.overflow = 'hidden';
    if (targetMode === 'plain' && !document.querySelector('#plainPreview .plain-doc')) {
      switchMode('plain');
    } else if (targetMode === 'color' && multi) {
      mode = 'color';
      renderDocument();
    } else {
      mode = targetMode;
      renderDocument();
    }
    setTimeout(() => setZoom(0.75), 160);
  }

  function close() {
    if (!ov) return;
    ov.classList.remove('open');
    document.body.style.overflow = '';
  }

  function mountTriggerButton() {
    const dock = document.getElementById('v2FloatDock');
    if (!dock || document.getElementById('v2PdfExpandBtn')) return;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.id = 'v2PdfExpandBtn';
    btn.className = 'v2-zoom-btn plb-dock-btn';
    btn.title = 'Phóng to xem trước kiểu PDF Preview (nhấn Esc để đóng)';
    btn.setAttribute('aria-label', 'Phóng to xem trước PDF');
    btn.innerHTML = '<i class="fa-solid fa-up-right-and-down-left-from-center" aria-hidden="true"></i>';
    btn.addEventListener('click', () => open());
    dock.appendChild(btn);
  }

  function wireTogglePanel() {
    const tp = document.getElementById('togglePanel');
    if (!tp || tp.dataset.plbWired) return;
    tp.dataset.plbWired = '1';
    tp.setAttribute('title', 'Ẩn editor & mở xem trước PDF toàn màn hình');
    tp.setAttribute('data-tip', 'Xem trước PDF');
    tp.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      if (isOpen()) close();
      else open();
    }, true);
  }

  document.addEventListener('keydown', (e) => {
    if (!isOpen()) return;
    const inSearch = document.activeElement && document.activeElement.id === 'plbSearch';
    if (e.key === 'Escape') { e.preventDefault(); close(); return; }
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'f') {
      e.preventDefault();
      const s = ov.querySelector('#plbSearch');
      s?.focus(); s?.select();
      return;
    }
    if (inSearch) return;
    if (e.key === '+' || e.key === '=') { e.preventDefault(); setZoom(zoom + 0.1); }
    else if (e.key === '-') { e.preventDefault(); setZoom(zoom - 0.1); }
    else if (e.key === '0') { e.preventDefault(); fitWidth(); }
    else if (e.key.toLowerCase() === 's') { e.preventDefault(); toggleRail(); }
    else if (e.key === 'ArrowDown' || e.key === 'PageDown') { e.preventDefault(); goToPage(curPage + 1); }
    else if (e.key === 'ArrowUp' || e.key === 'PageUp') { e.preventDefault(); goToPage(curPage - 1); }
  });

  function boot() {
    mountTriggerButton();
    wireTogglePanel();
    // Retry briefly while #v2FloatDock & #togglePanel finish mounting
    let tries = 0;
    const iv = setInterval(() => {
      mountTriggerButton();
      wireTogglePanel();
      if (document.getElementById('v2PdfExpandBtn') && document.getElementById('togglePanel')?.dataset.plbWired || ++tries > 24) {
        clearInterval(iv);
      }
    }, 250);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();

  window.PokePdfViewer = { open, close };
})();
