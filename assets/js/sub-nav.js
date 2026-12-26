    // ===== Thanh điều hướng nhỏ trong từng tab của bảng nhập: mỗi lần chỉ hiện 1 nhóm, đỡ phải cuộn =====
    (function subNav() {
      const KEY = 'examBuilder_subnav_v1';
      let saved = {}; try { saved = JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (e) { }
      const IC = {
        org: 'M4 20V6l8-3 8 3v14M9 20v-5h6v5M8 9h.01M12 9h.01M16 9h.01',
        pen: 'M4 20h4L19 9l-4-4L4 16zM13 7l4 4',
        text: 'M4 6h16M4 11h10M4 16h16',
        goal: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8z',
        io: 'M4 8h13m-4-4 4 4-4 4M20 16H7m4-4-4 4 4 4',
        shield: 'M12 3l7 3v5c0 5-3 8-7 10-4-2-7-5-7-10V6z',
        star: 'M12 4l2.5 5 5.5.8-4 3.9.9 5.5L12 16.6 7.1 19.2 8 13.7 4 9.8l5.5-.8z',
        note: 'M5 4h14v12l-4 4H5zM15 20v-4h4M8 9h8M8 13h4',
        bulb: 'M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.6.44.9 1.15.9 1.9V16h5.2v-.2c0-.75.3-1.46.9-1.9A6 6 0 0 0 12 3z',
        code: 'M8 8l-4 4 4 4M16 8l4 4-4 4M13.5 5l-3 14',
        type: 'M5 6V4h14v2M12 4v16M9 20h6',
        stamp: 'M9 14h6a3 3 0 1 0-6 0zM5 17h14v3H5zM12 11V8',
        print: 'M7 9V3h10v6M6 18H4a1 1 0 0 1-1-1v-6a1 1 0 0 1 1-1h16a1 1 0 0 1 1 1v6a1 1 0 0 1-1 1h-2M7 14h10v7H7z',
        table: 'M3 5h18v14H3zM3 10h18M9 10v9'
      };
      // [nhãn, icon, màu, [chỉ số các khối con]] — chỉ số tính theo các khối con trực tiếp của tab (không kể tiêu đề)
      const CFG = {
        body: [['Mô tả', 'text', '#EC4899', [0, 1]], ['Yêu cầu', 'goal', '#F97316', [2]], ['Vào / ra', 'io', '#2563EB', [3, 4]]]
      };
      function setup(panel, name, groups) {
        const kids = [...panel.children].filter(c => !c.classList.contains('panel-heading') && !c.classList.contains('sn-wrap'));
        groups = groups.map(g => ({ l: g[0], i: g[1], c: g[2], el: g[3].map(n => typeof n === 'number' ? kids[n] : n).filter(Boolean) })).filter(g => g.el.length);
        if (groups.length < 2) return;
        const wrap = document.createElement('div'); wrap.className = 'sn-wrap';
        const bar = document.createElement('div'); bar.className = 'sn-bar'; bar.setAttribute('role', 'tablist'); wrap.appendChild(bar);
        const btns = groups.map((g, n) => {
          const b = document.createElement('button'); b.type = 'button'; b.className = 'sn-btn'; b.setAttribute('role', 'tab');
          b.style.setProperty('--sn-c', g.c); b.title = g.l;
          b.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${IC[g.i]}"/></svg><span>${g.l}</span>`;
          b.onclick = () => show(n, true); bar.appendChild(b); return b;
        });
        function show(n, userClick) {
          groups.forEach((g, k) => { g.el.forEach(e => { e.setAttribute('data-sn-g', k); e.hidden = k !== n; }); btns[k].classList.toggle('on', k === n); btns[k].setAttribute('aria-selected', k === n); });
          saved[name] = n; try { localStorage.setItem(KEY, JSON.stringify(saved)); } catch (e) { }
          if (userClick) { const f = document.getElementById('formPanel'); if (f) f.scrollTop = 0; }
        }
        const first = panel.firstElementChild, afterHead = first && first.classList.contains('panel-heading') && name !== 'watermark';
        if (afterHead) first.after(wrap); else panel.prepend(wrap);
        show(Math.min(saved[name] || 0, groups.length - 1));
      }
      function init() {
        const fp = document.getElementById('formPanel'); if (!fp) return;
        Object.keys(CFG).forEach(k => { const p = fp.querySelector('[data-panel="' + k + '"]'); if (p) setup(p, k, CFG[k]); });
        const wm = fp.querySelector('[data-panel="watermark"]');
        if (wm) {
          const hdr = document.getElementById('printSettingsStash'), font = document.getElementById('fontCard');
          const g = id => document.getElementById(id);
          const head = wm.querySelector(':scope > .panel-heading'), rest = [...wm.children].filter(c => c !== hdr && c !== font && !c.classList.contains('sn-wrap') && c.id !== 'printDock' && c.id !== 'v2PageNum' && c.id !== 'v2FsCard');
          setup(wm, 'watermark', [['Đầu đề', 'org', '#0EA5E9', [hdr]], ['In ấn', 'print', '#7C3AED', [g('dkPick'), g('dkSol'), g('dkSetup'), g('v2PageNum')]],
            ['Thuần văn bản', 'text', '#EC4899', [g('dkPlain'), g('dkHf'), g('dkExp'), g('dkPts'), g('v2FsCard')]], ['Lời giải', 'bulb', '#7C3AED', [g('dkSolDoc')]],
            ['Tổng quan', 'table', '#2563EB', [g('dkFov')]], ['Font chữ', 'type', '#7C3AED', [font]], ['Watermark', 'stamp', '#0EA5E9', rest]]);
        }
        const bar = fp.querySelector('.poke-tabbar');
        const setTop = () => fp.style.setProperty('--sn-top', (bar ? bar.offsetHeight : 58) + 'px');
        setTop(); if (window.ResizeObserver && bar) new ResizeObserver(setTop).observe(bar);
      }
      if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
    })();
