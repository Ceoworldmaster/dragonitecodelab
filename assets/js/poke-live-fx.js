/* =========================================================================
 * PokéLab Studio — Global Living Galactic FX Engine
 * Smooth continuous Pokémon palette cycling + 60fps starfield & meteors
 * Automatically pauses when tab is hidden or printing / Lite Mode active.
 * ========================================================================= */
(function () {
  'use strict';

  const PALETTES = [
    { name: 'Dragonite', n1: '#FF5500', n2: '#0099FF', n3: '#FFB700' },
    { name: 'Pikachu',   n1: '#FFE600', n2: '#FF2A2A', n3: '#FF9900' },
    { name: 'Lucario',   n1: '#00C8FF', n2: '#4F46E5', n3: '#00FFCC' },
    { name: 'Mew',       n1: '#FF0080', n2: '#7C3AED', n3: '#00F5FF' },
    { name: 'Charizard', n1: '#FF1E1E', n2: '#FF9900', n3: '#FFEE00' },
  ];

  function boot() {
    if (document.getElementById('plfxCanvas')) return;
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const root = document.documentElement;
    let pIdx = 0;

    const applyPalette = (i) => {
      pIdx = ((i % PALETTES.length) + PALETTES.length) % PALETTES.length;
      const p = PALETTES[pIdx];
      root.style.setProperty('--plfx-1', p.n1);
      root.style.setProperty('--plfx-2', p.n2);
      root.style.setProperty('--plfx-3', p.n3);
    };
    applyPalette(0);
    // Smoothly cycle Pokémon elemental color theme every 6.5s
    setInterval(() => {
      if (!document.hidden && !document.body.classList.contains('ui-lite-mode')) {
        applyPalette(pIdx + 1);
      }
    }, 6500);

    // Ambient layers (pointer-events: none, hidden in @media print)
    const glow = document.createElement('div');
    glow.className = 'plfx-glow no-print';
    glow.setAttribute('aria-hidden', 'true');

    const rail = document.createElement('div');
    rail.className = 'plfx-top-rail no-print';
    rail.setAttribute('aria-hidden', 'true');

    const canvas = document.createElement('canvas');
    canvas.id = 'plfxCanvas';
    canvas.className = 'no-print';
    canvas.setAttribute('aria-hidden', 'true');

    document.body.insertBefore(glow, document.body.firstChild);
    document.body.insertBefore(canvas, document.body.firstChild);
    document.body.appendChild(rail);

    ['tl', 'tr', 'bl', 'br'].forEach((pos) => {
      const c = document.createElement('span');
      c.className = `plfx-corner ${pos} no-print`;
      c.setAttribute('aria-hidden', 'true');
      document.body.appendChild(c);
    });

    // Subtle neon diamond spark burst on double-click on empty background
    document.addEventListener('dblclick', (e) => {
      if (e.target && /^(INPUT|TEXTAREA|SELECT|CODE|PRE|BUTTON|A)$/i.test(e.target.tagName)) return;
      if (document.body.classList.contains('ui-lite-mode')) return;
      const p = PALETTES[pIdx];
      const cols = [p.n1, p.n2, p.n3, '#FFFFFF'];
      for (let i = 0; i < 16; i++) {
        const el = document.createElement('span');
        el.className = 'plfx-shard no-print';
        const sz = 5 + Math.random() * 6;
        const a = (Math.PI * 2 * i) / 16 + (Math.random() - 0.5) * 0.3;
        const dist = 42 + Math.random() * 90;
        el.style.left = e.clientX + 'px';
        el.style.top = e.clientY + 'px';
        el.style.width = sz + 'px';
        el.style.height = sz + 'px';
        el.style.background = cols[i % cols.length];
        el.style.boxShadow = `0 0 8px ${cols[i % cols.length]}`;
        el.style.setProperty('--dx', Math.round(Math.cos(a) * dist) + 'px');
        el.style.setProperty('--dy', Math.round(Math.sin(a) * dist - 14) + 'px');
        el.style.setProperty('--rot', Math.round((Math.random() - 0.5) * 420) + 'deg');
        document.body.appendChild(el);
        setTimeout(() => el.remove(), 800);
      }
    });

    // Lightweight 60fps starfield + constellation + shooting stars
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    let W = 0, H = 0;
    const resize = () => { W = canvas.width = window.innerWidth; H = canvas.height = window.innerHeight; };
    resize();
    window.addEventListener('resize', resize);

    const stars = Array.from({ length: 82 }, (_, i) => ({
      x: Math.random(),
      y: Math.random(),
      r: i < 12 ? 1.6 + Math.random() * 1.2 : 0.65 + Math.random() * 1.15,
      hero: i < 12,
      a: Math.random() * Math.PI * 2,
      s: 0.014 + Math.random() * 0.025,
      vy: 0.00003 + Math.random() * 0.00009,
    }));
    const meteors = [];
    let tick = 0;
    let rafId = 0;

    function drawCrossStar(x, y, r, color, alpha) {
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = color;
      ctx.beginPath(); ctx.arc(x, y, r * 0.65, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = color; ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(x - r * 3.1, y); ctx.lineTo(x + r * 3.1, y);
      ctx.moveTo(x, y - r * 3.1); ctx.lineTo(x, y + r * 3.1);
      ctx.stroke();
      ctx.restore();
    }

    function frame() {
      if (document.hidden || document.body.classList.contains('ui-lite-mode')) {
        rafId = 0;
        return;
      }
      ctx.clearRect(0, 0, W, H);
      const dark = root.dataset.theme === 'dark';
      const p = PALETTES[pIdx];

      // Subtle constellation lines among hero stars
      const hPts = stars.slice(0, 12).map((s) => ({ x: s.x * W, y: s.y * H }));
      ctx.lineWidth = 0.7;
      for (let i = 0; i < hPts.length; i++) {
        for (let j = i + 1; j < hPts.length; j++) {
          const d = Math.hypot(hPts[i].x - hPts[j].x, hPts[i].y - hPts[j].y);
          if (d < 220) {
            ctx.strokeStyle = dark ? p.n2 : p.n1;
            ctx.globalAlpha = (1 - d / 220) * (dark ? 0.16 : 0.1);
            ctx.beginPath(); ctx.moveTo(hPts[i].x, hPts[i].y); ctx.lineTo(hPts[j].x, hPts[j].y); ctx.stroke();
          }
        }
      }
      ctx.globalAlpha = 1;

      stars.forEach((s) => {
        s.a += s.s;
        s.y = (s.y + s.vy) % 1;
        const x = s.x * W, y = s.y * H;
        const al = (dark ? 0.25 : 0.14) + Math.abs(Math.sin(s.a)) * (dark ? 0.55 : 0.3);
        if (s.hero) drawCrossStar(x, y, s.r, dark ? '#FFFFFF' : p.n2, al);
        else {
          ctx.fillStyle = dark ? '#FFFFFF' : p.n2;
          ctx.globalAlpha = al;
          ctx.beginPath(); ctx.arc(x, y, s.r, 0, Math.PI * 2); ctx.fill();
        }
      });
      ctx.globalAlpha = 1;

      // Crisp shooting stars colored by active Pokémon palette
      if (++tick % 92 === 0 && meteors.length < 3) {
        const cols = [p.n1, p.n2, p.n3];
        meteors.push({
          x: Math.random() * W * 0.85,
          y: -15,
          vx: 8 + Math.random() * 4.5,
          vy: 5 + Math.random() * 3.5,
          life: 1,
          col: cols[Math.floor(Math.random() * cols.length)],
        });
      }
      for (let i = meteors.length - 1; i >= 0; i--) {
        const m = meteors[i];
        const g = ctx.createLinearGradient(m.x, m.y, m.x - m.vx * 16, m.y - m.vy * 16);
        g.addColorStop(0, '#FFFFFF');
        g.addColorStop(0.22, m.col);
        g.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.globalAlpha = Math.max(0, m.life);
        ctx.strokeStyle = g; ctx.lineWidth = 2.2;
        ctx.beginPath(); ctx.moveTo(m.x, m.y); ctx.lineTo(m.x - m.vx * 16, m.y - m.vy * 16); ctx.stroke();
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath(); ctx.arc(m.x, m.y, 1.8, 0, Math.PI * 2); ctx.fill();
        ctx.globalAlpha = 1;
        m.x += m.vx; m.y += m.vy; m.life -= 0.017;
        if (m.life <= 0 || m.y > H + 60) meteors.splice(i, 1);
      }
      rafId = requestAnimationFrame(frame);
    }

    const start = () => { if (!rafId) rafId = requestAnimationFrame(frame); };
    document.addEventListener('visibilitychange', () => { if (!document.hidden) start(); });
    start();

    window.PokeLiveFX = {
      nextPalette: () => applyPalette(pIdx + 1),
      setPalette: (i) => applyPalette(i),
      palettes: PALETTES,
    };
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
