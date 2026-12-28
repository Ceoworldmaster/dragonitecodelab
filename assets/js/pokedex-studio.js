/* =====================================================================
 * Pokédex Studio Settings Hub
 * Reorganizes ALL Setting cards logically into 6 labeled categories
 * with live search, 1-click layout toggle (Theo nhóm / Xem tất cả),
 * exam style presets, and quick system toggles — while keeping 100%
 * of original DOM nodes, IDs, and event listeners completely intact!
 * ===================================================================== */
(function () {
  'use strict';

  const CAT_KEY = 'printpdf_pk_set_cat_v1';
  const VIEW_KEY = 'printpdf_pk_set_view_v1';

  const CATEGORIES = [
    { key: 'head', label: 'Đầu & Cuối đề', ico: 'fa-solid fa-landmark', color: '#0EA5E9' },
    { key: 'print', label: 'Trang in & Số trang', ico: 'fa-solid fa-print', color: '#7C3AED' },
    { key: 'plain', label: 'Thuần văn bản', ico: 'fa-solid fa-align-left', color: '#EC4899' },
    { key: 'solov', label: 'Lời giải & TQ', ico: 'fa-regular fa-lightbulb', color: '#2563EB' },
    { key: 'style', label: 'Font & Watermark', ico: 'fa-solid fa-wand-magic-sparkles', color: '#F59E0B' },
    { key: 'sys', label: 'Hệ thống & Lưu', ico: 'fa-solid fa-database', color: '#10B981' },
  ];

  // Explicit mapping of known Setting card IDs -> logical category
  const ID_TO_CAT = {
    // 1. Đầu & Cuối đề
    printSettingsStash: 'head',
    v2HdrCard: 'head',
    pkBrandCard: 'head',
    efSettingsCard: 'head',
    // 2. Trang in & Số trang
    dkPick: 'print',
    dkSol: 'print',
    dkSetup: 'print',
    v2PageNum: 'print',
    // 3. Thuần văn bản
    dkPlain: 'plain',
    dkHf: 'plain',
    dkExp: 'plain',
    dkPts: 'plain',
    v2FsCard: 'plain',
    v2CFsCard: 'plain',
    // 4. Lời giải & Tổng quan
    dkSolDoc: 'solov',
    dkFov: 'solov',
    // 5. Font & Watermark
    fontCard: 'style',
    wmCtrlGrid: 'style',
    // 6. Hệ thống & Sao lưu
    sgCard: 'sys',
    pkSetQuickCard: 'sys',
  };

  function norm(s) {
    return String(s || '')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/đ/g, 'd')
      .replace(/Đ/g, 'D')
      .toLowerCase();
  }

  function buildQuickSystemCard() {
    const existing = document.getElementById('pkSetQuickCard');
    if (existing) return existing;

    const card = document.createElement('div');
    card.id = 'pkSetQuickCard';
    card.className = 'v2-card';
    card.innerHTML = `
      <div class="v2-card-t">
        <i class="fa-solid fa-sliders" style="color:#10B981"></i>
        <span>Giao diện nhanh &amp; Mẫu cài đặt đề</span>
      </div>
      <div style="font-size:.7rem;font-weight:800;color:var(--pk-muted);text-transform:uppercase;letter-spacing:.05em;margin-bottom:.38rem">Tùy chỉnh giao diện</div>
      <div class="pk-quick-toggles" style="margin-bottom:.75rem">
        <button type="button" class="pk-qt-btn" id="pkQtDark"><i class="fa-solid fa-moon"></i><span>Nền tối</span></button>
        <button type="button" class="pk-qt-btn" id="pkQtCursor"><i class="fa-solid fa-computer-mouse"></i><span>Chuột Pokémon</span></button>
        <button type="button" class="pk-qt-btn" id="pkQtFx"><i class="fa-solid fa-sparkles fa-wand-magic-sparkles"></i><span>Hiệu ứng nền</span></button>
      </div>
      <div style="font-size:.7rem;font-weight:800;color:var(--pk-muted);text-transform:uppercase;letter-spacing:.05em;margin-bottom:.38rem">Áp dụng nhanh mẫu đề (Preset)</div>
      <div class="pk-presets">
        <button type="button" class="pk-preset-btn" data-preset="official" style="--pc:#2563EB">
          <b><i class="fa-solid fa-award"></i> Chuẩn thi HSG</b>
          <small>Computer Modern + — HẾT — + Tự đếm trang</small>
        </button>
        <button type="button" class="pk-preset-btn" data-preset="minimal" style="--pc:#10B981">
          <b><i class="fa-solid fa-leaf"></i> Tiết kiệm giấy</b>
          <small>Thuần văn bản gọn, ẩn QR cuối đề</small>
        </button>
        <button type="button" class="pk-preset-btn" data-preset="club" style="--pc:#EF4444">
          <b><i class="fa-solid fa-bolt"></i> CLB Pokédex</b>
          <small>Bản màu + QR nộp bài + — HẾT —</small>
        </button>
      </div>
    `;

    function syncQuickBtns() {
      const darkOn = document.documentElement.dataset.theme === 'dark';
      const curOn = window.__pokeCursor && window.__pokeCursor.isEnabled
        ? window.__pokeCursor.isEnabled()
        : localStorage.getItem('printpdf_poke_cursor_off') !== '1';
      const fxOn = localStorage.getItem('printpdf_lite_mode_v1') !== '1';

      const bDark = card.querySelector('#pkQtDark');
      const bCur = card.querySelector('#pkQtCursor');
      const bFx = card.querySelector('#pkQtFx');
      bDark.classList.toggle('on', darkOn);
      bDark.querySelector('i').className = darkOn ? 'fa-solid fa-sun' : 'fa-solid fa-moon';
      bDark.querySelector('span').textContent = darkOn ? 'Nền sáng' : 'Nền tối';
      bCur.classList.toggle('on', curOn);
      bFx.classList.toggle('on', fxOn);
    }

    card.querySelector('#pkQtDark').onclick = () => {
      if (window.__uiTheme && window.__uiTheme.toggle) window.__uiTheme.toggle();
      else {
        const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
        document.documentElement.dataset.theme = next;
        try { localStorage.setItem('printpdf_ui_theme_v1', next); } catch {}
      }
      setTimeout(syncQuickBtns, 40);
    };
    card.querySelector('#pkQtCursor').onclick = () => {
      if (window.__pokeCursor && window.__pokeCursor.toggle) window.__pokeCursor.toggle();
      syncQuickBtns();
    };
    card.querySelector('#pkQtFx').onclick = () => {
      const btn = document.getElementById('ptUtilFx');
      if (btn) btn.click();
      else {
        const next = localStorage.getItem('printpdf_lite_mode_v1') === '1' ? '0' : '1';
        try { localStorage.setItem('printpdf_lite_mode_v1', next); } catch {}
        document.body.classList.toggle('ui-lite-mode', next === '1');
      }
      setTimeout(syncQuickBtns, 40);
    };

    card.querySelectorAll('[data-preset]').forEach((btn) => {
      btn.onclick = () => {
        const p = btn.dataset.preset;
        try {
          const ef = JSON.parse(localStorage.getItem('printpdf_exam_footer_v1') || '{}') || {};
          let nextEf = Object.assign({}, ef);
          let nextCm = false;
          let nextMode = 'plain';
          if (p === 'official') {
            nextCm = true;
            nextMode = 'plain';
            nextEf = Object.assign(nextEf, { showEndMark: true, showEndNote: true, autoPages: true });
          } else if (p === 'minimal') {
            nextCm = true;
            nextMode = 'plain';
            nextEf = Object.assign(nextEf, { showEndMark: true, showEndNote: false, showQr: false, autoPages: true });
          } else {
            nextCm = false;
            nextMode = 'color';
            nextEf = Object.assign(nextEf, { showEndMark: true, showEndNote: true, showQr: true });
          }
          localStorage.setItem('techai_plain_font_v2', nextCm ? '1' : '0');
          localStorage.setItem('printpdf_exam_footer_v1', JSON.stringify(nextEf));

          // Live sync existing UI checkboxes without needing reload
          const cmChk = document.querySelector('.pl-fontcm');
          if (cmChk) { cmChk.checked = nextCm; cmChk.dispatchEvent(new Event('change', { bubbles: true })); }
          const syncChk = (id, val) => {
            const el = document.getElementById(id);
            if (el) { el.checked = Boolean(val); el.dispatchEvent(new Event('change', { bubbles: true })); }
          };
          syncChk('efShowMark', nextEf.showEndMark);
          syncChk('efShowNote', nextEf.showEndNote);
          syncChk('efShowQr', nextEf.showQr);
          if (nextEf.autoPages) {
            const autoBtn = document.getElementById('efAutoPagesBtn');
            if (autoBtn) autoBtn.click();
          } else {
            const manBtn = document.getElementById('efManualPagesBtn');
            if (manBtn) manBtn.click();
          }
          const modeBtn = document.querySelector(`#v2ModeSeg button[data-m="${nextMode}"]`);
          if (modeBtn) modeBtn.click();

          const oldHtml = btn.innerHTML;
          btn.style.borderColor = '#10B981';
          btn.innerHTML = `<b style="color:#059669"><i class="fa-solid fa-check"></i> Đã áp dụng!</b><small>Đã đồng bộ trực tiếp lên bản xem trước</small>`;
          setTimeout(() => {
            btn.style.borderColor = '';
            btn.innerHTML = oldHtml;
          }, 1400);
          window.dispatchEvent(new Event('storage'));
        } catch {}
      };
    });

    window.addEventListener('printpdf-theme-change', syncQuickBtns);
    setTimeout(syncQuickBtns, 120);
    return card;
  }

  function initSettingsHub() {
    const wm = document.querySelector('#formPanel [data-panel="watermark"]');
    if (!wm || document.getElementById('pkSetHub')) return;

    // 1) Mount quick system & preset card inside Setting panel
    const quickCard = buildQuickSystemCard();
    wm.appendChild(quickCard);

    // 2) Build the modern Pokédex Settings Hub header
    const hub = document.createElement('div');
    hub.id = 'pkSetHub';
    hub.innerHTML = `
      <div class="pk-hub-hero">
        <div class="pk-hub-brand">
          <img class="pk-hub-sprite" src="https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/479.png" alt="Rotom" loading="lazy" onerror="this.style.display='none'">
          <div>
            <div class="pk-hub-title">Trung tâm Cài đặt</div>
            <div class="pk-hub-sub">Phân nhóm khoa học · Tìm nhanh · Preset 1 chạm</div>
          </div>
        </div>
        <div class="pk-hub-view-tog" id="pkHubViewTog" title="Chuyển kiểu hiển thị Settings">
          <button type="button" data-v="tabs">Theo nhóm</button>
          <button type="button" data-v="all">Tất cả</button>
        </div>
      </div>

      <div class="pk-telemetry" id="pkTelemetry">
        <button type="button" class="pk-tele-chip" data-jump="plain" style="--tc:#EC4899">
          <span class="pk-tele-k"><i class="fa-solid fa-eye"></i> Chế độ</span>
          <span class="pk-tele-v" id="pkTeleMode">—</span>
        </button>
        <button type="button" class="pk-tele-chip" data-jump="plain" style="--tc:#7C3AED">
          <span class="pk-tele-k"><i class="fa-solid fa-font"></i> Font in</span>
          <span class="pk-tele-v" id="pkTeleFont">—</span>
        </button>
        <button type="button" class="pk-tele-chip" data-jump="head" style="--tc:#0EA5E9">
          <span class="pk-tele-k"><i class="fa-solid fa-qrcode"></i> Cuối đề</span>
          <span class="pk-tele-v" id="pkTeleEnd">—</span>
        </button>
        <button type="button" class="pk-tele-chip" data-jump="sys" style="--tc:#10B981">
          <span class="pk-tele-k"><i class="fa-solid fa-hard-drive"></i> Bộ nhớ</span>
          <span class="pk-tele-v" id="pkTeleStore">—</span>
        </button>
      </div>

      <div class="pk-hub-search-wrap">
        <i class="fa-solid fa-magnifying-glass"></i>
        <input type="search" class="pk-hub-search" id="pkHubSearch" placeholder="Tìm nhanh cài đặt (nhấn / để gõ: QR, font, lề, số trang, sao lưu…)">
        <button type="button" class="pk-hub-clear" id="pkHubClear" aria-label="Xoá tìm kiếm"><i class="fa-solid fa-xmark"></i></button>
      </div>

      <div class="pk-hub-cats" id="pkHubCats">
        ${CATEGORIES.map(
          (c) => `
          <button type="button" class="pk-cat" data-cat="${c.key}" style="--cc:${c.color}">
            <i class="${c.ico}"></i>
            <span>${c.label}</span>
            <em class="pk-cat-n" data-cnt="${c.key}">0</em>
          </button>`,
        ).join('')}
      </div>
    `;

    wm.prepend(hub);

    const emptyEl = document.createElement('div');
    emptyEl.id = 'pkHubEmpty';
    emptyEl.style.display = 'none';
    emptyEl.innerHTML = '<i class="fa-solid fa-magnifying-glass" style="margin-bottom:.35rem;font-size:1.1rem;display:block"></i>Không tìm thấy mục cài đặt phù hợp.';
    wm.appendChild(emptyEl);

    let activeCat = localStorage.getItem(CAT_KEY) || 'head';
    if (!CATEGORIES.some((c) => c.key === activeCat)) activeCat = 'head';
    let viewMode = localStorage.getItem(VIEW_KEY) || 'tabs'; // 'tabs' | 'all'

    function getAllSettingCards() {
      const cards = [];
      // Direct children inside watermark panel
      Array.from(wm.children).forEach((el) => {
        if (el === hub || el === emptyEl || el.classList.contains('panel-heading') || el.classList.contains('sn-wrap')) return;
        if (el.id === 'printDock') {
          Array.from(el.children).forEach((sub) => cards.push(sub));
        } else {
          cards.push(el);
        }
      });
      return cards;
    }

    function catOf(el) {
      if (el.dataset && el.dataset.pkCat) return el.dataset.pkCat;
      if (el.id && ID_TO_CAT[el.id]) return ID_TO_CAT[el.id];
      if (el.classList && el.classList.contains('wm-ctrl-grid')) return 'style';
      if (el.querySelector && el.querySelector('[id^="f-watermark-"], #wmAngleDial')) return 'style';
      const txt = norm(el.textContent || '');
      if (txt.includes('watermark') || txt.includes('dau mo') || txt.includes('font') || txt.includes('phong chu')) return 'style';
      if (txt.includes('sao luu') || txt.includes('dung luong')) return 'sys';
      if (txt.includes('het') || txt.includes('cuoi de') || txt.includes('dau de')) return 'head';
      if (txt.includes('thuan van ban') || txt.includes('co chu')) return 'plain';
      if (txt.includes('loi giai') || txt.includes('tong quan')) return 'solov';
      return 'style';
    }

    function updateTelemetry() {
      const mEl = hub.querySelector('#pkTeleMode');
      const fEl = hub.querySelector('#pkTeleFont');
      const eEl = hub.querySelector('#pkTeleEnd');
      const sEl = hub.querySelector('#pkTeleStore');
      if (!mEl) return;
      const isPlain = document.body.classList.contains('v2-plain-view');
      mEl.textContent = isPlain ? 'Văn bản thuần' : 'Bản màu';
      const cm = localStorage.getItem('techai_plain_font_v2') === '1';
      fEl.textContent = cm ? 'CMU Serif' : 'Mặc định';
      try {
        const ef = JSON.parse(localStorage.getItem('printpdf_exam_footer_v1') || '{}') || {};
        const endOn = ef.showEndMark !== false;
        const qrOn = Boolean(ef.showQr);
        eEl.textContent = (endOn ? '— HẾT —' : 'Ẩn') + (qrOn ? ' · QR' : '');
      } catch {
        eEl.textContent = '— HẾT —';
      }
      try {
        let bytes = 0;
        for (let i = 0; i < localStorage.length; i++) {
          const k = localStorage.key(i) || '';
          bytes += (k.length + (localStorage.getItem(k) || '').length) * 2;
        }
        const pct = Math.min(100, Math.round((bytes / (5 * 1024 * 1024)) * 100));
        sEl.textContent = `${pct}% (${(bytes / 1024).toFixed(0)} KB)`;
      } catch {
        sEl.textContent = '—';
      }
    }

    function wireAccordions(cards) {
      cards.forEach((el) => {
        const head = el.querySelector(':scope > .v2-card-t');
        if (!head || head.dataset.pkAcc === '1') return;
        head.dataset.pkAcc = '1';
        head.classList.add('pk-collapsible');
        head.title = 'Bấm để thu gọn / mở rộng thẻ này';
        head.addEventListener('click', (e) => {
          if (e.target.closest('button, input, select, a, label')) return;
          el.classList.toggle('pk-collapsed');
        });
      });
    }

    function renderFilter() {
      const q = norm((hub.querySelector('#pkHubSearch').value || '').trim());
      hub.querySelector('#pkHubClear').classList.toggle('show', Boolean(q));

      // Sync category pills & view toggle buttons
      hub.querySelectorAll('.pk-cat').forEach((b) => {
        b.classList.toggle('on', !q && viewMode === 'tabs' && b.dataset.cat === activeCat);
      });
      hub.querySelectorAll('#pkHubViewTog button').forEach((b) => {
        b.classList.toggle('on', b.dataset.v === viewMode);
      });

      const cards = getAllSettingCards();
      wireAccordions(cards);

      // Update live counts on category pills
      const counts = {};
      CATEGORIES.forEach((c) => { counts[c.key] = 0; });
      cards.forEach((el) => {
        const c = catOf(el);
        counts[c] = (counts[c] || 0) + 1;
      });
      hub.querySelectorAll('[data-cnt]').forEach((badge) => {
        badge.textContent = String(counts[badge.dataset.cnt] || 0);
      });

      // Clear previous section divider badges
      wm.querySelectorAll('.pk-sec-badge').forEach((b) => b.remove());

      let shownCount = 0;
      const seenCats = new Set();

      cards.forEach((el) => {
        el.hidden = false;
        const c = catOf(el);
        let visible = true;
        if (q) {
          visible = norm(el.textContent || '').includes(q);
          el.classList.toggle('pk-match-hit', visible);
          if (visible) el.classList.remove('pk-collapsed');
        } else {
          el.classList.remove('pk-match-hit');
          visible = viewMode === 'all' || c === activeCat;
        }
        el.setAttribute('data-pk-hidden', visible ? '0' : '1');
        if (visible) {
          shownCount++;
          if (viewMode === 'all' && !q && !seenCats.has(c)) {
            seenCats.add(c);
            const catMeta = CATEGORIES.find((x) => x.key === c);
            if (catMeta && el.parentElement === wm) {
              const div = document.createElement('div');
              div.className = 'pk-sec-badge';
              div.style.setProperty('--sc', catMeta.color);
              div.innerHTML = `<i class="${catMeta.ico}"></i><span>${catMeta.label} (${counts[c] || 0})</span>`;
              el.before(div);
            }
          }
        }
      });

      emptyEl.style.display = shownCount === 0 ? 'block' : 'none';
      updateTelemetry();
    }

    // Telemetry chips jump straight to their group
    hub.querySelectorAll('.pk-tele-chip').forEach((chip) => {
      chip.onclick = () => {
        activeCat = chip.dataset.jump;
        viewMode = 'tabs';
        try {
          localStorage.setItem(CAT_KEY, activeCat);
          localStorage.setItem(VIEW_KEY, viewMode);
        } catch {}
        hub.querySelector('#pkHubSearch').value = '';
        renderFilter();
      };
    });

    // Pressing "/" while on Setting tab focuses live search instantly
    document.addEventListener('keydown', (e) => {
      if (e.key !== '/' || e.ctrlKey || e.metaKey || e.altKey) return;
      if (wm.classList.contains('hidden')) return;
      const tag = (e.target && e.target.tagName || '').toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select' || (e.target && e.target.isContentEditable)) return;
      e.preventDefault();
      searchInp.focus();
    });

    setInterval(() => { if (!document.hidden && !wm.classList.contains('hidden')) updateTelemetry(); }, 12000);

    // Bind events
    hub.querySelectorAll('.pk-cat').forEach((btn) => {
      btn.onclick = () => {
        activeCat = btn.dataset.cat;
        viewMode = 'tabs';
        try {
          localStorage.setItem(CAT_KEY, activeCat);
          localStorage.setItem(VIEW_KEY, viewMode);
        } catch {}
        hub.querySelector('#pkHubSearch').value = '';
        renderFilter();
      };
    });

    hub.querySelectorAll('#pkHubViewTog button').forEach((btn) => {
      btn.onclick = () => {
        viewMode = btn.dataset.v;
        try { localStorage.setItem(VIEW_KEY, viewMode); } catch {}
        renderFilter();
      };
    });

    const searchInp = hub.querySelector('#pkHubSearch');
    searchInp.addEventListener('input', renderFilter);
    hub.querySelector('#pkHubClear').onclick = () => {
      searchInp.value = '';
      renderFilter();
      searchInp.focus();
    };

    // Re-run whenever dynamic cards (#efSettingsCard, #sgCard) finish mounting
    renderFilter();
    setTimeout(renderFilter, 260);
    setTimeout(renderFilter, 700);

    // Jump link inside Meta tab -> Setting > Đầu & Cuối đề > Định danh đơn vị & Logo bài
    const metaJumpBtn = document.getElementById('pkMetaBrandLink');
    if (metaJumpBtn && !metaJumpBtn.dataset.pkBound) {
      metaJumpBtn.dataset.pkBound = '1';
      metaJumpBtn.addEventListener('click', () => {
        const tab = document.querySelector('#formPanel .section-tab[data-tab="watermark"]');
        if (tab) tab.click();
        activeCat = 'head';
        viewMode = 'tabs';
        try {
          localStorage.setItem(CAT_KEY, activeCat);
          localStorage.setItem(VIEW_KEY, viewMode);
        } catch {}
        searchInp.value = '';
        renderFilter();
        setTimeout(() => {
          const card = document.getElementById('pkBrandCard');
          if (card) {
            card.classList.remove('pk-collapsed');
            card.scrollIntoView({ behavior: 'smooth', block: 'center' });
            card.classList.remove('pk-flash-card');
            void card.offsetWidth;
            card.classList.add('pk-flash-card');
          }
        }, 70);
      });
    }

    // 1-click copy from #pkBrandCard (f-org / f-org-sub) into formal exam header (f-header-org / f-header-org-sub)
    const syncHdrBtn = document.getElementById('btnSyncHdrFromOrg');
    if (syncHdrBtn && !syncHdrBtn.dataset.pkBound) {
      syncHdrBtn.dataset.pkBound = '1';
      syncHdrBtn.addEventListener('click', () => {
        const srcOrg = document.getElementById('f-org');
        const srcSub = document.getElementById('f-org-sub');
        const dstOrg = document.getElementById('f-header-org');
        const dstSub = document.getElementById('f-header-org-sub');
        if (dstOrg && srcOrg) {
          dstOrg.value = srcOrg.value;
          dstOrg.dispatchEvent(new Event('input', { bubbles: true }));
          dstOrg.dispatchEvent(new Event('change', { bubbles: true }));
        }
        if (dstSub && srcSub) {
          dstSub.value = srcSub.value;
          dstSub.dispatchEvent(new Event('input', { bubbles: true }));
          dstSub.dispatchEvent(new Event('change', { bubbles: true }));
        }
        const orig = syncHdrBtn.textContent;
        syncHdrBtn.textContent = '✓ Đã đồng bộ';
        setTimeout(() => { syncHdrBtn.textContent = orig; }, 1300);
      });
    }

    // Keep deep-links (window.__goDock) wired seamlessly to our new Settings Hub!
    const origGoDock = window.__goDock;
    window.__goDock = function (key) {
      const tab = document.querySelector('#formPanel .section-tab[data-tab="watermark"]');
      if (tab) tab.click();
      const map = {
        pick: ['print', 'dkPick'],
        sol: ['print', 'dkSol'],
        setup: ['print', 'dkSetup'],
        plain: ['plain', 'dkPlain'],
        doc: ['solov', 'dkSolDoc'],
        fov: ['solov', 'dkFov'],
      };
      const entry = map[key];
      if (entry) {
        activeCat = entry[0];
        viewMode = 'tabs';
        searchInp.value = '';
        renderFilter();
        setTimeout(() => {
          const el = document.getElementById(entry[1]);
          if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }, 60);
        return;
      }
      if (typeof origGoDock === 'function') origGoDock(key);
    };
  }

  // ---------- Scientific Workspace Banners & Live LaTeX/Completion Guides ----------
  function hasOddDollar(text) {
    const cleaned = String(text || '')
      .replace(/```[\s\S]*?```/g, '')
      .replace(/\\\$/g, '')
      .replace(/\$\$/g, '');
    const m = cleaned.match(/\$/g);
    return Boolean(m && m.length % 2 === 1);
  }

  function makeBanner(panelKey, title, sub, icon, color, pokeId, pokeName) {
    const el = document.createElement('div');
    el.className = 'pk-tab-banner';
    el.dataset.pkBanner = panelKey;
    el.style.setProperty('--bc', color);
    const artUrl = pokeId
      ? `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/${pokeId}.png`
      : '';
    const badgeInner = artUrl
      ? `<img class="pk-poke-badge-img" src="${artUrl}" alt="${pokeName || panelKey}" loading="lazy" onerror="this.remove();this.parentElement.innerHTML='<i class=&quot;${icon}&quot;></i>'">`
      : `<i class="${icon}"></i>`;
    el.innerHTML = `
      <div class="pk-tab-banner-l">
        <span class="pk-tab-banner-ico pk-poke-badge" title="${pokeName || ''} — #${String(pokeId || 0).padStart(3, '0')}">${badgeInner}</span>
        <div style="min-width:0">
          <div class="pk-tab-banner-t">${title}</div>
          <div class="pk-tab-banner-s">${sub}</div>
        </div>
      </div>
      <span class="pk-tab-stat" id="pkStat_${panelKey}">—</span>
    `;
    return el;
  }

  function enhanceAllEditorTabs() {
    const fp = document.getElementById('formPanel');
    if (!fp) return;

    const specs = [
      ['meta', 'Thông tin chung (Meta)', 'Tiêu đề, mã bài, tên file, giới hạn thời gian & bộ nhớ', 'fa-solid fa-id-card', '#0EA5E9', 25, 'Pikachu'],
      ['body', 'Nội dung đề bài', 'Hỗ trợ Markdown, LaTeX $...$ và thanh định dạng nhanh', 'fa-solid fa-file-lines', '#6366F1', 448, 'Lucario'],
      ['io', 'Test mẫu (Input / Output)', 'Mỗi bộ nên có đủ Input, Output và giải thích ngắn gọn', 'fa-solid fa-vial', '#10B981', 376, 'Metagross'],
      ['sub', 'Ràng buộc & Subtask', 'Phân bổ điểm rõ ràng — tổng nên đúng 100%', 'fa-solid fa-layer-group', '#F59E0B', 149, 'Dragonite'],
      ['solx', 'Lời giải & Code mẫu', 'Ý tưởng thuật toán, phân tích từng subtask và mã nguồn', 'fa-regular fa-lightbulb', '#EC4899', 151, 'Mew'],
    ];

    specs.forEach(([key, title, sub, ico, color, pokeId, pokeName]) => {
      const panel = fp.querySelector(`[data-panel="${key}"]`);
      if (!panel || panel.querySelector(`[data-pk-banner="${key}"]`)) return;
      panel.prepend(makeBanner(key, title, sub, ico, color, pokeId, pokeName));
    });

    // Special Quick-Jump Strip + live char/$ counter for "Nội dung" tab
    const bodyPanel = fp.querySelector('[data-panel="body"]');
    if (bodyPanel && !bodyPanel.querySelector('#pkBodyNav')) {
      const fields = [
        { id: 'f-desc', label: 'Mô tả' },
        { id: 'f-requirement', label: 'Yêu cầu' },
        { id: 'f-input-req', label: 'Input' },
        { id: 'f-output-req', label: 'Output' },
      ];
      const nav = document.createElement('div');
      nav.id = 'pkBodyNav';
      nav.className = 'pk-body-nav';
      nav.innerHTML = fields
        .map(
          (f) => `<button type="button" class="pk-bnav-btn" data-jump="${f.id}"><span class="pk-bnav-dot"></span><span>${f.label}</span></button>`,
        )
        .join('');
      const banner = bodyPanel.querySelector('[data-pk-banner="body"]');
      if (banner) banner.after(nav);
      else bodyPanel.prepend(nav);

      nav.querySelectorAll('[data-jump]').forEach((btn) => {
        btn.onclick = () => {
          const ta = document.getElementById(btn.dataset.jump);
          if (ta) {
            ta.scrollIntoView({ behavior: 'smooth', block: 'center' });
            setTimeout(() => ta.focus(), 180);
          }
        };
      });

      // Attach live counter + LaTeX $ balance chip to each textarea header
      fields.forEach((f) => {
        const ta = document.getElementById(f.id);
        if (!ta) return;
        const wrap = ta.parentElement;
        const label = wrap && wrap.querySelector('label');
        if (label && !wrap.querySelector(`[data-pk-meta="${f.id}"]`)) {
          const meta = document.createElement('span');
          meta.className = 'pk-field-meta';
          meta.dataset.pkMeta = f.id;
          label.style.display = 'flex';
          label.style.alignItems = 'center';
          label.style.gap = '.35rem';
          label.appendChild(meta);
        }
        ta.addEventListener('input', refreshTabStats);
      });
    }

    refreshTabStats();
  }

  function refreshTabStats() {
    const val = (id) => {
      const el = document.getElementById(id);
      return el ? String(el.value || '').trim() : '';
    };

    // Meta stats
    const metaStat = document.getElementById('pkStat_meta');
    if (metaStat) {
      const keys = ['f-title', 'f-code', 'f-file', 'f-time', 'f-mem'];
      const filled = keys.filter((k) => val(k)).length;
      metaStat.textContent = `${filled}/${keys.length} mục chính`;
    }

    // Body stats + quick-jump dots + live $ balance badges
    const bodyIds = ['f-desc', 'f-requirement', 'f-input-req', 'f-output-req'];
    let bodyFilled = 0;
    let bodyMathErr = 0;
    bodyIds.forEach((id) => {
      const txt = val(id);
      const odd = hasOddDollar(txt);
      if (txt) bodyFilled++;
      if (odd) bodyMathErr++;

      const pill = document.querySelector(`.pk-bnav-btn[data-jump="${id}"]`);
      if (pill) {
        pill.classList.toggle('filled', Boolean(txt) && !odd);
        pill.classList.toggle('warn', odd);
      }

      const meta = document.querySelector(`[data-pk-meta="${id}"]`);
      if (meta) {
        if (!txt) {
          meta.className = 'pk-field-meta';
          meta.textContent = 'Trống';
        } else if (odd) {
          meta.className = 'pk-field-meta bad';
          meta.innerHTML = `<i class="fa-solid fa-triangle-exclamation"></i> $ lẻ · ${txt.length} kt`;
        } else {
          const hasMath = txt.includes('$');
          meta.className = hasMath ? 'pk-field-meta ok' : 'pk-field-meta';
          meta.innerHTML = hasMath
            ? `<i class="fa-solid fa-check"></i> $ OK · ${txt.length} kt`
            : `${txt.length} kt`;
        }
      }
    });
    const bodyStat = document.getElementById('pkStat_body');
    if (bodyStat) {
      bodyStat.textContent = bodyMathErr
        ? `${bodyMathErr} ô $ lẻ!`
        : `${bodyFilled}/4 phần`;
    }

    // IO stats
    const ioStat = document.getElementById('pkStat_io');
    if (ioStat) {
      const count = document.querySelectorAll('#ioList > div, #ioList .io-card').length;
      ioStat.textContent = `${count} bộ test`;
    }

    // Subtask stats
    const subStat = document.getElementById('pkStat_sub');
    if (subStat) {
      const count = document.querySelectorAll('#subList > div, #subList .sub-card').length;
      subStat.textContent = `${count} subtask`;
    }

    // Solution stats — strictly count actual solution subtasks (NOT intro/quick-import cards!)
    const solStat = document.getElementById('pkStat_solx');
    if (solStat) {
      const subCount = document.querySelectorAll('#solxBody .sol-sub').length;
      const hasSol = subCount > 0;
      solStat.textContent = hasSol ? `${subCount} mục lời giải` : 'Chưa có lời giải';
      solStat.classList.toggle('is-ok', hasSol);
      solStat.classList.toggle('is-empty', !hasSol);
    }
  }

  function boot() {
    initSettingsHub();
    enhanceAllEditorTabs();
    setTimeout(enhanceAllEditorTabs, 500);
    setInterval(() => { if (!document.hidden) refreshTabStats(); }, 10000);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => setTimeout(boot, 240));
  } else {
    setTimeout(boot, 240);
  }
})();
