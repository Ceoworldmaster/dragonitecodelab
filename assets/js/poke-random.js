/* PokéLab Studio — Global Random Pokémon Engine (#1 → #1000) + Dynamic Region Colors
 * Exposes: window.PokeDexRand
 *   - randId(exclude) -> integer 1..1000
 *   - artworkUrl(id) / spriteUrl(id)
 *   - hslPalette(id) -> instant deterministic vibrant palette { h, hex, glow, soft, light }
 *   - pick(exclude, preferPixel) -> { id, code, label, url, color, glow, soft, light }
 *   - extractColor(imgEl, id) -> Promise<{ hex, glow, soft, light } | null>
 *   - applyToRegion(el, pk, vars) -> updates CSS vars smoothly, refining from real artwork color
 *   - resolveName(id) -> Promise<string> (cached in localStorage)
 *   - autoRandomizeDom(root) -> randomizes all PokeAPI sprites & colors outside print sheets!
 */
(function initPokeDexRand() {
  if (window.PokeDexRand) return;

  const MAX_ID = 1000;
  const NAME_CACHE_KEY = 'pokelab_poke_names_v1';
  const COLOR_CACHE_KEY = 'pokelab_poke_colors_v1';
  let lastId = 0;

  let nameCache = {};
  let colorCache = {};
  try { nameCache = JSON.parse(localStorage.getItem(NAME_CACHE_KEY) || '{}') || {}; } catch {}
  try { colorCache = JSON.parse(sessionStorage.getItem(COLOR_CACHE_KEY) || '{}') || {}; } catch {}

  const saveNames = () => { try { localStorage.setItem(NAME_CACHE_KEY, JSON.stringify(nameCache)); } catch {} };
  const saveColors = () => { try { sessionStorage.setItem(COLOR_CACHE_KEY, JSON.stringify(colorCache)); } catch {} };

  function clamp(n, lo, hi) { return Math.max(lo, Math.min(hi, n)); }

  function hslToHex(h, s, l) {
    h = ((h % 360) + 360) % 360;
    s = clamp(s, 0, 100) / 100;
    l = clamp(l, 0, 100) / 100;
    const a = s * Math.min(l, 1 - l);
    const f = (n) => {
      const k = (n + h / 30) % 12;
      const c = l - a * Math.max(Math.min(k - 3, 9 - k, 1), -1);
      return Math.round(255 * c).toString(16).padStart(2, '0');
    };
    return `#${f(0)}${f(8)}${f(4)}`.toUpperCase();
  }

  function hexToRgb(hex) {
    const m = String(hex || '').replace('#', '').match(/^([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i);
    if (!m) return [14, 165, 233];
    return [parseInt(m[1], 16), parseInt(m[2], 16), parseInt(m[3], 16)];
  }

  function rgbToHsl(r, g, b) {
    r /= 255; g /= 255; b /= 255;
    const max = Math.max(r, g, b), min = Math.min(r, g, b);
    let h = 0, s = 0;
    const l = (max + min) / 2;
    if (max !== min) {
      const d = max - min;
      s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
      switch (max) {
        case r: h = (g - b) / d + (g < b ? 6 : 0); break;
        case g: h = (b - r) / d + 2; break;
        case b: h = (r - g) / d + 4; break;
      }
      h *= 60;
    }
    return [h, s * 100, l * 100];
  }

  function makePaletteFromHex(hex) {
    const [r, g, b] = hexToRgb(hex);
    const [h, s] = rgbToHsl(r, g, b);
    const bright = hslToHex(h, clamp(s + 10, 62, 96), 72);
    return {
      hex,
      light: bright,
      glow: `rgba(${r}, ${g}, ${b}, 0.52)`,
      soft: `rgba(${r}, ${g}, ${b}, 0.18)`,
      border: `rgba(${r}, ${g}, ${b}, 0.58)`,
    };
  }

  function hslPalette(id) {
    const cached = colorCache[String(id)];
    if (cached) return makePaletteFromHex(cached);
    // Golden-angle hue gives every Pokédex ID #1..#1000 a vivid, distinct accent immediately
    const hue = (Number(id) * 137.508) % 360;
    const hex = hslToHex(hue, 84, 56);
    return makePaletteFromHex(hex);
  }

  function artworkUrl(id) {
    return `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/${id}.png`;
  }
  function spriteUrl(id) {
    return `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/${id}.png`;
  }

  function randId(excludeId) {
    let id = Math.floor(Math.random() * MAX_ID) + 1;
    let guard = 0;
    while ((id === lastId || (excludeId && id === Number(excludeId))) && guard++ < 10) {
      id = Math.floor(Math.random() * MAX_ID) + 1;
    }
    lastId = id;
    return id;
  }

  function titleCaseName(s) {
    return String(s || '')
      .split('-')
      .map((w) => (w ? w[0].toUpperCase() + w.slice(1) : ''))
      .join(' ');
  }

  function pick(excludeId, preferPixel) {
    const id = randId(excludeId);
    const code = `#${String(id).padStart(3, '0')}`;
    const pal = hslPalette(id);
    const known = nameCache[String(id)];
    return {
      id,
      code,
      name: known || `Pokémon ${code}`,
      label: known ? `${code} ${known.toUpperCase()}` : `${code} POKÉMON`,
      url: preferPixel ? spriteUrl(id) : artworkUrl(id),
      pixelUrl: spriteUrl(id),
      artUrl: artworkUrl(id),
      color: pal.hex,
      light: pal.light,
      glow: pal.glow,
      soft: pal.soft,
      border: pal.border,
    };
  }

  // Rate-limited name queue (max 2 concurrent fetches — stops background API bursts!)
  const inflightNames = new Map();
  const nameQueue = [];
  let activeNameFetches = 0;
  function pumpNameQueue() {
    while (activeNameFetches < 2 && nameQueue.length) {
      const job = nameQueue.shift();
      activeNameFetches++;
      fetch(`https://pokeapi.co/api/v2/pokemon/${job.id}`)
        .then((r) => (r.ok ? r.json() : null))
        .then((j) => {
          if (!j || !j.name) { job.resolve(''); return; }
          const nm = titleCaseName(j.name);
          nameCache[String(job.id)] = nm;
          saveNames();
          job.resolve(nm);
        })
        .catch(() => job.resolve(''))
        .finally(() => {
          activeNameFetches--;
          inflightNames.delete(String(job.id));
          pumpNameQueue();
        });
    }
  }
  function resolveName(id) {
    const key = String(id);
    if (nameCache[key]) return Promise.resolve(nameCache[key]);
    if (inflightNames.has(key)) return inflightNames.get(key);
    const gfx = window.PokeGfx && window.PokeGfx.getProfile ? window.PokeGfx.getProfile() : null;
    if (gfx && gfx.level <= 2) return Promise.resolve('');
    const p = new Promise((resolve) => {
      nameQueue.push({ id, resolve });
      pumpNameQueue();
    });
    inflightNames.set(key, p);
    return p;
  }

  // Single reusable 24x24 offscreen canvas (avoids allocating dozens of canvases!)
  let _sharedCanvas = null, _sharedCtx = null;
  function sampleDominantHex(imgEl, id) {
    const key = String(id);
    if (colorCache[key]) return colorCache[key];
    try {
      if (!_sharedCanvas) {
        _sharedCanvas = document.createElement('canvas');
        _sharedCanvas.width = 24; _sharedCanvas.height = 24;
        _sharedCtx = _sharedCanvas.getContext('2d', { willReadFrequently: true });
      }
      _sharedCtx.clearRect(0, 0, 24, 24);
      _sharedCtx.drawImage(imgEl, 0, 0, 24, 24);
      const data = _sharedCtx.getImageData(0, 0, 24, 24).data;
      // Bucket vivid hues (12 buckets of 30deg) weighted by saturation
      const buckets = Array.from({ length: 12 }, () => ({ w: 0, r: 0, g: 0, b: 0 }));
      for (let i = 0; i < data.length; i += 4) {
        const a = data[i + 3];
        if (a < 140) continue;
        const r = data[i], g = data[i + 1], b = data[i + 2];
        const [h, s, l] = rgbToHsl(r, g, b);
        if (l < 16 || l > 88 || s < 26) continue;
        const bi = Math.floor(h / 30) % 12;
        const wt = s * (1 - Math.abs(l - 52) / 52);
        buckets[bi].w += wt;
        buckets[bi].r += r * wt;
        buckets[bi].g += g * wt;
        buckets[bi].b += b * wt;
      }
      buckets.sort((a, b) => b.w - a.w);
      if (buckets[0].w <= 0) return null;
      const r = Math.round(buckets[0].r / buckets[0].w);
      const g = Math.round(buckets[0].g / buckets[0].w);
      const b = Math.round(buckets[0].b / buckets[0].w);
      const [h, s, l] = rgbToHsl(r, g, b);
      // Normalize vibrancy so it looks crisp in both Dark & Light mode
      const hex = hslToHex(h, clamp(s + 12, 62, 92), clamp(l, 48, 60));
      colorCache[key] = hex;
      saveColors();
      return hex;
    } catch {
      return null;
    }
  }

  function applyPaletteVars(el, pal, vars) {
    if (!el || !pal) return;
    const list = vars && vars.length ? vars : ['--pk-c', '--bc'];
    list.forEach((v) => el.style.setProperty(v, pal.hex));
    el.style.setProperty('--pk-glow', pal.glow);
    el.style.setProperty('--pk-soft', pal.soft);
    el.style.setProperty('--pk-light', pal.light);
    el.style.setProperty('--pk-border', pal.border);
  }

  function bindImageWithColor(imgEl, regionEl, pk, opts) {
    if (!imgEl) return;
    const o = opts || {};
    const vars = o.vars || ['--pk-c', '--bc'];
    const initialPal = makePaletteFromHex(pk.color);
    applyPaletteVars(regionEl, initialPal, vars);
    if (typeof o.onPalette === 'function') o.onPalette(initialPal, pk);

    imgEl.crossOrigin = 'anonymous';
    imgEl.setAttribute('data-pk-rand-id', String(pk.id));
    imgEl.title = pk.label;
    imgEl.alt = pk.name;
    imgEl.src = o.pixel ? pk.pixelUrl : pk.artUrl;

    imgEl.addEventListener('load', () => {
      if (o.skipSample) return;
      const realHex = sampleDominantHex(imgEl, pk.id);
      if (realHex && realHex !== pk.color) {
        const pal = makePaletteFromHex(realHex);
        pk.color = pal.hex;
        pk.glow = pal.glow;
        pk.soft = pal.soft;
        pk.light = pal.light;
        pk.border = pal.border;
        applyPaletteVars(regionEl, pal, vars);
        if (typeof o.onPalette === 'function') o.onPalette(pal, pk);
      }
    }, { once: true });

    resolveName(pk.id).then((nm) => {
      if (!nm) return;
      pk.name = nm;
      pk.label = `${pk.code} ${nm.toUpperCase()}`;
      imgEl.alt = nm;
      imgEl.title = pk.label;
      if (typeof o.onName === 'function') o.onName(pk.label, nm, pk);
    });
  }

  const POKE_IMG_RE = /PokeAPI\/sprites\/master\/sprites\/pokemon\/(?:other\/official-artwork\/)?(\d+)\.png/i;
  const PRINT_SKIP_SEL = '#printSheet, #plainPreview, #printAllContainer, #colorMultiPreview, [data-no-rand-poke], .poke-chip';
  const REGION_SEL = '.pk-tab-banner, .pk-poke-badge, .pk-hub-hero, .ais-pv-badge, .ais-pv-card, .ais-hero, .v2-card, .tg-hdr, .st-hdr, .pkzp-mascot-badge, .sol-exp-mascot, .sol-empty, .g-card';

  function autoRandomizeDom(root) {
    const scope = root && root.querySelectorAll ? root : document;
    const imgs = scope.querySelectorAll('img');
    imgs.forEach((img) => {
      if (img.dataset.pkRandDone === '1') return;
      if (img.closest(PRINT_SKIP_SEL)) return;
      const src = img.getAttribute('src') || '';
      const m = src.match(POKE_IMG_RE);
      if (!m) return;

      img.dataset.pkRandDone = '1';
      const isPixel = !src.includes('official-artwork');
      const pk = pick(0, isPixel);
      const region = img.closest(REGION_SEL);

      // Update badge & parent banner/card accent color to harmonize with this Pokémon!
      const badge = img.closest('.pk-poke-badge, .ais-pv-badge, .pk-tab-banner-ico');
      const onPalette = (pal) => {
        if (badge) {
          badge.style.setProperty('--bc', pal.hex);
          badge.style.setProperty('--pk-c', pal.hex);
          badge.style.borderColor = pal.border;
          badge.style.boxShadow = `0 0 14px -4px ${pal.glow}`;
        }
        if (region && region !== badge) {
          region.style.setProperty('--bc', pal.hex);
          region.style.setProperty('--pk-c', pal.hex);
          region.style.setProperty('--tc', pal.hex);
          region.style.setProperty('--gc', pal.hex);
          region.style.setProperty('--pk-glow', pal.glow);
          region.style.setProperty('--pk-soft', pal.soft);
          if (region.classList.contains('pk-tab-banner')) {
            region.style.borderColor = pal.border;
            region.style.background = `linear-gradient(95deg, ${pal.soft}, transparent 68%)`;
          } else if (region.classList.contains('pk-hub-hero')) {
            region.style.borderColor = pal.border;
            region.style.boxShadow = `0 10px 28px -12px ${pal.glow}`;
          }
        }
        if (img.classList.contains('tg-amb-poke') || img.classList.contains('cfx-poke')) {
          img.style.filter = `drop-shadow(0 0 12px ${pal.glow})`;
        }
      };

      const isAmb = img.classList.contains('tg-amb-poke') || img.classList.contains('cfx-poke');
      bindImageWithColor(img, region || img.parentElement, pk, {
        pixel: isPixel,
        skipSample: isAmb,
        vars: ['--bc', '--pk-c', '--tc', '--gc'],
        onPalette,
        onName: (lbl) => {
          if (badge) badge.setAttribute('title', lbl);
        },
      });
    });
  }

  window.PokeDexRand = {
    MAX_ID,
    randId,
    artworkUrl,
    spriteUrl,
    hslPalette,
    makePaletteFromHex,
    pick,
    resolveName,
    sampleDominantHex,
    applyPaletteVars,
    bindImageWithColor,
    autoRandomizeDom,
  };

  function startAuto() {
    autoRandomizeDom(document);
    // Catch dynamically mounted panels — only rescan when new nodes actually contain <img>!
    if (window.MutationObserver && document.body) {
      let timer = null;
      new MutationObserver((muts) => {
        let hasImg = false;
        for (let i = 0; i < muts.length; i++) {
          const added = muts[i].addedNodes;
          for (let j = 0; j < added.length; j++) {
            const n = added[j];
            if (n && n.nodeType === 1 && (n.tagName === 'IMG' || (n.firstElementChild && n.querySelector('img')))) {
              hasImg = true; break;
            }
          }
          if (hasImg) break;
        }
        if (!hasImg) return;
        clearTimeout(timer);
        timer = setTimeout(() => autoRandomizeDom(document), 600);
      }).observe(document.body, { childList: true, subtree: true });
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', startAuto);
  } else {
    startAuto();
  }
})();
