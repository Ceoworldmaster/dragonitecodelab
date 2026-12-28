/* =====================================================================
 * Exam Front-Matter Visual Page-Flow Studio
 * Non-destructively upgrades #printSettingsStash[data-v2hdr] with:
 *   - 4 visual page-order tiles (1. Trang bìa -> 2. Đầu đề -> 3. Tổng quan -> 4. Cốt truyện)
 *   - 1-click presets (Tối giản / Chuẩn HSG / Đầy đủ PDF / Bật hết)
 *   - Live page-order summary bar
 *   - Single-section focused editor (no more wall of 4 huge stacked forms!)
 * Keeps 100% of original input IDs & event listeners intact.
 * ===================================================================== */
(function () {
  'use strict';

  const SECTIONS = [
    {
      key: 'cover',
      num: '1',
      name: 'Trang bìa',
      sub: 'Bìa kỳ thi PDF',
      fullTitle: 'Trang 1 — Trang bìa giới thiệu kỳ thi',
      icon: 'fa-solid fa-book-open',
      color: '#8B5CF6',
      boxId: 'coverSettingsBox',
      chkId: 'cover-enabled',
      offDesc: 'Đang tắt trang bìa giới thiệu kỳ thi ở đầu tài liệu.',
    },
    {
      key: 'header',
      num: '2',
      name: 'Đầu đề thi',
      sub: 'Tiêu đề & dấu mộc',
      fullTitle: 'Đầu đề thi (chỉ in 1 lần ở trang đầu khi in gộp)',
      icon: 'fa-solid fa-file-signature',
      color: '#2563EB',
      boxId: 'examHeaderSettingsBox',
      chkId: 'f-header-enabled',
      offDesc: 'Đang tắt khung tiêu đề hành chính & dấu mộc ở đầu đề.',
    },
    {
      key: 'overview',
      num: '3',
      name: 'Tổng quan',
      sub: 'Bảng bài & ghi chú',
      fullTitle: 'Trang tổng quan (bảng danh sách bài + thời gian / bộ nhớ)',
      icon: 'fa-solid fa-table-list',
      color: '#0D9488',
      boxId: 'ovSettingsBox',
      chkId: 'ov-enabled',
      offDesc: 'Đang tắt bảng tổng quan các bài & lưu ý chung trước khi vào Bài 1.',
    },
    {
      key: 'story',
      num: '4',
      name: 'Cốt truyện',
      sub: 'Cảm hứng đề thi',
      fullTitle: 'Cốt truyện / cảm hứng đề (sau tổng quan, trước Bài 1)',
      icon: 'fa-solid fa-feather-pointed',
      color: '#EC4899',
      boxId: 'storySettingsBox',
      chkId: 'story-enabled',
      offDesc: 'Đang tắt phần cốt truyện / lời dẫn cảm hứng trước Bài 1.',
    },
  ];

  const PRESETS = [
    { label: 'Tối giản', title: 'Tắt hết — in thẳng vào Bài 1', icon: 'fa-solid fa-minus', states: { cover: false, header: false, overview: false, story: false } },
    { label: 'Chuẩn HSG', title: 'Bật Đầu đề + Bảng tổng quan', icon: 'fa-solid fa-award', states: { cover: false, header: true, overview: true, story: false } },
    { label: 'Đầy đủ PDF', title: 'Bật Bìa + Đầu đề + Tổng quan', icon: 'fa-solid fa-file-pdf', states: { cover: true, header: true, overview: true, story: false } },
    { label: 'Bật hết', title: 'Bật cả 4 phần mở đầu đề', icon: 'fa-solid fa-wand-magic-sparkles', states: { cover: true, header: true, overview: true, story: true } },
  ];

  let activeKey = 'header';
  let mounted = false;

  function setCheckbox(id, checked) {
    const el = document.getElementById(id);
    if (!el || el.checked === Boolean(checked)) return;
    el.checked = Boolean(checked);
    el.dispatchEvent(new Event('change', { bubbles: true }));
  }

  function isChecked(id) {
    const el = document.getElementById(id);
    return Boolean(el && el.checked);
  }

  function mount() {
    if (mounted) return;
    const card = document.querySelector('#printSettingsStash[data-v2hdr]');
    if (!card) return;
    const boxes = SECTIONS.map((s) => document.getElementById(s.boxId));
    if (boxes.some((b) => !b)) return;
    mounted = true;

    const shell = document.createElement('div');
    shell.className = 'efx-shell';
    shell.id = 'efxStudioShell';
    shell.innerHTML = `
      <div class="efx-top-row">
        <span class="efx-top-hint"><i class="fa-solid fa-layer-group"></i> Bấm ô để chỉnh · gạt công tắc để bật/tắt nhanh</span>
        <div class="efx-presets">
          ${PRESETS.map((p, i) => `
            <button type="button" class="efx-preset" data-efx-preset="${i}" title="${p.title}">
              <i class="${p.icon}"></i><span>${p.label}</span>
            </button>
          `).join('')}
        </div>
      </div>

      <div class="efx-flow" id="efxFlow">
        ${SECTIONS.map((s) => `
          <div class="efx-tile" role="button" tabindex="0" data-efx-key="${s.key}" style="--ec:${s.color}">
            <div class="efx-tile-top">
              <span class="efx-step-num"><i class="${s.icon}"></i> ${s.num}</span>
              <button type="button" class="efx-mini-sw" data-efx-sw="${s.key}" aria-label="Bật/tắt ${s.name}" title="Bật/tắt ${s.name}"></button>
            </div>
            <div class="efx-tile-name">${s.name}</div>
            <div class="efx-tile-sub">${s.sub}</div>
          </div>
        `).join('')}
      </div>

      <div class="efx-order-bar" id="efxOrderBar"></div>

      <div class="efx-stage" id="efxStage">
        <div class="efx-stage-head">
          <span class="efx-stage-title" id="efxStageTitle"></span>
          <button type="button" class="efx-stage-toggle" id="efxStageToggle"></button>
        </div>
        <div class="efx-stage-body">
          <div class="efx-off-note hidden" id="efxOffNote">
            <span id="efxOffDesc"></span>
            <button type="button" class="efx-preset" id="efxOffEnable"><i class="fa-solid fa-power-off"></i> Bật phần này ngay</button>
          </div>
          <div id="efxPanelsHost"></div>
        </div>
      </div>
    `;

    // Place shell right after card title
    const titleEl = card.querySelector('.v2-card-t');
    if (titleEl && titleEl.nextSibling) card.insertBefore(shell, titleEl.nextSibling);
    else card.appendChild(shell);

    // Move real section boxes as clean siblings inside #efxPanelsHost (preserving all listeners!)
    const host = shell.querySelector('#efxPanelsHost');
    SECTIONS.forEach((s) => {
      const box = document.getElementById(s.boxId);
      if (box) {
        box.setAttribute('data-efx-panel', s.key);
        host.appendChild(box);
      }
    });

    // If printFreeOverview modal temporarily borrows hdr/ov and returns them to card, pull them back in
    const restoreObs = new MutationObserver(() => {
      SECTIONS.forEach((s) => {
        const box = document.getElementById(s.boxId);
        if (box && box.parentElement === card) {
          box.setAttribute('data-efx-panel', s.key);
          host.appendChild(box);
        }
      });
      syncUI();
    });
    restoreObs.observe(card, { childList: true });

    // Pick initial selected section: first enabled, else 'header'
    const firstOn = SECTIONS.find((s) => isChecked(s.chkId));
    if (firstOn) activeKey = firstOn.key;

    function syncUI() {
      const activeSec = SECTIONS.find((s) => s.key === activeKey) || SECTIONS[1];
      const activeOn = isChecked(activeSec.chkId);

      // Tiles
      shell.querySelectorAll('.efx-tile').forEach((tile) => {
        const key = tile.dataset.efxKey;
        const sec = SECTIONS.find((x) => x.key === key);
        const on = sec ? isChecked(sec.chkId) : false;
        tile.classList.toggle('on', on);
        tile.classList.toggle('selected', key === activeKey);
      });

      // Live page order summary bar
      const enabledList = SECTIONS.filter((s) => isChecked(s.chkId));
      const ob = shell.querySelector('#efxOrderBar');
      if (ob) {
        const pills = enabledList.map(
          (s) => `<span class="efx-ob-pill" style="--ec:${s.color}"><i class="${s.icon}"></i> ${s.name}</span>`,
        );
        pills.push('<span class="efx-ob-pill end"><i class="fa-solid fa-file-lines"></i> Bài 1…</span>');
        ob.innerHTML =
          `<b>Thứ tự in:</b> ` +
          pills.join(' <i class="fa-solid fa-arrow-right" style="font-size:.58rem;opacity:.55"></i> ');
      }

      // Stage header & state
      const stage = shell.querySelector('#efxStage');
      stage.style.setProperty('--ec', activeSec.color);
      shell.querySelector('#efxStageTitle').innerHTML = `<i class="${activeSec.icon}"></i><span>${activeSec.fullTitle}</span>`;

      const tog = shell.querySelector('#efxStageToggle');
      tog.classList.toggle('on', activeOn);
      tog.innerHTML = activeOn
        ? '<i class="fa-solid fa-check"></i> Đang bật'
        : '<i class="fa-solid fa-power-off"></i> Đang tắt — Bật';

      // Off note vs real fields panel
      const offNote = shell.querySelector('#efxOffNote');
      offNote.classList.toggle('hidden', activeOn);
      shell.querySelector('#efxOffDesc').textContent = activeSec.offDesc;

      SECTIONS.forEach((s) => {
        const box = document.getElementById(s.boxId);
        if (!box) return;
        const show = s.key === activeKey && isChecked(s.chkId);
        box.classList.toggle('efx-active', show);
      });
    }

    // Wire tiles & mini switches
    shell.querySelectorAll('.efx-tile').forEach((tile) => {
      const key = tile.dataset.efxKey;
      tile.addEventListener('click', (e) => {
        if (e.target.closest('.efx-mini-sw')) return;
        activeKey = key;
        syncUI();
      });
      tile.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          activeKey = key;
          syncUI();
        }
      });
    });

    shell.querySelectorAll('.efx-mini-sw').forEach((swBtn) => {
      swBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        const key = swBtn.dataset.efxSw;
        const sec = SECTIONS.find((x) => x.key === key);
        if (!sec) return;
        const next = !isChecked(sec.chkId);
        setCheckbox(sec.chkId, next);
        if (next) activeKey = key;
        syncUI();
      });
    });

    // Stage toggle & empty-state enable button
    shell.querySelector('#efxStageToggle').addEventListener('click', () => {
      const sec = SECTIONS.find((x) => x.key === activeKey);
      if (!sec) return;
      setCheckbox(sec.chkId, !isChecked(sec.chkId));
      syncUI();
    });
    shell.querySelector('#efxOffEnable').addEventListener('click', () => {
      const sec = SECTIONS.find((x) => x.key === activeKey);
      if (!sec) return;
      setCheckbox(sec.chkId, true);
      syncUI();
    });

    // Presets
    shell.querySelectorAll('[data-efx-preset]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const preset = PRESETS[Number(btn.dataset.efxPreset)];
        if (!preset) return;
        SECTIONS.forEach((s) => setCheckbox(s.chkId, Boolean(preset.states[s.key])));
        const pick = SECTIONS.find((s) => preset.states[s.key]);
        if (pick) activeKey = pick.key;
        syncUI();
      });
    });

    // Keep synced when external code (folder switch / preset) flips real checkboxes — NO layout-thrashing setInterval!
    SECTIONS.forEach((s) => {
      const cb = document.getElementById(s.chkId);
      if (cb) cb.addEventListener('change', syncUI);
    });
    document.addEventListener('click', (e) => {
      if (e.target && e.target.closest && e.target.closest('#folderTabsRow, .pk-preset-btn, #pkHubCats')) {
        setTimeout(syncUI, 120);
      }
    }, { passive: true });

    syncUI();
  }

  function tryMount(tries) {
    mount();
    if (!mounted && tries < 25) setTimeout(() => tryMount(tries + 1), 160);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => tryMount(0));
  } else {
    tryMount(0);
  }
  window.addEventListener('load', () => tryMount(0));
})();
