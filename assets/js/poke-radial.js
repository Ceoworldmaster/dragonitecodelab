/* =========================================================================
 * PokéLab Studio — Radial Clock Quick-Switch Menu & Continuous Mode Cycler
 *   • Right-click anywhere (Shift+Right-Click for native OS menu)
 *   • Alt+Q or Ctrl+Shift+Space: open radial clock at cursor/center
 *   • Alt+` (backtick): instant continuous cycle across studio pages:
 *       Soạn đề → Sinh test → Stress Arena → Hướng dẫn → Soạn đề
 *   • Supports mouse hover angle hand, click, 1–8 keys, Arrow keys + Enter, Esc
 * ========================================================================= */
(function initPokeRadial() {
  'use strict';
  if (window.PokeRadial) return;

  const RADIUS = 104;
  const PAGES = [
    { match: (p) => p === '/' || p.includes('index'), href: 'index.html', label: 'Soạn đề', icon: 'fa-file-pen', color: '#38BDF8' },
    { match: (p) => p.includes('sinh'), href: 'sinh-test-trinh-duyet.html', label: 'Sinh test', icon: 'fa-flask', color: '#F59E0B' },
    { match: (p) => p.includes('stress'), href: 'stress-test.html', label: 'Stress Arena', icon: 'fa-scale-balanced', color: '#EF4444' },
    { match: (p) => p.includes('huong-dan'), href: 'huong-dan.html', label: 'Hướng dẫn', icon: 'fa-book', color: '#10B981' },
  ];

  const isPath = (fn) => fn((location.pathname || '/').toLowerCase());
  const isEditorPage = () => !!document.getElementById('formPanel');

  const isEn = () => (window.PokeUI && window.PokeUI.getLang ? window.PokeUI.getLang() === 'en' : document.documentElement.getAttribute('data-ui-lang') === 'en');
  function getItems() {
    const onEd = isEditorPage();
    const en = isEn();
    return [
      { id: 'editor',   label: en ? 'Editor'    : 'Soạn đề',    icon: 'fa-file-pen',           color: '#38BDF8', current: isPath(PAGES[0].match), run: () => go('index.html') },
      { id: 'testgen',  label: en ? 'Test Gen'  : 'Sinh test',  icon: 'fa-flask',              color: '#F59E0B', current: isPath(PAGES[1].match), run: () => go('sinh-test-trinh-duyet.html') },
      { id: 'stress',   label: 'Stress',                        icon: 'fa-scale-balanced',     color: '#EF4444', current: isPath(PAGES[2].match), run: () => go('stress-test.html') },
      { id: 'guide',    label: en ? 'Guide'     : 'Hướng dẫn',  icon: 'fa-book',               color: '#10B981', current: isPath(PAGES[3].match), run: () => go('huong-dan.html') },
      { id: 'theme',    label: en ? 'Theme'     : 'Sáng / Tối', icon: 'fa-circle-half-stroke', color: '#818CF8', run: toggleTheme },
      { id: 'palette',  label: en ? 'Palette'   : 'Hệ màu',     icon: 'fa-palette',            color: '#EC4899', run: () => window.PokeLiveFX && window.PokeLiveFX.nextPalette ? window.PokeLiveFX.nextPalette() : null },
      onEd
        ? { id: 'plain', label: en ? 'Print Mode' : 'Đổi bản in', icon: 'fa-file-lines', color: '#06B6D4', run: () => { const b = document.querySelector('#v2ModeSeg button:not(.on)'); if (b) b.click(); } }
        : { id: 'keys',  label: en ? 'Shortcuts'  : 'Phím tắt',   icon: 'fa-keyboard',   color: '#06B6D4', run: () => go('huong-dan.html#keys') },
      { id: 'thanks',   label: en ? 'Credits'   : 'Cảm ơn',     icon: 'fa-heart',              color: '#A855F7', run: () => go('Pokelabstudiothanks.html') },
    ];
  }

  function go(href) {
    const target = href.toLowerCase();
    const cur = (location.pathname || '/').toLowerCase();
    if ((target.includes('index') && (cur === '/' || cur.includes('index'))) || (cur.endsWith('/' + target))) {
      if (typeof window.pokeToast === 'function') window.pokeToast('Bạn đang ở trang này rồi', 'info', 1400);
      return;
    }
    location.href = href;
  }

  function toggleTheme() {
    const btn = document.getElementById('btnThemeToggle')
      || document.getElementById('tgThemeBtn')
      || document.getElementById('stThemeBtn')
      || document.getElementById('gThemeBtn')
      || document.getElementById('themeBtn');
    if (btn) { btn.click(); return; }
    const root = document.documentElement;
    const next = root.dataset.theme === 'dark' ? 'light' : 'dark';
    root.dataset.theme = next;
    try { localStorage.setItem('printpdf_ui_theme_v1', next); } catch {}
    window.dispatchEvent(new CustomEvent('printpdf-theme-change', { detail: { theme: next } }));
    const msg = isEn() ? `Switched to ${next === 'dark' ? 'Dark' : 'Light'} mode` : `Đã chuyển sang giao diện ${next === 'dark' ? 'Tối' : 'Sáng'}`;
    if (typeof window.showPokeToast === 'function') window.showPokeToast(msg, { tone: 'info', duration: 1600 });
  }

  function cycleEditorMode() {
    if (!window.PokeLabDesk) return;
    const cur = window.PokeLabDesk.getPrefs().mode;
    const order = ['split', 'write', 'proof'];
    const labels = { split: 'Song song', write: 'Chỉ soạn', proof: 'Soát A4' };
    const next = order[(order.indexOf(cur) + 1) % order.length];
    window.PokeLabDesk.setMode(next);
    if (typeof window.pokeToast === 'function') window.pokeToast(`Bố cục: ${labels[next]}`, 'info', 1500);
  }

  let cycleTimer = null;
  function cycleNextPage() {
    const idx = PAGES.findIndex((pg) => isPath(pg.match));
    const next = PAGES[(idx + 1 + PAGES.length) % PAGES.length];
    let hud = document.getElementById('pkCycleHud');
    if (!hud) {
      hud = document.createElement('div');
      hud.id = 'pkCycleHud';
      hud.className = 'no-print';
      document.body.appendChild(hud);
    }
    hud.style.setProperty('--cc', next.color);
    hud.innerHTML = `<i class="fa-solid ${next.icon}"></i><span>Chuyển sang ${next.label}…</span>`;
    hud.classList.add('show');
    clearTimeout(cycleTimer);
    cycleTimer = setTimeout(() => { location.href = next.href; }, 220);
  }

  let overlay = null, dial = null, wedge = null, hand = null, hub = null, hint = null;
  let items = [], activeIdx = -1, cx = 0, cy = 0, isOpen = false;

  function ensureDom() {
    if (overlay) return;
    overlay = document.createElement('div');
    overlay.id = 'pkRadialOverlay';
    overlay.className = 'no-print';
    overlay.innerHTML = `
      <div id="pkRadialDial" role="menu" aria-label="Menu chuyển nhanh PokéLab">
        <div class="pkr-ticks"></div>
        <div class="pkr-wedge" id="pkrWedge"></div>
        <div class="pkr-hand" id="pkrHand"></div>
        <div class="pkr-hub" id="pkrHub">
          <img src="assets/img/logomain.png" alt="PokéLab">
          <b>PokéLab</b>
          <small>CHỌN NHANH</small>
        </div>
      </div>
      <div class="pkr-hint" id="pkrHint">Di chuột &amp; bấm để chọn · 1–8 · Esc đóng · Alt+\` chuyển trang</div>`;
    document.body.appendChild(overlay);
    dial = overlay.querySelector('#pkRadialDial');
    wedge = overlay.querySelector('#pkrWedge');
    hand = overlay.querySelector('#pkrHand');
    hub = overlay.querySelector('#pkrHub');
    hint = overlay.querySelector('#pkrHint');

    overlay.addEventListener('pointermove', onPointerMove, { passive: true });
    overlay.addEventListener('click', (e) => {
      const node = e.target.closest('.pkr-node');
      if (node) {
        trigger(Number(node.dataset.idx));
        return;
      }
      if (activeIdx >= 0) {
        // Click inside the radial ring sector triggers hovered wedge
        const dist = Math.hypot(e.clientX - cx, e.clientY - cy);
        if (dist >= 40 && dist <= 170) {
          trigger(activeIdx);
          return;
        }
      }
      close();
    });
    overlay.addEventListener('contextmenu', (e) => {
      e.preventDefault();
      if (e.shiftKey) { close(); return; }
      openAt(e.clientX, e.clientY);
    });
  }

  function renderNodes() {
    dial.querySelectorAll('.pkr-node').forEach((n) => n.remove());
    items = getItems();
    items.forEach((it, i) => {
      const deg = i * 45 - 90; // 12h clockwise
      const rad = (deg * Math.PI) / 180;
      const nx = Math.round(Math.cos(rad) * RADIUS);
      const ny = Math.round(Math.sin(rad) * RADIUS);
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'pkr-node' + (it.current ? ' current' : '');
      btn.dataset.idx = String(i);
      btn.setAttribute('role', 'menuitem');
      btn.style.setProperty('--nx', `${nx}px`);
      btn.style.setProperty('--ny', `${ny}px`);
      btn.style.setProperty('--nc', it.color);
      btn.innerHTML = `<span class="pkr-num">${i + 1}</span><i class="fa-solid ${it.icon}"></i><span>${it.label}</span>`;
      dial.appendChild(btn);
    });
  }

  function setActive(idx, handDeg) {
    activeIdx = idx;
    dial.querySelectorAll('.pkr-node').forEach((n, i) => n.classList.toggle('active', i === idx));
    if (idx >= 0 && items[idx]) {
      const it = items[idx];
      const ang = typeof handDeg === 'number' ? handDeg : idx * 45;
      wedge.style.setProperty('--wang', `${idx * 45}deg`);
      wedge.style.setProperty('--wc', it.color);
      wedge.classList.add('on');
      hand.style.setProperty('--hang', `${ang}deg`);
      hand.style.setProperty('--wc', it.color);
      hand.classList.add('on');
      hub.style.setProperty('--wc', it.color);
      hub.innerHTML = `<i class="fa-solid ${it.icon}" style="font-size:20px;color:${it.color}"></i><b>${it.label}</b><small>PHÍM ${idx + 1}</small>`;
    } else {
      wedge.classList.remove('on');
      hand.classList.remove('on');
      hub.style.setProperty('--wc', 'var(--plfx-1, #38BDF8)');
      hub.innerHTML = `<img src="assets/img/logomain.png" alt="PokéLab"><b>PokéLab</b><small>CHỌN NHANH</small>`;
    }
  }

  function onPointerMove(e) {
    if (!isOpen) return;
    const dx = e.clientX - cx;
    const dy = e.clientY - cy;
    const dist = Math.hypot(dx, dy);
    if (dist < 30 || dist > 230) {
      setActive(-1);
      return;
    }
    // Convert atan2 to clockwise angle starting at 12h (0deg = up)
    const rawDeg = (Math.atan2(dy, dx) * 180) / Math.PI + 90;
    const deg = ((rawDeg % 360) + 360) % 360;
    const idx = Math.floor(((deg + 22.5) % 360) / 45) % items.length;
    setActive(idx, deg);
  }

  function openAt(x, y) {
    ensureDom();
    renderNodes();
    const pad = 172;
    cx = Math.max(pad, Math.min(window.innerWidth - pad, x || window.innerWidth / 2));
    cy = Math.max(pad, Math.min(window.innerHeight - pad - 24, y || window.innerHeight / 2));
    overlay.style.setProperty('--rx', `${Math.round(cx)}px`);
    overlay.style.setProperty('--ry', `${Math.round(cy)}px`);
    hint.style.top = `${Math.round(Math.min(window.innerHeight - 36, cy + 166))}px`;
    setActive(-1);
    overlay.classList.add('open');
    isOpen = true;
  }

  function close() {
    if (!overlay || !isOpen) return;
    overlay.classList.remove('open');
    isOpen = false;
    activeIdx = -1;
  }

  function trigger(idx) {
    const it = items[idx];
    close();
    if (it && typeof it.run === 'function') it.run();
  }

  let lastMouseX = window.innerWidth / 2, lastMouseY = window.innerHeight / 2;
  document.addEventListener('pointermove', (e) => { lastMouseX = e.clientX; lastMouseY = e.clientY; }, { passive: true });

  // Globally intercept Chrome's default right-click menu in CAPTURE phase so the
  // Radial Clock Menu works everywhere without being blocked by child handlers.
  window.addEventListener('contextmenu', (e) => {
    e.preventDefault();
    e.stopPropagation();
    openAt(e.clientX, e.clientY);
  }, true);

  document.addEventListener('keydown', (e) => {
    // Alt+` (backtick) or Ctrl+Shift+ArrowRight → instant continuous page switch
    if ((e.altKey && !e.ctrlKey && !e.metaKey && (e.key === '`' || e.code === 'Backquote')) ||
        (e.ctrlKey && e.shiftKey && e.key === 'ArrowRight')) {
      e.preventDefault();
      cycleNextPage();
      return;
    }
    // Alt+Q or Ctrl+Shift+Space → open radial clock menu
    if ((e.altKey && !e.ctrlKey && !e.metaKey && e.key.toLowerCase() === 'q') ||
        (e.ctrlKey && e.shiftKey && e.code === 'Space')) {
      e.preventDefault();
      if (isOpen) close();
      else openAt(lastMouseX, lastMouseY);
      return;
    }
    if (!isOpen) return;
    if (e.key === 'Escape') { e.preventDefault(); close(); return; }
    if (e.key >= '1' && e.key <= '8') {
      e.preventDefault();
      trigger(Number(e.key) - 1);
      return;
    }
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
      e.preventDefault();
      setActive((activeIdx + 1) % items.length);
      return;
    }
    if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
      e.preventDefault();
      setActive((activeIdx - 1 + items.length) % items.length);
      return;
    }
    if (e.key === 'Enter' && activeIdx >= 0) {
      e.preventDefault();
      trigger(activeIdx);
    }
  });

  window.PokeRadial = {
    openAt,
    close,
    cycleNextPage,
  };
})();
