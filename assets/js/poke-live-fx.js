/* =========================================================================
 * PokéLab Studio — Global Living Galactic FX Engine
 * Smooth continuous Pokémon palette cycling + 60fps starfield & meteors
 * Automatically pauses when tab is hidden or printing / Lite Mode active.
 * ========================================================================= */
(function () {
  'use strict';

  // Cohesive, eye-friendly studio elemental palettes (no jarring neon strobe!)
  const PALETTES = [
    { name: 'Lucario',   n1: '#38BDF8', n2: '#6366F1', n3: '#14B8A6' },
    { name: 'Dragonite', n1: '#F59E0B', n2: '#3B82F6', n3: '#38BDF8' },
    { name: 'Rayquaza',  n1: '#10B981', n2: '#0EA5E9', n3: '#818CF8' },
    { name: 'Umbreon',   n1: '#6366F1', n2: '#0EA5E9', n3: '#F59E0B' },
    { name: 'Sylveon',   n1: '#A855F7', n2: '#38BDF8', n3: '#EC4899' },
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
    // Gentle palette shift every 18s — ONLY on high graphics levels (>= 7) so eyes stay relaxed!
    setInterval(() => {
      const prof = window.PokeGfx ? window.PokeGfx.getProfile() : { enableCycle: false };
      if (prof.enableCycle && !document.hidden && !document.body.classList.contains('ui-lite-mode')) {
        applyPalette(pIdx + 1);
      }
    }, 18000);

    // Exact Thanks-Page ambient backdrop stack (pointer-events: none, hidden in @media print)
    const nebula = document.createElement('div');
    nebula.className = 'plfx-nebula no-print';
    nebula.setAttribute('aria-hidden', 'true');

    const floor = document.createElement('div');
    floor.className = 'plfx-floor no-print';
    floor.setAttribute('aria-hidden', 'true');

    const geoWrap = document.createElement('div');
    geoWrap.className = 'plfx-geo-wrap no-print';
    geoWrap.setAttribute('aria-hidden', 'true');
    geoWrap.innerHTML = `
      <svg class="plfx-geo" style="top:8%;left:1.5%;width:72px;--d:11s;--tx:24px;--ty:20px;--rt:60deg" viewBox="0 0 100 100">
        <polygon points="50,4 94,28 94,72 50,96 6,72 6,28"/>
        <polygon points="50,20 80,36 80,64 50,80 20,64 20,36" opacity=".75"/>
      </svg>
      <svg class="plfx-geo alt" style="top:10%;right:1.8%;width:66px;--d:9.5s;--tx:-22px;--ty:26px;--rt:-75deg" viewBox="0 0 100 100">
        <polygon points="50,6 94,50 50,94 6,50"/>
        <line x1="50" y1="6" x2="50" y2="94" opacity=".65"/>
        <line x1="6" y1="50" x2="94" y2="50" opacity=".65"/>
      </svg>
      <svg class="plfx-geo gold" style="top:44%;left:1%;width:54px;--d:13s;--tx:18px;--ty:-28px;--rt:90deg" viewBox="0 0 100 100">
        <polygon points="50,8 92,84 8,84"/>
        <circle cx="50" cy="58" r="14"/>
      </svg>
      <svg class="plfx-geo" style="top:48%;right:1.2%;width:62px;--d:12s;--tx:-18px;--ty:-24px;--rt:-60deg" viewBox="0 0 100 100">
        <circle cx="50" cy="50" r="38" stroke-dasharray="14 8"/>
        <circle cx="50" cy="50" r="18" stroke-dasharray="5 5"/>
        <line x1="50" y1="4" x2="50" y2="20"/><line x1="50" y1="80" x2="50" y2="96"/>
      </svg>
      <svg class="plfx-geo alt" style="bottom:10%;left:2%;width:76px;--d:14s;--tx:26px;--ty:-22px;--rt:48deg" viewBox="0 0 100 100">
        <polygon points="30,8 70,8 92,50 70,92 30,92 8,50"/>
        <circle cx="50" cy="50" r="22" stroke-dasharray="6 5"/>
      </svg>
      <svg class="plfx-geo gold" style="bottom:12%;right:2%;width:68px;--d:10.5s;--tx:-20px;--ty:-18px;--rt:-52deg" viewBox="0 0 100 100">
        <rect x="20" y="20" width="60" height="60"/>
        <rect x="20" y="20" width="60" height="60" transform="rotate(45 50 50)" opacity=".75"/>
      </svg>
      <svg class="plfx-geo" style="top:2%;left:26%;width:42px;--d:10s;--tx:32px;--ty:14px;--rt:120deg" viewBox="0 0 100 100">
        <polygon points="50,5 62,38 96,50 62,62 50,95 38,62 4,50 38,38"/>
      </svg>
      <svg class="plfx-geo alt" style="bottom:4%;right:28%;width:46px;--d:11.5s;--tx:-30px;--ty:-16px;--rt:-95deg" viewBox="0 0 100 100">
        <polygon points="50,5 62,38 96,50 62,62 50,95 38,62 4,50 38,38"/>
      </svg>`;

    // 3 Continuous Neon Marquee Ticker Ribbons split across Top / Middle / Bottom with opposing tilts
    const tickers = document.createElement('div');
    tickers.className = 'plfx-tickers no-print';
    tickers.setAttribute('aria-hidden', 'true');
    tickers.innerHTML = `
      <div class="plfx-tk-band" style="top:15%;--rot:-2.4deg;--tc:var(--plfx-2);--spd:30s">
        <div class="plfx-tk-track">POKELABSTUDIO.VERCEL.APP &nbsp;◆&nbsp; SOẠN ĐỀ THI TIN HỌC &nbsp;◆&nbsp; PDF BẢN MÀU 80% &amp; THUẦN ĐEN TRẮNG &nbsp;◆&nbsp; WORD .DOCX CHUẨN BẢNG &nbsp;◆&nbsp; POKELABSTUDIO.VERCEL.APP &nbsp;◆&nbsp; SOẠN ĐỀ THI TIN HỌC &nbsp;◆&nbsp; PDF BẢN MÀU 80% &amp; THUẦN ĐEN TRẮNG &nbsp;◆&nbsp; WORD .DOCX CHUẨN BẢNG &nbsp;◆&nbsp;</div>
      </div>
      <div class="plfx-tk-band rev" style="top:50%;--rot:2.2deg;--tc:var(--plfx-1);--spd:36s">
        <div class="plfx-tk-track">SINH TEST STUDIO &nbsp;◆&nbsp; 12 KHỐI KÉO THẢ &nbsp;◆&nbsp; ĐỦ C++ / PYTHON / JS &nbsp;◆&nbsp; STRESS ARENA ĐỐI CHIẾU &nbsp;◆&nbsp; AI SINH CUSTOM CHECKER &nbsp;◆&nbsp; SINH TEST STUDIO &nbsp;◆&nbsp; 12 KHỐI KÉO THẢ &nbsp;◆&nbsp; ĐỦ C++ / PYTHON / JS &nbsp;◆&nbsp; STRESS ARENA ĐỐI CHIẾU &nbsp;◆&nbsp; AI SINH CUSTOM CHECKER &nbsp;◆&nbsp;</div>
      </div>
      <div class="plfx-tk-band" style="bottom:13%;--rot:-1.8deg;--tc:var(--plfx-3);--spd:26s">
        <div class="plfx-tk-track">CHÚC TẤT CẢ THÍ SINH AC XANH RỰC &nbsp;◆&nbsp; POKÉLAB STUDIO &nbsp;◆&nbsp; CEO_DRAGONITE &amp; CEOWORLDMASTER &nbsp;◆&nbsp; XUẤT TRỌN GÓI 3 THƯ MỤC .ZIP &nbsp;◆&nbsp; CHÚC TẤT CẢ THÍ SINH AC XANH RỰC &nbsp;◆&nbsp; POKÉLAB STUDIO &nbsp;◆&nbsp; CEO_DRAGONITE &amp; CEOWORLDMASTER &nbsp;◆&nbsp; XUẤT TRỌN GÓI 3 THƯ MỤC .ZIP &nbsp;◆&nbsp;</div>
      </div>`;

    const rail = document.createElement('div');
    rail.className = 'plfx-top-rail no-print';
    rail.setAttribute('aria-hidden', 'true');

    const canvas = document.createElement('canvas');
    canvas.id = 'plfxCanvas';
    canvas.className = 'no-print';
    canvas.setAttribute('aria-hidden', 'true');

    const meteorCanvas = document.createElement('canvas');
    meteorCanvas.id = 'plfxMeteorCanvas';
    meteorCanvas.className = 'no-print';
    meteorCanvas.setAttribute('aria-hidden', 'true');

    // Insert all ambient FX layers at the very start of <body> so every UI block sits above them
    const first = document.body.firstChild;
    document.body.insertBefore(canvas, first);
    document.body.insertBefore(nebula, first);
    document.body.insertBefore(floor, first);
    document.body.insertBefore(tickers, first);
    document.body.insertBefore(geoWrap, first);
    document.body.insertBefore(meteorCanvas, first);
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
      if (window.PokeGfx && window.PokeGfx.getProfile().level < 7) return;
      for (let i = 0; i < 10; i++) {
        const el = document.createElement('span');
        el.className = 'plfx-shard no-print';
        const sz = 4 + Math.random() * 4;
        const a = (Math.PI * 2 * i) / 10 + (Math.random() - 0.5) * 0.3;
        const dist = 34 + Math.random() * 68;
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

    // Lightweight 60fps starfield + constellation + FOREGROUND shooting stars & falling neon sparkles
    const ctx = canvas.getContext('2d');
    const mctx = meteorCanvas.getContext('2d');
    if (!ctx || !mctx) return;
    let W = 0, H = 0;
    const resize = () => {
      W = canvas.width = meteorCanvas.width = window.innerWidth;
      H = canvas.height = meteorCanvas.height = window.innerHeight;
    };
    resize();
    window.addEventListener('resize', resize);

    const stars = Array.from({ length: 145 }, (_, i) => ({
      x: Math.random(),
      y: Math.random(),
      r: i < 18 ? 1.8 + Math.random() * 1.5 : 0.7 + Math.random() * 1.3,
      hero: i < 18,
      a: Math.random() * Math.PI * 2,
      s: 0.015 + Math.random() * 0.032,
      vy: 0.00004 + Math.random() * 0.00012,
    }));
    const falling = Array.from({ length: 28 }, () => ({
      x: Math.random(),
      y: Math.random(),
      r: 1.1 + Math.random() * 1.9,
      vy: 0.001 + Math.random() * 0.0022,
      vx: (Math.random() - 0.5) * 0.0005,
      a: 0.4 + Math.random() * 0.6,
      ci: Math.floor(Math.random() * 3),
    }));
    const meteors = [];
    let tick = 0;
    let rafId = 0;

    function drawCrossStar(c2, x, y, r, color, alpha) {
      c2.save();
      c2.globalAlpha = alpha;
      c2.fillStyle = color;
      c2.beginPath(); c2.arc(x, y, r * 0.65, 0, Math.PI * 2); c2.fill();
      c2.strokeStyle = color; c2.lineWidth = 1.2;
      c2.beginPath();
      c2.moveTo(x - r * 3.2, y); c2.lineTo(x + r * 3.2, y);
      c2.moveTo(x, y - r * 3.2); c2.lineTo(x, y + r * 3.2);
      c2.stroke();
      c2.restore();
    }

    let lastFrameAt = 0;
    function frame(now) {
      const prof = window.PokeGfx ? window.PokeGfx.getProfile() : {
        enableCanvas: true, fpsCap: 45, starRatio: 0.8,
        enableConstellations: true, enableFalling: true, enableMeteors: true,
      };
      if (!prof.enableCanvas || document.hidden || document.body.classList.contains('ui-lite-mode')) {
        ctx.clearRect(0, 0, W, H);
        mctx.clearRect(0, 0, W, H);
        rafId = 0;
        return;
      }
      const minGap = 1000 / Math.max(15, prof.fpsCap || 30);
      if (now && now - lastFrameAt < minGap) {
        rafId = requestAnimationFrame(frame);
        return;
      }
      lastFrameAt = now || performance.now();

      ctx.clearRect(0, 0, W, H);
      mctx.clearRect(0, 0, W, H);
      const dark = root.dataset.theme === 'dark';
      const p = PALETTES[pIdx];
      const cols = [p.n1, p.n2, p.n3];

      // Backdrop constellation lines (no Math.hypot, only on high gfx levels!)
      const activeStarCount = Math.max(12, Math.floor(stars.length * (prof.starRatio || 1)));
      if (prof.enableConstellations) {
        const hCount = Math.min(16, activeStarCount);
        const maxD2 = 220 * 220;
        ctx.lineWidth = 0.8;
        ctx.strokeStyle = dark ? p.n2 : p.n1;
        for (let i = 0; i < hCount; i++) {
          const sx = stars[i].x * W, sy = stars[i].y * H;
          for (let j = i + 1; j < hCount; j++) {
            const dx = sx - stars[j].x * W, dy = sy - stars[j].y * H;
            const d2 = dx * dx + dy * dy;
            if (d2 < maxD2) {
              ctx.globalAlpha = (1 - Math.sqrt(d2) / 220) * (dark ? 0.2 : 0.14);
              ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(stars[j].x * W, stars[j].y * H); ctx.stroke();
            }
          }
        }
        ctx.globalAlpha = 1;
      }

      for (let i = 0; i < activeStarCount; i++) {
        const s = stars[i];
        s.a += s.s;
        s.y = (s.y + s.vy) % 1;
        const x = s.x * W, y = s.y * H;
        const al = (dark ? 0.3 : 0.16) + Math.abs(Math.sin(s.a)) * (dark ? 0.65 : 0.35);
        if (s.hero) drawCrossStar(ctx, x, y, s.r, dark ? '#FFFFFF' : p.n2, al);
        else {
          ctx.fillStyle = dark ? '#FFFFFF' : p.n2;
          ctx.globalAlpha = al;
          ctx.beginPath(); ctx.arc(x, y, s.r, 0, Math.PI * 2); ctx.fill();
        }
      }
      ctx.globalAlpha = 1;

      // Foreground drifting neon stardust / falling cross-stars
      if (prof.enableFalling) {
        const fallCount = Math.max(8, Math.floor(falling.length * (prof.starRatio || 1)));
        for (let i = 0; i < fallCount; i++) {
          const f = falling[i];
          f.y += f.vy; f.x += f.vx;
          if (f.y > 1.04) { f.y = -0.04; f.x = Math.random(); }
          if (f.x < 0) f.x = 1; if (f.x > 1) f.x = 0;
          drawCrossStar(mctx, f.x * W, f.y * H, f.r, cols[f.ci], dark ? f.a * 0.72 : f.a * 0.45);
        }
      }

      // Shooting stars — fast layered stroke glow (NO expensive shadowBlur!)
      if (prof.enableMeteors) {
        const maxM = prof.level >= 9 ? 8 : 4;
        if (++tick % (prof.level >= 9 ? 20 : 32) === 0 && meteors.length < maxM) {
          meteors.push({
            x: Math.random() * W * 1.05,
            y: -15 - Math.random() * 40,
            vx: -(6 + Math.random() * 5.5) * (Math.random() > 0.35 ? -1 : 1),
            vy: 5.5 + Math.random() * 4.5,
            life: 1,
            col: cols[Math.floor(Math.random() * cols.length)],
          });
        }
        for (let i = meteors.length - 1; i >= 0; i--) {
          const m = meteors[i];
          const tx = m.x - m.vx * 18, ty = m.y - m.vy * 18;
          const g = mctx.createLinearGradient(m.x, m.y, tx, ty);
          g.addColorStop(0, '#FFFFFF');
          g.addColorStop(0.28, m.col);
          g.addColorStop(1, 'rgba(255,255,255,0)');
          mctx.globalAlpha = Math.max(0, m.life * 0.32);
          mctx.strokeStyle = m.col;
          mctx.lineWidth = 7;
          mctx.beginPath(); mctx.moveTo(m.x, m.y); mctx.lineTo(tx, ty); mctx.stroke();
          mctx.globalAlpha = Math.max(0, m.life);
          mctx.strokeStyle = g;
          mctx.lineWidth = 2.6;
          mctx.beginPath(); mctx.moveTo(m.x, m.y); mctx.lineTo(tx, ty); mctx.stroke();
          mctx.fillStyle = '#FFFFFF';
          mctx.beginPath(); mctx.arc(m.x, m.y, 2.2, 0, Math.PI * 2); mctx.fill();
          mctx.globalAlpha = 1;
          m.x += m.vx; m.y += m.vy; m.life -= 0.018;
          if (m.life <= 0 || m.y > H + 80 || m.x < -120 || m.x > W + 120) meteors.splice(i, 1);
        }
      } else if (meteors.length) {
        meteors.length = 0;
      }
      rafId = requestAnimationFrame(frame);
    }

    const start = () => {
      const prof = window.PokeGfx ? window.PokeGfx.getProfile() : { enableCanvas: true };
      if (!prof.enableCanvas) {
        ctx.clearRect(0, 0, W, H);
        mctx.clearRect(0, 0, W, H);
        return;
      }
      if (!rafId) rafId = requestAnimationFrame(frame);
    };
    document.addEventListener('visibilitychange', () => { if (!document.hidden) start(); });
    start();

    window.PokeLiveFX = {
      nextPalette: () => applyPalette(pIdx + 1),
      setPalette: (i) => applyPalette(i),
      applyGfx: () => {
        if (window.PokeGfx && !window.PokeGfx.getProfile().enableCanvas) {
          if (rafId) { cancelAnimationFrame(rafId); rafId = 0; }
          ctx.clearRect(0, 0, W, H);
          mctx.clearRect(0, 0, W, H);
        } else {
          start();
        }
      },
      palettes: PALETTES,
    };
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
