    // ===== Tuỳ chỉnh font chữ: font hệ thống / font tự thêm (lưu IndexedDB) + lựa chọn (localStorage) =====
    (function fontManager() {
      const LS = 'examBuilder_fonts_v1', DB = 'examBuilderFonts', ST = 'fonts';
      const ROLES = [
        { k: 'ui', t: 'Giao diện ứng dụng', d: 'Nút, menu, ô nhập, thanh công cụ', vars: ['--font-ui', '--font-display'], fb: "'Fira Sans','Be Vietnam Pro',sans-serif", s: 'PokéLab Studio · Trình soạn đề thi Tin học' },
        { k: 'doc', t: 'Nội dung đề thi', d: 'Chữ trong tờ đề thi và bản in PDF', vars: ['--font-doc'], fb: "'Source Serif 4','Noto Serif','Times New Roman',Times,serif", s: 'Có n viên pin mặt trời e₁, e₂, …, eₙ. Giúp Pikachu chọn đoạn con ≤ k có tổng năng lượng lớn nhất.' },
        { k: 'title', t: 'Tiêu đề đề thi', d: 'Tên đề, tiêu đề lớn trên tờ đề', vars: ['--font-title'], fb: "'Playfair Display','Source Serif 4','Times New Roman',serif", s: 'Pikachu Sạc Năng Lượng Phòng Lab' },
        { k: 'mono', t: 'Code / mã nguồn', d: 'Khung code, mã bài, tên tệp', vars: ['--font-mono'], fb: "'JetBrains Mono','Courier New',monospace", s: 'for (int i = 0; i < n; i++) cin >> e[i]; // PokéLab AC!' }
      ];
      const APP = ['Fira Sans', 'Be Vietnam Pro', 'Source Serif 4', 'Tinos', 'Montserrat', 'Playfair Display', 'JetBrains Mono', 'STIX Two Text', 'Baloo 2'];
      const COMMON = ['Arial', 'Arial Narrow', 'Times New Roman', 'Calibri', 'Cambria', 'Candara', 'Consolas', 'Constantia', 'Corbel', 'Courier New', 'Georgia', 'Segoe UI', 'Tahoma', 'Trebuchet MS', 'Verdana', 'Palatino Linotype', 'Book Antiqua', 'Bookman Old Style', 'Century Gothic', 'Garamond', 'Lucida Console', 'Comic Sans MS', 'Cascadia Code', 'Sitka Text', 'Nirmala UI', 'Helvetica', 'Helvetica Neue', 'Times', 'Courier', 'Menlo', 'Monaco', 'SF Pro Text', 'Roboto', 'Noto Sans', 'Noto Serif', 'Ubuntu', 'DejaVu Sans', 'DejaVu Serif', 'Liberation Sans', 'Liberation Serif'];
      const WN = { thin: 100, extralight: 200, ultralight: 200, light: 300, regular: 400, normal: 400, book: 400, medium: 500, semibold: 600, demibold: 600, bold: 700, extrabold: 800, ultrabold: 800, heavy: 800, black: 900 };
      let state = { sel: {}, css: {}, sys: [] };
      try { state = Object.assign(state, JSON.parse(localStorage.getItem(LS) || '{}')); } catch (e) { }
      let customs = [], sysList = [], faces = {}, root = null;
      const $ = (s, r) => (r || document).querySelector(s);
      const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
      const save = () => { try { localStorage.setItem(LS, JSON.stringify(state)); } catch (e) { } };

      // ---- IndexedDB ----
      const db = () => new Promise((ok, no) => {
        if (!window.indexedDB) return no(new Error('no idb'));
        const r = indexedDB.open(DB, 1);
        r.onupgradeneeded = () => r.result.createObjectStore(ST, { keyPath: 'id', autoIncrement: true });
        r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error);
      });
      const tx = (mode, fn) => db().then(d => new Promise((ok, no) => {
        const t = d.transaction(ST, mode), q = fn(t.objectStore(ST));
        t.oncomplete = () => ok(q && q.result); t.onerror = t.onabort = () => no(t.error);
      }));

      // ---- phát hiện font cài trong máy ----
      let cv = null; try { cv = document.createElement('canvas').getContext('2d'); } catch (e) { }
      const installed = n => { if (!cv) return true; return ['monospace', 'serif', 'sans-serif'].some(b => {
        cv.font = '72px ' + b; const w = cv.measureText('mmmmmmmmmmlliWWÀẮỆ').width;
        cv.font = '72px "' + n + '",' + b; return cv.measureText('mmmmmmmmmmlliWWÀẮỆ').width !== w;
      }); };
      sysList = COMMON.filter(installed);

      // ---- đọc tên file -> họ font / độ đậm / nghiêng ----
      function parseFile(name) {
        let b = name.replace(/\.[^.]+$/, '').replace(/[-_ ]*variablefont.*$/i, '').replace(/\[.*$/, '');
        const variable = /variable|\[.*wght/i.test(name);
        b = b.replace(/(extra|ultra|semi|demi)[-_ ]+/ig, '$1');
        const m = b.match(/[-_ ]*((thin|extralight|ultralight|light|regular|normal|book|medium|semibold|demibold|bold|extrabold|ultrabold|heavy|black|italic|oblique)[-_ ]*)+$/i);
        let fam = m && m.index > 0 ? b.slice(0, m.index) : b, sty = m && m.index > 0 ? m[0].toLowerCase() : '';
        let w = 400; const wm = sty.match(/extrabold|ultrabold|extralight|ultralight|semibold|demibold|thin|light|medium|bold|heavy|black/);
        if (wm) w = WN[wm[0]];
        fam = fam.replace(/[-_]+/g, ' ').replace(/([a-z])([A-Z])/g, '$1 $2').trim() || 'Font tuỳ chọn';
        return { family: fam, weight: variable ? '100 900' : String(w), style: /italic|oblique/.test(sty) ? 'italic' : 'normal' };
      }
      async function register(rec) {
        const ff = new FontFace(rec.family, rec.buf, { weight: rec.weight, style: rec.style });
        await ff.load(); document.fonts.add(ff); faces[rec.id] = ff;
      }

      // ---- áp dụng ----
      const val = (r, s) => s.t === 'default' ? null : '"' + s.n.replace(/"/g, '') + '",' + r.fb;
      function apply() {
        state.css = {};
        ROLES.forEach(r => {
          const s = state.sel[r.k], v = s && val(r, s);
          r.vars.forEach(x => { if (v) { document.documentElement.style.setProperty(x, v); state.css[x] = v; } else document.documentElement.style.removeProperty(x); });
        });
        save(); window.dispatchEvent(new Event('resize'));
      }

      // ---- giao diện ----
      const families = () => [...new Set(customs.map(c => c.family))].sort((a, b) => a.localeCompare(b));
      function options(r) {
        const cur = state.sel[r.k] || { t: 'default' }, selSys = Object.keys(state.sel).map(k => state.sel[k]).filter(s => s && s.t === 'sys').map(s => s.n);
        const all = [...new Set([...sysList, ...state.sys, ...selSys])].sort((a, b) => a.localeCompare(b));
        const o = (t, n, label) => `<option value="${t}:${esc(n)}"${cur.t === t && cur.n === n ? ' selected' : ''}>${esc(label || n)}</option>`;
        return `<option value="default"${cur.t === 'default' ? ' selected' : ''}>Mặc định của ứng dụng</option>`
          + (customs.length ? `<optgroup label="Font đã thêm">${families().map(n => o('custom', n)).join('')}</optgroup>` : '')
          + `<optgroup label="Có sẵn trong ứng dụng">${APP.map(n => o('app', n)).join('')}</optgroup>`
          + `<optgroup label="Font hệ thống (${all.length})">${all.map(n => o('sys', n)).join('')}</optgroup>`;
      }
      const msg = (t, c) => { const m = $('.fm-msg', root); m.textContent = t; m.className = 'fm-msg ' + (c || ''); };
      function render() {
        ROLES.forEach(r => {
          const sel = $('#fm-' + r.k, root); sel.innerHTML = options(r);
          const s = state.sel[r.k], p = $('#fmp-' + r.k, root), v = s && val(r, s);
          p.style.fontFamily = v || r.fb;
        });
        const ul = $('.fm-list', root);
        ul.innerHTML = customs.length ? customs.slice().sort((a, b) => a.family.localeCompare(b.family) || a.weight - b.weight).map(c =>
          `<li><b style="font-family:'${esc(c.family)}'">${esc(c.family)}</b><span>${esc(c.weight)}${c.style === 'italic' ? ' · nghiêng' : ''} · ${Math.max(1, Math.round(c.buf.byteLength / 1024))} KB</span><button type="button" data-del="${c.id}" title="Xoá font này">✕</button></li>`).join('')
          : '<li style="color:var(--v2-mute)">Chưa có font tự thêm.</li>';
      }
      async function addFiles(files) {
        let ok = 0;
        for (const f of files) {
          if (!/\.(ttf|otf|woff2?)$/i.test(f.name)) { msg('Chỉ hỗ trợ .ttf, .otf, .woff, .woff2 (bỏ qua: ' + f.name + ')', 'err'); continue; }
          if (f.size > 15 * 1048576) { msg(f.name + ' quá lớn (tối đa 15 MB).', 'err'); continue; }
          const rec = Object.assign(parseFile(f.name), { buf: await f.arrayBuffer(), file: f.name });
          try {
            await register(Object.assign({ id: 0 }, rec)); // kiểm tra file hợp lệ
            document.fonts.delete(faces[0]); delete faces[0];
            rec.id = await tx('readwrite', s => s.add(rec)); await register(rec); customs.push(rec); ok++;
          } catch (e) { msg('Không đọc được file font: ' + f.name, 'err'); }
        }
        if (ok) { msg('Đã thêm ' + ok + ' file font. Chọn font ở các ô phía trên để dùng.', 'ok'); if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => { }); }
        render();
      }
      function build() {
        const card = document.createElement('div'); card.className = 'v2-card fm-card'; card.id = 'fontCard';
        card.innerHTML = `<div class="v2-card-t"><i class="fa-solid fa-font"></i>Font chữ</div>`
          + ROLES.map(r => `<div class="fm-row"><label class="field-label" for="fm-${r.k}">${r.t}</label><p class="fm-hint">${r.d}</p><select id="fm-${r.k}"></select><div class="fm-prev" id="fmp-${r.k}">${esc(r.s)}</div></div>`).join('')
          + `<div class="fm-actions">
              <button type="button" class="chip-btn" id="fmAddFile"><i class="fa-solid fa-file-arrow-up"></i> Thêm font từ file</button>
              <button type="button" class="chip-btn" id="fmScan"><i class="fa-solid fa-magnifying-glass"></i> Quét font trong máy</button>
              <button type="button" class="chip-btn" id="fmReset"><i class="fa-solid fa-rotate-left"></i> Về mặc định</button>
              <input type="file" id="fmFile" accept=".ttf,.otf,.woff,.woff2" multiple class="hidden">
            </div>
            <div class="fm-add"><input type="text" id="fmName" class="field-input" placeholder="Hoặc nhập tên font đã cài (VD: Cambria)"><button type="button" class="chip-btn" id="fmNameBtn">Thêm</button></div>
            <p class="fm-hint" style="margin-top:.4rem">Tip: thêm nhiều file cùng họ (VD Roboto-Regular, Roboto-Bold, Roboto-Italic) để có đủ đậm/nghiêng. Font tự thêm lưu trong trình duyệt này, không nằm trong file .json của đề.</p>
            <ul class="fm-list"></ul><p class="fm-msg"></p>`;
        return card;
      }
      async function init() {
        const wm = $('#formPanel [data-panel="watermark"]'); if (!wm) return;
        root = build(); const h = $('.panel-heading', wm); wm.insertBefore(root, h || null);
        ROLES.forEach(r => $('#fm-' + r.k, root).addEventListener('change', e => {
          const v = e.target.value, i = v.indexOf(':');
          state.sel[r.k] = v === 'default' ? { t: 'default' } : { t: v.slice(0, i), n: v.slice(i + 1) };
          apply(); render();
        }));
        $('#fmAddFile', root).onclick = () => $('#fmFile', root).click();
        $('#fmFile', root).onchange = e => { addFiles([...e.target.files]); e.target.value = ''; };
        $('#fmReset', root).onclick = () => { state.sel = {}; apply(); render(); msg('Đã khôi phục font mặc định.', 'ok'); };
        $('#fmScan', root).onclick = async () => {
          if (!window.queryLocalFonts) return msg('Trình duyệt này chưa hỗ trợ quét font (dùng Chrome/Edge), hãy nhập tên font vào ô bên dưới.', 'err');
          try {
            const list = await window.queryLocalFonts();
            sysList = [...new Set(list.map(f => f.family))]; render(); msg('Đã quét được ' + sysList.length + ' họ font trong máy.', 'ok');
          } catch (e) { msg('Chưa được cấp quyền đọc font. Hãy cho phép khi trình duyệt hỏi.', 'err'); }
        };
        const addName = () => {
          const i = $('#fmName', root), n = i.value.trim().replace(/["']/g, ''); if (!n) return;
          if (!sysList.includes(n) && !state.sys.includes(n)) state.sys.push(n);
          msg(installed(n) ? 'Đã thêm "' + n + '" vào danh sách font hệ thống.' : 'Chưa phát hiện "' + n + '" trong máy này, vẫn lưu lại (máy khác có font sẽ hiển thị đúng).', installed(n) ? 'ok' : '');
          i.value = ''; save(); render();
        };
        $('#fmNameBtn', root).onclick = addName;
        $('#fmName', root).addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); addName(); } });
        $('.fm-list', root).addEventListener('click', async e => {
          const b = e.target.closest('[data-del]'); if (!b) return;
          const id = +b.dataset.del, c = customs.find(x => x.id === id); if (!c) return;
          if (!confirm('Xoá font "' + c.family + '" (' + c.weight + ')?')) return;
          await tx('readwrite', s => s.delete(id)).catch(() => { });
          if (faces[id]) { document.fonts.delete(faces[id]); delete faces[id]; }
          customs = customs.filter(x => x.id !== id);
          if (!customs.some(x => x.family === c.family)) { Object.keys(state.sel).forEach(k => { const s = state.sel[k]; if (s && s.t === 'custom' && s.n === c.family) state.sel[k] = { t: 'default' }; }); apply(); }
          render();
        });
        try {
          customs = await tx('readonly', s => s.getAll());
          await Promise.all(customs.map(c => register(c).catch(() => { })));
        } catch (e) { msg('Trình duyệt không cho lưu font tự thêm (IndexedDB bị chặn).', 'err'); }
        render();
      }
      window.__fontPicker = { groups() {
        const ok = n => !/[\]\[\n"'<>&;:{}\\*_=$]/.test(n);
        const used = Object.keys(state.sel).map(k => state.sel[k]).filter(x => x && x.t === 'sys').map(x => x.n);
        const sys = [...new Set([...sysList, ...state.sys, ...used])].sort((a, b) => a.localeCompare(b));
        return [['Font đã thêm', families()], ['Có sẵn trong ứng dụng', APP], ['Font hệ thống', sys]].map(([label, a]) => ({ label, items: a.filter(ok) })).filter(g => g.items.length);
      } };
      if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
    })();
