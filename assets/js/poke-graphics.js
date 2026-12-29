/* PokéLab Studio — Roblox-Standard Graphics Quality Controller (Auto / Manual 1..10)
 * Calm, eye-friendly defaults + drag-scrub 10-bar slider + 3 instant presets + ambient calm control.
 */
(function initPokeGfx() {
  if (window.PokeGfx) return;

  const KEY = 'pokelab_gfx_v2';
  let state = { mode: 'auto', level: 5, calm: 1 }; // calm: 0=Off, 1=Soft (default), 2=Vivid
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) || 'null');
    if (saved) {
      if (saved.mode === 'auto' || saved.mode === 'manual') state.mode = saved.mode;
      state.level = Math.max(1, Math.min(10, Math.round(Number(saved.level) || 5)));
      if (saved.calm === 0 || saved.calm === 1 || saved.calm === 2) state.calm = saved.calm;
    }
  } catch {}

  function detectAutoLevel() {
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return 2;
    const cores = Number(navigator.hardwareConcurrency) || 4;
    const mem = Number(navigator.deviceMemory) || 4;
    if (cores <= 2 || mem <= 2) return 2;
    if (cores <= 4 || mem <= 4) return 4;
    if (cores <= 8) return 5; // Calm balanced default — zero visual clutter!
    return 6;
  }

  function effectiveLevel() {
    if (document.body && document.body.classList.contains('ui-lite-mode')) return 1;
    return state.mode === 'auto' ? detectAutoLevel() : state.level;
  }

  function getProfile() {
    const lvl = effectiveLevel();
    return {
      level: lvl,
      calm: state.calm,
      enableCanvas: lvl >= 5,
      fpsCap: lvl <= 5 ? 24 : lvl <= 6 ? 30 : lvl <= 8 ? 45 : 60,
      starRatio: lvl <= 5 ? 0.35 : lvl <= 6 ? 0.52 : lvl <= 8 ? 0.78 : 1,
      enableConstellations: lvl >= 8,
      enableFalling: lvl >= 6,
      enableMeteors: lvl >= 7,
      enableGeo: lvl >= 7,
      enableTickers: lvl >= 9,
      enableBlur: lvl >= 7,
      enableCycle: lvl >= 7,
    };
  }

  const LABELS = {
    1: 'Tối giản tuyệt đối (Tắt mọi hiệu ứng)',
    2: 'Siêu nhẹ (Tĩnh hoàn toàn, 0% lag)',
    3: 'Dịu mắt nhẹ (Nền mờ nhẹ tĩnh)',
    4: 'Cơ bản (Sạch & rất êm mắt)',
    5: 'Chuẩn cân bằng (24 FPS · Khuyên dùng)',
    6: 'Cân bằng mượt (30 FPS · Sao dịu)',
    7: 'Cao (45 FPS · Sao băng nhẹ)',
    8: 'Nâng cao (45 FPS · Khối hình & chòm sao)',
    9: 'Rất cao (60 FPS · Đầy đủ dải chữ)',
    10: 'Đầy đủ (60 FPS · Trình diễn tối đa)',
  };
  const CALM_OPACITY = { 0: '0', 1: '0.52', 2: '0.88' };

  function tierOf(lvl) {
    if (lvl <= 3) return 'low';
    if (lvl <= 6) return 'mid';
    if (lvl <= 8) return 'high';
    return 'ultra';
  }

  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(state)); } catch {}
  }

  function apply() {
    const lvl = effectiveLevel();
    document.documentElement.setAttribute('data-gfx-lvl', String(lvl));
    document.documentElement.style.setProperty('--pk-fx-opacity', CALM_OPACITY[state.calm] || '0.52');
    if (window.PokeLiveFX && typeof window.PokeLiveFX.applyGfx === 'function') {
      window.PokeLiveFX.applyGfx();
    }
    window.dispatchEvent(new CustomEvent('pokelab:gfx-change', { detail: getProfile() }));
    syncUI();
  }

  function setMode(mode) {
    state.mode = mode === 'manual' ? 'manual' : 'auto';
    save();
    apply();
  }

  function setLevel(lvl) {
    state.mode = 'manual';
    state.level = Math.max(1, Math.min(10, Math.round(Number(lvl) || 5)));
    save();
    apply();
  }

  function setCalm(c) {
    state.calm = (c === 0 || c === 1 || c === 2) ? c : 1;
    save();
    apply();
  }

  window.PokeGfx = {
    getState: () => ({ mode: state.mode, level: state.level, calm: state.calm, effective: effectiveLevel() }),
    getProfile,
    setMode,
    setLevel,
    setCalm,
    apply,
  };

  document.documentElement.setAttribute('data-gfx-lvl', String(effectiveLevel()));
  document.documentElement.style.setProperty('--pk-fx-opacity', CALM_OPACITY[state.calm] || '0.52');

  let fab = null, pop = null, fpsVal = 0, fpsTimer = null;

  function syncUI() {
    if (!fab) return;
    const eff = effectiveLevel();
    const prof = getProfile();
    fab.dataset.tier = tierOf(eff);
    fab.querySelector('.gfx-txt').textContent = `${state.mode === 'auto' ? 'AUTO' : 'MANUAL'} · ${eff}`;
    if (!pop) return;
    pop.querySelectorAll('.pkg-seg[data-grp="mode"] button').forEach((b) => {
      b.classList.toggle('on', b.dataset.m === state.mode);
    });
    pop.querySelectorAll('.pkg-seg[data-grp="calm"] button').forEach((b) => {
      b.classList.toggle('on', Number(b.dataset.c) === state.calm);
    });
    const barsWrap = pop.querySelector('.pkg-bars');
    if (barsWrap) {
      barsWrap.classList.toggle('disabled', state.mode === 'auto');
      barsWrap.setAttribute('aria-valuenow', String(eff));
      barsWrap.setAttribute('aria-valuetext', `Mức ${eff}/10 — ${LABELS[eff] || ''}`);
    }
    pop.querySelectorAll('.pkg-bar').forEach((bar) => {
      const n = Number(bar.dataset.n);
      bar.classList.toggle('on', n <= eff);
      bar.classList.remove('lvl-low', 'lvl-high', 'lvl-ultra');
      if (n <= eff) {
        if (eff <= 3) bar.classList.add('lvl-low');
        else if (eff >= 9) bar.classList.add('lvl-ultra');
        else if (eff >= 7) bar.classList.add('lvl-high');
      }
    });
    pop.querySelectorAll('.pkg-pre-btn').forEach((b) => {
      b.classList.toggle('on', state.mode === 'manual' && Number(b.dataset.lvl) === state.level);
    });
    const desc = pop.querySelector('.pkg-desc');
    if (desc) desc.textContent = `Mức ${eff}/10 — ${LABELS[eff] || ''}${state.mode === 'auto' ? ' (Tự động)' : ''}`;
    const fpsEl = pop.querySelector('.pkg-fps');
    if (fpsEl) fpsEl.textContent = prof.enableCanvas ? `${fpsVal || prof.fpsCap} FPS` : 'STATIC';
    const chips = [
      ['Sao nền', prof.enableCanvas],
      ['Sao băng', prof.enableMeteors],
      ['Khối SVG', prof.enableGeo],
      ['Chòm sao', prof.enableConstellations],
      ['Dải chữ', prof.enableTickers],
      ['Đổi màu', prof.enableCycle],
    ];
    const chipBox = pop.querySelector('.pkg-chips');
    if (chipBox) {
      chipBox.innerHTML = chips.map(([lbl, on]) => `<span class="pkg-chip${on ? ' on' : ''}">${on ? '●' : '○'} ${lbl}</span>`).join('');
    }
  }

  function startFpsSampler() {
    if (fpsTimer) return;
    let frames = 0, last = performance.now();
    const tick = (now) => {
      if (!pop || pop.classList.contains('hidden')) { fpsTimer = null; return; }
      frames++;
      if (now - last >= 650) {
        fpsVal = Math.round((frames * 1000) / (now - last));
        frames = 0; last = now;
        const fpsEl = pop.querySelector('.pkg-fps');
        if (fpsEl) fpsEl.textContent = getProfile().enableCanvas ? `${fpsVal} FPS` : 'STATIC';
      }
      fpsTimer = requestAnimationFrame(tick);
    };
    fpsTimer = requestAnimationFrame(tick);
  }

  function positionPop() {
    if (!pop || !fab) return;
    if (fab.classList.contains('in-nav')) {
      pop.classList.add('in-nav');
      const r = fab.getBoundingClientRect();
      const pw = Math.min(334, window.innerWidth - 16);
      const left = Math.max(8, Math.min(window.innerWidth - pw - 8, r.left));
      pop.style.left = `${Math.round(left)}px`;
      pop.style.top = `${Math.round(Math.min(window.innerHeight - 160, r.bottom + 8))}px`;
      pop.style.bottom = 'auto';
    } else {
      pop.classList.remove('in-nav');
      pop.style.left = '';
      pop.style.top = '';
      pop.style.bottom = '';
    }
  }

  function dockToNav() {
    if (!fab) return false;
    const rs = document.getElementById('rsGlobalPill');
    if (!rs || !rs.parentElement) return false;
    if (fab.previousElementSibling !== rs) {
      rs.after(fab);
    }
    fab.classList.add('in-nav');
    const net = document.getElementById('pkNetPill');
    if (net && net.classList.contains('in-nav') && net.previousElementSibling !== fab) {
      fab.after(net);
    }
    return true;
  }

  function mountUI() {
    if (document.getElementById('pkGfxFab')) return;
    fab = document.createElement('button');
    fab.type = 'button';
    fab.id = 'pkGfxFab';
    fab.className = 'no-print';
    fab.title = 'Chỉnh chất lượng đồ họa & độ dịu mắt (Auto / Manual 1–10)';
    fab.innerHTML = '<span class="gfx-dot"></span><span class="gfx-txt">GFX</span>';

    pop = document.createElement('div');
    pop.id = 'pkGfxPop';
    pop.className = 'no-print hidden';
    pop.innerHTML = `
      <div class="pkg-head">
        <b><i class="fa-solid fa-sliders"></i> Đồ họa &amp; Dịu mắt</b>
        <span class="pkg-fps">—</span>
      </div>
      <div class="pkg-row">
        <span>Chế độ</span>
        <div class="pkg-seg" data-grp="mode">
          <button type="button" data-m="auto">Auto</button>
          <button type="button" data-m="manual">Manual</button>
        </div>
      </div>
      <div class="pkg-row">
        <span>Độ dịu nền</span>
        <div class="pkg-seg" data-grp="calm">
          <button type="button" data-c="0">Tắt</button>
          <button type="button" data-c="1">Nhẹ</button>
          <button type="button" data-c="2">Rõ</button>
        </div>
      </div>
      <div class="pkg-row" style="margin-bottom:2px">
        <span>Mức chi tiết</span>
        <span style="font-family:'JetBrains Mono',monospace;font-size:10.5px;opacity:.7">Kéo 1 → 10</span>
      </div>
      <div class="pkg-bars" id="pkgBars" role="slider" tabindex="0" aria-label="Mức đồ họa 1 đến 10" aria-valuemin="1" aria-valuemax="10" aria-valuenow="${effectiveLevel()}">
        ${Array.from({ length: 10 }, (_, i) => `<button type="button" class="pkg-bar" data-n="${i + 1}" title="Mức ${i + 1}/10"></button>`).join('')}
      </div>
      <div class="pkg-presets">
        <button type="button" class="pkg-pre-btn" data-lvl="1">Tối giản</button>
        <button type="button" class="pkg-pre-btn" data-lvl="5">Chuẩn</button>
        <button type="button" class="pkg-pre-btn" data-lvl="10">Đầy đủ</button>
      </div>
      <div class="pkg-desc"></div>
      <div class="pkg-chips"></div>
    `;

    fab.onclick = (e) => {
      e.stopPropagation();
      const willOpen = pop.classList.contains('hidden');
      pop.classList.toggle('hidden', !willOpen);
      if (willOpen) { syncUI(); positionPop(); startFpsSampler(); }
    };
    pop.querySelectorAll('.pkg-seg[data-grp="mode"] button').forEach((b) => { b.onclick = () => setMode(b.dataset.m); });
    pop.querySelectorAll('.pkg-seg[data-grp="calm"] button').forEach((b) => { b.onclick = () => setCalm(Number(b.dataset.c)); });
    pop.querySelectorAll('.pkg-pre-btn').forEach((b) => { b.onclick = () => setLevel(Number(b.dataset.lvl)); });

    // True Roblox-style drag-scrubbing + arrow keys across the 10 bars!
    const barsWrap = pop.querySelector('#pkgBars');
    let scrubbing = false;
    const lvlFromPtr = (clientX) => {
      const r = barsWrap.getBoundingClientRect();
      const ratio = Math.max(0, Math.min(1, (clientX - r.left) / Math.max(1, r.width)));
      return Math.max(1, Math.min(10, Math.ceil(ratio * 10) || 1));
    };
    barsWrap.addEventListener('pointerdown', (e) => {
      scrubbing = true;
      setLevel(lvlFromPtr(e.clientX));
      const onMove = (ev) => { if (scrubbing) setLevel(lvlFromPtr(ev.clientX)); };
      const onUp = () => {
        scrubbing = false;
        window.removeEventListener('pointermove', onMove);
        window.removeEventListener('pointerup', onUp);
      };
      window.addEventListener('pointermove', onMove);
      window.addEventListener('pointerup', onUp);
    });
    barsWrap.addEventListener('keydown', (e) => {
      const cur = effectiveLevel();
      if (e.key === 'ArrowRight' || e.key === 'ArrowUp') { e.preventDefault(); setLevel(cur + 1); }
      else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') { e.preventDefault(); setLevel(cur - 1); }
    });

    document.addEventListener('click', (e) => {
      if (!pop || pop.classList.contains('hidden')) return;
      if (!pop.contains(e.target) && e.target !== fab) pop.classList.add('hidden');
    });

    document.body.appendChild(fab);
    document.body.appendChild(pop);
    dockToNav();
    window.addEventListener('pokelab:rs-mounted', () => dockToNav());
    window.addEventListener('resize', () => {
      if (pop && !pop.classList.contains('hidden')) positionPop();
    });
    syncUI();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mountUI);
  else mountUI();
})();
