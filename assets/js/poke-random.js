/* PokéLab Studio — Fast Static Curated 100-Pokémon Table
 * Zero PokeAPI fetch(), zero canvas pixel sampling, zero MutationObserver overhead!
 * Keeps the exact window.PokeDexRand API for instant O(1) random Pokémon + signature colors.
 */
(function initPokeDexStatic() {
  if (window.PokeDexRand) return;

  // [id, name, signatureColor] — 100 iconic Pokémon across Generations 1–9
  const DEX = [
    [1, 'Bulbasaur', '#10B981'], [3, 'Venusaur', '#059669'], [4, 'Charmander', '#F97316'], [6, 'Charizard', '#EA580C'],
    [7, 'Squirtle', '#0EA5E9'], [9, 'Blastoise', '#2563EB'], [25, 'Pikachu', '#EAB308'], [26, 'Raichu', '#D97706'],
    [38, 'Ninetales', '#F59E0B'], [54, 'Psyduck', '#EAB308'], [59, 'Arcanine', '#EF4444'], [65, 'Alakazam', '#C084FC'],
    [68, 'Machamp', '#64748B'], [79, 'Slowpoke', '#F472B6'], [80, 'Slowbro', '#EC4899'], [94, 'Gengar', '#7C3AED'],
    [104, 'Cubone', '#A16207'], [113, 'Chansey', '#F9A8D4'], [121, 'Starmie', '#8B5CF6'], [123, 'Scyther', '#22C55E'],
    [129, 'Magikarp', '#F97316'], [130, 'Gyarados', '#2563EB'], [131, 'Lapras', '#06B6D4'], [132, 'Ditto', '#C084FC'],
    [133, 'Eevee', '#B45309'], [134, 'Vaporeon', '#38BDF8'], [135, 'Jolteon', '#FACC15'], [136, 'Flareon', '#EF4444'],
    [143, 'Snorlax', '#0F766E'], [144, 'Articuno', '#38BDF8'], [145, 'Zapdos', '#FACC15'], [146, 'Moltres', '#F97316'],
    [147, 'Dratini', '#60A5FA'], [148, 'Dragonair', '#0EA5E9'], [149, 'Dragonite', '#F59E0B'], [150, 'Mewtwo', '#A855F7'],
    [151, 'Mew', '#EC4899'], [157, 'Typhlosion', '#EF4444'], [160, 'Feraligatr', '#0284C7'], [172, 'Pichu', '#FACC15'],
    [181, 'Ampharos', '#EAB308'], [196, 'Espeon', '#C084FC'], [197, 'Umbreon', '#6366F1'], [212, 'Scizor', '#DC2626'],
    [214, 'Heracross', '#2563EB'], [229, 'Houndoom', '#DC2626'], [248, 'Tyranitar', '#16A34A'], [249, 'Lugia', '#38BDF8'],
    [250, 'Ho-Oh', '#F97316'], [254, 'Sceptile', '#10B981'], [257, 'Blaziken', '#EF4444'], [260, 'Swampert', '#0284C7'],
    [282, 'Gardevoir', '#22C55E'], [302, 'Sableye', '#7C3AED'], [306, 'Aggron', '#64748B'], [330, 'Flygon', '#10B981'],
    [350, 'Milotic', '#F472B6'], [359, 'Absol', '#94A3B8'], [373, 'Salamence', '#2563EB'], [376, 'Metagross', '#0EA5E9'],
    [380, 'Latias', '#EF4444'], [381, 'Latios', '#3B82F6'], [382, 'Kyogre', '#2563EB'], [383, 'Groudon', '#DC2626'],
    [384, 'Rayquaza', '#10B981'], [385, 'Jirachi', '#FACC15'], [392, 'Infernape', '#F97316'], [395, 'Empoleon', '#0284C7'],
    [405, 'Luxray', '#3B82F6'], [445, 'Garchomp', '#4F46E5'], [448, 'Lucario', '#0EA5E9'], [466, 'Electivire', '#EAB308'],
    [467, 'Magmortar', '#EA580C'], [470, 'Leafeon', '#22C55E'], [471, 'Glaceon', '#38BDF8'], [479, 'Rotom', '#06B6D4'],
    [483, 'Dialga', '#38BDF8'], [484, 'Palkia', '#EC4899'], [487, 'Giratina', '#7C3AED'], [491, 'Darkrai', '#6366F1'],
    [493, 'Arceus', '#F59E0B'], [571, 'Zoroark', '#DC2626'], [609, 'Chandelure', '#8B5CF6'], [635, 'Hydreigon', '#4F46E5'],
    [637, 'Volcarona', '#F97316'], [658, 'Greninja', '#2563EB'], [681, 'Aegislash', '#D97706'], [700, 'Sylveon', '#F472B6'],
    [724, 'Decidueye', '#10B981'], [745, 'Lycanroc', '#F97316'], [778, 'Mimikyu', '#A855F7'], [807, 'Zeraora', '#FACC15'],
    [815, 'Cinderace', '#EF4444'], [823, 'Corviknight', '#64748B'], [887, 'Dragapult', '#14B8A6'], [888, 'Zacian', '#0EA5E9'],
    [908, 'Meowscarada', '#10B981'], [937, 'Ceruledge', '#7C3AED'], [959, 'Tinkaton', '#EC4899'], [1000, 'Gholdengo', '#F59E0B'],
  ];

  const BY_ID = new Map(DEX.map(([id, name, color]) => [id, { id, name, color }]));
  let lastId = 0;

  function hexToRgb(hex) {
    const m = String(hex || '').replace('#', '').match(/^([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i);
    return m ? [parseInt(m[1], 16), parseInt(m[2], 16), parseInt(m[3], 16)] : [14, 165, 233];
  }

  function makePaletteFromHex(hex) {
    const [r, g, b] = hexToRgb(hex);
    const lr = Math.min(255, Math.round(r + (255 - r) * 0.35));
    const lg = Math.min(255, Math.round(g + (255 - g) * 0.35));
    const lb = Math.min(255, Math.round(b + (255 - b) * 0.35));
    const light = `#${lr.toString(16).padStart(2, '0')}${lg.toString(16).padStart(2, '0')}${lb.toString(16).padStart(2, '0')}`.toUpperCase();
    return {
      hex,
      light,
      glow: `rgba(${r}, ${g}, ${b}, 0.48)`,
      soft: `rgba(${r}, ${g}, ${b}, 0.18)`,
      border: `rgba(${r}, ${g}, ${b}, 0.56)`,
    };
  }

  const artworkUrl = (id) => `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/${id}.png`;
  const spriteUrl = (id) => `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/${id}.png`;

  function pickEntry(excludeId) {
    let idx = Math.floor(Math.random() * DEX.length);
    let entry = DEX[idx];
    if ((entry[0] === lastId || entry[0] === excludeId) && DEX.length > 2) {
      idx = (idx + 1 + Math.floor(Math.random() * (DEX.length - 2))) % DEX.length;
      entry = DEX[idx];
    }
    lastId = entry[0];
    return entry;
  }

  function pick(excludeId, preferPixel) {
    const [id, name, color] = pickEntry(excludeId);
    const code = `#${String(id).padStart(3, '0')}`;
    const pal = makePaletteFromHex(color);
    return {
      id,
      code,
      name,
      label: `${code} ${name.toUpperCase()}`,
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

  function applyPaletteVars(el, pal, vars) {
    if (!el || !pal) return;
    (vars && vars.length ? vars : ['--pk-c', '--bc']).forEach((v) => el.style.setProperty(v, pal.hex));
    el.style.setProperty('--pk-glow', pal.glow);
    el.style.setProperty('--pk-soft', pal.soft);
    el.style.setProperty('--pk-light', pal.light);
    el.style.setProperty('--pk-border', pal.border);
  }

  function bindImageWithColor(imgEl, regionEl, pk, opts) {
    if (!imgEl || !pk) return;
    const o = opts || {};
    const pal = makePaletteFromHex(pk.color);
    applyPaletteVars(regionEl, pal, o.vars || ['--pk-c', '--bc']);
    if (typeof o.onPalette === 'function') o.onPalette(pal, pk);
    if (typeof o.onName === 'function') o.onName(pk.label, pk.name, pk);
    imgEl.setAttribute('data-pk-rand-id', String(pk.id));
    imgEl.title = pk.label;
    imgEl.alt = pk.name;
    imgEl.src = o.pixel ? pk.pixelUrl : pk.artUrl;
  }

  // Zero-cost instant lookup from static 100-entry table (no API calls!)
  function resolveName(id) {
    const e = BY_ID.get(Number(id));
    return Promise.resolve(e ? e.name : '');
  }

  // Zero-cost lookup (no canvas pixel sampling!)
  function sampleDominantHex(_imgEl, id) {
    const e = BY_ID.get(Number(id));
    return e ? e.color : null;
  }

  function autoRandomizeDom() {
    // Intentionally lightweight no-op: dynamic modals/toasts/chips pick directly from DEX in O(1)!
  }

  window.PokeDexRand = {
    MAX_ID: 1000,
    DEX_SIZE: DEX.length,
    randId: (ex) => pickEntry(ex)[0],
    artworkUrl,
    spriteUrl,
    hslPalette: (id) => makePaletteFromHex((BY_ID.get(Number(id)) || [0, '', '#0EA5E9'])[2] || '#0EA5E9'),
    makePaletteFromHex,
    pick,
    resolveName,
    sampleDominantHex,
    applyPaletteVars,
    bindImageWithColor,
    autoRandomizeDom,
  };
})();
