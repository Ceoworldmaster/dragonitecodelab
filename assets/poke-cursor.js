/* =====================================================================
 * Hardware-Level Random Pokémon Cursor (1 random Pokémon per page load)
 * Converts the PokeAPI sprite into a cropped, crisp 40x40 PNG data URL
 * and applies it as the REAL native CSS cursor (always visible above
 * ALL popups, delete confirmations, #kbdSheet, <select>, and modals!).
 * Plus lightweight sparkle trail & click ripple effects.
 * ===================================================================== */
(function () {
  'use strict';

  if (window.matchMedia && window.matchMedia('(pointer: coarse)').matches) {
    return;
  }

  const REDUCED_MOTION = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const ROSTER = [
    { id: 25, name: 'Pikachu', color: '#FACC15' },
    { id: 149, name: 'Dragonite', color: '#F97316' },
    { id: 133, name: 'Eevee', color: '#D97706' },
    { id: 151, name: 'Mew', color: '#EC4899' },
    { id: 94, name: 'Gengar', color: '#8B5CF6' },
    { id: 479, name: 'Rotom', color: '#EF4444' },
    { id: 1, name: 'Bulbasaur', color: '#10B981' },
    { id: 7, name: 'Squirtle', color: '#0EA5E9' },
    { id: 4, name: 'Charmander', color: '#F97316' },
    { id: 448, name: 'Lucario', color: '#3B82F6' },
    { id: 282, name: 'Gardevoir', color: '#14B8A6' },
    { id: 700, name: 'Sylveon', color: '#F472B6' },
    { id: 131, name: 'Lapras', color: '#0284C7' },
    { id: 175, name: 'Togepi', color: '#FBBF24' },
    { id: 778, name: 'Mimikyu', color: '#A8A29E' },
    { id: 39, name: 'Jigglypuff', color: '#FB7185' },
    { id: 155, name: 'Cyndaquil', color: '#FB923C' },
    { id: 258, name: 'Mudkip', color: '#38BDF8' },
    { id: 255, name: 'Torchic', color: '#F59E0B' },
    { id: 143, name: 'Snorlax', color: '#0D9488' },
  ];

  const chosen = ROSTER[Math.floor(Math.random() * ROSTER.length)];
  const spriteUrl = `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/${chosen.id}.png`;

  const CURSOR_OFF_KEY = 'printpdf_poke_cursor_off';
  let enabled = true;
  try {
    enabled = localStorage.getItem(CURSOR_OFF_KEY) !== '1';
  } catch {
    enabled = true;
  }
  let layer = null;
  let lastSparkAt = 0;

  /**
   * Trims transparent padding around the PokeAPI sprite and renders a crisp
   * 40x40 PNG data URL for use as a real OS/browser cursor (never hidden!).
   */
  function buildCrispCursorDataUrl(img, size) {
    const srcCanvas = document.createElement('canvas');
    srcCanvas.width = img.naturalWidth;
    srcCanvas.height = img.naturalHeight;
    const sctx = srcCanvas.getContext('2d');
    sctx.drawImage(img, 0, 0);

    const { data, width, height } = sctx.getImageData(0, 0, srcCanvas.width, srcCanvas.height);
    let minX = width, minY = height, maxX = 0, maxY = 0;
    let found = false;
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        if (data[(y * width + x) * 4 + 3] > 20) {
          if (x < minX) minX = x;
          if (y < minY) minY = y;
          if (x > maxX) maxX = x;
          if (y > maxY) maxY = y;
          found = true;
        }
      }
    }
    if (!found) {
      minX = 0; minY = 0; maxX = width - 1; maxY = height - 1;
    }

    const bw = maxX - minX + 1;
    const bh = maxY - minY + 1;
    const outCanvas = document.createElement('canvas');
    outCanvas.width = size;
    outCanvas.height = size;
    const octx = outCanvas.getContext('2d');
    octx.imageSmoothingEnabled = false;

    const pad = 2;
    const scale = Math.min((size - pad * 2) / bw, (size - pad * 2) / bh);
    const dw = Math.round(bw * scale);
    const dh = Math.round(bh * scale);
    const dx = Math.round((size - dw) / 2);
    const dy = Math.round((size - dh) / 2);
    octx.drawImage(srcCanvas, minX, minY, bw, bh, dx, dy, dw, dh);
    return outCanvas.toDataURL('image/png');
  }

  function applyNativePokemonCursor() {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        const dataUrl = buildCrispCursorDataUrl(img, 40);
        // Hotspot at (20, 20) — dead center of the Pokémon; fallback to auto if unsupported
        document.documentElement.style.setProperty('--pkc-cursor-css', `url("${dataUrl}") 20 20, auto`);
        if (enabled) document.documentElement.classList.add('pkc-native');
      } catch {
        // Fallback: keep OS cursor visible cleanly
        document.documentElement.classList.remove('pkc-native');
      }
    };
    img.onerror = () => {
      document.documentElement.classList.remove('pkc-native');
    };
    img.src = spriteUrl;
  }

  function spawnSpark(x, y, burst) {
    if (!layer || !enabled || REDUCED_MOTION) return;
    const count = burst ? 7 : 1;
    for (let i = 0; i < count; i++) {
      const s = document.createElement('span');
      s.className = 'pkc-spark';
      const size = burst ? 5 + Math.random() * 5 : 4 + Math.random() * 4;
      const angle = Math.random() * Math.PI * 2;
      const dist = burst ? 18 + Math.random() * 26 : 6 + Math.random() * 14;
      const dx = Math.cos(angle) * dist;
      const dy = Math.sin(angle) * dist - (burst ? 4 : 8);
      s.style.left = `${x}px`;
      s.style.top = `${y}px`;
      s.style.width = `${size}px`;
      s.style.height = `${size}px`;
      s.style.background = i % 2 === 0 ? chosen.color : '#FFFFFF';
      s.style.boxShadow = `0 0 8px ${chosen.color}`;
      s.style.setProperty('--dx', `${dx.toFixed(1)}px`);
      s.style.setProperty('--dy', `${dy.toFixed(1)}px`);
      layer.appendChild(s);
      setTimeout(() => s.remove(), 650);
    }
  }

  function spawnRipple(x, y) {
    if (!layer || !enabled || REDUCED_MOTION) return;
    const r = document.createElement('span');
    r.className = 'pkc-ripple';
    r.style.left = `${x}px`;
    r.style.top = `${y}px`;
    r.style.setProperty('--pkc-c', chosen.color);
    layer.appendChild(r);
    setTimeout(() => r.remove(), 520);
  }

  function mount() {
    applyNativePokemonCursor();

    if (layer) return;
    layer = document.createElement('div');
    layer.className = 'pkc-layer no-print';
    layer.setAttribute('aria-hidden', 'true');
    if (!enabled) layer.style.display = 'none';
    document.body.appendChild(layer);

    window.addEventListener('pointermove', (e) => {
      const now = performance.now();
      if (now - lastSparkAt > 48) {
        lastSparkAt = now;
        spawnSpark(e.clientX, e.clientY, false);
      }
    }, { passive: true, capture: true });

    window.addEventListener('mousedown', (e) => {
      spawnRipple(e.clientX, e.clientY);
      spawnSpark(e.clientX, e.clientY, true);
    }, { passive: true, capture: true });
  }

  function setCursorEnabled(next) {
    enabled = !!next;
    try {
      localStorage.setItem(CURSOR_OFF_KEY, enabled ? '0' : '1');
    } catch {
      // ignore
    }
    document.documentElement.classList.toggle('pkc-native', enabled);
    if (layer) layer.style.display = enabled ? '' : 'none';
    return enabled;
  }

  window.__pokeCursor = {
    pokemon: chosen,
    isEnabled: () => enabled,
    setEnabled: setCursorEnabled,
    toggle: () => setCursorEnabled(!enabled),
    destroy: () => {
      document.documentElement.classList.remove('pkc-native');
      if (layer) layer.remove();
    },
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', mount);
  } else {
    mount();
  }
})();
