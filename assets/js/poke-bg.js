/* =====================================================================
 * Animated Pokédex Background Generator
 * Spawns drifting grid + geometric shapes + subtle floating Pokémon.
 * Lightweight pure CSS animations, zero canvas CPU overhead!
 * ===================================================================== */
(function () {
  'use strict';

  function mountBackground() {
    if (document.getElementById('pkbBg')) return;

    const bg = document.createElement('div');
    bg.id = 'pkbBg';
    bg.className = 'pkb-bg no-print';
    bg.setAttribute('aria-hidden', 'true');

    // 1. Drifting grid layer
    const grid = document.createElement('div');
    grid.className = 'pkb-grid';
    bg.appendChild(grid);

    // 2. Floating geometric shapes & minimal Pokéball rings
    const shapes = [
      { cls: 'pokeball', left: '6%', top: '14%', size: 68, dur: 28, delay: 0, dx: '22px', dy: '-30px' },
      { cls: 'ring', left: '84%', top: '18%', size: 54, dur: 24, delay: -4, dx: '-20px', dy: '26px' },
      { cls: 'hex', left: '16%', top: '62%', size: 48, dur: 22, delay: -7, dx: '18px', dy: '-22px' },
      { cls: 'square', left: '72%', top: '76%', size: 34, dur: 20, delay: -3, dx: '-18px', dy: '-24px' },
      { cls: 'diamond', left: '46%', top: '11%', size: 22, dur: 19, delay: -5, dx: '20px', dy: '18px' },
      { cls: 'plus', left: '28%', top: '34%', size: 24, dur: 21, delay: -9, dx: '-16px', dy: '20px' },
      { cls: 'plus', left: '91%', top: '52%', size: 22, dur: 25, delay: -2, dx: '-18px', dy: '-20px' },
      { cls: 'pokeball', left: '88%', top: '84%', size: 84, dur: 32, delay: -11, dx: '-26px', dy: '-18px' },
      { cls: 'ring', left: '38%', top: '85%', size: 42, dur: 23, delay: -6, dx: '16px', dy: '-28px' },
      { cls: 'hex', left: '62%', top: '28%', size: 38, dur: 27, delay: -8, dx: '-14px', dy: '22px' },
      { cls: 'square', left: '12%', top: '86%', size: 28, dur: 26, delay: -12, dx: '24px', dy: '-20px' },
      { cls: 'diamond', left: '79%', top: '42%', size: 18, dur: 18, delay: -1, dx: '14px', dy: '-18px' },
    ];

    shapes.forEach((s) => {
      const el = document.createElement('span');
      el.className = `pkb-shape ${s.cls}`;
      el.style.left = s.left;
      el.style.top = s.top;
      el.style.width = `${s.size}px`;
      el.style.height = `${s.size}px`;
      el.style.setProperty('--dur', `${s.dur}s`);
      el.style.setProperty('--delay', `${s.delay}s`);
      el.style.setProperty('--dx', s.dx);
      el.style.setProperty('--dy', s.dy);
      bg.appendChild(el);
    });

    // 3. Softly drifting Pokémon companions near viewport edges
    const pokes = [
      { id: 149, left: '3%', top: '24%', size: 78, dur: 19, delay: 0 },
      { id: 25, left: '92%', top: '12%', size: 68, dur: 16, delay: -4 },
      { id: 151, left: '90%', top: '66%', size: 72, dur: 21, delay: -7 },
      { id: 94, left: '4%', top: '72%', size: 74, dur: 20, delay: -3 },
      { id: 133, left: '49%', top: '4%', size: 62, dur: 18, delay: -9 },
      { id: 479, left: '54%', top: '86%', size: 64, dur: 17, delay: -6 },
      { id: 131, left: '24%', top: '88%', size: 70, dur: 23, delay: -11 },
    ];

    pokes.forEach((p) => {
      const img = document.createElement('img');
      img.className = 'pkb-poke';
      img.src = `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/${p.id}.png`;
      img.alt = '';
      img.loading = 'lazy';
      img.style.left = p.left;
      img.style.top = p.top;
      img.style.width = `${p.size}px`;
      img.style.height = `${p.size}px`;
      img.style.setProperty('--dur', `${p.dur}s`);
      img.style.setProperty('--delay', `${p.delay}s`);
      img.onerror = () => img.remove();
      bg.appendChild(img);
    });

    document.body.prepend(bg);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', mountBackground);
  } else {
    mountBackground();
  }
})();
