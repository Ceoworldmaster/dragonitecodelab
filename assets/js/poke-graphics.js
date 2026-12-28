/* PokéLab Studio — Roblox-Style Graphics Quality Controller (Auto / Manual 1..10)
 * Exposes: window.PokeGfx
 *   - getState() -> { mode: 'auto'|'manual', level: 1..10, effective: 1..10 }
 *   - getProfile() -> { level, fpsCap, starRatio, enableCanvas, enableFalling, enableMeteors, enableConstellations, enableGeo, enableTickers, enableBlur }
 *   - setMode(mode) / setLevel(n)
 */
(function initPokeGfx() {
  if (window.PokeGfx) return;

  const KEY = 'pokelab_gfx_v1';
  let state = { mode: 'auto', level: 6 };
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) || 'null');
    if (saved && (saved.mode === 'auto' || saved.mode === 'manual')) {
      state.mode = saved.mode;
      state.level = Math.max(1, Math.min(10, Math.round(Number(saved.level) || 6)));
    }
  } catch {}

  function detectAutoLevel() {
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return 2;
    const cores = Number(navigator.hardwareConcurrency) || 4;
    const mem = Number(navigator.deviceMemory) || 4;
    if (cores <= 2 || mem <= 2) return 2;
    if (cores <= 4 || mem <= 4) return 4;
    if (cores <= 8 && mem <= 8) return 6;
    return 8;
  }

  function effectiveLevel() {
    if (document.body && document.body.classList.contains('ui-lite-mode')) return 1;
    return state.mode === 'auto' ? detectAutoLevel() : state.level;
  }

  function getProfile() {
    const lvl = effectiveLevel();
    return {
      level: lvl,
      enableCanvas: lvl >= 5,
      fpsCap: lvl <= 5 ? 24 : lvl <= 6 ? 30 : lvl <= 8 ? 45 : 60,
      starRatio: lvl <= 5 ? 0.38 : lvl <= 6 ? 0.55 : lvl <= 8 ? 0.8 : 1,
      enableConstellations: lvl >= 8,
      enableFalling: lvl >= 6,
      enableMeteors: lvl >= 7,
      enableGeo: lvl >= 6,
      enableTickers: lvl >= 7,
      enableBlur: lvl >= 7,
      enableCycle: lvl >= 5,
    };
  }

  const LABELS = {
    1: 'Siêu nhẹ (Tối đa tốc độ)',
    2: 'Rất thấp (Không hiệu ứng)',
    3: 'Thấp (Chỉ nền tĩnh)',
    4: 'Cơ bản (Nhẹ & sạch)',
    5: 'Cân bằng thấp (24 FPS)',
    6: 'Cân bằng (30 FPS · Khuyên dùng)',
    7: 'Khá cao (45 FPS · Sao băng)',
    8: 'Cao (45 FPS · Đầy đủ dải chữ)',
    9: 'Rất cao (60 FPS · Mượt)',
    10: 'Ultra (60 FPS · Tối đa đồ họa)',
  };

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
    state.level = Math.max(1, Math.min(10, Math.round(Number(lvl) || 6)));
    save();
    apply();
  }

  window.PokeGfx = {
    getState: () => ({ mode: state.mode, level: state.level, effective: effectiveLevel() }),
    getProfile,
    setMode,
    setLevel,
    apply,
  };

  // Apply attribute immediately before paint so zero flash of heavy blur/FX
  document.documentElement.setAttribute('data-gfx-lvl', String(effectiveLevel()));

  // Lightweight live UI (bottom-left above donate button)
  let fab = null, pop = null, fpsVal = 0, fpsTimer = null;

  function syncUI() {
    if (!fab) return;
    const eff = effectiveLevel();
    const prof = getProfile();
    fab.dataset.tier = tierOf(eff);
    fab.querySelector('.gfx-txt').textContent = `${state.mode === 'auto' ? 'AUTO' : 'GFX'} ${eff}`;
    if (!pop) return;
    pop.querySelectorAll('.pkg-seg button').forEach((b) => {
      b.classList.toggle('on', b.dataset.m === state.mode);
    });
    const barsWrap = pop.querySelector('.pkg-bars');
    if (barsWrap) barsWrap.classList.toggle('disabled', state.mode === 'auto');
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
    const desc = pop.querySelector('.pkg-desc');
    if (desc) desc.textContent = `Mức ${eff}/10 — ${LABELS[eff] || ''}${state.mode === 'auto' ? ' (Tự động theo máy)' : ''}`;
    const fpsEl = pop.querySelector('.pkg-fps');
    if (fpsEl) {
      fpsEl.textContent = prof.enableCanvas ? `${fpsVal || prof.fpsCap} FPS` : 'STATIC';
    }
    const chips = [
      ['Sao nền', prof.enableCanvas],
      ['Sao băng', prof.enableMeteors],
      ['Chòm sao', prof.enableConstellations],
      ['Khối SVG', prof.enableGeo],
      ['Dải chữ', prof.enableTickers],
      ['Kính mờ', prof.enableBlur],
    ];
    const chipBox = pop.querySelector('.pkg-chips');
    if (chipBox) {
      chipBox.innerHTML = chips
        .map(([lbl, on]) => `<span class="pkg-chip${on ? ' on' : ''}">${on ? '●' : '○'} ${lbl}</span>`)
        .join('');
    }
  }

  function startFpsSampler() {
    if (fpsTimer) return;
    let frames = 0;
    let last = performance.now();
    const tick = (now) => {
      if (!pop || pop.classList.contains('hidden')) { fpsTimer = null; return; }
      frames++;
      if (now - last >= 600) {
        fpsVal = Math.round((frames * 1000) / (now - last));
        frames = 0;
        last = now;
        const fpsEl = pop.querySelector('.pkg-fps');
        if (fpsEl) fpsEl.textContent = getProfile().enableCanvas ? `${fpsVal} FPS` : 'STATIC';
      }
      fpsTimer = requestAnimationFrame(tick);
    };
    fpsTimer = requestAnimationFrame(tick);
  }

  function mountUI() {
    if (document.getElementById('pkGfxFab')) return;
    fab = document.createElement('button');
    fab.type = 'button';
    fab.id = 'pkGfxFab';
    fab.className = 'no-print';
    fab.title = 'Chỉnh mức đồ họa (Auto / Manual 1–10 giống Roblox)';
    fab.innerHTML = '<span class="gfx-dot"></span><span class="gfx-txt">GFX</span>';

    pop = document.createElement('div');
    pop.id = 'pkGfxPop';
    pop.className = 'no-print hidden';
    pop.innerHTML = `
      <div class="pkg-head">
        <b><i class="fa-solid fa-gauge-high"></i> Chất lượng đồ họa</b>
        <span class="pkg-fps">—</span>
      </div>
      <div class="pkg-row">
        <span>Chế độ</span>
        <div class="pkg-seg">
          <button type="button" data-m="auto">Auto</button>
          <button type="button" data-m="manual">Manual</button>
        </div>
      </div>
      <div class="pkg-row" style="margin-bottom:2px">
        <span>Mức đồ họa</span>
        <span style="font-family:'JetBrains Mono',monospace;font-size:10.5px;opacity:.7">1 → 10</span>
      </div>
      <div class="pkg-bars">
        ${Array.from({ length: 10 }, (_, i) => `<button type="button" class="pkg-bar" data-n="${i + 1}" title="Mức ${i + 1}/10"></button>`).join('')}
      </div>
      <div class="pkg-desc"></div>
      <div class="pkg-chips"></div>
    `;

    fab.onclick = (e) => {
      e.stopPropagation();
      const willOpen = pop.classList.contains('hidden');
      pop.classList.toggle('hidden', !willOpen);
      if (willOpen) { syncUI(); startFpsSampler(); }
    };
    pop.querySelectorAll('.pkg-seg button').forEach((b) => {
      b.onclick = () => setMode(b.dataset.m);
    });
    pop.querySelectorAll('.pkg-bar').forEach((b) => {
      b.onclick = () => setLevel(Number(b.dataset.n));
    });
    document.addEventListener('click', (e) => {
      if (!pop || pop.classList.contains('hidden')) return;
      if (!pop.contains(e.target) && e.target !== fab) pop.classList.add('hidden');
    });

    document.body.appendChild(fab);
    document.body.appendChild(pop);
    syncUI();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mountUI);
  else mountUI();
})();
