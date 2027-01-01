    (function () {
      // ---------- Pokémon-style prompt windows (thay window.alert/confirm/prompt) ----------
      // Danh sách Pokémon "id sẵn" kèm tên, rải đều nhiều thế hệ — mỗi lần bật popup sẽ có
      // 1 bạn Pokémon ngẫu nhiên "xuất hiện" (ảnh + tên) cho sinh động, giống màn hình gặp
      // Pokémon hoang dã trong game.
      const POKEWIN_POKEMON = [
        { id: 1, name: 'Bulbasaur' }, { id: 4, name: 'Charmander' }, { id: 6, name: 'Charizard' }, { id: 7, name: 'Squirtle' },
        { id: 9, name: 'Blastoise' }, { id: 25, name: 'Pikachu' }, { id: 26, name: 'Raichu' }, { id: 39, name: 'Jigglypuff' },
        { id: 52, name: 'Meowth' }, { id: 54, name: 'Psyduck' }, { id: 58, name: 'Growlithe' }, { id: 63, name: 'Abra' },
        { id: 66, name: 'Machop' }, { id: 74, name: 'Geodude' }, { id: 77, name: 'Ponyta' }, { id: 79, name: 'Slowpoke' },
        { id: 81, name: 'Magnemite' }, { id: 92, name: 'Gastly' }, { id: 94, name: 'Gengar' }, { id: 95, name: 'Onix' },
        { id: 104, name: 'Cubone' }, { id: 113, name: 'Chansey' }, { id: 115, name: 'Kangaskhan' }, { id: 122, name: 'Mr. Mime' },
        { id: 129, name: 'Magikarp' }, { id: 130, name: 'Gyarados' }, { id: 131, name: 'Lapras' }, { id: 133, name: 'Eevee' },
        { id: 143, name: 'Snorlax' }, { id: 144, name: 'Articuno' }, { id: 145, name: 'Zapdos' }, { id: 146, name: 'Moltres' },
        { id: 149, name: 'Dragonite' }, { id: 150, name: 'Mewtwo' }, { id: 151, name: 'Mew' },
        { id: 152, name: 'Chikorita' }, { id: 155, name: 'Cyndaquil' }, { id: 158, name: 'Totodile' }, { id: 172, name: 'Pichu' },
        { id: 175, name: 'Togepi' }, { id: 196, name: 'Espeon' }, { id: 197, name: 'Umbreon' }, { id: 243, name: 'Raikou' },
        { id: 245, name: 'Suicune' }, { id: 249, name: 'Lugia' }, { id: 250, name: 'Ho-Oh' },
        { id: 252, name: 'Treecko' }, { id: 255, name: 'Torchic' }, { id: 258, name: 'Mudkip' }, { id: 280, name: 'Ralts' },
        { id: 282, name: 'Gardevoir' }, { id: 302, name: 'Sableye' }, { id: 359, name: 'Absol' }, { id: 380, name: 'Latias' },
        { id: 381, name: 'Latios' }, { id: 384, name: 'Rayquaza' },
        { id: 387, name: 'Turtwig' }, { id: 390, name: 'Chimchar' }, { id: 393, name: 'Piplup' }, { id: 448, name: 'Lucario' },
        { id: 470, name: 'Leafeon' }, { id: 471, name: 'Glaceon' }, { id: 487, name: 'Giratina' }, { id: 491, name: 'Darkrai' },
        { id: 494, name: 'Victini' }, { id: 495, name: 'Snivy' }, { id: 498, name: 'Tepig' }, { id: 501, name: 'Oshawott' },
        { id: 570, name: 'Zorua' }, { id: 571, name: 'Zoroark' }, { id: 658, name: 'Greninja' }, { id: 700, name: 'Sylveon' },
        { id: 722, name: 'Rowlet' }, { id: 725, name: 'Litten' }, { id: 728, name: 'Popplio' }, { id: 778, name: 'Mimikyu' },
        { id: 809, name: 'Melmetal' }, { id: 810, name: 'Grookey' }, { id: 813, name: 'Scorbunny' }, { id: 816, name: 'Sobble' },
        { id: 888, name: 'Zacian' }, { id: 890, name: 'Eternatus' }, { id: 906, name: 'Sprigatito' }, { id: 909, name: 'Fuecoco' },
        { id: 912, name: 'Quaxly' }
      ];
      function pokewinRandomPokemon() {
        return POKEWIN_POKEMON[Math.floor(Math.random() * POKEWIN_POKEMON.length)];
      }
      function pokewinSpriteURL(id) {
        return `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/${id}.png`;
      }
      function pokewinBuild({ flavor, message, showInput, inputValue, okText, cancelText, showCancel, danger }) {
        const poke = pokewinRandomPokemon();
        const overlay = document.createElement('div');
        overlay.className = 'pokewin-overlay';
        overlay.innerHTML = `
      <div class="pokewin-dialogue-box" role="dialog" aria-modal="true">
        <div class="pokewin-art">
          <span class="pokewin-art-glow"></span>
          <span class="pokewin-ball-badge"><span class="pokewin-ball"></span></span>
          <img src="${pokewinSpriteURL(poke.id)}" alt="${poke.name}" onerror="this.style.display='none'">
        </div>
        <div class="pokewin-dialogue-inner">
          <div class="pokewin-head">
            <div class="pokewin-flavor">${flavor}</div>
            <div class="pokewin-flavor-poke">${poke.name} xuất hiện!</div>
          </div>
          <div class="pokewin-msg"></div>
          ${showInput ? '<input type="text" class="pokewin-input">' : ''}
          <div class="pokewin-footer">
            ${showCancel ? `<button type="button" class="pokewin-btn pokewin-btn-ghost" data-act="cancel">${cancelText}</button>` : ''}
            <button type="button" class="pokewin-btn pokewin-btn-primary${danger ? ' pokewin-btn-danger' : ''}" data-act="ok">${okText}</button>
          </div>
        </div>
      </div>`;
        // set message qua textContent để tránh lỗi HTML injection từ nội dung động
        overlay.querySelector('.pokewin-msg').textContent = message;
        const input = overlay.querySelector('.pokewin-input');
        if (input) input.value = inputValue != null ? inputValue : '';
        document.body.appendChild(overlay);
        return { overlay, input };
      }
      function pokewinShow(opts) {
        return new Promise(resolve => {
          const { overlay, input } = pokewinBuild(opts);
          function close(result) {
            overlay.remove();
            document.removeEventListener('keydown', onKey);
            resolve(result);
          }
          function onKey(e) {
            if (e.key === 'Escape') close(opts.showInput ? null : false);
            if (e.key === 'Enter') { e.preventDefault(); okBtn.click(); }
          }
          const okBtn = overlay.querySelector('[data-act="ok"]');
          const cancelBtn = overlay.querySelector('[data-act="cancel"]');
          okBtn.addEventListener('click', () => {
            if (opts.showInput) close(input.value);
            else close(true);
          });
          if (cancelBtn) cancelBtn.addEventListener('click', () => close(opts.showInput ? null : false));
          document.addEventListener('keydown', onKey);
          // logic hơn: hành động nguy hiểm (xoá...) thì focus mặc định vào nút Huỷ cho an toàn,
          // còn lại (prompt) thì focus vào ô nhập, alert thường thì focus nút OK.
          if (input) { input.focus(); input.select(); }
          else if (opts.danger && cancelBtn) { cancelBtn.focus(); }
          else { okBtn.focus(); }
        });
      }
      window.pokeAlert = (message) => pokewinShow({
        flavor: 'Thông báo',
        message: String(message), okText: 'OK', showCancel: false
      });
      // options: { okText, cancelText, danger } — cho phép tuỳ biến để hành động (nhất là xoá) rõ nghĩa hơn
      window.pokeConfirm = (message, options) => {
        const o = options || {};
        return pokewinShow({
          flavor: o.danger ? 'Xác nhận xoá' : 'Xác nhận',
          message: String(message),
          okText: o.okText || 'Đồng ý', cancelText: o.cancelText || 'Huỷ',
          showCancel: true, danger: !!o.danger
        });
      };
      window.pokePrompt = (message, defaultValue) => pokewinShow({
        flavor: 'Nhập thông tin',
        message: String(message), showInput: true, inputValue: defaultValue,
        okText: 'OK', cancelText: 'Huỷ', showCancel: true
      });
    })();
    (function () {
      // ---------- tiêu đề file khi in / xuất PDF: tự đổi theo tên bài đang nhập ----------
      const DEFAULT_DOC_TITLE = document.title;

      // =====================================================================
      // NGÔN NGỮ BẢN IN (Tiếng Việt / English) + CHẾ ĐỘ NHẬP/XUẤT (tệp .INP/.OUT  hoặc  stdin/stdout)
      // Lưu ở localStorage, dùng chung cho mọi kiểu in (bài đang mở, in gộp, đáp án, đề thuần văn bản).
      // Chỉ dịch các chữ MẶC ĐỊNH của công cụ; nội dung do người soạn tự nhập giữ nguyên.
      // =====================================================================
      const PRINT_OPT_KEY = 'techai_print_opts_v1';
      function getPrintOpts() {
        let o = {};
        try { o = JSON.parse(localStorage.getItem(PRINT_OPT_KEY) || '{}') || {}; } catch (e) { o = {}; }
        const lang = (o.lang === 'en' || o.lang === 'bi') ? o.lang : 'vi';
        return { lang, io: o.io === 'std' ? 'std' : 'file' };
      }
      function setPrintOpts(p) {
        const c = Object.assign(getPrintOpts(), p);
        try { localStorage.setItem(PRINT_OPT_KEY, JSON.stringify(c)); } catch (e) { /* bỏ qua */ }
      }
      // Sync exam language + auto-translate whenever the top-nav VI / EN button is toggled!
      window.addEventListener('pokelab:ui-lang', (e) => {
        const next = e && e.detail && e.detail.lang === 'en' ? 'en' : 'vi';
        setPrintOpts({ lang: next });
        document.querySelectorAll(`.po-seg[data-po="lang"] input[value="${next}"]`).forEach((inp) => { inp.checked = true; });
        try { if (typeof renderPreview === 'function') renderPreview(); } catch (_) { }
        if (document.body.classList.contains('v2-plain-view') && typeof window.__redrawPlainNow === 'function') {
          try { window.__redrawPlainNow(); } catch (_) { }
        }
        if (next === 'en' && typeof window.__ensureExamTranslation === 'function') {
          window.__ensureExamTranslation('en', false);
        }
      });
      // Auto-run translation once on load if exam print mode was previously left on English / Bilingual
      window.addEventListener('load', () => {
        setTimeout(() => {
          const cur = getPrintOpts().lang;
          if ((cur === 'en' || cur === 'bi') && typeof window.__ensureExamTranslation === 'function') {
            window.__ensureExamTranslation(cur, false);
          }
        }, 450);
      });
      function isEn() { return getPrintOpts().lang === 'en'; }
      function isBi() { return getPrintOpts().lang === 'bi'; }
      function isStd() { return getPrintOpts().io === 'std'; }
      const pl1 = (n, one, many) => (n === 1 ? one : many);
      const I18N = {
        overviewTitle: ['Tổng quan đề thi', 'Exam Overview'],
        examPages: [(p, n) => `Đề thi gồm ${p} trang, ${n} bài`, (p, n, pn, nn) => `This exam has ${p} ${pl1(pn, 'page', 'pages')}, ${n} ${pl1(nn, 'problem', 'problems')}`],
        plainPages: [(p, n) => `Đề có ${p} trang, gồm ${n} bài`, (p, n, pn, nn) => `The exam has ${p} ${pl1(pn, 'page', 'pages')} and ${n} ${pl1(nn, 'problem', 'problems')}`],
        subject: ['Môn', 'Subject'],
        time: ['Thời gian', 'Time'],
        examDay: ['Ngày thi', 'Exam day'],
        problemCount: ['Số bài', 'Problems'],
        nProblems: [n => `${n} bài`, n => `${n} ${pl1(n, 'problem', 'problems')}`],
        generalNotes: ['Ghi chú chung', 'General notes'],
        problemCode: ['Mã bài', 'Problem code'],
        programFile: ['Tệp chương trình', 'Program file'],
        timeLimit: ['Thời gian', 'Time limit'],
        memLimit: ['Bộ nhớ', 'Memory limit'],
        statement: ['Mô tả bài toán', 'Problem statement'],
        task: ['Yêu cầu', 'Task'],
        constraints: ['Ràng buộc', 'Constraints'],
        gconstraints: ['Ràng buộc chung', 'General constraints'],
        subtaskWord: ['Subtask', 'Subtasks'],
        scoring: ['Bảng chấm điểm', 'Scoring'],
        totalPts: ['Tổng điểm', 'Total points'],
        samples: ['Input / Output mẫu', 'Sample Input / Output'],
        explanation: ['Giải thích', 'Explanation'],
        moreExplanation: ['Giải thích thêm', 'Additional explanation'],
        note: ['Ghi chú', 'Note'],
        solution: ['Hướng dẫn giải & Code mẫu', 'Solution & Sample Code'],
        problemOf: [(k, t) => `Bài ${k}/${t}`, (k, t) => `Problem ${k}/${t}`],
        problemWord: ['Bài', 'Problem'],
        page: ['Trang', 'Page'],
        inFileLine: [c => `Dữ liệu vào lấy từ tệp ${c}.INP`, c => `Input is read from file ${c}.INP`],
        outFileLine: [c => `Kết quả ghi ra tệp ${c}.OUT`, c => `Output is written to file ${c}.OUT`],
        inStdLine: ['Dữ liệu vào được đọc từ thiết bị nhập chuẩn (stdin)', 'Input is read from standard input (stdin)'],
        outStdLine: ['Kết quả được ghi ra thiết bị xuất chuẩn (stdout)', 'Output is written to standard output (stdout)'],
        // ---- đề thuần văn bản ----
        progName: ['Tên chương trình', 'Program name'],
        inCol: ['Dữ liệu vào', 'Input'],
        outCol: ['Kết quả', 'Output'],
        plainTimeLimit: ['Giới hạn thời gian', 'Time limit'],
        plainMemLimit: ['Giới hạn bộ nhớ', 'Memory limit'],
        reqRun: ['Yêu cầu:', 'Task:'],
        dataRun: ['Dữ liệu:', 'Input:'],
        resultRun: ['Kết quả:', 'Output:'],
        plainInFile: [b => `Vào từ tệp văn bản <tt>${b}.INP</tt>:`, b => `Read from the text file <tt>${b}.INP</tt>:`],
        plainInStd: ['Đọc từ thiết bị nhập chuẩn (<tt>stdin</tt>):', 'Read from standard input (<tt>stdin</tt>):'],
        plainOutFile: [b => `Ghi ra tệp văn bản <tt>${b}.OUT</tt>`, b => `Write to the text file <tt>${b}.OUT</tt>`],
        plainOutStd: ['Ghi ra thiết bị xuất chuẩn (<tt>stdout</tt>)', 'Write to standard output (<tt>stdout</tt>)'],
        example: ['Ví dụ', 'Example'],
        exampleN: [i => `Ví dụ ${i}.`, i => `Example ${i}.`],
        explRun: ['Giải thích:', 'Explanation:'],
        noteRun: ['Ghi chú:', 'Note:'],
        points: ['Điểm', 'Points'],
        ptsOf: [t => `${t} điểm`, t => `${t} ${/^1([.,]0+)?$/.test(t) ? 'point' : 'points'}`],
        numCol: ['Bài', 'No.'],
        titleCol: ['Tên bài', 'Title'],
        programCol: ['Chương trình', 'Program']
      };
      function T(key, ...a) {
        const v = I18N[key];
        if (!v) return key;
        const x = v[isEn() ? 1 : 0];
        const txt = typeof x === 'function' ? x(...a) : x;
        if (isBi() && !a.length) {
          const enTxt = typeof v[1] === 'function' ? '' : v[1];
          const biKeys = new Set(['statement', 'task', 'constraints', 'gconstraints', 'scoring', 'samples', 'explanation', 'note', 'solution', 'overviewTitle']);
          if (biKeys.has(key) && enTxt && enTxt !== txt) return `${txt} / ${enTxt}`;
        }
        return txt;
      }
      // dịch các GIÁ TRỊ MẶC ĐỊNH tiếng Việt của đầu đề / bảng điểm khi in tiếng Anh (chỉ khớp đúng mẫu; chữ tự gõ giữ nguyên)
      const TR_EXACT = {
        'bộ giáo dục và đào tạo': 'Ministry of Education and Training',
        'sở giáo dục và đào tạo': 'Department of Education and Training',
        'đề thi chính thức': 'Official Examination',
        'đề thi thử': 'Mock Examination',
        'kỳ thi chọn học sinh giỏi quốc gia': 'National Contest for Gifted Students',
        'kỳ thi chọn học sinh giỏi quốc gia trung học phổ thông': 'National High School Contest for Gifted Students',
        'kỳ thi chọn học sinh giỏi tỉnh': 'Provincial Contest for Gifted Students',
        'tin học': 'Informatics',
        'không kể thời gian giao đề': 'excluding time for paper distribution',
        'clb techaifriends — vòng loại online': 'TechAIFriends Club — Online Qualifying Round',
        'pokélab studio — vòng tuyển chọn huấn luyện viên': 'PokéLab Studio — Trainer Selection Round',
        'tổng quan đề thi': 'Exam Overview',
        'tổng quan đề thi tự do': 'Exam Overview',
        'bảng chấm điểm': 'Scoring',
        'ràng buộc': 'Constraints',
        'ràng buộc chung': 'General constraints',
        'tổng điểm': 'Total points',
        'điều kiện': 'Condition',
        'điểm': 'Points',
        'số test': 'Tests',
        'khoảng giá trị': 'Value range',
        'ngày thi': 'Exam day',
        'ngày thi thứ nhất': 'Day 1', 'ngày thi thứ hai': 'Day 2', 'ngày thi thứ ba': 'Day 3', 'ngày thi thứ tư': 'Day 4'
      };
      function trVal(str) {
        str = String(str == null ? '' : str);
        if (!isEn() || !str.trim()) return str;
        const key = str.trim().toLowerCase();
        if (Object.prototype.hasOwnProperty.call(TR_EXACT, key)) {
          const v = TR_EXACT[key], t = str.trim();
          return (t === t.toUpperCase() && t !== t.toLowerCase()) ? v.toUpperCase() : v;
        }
        const num = n => parseFloat(String(n).replace(',', '.'));
        return str
          .replace(/(\d+(?:[.,]\d+)?)\s*giây/gi, (m, n) => n + pl1(num(n), ' second', ' seconds'))
          .replace(/(\d+(?:[.,]\d+)?)\s*phút/gi, (m, n) => n + pl1(num(n), ' minute', ' minutes'))
          .replace(/(\d+(?:[.,]\d+)?)\s*giờ/gi, (m, n) => n + pl1(num(n), ' hour', ' hours'))
          .replace(/\bmỗi test\b/gi, 'per test')
          .replace(/(\d+(?:[.,]\d+)?)\s*điểm/gi, (m, n) => n + pl1(num(n), ' point', ' points'))
          .replace(/^TRUNG HỌC PHỔ THÔNG NĂM HỌC\s*(.+)$/i, (m, y) => 'HIGH SCHOOL, SCHOOL YEAR ' + y);
      }
      // chữ cố định trên tờ đề (có data-i18n) -> đổi theo ngôn ngữ
      function applySheetI18n() {
        document.querySelectorAll('#printSheet [data-i18n]').forEach(el => {
          el.textContent = T(el.getAttribute('data-i18n')) + (el.getAttribute('data-suffix') || '');
        });
      }
      function sanitizeFileTitle(str, fallback) {
        let s = (str || '').trim();
        if (!s) s = fallback || DEFAULT_DOC_TITLE;
        // bỏ các ký tự không hợp lệ trong tên file (Windows/macOS) và rút gọn khoảng trắng thừa
        s = s.replace(/[\\/:*?"<>|]/g, '').replace(/\s+/g, ' ').trim();
        return s || DEFAULT_DOC_TITLE;
      }

      // ---------- clone mascot logo into slots (used on the printed exam letterhead only —
      // the topbar now shows its own inline Pokéball icon instead) ----------
      const tpl = document.getElementById('tpl-logo');
      document.getElementById('header-logo-slot').appendChild(tpl.content.cloneNode(true));

      // ---------- dropdown "Nhập đề" (gom Đề mẫu / Nhập từ text / Mở .json) ----------
      (function () {
        const dd = document.getElementById('importDropdown');
        const toggle = document.getElementById('importDropdownToggle');
        const menu = document.getElementById('importDropdownMenu');
        if (!dd || !toggle || !menu) return;
        function openDD() { dd.classList.add('open'); }
        function closeDD() { dd.classList.remove('open'); }
        toggle.addEventListener('click', e => {
          e.stopPropagation();
          dd.classList.contains('open') ? closeDD() : openDD();
        });
        // đóng dropdown ngay sau khi bấm 1 mục bên trong (hành động thật đã có listener riêng ở nơi khác)
        menu.querySelectorAll('.hdr-dropdown-item').forEach(item => {
          item.addEventListener('click', () => closeDD());
        });
        document.addEventListener('click', e => { if (!dd.contains(e.target)) closeDD(); });
        document.addEventListener('keydown', e => { if (e.key === 'Escape') closeDD(); });
      })();

      // ---------- tabs ----------
      const tabs = document.querySelectorAll('.section-tab');
      function setSectionColor(tabEl) {
        const color = tabEl.style.getPropertyValue('--tab-color') || '#94A3B8';
        const panel = document.getElementById('formPanel');
        if (panel) panel.style.setProperty('--section-color', color);
      }
      tabs.forEach(t => {
        t.addEventListener('click', () => {
          tabs.forEach(x => x.classList.remove('active'));
          t.classList.add('active');
          document.querySelectorAll('[data-panel]').forEach(p => p.classList.add('hidden'));
          document.querySelector(`[data-panel="${t.dataset.tab}"]`).classList.remove('hidden');
          setSectionColor(t);
        });
      });
      { const activeTab = document.querySelector('.section-tab.active'); if (activeTab) setSectionColor(activeTab); }

      // ---------- text insertion helpers ----------
      function insertAtCursor(el, text, selectInsertedFrom, selectInsertedTo) {
        if (el._commitUndoPoint) el._commitUndoPoint();
        const start = el.selectionStart ?? el.value.length;
        const end = el.selectionEnd ?? el.value.length;
        el.value = el.value.slice(0, start) + text + el.value.slice(end);
        const newPos = (typeof selectInsertedFrom === 'number') ? start + selectInsertedFrom : start + text.length;
        const newPos2 = (typeof selectInsertedTo === 'number') ? start + selectInsertedTo : newPos;
        el.focus();
        el.setSelectionRange(newPos, newPos2);
        el.dispatchEvent(new Event('input', { bubbles: true }));
      }
      function wrapSelectionBold(el) {
        const start = el.selectionStart, end = el.selectionEnd;
        if (start === end) {
          insertAtCursor(el, '**chữ đậm**', 2, 9); // select "chữ đậm" so it's ready to be typed over
        } else {
          if (el._commitUndoPoint) el._commitUndoPoint();
          const sel = el.value.slice(start, end);
          el.value = el.value.slice(0, start) + '**' + sel + '**' + el.value.slice(end);
          el.focus();
          el.setSelectionRange(start + 2, end + 2);
          el.dispatchEvent(new Event('input', { bubbles: true }));
        }
      }
      // in nghiêng: bọc đoạn được chọn trong __...__ (được render thành <em> ở applyInlineFormatting)
      function wrapSelectionItalic(el) {
        const start = el.selectionStart, end = el.selectionEnd;
        if (start === end) {
          insertAtCursor(el, '__chữ nghiêng__', 2, 12); // chọn sẵn "chữ nghiêng" để gõ đè
        } else {
          if (el._commitUndoPoint) el._commitUndoPoint();
          const sel = el.value.slice(start, end);
          el.value = el.value.slice(0, start) + '__' + sel + '__' + el.value.slice(end);
          el.focus();
          el.setSelectionRange(start + 2, end + 2);
          el.dispatchEvent(new Event('input', { bubbles: true }));
        }
      }
      // wrap selection in ==colorKey:...== so it's rendered with a coloured highlighter background (see .pdf-highlight)
      const HIGHLIGHT_COLORS = {
        y: { hex: '#FEF08A', label: 'Vàng' },
        g: { hex: '#BBF7D0', label: 'Xanh lá' },
        b: { hex: '#BFDBFE', label: 'Xanh dương' },
        p: { hex: '#FBCFE8', label: 'Hồng' },
        o: { hex: '#FED7AA', label: 'Cam' },
      };
      function wrapSelectionHighlight(el, colorKey) {
        const start = el.selectionStart, end = el.selectionEnd;
        const openTag = `==${colorKey}:`, closeTag = '==';
        if (start === end) {
          const placeholder = 'chữ cần tô nền';
          insertAtCursor(el, openTag + placeholder + closeTag, openTag.length, openTag.length + placeholder.length);
        } else {
          if (el._commitUndoPoint) el._commitUndoPoint();
          const sel = el.value.slice(start, end);
          el.value = el.value.slice(0, start) + openTag + sel + closeTag + el.value.slice(end);
          el.focus();
          el.setSelectionRange(start + openTag.length, start + openTag.length + sel.length);
          el.dispatchEvent(new Event('input', { bubbles: true }));
        }
      }
      // đổi font cho đoạn chọn: [font=Tên font]chữ[/font] (name rỗng = bỏ font riêng). Mỗi đoạn văn được bọc riêng
      function wrapSelectionFont(el, name) {
        const v = el.value, s0 = el.selectionStart, e0 = el.selectionEnd;
        if (s0 === e0 && !name) return;
        if (el._commitUndoPoint) el._commitUndoPoint();
        if (s0 === e0) { const ph = 'chữ cần đổi font', o = '[font=' + name + ']'; return insertAtCursor(el, o + ph + '[/font]', o.length, o.length + ph.length); }
        const strip = t => t.replace(/\[font=[^\]\n]*\]/g, '').replace(/\[\/font\]/g, '');
        const mid = strip(v.slice(s0, e0)).split(/(\n\s*\n)/).map((p, i) => (i % 2 || !p.trim() || !name) ? p : '[font=' + name + ']' + p + '[/font]').join('');
        let before = v.slice(0, s0), after = v.slice(e0);
        const lo = before.lastIndexOf('[font='), lc = before.lastIndexOf('[/font]'), ac = after.indexOf('[/font]'), ao = after.indexOf('[font=');
        if (lo > lc && ac !== -1 && (ao === -1 || ac < ao)) { before += '[/font]'; after = before.slice(lo, before.indexOf(']', lo) + 1) + after; before = before; }
        let res = (before + '\u0001' + mid + '\u0002' + after).replace(/\[font=[^\]\n]*\]\s*\[\/font\]/g, '');
        const ns = res.indexOf('\u0001'), ne = res.indexOf('\u0002') - 1;
        el.value = res.replace('\u0001', '').replace('\u0002', '');
        el.focus(); el.setSelectionRange(ns, ne);
        el.dispatchEvent(new Event('input', { bubbles: true }));
      }
      function buildFontPop(pop, el) {
        const q = t => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
        const groups = window.__fontPicker ? window.__fontPicker.groups() : [];
        pop.innerHTML = '<input type="text" class="fp-search" placeholder="Tìm font…"><button type="button" class="fp-clear">✕ Bỏ font riêng (về mặc định)</button><div class="fp-list">'
          + groups.map(g => `<div class="fp-g">${q(g.label)}</div>` + g.items.map(n => `<button type="button" class="fp-item" data-n="${q(n)}" style="font-family:'${q(n)}'">${q(n)}</button>`).join('')).join('')
          + '</div><p class="fp-hint">Thêm font mới: tab Setting → Font chữ.</p>';
        const si = pop.querySelector('.fp-search');
        si.addEventListener('input', () => { const t = si.value.trim().toLowerCase(); pop.querySelectorAll('.fp-item').forEach(b => { b.style.display = !t || b.dataset.n.toLowerCase().includes(t) ? '' : 'none'; }); });
        pop.querySelector('.fp-clear').onclick = () => { wrapSelectionFont(el, ''); pop.classList.add('hidden'); };
        pop.querySelector('.fp-list').onclick = e => { const b = e.target.closest('.fp-item'); if (!b) return; wrapSelectionFont(el, b.dataset.n); pop.classList.add('hidden'); };
      }
      // wrap the selected text (or the whole paragraph under the cursor, if nothing selected) in
      // [align=left|center|right]...[/align] so toParagraphs() renders it inside a text-align:<dir> block —
      // works for plain text, images ([img:...]) and tables ([table]...[/table]) alike
      function wrapSelectionAlign(el, dir) {
        if (el._commitUndoPoint) el._commitUndoPoint();
        let start = el.selectionStart, end = el.selectionEnd;
        if (start === end) {
          const value = el.value;
          let pStart = value.lastIndexOf('\n\n', Math.max(0, start - 1));
          pStart = pStart === -1 ? 0 : pStart + 2;
          let pEnd = value.indexOf('\n\n', start);
          pEnd = pEnd === -1 ? value.length : pEnd;
          start = pStart; end = pEnd;
        }
        const selText = el.value.slice(start, end) || 'Đoạn văn bản';
        const wrapped = `[align=${dir}]\n${selText}\n[/align]`;
        el.value = el.value.slice(0, start) + wrapped + el.value.slice(end);
        el.focus();
        const newPos = start + wrapped.length;
        el.setSelectionRange(newPos, newPos);
        el.dispatchEvent(new Event('input', { bubbles: true }));
      }

      // ---------- Hoàn tác / Làm lại riêng cho các ô soạn thảo (Ctrl+Z / Ctrl+Y hoặc Ctrl+Shift+Z) ----------
      // Textarea có undo gốc của trình duyệt, nhưng nó bị "gãy" mỗi khi ta gán el.value bằng JS
      // (chèn đậm/công thức/bảng/ảnh/căn lề ở trên) — nên cần lịch sử undo riêng theo dõi MỌI thay đổi
      // (gõ tay debounce theo thời gian lẫn mỗi lần bấm nút toolbar) để Ctrl+Z/Ctrl+Y hoạt động đúng ý.
      function attachUndoHistory(el, onStateChange) {
        const MAX_HISTORY = 100;
        let history = [{ value: el.value, start: el.selectionStart || 0, end: el.selectionEnd || 0 }];
        let idx = 0;
        let typingTimer = null;
        let restoring = false;

        function notify() { if (onStateChange) onStateChange(idx > 0, idx < history.length - 1); }

        function snapshotNow() {
          if (restoring) return;
          const cur = { value: el.value, start: el.selectionStart, end: el.selectionEnd };
          if (history[idx].value === cur.value) { history[idx] = cur; return; }
          history = history.slice(0, idx + 1);
          history.push(cur);
          idx = history.length - 1;
          if (history.length > MAX_HISTORY) { history.shift(); idx--; }
          notify();
        }
        function commitPending() {
          if (typingTimer) { clearTimeout(typingTimer); typingTimer = null; }
          snapshotNow();
        }
        function restore(snap) {
          restoring = true;
          el.value = snap.value;
          el.focus();
          el.setSelectionRange(snap.start, snap.end);
          el.dispatchEvent(new Event('input', { bubbles: true }));
          restoring = false;
          notify();
        }
        function undo() {
          commitPending();
          if (idx > 0) { idx--; restore(history[idx]); }
        }
        function redo() {
          if (idx < history.length - 1) { idx++; restore(history[idx]); }
        }

        el.addEventListener('input', () => {
          if (restoring) return;
          clearTimeout(typingTimer);
          typingTimer = setTimeout(snapshotNow, 500); // gộp các thao tác gõ liên tục thành 1 bước sau 0.5s ngừng gõ
        });
        el.addEventListener('keydown', e => {
          const mod = e.ctrlKey || e.metaKey;
          if (!mod) return;
          const key = e.key.toLowerCase();
          if (key === 'z' && !e.shiftKey) { e.preventDefault(); undo(); }
          else if (key === 'y' || (key === 'z' && e.shiftKey)) { e.preventDefault(); redo(); }
        });

        el._commitUndoPoint = commitPending;
        notify();
        return { undo, redo };
      }


      // ---------- Bold + Formula toolbar for the 5 main textareas ----------
      // dựng thanh công cụ (đậm / công thức / tô nền / căn lề / bảng / ảnh / code / hoàn tác) cho 1 textarea —
      // tách thành hàm để dùng lại cho cả các ô tạo động (vd ô "Giải thích" của từng bộ test mẫu)
      function attachToolbar(el) {
        const tools = (el.dataset.tools || '').split(',').map(t => t.trim()).filter(Boolean);
        if (!tools.length) return;
        const bar = document.createElement('div');
        bar.className = 'txt-toolbar';
        if (tools.includes('bold')) {
          const b = document.createElement('button');
          b.type = 'button'; b.className = 'txt-tool-btn';
          b.innerHTML = `<svg width="12" height="12" viewBox="0 0 24 24" fill="none"><path d="M6 4h7a4 4 0 0 1 0 8H6V4Zm0 8h8a4 4 0 0 1 0 8H6v-8Z" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"/></svg> In đậm`;
          b.addEventListener('click', () => wrapSelectionBold(el));
          bar.appendChild(b);
          const it = document.createElement('button');
          it.type = 'button'; it.className = 'txt-tool-btn';
          it.title = 'In nghiêng đoạn chữ được chọn (cú pháp __chữ__)';
          it.innerHTML = `<svg width="12" height="12" viewBox="0 0 24 24" fill="none"><path d="M10 4h8M6 20h8M15 4L9 20" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg> <i>In nghiêng</i>`;
          it.addEventListener('click', () => wrapSelectionItalic(el));
          bar.appendChild(it);
        }
        if (tools.includes('math')) {
          const m = document.createElement('button');
          m.type = 'button'; m.className = 'txt-tool-btn math-tool';
          m.innerHTML = `<svg width="12" height="12" viewBox="0 0 24 24" fill="none"><path d="M4 4h16M4 12h16M4 20h10" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg> Công thức toán`;
          m.addEventListener('click', () => openFormulaModal(el));
          bar.appendChild(m);
        }
        if (tools.includes('highlight')) {
          const wrap = document.createElement('div');
          wrap.className = 'highlight-tool-wrap';

          const h = document.createElement('button');
          h.type = 'button'; h.className = 'txt-tool-btn highlight-tool';
          h.innerHTML = `<svg width="12" height="12" viewBox="0 0 24 24" fill="none"><path d="M4 17l9-9 4 4-9 9H4v-4Z" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"/><path d="M3 21h18" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg> Tô nền`;
          h.title = 'Chọn màu tô nền cho đoạn chữ được chọn';

          const pop = document.createElement('div');
          pop.className = 'highlight-popover hidden';
          Object.keys(HIGHLIGHT_COLORS).forEach(key => {
            const sw = document.createElement('button');
            sw.type = 'button';
            sw.className = 'highlight-swatch';
            sw.style.background = HIGHLIGHT_COLORS[key].hex;
            sw.title = HIGHLIGHT_COLORS[key].label;
            sw.addEventListener('click', e => {
              e.stopPropagation();
              wrapSelectionHighlight(el, key);
              pop.classList.add('hidden');
            });
            pop.appendChild(sw);
          });

          const divider = document.createElement('div');
          divider.className = 'highlight-popover-divider';
          pop.appendChild(divider);

          const customBtn = document.createElement('button');
          customBtn.type = 'button';
          customBtn.className = 'highlight-swatch highlight-swatch-custom';
          customBtn.title = 'Chọn màu khác';
          customBtn.innerHTML = `<svg width="11" height="11" viewBox="0 0 24 24" fill="none"><path d="M12 5v14M5 12h14" stroke="#fff" stroke-width="3.2" stroke-linecap="round"/></svg>`;

          const colorInput = document.createElement('input');
          colorInput.type = 'color';
          colorInput.className = 'hidden-color-input';
          colorInput.value = HIGHLIGHT_COLORS.y.hex;

          customBtn.addEventListener('click', e => {
            e.stopPropagation();
            colorInput.click();
          });
          colorInput.addEventListener('change', e => {
            wrapSelectionHighlight(el, e.target.value);
            pop.classList.add('hidden');
          });

          pop.appendChild(customBtn);
          pop.appendChild(colorInput);

          h.addEventListener('click', e => {
            e.stopPropagation();
            document.querySelectorAll('.highlight-popover').forEach(p => { if (p !== pop) p.classList.add('hidden'); });
            pop.classList.toggle('hidden');
          });

          wrap.appendChild(h);
          wrap.appendChild(pop);
          bar.appendChild(wrap);
        }
        if (tools.includes('highlight')) {
          const fw = document.createElement('div'); fw.className = 'highlight-tool-wrap';
          const fb = document.createElement('button'); fb.type = 'button'; fb.className = 'txt-tool-btn font-tool';
          fb.title = 'Đổi font cho đoạn chữ được chọn (cú pháp [font=Tên]chữ[/font])';
          fb.innerHTML = '<i class="fa-solid fa-font" style="font-size:11px"></i> Font';
          const fp = document.createElement('div'); fp.className = 'highlight-popover font-pop hidden';
          fp.addEventListener('click', e => e.stopPropagation());
          fb.addEventListener('click', e => {
            e.stopPropagation();
            document.querySelectorAll('.highlight-popover').forEach(x => { if (x !== fp) x.classList.add('hidden'); });
            if (fp.classList.contains('hidden')) { buildFontPop(fp, el); fp.classList.remove('hidden'); const si = fp.querySelector('.fp-search'); if (si) si.focus(); } else fp.classList.add('hidden');
          });
          fw.append(fb, fp); bar.appendChild(fw);
        }
        if (tools.includes('align')) {
          const alignWrap = document.createElement('div');
          alignWrap.className = 'align-tool-wrap';
          const dirs = [
            { key: 'left', title: 'Căn trái', d: 'M4 6h16M4 12h10M4 18h13' },
            { key: 'center', title: 'Căn giữa', d: 'M4 6h16M8 12h8M6 18h12' },
            { key: 'right', title: 'Căn phải', d: 'M4 6h16M10 12h10M7 18h13' },
          ];
          dirs.forEach(d => {
            const btn = document.createElement('button');
            btn.type = 'button'; btn.className = 'txt-tool-btn align-tool'; btn.title = d.title;
            btn.innerHTML = `<svg width="12" height="12" viewBox="0 0 24 24" fill="none"><path d="${d.d}" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>`;
            btn.addEventListener('click', () => wrapSelectionAlign(el, d.key));
            alignWrap.appendChild(btn);
          });
          bar.appendChild(alignWrap);
        }
        if (tools.includes('table')) {
          const t = document.createElement('button');
          t.type = 'button'; t.className = 'txt-tool-btn table-tool';
          t.innerHTML = `<svg width="12" height="12" viewBox="0 0 24 24" fill="none"><rect x="3.5" y="4.5" width="17" height="15" rx="1.3" stroke="currentColor" stroke-width="2.1"/><path d="M3.5 9.5h17M9.5 4.5v15" stroke="currentColor" stroke-width="2.1"/></svg> Chèn bảng`;
          t.addEventListener('click', () => openTableModal(el));
          bar.appendChild(t);
        }
        if (tools.includes('image')) {
          const im = document.createElement('button');
          im.type = 'button'; im.className = 'txt-tool-btn image-tool';
          im.innerHTML = `<svg width="12" height="12" viewBox="0 0 24 24" fill="none"><rect x="3.5" y="4.5" width="17" height="15" rx="1.3" stroke="currentColor" stroke-width="2.1"/><circle cx="8.5" cy="10" r="1.4" stroke="currentColor" stroke-width="1.7"/><path d="M4.5 16.5 9 12l3 3 3.5-3.5 4 4.5" stroke="currentColor" stroke-width="2.1" stroke-linejoin="round"/></svg> Chèn ảnh`;
          im.addEventListener('click', () => openInlineImageModal(el));
          bar.appendChild(im);
        }
        if (tools.includes('code')) {
          const cd = document.createElement('button');
          cd.type = 'button'; cd.className = 'txt-tool-btn code-tool';
          cd.innerHTML = `<svg width="12" height="12" viewBox="0 0 24 24" fill="none"><path d="M9 6 4 12l5 6M15 6l5 6-5 6" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"/></svg> Chèn code`;
          cd.addEventListener('click', () => openCodeModal(el));
          bar.appendChild(cd);
        }

        // ---- Hoàn tác / Làm lại (Ctrl+Z / Ctrl+Y) — luôn đẩy sang bên phải thanh công cụ ----
        const undoRedoGroup = document.createElement('div');
        undoRedoGroup.className = 'undo-redo-group';
        const undoBtn = document.createElement('button');
        undoBtn.type = 'button'; undoBtn.className = 'txt-tool-btn undo-redo-btn'; undoBtn.title = 'Hoàn tác (Ctrl+Z)';
        undoBtn.innerHTML = `<svg width="13" height="13" viewBox="0 0 24 24" fill="none"><path d="M7 8H4V5" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"/><path d="M4.2 8.6A8 8 0 1 1 5 15.5" stroke="currentColor" stroke-width="2.1" stroke-linecap="round"/></svg>`;
        const redoBtn = document.createElement('button');
        redoBtn.type = 'button'; redoBtn.className = 'txt-tool-btn undo-redo-btn'; redoBtn.title = 'Làm lại (Ctrl+Y)';
        redoBtn.innerHTML = `<svg width="13" height="13" viewBox="0 0 24 24" fill="none"><path d="M17 8h3V5" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"/><path d="M19.8 8.6A8 8 0 1 0 19 15.5" stroke="currentColor" stroke-width="2.1" stroke-linecap="round"/></svg>`;
        undoRedoGroup.appendChild(undoBtn);
        undoRedoGroup.appendChild(redoBtn);
        bar.appendChild(undoRedoGroup);

        const history = attachUndoHistory(el, (canUndo, canRedo) => {
          undoBtn.disabled = !canUndo;
          redoBtn.disabled = !canRedo;
        });
        undoBtn.addEventListener('click', () => { el.focus(); history.undo(); });
        redoBtn.addEventListener('click', () => { el.focus(); history.redo(); });

        // gợi ý phím tắt trên tooltip
        const hint = (b, h) => { if (b) b.title = (b.title ? b.title + ' ' : '') + '(' + h + ')'; };
        if (tools.includes('bold')) { hint(bar.children[0], 'Ctrl+B'); hint(bar.children[1], 'Ctrl+I'); }
        hint(bar.querySelector('.math-tool'), 'Ctrl+M'); hint(bar.querySelector('.code-tool'), 'Ctrl+E');
        hint(bar.querySelector('.table-tool'), 'Ctrl+Alt+B'); hint(bar.querySelector('.image-tool'), 'Ctrl+Alt+A');
        el.addEventListener('keydown', e => {
          if (!(e.ctrlKey || e.metaKey)) return;
          const k = e.key.toLowerCase(), c = e.code;
          const run = fn => { e.preventDefault(); e.stopPropagation(); fn(); };
          if (!e.altKey && !e.shiftKey) {
            if (k === 'b' && tools.includes('bold')) return run(() => wrapSelectionBold(el));
            if (k === 'i' && tools.includes('bold')) return run(() => wrapSelectionItalic(el));
            if (k === 'm' && tools.includes('math')) return run(() => openFormulaModal(el));
            if (k === 'e' && tools.includes('code')) return run(() => openCodeModal(el));
          } else if (e.shiftKey && !e.altKey) {
            if (c === 'KeyH' && tools.includes('highlight')) return run(() => wrapSelectionHighlight(el, 'y'));
          } else if (e.altKey && !e.shiftKey) {
            if (c === 'KeyB' && tools.includes('table')) return run(() => openTableModal(el));
            if (c === 'KeyA' && tools.includes('image')) return run(() => openInlineImageModal(el));
            if (tools.includes('align')) {
              if (c === 'KeyL') return run(() => wrapSelectionAlign(el, 'left'));
              if (c === 'KeyE') return run(() => wrapSelectionAlign(el, 'center'));
              if (c === 'KeyR') return run(() => wrapSelectionAlign(el, 'right'));
            }
          }
        });
        el.parentNode.insertBefore(bar, el);
      }
      document.querySelectorAll('.tool-target').forEach(el => attachToolbar(el));
      document.addEventListener('click', () => {
        document.querySelectorAll('.highlight-popover').forEach(p => p.classList.add('hidden'));
      });

      // ---------- Formula builder modal (no LaTeX knowledge needed) ----------
      const formulaOverlay = document.getElementById('formulaOverlay');
      const formulaInput = document.getElementById('formulaInput');
      const formulaPreview = document.getElementById('formulaPreview');
      const formulaDisplayMode = document.getElementById('formulaDisplayMode');
      let formulaTargetEl = null;

      function openFormulaModal(targetEl) {
        formulaTargetEl = targetEl;
        formulaInput.value = '';
        formulaDisplayMode.checked = false;
        formulaOverlay.classList.remove('hidden');
        renderFormulaPreview();
        setTimeout(() => formulaInput.focus(), 30);
      }
      function closeFormulaModal() {
        formulaOverlay.classList.add('hidden');
        formulaTargetEl = null;
      }
      function renderFormulaPreview() {
        const expr = formulaInput.value.trim();
        if (!expr) {
          formulaPreview.innerHTML = '<span class="placeholder">Xem trước công thức sẽ hiện ở đây…</span>';
          return;
        }
        if (window.katex) {
          try {
            formulaPreview.innerHTML = katex.renderToString(expr, { throwOnError: false, displayMode: formulaDisplayMode.checked });
          } catch (e) {
            formulaPreview.innerHTML = '<span class="placeholder">Không đọc được công thức, hãy thử lại</span>';
          }
        }
      }
      formulaInput.addEventListener('input', renderFormulaPreview);
      formulaDisplayMode.addEventListener('change', renderFormulaPreview);

      document.querySelectorAll('.formula-sym-btn').forEach(btn => {
        btn.addEventListener('click', () => {
          insertAtCursor(formulaInput, (btn.dataset.before || '') + (btn.dataset.after || ''), (btn.dataset.before || '').length, (btn.dataset.before || '').length);
          renderFormulaPreview();
        });
      });

      document.getElementById('formulaClose').addEventListener('click', closeFormulaModal);
      document.getElementById('formulaCancel').addEventListener('click', closeFormulaModal);
      formulaOverlay.addEventListener('click', e => { if (e.target === formulaOverlay) closeFormulaModal(); });

      document.getElementById('formulaInsert').addEventListener('click', () => {
        const expr = formulaInput.value.trim();
        if (!expr || !formulaTargetEl) { closeFormulaModal(); return; }
        const wrapped = formulaDisplayMode.checked ? `$$${expr}$$` : `$${expr}$`;
        insertAtCursor(formulaTargetEl, wrapped);
        closeFormulaModal();
      });

      // ---------- Insert Table modal (chèn bảng dạng [table header=row|col|both|none align=l,c,r,...]...[/table]) ----------
      const tableOverlay = document.getElementById('tableOverlay');
      const tableModalRows = document.getElementById('tableModalRows');
      const tableModalCols = document.getElementById('tableModalCols');
      const tableHeaderModeGroup = document.getElementById('tableHeaderModeGroup');
      const tableAlignColsWrap = document.getElementById('tableAlignCols');
      let tableTargetEl = null;
      let tableHeaderMode = 'row';
      let tableColAligns = ['left', 'left', 'left'];
      const TABLE_ALIGN_ICON = { left: 'fa-align-left', center: 'fa-align-center', right: 'fa-align-right' };
      const TABLE_ALIGN_LABEL = { left: 'Căn trái', center: 'Căn giữa', right: 'Căn phải' };

      // dựng lại (hoặc mở rộng/thu gọn) bộ nút căn trái/giữa/phải cho từng cột theo đúng số cột hiện tại
      function renderTableAlignPickers() {
        const cols = Math.max(1, Math.min(10, parseInt(tableModalCols.value, 10) || 3));
        while (tableColAligns.length < cols) tableColAligns.push('left');
        tableColAligns.length = cols;
        tableAlignColsWrap.innerHTML = tableColAligns.map((a, i) => `
          <div class="table-align-col-item">
            <span class="table-align-col-label">Cột ${i + 1}</span>
            <div class="table-align-btn-group" data-col="${i}">
              ${['left', 'center', 'right'].map(al => `<button type="button" class="table-align-btn${a === al ? ' active' : ''}" data-align="${al}" title="${TABLE_ALIGN_LABEL[al]}"><i class="fa-solid ${TABLE_ALIGN_ICON[al]}"></i></button>`).join('')}
            </div>
          </div>`).join('');
        tableAlignColsWrap.querySelectorAll('.table-align-btn-group').forEach(group => {
          const colIdx = Number(group.dataset.col);
          group.querySelectorAll('.table-align-btn').forEach(btn => {
            btn.addEventListener('click', () => {
              tableColAligns[colIdx] = btn.dataset.align;
              group.querySelectorAll('.table-align-btn').forEach(b => b.classList.toggle('active', b === btn));
            });
          });
        });
      }
      tableHeaderModeGroup.querySelectorAll('.table-mode-btn').forEach(btn => {
        btn.addEventListener('click', () => {
          tableHeaderMode = btn.dataset.mode;
          tableHeaderModeGroup.querySelectorAll('.table-mode-btn').forEach(b => b.classList.toggle('active', b === btn));
        });
      });
      tableModalCols.addEventListener('input', renderTableAlignPickers);

      function openTableModal(targetEl) {
        tableTargetEl = targetEl;
        renderTableAlignPickers();
        tableOverlay.classList.remove('hidden');
      }
      function closeTableModal() {
        tableOverlay.classList.add('hidden');
        tableTargetEl = null;
      }
      document.getElementById('tableModalClose').addEventListener('click', closeTableModal);
      document.getElementById('tableModalCancel').addEventListener('click', closeTableModal);
      tableOverlay.addEventListener('click', e => { if (e.target === tableOverlay) closeTableModal(); });
      document.getElementById('tableModalInsert').addEventListener('click', () => {
        if (!tableTargetEl) { closeTableModal(); return; }
        const needsHeadRow = (tableHeaderMode === 'row' || tableHeaderMode === 'both');
        const needsHeadCol = (tableHeaderMode === 'col' || tableHeaderMode === 'both');
        const rows = Math.max(needsHeadRow ? 2 : 1, Math.min(20, parseInt(tableModalRows.value, 10) || 3));
        const cols = Math.max(needsHeadCol ? 2 : 1, Math.min(10, parseInt(tableModalCols.value, 10) || 3));
        const aligns = Array.from({ length: cols }, (_, i) => tableColAligns[i] || 'left');
        const alignCode = aligns.map(a => a[0]).join(','); // rút gọn left/center/right -> l/c/r cho gọn cú pháp
        const bodyRows = [];
        for (let r = 0; r < rows; r++) {
          const cells = [];
          for (let c = 0; c < cols; c++) {
            const isHeadRowCell = needsHeadRow && r === 0;
            const isHeadColCell = needsHeadCol && c === 0;
            if (isHeadRowCell && isHeadColCell) cells.push('Góc');
            else if (isHeadRowCell) cells.push(`Tiêu đề ${c + 1}`);
            else if (isHeadColCell) cells.push(`Hàng ${r + 1}`);
            else cells.push(`Ô ${r + 1}-${c + 1}`);
          }
          bodyRows.push(cells.join(' | '));
        }
        const tableText = `[table header=${tableHeaderMode} align=${alignCode}]\n${bodyRows.join('\n')}\n[/table]`;
        insertAtCursor(tableTargetEl, `\n\n${tableText}\n\n`);
        closeTableModal();
      });

      // ---------- Insert Image modal (chèn ảnh tại vị trí con trỏ, dạng [img:URL|size]) ----------
      const inlineImageOverlay = document.getElementById('inlineImageOverlay');
      const inlineImageUrl = document.getElementById('inlineImageUrl');
      const inlineImageSize = document.getElementById('inlineImageSize');
      let inlineImageTargetEl = null;
      function openInlineImageModal(targetEl) {
        inlineImageTargetEl = targetEl;
        inlineImageUrl.value = '';
        inlineImageOverlay.classList.remove('hidden');
        setTimeout(() => inlineImageUrl.focus(), 30);
      }
      function closeInlineImageModal() {
        inlineImageOverlay.classList.add('hidden');
        inlineImageTargetEl = null;
      }
      document.getElementById('inlineImageModalClose').addEventListener('click', closeInlineImageModal);
      document.getElementById('inlineImageCancel').addEventListener('click', closeInlineImageModal);
      inlineImageOverlay.addEventListener('click', e => { if (e.target === inlineImageOverlay) closeInlineImageModal(); });
      // tái dùng helper kéo-thả / dán (Ctrl+V) / chọn file ảnh dùng chung của toàn app (định nghĩa bên dưới, đã hoisted)
      setupImagePicker(
        document.getElementById('inlineImageDrop'),
        document.getElementById('inlineImageFile'),
        inlineImageUrl,
        null
      );
      document.getElementById('inlineImageInsert').addEventListener('click', () => {
        const url = inlineImageUrl.value.trim();
        if (!url || !inlineImageTargetEl) { closeInlineImageModal(); return; }
        const size = inlineImageSize.value || '250';
        insertAtCursor(inlineImageTargetEl, `\n\n[img:${url}|${size}]\n\n`);
        closeInlineImageModal();
      });

      // ---------- Insert Code modal (chèn khung code tại vị trí con trỏ, dạng [code:lang]...[/code]) ----------
      const codeOverlay = document.getElementById('codeOverlay');
      const codeModalLang = document.getElementById('codeModalLang');
      const codeModalBody = document.getElementById('codeModalBody');
      let codeTargetEl = null;
      function openCodeModal(targetEl) {
        codeTargetEl = targetEl;
        codeModalBody.value = '';
        codeOverlay.classList.remove('hidden');
        setTimeout(() => codeModalBody.focus(), 30);
      }
      function closeCodeModal() {
        codeOverlay.classList.add('hidden');
        codeTargetEl = null;
      }
      document.getElementById('codeModalClose').addEventListener('click', closeCodeModal);
      document.getElementById('codeModalCancel').addEventListener('click', closeCodeModal);
      codeOverlay.addEventListener('click', e => { if (e.target === codeOverlay) closeCodeModal(); });
      // gõ Tab trong khung soạn code chèn 4 khoảng trắng thụt lề, không nhảy focus sang nút khác
      codeModalBody.addEventListener('keydown', e => {
        if (e.key !== 'Tab') return;
        e.preventDefault();
        const start = codeModalBody.selectionStart, end = codeModalBody.selectionEnd;
        codeModalBody.value = codeModalBody.value.slice(0, start) + '    ' + codeModalBody.value.slice(end);
        codeModalBody.selectionStart = codeModalBody.selectionEnd = start + 4;
      });
      document.getElementById('codeModalInsert').addEventListener('click', () => {
        if (!codeTargetEl) { closeCodeModal(); return; }
        const body = cleanCodeBody(codeModalBody.value.replace(/\n$/, ''));
        if (!body.trim()) { closeCodeModal(); return; }
        const lang = codeModalLang.value;
        const codeText = `[code:${lang}]\n${body}\n[/code]`;
        insertAtCursor(codeTargetEl, `\n\n${codeText}\n\n`);
        closeCodeModal();
      });

      // ---------- dynamic list state ----------
      let ioSamples = [
        { input: "5 2\n3 7 2 9 4", output: "13", explain: "Các đoạn pin liên tiếp dài tối đa $2$ có tổng: $3+7=10$, $7+2=9$, $2+9=11$, $9+4=13$. Vậy tổng năng lượng lớn nhất là $13$." }
      ];
      let subtasks = [
        { desc: "Subtask 1 (30 điểm):", cond: "$n \\le 1000$" },
        { desc: "Subtask 2 (30 điểm):", cond: "$k = n$" },
        { desc: "Subtask 3 (40 điểm):", cond: "Không có ràng buộc gì thêm" },
      ];

      // ---------- Scoring table (cách chấm điểm từng phần — tuỳ chọn cho mỗi bài) ----------
      // cấu trúc: tiêu đề mục + đoạn mở đầu + bảng (headers + rows = mảng các dòng, mỗi dòng là mảng ô) + đoạn ghi chú sau bảng
      const SCORE_MAX_COLS = 5;
      function blankScore() {
        return { enabled: false, title: 'Scoring', position: 'before', intro: '', headers: [], rows: [], sumLast: false, target: '', outro: '' };
      }
      let scoring = blankScore();
      function normalizeScore(sc) {
        sc = sc || {};
        const out = blankScore();
        out.enabled = !!sc.enabled;
        if (Array.isArray(sc.rows) && sc.rows.length && !Array.isArray(sc.rows[0])) {
          // dữ liệu bản trước: dòng dạng {name, cond, tests, pts} -> chuyển thành bảng nhiều cột
          const showTests = !!sc.showTests;
          out.title = 'Bảng chấm điểm'; out.position = 'after';
          out.headers = ['Subtask', 'Điều kiện'].concat(showTests ? ['Số test'] : [], ['Điểm']);
          out.rows = sc.rows.map(r => ['' + (r.name || ''), '' + (r.cond || '')].concat(showTests ? ['' + (r.tests == null ? '' : r.tests)] : [], ['' + (r.pts == null ? '' : r.pts)]));
          out.sumLast = true;
          out.outro = sc.note || '';
        } else {
          out.title = sc.title == null ? 'Scoring' : String(sc.title);
          out.position = sc.position === 'after' ? 'after' : 'before';
          out.intro = sc.intro || '';
          out.headers = Array.isArray(sc.headers) ? sc.headers.slice(0, SCORE_MAX_COLS).map(h => '' + (h == null ? '' : h)) : [];
          out.rows = Array.isArray(sc.rows) ? sc.rows.map(r => Array.isArray(r) ? r.map(c => '' + (c == null ? '' : c)) : []) : [];
          out.sumLast = !!sc.sumLast;
          out.outro = sc.outro || sc.note || '';
        }
        out.target = sc.target == null ? '' : String(sc.target);
        out.rows = out.rows.map(r => { const a = r.slice(0, out.headers.length); while (a.length < out.headers.length) a.push(''); return a; });
        return out;
      }
      function parsePts(v) {
        const n = parseFloat(String(v == null ? '' : v).replace(/\$/g, '').replace(',', '.'));
        return isFinite(n) ? n : 0;
      }
      function fmtPts(n) {
        return String(Math.round(n * 100) / 100).replace('.', ',');
      }
      // tổng của cột cuối (chỉ các dòng có nội dung)
      function scoreSum(sc) {
        const last = (sc.headers || []).length - 1;
        if (last < 0) return 0;
        return (sc.rows || []).reduce((t, r) => t + parsePts(r[last]), 0);
      }
            const ioList = document.getElementById('ioList');
      const subList = document.getElementById('subList');

      // ---------- multi-problem state (collect / apply) ----------
      const META_IDS = ['f-org', 'f-org-sub', 'f-title', 'f-file', 'f-code', 'f-time', 'f-mem'];
      const BODY_IDS = ['f-desc-img', 'f-desc-img-size', 'f-desc', 'f-requirement', 'f-input-req', 'f-output-req', 'f-gcons'];
      const NOTE_IDS = ['f-note'];
      const WM_IDS = ['f-watermark-text', 'f-watermark-opacity', 'f-watermark-img', 'f-watermark-img-size', 'f-watermark-skipfirst', 'f-watermark-pattern', 'f-watermark-angle', 'f-watermark-size', 'f-watermark-color'];
      const SOLUTION_IDS = ['f-sol-idea', 'f-sol-complexity', 'f-sol-lang', 'f-sol-code'];
      // when true, the solution/code block prints regardless of each problem's own
      // "showInPrint" checkbox — used only by the header "Xuất PDF Đáp án" export
      let forceSolutionOverride = false;

      function wmWrapSkipFirst(el) { const w = document.createElement('div'); w.className = 'wm-first-wrap'; w.setAttribute('aria-hidden', 'true'); w.appendChild(el); return w; }
      // lời giải của bài (state.sol) — module Lời giải nối vào các hàm này; mặc định giữ nguyên dữ liệu đang có
      const solHook = {
        get: () => (((problems[activeProblemIdx] || {}).state || {}).sol) || { subs: [] },
        set: () => { }, sheet: () => { }, mode: () => 'none', n: 0,
        inlinePlain: () => '', afterPlain: () => '', afterColor: () => '', pick: () => Promise.resolve(null)
      };
      function collectState() {
        const grab = ids => { const o = {}; ids.forEach(id => { const el = document.getElementById(id); if (el) o[id] = el.value; }); return o; };
        const solShowEl = document.getElementById('f-sol-showprint');
        return {
          meta: grab(META_IDS),
          body: grab(BODY_IDS),
          note: grab(NOTE_IDS),
          wm: grab(WM_IDS),
          solution: Object.assign(grab(SOLUTION_IDS), { showInPrint: solShowEl ? solShowEl.checked : false }),
          io: JSON.parse(JSON.stringify(ioSamples)),
          sub: JSON.parse(JSON.stringify(subtasks)),
          score: JSON.parse(JSON.stringify(scoring)),
          sol: solHook.get(),
          metaTags: (window.__problemTags && typeof window.__problemTags.get === 'function')
            ? window.__problemTags.get()
            : (((problems[activeProblemIdx] || {}).state || {}).metaTags || undefined),
        };
      }

      function applyState(state) {
        if (!state) return;
        const setAll = obj => { Object.keys(obj || {}).forEach(id => { const el = document.getElementById(id); if (el) el.value = obj[id]; }); };
        setAll(state.meta); setAll(state.body); setAll(state.note); setAll(state.wm); setAll(state.solution);
        { const gcEl = document.getElementById('f-gcons'); if (gcEl && !(state.body && state.body['f-gcons'])) gcEl.value = ''; }   // dữ liệu cũ chưa có "Ràng buộc chung"
        const solShowEl = document.getElementById('f-sol-showprint');
        if (solShowEl) solShowEl.checked = !!(state.solution && state.solution.showInPrint);
        if (window.__problemTags && typeof window.__problemTags.set === 'function') {
          window.__problemTags.set(state.metaTags || null);
        }
        ioSamples = JSON.parse(JSON.stringify(state.io || []));
        subtasks = JSON.parse(JSON.stringify(state.sub || []));
        scoring = normalizeScore(state.score);
        const skipFirstEl = document.getElementById('f-watermark-skipfirst');
        if (skipFirstEl && !(state.wm && state.wm['f-watermark-skipfirst'])) skipFirstEl.value = '0';
        const patEl = document.getElementById('f-watermark-pattern');
        if (patEl && !(state.wm && state.wm['f-watermark-pattern'])) patEl.value = 'single';
        const angEl = document.getElementById('f-watermark-angle');
        if (angEl) {
          if (!(state.wm && state.wm['f-watermark-angle'] !== undefined && state.wm['f-watermark-angle'] !== '')) angEl.value = '-45';
          const ad = document.getElementById('watermark-angle-display');
          if (ad) ad.textContent = `${angEl.value}°`;
          const an = document.getElementById('f-watermark-angle-num');
          if (an && document.activeElement !== an) an.value = angEl.value;
          const nd = document.getElementById('wmDialNeedle');
          if (nd) nd.style.transform = `rotate(${angEl.value}deg)`;
          const dl = document.getElementById('wmAngleDial');
          if (dl) dl.setAttribute('aria-valuenow', angEl.value);
        }
        const _syncRange = (el) => {
          if (!el) return;
          const mn = parseFloat(el.min) || 0, mx = parseFloat(el.max) || 100, v = parseFloat(el.value) || 0;
          const f = Math.max(0, Math.min(1, (v - mn) / Math.max(1, mx - mn)));
          el.style.setProperty('--p', `${(f * 100).toFixed(1)}%`);
          el.style.setProperty('--pf', f.toFixed(4));
        };
        const szEl = document.getElementById('f-watermark-size');
        if (szEl) {
          if (!(state.wm && state.wm['f-watermark-size'])) szEl.value = '120';
          const sd = document.getElementById('watermark-size-display');
          if (sd) sd.textContent = `${szEl.value}px`;
          _syncRange(szEl);
        }
        const colEl = document.getElementById('f-watermark-color');
        if (colEl) {
          if (!(state.wm && state.wm['f-watermark-color'])) colEl.value = '#94a3b8';
          const cd = document.getElementById('watermark-color-display');
          if (cd) cd.textContent = String(colEl.value || '#94a3b8').toUpperCase();
        }
        const opacityDisplayEl = document.getElementById('watermark-opacity-display');
        const opacityEl = document.getElementById('f-watermark-opacity');
        if (opacityDisplayEl && opacityEl) {
          opacityDisplayEl.textContent = (opacityEl.value || '20') + '%';
          _syncRange(opacityEl);
        }
        solHook.set(state);
        renderIOForm(); renderSubForm(); renderScoreForm(); renderPreview();
      }

      function blankState(orgValueToKeep, orgSubValueToKeep) {
        return {
          meta: { 'f-org': orgValueToKeep !== undefined ? orgValueToKeep : 'PokéLab Studio', 'f-org-sub': orgSubValueToKeep !== undefined ? orgSubValueToKeep : 'Created with love by Ceoworldmaster', 'f-title': '', 'f-file': '', 'f-code': '', 'f-time': '1 giây / test', 'f-mem': '256 MB' },
          body: { 'f-desc-img': '', 'f-desc-img-size': '250', 'f-desc': '', 'f-requirement': '', 'f-input-req': '', 'f-output-req': '', 'f-gcons': '' },
          note: { 'f-note': '' },
          wm: { 'f-watermark-text': '', 'f-watermark-opacity': '20', 'f-watermark-img': '', 'f-watermark-img-size': '120', 'f-watermark-skipfirst': '0', 'f-watermark-pattern': 'single', 'f-watermark-angle': '-45', 'f-watermark-size': '120', 'f-watermark-color': '#94a3b8' },
          solution: { 'f-sol-idea': '', 'f-sol-complexity': '', 'f-sol-lang': 'cpp', 'f-sol-code': '', showInPrint: false },
          io: [{ input: '', output: '', explain: '' }],
          sub: [],
          score: blankScore(),
          sol: { subs: [] },
        };
      }

      // ---------- problems list (an "đề thi" can hold several bài) ----------
      // ---------- Pokémon theme for the problem-tab chips (cosmetic only — cycles per problem index) ----------
      // sprite images: PokeAPI/sprites (open, free-to-use dataset commonly used in fan projects)
      const POKEMON_THEME = [
        { name: 'Dragonite', color: '#EA580C', id: 149 },
        { name: 'Pikachu', color: '#2563EB', id: 25 },
        { name: 'Mew-two', color: '#DC2626', id: 150 },
        { name: 'Charizard', color: '#F97316', id: 6 },
        { name: 'Bulbasaur', color: '#0D9488', id: 1 },
        { name: 'Squirtle', color: '#0EA5E9', id: 7 },
        { name: 'Eevee', color: '#A16207', id: 133 },
        { name: 'Gengar', color: '#7C3AED', id: 94 },
        { name: 'Venusaur', color: '#15803D', id: 3 },
        { name: 'Blastoise', color: '#1E40AF', id: 9 },
        { name: 'Raichu', color: '#D97706', id: 26 },
        { name: 'Ninetales', color: '#FCD34D', id: 38 },
        { name: 'Arcanine', color: '#DC2626', id: 59 },
        { name: 'Alakazam', color: '#C084FC', id: 65 },
        { name: 'Machamp', color: '#9CA3AF', id: 68 },
        { name: 'Golem', color: '#78350F', id: 76 },
        { name: 'Rapidash', color: '#FBBF24', id: 78 },
        { name: 'Slowbro', color: '#F472B6', id: 80 },
        { name: 'Magneton', color: '#6B7280', id: 82 },
        { name: 'Cubone', color: '#8B5CF6', id: 104 },
        { name: 'Hitmonlee', color: '#9CA3AF', id: 106 },
        { name: 'Rhydon', color: '#6B7280', id: 112 },
        { name: 'Chansey', color: '#FCA5A5', id: 113 },
        { name: 'Tangela', color: '#22C55E', id: 114 },
        { name: 'Kangaskhan', color: '#D1D5DB', id: 115 },
        { name: 'Horsea', color: '#38BDF8', id: 116 },
        { name: 'Seadra', color: '#0EA5E9', id: 117 },
        { name: 'Starmie', color: '#F472B6', id: 121 },
        { name: 'Mr. Mime', color: '#FCA5A5', id: 122 },
        { name: 'Scyther', color: '#22C55E', id: 123 },
        { name: 'Jynx', color: '#EC4899', id: 124 },
        { name: 'Electabuzz', color: '#FBBF24', id: 125 },
        { name: 'Magmar', color: '#EF4444', id: 126 },
        { name: 'Pinsir', color: '#9CA3AF', id: 127 },
        { name: 'Tauros', color: '#8B5CF6', id: 128 },
        { name: 'Magikarp', color: '#F97316', id: 129 },
        { name: 'Gyarados', color: '#2563EB', id: 130 },
        { name: 'Lapras', color: '#0EA5E9', id: 131 },
        { name: 'Ditto', color: '#C084FC', id: 132 },
        { name: 'Vaporeon', color: '#3B82F6', id: 134 },
        { name: 'Jolteon', color: '#EAB308', id: 135 },
        { name: 'Flareon', color: '#EF4444', id: 136 },
        { name: 'Porygon', color: '#EC4899', id: 137 },
        { name: 'Omanyte', color: '#6366F1', id: 138 },
        { name: 'Kabuto', color: '#8B5CF6', id: 140 },
        { name: 'Aerodactyl', color: '#6B7280', id: 142 },
        { name: 'Snorlax', color: '#1F2937', id: 143 },
        { name: 'Articuno', color: '#38BDF8', id: 144 },
        { name: 'Zapdos', color: '#EAB308', id: 145 },
        { name: 'Moltres', color: '#EF4444', id: 146 },
        { name: 'Dratini', color: '#38BDF8', id: 147 },
        { name: 'Dragonair', color: '#0EA5E9', id: 148 },
        { name: 'Mew', color: '#EC4899', id: 151 }
      ];
      const pokeSprite = id => `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/${id}.png`;

      // ---------- folders (nhóm nhiều bài cùng chủ đề — mỗi thư mục là 1 "đề thi" độc lập) ----------
      const FOLDER_COLORS = ['#2563EB', '#EA580C', '#0D9488', '#DC2626', '#7C3AED', '#0EA5E9', '#A16207', '#DB2777'];
      function uid() { return 'f' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8); }
      // ---------- dấu mộc: HTML ảnh dấu đặt trong cột trái của đầu đề ----------
      function stampStyle(m) {
        const n = (v, d) => { v = parseFloat(v); return isFinite(v) ? v : d; };
        const S = n(m.stampSize, 110), H = S * n(m.stampAspect, 1), r = n(m.stampRot, 0) * Math.PI / 180;
        const hw = (S * Math.abs(Math.cos(r)) + H * Math.abs(Math.sin(r))) / 2;   // nửa chiều rộng khung bao
        const hh = (S * Math.abs(Math.sin(r)) + H * Math.abs(Math.cos(r))) / 2;   // nửa chiều cao khung bao
        const sx = n(m.stampX, 0), sy = n(m.stampY, 0);
        // tâm dấu tính từ giữa cột trái đầu đề; kẹp để không bao giờ chui ra ngoài mép trên/trái (lề in sẽ cắt mất)
        const left = `clamp(${hw.toFixed(1)}px, calc(50% + ${sx}px), calc(200% - ${hw.toFixed(1)}px))`;
        const top = `max(${hh.toFixed(1)}px, calc(50% + ${sy}px))`;
        return `width:${S}px;opacity:${n(m.stampOpacity, 90) / 100};left:${left};top:${top};--sr:${n(m.stampRot, 0)}deg;`;
      }
      function stampHTML(m) {
        if (!m || !m.stampEnabled || !m.stampImg) return '';
        if (!m.stampAspect) { const t = new Image(); t.onload = () => { m.stampAspect = t.naturalHeight / Math.max(1, t.naturalWidth); }; t.src = m.stampImg; }
        return `<img class="exam-stamp" alt="" src="${String(m.stampImg).replace(/"/g, '&quot;')}" style="${stampStyle(m)}">`;
      }
      // factory (không dùng chung 1 object) — mỗi thư mục có bản Thông tin đề (header/overview) riêng
      function defaultExamMeta() {
        return {
          overviewEnabled: false,
          overviewNotes: "Dấu * được thay thế bởi PAS hoặc CPP hoặc PY tương ứng với ngôn ngữ lập trình Pascal hoặc C++ hoặc Python.\nMỗi bài gồm nhiều subtask, mỗi subtask gồm nhiều test đơn, điểm của thí sinh được tính theo từng test đơn.\nThí sinh không được phép sử dụng các định hướng biên dịch chương trình có các từ khoá sau: pragma, optimize, target, O3, Ofast, unroll-loops, avx, avx2, fma, omit-frame-pointer.\nBài của thí sinh sẽ được chấm điểm trên máy chấm có CPU tương đương với Intel Core i9-13900K 3.20GHz. Thí sinh sử dụng thông tin máy chấm để tham khảo và đánh giá thời gian chạy đáp ứng yêu cầu đề bài.",
          examHeaderEnabled: false,
          examHeaderOrg: "BỘ GIÁO DỤC VÀ ĐÀO TẠO",
          examHeaderOrgSub: "",
          examHeaderType: "ĐỀ THI CHÍNH THỨC",
          examHeaderTypeColor: "#ff0000",
          examHeaderName: "KỲ THI CHỌN HỌC SINH GIỎI QUỐC GIA",
          examHeaderNameSub: "TRUNG HỌC PHỔ THÔNG NĂM HỌC 2025 - 2026",
          examHeaderSubject: "TIN HỌC",
          examHeaderDuration: "180 phút",
          examHeaderDurationNote: "không kể thời gian giao đề",
          examHeaderDayLabel: "Ngày thi thứ nhất",
          examHeaderDay: "25/12/2025",
          examHeaderPages: "05",
          stampEnabled: false, stampRaw: "", stampImg: "", stampAspect: 1, stampRemoveWhite: true,
          stampSize: 110, stampX: 0, stampY: 0, stampOpacity: 90, stampRot: 0,
          ioImageBelow: false,
          // cốt truyện / cảm hứng đề (nằm sau trang tổng quan, trước bài 1)
          storyEnabled: false, storyTitle: "", storyBody: "", storyNote: "", storyTheme: "amber", storySeparatePage: false, storyPlacement: "after",
          // trang bìa giới thiệu kỳ thi (trang đầu tiên)
          coverEnabled: false, coverLogo: "", coverLogoSize: 210, coverOrg: "", coverTitle: "", coverSub: "", coverNotesTitle: "Lưu ý dành cho thí sinh:", coverNotes: "", coverCmTitle: "Ban ra đề:", coverCm: "", coverFont: "cm",
        };
      }
      function makeFolder(name, color) {
        return {
          id: uid(),
          name: name || 'Thư mục mới',
          color: color || FOLDER_COLORS[0],
          problems: [{ name: 'Bài 1', state: null }],
          activeProblemIdx: 0,
          examMeta: defaultExamMeta(),
        };
      }

      let folders = [makeFolder('Thư mục 1', FOLDER_COLORS[0])];
      let activeFolderIdx = 0;
      // các biến dưới đây LUÔN là "alias" trỏ vào đúng dữ liệu của thư mục đang mở — mọi hàm cũ
      // thao tác trực tiếp trên problems/activeProblemIdx/examMeta vẫn hoạt động đúng như trước,
      // chỉ cần gọi loadFolderIntoCurrent()/syncCurrentIntoFolder() khi chuyển/lưu thư mục.
      let problems = folders[0].problems;
      let activeProblemIdx = folders[0].activeProblemIdx;
      let examMeta = folders[0].examMeta;
      // Khi hộp thoại "In gộp đề" đang mở: các ô cài đặt Đầu đề/Tổng quan chỉnh sửa trực tiếp examMeta của thư mục được chọn ở đó
      // (không cần chuyển thư mục đang mở). null = bình thường (chỉnh thư mục đang mở).
      let printSettingsTarget = null;
      function settingsMeta() { return printSettingsTarget || examMeta; }

      // ghi lại (problems/activeProblemIdx/examMeta hiện tại) vào đúng object thư mục trong mảng folders
      function syncCurrentIntoFolder() {
        const f = folders[activeFolderIdx];
        if (!f) return;
        f.problems = problems;
        f.activeProblemIdx = activeProblemIdx;
        f.examMeta = examMeta;
      }
      // nạp dữ liệu của thư mục idx thành dữ liệu "đang mở" (problems/activeProblemIdx/examMeta)
      function loadFolderIntoCurrent(idx) {
        activeFolderIdx = idx;
        const f = folders[idx];
        problems = f.problems;
        activeProblemIdx = f.activeProblemIdx;
        examMeta = f.examMeta;
      }

      const __SHARE_PARAM_ID = (new URLSearchParams(window.location.search).get('share') || '').trim();
      window.__isShareMode = Boolean(__SHARE_PARAM_ID);
      const STORAGE_KEY = __SHARE_PARAM_ID
        ? `examBuilder_share_session_${__SHARE_PARAM_ID}`
        : 'examBuilder_autosave_v2';
      const LEGACY_STORAGE_KEY = 'examBuilder_autosave_v1'; // định dạng cũ (trước khi có thư mục) — dùng để migrate 1 lần
      let autosaveTimer = null;

      // ---------- official exam letterhead: field <-> examMeta key map ----------
      const EXAM_HEADER_FIELD_MAP = {
        'f-header-org': 'examHeaderOrg',
        'f-header-org-sub': 'examHeaderOrgSub',
        'f-header-examtype': 'examHeaderType',
        'f-header-examtype-color': 'examHeaderTypeColor',
        'f-header-examname': 'examHeaderName',
        'f-header-examname-sub': 'examHeaderNameSub',
        'f-header-subject': 'examHeaderSubject',
        'f-header-duration': 'examHeaderDuration',
        'f-header-duration-note': 'examHeaderDurationNote',
        'f-header-day-label': 'examHeaderDayLabel',
        'f-header-day': 'examHeaderDay',
        'f-header-pages': 'examHeaderPages',
      };
      function syncExamHeaderSettingsUI() {
        const enabledEl = document.getElementById('f-header-enabled');
        const sm = settingsMeta();
        if (enabledEl) enabledEl.checked = !!sm.examHeaderEnabled;
        Object.keys(EXAM_HEADER_FIELD_MAP).forEach(id => {
          const el = document.getElementById(id);
          if (el) el.value = sm[EXAM_HEADER_FIELD_MAP[id]] || '';
        });
        syncStampSettingsUI();
      }

      // ---------- dấu mộc: đồng bộ ô cài đặt <-> examMeta ----------
      const STAMP_SLIDERS = { 'f-stamp-size': ['stampSize', 110, 'px'], 'f-stamp-x': ['stampX', 0, 'px'], 'f-stamp-y': ['stampY', 0, 'px'], 'f-stamp-opacity': ['stampOpacity', 90, '%'], 'f-stamp-rot': ['stampRot', 0, '°'] };
      function syncStampSettingsUI() {
        const sm = settingsMeta();
        const g = id => document.getElementById(id);
        if (g('f-stamp-enabled')) g('f-stamp-enabled').checked = !!sm.stampEnabled;
        if (g('f-stamp-white')) g('f-stamp-white').checked = sm.stampRemoveWhite !== false;
        Object.keys(STAMP_SLIDERS).forEach(id => {
          const el = g(id); if (!el) return;
          const [k, d, u] = STAMP_SLIDERS[id];
          const v = sm[k] == null || sm[k] === '' ? d : sm[k];
          el.value = v;
          const o = el.parentElement.querySelector('output'); if (o) o.textContent = v + u;
        });
        const th = g('f-stamp-thumb');
        if (th) { if (sm.stampImg) { th.src = sm.stampImg; th.style.display = 'block'; } else { th.removeAttribute('src'); th.style.display = 'none'; } }
      }
      // đọc ảnh -> thu nhỏ (tối đa 400px) -> lưu bản gốc (stampRaw) rồi xử lý nền trắng (stampImg)
      function stampLoadFile(file) {
        return new Promise((resolve, reject) => {
          const fr = new FileReader();
          fr.onerror = () => reject(new Error('Không đọc được tệp'));
          fr.onload = () => {
            const img = new Image();
            img.onerror = () => reject(new Error('Tệp không phải ảnh hợp lệ'));
            img.onload = () => {
              const MAX = 400, k = Math.min(1, MAX / Math.max(img.naturalWidth, img.naturalHeight));
              const c = document.createElement('canvas');
              c.width = Math.max(1, Math.round(img.naturalWidth * k)); c.height = Math.max(1, Math.round(img.naturalHeight * k));
              c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
              const keepAlpha = /png|webp|gif|svg/i.test(file.type);
              resolve(keepAlpha ? c.toDataURL('image/png') : c.toDataURL('image/jpeg', 0.92));
            };
            img.src = fr.result;
          };
          fr.readAsDataURL(file);
        });
      }
      function stampProcess(meta) {
        return new Promise(resolve => {
          if (!meta.stampRaw) { meta.stampImg = ''; return resolve(); }
          const img = new Image();
          img.onerror = () => { meta.stampImg = meta.stampRaw; resolve(); };
          img.onload = () => {
            meta.stampAspect = img.naturalHeight / Math.max(1, img.naturalWidth);
            if (meta.stampRemoveWhite === false) { meta.stampImg = meta.stampRaw; return resolve(); }
            try {
              const c = document.createElement('canvas'); c.width = img.naturalWidth; c.height = img.naturalHeight;
              const x = c.getContext('2d'); x.drawImage(img, 0, 0);
              const d = x.getImageData(0, 0, c.width, c.height), a = d.data;
              for (let i = 0; i < a.length; i += 4) {
                const m = Math.min(a[i], a[i + 1], a[i + 2]);
                if (m >= 235) a[i + 3] = 0;
                else if (m > 185) a[i + 3] = Math.round(a[i + 3] * (235 - m) / 50);
              }
              x.putImageData(d, 0, 0);
              meta.stampImg = c.toDataURL('image/png');
            } catch (e) { meta.stampImg = meta.stampRaw; }
            resolve();
          };
          img.src = meta.stampRaw;
        });
      }

      function syncOverviewSettingsUI() {
        const ovEnabled = document.getElementById('ov-enabled');
        const ovNotes = document.getElementById('ov-notes');
        const sm = settingsMeta();
        if (ovEnabled) ovEnabled.checked = !!sm.overviewEnabled;
        if (ovNotes) ovNotes.value = sm.overviewNotes || '';
        const ioImgBelowToggle = document.getElementById('io-img-below-toggle');
        if (ioImgBelowToggle) ioImgBelowToggle.checked = !!examMeta.ioImageBelow;
        syncStorySettingsUI();
      }

      // ---------- kéo-thả sắp xếp lại thứ tự (dùng chung cho tab thư mục & tab bài, kiểu tab Chrome) ----------
      let dragState = null; // { kind:'folder'|'problem', fromIdx }
      // chế độ chọn nhiều bài (xoá hàng loạt / di chuyển) — lưu theo object bài (không theo chỉ số) để không lệch khi mảng thay đổi
      let selectMode = false;
      let selectFolderRef = null;
      let lastPickedIdx = -1;
      const selectedProblems = new Set();
      function attachDragReorder(container, selector, kind, onReorder) {
        container.querySelectorAll(selector).forEach(el => {
          el.addEventListener('dragstart', e => {
            dragState = { kind, fromIdx: +el.dataset.idx };
            el.classList.add('dragging');
            e.dataTransfer.effectAllowed = 'move';
            try { e.dataTransfer.setData('text/plain', ''); } catch (err) { }
          });
          el.addEventListener('dragend', () => {
            el.classList.remove('dragging');
            container.querySelectorAll('.drag-over').forEach(x => x.classList.remove('drag-over'));
            dragState = null;
          });
          el.addEventListener('dragover', e => {
            if (!dragState || dragState.kind !== kind) return;
            e.preventDefault();
            e.dataTransfer.dropEffect = 'move';
            el.classList.add('drag-over');
          });
          el.addEventListener('dragleave', () => el.classList.remove('drag-over'));
          el.addEventListener('drop', e => {
            if (!dragState || dragState.kind !== kind) return;
            e.preventDefault();
            el.classList.remove('drag-over');
            const toIdx = +el.dataset.idx;
            if (dragState.fromIdx !== toIdx) onReorder(dragState.fromIdx, toIdx);
            dragState = null;
          });
        });
      }
      function moveArrayItem(arr, from, to) {
        const item = arr.splice(from, 1)[0];
        arr.splice(to, 0, item);
      }

      let navFolderOpen = true;
      // ---------- quản lý thư mục (mỗi thư mục = 1 nhóm bài cùng chủ đề, giống 1 "đề thi" riêng) ----------
      function renderFolderTabs() {
        const row = document.getElementById('folderTabsRow');
        if (!row) return;
        const stash = document.getElementById('navStash'), pRow = document.getElementById('problemTabsRow'), pBulk = document.getElementById('problemBulkBar');
        if (stash && pRow && pBulk) stash.append(pBulk, pRow);
        row.innerHTML = folders.map((f, i) => {
          const act = i === activeFolderIdx, open = act && navFolderOpen;
          return `
      <div class="folder-chip${act ? ' active' : ''}${open ? ' open' : ''}" role="button" tabindex="0" draggable="true" data-idx="${i}" data-action="switch-folder" style="--folder-color:${f.color}" title="${esc(f.name)}">
        <span class="folder-chevron nav-text" data-idx="${i}" data-action="toggle-folder"><i class="fa-solid fa-chevron-right"></i></span>
        <i class="fa-solid ${open ? 'fa-folder-open' : 'fa-folder'} folder-chip-icon"></i>
        <span class="folder-chip-name nav-text" data-idx="${i}" data-action="rename-folder">${esc(f.name)}</span>
        <span class="folder-chip-count nav-text">${act ? problems.length : f.problems.length}</span>
        <span class="chip-ops nav-text">
          <span class="chip-op" data-idx="${i}" data-action="edit-folder" title="Đổi tên"><i class="fa-solid fa-pen"></i></span>
          ${folders.length > 1 ? `<span class="chip-op danger" data-idx="${i}" data-action="delete-folder" title="Xoá thư mục"><i class="fa-solid fa-xmark"></i></span>` : ''}
        </span>
      </div>${open ? `<div class="nav-children" data-slot="problems" style="--folder-color:${f.color}"></div>` : ''}`;
        }).join('') + `<button class="folder-add-btn" data-action="add-folder" title="Thêm thư mục"><i class="fa-solid fa-folder-plus"></i> <span class="nav-text">Thư mục mới</span></button>`;
        const slot = row.querySelector('[data-slot="problems"]');
        if (slot && pRow && pBulk) slot.append(pBulk, pRow);
        row.querySelectorAll('[data-action="switch-folder"]').forEach(btn => {
          btn.addEventListener('click', e => { if (e.target.closest('[data-action="delete-folder"]')) return; const i = +btn.dataset.idx; if (i !== activeFolderIdx) navFolderOpen = true; switchToFolder(i); });
        });
        row.querySelectorAll('[data-action="edit-folder"]').forEach(b => {
          b.addEventListener('click', e => { e.stopPropagation(); renameFolder(+b.dataset.idx); });
        });
        row.querySelectorAll('[data-action="switch-folder"]').forEach(el => {
          el.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target === el) switchToFolder(+el.dataset.idx); });
        });
        row.querySelectorAll('[data-action="rename-folder"]').forEach(span => {
          span.addEventListener('dblclick', e => { e.stopPropagation(); renameFolder(+span.dataset.idx); });
        });
        row.querySelectorAll('[data-action="delete-folder"]').forEach(btn => {
          btn.addEventListener('click', e => { e.stopPropagation(); deleteFolder(+btn.dataset.idx); });
        });
        row.querySelectorAll('[data-action="toggle-folder"]').forEach(b => {
          b.addEventListener('click', e => {
            e.stopPropagation();
            const i = +b.dataset.idx;
            if (i === activeFolderIdx) { navFolderOpen = !navFolderOpen; renderFolderTabs(); renderProblemTabs(); }
            else { navFolderOpen = true; switchToFolder(i); }
          });
        });
        const add = row.querySelector('[data-action="add-folder"]');
        if (add) add.addEventListener('click', addFolder);
        updateNavSummary();
        attachDragReorder(row, '.folder-chip', 'folder', reorderFolders);
        attachProblemDropOnFolders(row);
      }

      function switchToFolder(idx) {
        if (idx === activeFolderIdx) return;
        problems[activeProblemIdx].state = collectState();
        syncCurrentIntoFolder();
        loadFolderIntoCurrent(idx);
        applyState(problems[activeProblemIdx].state);
        renderFolderTabs();
        renderProblemTabs();
        syncOverviewSettingsUI();
        syncExamHeaderSettingsUI();
        scheduleAutosave();
        scheduleAutoRetranslate();
      }

      function addFolder() {
        problems[activeProblemIdx].state = collectState();
        syncCurrentIntoFolder();
        const color = FOLDER_COLORS[folders.length % FOLDER_COLORS.length];
        const folder = makeFolder('Thư mục ' + (folders.length + 1), color);
        const keepOrg = document.getElementById('f-org').value;
        const keepOrgSub = document.getElementById('f-org-sub').value;
        folder.problems[0].state = blankState(keepOrg, keepOrgSub);
        folders.push(folder);
        loadFolderIntoCurrent(folders.length - 1);
        applyState(problems[activeProblemIdx].state);
        renderFolderTabs();
        renderProblemTabs();
        syncOverviewSettingsUI();
        syncExamHeaderSettingsUI();
        scheduleAutosave();
        scheduleAutoRetranslate();
      }

      async function deleteFolder(idx) {
        if (folders.length <= 1) { await pokeAlert('Đề thi cần có ít nhất 1 thư mục.'); return; }
        if (!await pokeConfirm(`Xoá thư mục "${folders[idx].name}" cùng toàn bộ ${folders[idx].problems.length} bài bên trong? Không thể hoàn tác.`, { okText: 'Xoá thư mục', danger: true })) return;
        folders.splice(idx, 1);
        if (activeFolderIdx >= folders.length) activeFolderIdx = folders.length - 1;
        else if (idx < activeFolderIdx) activeFolderIdx = activeFolderIdx - 1;
        loadFolderIntoCurrent(activeFolderIdx);
        applyState(problems[activeProblemIdx].state);
        renderFolderTabs();
        renderProblemTabs();
        syncOverviewSettingsUI();
        syncExamHeaderSettingsUI();
        scheduleAutosave();
        scheduleAutoRetranslate();
      }

      async function renameFolder(idx) {
        const name = await pokePrompt('Đổi tên thư mục:', folders[idx].name);
        if (name && name.trim()) {
          folders[idx].name = name.trim();
          renderFolderTabs();
          scheduleAutosave();
        }
      }

      function reorderFolders(from, to) {
        syncCurrentIntoFolder();
        const activeObj = folders[activeFolderIdx];
        moveArrayItem(folders, from, to);
        activeFolderIdx = folders.indexOf(activeObj);
        renderFolderTabs();
        scheduleAutosave();
        scheduleAutoRetranslate();
      }

      function reorderProblems(from, to) {
        const activeObj = problems[activeProblemIdx];
        moveArrayItem(problems, from, to);
        activeProblemIdx = problems.indexOf(activeObj);
        renderProblemTabs();
        scheduleAutosave();
        scheduleAutoRetranslate();
      }

      // ---------- thanh điều hướng dọc: lọc bài, thu gọn, phím tắt ----------
      function updateNavSummary() {
        const el = document.getElementById('navSummary');
        if (!el) return;
        const total = folders.reduce((s, f, i) => s + (i === activeFolderIdx ? problems.length : f.problems.length), 0);
        el.textContent = folders.length + ' thư mục · ' + total + ' bài';
      }
      function applyProblemFilter() {
        const inp = document.getElementById('navFilter'), row = document.getElementById('problemTabsRow');
        if (!inp || !row) return;
        const show = problems.length > 8;
        inp.style.display = show ? '' : 'none';
        if (!show && inp.value) inp.value = '';
        const q = inp.value.trim().toLowerCase();
        row.querySelectorAll('.poke-chip').forEach(c => { c.style.display = (!q || (c.dataset.q || '').includes(q)) ? '' : 'none'; });
      }
      (function initNavSidebar() {
        const nav = document.getElementById('navSidebar'), btn = document.getElementById('navCollapse');
        const hdr = document.querySelector('header.poke-topbar');
        const setH = () => document.documentElement.style.setProperty('--hdr-h', (hdr ? hdr.offsetHeight : 72) + 'px');
        setH(); window.addEventListener('resize', setH);
        if (window.ResizeObserver && hdr) new ResizeObserver(setH).observe(hdr);
        const dock = document.getElementById('navDock');
        const place = () => { nav.style.left = window.innerWidth >= 1024 ? dock.getBoundingClientRect().left + 'px' : ''; };
        window.addEventListener('resize', place);
        if (window.ResizeObserver) { new ResizeObserver(place).observe(dock); new ResizeObserver(place).observe(document.body); }
        const setNav = c => {
          document.documentElement.style.setProperty('--nav-w', c ? '68px' : '264px');
          nav.classList.toggle('nav-collapsed', c);
          requestAnimationFrame(place); setTimeout(place, 220);
          btn.querySelector('i').className = 'fa-solid ' + (c ? 'fa-angles-right' : 'fa-angles-left');
          
          try { localStorage.setItem('examNavCollapsed', c ? '1' : '0'); } catch (e) { }
        };
        let c0 = false; try { c0 = localStorage.getItem('examNavCollapsed') === '1'; } catch (e) { }
        setNav(c0);
        btn.addEventListener('click', () => setNav(!nav.classList.contains('nav-collapsed')));
        place();
        document.getElementById('navFilter').addEventListener('input', applyProblemFilter);
        document.getElementById('navKeys').addEventListener('click', toggleKbdSheet);
        document.getElementById('navNew').addEventListener('click', () => { if (!selectMode) addProblem(); });
        document.addEventListener('keydown', e => {
          if (!e.altKey || e.ctrlKey || e.metaKey || e.shiftKey || selectMode) return;
          if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
          const n = activeProblemIdx + (e.key === 'ArrowDown' ? 1 : -1);
          if (n < 0 || n >= problems.length) return;
          e.preventDefault(); switchToProblem(n);
        });
      })();

      // ---------- phím tắt toàn trang + bảng phím tắt ----------
      const KBD_SECTIONS = [
        {
          id: 'nav', label: 'Điều hướng & Menu tròn', rows: [
            ['Mở Menu vòng tròn đồng hồ (mọi nơi)', ['Chuột phải']],
            ['Bật / tắt Menu vòng tròn', ['Alt + Q', 'Ctrl + Shift + Space']],
            ['Chuyển vòng lặp giữa các trang', ['Alt + `', 'Ctrl + Shift + →']],
            ['Chọn mục trong Menu vòng tròn', ['1…8', '↑ ↓ ← →', 'Enter']],
            ['Mở bảng lệnh nhanh (Command Palette)', ['Ctrl + K']],
            ['Mở / đóng bảng phím tắt này', ['Ctrl + /']],
            ['Đóng hộp thoại / popup / menu đang mở', ['Esc']],
          ]
        },
        {
          id: 'manage', label: 'Bài tập & Thư mục', rows: [
            ['Bài mới', ['Ctrl + Alt + N']],
            ['Thư mục mới', ['Ctrl + Alt + F']],
            ['Nhân bản bài đang mở', ['Ctrl + Alt + D']],
            ['Chuyển tới bài số 1–9', ['Ctrl + Alt + 1…9']],
            ['Bài trước / sau', ['Alt + ↑ / ↓']],
            ['Thư mục trước / sau', ['Ctrl + Alt + ↑ / ↓']],
            ['Tìm nhanh cài đặt (tab Cài đặt)', ['/']],
          ]
        },
        {
          id: 'io', label: 'AI, Lưu trữ & In ấn', rows: [
            ['Biên dịch nhanh nội dung vừa copy', ['Ctrl + Alt + V']],
            ['Biên dịch trong ô Nhập AI', ['Ctrl + Enter']],
            ['Dán ảnh trực tiếp vào AI Studio', ['Ctrl + V']],
            ['Gửi / xuống dòng trong AI Studio', ['Enter', 'Shift + Enter']],
            ['Mở file .json', ['Ctrl + O']],
            ['Lưu file .json', ['Ctrl + S']],
            ['Lưu nhanh (ghi đè bản cũ)', ['Ctrl + Shift + S']],
            ['Sao lưu nhanh (giữ 10 bản)', ['Ctrl + Alt + S']],
            ['Xem / khôi phục bản sao lưu', ['Ctrl + Alt + R']],
            ['In bài đang mở', ['Ctrl + P']],
            ['In gộp nhiều bài', ['Ctrl + Shift + P']],
            ['Chuyển bước hộp thoại In', ['Alt + ← / →']],
          ]
        },
        {
          id: 'edit', label: 'Soạn thảo, LaTeX & Watermark', rows: [
            ['In đậm / in nghiêng', ['Ctrl + B', 'Ctrl + I']],
            ['Chèn công thức (hộp thoại)', ['Ctrl + M']],
            ['Gợi ý & chèn nhanh LaTeX', ['\\', '↑ / ↓', 'Tab / Enter']],
            ['Chèn khung code', ['Ctrl + E']],
            ['Chèn ảnh / chèn bảng', ['Ctrl + Alt + A', 'Ctrl + Alt + B']],
            ['Tô nền vàng', ['Ctrl + Shift + H']],
            ['Căn trái / giữa / phải', ['Ctrl + Alt + L / E / R']],
            ['Hoàn tác / làm lại', ['Ctrl + Z', 'Ctrl + Y']],
            ['Thụt lề / bỏ thụt lề code (4 khoảng trắng)', ['Tab', 'Shift + Tab']],
            ['Xoay góc watermark (±5° / giữ Shift ±1°)', ['↑ / ↓ / ← / →']],
            ['Đặt góc watermark về 0°', ['Home']],
          ]
        },
        {
          id: 'testgen', label: 'Sinh bộ test Studio', rows: [
            ['Sinh xem trước toàn bộ bộ test', ['Ctrl + Enter']],
            ['Duyệt nhanh test trước / sau', ['↑ / ↓']],
            ['Hoàn tác / làm lại khối & Subtask', ['Ctrl + Z', 'Ctrl + Y']],
            ['Thụt lề 4 dấu cách (gen / solve)', ['Tab']],
            ['Đóng cửa sổ Stress / Verify / Tour', ['Esc']],
          ]
        },
        {
          id: 'stress', label: 'Stress Arena', rows: [
            ['Chạy Stress Test ngay', ['Ctrl + Enter']],
            ['Dừng Stress Test đang chạy', ['Esc']],
            ['Duyệt qua lại ca test kết quả', ['↑ / ↓']],
            ['Thụt lề 4 dấu cách (Gen / Sol / Brute)', ['Tab']],
          ]
        },
        {
          id: 'guide', label: 'Tour, Đồ họa & Hướng dẫn', rows: [
            ['Tìm kiếm trên trang Hướng dẫn', ['Ctrl + K', '/']],
            ['Chuyển bước Tour hướng dẫn', ['← / →']],
            ['Về bước đầu / cuối (Tour Soạn đề)', ['Home', 'End']],
            ['Tăng / giảm mức đồ họa Manual', ['↑ / ↓ / ← / →']],
            ['Đóng Tour hướng dẫn', ['Esc']],
          ]
        },
      ];
      function toggleKbdSheet() {
        const old = document.getElementById('kbdSheet');
        if (old) { old.remove(); return; }
        const escK = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
        const total = KBD_SECTIONS.reduce((sum, sec) => sum + sec.rows.length, 0);
        const ov = document.createElement('div');
        ov.id = 'kbdSheet'; ov.className = 'no-print';
        ov.innerHTML =
          '<div class="kbd-card" role="dialog" aria-modal="true" aria-label="Bảng phím tắt">' +
            '<h3>' +
              '<span><i class="fa-solid fa-keyboard"></i> Phím tắt PokéLab <small class="kbd-count">' + total + '</small></span>' +
              '<span class="kbd-x" title="Đóng (Esc)">✕</span>' +
            '</h3>' +
            '<div class="kbd-tools">' +
              '<div class="kbd-search-wrap">' +
                '<i class="fa-solid fa-magnifying-glass"></i>' +
                '<input type="search" class="kbd-search" placeholder="Lọc phím tắt… (vd: vòng tròn, latex, stress, in)" autocomplete="off">' +
              '</div>' +
              '<div class="kbd-chips">' +
                '<button type="button" class="kbd-chip on" data-kcat="all">Tất cả (' + total + ')</button>' +
                KBD_SECTIONS.map(sec => '<button type="button" class="kbd-chip" data-kcat="' + sec.id + '">' + escK(sec.label) + '</button>').join('') +
              '</div>' +
            '</div>' +
            '<div class="kbd-grid" id="kbdGrid"></div>' +
            '<div class="kbd-foot">' +
              '<span>Mẹo: <b>Chuột phải</b> ở mọi nơi để mở Menu vòng tròn · <b>Alt + `</b> để xoay vòng trang</span>' +
              '<span>Nhấn <kbd>Ctrl + /</kbd> hoặc <kbd>Esc</kbd> để đóng</span>' +
            '</div>' +
          '</div>';
        const grid = ov.querySelector('#kbdGrid');
        const searchInp = ov.querySelector('.kbd-search');
        let activeCat = 'all';
        function renderRows() {
          const q = (searchInp.value || '').trim().toLowerCase();
          let html = '';
          let shown = 0;
          for (const sec of KBD_SECTIONS) {
            if (activeCat !== 'all' && sec.id !== activeCat) continue;
            const matched = sec.rows.filter(r => {
              if (!q) return true;
              const hay = (sec.label + ' ' + r[0] + ' ' + r[1].join(' ')).toLowerCase();
              return hay.includes(q);
            });
            if (!matched.length) continue;
            html += '<div class="kbd-grp">' + escK(sec.label) + ' <span class="kbd-grp-n">' + matched.length + '</span></div>';
            for (const [desc, keys] of matched) {
              shown++;
              html += '<div class="kbd-row"><span>' + escK(desc) + '</span><span class="kbd-keys">' +
                keys.map(k => '<kbd>' + escK(k) + '</kbd>').join('') + '</span></div>';
            }
          }
          grid.innerHTML = shown
            ? html
            : '<div class="kbd-empty">Không tìm thấy phím tắt khớp từ khóa “' + escK(q) + '”.</div>';
        }
        ov.querySelectorAll('.kbd-chip').forEach(btn => {
          btn.addEventListener('click', () => {
            activeCat = btn.dataset.kcat;
            ov.querySelectorAll('.kbd-chip').forEach(b => b.classList.toggle('on', b === btn));
            renderRows();
          });
        });
        searchInp.addEventListener('input', renderRows);
        ov.addEventListener('mousedown', e => { if (e.target === ov || e.target.closest('.kbd-x')) ov.remove(); });
        renderRows();
        document.body.appendChild(ov);
        setTimeout(() => searchInp.focus(), 40);
      }
      // ---------- sao lưu nhanh vào localStorage (giữ 10 bản gần nhất) ----------
      const BACKUP_KEY = 'examBuilder_backups_v1', BACKUP_MAX = 10;
      function readBackups() { try { const a = JSON.parse(localStorage.getItem(BACKUP_KEY) || '[]'); return Array.isArray(a) ? a : []; } catch (e) { return []; } }
      function navToast(msg, bad) {
        if (typeof window.showPokeToast === 'function') {
          window.showPokeToast(msg, { tone: bad ? 'err' : 'ok' });
          return;
        }
        const old = document.getElementById('navToast'); if (old) old.remove();
        const d = document.createElement('div'); d.id = 'navToast'; d.className = 'no-print'; d.textContent = msg;
        d.style.cssText = 'position:fixed;left:50%;bottom:26px;transform:translateX(-50%);z-index:10000;padding:.65rem 1.1rem;border-radius:.9rem;font:600 .86rem/1.4 "Be Vietnam Pro",sans-serif;color:#fff;box-shadow:0 14px 30px -12px rgba(0,0,0,.5);background:' + (bad ? '#DC2626' : '#0F766E');
        document.body.appendChild(d); setTimeout(() => d.remove(), 2800);
      }
      function fmtBackupTime(ts) { const d = new Date(ts), z = n => String(n).padStart(2, '0'); return z(d.getHours()) + ':' + z(d.getMinutes()) + ':' + z(d.getSeconds()) + ' · ' + z(d.getDate()) + '/' + z(d.getMonth() + 1) + '/' + d.getFullYear(); }
      function backupNow(label, silent) {
        try { problems[activeProblemIdx].state = collectState(); syncCurrentIntoFolder(); } catch (e) { }
        const snap = { t: Date.now(), label: label || '', folders: JSON.parse(JSON.stringify(folders)), activeFolderIdx };
        let list = readBackups(); list.unshift(snap); list = list.slice(0, BACKUP_MAX);
        let saved = false;
        while (list.length) { try { localStorage.setItem(BACKUP_KEY, JSON.stringify(list)); saved = true; break; } catch (e) { list.pop(); } }
        if (saved && list[0] && list[0].t === snap.t) {
          saveToLocalStorage();
          if (!silent) navToast('Đã sao lưu lúc ' + fmtBackupTime(snap.t).split(' · ')[0] + ' · đang giữ ' + list.length + ' bản', false);
        } else if (!silent) navToast('Bộ nhớ trình duyệt đã đầy — hãy dùng Lưu .json', true);
        return saved;
      }
      // Ctrl+Shift+S: 1 ô lưu duy nhất — xoá bản cũ, ghi bản mới
      const QUICK_KEY = 'examBuilder_quicksave_v1';
      function readQuick() { try { const o = JSON.parse(localStorage.getItem(QUICK_KEY) || 'null'); return o && Array.isArray(o.folders) ? o : null; } catch (e) { return null; } }
      function quickSave() {
        try { problems[activeProblemIdx].state = collectState(); syncCurrentIntoFolder(); } catch (e) { }
        const snap = { t: Date.now(), label: 'Lưu nhanh', folders: JSON.parse(JSON.stringify(folders)), activeFolderIdx };
        const oldRaw = localStorage.getItem(QUICK_KEY);
        try {
          localStorage.removeItem(QUICK_KEY);               // xoá bản cũ trước để có chỗ cho bản mới
          localStorage.setItem(QUICK_KEY, JSON.stringify(snap));
          saveToLocalStorage();
          navToast('Đã lưu nhanh lúc ' + fmtBackupTime(snap.t).split(' · ')[0] + ' (đã thay bản cũ)', false);
        } catch (e) {
          if (oldRaw) { try { localStorage.setItem(QUICK_KEY, oldRaw); } catch (e2) { } }  // lỗi: giữ lại bản cũ
          navToast('Bộ nhớ trình duyệt đã đầy — chưa lưu được, bản cũ vẫn giữ nguyên', true);
        }
      }
      function restoreBackup(snap) {
        backupNow('Trước khi khôi phục', true);
        folders = JSON.parse(JSON.stringify(snap.folders));
        activeFolderIdx = Math.min(snap.activeFolderIdx || 0, folders.length - 1);
        loadFolderIntoCurrent(activeFolderIdx);
        applyState(problems[activeProblemIdx].state);
        renderFolderTabs(); renderProblemTabs(); syncOverviewSettingsUI(); syncExamHeaderSettingsUI();
        saveToLocalStorage();
        navToast('Đã khôi phục bản ' + fmtBackupTime(snap.t).split(' · ')[0], false);
      }
      function openBackupList() {
        const old = document.getElementById('kbdSheet'); if (old) old.remove();
        const list = readBackups();
        const ov = document.createElement('div'); ov.id = 'kbdSheet'; ov.className = 'no-print';
        const esc2 = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
        const quick = readQuick();
        const quickRow = quick ? (() => {
          const np = quick.folders.reduce((s, f) => s + ((f.problems || []).length), 0);
          return '<div class="kbd-row" style="grid-column:1/-1;background:#F0FDFA;border-radius:.7rem;padding:.4rem .6rem"><span><b>Lưu nhanh · ' + fmtBackupTime(quick.t) + '</b><br><small style="color:#64748B">' + quick.folders.length + ' thư mục · ' + np + ' bài · mỗi lần Ctrl+Shift+S sẽ thay bản này</small></span>' +
            '<span><button class="bk-btn" data-q="1">Khôi phục</button> <button class="bk-btn bk-del" data-dq="1" title="Xoá bản này">✕</button></span></div>';
        })() : '';
        const rows = quickRow + list.map((b, i) => {
          const nf = (b.folders || []).length, np = (b.folders || []).reduce((s, f) => s + ((f.problems || []).length), 0);
          return '<div class="kbd-row" style="grid-column:1/-1"><span><b>' + fmtBackupTime(b.t) + '</b><br><small style="color:#64748B">' + nf + ' thư mục · ' + np + ' bài' + (b.label ? ' · ' + esc2(b.label) : '') + '</small></span>' +
            '<span><button class="bk-btn" data-r="' + i + '">Khôi phục</button> <button class="bk-btn bk-del" data-d="' + i + '" title="Xoá bản này">✕</button></span></div>';
        }).join('');
        ov.innerHTML = '<div class="kbd-card"><h3><span><i class="fa-solid fa-clock-rotate-left"></i> Bản sao lưu trong trình duyệt</span><span class="kbd-x" title="Đóng (Esc)">✕</span></h3><div class="kbd-grid">' +
          (rows || '<div class="kbd-row" style="grid-column:1/-1">Chưa có bản sao lưu nào. Bấm <kbd>Ctrl + Alt + S</kbd> để tạo.</div>') + '</div></div>';
        ov.addEventListener('mousedown', e => { if (e.target === ov || e.target.closest('.kbd-x')) ov.remove(); });
        ov.addEventListener('click', e => {
          const r = e.target.closest('[data-r]'), d = e.target.closest('[data-d]'), q = e.target.closest('[data-q]'), dq = e.target.closest('[data-dq]');
          if (q) { ov.remove(); restoreBackup(readQuick()); }
          else if (dq) { localStorage.removeItem(QUICK_KEY); openBackupList(); }
          else if (r) { const snap = list[+r.dataset.r]; ov.remove(); restoreBackup(snap); }
          else if (d) {
            const l2 = readBackups(); l2.splice(+d.dataset.d, 1);
            try { localStorage.setItem(BACKUP_KEY, JSON.stringify(l2)); } catch (er) { }
            openBackupList();
          }
        });
        document.body.appendChild(ov);
      }
      // Ctrl+Alt+V: đọc clipboard -> điền vào ô Nhập AI -> bấm Biên dịch, không cần dán
      async function quickCompileClipboard() {
        let txt = null;
        try { txt = await navigator.clipboard.readText(); } catch (e) { txt = null; }
        openImportPanel('text');
        const ta = document.getElementById('importText'), st = document.getElementById('importStatus');
        if (txt === null) { ta.focus(); navToast('Trình duyệt chưa cho đọc clipboard — hãy dán (Ctrl+V) rồi bấm Ctrl+Enter', true); return; }
        if (!txt.trim()) { navToast('Clipboard đang trống — hãy copy nội dung đề trước', true); return; }
        backupNow('Trước khi biên dịch nhanh', true);   // an toàn: bài đang mở có thể bị điền đè
        ta.value = txt;
        ta.dispatchEvent(new Event('input', { bubbles: true }));
        document.getElementById('importCompile').click();
        setTimeout(() => {
          const msg = (st.textContent || '').trim();
          navToast(msg ? msg.slice(0, 110) : 'Đã biên dịch nội dung vừa copy', msg.startsWith('Không'));
        }, 60);
      }
      (function initGlobalShortcuts() {
        const clickId = id => { const b = document.getElementById(id); if (b) b.click(); };
        document.addEventListener('keydown', e => {
          if (e.key === 'Escape') { const s = document.getElementById('kbdSheet'); if (s) s.remove(); return; }
          if (e.defaultPrevented || !(e.ctrlKey || e.metaKey)) return;
          const c = e.code, k = e.key.toLowerCase();
          let act = null;
          if (c === 'Slash') act = toggleKbdSheet;
          else if (document.getElementById('kbdSheet') || document.querySelector('.pokewin-overlay')) return; // đang mở hộp thoại
          else if (e.altKey && !e.shiftKey) {
            if (c === 'KeyN') act = () => { if (!selectMode) addProblem(); };
            else if (c === 'KeyF') act = () => addFolder();
            else if (c === 'KeyD') act = () => { if (!selectMode) duplicateProblem(); };
            else if (c === 'KeyS') act = () => backupNow();
            else if (c === 'KeyV') act = quickCompileClipboard;
            else if (c === 'KeyR') act = openBackupList;
            else if (c === 'ArrowUp' || c === 'ArrowDown') act = () => {
              const n = activeFolderIdx + (c === 'ArrowDown' ? 1 : -1);
              if (n >= 0 && n < folders.length) { navFolderOpen = true; switchToFolder(n); }
            };
            else if (/^Digit[1-9]$/.test(c)) act = () => { const n = +c.slice(5) - 1; if (n < problems.length) switchToProblem(n); };
          } else if (!e.altKey && !e.shiftKey) {
            if (k === 's') act = () => clickId('btnExportJSON');
            else if (k === 'o') act = () => clickId('btnImportJSON');
            else if (k === 'p') act = () => clickId('btnPrint');
            else if (k === 'enter' && document.activeElement && document.activeElement.id === 'importText') act = () => clickId('importCompile');
          } else if (e.shiftKey && !e.altKey && k === 'p') act = () => clickId('btnPrintAll');
          else if (e.shiftKey && !e.altKey && k === 's') act = quickSave;
          if (act) { e.preventDefault(); act(); }
        });
      })();

      const _chipPokeMap = new WeakMap();
      function renderProblemTabs() {
        const row = document.getElementById('problemTabsRow');
        // đổi sang thư mục khác (hoặc chỉ còn 1 bài) thì tự thoát chế độ chọn nhiều
        if (selectMode && (selectFolderRef !== folders[activeFolderIdx] || problems.length < 2)) {
          selectMode = false;
          selectedProblems.clear();
          lastPickedIdx = -1;
        }
        // bỏ khỏi danh sách chọn những bài không còn tồn tại
        Array.from(selectedProblems).forEach(p => { if (!problems.includes(p)) selectedProblems.delete(p); });
        const sel = selectMode;
        const keepScroll = row.scrollLeft;
        function getChipPoke(p, i) {
          if (window.PokeDexRand && typeof window.PokeDexRand.pick === 'function') {
            if (!_chipPokeMap.has(p)) {
              const pk = window.PokeDexRand.pick();
              _chipPokeMap.set(p, pk);
              // Fetch real Pokémon name & update matching chip label smoothly once loaded
              window.PokeDexRand.resolveName(pk.id).then(nm => {
                const cur = _chipPokeMap.get(p);
                if (!nm || !cur || cur.id !== pk.id) return;
                cur.name = nm;
                document.querySelectorAll(`.poke-chip[data-poke-id="${pk.id}"] .poke-chip-name`).forEach(el => {
                  el.textContent = nm;
                });
              });
            }
            return _chipPokeMap.get(p);
          }
          return POKEMON_THEME[i % POKEMON_THEME.length];
        }
        row.innerHTML = problems.map((p, i) => {
          const poke = getChipPoke(p, i);
          const pColor = poke.color || '#0EA5E9';
          const pName = poke.name || `Pokémon #${poke.id}`;
          const realTitle = (i === activeProblemIdx)
            ? (document.getElementById('f-title')?.value || '')
            : ((p.state && p.state.meta && p.state.meta['f-title']) || '');
          const picked = sel && selectedProblems.has(p);
          return `
      <div class="poke-chip${i === activeProblemIdx ? ' active' : ''}${sel ? ' selecting' : ''}${picked ? ' picked' : ''}" role="button" tabindex="0" draggable="${sel ? 'false' : 'true'}" data-idx="${i}" data-poke-id="${poke.id}" data-action="switch" data-q="${esc((pName + ' ' + (realTitle || p.name)).toLowerCase())}" style="--poke-color:${pColor}" title="${esc(realTitle || p.name)}">
        ${sel ? `<span class="poke-chip-check">${picked ? '✓' : ''}</span>` : ''}
        <span class="poke-chip-avatar"><img data-pk-rand-done="1" data-pk-chip-id="${poke.id}" crossorigin="anonymous" src="${pokeSprite(poke.id)}" alt="${esc(pName)}" loading="lazy" onerror="this.style.display='none'"></span>
        <span class="poke-chip-text nav-text">
          <span class="poke-chip-name" data-idx="${i}" data-action="rename" style="color:${pColor}">${esc(pName)}</span>
          <span class="poke-chip-sub">${esc(realTitle || p.name)}</span>
        </span>
        ${!sel ? `<span class="chip-ops nav-text">
          <span class="chip-op" data-idx="${i}" data-action="edit-problem" title="Đổi tên"><i class="fa-solid fa-pen"></i></span>
          ${problems.length > 1 ? `<span class="chip-op danger" data-idx="${i}" data-action="delete" title="Xoá bài"><i class="fa-solid fa-xmark"></i></span>` : ''}
        </span>` : ''}
      </div>
    `;
        }).join('') + (sel ? '' : `
      <div class="nav-actions">
        <button class="poke-tool-btn" data-action="add" title="Thêm bài mới"><i class="fa-solid fa-plus"></i> Thêm bài</button>
        <button class="poke-tool-btn" data-action="duplicate" title="Nhân bản bài đang mở"><i class="fa-solid fa-copy"></i> Nhân bản</button>
        ${problems.length > 1 ? `<button class="poke-tool-btn" data-action="select-mode" title="Chọn nhiều bài"><i class="fa-solid fa-square-check"></i> Chọn nhiều</button>` : ''}
      </div>
    `);
        // Sample real dominant color from each chip's Pokémon artwork & tint its chip border/name!
        if (window.PokeDexRand) {
          row.querySelectorAll('img[data-pk-chip-id]').forEach(im => {
            const pid = Number(im.getAttribute('data-pk-chip-id'));
            const chip = im.closest('.poke-chip');
            const nameEl = chip && chip.querySelector('.poke-chip-name');
            const probObj = chip ? problems[+chip.dataset.idx] : null;
            const applyChipHex = (hex) => {
              if (!hex || !chip) return;
              chip.style.setProperty('--poke-color', hex);
              if (nameEl) nameEl.style.color = hex;
              if (probObj && _chipPokeMap.has(probObj)) _chipPokeMap.get(probObj).color = hex;
            };
            const onLd = () => {
              const hx = window.PokeDexRand.sampleDominantHex(im, pid);
              if (hx) applyChipHex(hx);
            };
            if (im.complete && im.naturalWidth > 0) onLd();
            else im.addEventListener('load', onLd, { once: true });
          });
        }
        row.querySelectorAll('[data-action="switch"]').forEach(btn => {
          btn.addEventListener('click', e => {
            if (selectMode) { togglePickProblem(+btn.dataset.idx, e.shiftKey); return; }
            if (e.target.dataset.action === 'delete') return;
            switchToProblem(+btn.dataset.idx);
          });
        });
        if (!sel) {
          row.querySelectorAll('[data-action="edit-problem"]').forEach(b => {
            b.addEventListener('click', e => { e.stopPropagation(); renameProblem(+b.dataset.idx); });
          });
          row.querySelectorAll('[data-action="switch"]').forEach(el => {
            el.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target === el) switchToProblem(+el.dataset.idx); });
          });
          row.querySelectorAll('[data-action="rename"]').forEach(span => {
            span.addEventListener('dblclick', e => { e.stopPropagation(); renameProblem(+span.dataset.idx); });
          });
          row.querySelectorAll('[data-action="delete"]').forEach(btn => {
            btn.addEventListener('click', e => { e.stopPropagation(); deleteProblem(+btn.dataset.idx); });
          });
          const dup = row.querySelector('[data-action="duplicate"]');
          if (dup) dup.addEventListener('click', duplicateProblem);
          const add = row.querySelector('[data-action="add"]');
          if (add) add.addEventListener('click', addProblem);
          const selBtn = row.querySelector('[data-action="select-mode"]');
          if (selBtn) selBtn.addEventListener('click', enterSelectMode);
          attachDragReorder(row, '.poke-chip', 'problem', reorderProblems);
        }
        updateNavSummary();
        applyProblemFilter();
        const sc = document.getElementById('folderTabsRow'), act = row.querySelector('.poke-chip.active');
        if (sc && act && act.offsetParent) {
          const ar = act.getBoundingClientRect(), sr = sc.getBoundingClientRect();
          if (ar.top < sr.top + 4) sc.scrollTop -= (sr.top + 4 - ar.top);
          else if (ar.bottom > sr.bottom - 4) sc.scrollTop += ar.bottom - sr.bottom + 4;
        }
        renderBulkBar();
      }

      // ---------- chọn nhiều bài: xoá hàng loạt + di chuyển sang thư mục khác ----------
      function enterSelectMode() {
        if (problems.length < 2) return;
        // lưu lại nội dung bài đang mở trước khi thao tác hàng loạt
        problems[activeProblemIdx].state = collectState();
        selectMode = true;
        selectFolderRef = folders[activeFolderIdx];
        selectedProblems.clear();
        lastPickedIdx = -1;
        renderProblemTabs();
      }

      function exitSelectMode() {
        selectMode = false;
        selectedProblems.clear();
        lastPickedIdx = -1;
        renderProblemTabs();
      }

      function togglePickProblem(idx, range) {
        if (range && lastPickedIdx >= 0) {
          const a = Math.min(lastPickedIdx, idx), b = Math.max(lastPickedIdx, idx);
          for (let k = a; k <= b; k++) selectedProblems.add(problems[k]);
        } else {
          const p = problems[idx];
          if (selectedProblems.has(p)) selectedProblems.delete(p); else selectedProblems.add(p);
        }
        lastPickedIdx = idx;
        renderProblemTabs();
      }

      function renderBulkBar() {
        const bar = document.getElementById('problemBulkBar');
        if (!bar) return;
        if (!selectMode) { bar.style.display = 'none'; bar.innerHTML = ''; return; }
        const n = selectedProblems.size;
        const canMove = folders.length >= 2;
        bar.style.display = 'flex';
        bar.innerHTML = `
      <span class="bulk-count">Đã chọn <b>${n}</b>/${problems.length} bài</span>
      <button type="button" class="bulk-btn" data-bulk="all">Chọn tất cả</button>
      <button type="button" class="bulk-btn" data-bulk="none"${n ? '' : ' disabled'}>Bỏ chọn</button>
      <button type="button" class="bulk-btn primary" data-bulk="move"${(n && canMove) ? '' : ' disabled'} title="${canMove ? 'Chuyển các bài đã chọn sang thư mục khác' : 'Cần có ít nhất 2 thư mục — hãy bấm “+ Thư mục” để tạo thêm'}"><i class="fa-solid fa-folder-open"></i> Di chuyển sang…</button>
      <button type="button" class="bulk-btn danger" data-bulk="delete"${n ? '' : ' disabled'}><i class="fa-solid fa-trash"></i> Xoá${n ? ' (' + n + ')' : ''}</button>
      <span class="bulk-spacer"></span>
      <button type="button" class="bulk-btn" data-bulk="done">Xong</button>`;
        bar.querySelector('[data-bulk="all"]').addEventListener('click', () => { problems.forEach(p => selectedProblems.add(p)); renderProblemTabs(); });
        bar.querySelector('[data-bulk="none"]').addEventListener('click', () => { selectedProblems.clear(); lastPickedIdx = -1; renderProblemTabs(); });
        bar.querySelector('[data-bulk="move"]').addEventListener('click', bulkMoveSelected);
        bar.querySelector('[data-bulk="delete"]').addEventListener('click', bulkDeleteSelected);
        bar.querySelector('[data-bulk="done"]').addEventListener('click', exitSelectMode);
      }

      function showBulkToast(msg) {
        if (typeof window.showPokeToast === 'function') {
          window.showPokeToast(msg);
          return;
        }
        const old = document.querySelector('.bulk-toast');
        if (old) old.remove();
        const t = document.createElement('div');
        t.className = 'bulk-toast';
        t.textContent = msg;
        document.body.appendChild(t);
        setTimeout(() => t.remove(), 3200);
      }

      function problemNamesPreview(list) {
        const names = list.slice(0, 5).map(p => '"' + p.name + '"');
        return names.join(', ') + (list.length > 5 ? ` … và ${list.length - 5} bài khác` : '');
      }

      // gỡ các bài khỏi thư mục đang mở (splice tại chỗ để biến alias `problems` vẫn trỏ đúng mảng của thư mục),
      // đồng thời giữ/chọn lại bài đang mở cho hợp lý. Trả về các bài đã gỡ theo đúng thứ tự cũ.
      function removeProblemsFromCurrent(items) {
        const set = new Set(items);
        const activeObj = problems[activeProblemIdx];
        const oldIdx = activeProblemIdx;
        const removed = problems.filter(p => set.has(p));
        let removedBefore = 0;
        for (let i = problems.length - 1; i >= 0; i--) {
          if (set.has(problems[i])) {
            if (i < oldIdx) removedBefore++;
            problems.splice(i, 1);
          }
        }
        if (set.has(activeObj)) {
          activeProblemIdx = Math.max(0, Math.min(oldIdx - removedBefore, problems.length - 1));
          const keepOrg = document.getElementById('f-org'), keepSub = document.getElementById('f-org-sub');
          applyState(problems[activeProblemIdx].state || blankState(keepOrg ? keepOrg.value : '', keepSub ? keepSub.value : ''));
        } else {
          activeProblemIdx = problems.indexOf(activeObj);
        }
        return removed;
      }

      async function bulkDeleteSelected() {
        const items = problems.filter(p => selectedProblems.has(p));
        if (!items.length) return;
        if (items.length >= problems.length) {
          await pokeAlert('Không thể xoá hết bài — mỗi thư mục cần giữ lại ít nhất 1 bài. Hãy bỏ chọn bớt, hoặc xoá cả thư mục nếu muốn bỏ toàn bộ.');
          return;
        }
        const ok = await pokeConfirm(`Xoá ${items.length} bài đã chọn (${problemNamesPreview(items)})? Không thể hoàn tác.`, { okText: `Xoá ${items.length} bài`, danger: true });
        if (!ok) return;
        problems[activeProblemIdx].state = collectState();
        removeProblemsFromCurrent(items);
        syncCurrentIntoFolder();
        selectMode = false;
        selectedProblems.clear();
        lastPickedIdx = -1;
        renderFolderTabs();
        renderProblemTabs();
        scheduleAutosave();
        showBulkToast(`Đã xoá ${items.length} bài.`);
      }

      function openMoveTargetDialog(items) {
        return new Promise(resolve => {
          let choice = -1;
          const overlay = document.createElement('div');
          overlay.className = 'pokewin-overlay';
          overlay.innerHTML = `
        <div class="pasel-box" role="dialog" aria-modal="true" style="max-width:460px">
          <div class="pasel-head">
            <div class="pasel-title"><span class="pokewin-ball"></span><span class="mv-title"></span></div>
            <p class="pasel-sub mv-sub"></p>
          </div>
          <div class="pasel-body"><div class="mv-list"></div></div>
          <div class="pasel-foot">
            <div class="pokewin-footer" style="margin-top:0;">
              <button type="button" class="pokewin-btn pokewin-btn-ghost" data-act="cancel">Huỷ</button>
              <button type="button" class="pokewin-btn pokewin-btn-primary" data-act="ok" disabled>Di chuyển</button>
            </div>
          </div>
        </div>`;
          overlay.querySelector('.mv-title').textContent = `Di chuyển ${items.length} bài sang thư mục…`;
          overlay.querySelector('.mv-sub').textContent = `${problemNamesPreview(items)} sẽ được thêm vào cuối thư mục đích.`;
          const listEl = overlay.querySelector('.mv-list');
          const okBtn = overlay.querySelector('[data-act="ok"]');
          folders.forEach((f, i) => {
            if (i === activeFolderIdx) return;
            const label = document.createElement('label');
            label.className = 'pasel-row mv-opt';
            label.style.setProperty('--folder-color', f.color);
            label.innerHTML = '<input type="radio" name="mvTarget"><span class="pasel-dot"></span><span class="pasel-name"></span><span class="pasel-count"></span>';
            label.querySelector('.pasel-dot').style.background = f.color;
            label.querySelector('.pasel-name').textContent = f.name;
            label.querySelector('.pasel-count').textContent = f.problems.length + ' bài';
            label.querySelector('input').addEventListener('change', () => {
              choice = i;
              listEl.querySelectorAll('.mv-opt').forEach(x => x.classList.remove('on'));
              label.classList.add('on');
              okBtn.disabled = false;
            });
            listEl.appendChild(label);
          });
          function close(result) {
            overlay.remove();
            document.removeEventListener('keydown', onKey);
            resolve(result);
          }
          function onKey(e) {
            if (e.key === 'Escape') close(-1);
            if (e.key === 'Enter' && choice >= 0) { e.preventDefault(); close(choice); }
          }
          okBtn.addEventListener('click', () => { if (choice >= 0) close(choice); });
          overlay.querySelector('[data-act="cancel"]').addEventListener('click', () => close(-1));
          document.addEventListener('keydown', onKey);
          document.body.appendChild(overlay);
        });
      }

      async function bulkMoveSelected() {
        const items = problems.filter(p => selectedProblems.has(p));
        if (!items.length) return;
        if (folders.length < 2) { await pokeAlert('Cần có ít nhất 2 thư mục để di chuyển bài. Hãy bấm “+ Thư mục” để tạo thêm.'); return; }
        if (items.length >= problems.length) {
          await pokeAlert('Không thể chuyển hết bài đi — thư mục này cần giữ lại ít nhất 1 bài. Hãy bỏ chọn bớt 1 bài.');
          return;
        }
        const target = await openMoveTargetDialog(items);
        if (target < 0) return;
        moveProblemsToFolder(items, target);
      }

      // chuyển các bài (object trong thư mục đang mở) sang thư mục toIdx — dùng chung cho hộp thoại và kéo-thả
      async function moveProblemsToFolder(items, toIdx) {
        if (!items.length || toIdx === activeFolderIdx || !folders[toIdx]) return;
        if (items.length >= problems.length) {
          await pokeAlert('Không thể chuyển hết bài đi — thư mục này cần giữ lại ít nhất 1 bài.');
          return;
        }
        problems[activeProblemIdx].state = collectState();
        const removed = removeProblemsFromCurrent(items);
        syncCurrentIntoFolder();
        folders[toIdx].problems.push(...removed);
        selectMode = false;
        selectedProblems.clear();
        lastPickedIdx = -1;
        renderFolderTabs();
        renderProblemTabs();
        scheduleAutosave();
        showBulkToast(`Đã chuyển ${removed.length} bài sang thư mục "${folders[toIdx].name}".`);
      }

      // cho phép kéo 1 tab bài thả lên tab thư mục khác để chuyển bài nhanh
      function attachProblemDropOnFolders(row) {
        row.querySelectorAll('.folder-chip').forEach(el => {
          const idx = +el.dataset.idx;
          const accepts = () => dragState && dragState.kind === 'problem' && idx !== activeFolderIdx;
          el.addEventListener('dragover', e => {
            if (!accepts()) return;
            e.preventDefault();
            e.dataTransfer.dropEffect = 'move';
            el.classList.add('drop-target');
          });
          el.addEventListener('dragleave', () => el.classList.remove('drop-target'));
          el.addEventListener('drop', e => {
            el.classList.remove('drop-target');
            if (!accepts()) return;
            e.preventDefault();
            const p = problems[dragState.fromIdx];
            dragState = null;
            if (p) moveProblemsToFolder([p], idx);
          });
        });
      }

      function switchToProblem(idx) {
        if (idx === activeProblemIdx) return;
        problems[activeProblemIdx].state = collectState();
        activeProblemIdx = idx;
        applyState(problems[idx].state);
        renderProblemTabs();
        scheduleAutosave();
        scheduleAutoRetranslate();
      }

      function addProblem() {
        problems[activeProblemIdx].state = collectState();
        const keepOrg = document.getElementById('f-org').value;
        const keepOrgSub = document.getElementById('f-org-sub').value;
        const blank = blankState(keepOrg, keepOrgSub);
        problems.push({ name: 'Bài ' + (problems.length + 1), state: blank });
        activeProblemIdx = problems.length - 1;
        applyState(blank);
        renderProblemTabs();
        scheduleAutosave();
        scheduleAutoRetranslate();
      }

      function duplicateProblem() {
        problems[activeProblemIdx].state = collectState();
        const copy = JSON.parse(JSON.stringify(problems[activeProblemIdx]));
        copy.name = copy.name + ' (bản sao)';
        problems.splice(activeProblemIdx + 1, 0, copy);
        activeProblemIdx = activeProblemIdx + 1;
        applyState(copy.state);
        renderProblemTabs();
        scheduleAutosave();
        scheduleAutoRetranslate();
      }

      async function deleteProblem(idx) {
        if (problems.length <= 1) { await pokeAlert('Đề thi cần có ít nhất 1 bài.'); return; }
        if (!await pokeConfirm(`Xoá "${problems[idx].name}"? Không thể hoàn tác.`, { okText: 'Xoá bài', danger: true })) return;
        problems.splice(idx, 1);
        if (activeProblemIdx >= problems.length) activeProblemIdx = problems.length - 1;
        else if (idx < activeProblemIdx) activeProblemIdx = activeProblemIdx - 1;
        applyState(problems[activeProblemIdx].state);
        renderProblemTabs();
        scheduleAutosave();
        scheduleAutoRetranslate();
      }

      async function renameProblem(idx) {
        const name = await pokePrompt('Đổi tên bài:', problems[idx].name);
        if (name && name.trim()) {
          problems[idx].name = name.trim();
          renderProblemTabs();
          scheduleAutosave();
        }
      }

      // ---------- autosave to localStorage (debounced 2.5s + skip unchanged writes!) ----------
      let _lastSavedSig = '';
      function scheduleAutosave() {
        clearTimeout(autosaveTimer);
        autosaveTimer = setTimeout(saveToLocalStorage, 2500);
      }
      function saveToLocalStorage() {
        try {
          problems[activeProblemIdx].state = collectState();
          syncCurrentIntoFolder();
          const payload = JSON.stringify({ folders, activeFolderIdx });
          if (payload === _lastSavedSig) return;
          _lastSavedSig = payload;
          localStorage.setItem(STORAGE_KEY, payload);
          const ind = document.getElementById('autosaveIndicator');
          if (ind) { ind.classList.add('show'); clearTimeout(ind._hideTimer); ind._hideTimer = setTimeout(() => ind.classList.remove('show'), 1800); }
        } catch (e) { /* storage full or blocked — silently skip, autosave is best-effort */ }
      }
      window.addEventListener('beforeunload', () => {
        if (autosaveTimer) { clearTimeout(autosaveTimer); autosaveTimer = null; saveToLocalStorage(); }
      });
      function loadFromLocalStorage() {
        try {
          const raw = localStorage.getItem(STORAGE_KEY);
          if (raw) {
            const data = JSON.parse(raw);
            if (data && Array.isArray(data.folders) && data.folders.length) {
              folders = data.folders;
              activeFolderIdx = Math.min(data.activeFolderIdx || 0, folders.length - 1);
              loadFolderIntoCurrent(activeFolderIdx);
              return true;
            }
          }
          // không có dữ liệu định dạng mới -> thử migrate dữ liệu bản cũ (trước khi có thư mục), chỉ 1 lần
          if (__SHARE_PARAM_ID) return false;
          const legacyRaw = localStorage.getItem(LEGACY_STORAGE_KEY);
          if (legacyRaw) {
            const legacy = JSON.parse(legacyRaw);
            if (legacy && Array.isArray(legacy.problems) && legacy.problems.length) {
              const folder = makeFolder('Thư mục 1', FOLDER_COLORS[0]);
              folder.problems = legacy.problems;
              folder.activeProblemIdx = Math.min(legacy.activeProblemIdx || 0, legacy.problems.length - 1);
              if (legacy.examMeta) folder.examMeta = Object.assign(defaultExamMeta(), legacy.examMeta);
              folders = [folder];
              activeFolderIdx = 0;
              loadFolderIntoCurrent(0);
              return true;
            }
          }
          return false;
        } catch (e) { return false; }
      }

      // ---------- export / import theo TỪNG THƯ MỤC (không gộp chung — mỗi thư mục 1 file .json riêng) ----------
      function slugifyFileName(s) {
        return (s || 'de-thi')
          .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
          .replace(/đ/gi, m => m === 'đ' ? 'd' : 'D')
          .replace(/[^a-zA-Z0-9]+/g, '-').replace(/^-+|-+$/g, '').toLowerCase() || 'de-thi';
      }
      function exportJSON() {
        problems[activeProblemIdx].state = collectState();
        syncCurrentIntoFolder();
        const f = folders[activeFolderIdx];
        const data = { version: 2, folder: { name: f.name, color: f.color, problems: f.problems, activeProblemIdx: f.activeProblemIdx, examMeta: f.examMeta, solDoc: f.solDoc || null } };
        const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        const dateStr = new Date().toISOString().slice(0, 10);
        a.href = url; a.download = `de-thi-${slugifyFileName(f.name)}-${dateStr}.json`;
        document.body.appendChild(a); a.click(); a.remove();
        URL.revokeObjectURL(url);
      }
      // ---------- validate before printing ----------
      function validateProblem(state, name) {
        const w = [];
        if (!state.meta['f-title'] || !state.meta['f-title'].trim()) w.push('chưa có tiêu đề');
        if (!state.body['f-requirement'] || !state.body['f-requirement'].trim()) w.push('chưa có phần Yêu cầu');
        if (!state.io || !state.io.length || state.io.every(s => !(s.input || '').trim() && !(s.output || '').trim())) {
          w.push('chưa có test mẫu nào');
        } else {
          state.io.forEach((s, i) => {
            if (!(s.input || '').trim()) w.push(`test #${i + 1} thiếu Input`);
            if (!(s.output || '').trim()) w.push(`test #${i + 1} thiếu Output`);
          });
        }
        if (state.score) {
          const sc = normalizeScore(state.score);
          if (sc.enabled && sc.sumLast && sc.target.trim()) {
            const sum = scoreSum(sc), t = parsePts(sc.target);
            if (Math.abs(sum - t) >= 0.005) w.push(`bảng chấm điểm tổng ${fmtPts(sum)} ≠ ${fmtPts(t)} điểm`);
          }
        }
        return w.length ? `${name}: ${w.join(', ')}` : null;
      }
      async function confirmValidation(list) {
        const warnings = list.map(([st, name]) => validateProblem(st, name)).filter(Boolean);
        if (!warnings.length) return true;
        showBulkToast('Lưu ý, còn thiếu: ' + warnings.slice(0, 2).join(' · ') + (warnings.length > 2 ? ` … (+${warnings.length - 2})` : ''));
        return true;
      }


      // dữ liệu cũ có "ảnh giải thích" nằm ở cột riêng ('explain-img') -> chuyển thành ảnh chèn ngay trong nội dung giải thích
      function migrateIOExplain(smp) {
        const img = (smp['explain-img'] || '').trim();
        if (img) {
          const safe = img.replace(/\|/g, '%7C').replace(/\]/g, '%5D');
          smp.explain = `[img:${safe}|220]` + ((smp.explain || '').trim() ? '\n\n' + smp.explain : '');
        }
        delete smp['explain-img'];
        delete smp['explain-merge'];
        return smp;
      }
      // dán (Ctrl+V) hoặc kéo-thả ảnh thẳng vào ô giải thích -> tự chèn [img:...] tại vị trí con trỏ
      function setupExplainImageInput(ta) {
        const insertFile = file => {
          if (!file || !file.type || file.type.indexOf('image/') !== 0) return;
          const reader = new FileReader();
          reader.onload = evt => insertAtCursor(ta, `\n\n[img:${evt.target.result}|250]\n\n`);
          reader.readAsDataURL(file);
        };
        ta.addEventListener('paste', e => {
          const cd = e.clipboardData || window.clipboardData;
          if (!cd || !cd.items) return;
          for (const item of cd.items) {
            if (item.type && item.type.indexOf('image/') === 0) {
              e.preventDefault();
              insertFile(item.getAsFile());
              return;
            }
          }
        });
        ta.addEventListener('dragover', e => {
          if (e.dataTransfer && Array.from(e.dataTransfer.types || []).includes('Files')) e.preventDefault();
        });
        ta.addEventListener('drop', e => {
          const f = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
          if (f && f.type && f.type.indexOf('image/') === 0) { e.preventDefault(); insertFile(f); }
        });
      }

      // ---------- Giải thích test mẫu: tách phần đặt ở CỘT THỨ 3 và phần còn lại hiện bên dưới ----------
      // s.col3 = '' (tắt) | 'img' (chỉ 1 ảnh) | 'text' (chỉ lời văn) | 'both' (1 ảnh + lời văn);  s.col3Img = chỉ số ảnh được chọn
      function findTopLevelImgs(text) {
        const src = text || '';
        const blank = m => m.replace(/[^\n]/g, 'x');
        const masked = src
          .replace(/\[code(?::[\w+#.]+)?\][\s\S]*?\[\/code\]/g, blank)
          .replace(/\[table[^\]]*\][\s\S]*?\[\/table\]/g, blank);
        const out = [];
        const re = /\[img:[^\]]*\]/g;
        let m;
        while ((m = re.exec(masked)) !== null) out.push({ start: m.index, end: m.index + m[0].length, token: src.slice(m.index, m.index + m[0].length) });
        return out;
      }
      function tidyExplain(t) {
        return t.replace(/\[align=(?:left|center|right)\]\s*\[\/align\]/g, '').replace(/\n{3,}/g, '\n\n').trim();
      }
      function removeImgs(text, imgs) {
        let out = text;
        imgs.slice().sort((a, b) => b.start - a.start).forEach(im => { out = out.slice(0, im.start) + out.slice(im.end); });
        return tidyExplain(out);
      }
      // trả về { col3: nội dung cột 3 ('' nếu không dùng), below: phần giải thích còn lại hiện bên dưới }
      function ioExplainSplit(s) {
        const text = (s && s.explain) || '';
        const mode = (s && s.col3) || '';
        if (!mode || !text.trim()) return { col3: '', below: text };
        const imgs = findTopLevelImgs(text);
        const pick = imgs.length ? Math.min(Math.max(parseInt(s.col3Img, 10) || 0, 0), imgs.length - 1) : -1;
        const chosen = pick >= 0 ? imgs[pick] : null;
        const others = imgs.filter((_, k) => k !== pick);
        let col3 = '', below = text;
        if (mode === 'img') {
          if (chosen) { col3 = chosen.token; below = removeImgs(text, [chosen]); }
        } else if (mode === 'text') {
          col3 = removeImgs(text, imgs);
          below = imgs.map(im => im.token).join('\n\n');
        } else if (mode === 'both') {
          col3 = removeImgs(text, others);
          below = others.map(im => im.token).join('\n\n');
          if (!chosen && !col3.trim()) col3 = '';
        }
        if (!col3.trim()) return { col3: '', below: text };   // không có gì để đặt vào cột 3 -> hiện như bình thường
        return { col3, below };
      }
      function setupCol3Controls(row, i) {
        const s = ioSamples[i];
        const on = row.querySelector('.io-col3-on');
        const opts = row.querySelector('.io-col3-opts');
        const sel = row.querySelector('.io-col3-img');
        const selWrap = row.querySelector('.io-col3-img-wrap');
        const hint = row.querySelector('.io-col3-hint');
        const radios = row.querySelectorAll('input[type=radio]');
        const ta = row.querySelector('.io-explain-ta');
        const refresh = () => {
          const text = s.explain || '';
          const imgs = findTopLevelImgs(text);
          const mode = s.col3 || '';
          on.checked = !!mode;
          opts.classList.toggle('hidden', !mode);
          radios.forEach(r => { r.checked = (r.value === mode); });
          const needImg = mode === 'img' || mode === 'both';
          const needText = mode === 'text' || mode === 'both';
          selWrap.style.display = (needImg && imgs.length > 1) ? 'flex' : 'none';
          sel.innerHTML = imgs.map((_, k) => `<option value="${k}">Ảnh thứ ${k + 1}</option>`).join('');
          sel.value = String(Math.min(parseInt(s.col3Img, 10) || 0, Math.max(imgs.length - 1, 0)));
          let msg = '';
          if (mode) {
            if (needImg && !imgs.length) msg = '⚠ Chưa có ảnh trong ô giải thích — bấm “Chèn ảnh” (hoặc dán/kéo-thả ảnh) rồi chọn lại.';
            else if (needText && !removeImgs(text, imgs).trim()) msg = '⚠ Ô giải thích chưa có lời văn để đặt vào cột 3.';
            else if (needImg && imgs.length > 1) msg = `Có ${imgs.length} ảnh — chỉ 1 ảnh được đặt vào cột 3, các ảnh còn lại hiện bên dưới bảng.`;
          }
          hint.textContent = msg;
        };
        on.addEventListener('change', () => { s.col3 = on.checked ? 'both' : ''; refresh(); renderPreview(); });
        radios.forEach(r => r.addEventListener('change', () => { if (r.checked) { s.col3 = r.value; refresh(); renderPreview(); } }));
        sel.addEventListener('change', () => { s.col3Img = +sel.value; renderPreview(); });
        ta.addEventListener('input', () => { s.explain = ta.value; refresh(); });
        refresh();
      }

      function getIoCollapsed() {
        if (!window.__pkIoCollapsed) window.__pkIoCollapsed = new WeakSet();
        return window.__pkIoCollapsed;
      }
      function ioLineCount(txt) {
        const s = String(txt || '').replace(/\r\n/g, '\n');
        return s.trim() ? s.split('\n').length : 0;
      }
      function renderIOForm() {
        ioList.innerHTML = '';
        ioSamples.forEach(migrateIOExplain);
        ioSamples.forEach((s, i) => {
          const isCol = getIoCollapsed().has(s);
          const inLines = ioLineCount(s.input);
          const outLines = ioLineCount(s.output);
          const hasExp = Boolean((s.explain || '').trim());
          const row = document.createElement('div');
          row.className = `io-sample-card${isCol ? ' is-col' : ''}`;
          row.innerHTML = `
        <div class="io-head">
          <button type="button" class="io-head-toggle" title="${isCol ? 'Mở rộng test mẫu' : 'Thu gọn test mẫu'}">
            <span class="io-chev${isCol ? '' : ' is-open'}"><i class="fa-solid fa-chevron-right"></i></span>
            <span class="io-badge">TEST #${i + 1}</span>
            <span class="io-stat" data-el="stat">${inLines} dòng in · ${outLines} dòng out${hasExp ? ' · có giải thích' : ''}</span>
          </button>
          <div class="io-head-acts">
            <button type="button" data-idx="${i}" data-dir="-1" class="io-move reorder-btn" ${i === 0 ? 'disabled' : ''} title="Lên trên">▲</button>
            <button type="button" data-idx="${i}" data-dir="1" class="io-move reorder-btn" ${i === ioSamples.length - 1 ? 'disabled' : ''} title="Xuống dưới">▼</button>
            <button type="button" data-idx="${i}" class="io-del chip-btn btn-danger !px-2 !py-1">Xoá</button>
          </div>
        </div>
        <div class="io-body${isCol ? ' hidden' : ''}">
          <div class="io-pair-grid">
            <div class="io-pane">
              <div class="io-pane-lbl">
                <label class="field-label">Input</label>
                <span class="io-cnt" data-el="inCnt">${inLines} dòng</span>
              </div>
              <textarea data-idx="${i}" data-field="input" class="field-textarea font-mono text-xs io-io-ta" rows="4" placeholder="Dữ liệu vào mẫu…">${esc(s.input || '')}</textarea>
            </div>
            <div class="io-pane">
              <div class="io-pane-lbl">
                <label class="field-label">Output</label>
                <span class="io-cnt" data-el="outCnt">${outLines} dòng</span>
              </div>
              <textarea data-idx="${i}" data-field="output" class="field-textarea font-mono text-xs io-io-ta" rows="4" placeholder="Kết quả ra mẫu…">${esc(s.output || '')}</textarea>
            </div>
          </div>
          <div class="io-exp-sec">
            <div class="io-exp-head">
              <label class="field-label">Giải thích <span class="io-opt">(tuỳ chọn)</span></label>
              <label class="io-col3-chip" title="Đặt lời giải thích vào cột thứ 3 của bảng test mẫu (Input | Output | Giải thích)">
                <input type="checkbox" class="io-col3-on">
                <span>Đặt ở cột 3</span>
              </label>
            </div>
            <div class="io-col3-opts hidden">
              <div class="io-col3-radios">
                <span class="io-col3-lbl">Nội dung cột 3:</span>
                <label><input type="radio" name="io-col3-mode-${i}" value="img"><span>Chỉ ảnh</span></label>
                <label><input type="radio" name="io-col3-mode-${i}" value="text"><span>Chỉ lời văn</span></label>
                <label><input type="radio" name="io-col3-mode-${i}" value="both"><span>Ảnh &amp; lời văn</span></label>
              </div>
              <label class="io-col3-img-wrap items-center gap-2 text-xs" style="display:none">Ảnh dùng cho cột 3:
                <select class="io-col3-img field-input !py-0.5 !text-xs" style="width:auto"></select></label>
              <p class="io-col3-hint"></p>
            </div>
            <textarea data-idx="${i}" data-field="explain" data-tools="bold,math,highlight,align,table,image,code" class="field-textarea text-xs io-explain-ta" rows="4" placeholder="Viết lời giải thích (hỗ trợ LaTeX, Ctrl+V / kéo-thả ảnh, Enter 2 lần để sang đoạn mới)…">${esc(s.explain || '')}</textarea>
          </div>
        </div>
      `;
          ioList.appendChild(row);
          const headToggle = row.querySelector('.io-head-toggle');
          const bodyEl = row.querySelector('.io-body');
          const chevEl = row.querySelector('.io-chev');
          if (headToggle && bodyEl) {
            headToggle.addEventListener('click', () => {
              const colSet = getIoCollapsed();
              const nowCol = !colSet.has(s);
              if (nowCol) colSet.add(s);
              else colSet.delete(s);
              row.classList.toggle('is-col', nowCol);
              bodyEl.classList.toggle('hidden', nowCol);
              if (chevEl) chevEl.classList.toggle('is-open', !nowCol);
              headToggle.title = nowCol ? 'Mở rộng test mẫu' : 'Thu gọn test mẫu';
            });
          }
          const explainTa = row.querySelector('.io-explain-ta');
          attachToolbar(explainTa);
          setupExplainImageInput(explainTa);
          setupCol3Controls(row, i);
          const statEl = row.querySelector('[data-el="stat"]');
          const inCntEl = row.querySelector('[data-el="inCnt"]');
          const outCntEl = row.querySelector('[data-el="outCnt"]');
          const refreshStats = () => {
            const il = ioLineCount(s.input);
            const ol = ioLineCount(s.output);
            const he = Boolean((s.explain || '').trim());
            if (inCntEl) inCntEl.textContent = `${il} dòng`;
            if (outCntEl) outCntEl.textContent = `${ol} dòng`;
            if (statEl) statEl.textContent = `${il} dòng in · ${ol} dòng out${he ? ' · có giải thích' : ''}`;
          };
          row.querySelectorAll('textarea').forEach(el => {
            el.addEventListener('input', e => {
              const idx = +e.target.dataset.idx, f = e.target.dataset.field;
              ioSamples[idx][f] = e.target.value;
              refreshStats();
              renderPreview();
            });
          });
        });
        ioList.querySelectorAll('.io-del').forEach(btn => {
          btn.addEventListener('click', e => {
            ioSamples.splice(+e.target.dataset.idx, 1);
            renderIOForm(); renderPreview();
          });
        });
        ioList.querySelectorAll('.io-move').forEach(btn => {
          btn.addEventListener('click', e => {
            const i = +e.currentTarget.dataset.idx, dir = +e.currentTarget.dataset.dir;
            const j = i + dir;
            if (j < 0 || j >= ioSamples.length) return;
            [ioSamples[i], ioSamples[j]] = [ioSamples[j], ioSamples[i]];
            renderIOForm(); renderPreview();
          });
        });
      }

      // ---------- Scoring table: form ----------
      function attrEsc(v) { return esc(v == null ? '' : String(v)).replace(/"/g, '&quot;'); }
      function updateScoreTotal() {
        const el = document.getElementById('scoreTotal');
        if (!el) return;
        if (!scoring.sumLast || !scoring.headers.length) { el.innerHTML = ''; return; }
        const sum = scoreSum(scoring);
        const targetRaw = (scoring.target || '').trim();
        let html = `Tổng cột "${esc(scoring.headers[scoring.headers.length - 1] || 'cuối')}": <span style="color:var(--teal)">${fmtPts(sum)}</span>`;
        if (targetRaw) {
          const t = parsePts(targetRaw);
          if (Math.abs(sum - t) < 0.005) html += ` <span style="color:#15803D">✓ khớp ${fmtPts(t)} điểm</span>`;
          else html += ` <span style="color:#DC2626">⚠ lệch so với ${fmtPts(t)} điểm (${sum > t ? 'dư' : 'thiếu'} ${fmtPts(Math.abs(sum - t))})</span>`;
        }
        el.innerHTML = html;
      }
      const MATH_BTN_SVG = '<svg width="11" height="11" viewBox="0 0 24 24" fill="none"><path d="M4 4h16M4 12h16M4 20h10" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>';
      function renderScoreForm() {
        const list = document.getElementById('scoreList');
        if (!list) return;
        document.getElementById('score-enabled').checked = scoring.enabled;
        document.getElementById('scoreBody').classList.toggle('hidden', !scoring.enabled);
        document.getElementById('score-title').value = scoring.title || '';
        document.getElementById('score-position').value = scoring.position;
        document.getElementById('score-intro').value = scoring.intro || '';
        document.getElementById('score-outro').value = scoring.outro || '';
        document.getElementById('score-sumlast').checked = scoring.sumLast;
        document.getElementById('score-target').value = scoring.target || '';

        // --- cột: tên cột tuỳ ý, thêm / xoá cột ---
        const colsBox = document.getElementById('scoreCols');
        colsBox.innerHTML = `<div class="text-[10.5px] font-bold text-stone-500">TÊN CÁC CỘT</div>
          <div class="flex flex-wrap gap-1.5 items-center">
            ${scoring.headers.map((h, c) => `
              <div class="flex items-center gap-1">
                <input data-col="${c}" class="score-head-input field-input text-xs" style="width:120px; margin:0;" placeholder="Cột ${c + 1}" value="${attrEsc(h)}">
                ${scoring.headers.length > 1 ? `<button type="button" data-col="${c}" class="score-col-del chip-btn btn-danger !px-1.5 !py-0.5" title="Xoá cột này">×</button>` : ''}
              </div>`).join('')}
            ${scoring.headers.length < SCORE_MAX_COLS ? `<button type="button" id="btnAddScoreCol" class="chip-btn !px-2 !py-1">+ Cột</button>` : ''}
          </div>`;
        colsBox.querySelectorAll('.score-head-input').forEach(el => {
          el.addEventListener('input', e => {
            const c = +e.target.dataset.col;
            scoring.headers[c] = e.target.value;
            list.querySelectorAll(`[data-lbl="${c}"]`).forEach(l => { l.textContent = e.target.value || ('Cột ' + (c + 1)); });
            updateScoreTotal();
            renderPreview();
          });
        });
        colsBox.querySelectorAll('.score-col-del').forEach(btn => {
          btn.addEventListener('click', e => {
            const c = +e.currentTarget.dataset.col;
            scoring.headers.splice(c, 1);
            scoring.rows.forEach(r => r.splice(c, 1));
            renderScoreForm(); renderPreview();
          });
        });
        const addColBtn = document.getElementById('btnAddScoreCol');
        if (addColBtn) addColBtn.addEventListener('click', () => {
          scoring.headers.push('');
          scoring.rows.forEach(r => r.push(''));
          renderScoreForm(); renderPreview();
        });

        // --- các dòng ---
        list.innerHTML = '';
        if (!scoring.headers.length) {
          list.innerHTML = '<p class="text-[11px] text-stone-400">Chưa có cột nào — bấm "+ Cột" hoặc chọn một mẫu bên trên.</p>';
        }
        scoring.rows.forEach((r, i) => {
          const row = document.createElement('div');
          row.className = 'rounded-lg border border-stone-200 bg-stone-50 p-2 space-y-1.5';
          row.innerHTML = `
        <div class="flex items-center justify-between">
          <span class="text-[11px] font-bold text-stone-500">DÒNG #${i + 1}</span>
          <div class="flex items-center gap-1">
            <button type="button" data-idx="${i}" data-dir="-1" class="score-move reorder-btn" ${i === 0 ? 'disabled' : ''} title="Lên trên">▲</button>
            <button type="button" data-idx="${i}" data-dir="1" class="score-move reorder-btn" ${i === scoring.rows.length - 1 ? 'disabled' : ''} title="Xuống dưới">▼</button>
            <button type="button" data-idx="${i}" class="score-del chip-btn btn-danger !px-2 !py-1">Xoá</button>
          </div>
        </div>
        <div style="display:grid; grid-template-columns:repeat(auto-fit,minmax(150px,1fr)); gap:.4rem;">
          ${scoring.headers.map((h, c) => `
            <div>
              <div class="text-[10px] font-bold text-stone-400 mb-0.5" data-lbl="${c}">${esc(h || ('Cột ' + (c + 1)))}</div>
              <div class="flex items-center gap-1">
                <input data-r="${i}" data-c="${c}" class="score-cell field-input text-xs flex-1" style="margin:0; min-width:0;" value="${attrEsc(r[c])}">
                <button type="button" data-r="${i}" data-c="${c}" class="score-cell-math mini-math-btn" title="Chèn công thức">${MATH_BTN_SVG}</button>
              </div>
            </div>`).join('')}
        </div>
      `;
          list.appendChild(row);
        });
        list.querySelectorAll('.score-cell').forEach(el => {
          el.addEventListener('input', e => {
            const r = +e.target.dataset.r, c = +e.target.dataset.c;
            scoring.rows[r][c] = e.target.value;
            if (c === scoring.headers.length - 1) updateScoreTotal();
            renderPreview();
          });
        });
        list.querySelectorAll('.score-cell-math').forEach(btn => {
          btn.addEventListener('click', e => {
            const r = +e.currentTarget.dataset.r, c = +e.currentTarget.dataset.c;
            const target = list.querySelector(`.score-cell[data-r="${r}"][data-c="${c}"]`);
            if (target) openFormulaModal(target);
          });
        });
        list.querySelectorAll('.score-del').forEach(btn => {
          btn.addEventListener('click', e => {
            scoring.rows.splice(+e.currentTarget.dataset.idx, 1);
            renderScoreForm(); renderPreview();
          });
        });
        list.querySelectorAll('.score-move').forEach(btn => {
          btn.addEventListener('click', e => {
            const i = +e.currentTarget.dataset.idx, j = i + +e.currentTarget.dataset.dir;
            if (j < 0 || j >= scoring.rows.length) return;
            [scoring.rows[i], scoring.rows[j]] = [scoring.rows[j], scoring.rows[i]];
            renderScoreForm(); renderPreview();
          });
        });
        updateScoreTotal();
      }
      // mẫu "theo Subtask": cột Subtask | Điều kiện | Điểm, dựng từ danh sách ràng buộc (tên bỏ phần "(30 điểm)", điểm đọc từ nhãn)
      function scoreRowsFromSubtasks() {
        return subtasks.filter(t => (t.desc || '').trim() || (t.cond || '').trim()).map(t => {
          const desc = t.desc || '';
          const m = desc.match(/(\d+(?:[.,]\d+)?)\s*(?:điểm|đ|pts?|points?)\b/i);
          const name = desc.replace(/\(?\s*\d+(?:[.,]\d+)?\s*(?:điểm|đ|pts?|points?)\s*\)?/i, '').replace(/[\s:：\-–]+$/, '').replace(/\(\s*\)/, '').trim();
          const cond = (t.cond || '').split('\n').map(l => l.trim()).filter(Boolean).join('; ');
          return [name || desc.trim(), cond, m ? m[1] : ''];
        });
      }
      function scoreHasContent() {
        return scoring.rows.some(r => r.some(c => (c || '').trim()));
      }
      function applyScorePresetSub() {
        scoring.headers = ['Subtask', 'Điều kiện', 'Điểm'];
        scoring.rows = scoreRowsFromSubtasks();
        if (!scoring.rows.length) scoring.rows = [['Subtask 1', '', '']];
        scoring.sumLast = true;
      }
      function applyScorePresetFormula() {
        scoring.headers = ['Chênh lệch $X$', 'Điểm'];
        scoring.rows = [
          ['$X = 0$', '$100$'],
          ['$0 < X \\le 4$', '$85 + 15 \\times \\left(\\frac{4-X}{4}\\right)^P$'],
          ['$4 < X \\le 20$', '$70 + 15 \\times \\left(\\frac{20-X}{16}\\right)^P$'],
          ['$X > 10^{10}$', '$0$'],
        ];
        scoring.sumLast = false;
      }

      function updateSubTotalPts() {
        const pill = document.getElementById('subTotalPts');
        if (!pill) return;
        let sum = 0;
        let found = 0;
        subtasks.forEach(s => {
          const m = String(s.desc || '').match(/(\d+(?:[.,]\d+)?)\s*(?:điểm|đ|pts?|points?|%)\b/i);
          if (m) { sum += parseFloat(m[1].replace(',', '.')) || 0; found++; }
        });
        if (!found) {
          pill.classList.add('hidden');
          pill.textContent = '';
          return;
        }
        const isExact = Math.abs(sum - 100) < 0.01;
        pill.className = `sub-pts-pill ${isExact ? 'is-ok' : 'is-warn'}`;
        pill.textContent = `Tổng: ${fmtPts(sum)} điểm${isExact ? ' ✓' : ''}`;
      }

      function renderSubForm() {
        subList.innerHTML = '';
        subtasks.forEach((s, i) => {
          const row = document.createElement('div');
          row.className = 'sub-item-card';
          row.innerHTML = `
        <div class="sub-item-head">
          <span class="sub-item-badge">SUBTASK #${i + 1}</span>
          <input data-idx="${i}" data-field="desc" class="field-input text-xs sub-desc-inp" placeholder="VD: Subtask 1 (30 điểm):" value="${attrEsc(s.desc || '')}">
          <div class="sub-item-acts">
            <button type="button" data-idx="${i}" data-dir="-1" class="sub-move reorder-btn" ${i === 0 ? 'disabled' : ''} title="Lên trên">▲</button>
            <button type="button" data-idx="${i}" data-dir="1" class="sub-move reorder-btn" ${i === subtasks.length - 1 ? 'disabled' : ''} title="Xuống dưới">▼</button>
            <button type="button" data-idx="${i}" class="sub-del chip-btn btn-danger !px-2 !py-1">Xoá</button>
          </div>
        </div>
        <div class="sub-item-cond">
          <div class="sub-cond-head">
            <label class="sub-cond-lbl">Điều kiện</label>
            <button type="button" data-idx="${i}" class="mini-math-btn sub-math-btn">
              <svg width="11" height="11" viewBox="0 0 24 24" fill="none"><path d="M4 4h16M4 12h16M4 20h10" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>
              Công thức
            </button>
          </div>
          <textarea data-idx="${i}" data-field="cond" class="field-textarea text-xs font-mono" rows="2" placeholder="Mỗi dòng một điều kiện, vd: 1 \\le n \\le 10^5&#10;k \\le n">${esc(s.cond || '')}</textarea>
        </div>
      `;
          subList.appendChild(row);
        });
        updateSubTotalPts();
        subList.querySelectorAll('input, textarea').forEach(el => {
          el.addEventListener('input', e => {
            const i = +e.target.dataset.idx, f = e.target.dataset.field;
            subtasks[i][f] = e.target.value;
            if (f === 'desc') updateSubTotalPts();
            renderPreview();
          });
        });
        subList.querySelectorAll('.sub-del').forEach(btn => {
          btn.addEventListener('click', e => {
            subtasks.splice(+e.target.dataset.idx, 1);
            renderSubForm(); renderPreview();
          });
        });
        subList.querySelectorAll('.sub-move').forEach(btn => {
          btn.addEventListener('click', e => {
            const i = +e.currentTarget.dataset.idx, dir = +e.currentTarget.dataset.dir;
            const j = i + dir;
            if (j < 0 || j >= subtasks.length) return;
            [subtasks[i], subtasks[j]] = [subtasks[j], subtasks[i]];
            renderSubForm(); renderPreview();
          });
        });
        subList.querySelectorAll('.sub-math-btn').forEach(btn => {
          btn.addEventListener('click', e => {
            const i = +e.currentTarget.dataset.idx;
            const target = subList.querySelector(`textarea[data-field="cond"][data-idx="${i}"]`);
            if (target) openFormulaModal(target);
          });
        });
      }

      // ---------- IMPORT FROM TEXT: parse 1 khối text thành cấu trúc đề bài ----------
      function stripDiacritics(s) {
        return (s || '')
          .replace(/đ/g, 'd').replace(/Đ/g, 'D')
          .normalize('NFD').replace(/[\u0300-\u036f]/g, '');
      }
      function normKey(s) {
        return stripDiacritics(s || '')
          .toLowerCase()
          .replace(/\(.*?\)/g, '')   // bỏ ghi chú kiểu (mô tả)
          .replace(/[^a-z0-9]/g, '');
      }
      const SECTION_MAP = {
        mota: 'desc', describe: 'desc', desc: 'desc', mieuta: 'desc', description: 'desc',
        yeucau: 'requirement', request: 'requirement', requirement: 'requirement',
        input: 'input-req', dauvao: 'input-req', dinhdangvao: 'input-req',
        output: 'output-req', daura: 'output-req', dinhdangra: 'output-req',
        subtask: 'subtasks', subtasks: 'subtasks', rangbuoc: 'subtasks', constraint: 'subtasks', constraints: 'subtasks',
        rangbuocchung: 'gcons', rangbuocchungcuabai: 'gcons', rangbuoctoancuc: 'gcons', generalconstraints: 'gcons', generalconstraint: 'gcons', commonconstraints: 'gcons', globalconstraints: 'gcons',
        testmau: 'io', test: 'io', tests: 'io', sampletest: 'io', testcase: 'io', testcases: 'io', vidu: 'io',
        note: 'note', chuthich: 'note', ghichu: 'note',
        tieude: 'title', title: 'title',
        donvi: 'org', kythi: 'org', org: 'org', organization: 'org',
        donviphu: 'org-sub', tieudephu: 'org-sub', orgsub: 'org-sub', subtitle: 'org-sub', kythiphu: 'org-sub',
        file: 'file', tenfile: 'file',
        ma: 'code', mabai: 'code', code: 'code', kihieu: 'code', kyhieubai: 'code',
        thoigian: 'time', time: 'time', gioihanthoigian: 'time',
        bonho: 'mem', memory: 'mem', mem: 'mem', gioihanbonho: 'mem',
        ytuong: 'sol-idea', ytuonggiai: 'sol-idea', loigiai: 'solution', loigiaichitiet: 'solution', dapan: 'solution', solution: 'solution', huongdan: 'sol-idea', huongdangiai: 'sol-idea',
        dophuctap: 'sol-complexity', complexity: 'sol-complexity',
        ngonngu: 'sol-lang', ngonngucodemau: 'sol-lang', lang: 'sol-lang', language: 'sol-lang',
        codemau: 'sol-code', sourcecode: 'sol-code',
        scoring: 'scoring', score: 'scoring', scoretable: 'scoring', chamdiem: 'scoring', bangdiem: 'scoring', bangchamdiem: 'scoring',
        cachchamdiem: 'scoring', cachtinhdiem: 'scoring', tinhdiem: 'scoring', diemtungphan: 'scoring', chamdiemtungphan: 'scoring',
      };
      function guessSectionType(key) {
        if (SECTION_MAP[key]) return SECTION_MAP[key];
        if ((key.includes('rangbuoc') && (key.includes('chung') || key.includes('toancuc'))) || (key.includes('constraint') && /general|common|global/.test(key))) return 'gcons';
        if (key.includes('scor') || key.includes('chamdiem') || key.includes('bangdiem') || key.includes('tinhdiem')) return 'scoring';
        if (key.includes('sub')) return 'subtasks';
        if (key.includes('test')) return 'io';
        if (key.includes('mota') || key.includes('describ')) return 'desc';
        if (key.includes('yeucau') || key.includes('request')) return 'requirement';
        if (key.includes('note') || key.includes('chu')) return 'note';
        if (key.startsWith('input') || key.includes('dauvao')) return 'input-req';
        if (key.startsWith('output') || key.includes('daura')) return 'output-req';
        if (key.includes('ytuong') || key.includes('loigiai') || key.includes('huongdan')) return 'sol-idea';
        if (key.includes('dophuctap') || key.includes('complexity')) return 'sol-complexity';
        return null;
      }
      // che các vùng "nguyên khối" (code / bảng / ảnh) bằng ký tự 'x' (giữ nguyên độ dài + xuống dòng) để các bước
      // tách section / marker KHÔNG nhầm dòng bên trong chúng (vd #include, ## comment, "input:"...) là marker thật
      // ---- cơ chế Markdown cho nhập liệu: khối code rào bằng ``` hoặc ~~~ (và `code` trên 1 dòng) là NGUYÊN KHỐI ----
      // Dòng mở: tối đa 3 dấu cách thụt + ≥3 dấu ` (hoặc ~) + tên ngôn ngữ tuỳ chọn. Dòng đóng: cùng loại ký tự, độ dài ≥ dòng mở
      // (không đóng thì khối kéo đến hết văn bản, đúng như Markdown). Bên trong khối: #, ##, input:, output:, #test… chỉ là chữ thường.
      function mdFenceOpen(line) {
        const m = /^ {0,3}(`{3,}|~{3,})[ \t]*([^\n]*?)[ \t]*$/.exec(line);
        if (!m || (m[1][0] === '`' && m[2].indexOf('`') >= 0)) return null;
        return { ch: m[1][0], len: m[1].length, info: m[2] };
      }
      function mdFenceClose(line, f) {
        const m = /^ {0,3}(`{3,}|~{3,})[ \t]*$/.exec(line);
        return !!m && m[1][0] === f.ch && m[1].length >= f.len;
      }
      // chạy qua từng dòng, trả về [{ from, to, info }] (chỉ số dòng, gồm cả dòng mở/đóng)
      function mdFenceRanges(lines) {
        const out = []; let f = null, from = 0;
        lines.forEach((ln, i) => {
          if (!f) { const o = mdFenceOpen(ln); if (o) { f = o; from = i; } }
          else if (mdFenceClose(ln, f)) { out.push({ from, to: i, info: f.info }); f = null; }
        });
        if (f) out.push({ from, to: lines.length - 1, info: f.info, open: true });
        return out;
      }
      const mdLang = info => String(info || '').trim().split(/\s+/)[0].replace(/^\{?\.?|\}?$/g, '').replace(/[^\w+#.]/g, '');
      // ```cpp … ``` -> [code:cpp] … [/code] (định dạng khung code của web) — dùng cho các ô văn bản (mô tả, yêu cầu, ghi chú, giải thích…)
      function fencesToCode(text) {
        const lines = String(text || '').split('\n'), rs = mdFenceRanges(lines);
        if (!rs.length) return String(text || '');
        const out = []; let p = 0;
        rs.forEach(r => {
          for (; p < r.from; p++) out.push(lines[p]);
          const lang = mdLang(r.info);
          out.push(lang ? '[code:' + lang + ']' : '[code]');
          const end = (r.open || !mdFenceClose(lines[r.to], mdFenceOpen(lines[r.from]))) ? r.to : r.to - 1;
          for (let k = r.from + 1; k <= end; k++) out.push(lines[k]);
          out.push('[/code]'); p = r.to + 1;
        });
        for (; p < lines.length; p++) out.push(lines[p]);
        return out.join('\n');
      }
      // nội dung bọc trọn trong 1 khối ``` … ``` (test mẫu input/output, code mẫu) -> chỉ lấy phần bên trong, giữ nguyên từng dòng
      function unfence(text) {
        const s = String(text || '').replace(/^\s*\n/, '').replace(/\s+$/, '');
        const lines = s.split('\n'), rs = mdFenceRanges(lines);
        if (rs.length && rs[0].from === 0 && rs[0].to === lines.length - 1) {
          const closed = !rs[0].open;
          return lines.slice(1, closed ? -1 : undefined).join('\n');
        }
        return String(text || '').trim();
      }
      function maskProtected(text) {
        const blank = m => m.replace(/[^\n]/g, 'x');
        let t = (text || '')
          .replace(/\[code(?::[\w+#.]+)?\][\s\S]*?\[\/code\]/g, blank)
          .replace(/\[table[^\]]*\][\s\S]*?\[\/table\]/g, blank)
          .replace(/\[img:[^\]]*\]/g, blank);
        const lines = t.split('\n');
        mdFenceRanges(lines).forEach(r => { for (let k = r.from; k <= r.to; k++) lines[k] = lines[k].replace(/[^\n]/g, 'x'); });
        return lines.join('\n').replace(/`[^`\n]+`/g, blank);
      }
      // tách toàn văn bản thành các section theo dòng tiêu đề ## trở lên (##, ###, ####...)
      // dùng {2,6} (không phải {1,6}) để không đụng độ với marker mục con dùng 1 dấu # (#sub1, #test2...)
      function splitSections(text) {
        const src = (text || '').replace(/\r\n/g, '\n');
        const lines = src.split('\n');
        const masked = maskProtected(src).split('\n');
        const sections = [];
        let current = null;
        lines.forEach((line, i) => {
          // Markdown ATX: tối đa 3 dấu cách thụt, 2–6 dấu #, rồi BẮT BUỘC có khoảng trắng (hoặc hết dòng). "##abc", "#include" không phải tiêu đề.
          const hm = /^ {0,3}(#{2,6})(?:[ \t]+[^\n]*)?$/.exec(masked[i]);
          // trong mục "### Lời giải", các tiêu đề CẤP SÂU HƠN (#### Subtask 1, #### Code C++…) là mục con của lời giải, không tách thành mục mới
          if (hm && !(current && current.sol && hm[1].length > current.level)) {
            if (current) sections.push(current);
            const ttl = line.replace(/^ {0,3}#{2,6}[ \t]*/, '').replace(/[ \t]+#+[ \t]*$/, '').replace(/\s*[:：]?\s*$/, '').trim();
            current = { title: ttl, level: hm[1].length, sol: SECTION_MAP[normKey(ttl)] === 'solution', lines: [] };
          } else if (current) {
            current.lines.push(line);
          }
        });
        if (current) sections.push(current);
        return sections;
      }
      // tách 1 khối text thành các mục con theo marker 1 dấu # + tên + số (vd #sub1, #subtask2, #test3, # Test 4...)
      // - hỗ trợ nhiều marker trên cùng 1 dòng, vd "#sub1 #sub2 #sub3"
      // - marker phải có tên (sub/test) — hoặc là "#số" đứng đầu dòng; "C#", "#include", "cây #3" giữa câu KHÔNG bị coi là marker
      // - nội dung trong [code]/[table]/[img] không bao giờ bị tách
      function splitItems(text, wordRe) {
        const masked = maskProtected(text);
        const re = new RegExp('(?:(^|[^\\w#&])#[ \\t]*(?:' + wordRe + ')[a-z]*(?:[ \\t]*(\\d+))?(?:[ \\t]*[:：])?|^([ \\t]*)#[ \\t]*(\\d+)(?:[ \\t]*[:：]|(?=[ \\t]*$)))', 'gim');
        const hits = [];
        let m;
        while ((m = re.exec(masked)) !== null) {
          const prefix = m[1] ? m[1].length : 0;
          hits.push({ num: m[2] || m[4] || '', start: m.index + prefix, end: re.lastIndex, bare: m[3] !== undefined });
          if (m[0].length === 0) re.lastIndex++;
        }
        // đã có marker có tên (#test1, #sub2…) thì dòng "#số" trơn (vd "# 5" trong dữ liệu test) chỉ là chữ thường, không tách mục
        if (hits.some(h => !h.bare)) { for (let k = hits.length - 1; k >= 0; k--) if (hits[k].bare) hits.splice(k, 1); }
        if (!hits.length) {
          const trimmed = (text || '').trim();
          return trimmed ? [{ num: '', content: trimmed }] : [];
        }
        const blocks = [];
        for (let i = 0; i < hits.length; i++) {
          const start = hits[i].end;
          const end = (i + 1 < hits.length) ? hits[i + 1].start : text.length;
          blocks.push({ num: hits[i].num, content: text.slice(start, end).trim() });
        }
        return blocks;
      }
      function parseTestBlock(bodyLines) {
        const markers = [
          { key: 'input', re: /^\s*(?:input|inp|in|vao|đầu\s*vào|dau\s*vao)\s*[:：]\s*(.*)$/i },
          { key: 'output', re: /^\s*(?:output|out|ra|đầu\s*ra|dau\s*ra)\s*[:：]\s*(.*)$/i },
          { key: 'explain', re: /^\s*(?:explain|giải\s*thích|giai\s*thich|note|ghi\s*chú|ghi\s*chu)\s*[:：]\s*(.*)$/i },
          { key: 'col3', re: /^\s*(?:col3|cot3|cột\s*3|cot\s*3)\s*[:：]\s*(.*)$/i },
        ];
        // explain có thể nhiều dòng + chứa [table]/[code]/[img]: dòng nằm trong các khối đó không được coi là marker
        const masked = maskProtected(bodyLines.join('\n')).split('\n');
        const result = { input: '', output: '', explain: '' };
        let key = null, buf = [];
        const seen = {};
        function flush() { if (key) result[key] = buf.join('\n').trim(); buf = []; }
        bodyLines.forEach((line, i) => {
          let hit = null;
          for (const m of markers) {
            if (!m.re.test(masked[i])) continue;
            const mm = line.match(m.re);
            if (mm) { hit = { k: m.key, v: mm[1] }; break; }
          }
          // col3: img | text | both  -> đặt giải thích vào cột thứ 3 của bảng test mẫu (1 dòng, đặt ở đâu trong test cũng được)
          if (hit && hit.k === 'col3') {
            const v = stripDiacritics(hit.v || '').toLowerCase().trim();
            const mode = /^(both|ca|all)\b/.test(v) ? 'both' : /(anh|img|image|hinh)/.test(v) ? 'img' : /(text|chu|van|loi)/.test(v) ? 'text' : '';
            if (mode) result.col3 = mode;
            return;
          }
          // đang ở explain: dòng kiểu "Ghi chú: ...", "Output: ..." chỉ là chữ trong lời giải thích, không phải marker mới
          // (explain đứng sau input + output là thứ tự thông thường; nếu explain đứng trước thì input/output vẫn được nhận)
          if (hit && key === 'explain' && (hit.k === 'explain' || (seen.input && seen.output))) hit = null;
          if (hit) seen[hit.k] = true;
          if (hit) { flush(); key = hit.k; buf = hit.v ? [hit.v] : []; }
          else if (key) { buf.push(line); }
        });
        flush();
        result.input = unfence(result.input); result.output = unfence(result.output);   // input/output viết trong khối ``` … ``` thì lấy nguyên văn bên trong
        result.explain = fencesToCode(result.explain);
        return result;
      }
      const TYPE_LABEL_VI = {
        desc: 'Mô tả', requirement: 'Yêu cầu', 'input-req': 'Input', 'output-req': 'Output',
        subtasks: 'Subtask', gcons: 'Ràng buộc chung', io: 'Test mẫu', note: 'Note', scoring: 'Scoring',
        title: 'Tiêu đề', org: 'Đơn vị', 'org-sub': 'Đơn vị phụ', file: 'File', code: 'Mã bài', time: 'Thời gian', mem: 'Bộ nhớ',
        solution: 'Lời giải', 'sol-idea': 'Ý tưởng giải', 'sol-complexity': 'Độ phức tạp', 'sol-lang': 'Ngôn ngữ code mẫu', 'sol-code': 'Code mẫu',
      };
      // ---------- Scoring (chấm điểm từng phần) ----------
      // Định dạng trong text:
      //   ### Scoring
      //   title: Cách chấm điểm            (tuỳ chọn)
      //   position: before | after         (tuỳ chọn — đặt trước / sau phần Ràng buộc; mặc định before)
      //   total: 100                       (tuỳ chọn — tổng điểm của bài, để đối chiếu với tổng cột điểm)
      //   sum: yes | no                    (tuỳ chọn — cộng tổng cột cuối; bỏ trống = tự đoán: cột cuối tên "Điểm" và toàn số)
      //   intro: đoạn mở đầu (nhiều dòng được)
      //   | Subtask | Điều kiện | Điểm |    (dòng đầu = tiêu đề cột, tối đa 5 cột; dòng |---|---| là tuỳ chọn)
      //   | 1 | $n \le 1000$ | 30 |
      //   outro: ghi chú sau bảng (nhiều dòng được)
      const SCORE_KEYS = {
        title: 'title', tieude: 'title', ten: 'title',
        position: 'position', pos: 'position', vitri: 'position',
        sum: 'sum', tong: 'sum', congtong: 'sum',
        total: 'target', target: 'target', tongdiem: 'target', diemtoida: 'target',
        intro: 'intro', modau: 'intro', truocbang: 'intro',
        outro: 'outro', ghichu: 'outro', note: 'outro', chuthich: 'outro', saubang: 'outro',
      };
      // tách 1 dòng bảng dạng | a | b | c | thành các ô; dấu | nằm trong $...$ (vd $|a_i|$) hoặc viết \| thì không bị tách
      function splitTableCells(line) {
        let str = line.trim();
        if (str.startsWith('|')) str = str.slice(1);
        if (str.endsWith('|') && !str.endsWith('\\|')) str = str.slice(0, -1);
        const cells = [];
        let cur = '', inMath = false;
        for (let i = 0; i < str.length; i++) {
          const ch = str[i], nx = str[i + 1];
          if (ch === '\\' && nx === '|') { cur += inMath ? '\\|' : '|'; i++; continue; }
          if (ch === '\\' && nx === '$') { cur += '\\$'; i++; continue; }
          if (ch === '$') inMath = !inMath;
          if (ch === '|' && !inMath) { cells.push(cur.trim()); cur = ''; continue; }
          cur += ch;
        }
        cells.push(cur.trim());
        return cells;
      }
      function parseScoringBody(body) {
        const lines = (body || '').replace(/\r\n/g, '\n').split('\n');
        const r = { title: null, position: '', sum: null, target: '', intro: [], outro: [], table: [] };
        const KEY_RE = /^\s*([^\s:：|$\[][^:：|$]{0,30}?)\s*[:：]\s*(.*)$/;
        let cur = null, seenTable = false;
        lines.forEach(line => {
          const t = line.trim();
          if (t.startsWith('|')) { r.table.push(splitTableCells(t)); seenTable = true; cur = null; return; }
          const km = line.match(KEY_RE);
          const kk = km ? SCORE_KEYS[normKey(km[1])] : null;
          if (kk === 'intro' || kk === 'outro') {
            cur = kk;
            if (r[kk].length) r[kk].push('');
            if (km[2]) r[kk].push(km[2]);
          } else if (kk) {
            r[kk] = km[2].trim(); cur = null;
          } else if (cur) {
            r[cur].push(line);
          } else if (t) {
            cur = seenTable ? 'outro' : 'intro';   // chữ trơn không có nhãn: trước bảng = mở đầu, sau bảng = ghi chú
            r[cur].push(line);
          }
        });
        const isSep = row => row.length > 0 && row.every(c => /^:?-+:?$/.test(c.replace(/\s/g, '')));
        const rows = r.table.filter(row => !isSep(row));
        let warn = '';
        let headers = rows.length ? rows[0] : [];
        let bodyRows = rows.slice(1);
        if (headers.length > SCORE_MAX_COLS) {
          warn = `bảng điểm có ${headers.length} cột, chỉ giữ ${SCORE_MAX_COLS} cột đầu`;
          headers = headers.slice(0, SCORE_MAX_COLS);
        }
        bodyRows = bodyRows.map(row => row.slice(0, headers.length));
        const pos = normKey(r.position);
        const position = (pos.includes('sau') || pos.includes('after')) ? 'after' : 'before';
        let sumLast;
        if (r.sum !== null && r.sum !== '') {
          sumLast = ['1', 'true', 'yes', 'y', 'co', 'x', 'on', 'bat', 'dung'].includes(normKey(r.sum));
        } else {
          const last = headers.length - 1;
          const cells = bodyRows.map(row => (row[last] || '').trim()).filter(Boolean);
          sumLast = last >= 0 && /diem|point|score|pts/.test(normKey(headers[last] || '')) &&
            cells.length > 0 && cells.every(c => /^\d+(?:[.,]\d+)?$/.test(c));
        }
        return {
          warn,
          scoring: normalizeScore({
            enabled: true, title: r.title, position,
            intro: r.intro.join('\n').trim(), headers, rows: bodyRows, sumLast,
            target: r.target, outro: r.outro.join('\n').trim(),
          }),
        };
      }
      function parseFullText(text) {
        const out = {};
        const recognized = [];
        splitSections(text).forEach(sec => {
          const type = guessSectionType(normKey(sec.title));
          if (!type) return;
          recognized.push(type);
          const body = sec.lines.join('\n');
          if (type === 'subtasks') {
            const items = splitItems(body, 'sub');
            out.subtasks = items.map((it, i) => {
              const idx = it.num || (i + 1);
              let content = it.content;
              let label = '';
              let pipeIdx = -1, inM = false;
              for (let ci = 0; ci < content.length; ci++) {
                const c = content[ci];
                if (c === '\\' && content[ci + 1] === '$') { ci++; continue; }
                if (c === '$') inM = !inM;
                else if (c === '|' && !inM) { pipeIdx = ci; break; }
              }
              if (pipeIdx !== -1) {
                label = content.slice(0, pipeIdx).trim();
                content = content.slice(pipeIdx + 1).trim();
              }
              content = content.split('\n').map(l => l.trim()).filter(Boolean).join('\n');
              const desc = label ? `Subtask ${idx} (${label}):` : `Subtask ${idx}:`;
              return { desc, cond: content };
            });
          } else if (type === 'io') {
            const items = splitItems(body, 'test');
            out.io = items.map(it => parseTestBlock(it.content.split('\n')))
              .filter(t => t.input || t.output || t.explain);
          } else if (type === 'solution') {
            out.solutionText = body.trim();   // dựng thành subtask / nhận xét / code ở module Lời giải (xem __solParseToSol)
          } else if (type === 'scoring') {
            const res = parseScoringBody(body);
            out.scoring = res.scoring;
            if (res.warn) out.scoringWarn = res.warn;
          } else if (['title', 'org', 'org-sub', 'file', 'code', 'time', 'mem', 'sol-complexity'].includes(type)) {
            out[type] = body.trim().split('\n')[0].trim();
          } else if (type === 'sol-lang') {
            const raw = normKey(body.trim().split('\n')[0] || '');
            if (raw.includes('cpp') || raw === 'c') out[type] = 'cpp';
            else if (raw.includes('python') || raw.includes('py')) out[type] = 'py';
            else if (raw.includes('pascal') || raw.includes('pas')) out[type] = 'pas';
            else if (raw.includes('java')) out[type] = 'java';
          } else {
            out[type] = type === 'sol-code' ? unfence(body) : fencesToCode(body.trim());
          }
        });
        return { data: out, recognized };
      }
      function applyParsedData(data) {
        const fieldMap = {
          title: 'f-title', org: 'f-org', 'org-sub': 'f-org-sub', file: 'f-file', code: 'f-code', time: 'f-time', mem: 'f-mem',
          desc: 'f-desc', requirement: 'f-requirement', 'input-req': 'f-input-req', 'output-req': 'f-output-req', gcons: 'f-gcons', note: 'f-note',
          'sol-idea': 'f-sol-idea', 'sol-complexity': 'f-sol-complexity', 'sol-lang': 'f-sol-lang', 'sol-code': 'f-sol-code',
        };
        Object.keys(fieldMap).forEach(k => {
          if (data[k] !== undefined && data[k] !== '') { $(fieldMap[k]).value = data[k]; }
        });
        // gán trực tiếp value ở trên không tự bắn sự kiện 'input', nên "tên bài" (dùng khi đổi tên / xuất PDF)
        // không tự đồng bộ theo — đồng bộ thủ công tại đây để tên tab khớp với Tiêu đề vừa nhập.
        if (data.title && data.title.trim()) {
          problems[activeProblemIdx].name = data.title.trim();
        }
        if (data.solutionText && window.__solFromText) window.__solFromText(data.solutionText);
        if (data.subtasks && data.subtasks.length) { subtasks = data.subtasks; }
        if (data.io && data.io.length) { ioSamples = data.io; }
        if (data.scoring) { scoring = data.scoring; }
        renderIOForm();
        renderSubForm();
        renderScoreForm();
        renderPreview();
        if (document.getElementById('problemTabsRow')) renderProblemTabs();
      }

      const importText = document.getElementById('importText');

      // ---------- tải file text mẫu (.txt) về máy — chủ đề PokéLab Studio ----------
      const SAMPLE_TXT = `### Đơn vị
PokéLab Studio

### Đơn vị phụ
Created with love by Ceoworldmaster

### Tiêu đề
Pikachu Sạc Năng Lượng Phòng Lab

### File
POKELAB.*

### Mã bài
PKL01

### Thời gian
1 giây / test

### Bộ nhớ
256 MB

### Mô tả
Trong trung tâm nghiên cứu **PokéLab Studio**, có $n$ viên pin mặt trời xếp thẳng hàng, viên thứ $i$ đang tích trữ $a_i$ đơn vị điện năng.

Pikachu cần chọn ra **một dãy liên tiếp** các viên pin để nạp điện sao cho tổng điện năng thu được là lớn nhất, đồng thời số viên pin được chọn phải ==không vượt quá== $k$ viên để không làm quá tải mạch.

### Yêu cầu
Hãy giúp **PokéLab Studio** tính tổng năng lượng tối đa Pikachu có thể nạp:
$$E = \\max_{1 \\le l \\le r \\le n,\\ r-l+1 \\le k} \\sum_{i=l}^{r} a_i$$

### Input
Dòng đầu tiên chứa hai số nguyên $n$ và $k$.
Dòng thứ hai chứa $n$ số nguyên $a_1, a_2, \\dots, a_n$ — lượng điện của từng viên pin.

### Output
In ra một số nguyên duy nhất là năng lượng lớn nhất Pikachu nạp được.

### Ràng buộc chung
$1 \\le k \\le n \\le 10^5$
$0 \\le a_i \\le 10^4$

### Subtask
#sub1: 30 điểm | $n \\le 1000$
$a_i \\le 100$
#sub2: 30 điểm | $k = n$
#sub3: 40 điểm | Không có ràng buộc gì thêm

### Scoring
title: Cách chấm điểm (PokéLab Judge)
position: after
total: 100
intro: Điểm của mỗi subtask chỉ được tính khi lời giải trả về **AC** trên tất cả các test trong subtask đó.
| Subtask | Điều kiện | Điểm |
|---|---|---|
| 1 | $n \\le 1000$, $a_i \\le 100$ | 30 |
| 2 | $k = n$ | 30 |
| 3 | Không có ràng buộc gì thêm | 40 |
outro: Tổng điểm của bài là $100$ (chúc bạn thật nhiều AC cùng PokéLab Studio!).

### Test mẫu
#test1
input: 5 2
3 7 2 9 4
output: 13
explain: Các đoạn liên tiếp dài tối đa $2$ cây:

[table header=row align=c,c]
Đoạn | Tổng
Cây 1-2 | 10
Cây 2-3 | 9
Cây 3-4 | 11
Cây 4-5 | 13
[/table]

Đoạn lớn nhất là cây 4-5 với tổng $9 + 4 = 13$.

#test2
input: 3 1
1 2 3
output: 3

#test3
input: 4 4
5 0 5 0
output: 10
explain: Vì $k = n$ nên được chọn cả dãy:
[code:text]
5 + 0 + 5 + 0 = 10
[/code]

### Note
Với $30\\%$ số test, $n \\le 1000$.
Có thể giải bằng thuật toán hai con trỏ (two-pointer) hoặc hàng đợi đơn điệu (deque) để đạt độ phức tạp $O(n)$.

### Lời giải
#### Nhận xét chung
Bài toán cơ bản về **cửa sổ trượt**. Chú ý dùng kiểu 64 bit vì tổng có thể lên tới $10^9$.

#### Subtask 1: $n \\le 1000$
- Duyệt mọi đoạn $[l, r]$ có độ dài tối đa $k$ rồi cộng trực tiếp.
- Độ phức tạp: $O(n \\cdot k)$.

#### Subtask 2: $k = n$
- Đáp án là tổng của cả dãy.
- Độ phức tạp: $O(n)$.

#### Subtask 3: toàn bộ giới hạn
- Duy trì tổng của tối đa $k$ cây liên tiếp gần nhất: cộng cây mới vào, trừ cây vừa ra khỏi cửa sổ, đồng thời cập nhật giá trị lớn nhất.
- Vì mọi $a_i \\ge 0$ nên đoạn tối ưu luôn có thể kéo dài đúng $k$ cây.
- Độ phức tạp: Time $O(n)$, Space $O(n)$.

#### Code C++
\`\`\`cpp
#include <bits/stdc++.h>
using namespace std;
int main(){
    int n, k; cin >> n >> k;
    vector<long long> a(n);
    for (auto &x : a) cin >> x;
    long long sum = 0, best = 0;
    for (int i = 0; i < n; i++) {
        sum += a[i];
        if (i >= k) sum -= a[i - k];
        best = max(best, sum);
    }
    cout << best << "\\n";
}
\`\`\`
`;
      document.getElementById('btnDownloadSample').addEventListener('click', () => {
        const blob = new Blob([SAMPLE_TXT], { type: 'text/plain;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'de-mau-dragonite.txt';
        document.body.appendChild(a);
        a.click();
        a.remove();
        URL.revokeObjectURL(url);
      });

      // ---------- tải file .txt lên, đổ nội dung vào ô nhập ----------
      const importFileInput = document.getElementById('importFileInput');
      document.getElementById('btnUploadTxt').addEventListener('click', () => importFileInput.click());
      importFileInput.addEventListener('change', () => {
        const file = importFileInput.files && importFileInput.files[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = () => {
          importText.value = reader.result;
          document.getElementById('importStatus').textContent = `Đã tải nội dung từ "${file.name}" — kiểm tra rồi bấm Biên dịch.`;
          document.getElementById('importStatus').style.color = '';
        };
        reader.onerror = () => {
          document.getElementById('importStatus').textContent = 'Không đọc được file, hãy thử lại.';
          document.getElementById('importStatus').style.color = '#B91C1C';
        };
        reader.readAsText(file, 'utf-8');
        importFileInput.value = '';
      });

      // =====================================================================
      // NHẬP NHIỀU ĐỀ CÙNG LÚC  (Text: ngăn cách bằng "=== Bài N ===" · JSON: nhiều file / dán trực tiếp)
      // =====================================================================
      const impEl = id => document.getElementById(id);

      // ---------- chuyển chế độ AI Studio / Text / JSON + mở panel nhập từ nơi khác ----------
      function setImportMode(mode) {
        const m = (mode === 'text' || mode === 'json' || mode === 'ai') ? mode : 'ai';
        const aiEl = impEl('impModeAi');
        if (aiEl) aiEl.classList.toggle('hidden', m !== 'ai');
        impEl('impModeText').classList.toggle('hidden', m !== 'text');
        impEl('impModeJson').classList.toggle('hidden', m !== 'json');
        document.querySelectorAll('.imp-seg-btn').forEach(b => b.classList.toggle('active', b.dataset.mode === m));
      }
      function openImportPanel(mode) {
        const panel = impEl('formPanel');
        if (panel && panel.classList.contains('hidden')) impEl('togglePanel').click();
        const tab = document.querySelector('.section-tab[data-tab="import"]');
        if (tab) tab.click();
        setImportMode(mode || 'text');
      }
      document.querySelectorAll('.imp-seg-btn').forEach(b => b.addEventListener('click', () => setImportMode(b.dataset.mode)));
      impEl('btnOpenImportText').addEventListener('click', () => openImportPanel('text'));
      impEl('btnOpenImportJSON').addEventListener('click', () => openImportPanel('json'));
      // nhấn vào tab "Nhập AI" mặc định hiện chế độ Text nếu chưa chọn gì
      impEl('importTarget').addEventListener('change', e => {
        impEl('importFolderName').classList.toggle('hidden', e.target.value !== 'folder');
      });

      // ---------- tiện ích: thêm bài / thư mục vào dữ liệu đang mở ----------
      function problemIsBlank(p) {
        const st = p && p.state;
        if (!st) return true;
        const g = (grp, id) => (((st[grp] || {})[id]) || '').trim();
        const ioEmpty = !st.io || st.io.every(t => !((t.input || '').trim() || (t.output || '').trim() || (t.explain || '').trim()));
        return !g('meta', 'f-title') && !g('body', 'f-desc') && !g('body', 'f-requirement')
          && !g('body', 'f-input-req') && !g('body', 'f-output-req') && !g('body', 'f-gcons') && ioEmpty && !(st.sub && st.sub.length);
      }
      // thêm danh sách bài [{name,state}] vào thư mục đang mở; nếu bài đang mở còn trống thì thay luôn bài trống đó
      function addProblemsToCurrentFolder(list) {
        problems[activeProblemIdx].state = collectState();
        let firstIdx;
        if (problemIsBlank(problems[activeProblemIdx])) {
          problems.splice(activeProblemIdx, 1, ...list);
          firstIdx = activeProblemIdx;
        } else {
          firstIdx = problems.length;
          problems.push(...list);
        }
        activeProblemIdx = firstIdx;
        applyState(problems[activeProblemIdx].state);
        renderProblemTabs();
        scheduleAutosave();
        scheduleAutoRetranslate();
      }
      // thêm 1 hoặc nhiều thư mục mới (không đụng thư mục đang có), rồi mở thư mục mới đầu tiên
      function addFolderObjects(arr) {
        problems[activeProblemIdx].state = collectState();
        syncCurrentIntoFolder();
        const firstNew = folders.length;
        arr.forEach(f => folders.push(f));
        loadFolderIntoCurrent(firstNew);
        applyState(problems[activeProblemIdx].state);
        renderFolderTabs();
        renderProblemTabs();
        syncOverviewSettingsUI();
        syncExamHeaderSettingsUI();
        scheduleAutosave();
        scheduleAutoRetranslate();
      }
      function validFolderColor(c, i) {
        return (typeof c === 'string' && /^#[0-9a-f]{3,8}$/i.test(c)) ? c : FOLDER_COLORS[i % FOLDER_COLORS.length];
      }

      // =====================================================================
      //  TEXT: tách nhiều đề
      // =====================================================================
      // dòng ngăn cách đề:  === Bài 2 ===  |  =====  |  #bài 2  |  #problem 2: Tên đề
      // (các khối [code]/[table]/[img] được che đi nên "===" trong code không bị nhầm)
      const PROBLEM_DELIM_RE = /^\s*(?:={3,}\s*(.*?)\s*=*|#\s*(?:bài|bai|problem|prob)\s*(\d*)(?:\s*[:：]\s*(.*?))?)\s*$/i;
      function splitProblemsText(text) {
        const src = (text || '').replace(/\r\n/g, '\n');
        const lines = src.split('\n');
        const masked = maskProtected(src).split('\n');
        const chunks = [];
        let cur = { label: '', lines: [] };
        lines.forEach((line, i) => {
          const m = PROBLEM_DELIM_RE.exec(masked[i]);
          if (m) {
            chunks.push(cur);
            let label = '';
            if (m[1] !== undefined) label = m[1];
            else label = (m[3] || '').trim() || (m[2] ? 'Bài ' + m[2] : '');
            cur = { label: label.trim(), lines: [] };
          } else {
            cur.lines.push(line);
          }
        });
        chunks.push(cur);
        return chunks.map(c => ({ label: c.label, text: c.lines.join('\n') })).filter(c => c.text.trim());
      }

      // dữ liệu đã parse -> state đầy đủ của 1 bài (cùng cấu trúc collectState())
      function stateFromParsed(data, keep) {
        const st = blankState(keep && keep.org, keep && keep.orgSub);
        const put = (grp, id, v) => { if (v !== undefined && v !== '') st[grp][id] = v; };
        put('meta', 'f-title', data.title); put('meta', 'f-org', data.org); put('meta', 'f-org-sub', data['org-sub']);
        put('meta', 'f-file', data.file); put('meta', 'f-code', data.code); put('meta', 'f-time', data.time); put('meta', 'f-mem', data.mem);
        put('body', 'f-desc', data.desc); put('body', 'f-requirement', data.requirement);
        put('body', 'f-input-req', data['input-req']); put('body', 'f-output-req', data['output-req']); put('body', 'f-gcons', data.gcons);
        put('note', 'f-note', data.note);
        put('solution', 'f-sol-idea', data['sol-idea']); put('solution', 'f-sol-complexity', data['sol-complexity']);
        put('solution', 'f-sol-lang', data['sol-lang']); put('solution', 'f-sol-code', data['sol-code']);
        if (data.solutionText && window.__solParseToSol) { const sl = window.__solParseToSol(data.solutionText); if (sl) st.sol = sl; }
        if (data.io && data.io.length) st.io = JSON.parse(JSON.stringify(data.io));
        if (data.subtasks && data.subtasks.length) st.sub = JSON.parse(JSON.stringify(data.subtasks));
        if (data.scoring) st.score = JSON.parse(JSON.stringify(data.scoring));
        return st;
      }

      let impTextStage = [];
      function renderTextPreview() {
        const box = impEl('importPreview');
        if (!impTextStage.length) { box.classList.add('hidden'); box.innerHTML = ''; return; }
        const nOk = impTextStage.filter(x => x.ok).length;
        const nSel = impTextStage.filter(x => x.ok && x.checked).length;
        box.classList.remove('hidden');
        box.innerHTML = `
          <div class="imp-prev-head">
            <span>Nhận diện được <b>${nOk}</b>/${impTextStage.length} đề — tick đề cần nhập</span>
            <span class="imp-links">
              <button type="button" data-tact="all">Chọn tất cả</button>
              <button type="button" data-tact="none">Bỏ chọn</button>
              <button type="button" data-tact="close">Đóng</button>
            </span>
          </div>
          ${impTextStage.map((it, i) => `
            <label class="imp-row${it.ok ? '' : ' bad'}">
              <input type="checkbox" data-i="${i}" ${it.checked ? 'checked' : ''} ${it.ok ? '' : 'disabled'}>
              <span class="imp-num">${i + 1}</span>
              <span class="imp-main">
                <span class="imp-title">${esc(it.name)}</span>
                <span class="imp-chips">${it.chips.map(c => `<span class="imp-chip${c.ok ? ' ok' : ''}">${esc(c.t)}</span>`).join('')}</span>
                ${it.warn.map(w => `<span class="imp-warn">⚠ ${esc(w)}</span>`).join('')}
                ${it.ok ? '' : '<span class="imp-err">Không nhận diện được mục nào — kiểm tra lại các dòng ### Tiêu đề…</span>'}
              </span>
            </label>`).join('')}
          <div class="imp-prev-foot">
            <span class="hint" style="margin:0">${impEl('importTarget').value === 'folder' ? 'Sẽ tạo thư mục mới' : 'Sẽ thêm vào thư mục đang mở'}</span>
            <button type="button" class="btn-primary-teal" data-tact="commit" ${nSel ? '' : 'disabled'}>Nhập ${nSel} đề</button>
          </div>`;
      }
      impEl('importPreview').addEventListener('change', e => {
        const cb = e.target.closest('input[type=checkbox][data-i]');
        if (!cb) return;
        impTextStage[+cb.dataset.i].checked = cb.checked;
        renderTextPreview();
      });
      impEl('importPreview').addEventListener('click', e => {
        const btn = e.target.closest('[data-tact]');
        if (!btn) return;
        const act = btn.dataset.tact;
        if (act === 'all') { impTextStage.forEach(x => { if (x.ok) x.checked = true; }); renderTextPreview(); }
        else if (act === 'none') { impTextStage.forEach(x => { x.checked = false; }); renderTextPreview(); }
        else if (act === 'close') { impTextStage = []; renderTextPreview(); }
        else if (act === 'commit') commitTextImport();
      });

      function commitTextImport() {
        const picked = impTextStage.filter(x => x.ok && x.checked);
        if (!picked.length) return;
        const list = picked.map(x => ({ name: x.name, state: JSON.parse(JSON.stringify(x.state)) }));
        const target = impEl('importTarget').value;
        let where;
        if (target === 'folder') {
          const nm = impEl('importFolderName').value.trim() || 'Thư mục nhập';
          const f = makeFolder(nm, FOLDER_COLORS[folders.length % FOLDER_COLORS.length]);
          f.problems = list; f.activeProblemIdx = 0;
          addFolderObjects([f]);
          where = `thư mục mới “${nm}”`;
        } else {
          addProblemsToCurrentFolder(list);
          where = `thư mục “${folders[activeFolderIdx].name}”`;
        }
        impTextStage = [];
        renderTextPreview();
        importStatus.style.color = '#15803D';
        importStatus.textContent = `✓ Đã nhập ${list.length} đề vào ${where}.`;
        showBulkToast(`Đã nhập ${list.length} đề vào ${where}.`);
      }

      const importStatus = document.getElementById('importStatus');
      document.getElementById('importCancel').addEventListener('click', () => {
        importText.value = '';
        importStatus.style.color = '';
        importStatus.textContent = '';
        impTextStage = []; renderTextPreview();
        importText.focus();
      });
      document.getElementById('importCompile').addEventListener('click', () => {
        const raw = importText.value;
        if (!raw.trim()) return;
        const chunks = splitProblemsText(raw);
        const target = impEl('importTarget').value;

        // ----- 1 đề + chế độ tự động: giữ nguyên hành vi cũ (điền thẳng vào bài đang mở) -----
        if (chunks.length <= 1 && target === 'auto') {
          impTextStage = []; renderTextPreview();
          const { data, recognized } = parseFullText(chunks.length ? chunks[0].text : raw);
          if (!recognized.length) {
            importStatus.textContent = 'Không nhận diện được mục nào — hãy đặt tiêu đề mục bằng ## hoặc ### (vd: ### Mô tả) trước mỗi phần.';
            importStatus.style.color = '#B91C1C';
            return;
          }
          applyParsedData(data);
          const names = [...new Set(recognized)].map(t => TYPE_LABEL_VI[t] || t);
          let extra = '';
          if (data.gcons) extra += ' · ràng buộc chung';
          if (data.subtasks) extra += ` · ${data.subtasks.length} subtask`;
          if (data.io) extra += ` · ${data.io.length} test mẫu`;
          if (data.scoring) extra += ` · bảng chấm điểm (${data.scoring.rows.filter(r => r.some(c => (c || '').trim())).length} dòng)`;
          if (data.scoringWarn) extra += ` ⚠ ${data.scoringWarn}`;
          importStatus.style.color = '#15803D';
          importStatus.textContent = `✓ Đã nhận diện: ${names.join(', ')}${extra}. Chuyển sang các tab bên dưới để kiểm tra.`;
          setTimeout(() => {
            const metaTab = document.querySelector('.section-tab[data-tab="meta"]');
            if (metaTab) metaTab.click();
          }, 700);
          return;
        }

        // ----- nhiều đề (hoặc chọn đích riêng): dựng danh sách xem trước -----
        const keep = { org: impEl('f-org').value, orgSub: impEl('f-org-sub').value };
        impTextStage = chunks.map((c, i) => {
          const { data, recognized } = parseFullText(c.text);
          const ok = recognized.length > 0;
          const name = ((data.title || '').trim()) || c.label || ('Bài ' + (i + 1));
          const chips = [], warn = [];
          if (ok) {
            if (data.gcons) chips.push({ t: 'Ràng buộc chung', ok: true });
            if (data.subtasks) chips.push({ t: data.subtasks.length + ' subtask', ok: true });
            if (data.io) chips.push({ t: data.io.length + ' test mẫu', ok: true });
            if (data.scoring) chips.push({ t: 'Scoring', ok: true });
            if (data.note) chips.push({ t: 'Note' });
            if (data['sol-code'] || data['sol-idea'] || data.solutionText) chips.push({ t: 'Lời giải' });
            if (!(data.title || '').trim()) warn.push('Chưa có ### Tiêu đề — tên bài lấy theo dòng ngăn cách.');
            if (!data.requirement && !data.desc) warn.push('Chưa có ### Mô tả / ### Yêu cầu.');
            if (!data.io || !data.io.length) warn.push('Chưa có ### Test mẫu.');
            if (data.scoringWarn) warn.push(data.scoringWarn);
          }
          return { name, ok, checked: ok, chips, warn, state: ok ? stateFromParsed(data, keep) : null };
        });
        const nOk = impTextStage.filter(x => x.ok).length;
        if (!nOk) {
          impTextStage = []; renderTextPreview();
          importStatus.textContent = 'Không nhận diện được đề nào — hãy đặt tiêu đề mục bằng ## hoặc ### (vd: ### Mô tả) trước mỗi phần.';
          importStatus.style.color = '#B91C1C';
          return;
        }
        importStatus.style.color = '#15803D';
        importStatus.textContent = chunks.length > 1
          ? `✓ Tách được ${chunks.length} đề (${nOk} hợp lệ). Kiểm tra danh sách bên dưới rồi bấm “Nhập”.`
          : '✓ Đã biên dịch 1 đề. Bấm “Nhập” bên dưới để thêm vào đích đã chọn.';
        renderTextPreview();
        const pv = impEl('importPreview'); if (pv && pv.scrollIntoView) pv.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      });

      // ---------- file mẫu nhiều đề ----------
      const SAMPLE_TXT_2 = `### Tiêu đề
Đếm Số Chẵn

### File
EVEN.*

### Mã bài
DRB02

### Mô tả
Cho dãy gồm $n$ số nguyên $a_1, a_2, \\dots, a_n$.

### Yêu cầu
Đếm xem trong dãy có bao nhiêu số chẵn.

### Input
Dòng đầu chứa số nguyên $n$.
Dòng thứ hai chứa $n$ số nguyên $a_i$.

### Output
In ra một số nguyên là số lượng số chẵn.

### Ràng buộc chung
$1 \\le n \\le 10^5$
$|a_i| \\le 10^9$

### Subtask
#sub1: 50 điểm | $n \\le 1000$
#sub2: 50 điểm | Không có ràng buộc gì thêm

### Test mẫu
#test1
input: 5
1 2 3 4 6
output: 3
explain: Các số chẵn là $2, 4, 6$.
`;
      const SAMPLE_TXT_3 = `### Tiêu đề
Tổng Hai Số

### File
SUM.*

### Mã bài
DRB03

### Mô tả
Cho hai số nguyên $a$ và $b$.

### Yêu cầu
Tính tổng $a + b$.

### Input
Một dòng chứa hai số nguyên $a, b$.

### Output
In ra tổng $a + b$.

### Ràng buộc chung
$|a|, |b| \\le 10^9$

### Test mẫu
#test1
input: 3 4
output: 7
#test2
input: -5 2
output: -3
`;
      const SAMPLE_TXT_4 = `### Tiêu đề
Đếm Ô Tường

### File
WALL.*

### Mã bài
DRB04

### Mô tả
Cho bảng $n \\times m$ gồm các ký tự '.' (ô trống) và '#' (ô tường).

### Yêu cầu
Đếm số ô tường trong bảng.

### Input
Dòng đầu chứa hai số nguyên $n, m$.
$n$ dòng tiếp theo, mỗi dòng gồm $m$ ký tự '.' hoặc '#'.

### Output
In ra một số nguyên là số ô tường.

### Ràng buộc chung
$1 \\le n, m \\le 1000$

### Subtask
#sub1: 100 điểm | Không có ràng buộc gì thêm

### Test mẫu
#test1
input:
\`\`\`
3 4
#..#
.##.
....
\`\`\`
output: 4
explain: Dữ liệu chứa ký tự # nên được đặt trong khối rào bằng ba dấu huyền, web giữ nguyên từng dòng và không hiểu nhầm là tiêu đề hay marker.
`;
      function downloadBlob(text, mime, filename) {
        const blob = new Blob([text], { type: mime });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url; a.download = filename;
        document.body.appendChild(a); a.click(); a.remove();
        URL.revokeObjectURL(url);
      }
      impEl('btnDownloadSampleMulti').addEventListener('click', () => {
        const txt = SAMPLE_TXT.trim() + '\n\n=== Bài 2 ===\n' + SAMPLE_TXT_2.trim() + '\n\n=== Bài 3 ===\n' + SAMPLE_TXT_3.trim() + '\n\n=== Bài 4 ===\n' + SAMPLE_TXT_4.trim() + '\n';
        downloadBlob(txt, 'text/plain;charset=utf-8', 'de-mau-nhieu-de.txt');
      });

      // =====================================================================
      //  JSON: nhiều file / dán trực tiếp -> danh sách xem trước -> nhập
      // =====================================================================
      // chuẩn hoá 1 bài trong file JSON: thiếu mục nào tự bù bằng giá trị mặc định
      function normalizeImportedProblem(p, i) {
        if (!p || typeof p !== 'object') return null;
        let state = null, name = p.name;
        if (p.state && typeof p.state === 'object') state = p.state;
        else if (p.meta && p.body) state = p; // file chứa luôn "state" trần
        const blank = blankState('', '');
        let st = blank;
        if (state) {
          st = {};
          Object.keys(blank).forEach(k => {
            const b = blank[k], v = state[k];
            if (Array.isArray(b)) st[k] = Array.isArray(v) ? ((v.length || k === 'sub') ? v : b) : b;
            else if (k === 'score') st[k] = v || b;
            else st[k] = Object.assign({}, b, (v && typeof v === 'object') ? v : {});
          });
        }
        const title = (st.meta['f-title'] || '').trim();
        return { name: String(name || title || ('Bài ' + (i + 1))), state: JSON.parse(JSON.stringify(st)) };
      }
      // đọc mọi định dạng đã biết -> mảng thư mục [{name,color,problems,activeProblemIdx,examMeta}]
      function jsonToFolders(data, srcName) {
        const out = [];
        const pushFolder = (f, fallback) => {
          if (!f || !Array.isArray(f.problems)) return;
          const ps = f.problems.map((p, i) => normalizeImportedProblem(p, i)).filter(Boolean);
          if (!ps.length) return;
          out.push({
            name: String(f.name || fallback),
            color: f.color,
            problems: ps,
            activeProblemIdx: Math.min(Math.max(parseInt(f.activeProblemIdx, 10) || 0, 0), ps.length - 1),
            examMeta: (f.examMeta && typeof f.examMeta === 'object') ? f.examMeta : null,
            solDoc: (f.solDoc && typeof f.solDoc === 'object') ? f.solDoc : null,
          });
        };
        if (Array.isArray(data)) {
          if (data.length && data.every(x => x && Array.isArray(x.problems))) data.forEach((f, i) => pushFolder(f, `${srcName} ${i + 1}`));
          else pushFolder({ name: srcName, problems: data }, srcName);
        } else if (data && typeof data === 'object') {
          if (Array.isArray(data.folders)) data.folders.forEach((f, i) => pushFolder(f, `${srcName} ${i + 1}`));
          else if (data.folder) pushFolder(data.folder, srcName);
          else if (Array.isArray(data.problems)) pushFolder({ name: srcName, problems: data.problems, activeProblemIdx: data.activeProblemIdx, examMeta: data.examMeta }, srcName);
          else if (data.state || (data.meta && data.body)) pushFolder({ name: srcName, problems: [data] }, srcName);
        }
        return out;
      }

      let impJsonStage = [];   // [{ src, folder, checked }]
      let impJsonLog = [];     // [{ ok, msg }]
      function renderJsonLog() {
        impEl('impJsonStatus').innerHTML = impJsonLog.map(l => `<div class="${l.ok ? 'ok' : 'no'}">${l.ok ? '✓' : '✗'} ${esc(l.msg)}</div>`).join('');
      }
      function stageJSONText(text, srcName) {
        const clean = String(text || '').replace(/^\uFEFF/, '');
        let data;
        try { data = JSON.parse(clean); }
        catch (e) { impJsonLog.push({ ok: false, msg: `${srcName}: JSON không hợp lệ — ${e.message}` }); return false; }
        const fs = jsonToFolders(data, srcName);
        if (!fs.length) {
          impJsonLog.push({ ok: false, msg: `${srcName}: đọc được JSON nhưng không tìm thấy bài nào (cần có "folders", "folder" hoặc "problems").` });
          return false;
        }
        fs.forEach(f => impJsonStage.push({ src: srcName, folder: f, checked: true }));
        const nP = fs.reduce((n, f) => n + f.problems.length, 0);
        impJsonLog.push({ ok: true, msg: `${srcName}: ${fs.length} thư mục · ${nP} bài.` });
        return true;
      }
      function readFileAsText(file) {
        return new Promise((res, rej) => {
          const r = new FileReader();
          r.onload = () => res(r.result);
          r.onerror = () => rej(new Error('không đọc được file'));
          r.readAsText(file, 'utf-8');
        });
      }
      async function loadJSONFilesToStage(files) {
        impJsonLog = [];
        for (const f of files) {
          try { stageJSONText(await readFileAsText(f), f.name.replace(/\.json$/i, '')); }
          catch (e) { impJsonLog.push({ ok: false, msg: `${f.name}: ${e.message}` }); }
        }
        renderJsonLog();
        renderJsonStage();
      }

      function renderJsonStage() {
        const list = impEl('impJsonList');
        if (!impJsonStage.length) {
          list.innerHTML = '<div class="imp-empty"><i class="fa-regular fa-folder-open"></i> Chưa có gì trong danh sách — hãy chọn file .json hoặc dán JSON ở trên.</div>';
        } else {
          list.innerHTML = impJsonStage.map((it, i) => {
            const f = it.folder, color = validFolderColor(f.color, i);
            const names = f.problems.slice(0, 8).map(p => `<span class="imp-chip">${esc(p.name)}</span>`).join('')
              + (f.problems.length > 8 ? `<span class="imp-chip">+${f.problems.length - 8}</span>` : '');
            return `
              <div class="imp-row">
                <input type="checkbox" data-i="${i}" ${it.checked ? 'checked' : ''}>
                <span class="imp-num" style="background:${color}22;color:${color}"><i class="fa-solid fa-folder"></i></span>
                <span class="imp-main">
                  <input class="imp-name" data-name="${i}" value="${esc(f.name)}" title="Đổi tên thư mục trước khi nhập">
                  <span class="hint" style="margin:0">${f.problems.length} bài · từ “${esc(it.src)}”</span>
                  <span class="imp-chips">${names}</span>
                </span>
                <button type="button" class="imp-x" data-del="${i}" title="Bỏ khỏi danh sách">✕</button>
              </div>`;
          }).join('');
        }
        updateJsonSummary();
      }
      function updateJsonSummary() {
        const sel = impJsonStage.filter(x => x.checked);
        const nP = sel.reduce((n, x) => n + x.folder.problems.length, 0);
        impEl('impJsonSummary').innerHTML = impJsonStage.length
          ? `Danh sách chờ nhập: <b>${impJsonStage.length}</b> thư mục — đã chọn <b>${sel.length}</b> (${nP} bài)`
          : 'Danh sách chờ nhập: trống';
        const mode = document.querySelector('input[name="impJsonMode"]:checked').value;
        const btn = impEl('impJsonCommit');
        btn.disabled = !sel.length;
        btn.textContent = !sel.length ? 'Nhập' : (mode === 'merge' ? `Gộp ${nP} bài vào thư mục đang mở` : `Nhập ${sel.length} thư mục (${nP} bài)`);
      }
      impEl('impJsonList').addEventListener('change', e => {
        const cb = e.target.closest('input[type=checkbox][data-i]');
        if (cb) { impJsonStage[+cb.dataset.i].checked = cb.checked; updateJsonSummary(); }
      });
      impEl('impJsonList').addEventListener('input', e => {
        const inp = e.target.closest('input[data-name]');
        if (inp) impJsonStage[+inp.dataset.name].folder.name = inp.value;
      });
      impEl('impJsonList').addEventListener('click', e => {
        const del = e.target.closest('[data-del]');
        if (del) { impJsonStage.splice(+del.dataset.del, 1); renderJsonStage(); }
      });
      document.querySelectorAll('input[name="impJsonMode"]').forEach(r => r.addEventListener('change', updateJsonSummary));
      impEl('impJsonBox').querySelector('.imp-links').addEventListener('click', e => {
        const b = e.target.closest('[data-jact]');
        if (!b) return;
        if (b.dataset.jact === 'all') impJsonStage.forEach(x => { x.checked = true; });
        else if (b.dataset.jact === 'none') impJsonStage.forEach(x => { x.checked = false; });
        else if (b.dataset.jact === 'clear') { impJsonStage = []; impJsonLog = []; renderJsonLog(); }
        renderJsonStage();
      });

      impEl('impJsonCommit').addEventListener('click', () => {
        const picked = impJsonStage.filter(x => x.checked);
        if (!picked.length) return;
        const mode = document.querySelector('input[name="impJsonMode"]:checked').value;
        let msg;
        if (mode === 'merge') {
          const list = picked.flatMap(x => x.folder.problems);
          addProblemsToCurrentFolder(list);
          msg = `Đã gộp ${list.length} bài vào thư mục “${folders[activeFolderIdx].name}”.`;
        } else {
          const fs = picked.map((x, i) => {
            const f = makeFolder((x.folder.name || '').trim() || 'Thư mục nhập', validFolderColor(x.folder.color, folders.length + i));
            f.problems = x.folder.problems;
            f.activeProblemIdx = x.folder.activeProblemIdx;
            if (x.folder.examMeta) f.examMeta = Object.assign(defaultExamMeta(), x.folder.examMeta);
            if (x.folder.solDoc) f.solDoc = x.folder.solDoc;
            return f;
          });
          addFolderObjects(fs);
          const nP = fs.reduce((n, f) => n + f.problems.length, 0);
          msg = `Đã nhập ${fs.length} thư mục (${nP} bài).`;
        }
        impJsonStage = [];
        impJsonLog = [{ ok: true, msg }];
        renderJsonLog();
        renderJsonStage();
        showBulkToast(msg);
      });

      // chọn file / kéo-thả / dán
      const impJsonFilesInput = impEl('impJsonFiles');
      const impJsonDrop = impEl('impJsonDrop');
      impJsonDrop.addEventListener('click', () => impJsonFilesInput.click());
      impJsonDrop.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); impJsonFilesInput.click(); } });
      impJsonFilesInput.addEventListener('change', () => {
        const files = Array.from(impJsonFilesInput.files || []);
        impJsonFilesInput.value = '';
        if (files.length) loadJSONFilesToStage(files);
      });
      ['dragenter', 'dragover'].forEach(ev => impJsonDrop.addEventListener(ev, e => { e.preventDefault(); impJsonDrop.classList.add('drag'); }));
      ['dragleave', 'drop'].forEach(ev => impJsonDrop.addEventListener(ev, e => { e.preventDefault(); impJsonDrop.classList.remove('drag'); }));
      impJsonDrop.addEventListener('drop', e => {
        const files = Array.from((e.dataTransfer && e.dataTransfer.files) || []).filter(f => /\.json$/i.test(f.name) || f.type === 'application/json');
        if (files.length) loadJSONFilesToStage(files);
        else { impJsonLog = [{ ok: false, msg: 'Chỉ nhận file có đuôi .json.' }]; renderJsonLog(); }
      });
      impEl('impJsonRead').addEventListener('click', () => {
        const txt = impEl('impJsonText').value;
        if (!txt.trim()) { impJsonLog = [{ ok: false, msg: 'Ô dán JSON đang trống.' }]; renderJsonLog(); return; }
        impJsonLog = [];
        const ok = stageJSONText(txt, 'JSON dán' + (impJsonStage.length ? ' ' + (impJsonStage.length + 1) : ''));
        renderJsonLog();
        if (ok) { impEl('impJsonText').value = ''; impEl('impJsonLive').textContent = ''; renderJsonStage(); }
      });
      // báo ngay JSON hợp lệ / lỗi khi đang gõ-dán
      let impLiveTimer = null;
      impEl('impJsonText').addEventListener('input', () => {
        clearTimeout(impLiveTimer);
        impLiveTimer = setTimeout(() => {
          const live = impEl('impJsonLive'), t = impEl('impJsonText').value.trim();
          if (!t) { live.textContent = ''; live.className = 'hint imp-live'; return; }
          try {
            const n = jsonToFolders(JSON.parse(t.replace(/^\uFEFF/, '')), 'x');
            const nP = n.reduce((c, f) => c + f.problems.length, 0);
            live.className = 'hint imp-live ' + (n.length ? 'ok' : 'no');
            live.textContent = n.length ? `✓ JSON hợp lệ — ${n.length} thư mục, ${nP} bài. Bấm “Thêm JSON đã dán vào danh sách”.` : '✗ JSON hợp lệ nhưng không thấy bài nào (cần "folders", "folder" hoặc "problems").';
          } catch (e) {
            live.className = 'hint imp-live no';
            live.textContent = '✗ JSON chưa hợp lệ: ' + e.message;
          }
        }, 300);
      });

      // xuất tất cả thư mục / file JSON mẫu
      function folderForExport(f) {
        return { name: f.name, color: f.color, problems: f.problems, activeProblemIdx: f.activeProblemIdx, examMeta: f.examMeta, solDoc: f.solDoc || null };
      }
      function exportAllJSON() {
        problems[activeProblemIdx].state = collectState();
        syncCurrentIntoFolder();
        const data = { version: 2, folders: folders.map(folderForExport) };
        downloadBlob(JSON.stringify(data, null, 2), 'application/json', `de-thi-tat-ca-${new Date().toISOString().slice(0, 10)}.json`);
        showBulkToast(`Đã xuất ${folders.length} thư mục vào 1 file .json.`);
      }
      impEl('impJsonExportAll').addEventListener('click', exportAllJSON);
      impEl('impJsonSample').addEventListener('click', () => {
        const keep = { org: '', orgSub: '' };
        const mk = (txt, fallback) => { const { data } = parseFullText(txt); return { name: (data.title || fallback), state: stateFromParsed(data, keep) }; };
        const sample = {
          version: 2,
          folders: [
            { name: 'Đề mẫu số 1', color: FOLDER_COLORS[0], activeProblemIdx: 0, problems: [mk(SAMPLE_TXT, 'Bài 1'), mk(SAMPLE_TXT_2, 'Bài 2')], examMeta: defaultExamMeta() },
            { name: 'Đề mẫu số 2', color: FOLDER_COLORS[1], activeProblemIdx: 0, problems: [mk(SAMPLE_TXT_3, 'Bài 1')], examMeta: defaultExamMeta() },
          ],
        };
        downloadBlob(JSON.stringify(sample, null, 2), 'application/json', 'de-mau-nhieu-de.json');
      });
      renderJsonStage();

      document.getElementById('btnAddIO').addEventListener('click', () => {
        ioSamples.push({ input: '', output: '', explain: '' });
        renderIOForm(); renderPreview();
      });
      document.getElementById('btnAddSub').addEventListener('click', () => {
        subtasks.push({ desc: `Subtask ${subtasks.length + 1}:`, cond: '' });
        renderSubForm(); renderPreview();
      });

      // ---------- Scoring table: controls ----------
      document.getElementById('score-enabled').addEventListener('change', e => {
        scoring.enabled = e.target.checked;
        if (scoring.enabled && !scoring.headers.length) {
          if (subtasks.some(t => (t.desc || '').trim() || (t.cond || '').trim())) applyScorePresetSub();
          else { scoring.headers = ['Subtask', 'Điều kiện', 'Điểm']; scoring.rows = [['Subtask 1', '', '']]; scoring.sumLast = true; }
        }
        renderScoreForm(); renderPreview();
      });
      document.getElementById('score-title').addEventListener('input', e => { scoring.title = e.target.value; renderPreview(); });
      document.getElementById('score-position').addEventListener('change', e => { scoring.position = e.target.value; renderPreview(); });
      document.getElementById('score-intro').addEventListener('input', e => { scoring.intro = e.target.value; renderPreview(); });
      document.getElementById('score-outro').addEventListener('input', e => { scoring.outro = e.target.value; renderPreview(); });
      document.getElementById('score-sumlast').addEventListener('change', e => {
        scoring.sumLast = e.target.checked;
        updateScoreTotal(); renderPreview();
      });
      document.getElementById('score-target').addEventListener('input', e => {
        scoring.target = e.target.value;
        updateScoreTotal();
      });
      document.getElementById('btnAddScore').addEventListener('click', () => {
        if (!scoring.headers.length) { scoring.headers = ['Subtask', 'Điều kiện', 'Điểm']; scoring.sumLast = true; }
        scoring.rows.push(scoring.headers.map(() => ''));
        renderScoreForm(); renderPreview();
      });
      async function confirmScorePreset(apply) {
        if (scoreHasContent() && !await pokeConfirm('Thay toàn bộ bảng điểm hiện tại bằng mẫu này?', { okText: 'Thay thế', cancelText: 'Giữ nguyên' })) return;
        apply();
        renderScoreForm(); renderPreview();
      }
      document.getElementById('btnScorePresetSub').addEventListener('click', () => confirmScorePreset(applyScorePresetSub));
      document.getElementById('btnScorePresetFormula').addEventListener('click', () => confirmScorePreset(applyScorePresetFormula));

      // ---------- helpers ----------
      function esc(str) {
        return (str || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
      }
      // convert **text** (Bold toolbar) into <strong> and ==colorKey:text== (Tô nền toolbar) into a coloured <mark>, after escaping
      // colorKey is either a preset letter (y/g/b/p/o) or a custom hex code like #a1b2c3 chosen from the colour picker
      function applyInlineFormatting(escapedStr) {
        return escapedStr
          .replace(/\[font=([^\]\n"'<>&;:{}\\*_=$]{1,60})\](.+?)\[\/font\]/g, (m, n, c) => `<span class="ufont" style="font-family:'${n.trim()}','Be Vietnam Pro',sans-serif">${c}</span>`)
          .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
          .replace(/__(?!_)(.+?)__/g, '<em>$1</em>')
          .replace(/==(?:(#[0-9a-fA-F]{6}|[ygbpo]):)?(.+?)==/g, (m, colorKey, content) => {
            const hex = !colorKey ? HIGHLIGHT_COLORS.y.hex
              : colorKey.startsWith('#') ? colorKey
                : (HIGHLIGHT_COLORS[colorKey] || HIGHLIGHT_COLORS.y).hex;
            return `<mark class="pdf-highlight" style="background-color:${hex}">${content}</mark>`;
          });
      }
      // dựng HTML cho 1 khung code chèn trong văn bản (cú pháp [code:lang]...[/code]) — dùng lại đúng giao diện
      // (nền tối, nhãn ngôn ngữ, nút "Sao chép Code") của khung "Code mẫu" ở phần Lời giải, để đồng bộ style.
      // Nội dung code được escape HTML nhưng GIỮ NGUYÊN nguyên vẹn khoảng trắng/thụt lề/xuống dòng người dùng gõ.
      // ---------- tô màu code cho bản in màu: nhiều nhóm màu (từ khoá điều khiển / khai báo / kiểu / hàm / hàm dựng sẵn / thành viên /
      // namespace / hằng & macro / số / chuỗi / ký tự escape & %d / chú thích / toán tử / dấu ngoặc …). Hỗ trợ C++, Python, Pascal, Java, JS.
      const HL_CFG = (() => {
        const S = s => new Set(s.split(/\s+/).filter(Boolean));
        const cppTypes = 'int long short char bool float double void unsigned signed wchar_t size_t ssize_t ptrdiff_t int8_t int16_t int32_t int64_t uint8_t uint16_t uint32_t uint64_t __int128 __int128_t string wstring string_view vector map set multiset multimap unordered_map unordered_set unordered_multiset pair tuple array bitset deque list forward_list stack queue priority_queue ll ull ld lld pii pll vi vvi vll vpii istream ostream ifstream ofstream fstream stringstream istringstream ostringstream optional variant any function complex valarray mt19937 mt19937_64 random_device';
        return {
          cpp: {
            ctrl: S('if else for while do switch case default break continue return goto try catch throw co_return co_await co_yield'),
            decl: S('alignas alignof asm auto class concept const consteval constexpr constinit decltype delete enum explicit export extern final friend inline mutable namespace new noexcept operator override private protected public register requires sizeof static static_assert struct template thread_local typedef typeid typename union using virtual volatile and or not xor and_eq or_eq not_eq bitand bitor compl'),
            self: S('this'),
            types: S(cppTypes),
            consts: S('true false nullptr NULL INT_MAX INT_MIN LLONG_MAX LLONG_MIN UINT_MAX ULLONG_MAX DBL_MAX DBL_MIN EOF M_PI RAND_MAX'),
            builtins: S('cin cout cerr clog endl flush printf scanf sprintf sscanf fprintf fscanf puts gets getchar putchar freopen fopen fclose fflush sort stable_sort partial_sort nth_element reverse unique lower_bound upper_bound binary_search equal_range min max swap fill iota accumulate next_permutation prev_permutation count find find_if copy move make_pair make_tuple make_unique make_shared max_element min_element minmax gcd lcm abs fabs sqrt sqrtl cbrt pow powl exp log log2 log10 floor ceil round trunc sin cos tan asin acos atan atan2 hypot memset memcpy memmove memcmp strlen strcmp strcpy strcat getline to_string stoi stoll stod stoull atoi atol atoll atof rand srand time clock assert exit abort ios_base sync_with_stdio tie setprecision fixed setw setfill push_back pop_back push_front pop_front emplace emplace_back insert erase begin end rbegin rend size empty clear front back top pop push resize reserve assign at make_heap push_heap pop_heap shuffle iter_swap rotate partition is_sorted all_of any_of none_of for_each transform lexicographical_compare popcount __builtin_popcount __builtin_clz __builtin_ctz __gcd')
          },
          java: {
            ctrl: S('if else for while do switch case default break continue return throw try catch finally yield'),
            decl: S('abstract assert class enum extends final implements import instanceof interface native new package private protected public static strictfp synchronized throws transient volatile var record sealed permits void'),
            self: S('this super'),
            types: S('int long short byte char boolean float double String Integer Long Double Boolean Character Short Byte Float Object Number List ArrayList LinkedList Map HashMap TreeMap LinkedHashMap Set HashSet TreeSet LinkedHashSet Deque ArrayDeque Queue PriorityQueue Stack Vector Scanner BufferedReader InputStreamReader PrintWriter BufferedWriter OutputStreamWriter StringBuilder StringBuffer StringTokenizer Arrays Collections Math System Optional Iterator Comparator Random BigInteger BigDecimal'),
            consts: S('true false null'),
            types: S('int float str list dict set tuple bool bytes bytearray complex range object type frozenset deque defaultdict Counter OrderedDict'),
            consts: S('True False None Ellipsis NotImplemented __name__ __main__'),
            builtins: S('print input len sum min max abs sorted reversed enumerate zip map filter open isinstance any all round pow divmod chr ord hex bin oct id hash iter next sys stdin stdout readline split strip join append extend pop sort reverse heappush heappop heapify bisect_left bisect_right gcd sqrt floor ceil log')
          },
          pas: {
            ctrl: S('begin end if then else for to downto do while repeat until case of exit break continue goto with try except finally raise and or not xor div mod shl shr in'),
            builtins: S('readln writeln read write inc dec abs sqr sqrt trunc round ord chr length copy pos delete insert str val upcase lowercase random randomize assign reset rewrite close eof eoln halt sin cos arctan ln exp odd succ pred low high sizeof setlength fillchar move swap min max')
          }
        };
      })();
      function hlNormLang(l) {
        l = String(l || '').toLowerCase().replace(/^\./, '');
        if (['cpp', 'c++', 'c', 'cc', 'cxx', 'h', 'hpp'].includes(l)) return 'cpp';
        if (['py', 'python', 'python3'].includes(l)) return 'py';
        if (['pas', 'pascal', 'pp', 'lpr'].includes(l)) return 'pas';
        if (l === 'java') return 'java';
        if (['js', 'javascript', 'ts', 'typescript', 'node'].includes(l)) return 'js';
        return '';
      }
      // đoán ngôn ngữ khi khung code [code]…[/code] không ghi rõ (chỉ dùng khi người dùng KHÔNG chọn ngôn ngữ)
      function hlGuess(code) {
        if (/#\s*include|\bcout\b|\bcin\b|\bint\s+main\s*\(|std::|using\s+namespace|\bvector\s*</.test(code)) return 'cpp';
        if (/\bwriteln\b|\bprogram\s+\w+\s*;|:=/i.test(code)) return 'pas';
        if (/\bSystem\.out\b|\bpublic\s+static\s+void\b/.test(code)) return 'java';
        if (/\bconsole\.log\b|=>\s*[{(]|\bfunction\s*\w*\s*\(|\b(?:let|const)\s+\w+\s*=/.test(code)) return 'js';
        if ((/^\s*def\s+\w+\s*\(|^\s*import\s+\w+|\bprint\s*\(|^\s*(?:for|while|if|elif|else)\b[^\n{;]*:\s*$/m.test(code)) && !/;\s*$/m.test(code)) return 'py';
        if (/[;{}]\s*$/m.test(code) && /\b(?:int|long|double|char|bool|void|for|while|if|return)\b/.test(code)) return 'cpp';
        return '';
      }
      // chuỗi ký tự: tô riêng ký tự escape (\n \t …), định dạng printf (%d %lld %.2f …) và {biểu thức} của f-string / template
      function hlStrHtml(t, br) {
        const pat = br
          ? /(\\[\s\S]|%[-+ #0]*\d*(?:\.\d+)?(?:ll|hh|[lhzjtL])?[diouxXeEfFgGaAcspn%]|\{[^{}\n]*\})/
          : /(\\[\s\S]|%[-+ #0]*\d*(?:\.\d+)?(?:ll|hh|[lhzjtL])?[diouxXeEfFgGaAcspn%])/;
        return '<span class="hc-s">' + t.split(pat).map((p, i) => i % 2 ? `<span class="hc-e">${esc(p)}</span>` : esc(p)).join('') + '</span>';
      }
      // trả về mảng HTML từng dòng (đã escape); mỗi token bọc trong <span class="hc-X">
      function hlCode(code, lang) {
        code = String(code == null ? '' : code);
        const L = hlNormLang(lang);
        if (!L) return code.split('\n').map(esc);
        const C = HL_CFG[L];
        const isPy = L === 'py', isPas = L === 'pas', isCpp = L === 'cpp', cLike = !isPy && !isPas;
        const re = isPy
          ? /(#[^\n]*)|([rRbBfFuU]{0,2}(?:"""[\s\S]*?(?:"""|$)|'''[\s\S]*?(?:'''|$)|"(?:\\.|[^"\\\n])*"?|'(?:\\.|[^'\\\n])*'?))|(@[A-Za-z_][\w.]*)|(0[xX][0-9a-fA-F_]+|0[bB][01_]+|0[oO][0-7_]+|(?:\d[\d_]*(?:\.[\d_]*)?|\.\d[\d_]*)(?:[eE][+-]?\d+)?[jJ]?)|([A-Za-z_]\w*)|(\*\*=?|\/\/=?|->|:=|<<=?|>>=?|[-+*\/%&|^<>=!]=|[-+*\/%&|^~<>=!@])|([()\[\]{}])|([;,.:])/g
          : isPas
            ? /(\/\/[^\n]*|\{[\s\S]*?(?:\}|$)|\(\*[\s\S]*?(?:\*\)|$))|('(?:''|[^'\n])*'?|#\d+)|((?!))|(\$[0-9a-fA-F]+|\d+(?:\.\d+)?(?:[eE][+-]?\d+)?)|([A-Za-z_]\w*)|(:=|<>|<=|>=|\.\.|[-+*\/<>=@^])|([()\[\]])|([;,.:])/g
            : /(\/\/[^\n]*|\/\*[\s\S]*?(?:\*\/|(?![\s\S])))|("(?:\\.|[^"\\\n])*"?|'(?:\\.|[^'\\\n])*'?|`(?:\\[\s\S]|[^`\\])*`?)|(^[ \t]*#[ \t]*[A-Za-z_]+)|(0[xX][0-9a-fA-F]+(?:'[0-9a-fA-F]+)*[uUlL]*|0[bB][01]+(?:'[01]+)*[uUlL]*|(?:\d+(?:'\d+)*(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?[fFuUlLdD]*)|([A-Za-z_$][\w$]*)|(->|=>|::|<<=|>>=|<=>|\+\+|--|&&|\|\||[-+*\/%&|^!<>=]=|<<|>>|[-+*\/%&|^~!<>=?:@])|([()\[\]{}])|([;,.])/gm;
        const toks = [];
        let last = 0, m, prevT = '', prevC = '', prevEnd = -1, tpl = 0;
        const push = (c, t, html, end) => { toks.push([c, t, html]); if (t.trim()) { prevT = t; prevC = c; prevEnd = end; } };
        while ((m = re.exec(code))) {
          if (m.index > last) toks.push(['', code.slice(last, m.index)]);
          const t = m[0], after = re.lastIndex;
          let gi = 1; while (gi < 9 && m[gi] === undefined) gi++;
          last = after;
          if (t === '') { re.lastIndex++; continue; }
          let c = '', html;
          if (gi === 1) c = 'c';
          else if (gi === 2) {
            c = 's';
            if (t.indexOf('\n') < 0) html = hlStrHtml(t, (isPy && /^[rRbBuU]*[fF]/.test(t)) || t[0] === '`');
          } else if (gi === 3) {
            c = (isCpp || isPy) ? 'p' : '';
            push(c, t, undefined, after);
            // #include <bits/stdc++.h> · #include "x.h": phần tên tệp tô như chuỗi
            if (isCpp && /include|import/.test(t)) {
              const h = /^([ \t]*)(<[^>\n]*>|"[^"\n]*")/.exec(code.slice(after, after + 200));
              if (h) { if (h[1]) toks.push(['', h[1]]); push('s', h[2], undefined, after + h[0].length); last = after + h[0].length; re.lastIndex = last; }
            }
            continue;
          } else if (gi === 4) c = 'n';
          else if (gi === 5) {
            const w = isPas ? t.toLowerCase() : t;
            const nx = /\S/.exec(code.slice(after, after + 60));
            const isCall = !!nx && nx[0] === '(';
            const followedNs = cLike && /^\s*::/.test(code.slice(after, after + 6));
            if (prevT === '.' || prevT === '->') c = isCall ? (C.builtins.has(w) ? 'b' : 'f') : 'm';
            else if (prevT === '::') c = C.types.has(w) ? 't' : C.builtins.has(w) ? 'b' : isCall ? 'f' : (/^[A-Z]/.test(t) ? 't' : 'm');
            else if (C.ctrl.has(w)) c = 'k';
            else if (C.self && C.self.has(w)) c = 'v';
            else if (C.decl.has(w)) c = 'd';
            else if (C.consts.has(w)) c = 'l';
            else if (C.types.has(w)) c = 't';
            else if (prevC === 'd' && /^(?:struct|class|enum|union|namespace|interface|record|typename)$/i.test(prevT)) c = (prevT === 'namespace' ? 'ns' : 't');
            else if (isPy && prevT === 'def') c = 'f';
            else if (isPas && /^(?:procedure|function|program|unit|constructor|destructor)$/i.test(prevT)) c = 'f';
            else if (followedNs) c = 'ns';
            else if (isCall) c = C.builtins.has(w) ? 'b' : ((!isPas && /^[A-Z]/.test(t) && /[a-z]/.test(t)) ? 't' : 'f');
            else if (C.builtins.has(w)) c = 'b';
            else if (!isPas && /^[A-Z][A-Z0-9_]*$/.test(t)) c = 'l';
            else if (!isPas && /^[A-Z]/.test(t)) c = 't';
          } else if (gi === 6) {
            c = 'o';
            if (cLike) {
              if (t === '<' && (prevT === 'template' || (m.index === prevEnd && (prevC === 't' ||
                  ((prevC === 'b' || prevC === 'f' || prevC === 'm') && /^<\s*(?:const\s+)?(?:[A-Z]|unsigned|signed|int|long|short|char|bool|float|double|string|vector|pair|auto)\b/.test(code.slice(m.index, m.index + 40))))))) { tpl++; c = 'u'; }
              else if ((t === '>' || t === '>>') && tpl > 0) { tpl = Math.max(0, tpl - t.length); c = 'u'; }
            }
          } else {
            c = 'u';
            if (t === ';') tpl = 0;
          }
          push(c, t, html, after);
        }
        if (last < code.length) toks.push(['', code.slice(last)]);
        const lines = [''];
        toks.forEach(([c, txt, html]) => {
          if (html !== undefined) { lines[lines.length - 1] += html; return; }
          txt.split('\n').forEach((part, i) => {
            if (i > 0) lines.push('');
            if (part) lines[lines.length - 1] += c ? `<span class="hc-${c}">${esc(part)}</span>` : esc(part);
          });
        });
        return lines;
      }
      // dùng cho khung code chèn trong văn bản [code:lang]…[/code]: không ghi lang thì tự đoán; ghi "text" thì giữ nguyên không tô màu
      function hlCodeHtml(body, lang) {
        return hlCode(body, lang ? lang : hlGuess(body)).join('\n');
      }
      const CODE_LANG_LABELS = {
        cpp: 'C++', 'c++': 'C++', c: 'C', py: 'Python', python: 'Python',
        pas: 'Pascal', pascal: 'Pascal', java: 'Java', js: 'JavaScript', javascript: 'JavaScript',
        txt: 'TEXT', text: 'TEXT', plaintext: 'TEXT'
      };
      // xoá khoảng trắng/tab THỪA ở đầu dòng đầu tiên và cuối dòng cuối cùng của khối code — đây thường là "rác"
      // thụt lề dính theo khi copy/paste đoạn code từ file đề bài PDF/Word (dòng đầu bị lệch vào trong do khung
      // trích dẫn của PDF, còn các dòng sau thì không), KHÔNG đụng đến khoảng trắng đầu dòng của các dòng Ở GIỮA
      // để không phá hỏng thụt lề THẬT của code (ví dụ code trong vòng lặp/hàm lồng nhau).
      function cleanCodeBody(body) {
        return (body || '').replace(/^[ \t]+/, '').replace(/[ \t]+$/, '');
      }
      function buildInlineCodeBlockHtml(lang, body) {
        const key = (lang || '').toLowerCase();
        const label = CODE_LANG_LABELS[key] || (lang ? lang.toUpperCase() : 'CODE');
        const encoded = encodeURIComponent(body);
        return `<div class="code-block-wrap desc-code-block">
          <div class="code-block-head">
            <span class="code-block-lang">${esc(label)}</span>
            <button type="button" class="code-block-copy inline-code-copy no-print" data-copy="${encoded}">
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none"><rect x="9" y="9" width="12" height="12" rx="2.5" stroke="currentColor" stroke-width="2"/><path d="M5 15H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v1" stroke="currentColor" stroke-width="2"/></svg>
              <span class="btn-txt">Sao chép Code</span>
            </button>
          </div>
          <pre class="code-block-body font-mono"><code>${hlCodeHtml(body, lang)}</code></pre>
        </div>`;
      }
      // turn a textarea's blank-line-separated text into <p> blocks, keep $..$ / $$..$$ intact for KaTeX auto-render.
      // Also understands four extra "Word-like" block tokens produced by the toolbar (chèn bảng / chèn ảnh / chèn code / căn lề):
      //   [table header=row|col|both|none align=l,c,r,...]     -> <table>; header= chọn tiêu đề ở hàng đầu / cột đầu /
      //   Header1 | Header2                                       cả hai / không có; align= căn trái(l)/giữa(c)/phải(r)
      //   Cell1 | Cell2                                            riêng cho TỪNG cột (không ghi thuộc tính = mặc định
      //   [/table]                                                 y hệt bản cũ: header ở hàng đầu, mọi cột căn trái)
      //   [img:URL|size]                                        -> ảnh chèn ngay tại vị trí đó (size = px chiều cao)
      //   [code:lang]...[/code]                                 -> khung code (nền tối, nhãn ngôn ngữ, nút copy);
      //                                                             lang tuỳ chọn (cpp/python/pascal/java/text...)
      //   [align=left|center|right]\n...\n[/align]              -> canh trái/giữa/phải cho đoạn/ảnh/bảng bên trong
      function toParagraphs(text) {
        const raw = text || '';
        if (!raw.trim()) return '';
        const placeholders = [];
        const stash = html => { placeholders.push(html); return `\u0000PH${placeholders.length - 1}\u0000`; };

        // Bảo vệ công thức $...$ / $$...$$ trước tiên: nếu người dùng gõ Enter để xuống dòng ngay TRONG
        // công thức (vd viết \begin{cases}...\end{cases} nhiều dòng cho dễ đọc), bước tách đoạn theo dòng
        // trống và bước đổi \n -> <br> ở dưới sẽ chèn thẻ <br> vào giữa công thức, làm hỏng cú pháp LaTeX
        // và khiến renderMathInElement không còn tìm thấy cặp $...$ khớp nhau nữa (mất khả năng render).
        // => tách công thức ra thành placeholder ngay từ đầu, giữ nguyên xuống dòng gốc bên trong, rồi mới
        // cho phần còn lại của văn bản đi qua các bước xử lý (tách đoạn, chèn <br>, in đậm...).
        function stashMath(src) {
          src = autoWrapBareLatex(src);
          return src.replace(/\$\$[\s\S]+?\$\$|\$(?:\\\$|[^$])+\$/g, m => stash(esc(m)));
        }
        // replace [table]/[img:]/[align=] tokens found directly in src with stashed placeholder markers
        function renderFlat(src) {
          // trích [code:lang]...[/code] TRƯỚC TIÊN (trước cả stashMath) — nội dung code chèn thẳng vào placeholder
          // nguyên vẹn, không cho bước xử lý $...$/in đậm/bảng bên dưới đụng vào các dấu $, **, | có thể xuất hiện
          // tự nhiên trong code (ví dụ toán tử con trỏ, template <...>, hay chuỗi chứa dấu $).
          src = src.replace(/\[code(?::([\w+#.]+))?\]\r?\n?([\s\S]*?)\r?\n?\[\/code\]/g, (m, lang, body) => {
            return stash(buildInlineCodeBlockHtml(lang, cleanCodeBody(body)));
          });
          src = stashMath(src);
          src = src.replace(/\[table([^\]]*)\]([\s\S]*?)\[\/table\]/g, (m, attrStr, body) => {
            const rows = body.split('\n').map(r => r.trim()).filter(Boolean);
            if (!rows.length) return '';
            const cellRows = rows.map(r => r.split('|').map(c => c.trim()));
            // đọc thuộc tính header=.../align=... nếu có (bảng chèn từ phiên bản cũ không có gì -> mặc định như trước)
            const attrs = {};
            (attrStr.match(/(\w+)=(\S+)/g) || []).forEach(pair => {
              const mm = pair.match(/(\w+)=(\S+)/);
              attrs[mm[1]] = mm[2];
            });
            const headerMode = ['row', 'col', 'both', 'none'].includes(attrs.header) ? attrs.header : 'row';
            const ALIGN_CODE_MAP = { l: 'left', c: 'center', r: 'right', left: 'left', center: 'center', right: 'right' };
            const aligns = attrs.align ? attrs.align.split(',').map(a => ALIGN_CODE_MAP[a] || 'left') : [];
            const alignOf = i => aligns[i] || 'left';
            const useHeadRow = headerMode === 'row' || headerMode === 'both';
            const useHeadCol = headerMode === 'col' || headerMode === 'both';
            let thead = '';
            let bodySrcRows = cellRows;
            if (useHeadRow) {
              thead = `<thead><tr>${cellRows[0].map((c, i) => `<th style="text-align:${alignOf(i)}">${applyInlineFormatting(esc(c))}</th>`).join('')}</tr></thead>`;
              bodySrcRows = cellRows.slice(1);
            }
            const tbodyRows = bodySrcRows.map(r => {
              const cells = r.map((c, i) => {
                const isRowHead = useHeadCol && i === 0;
                const tag = isRowHead ? 'th' : 'td';
                const scopeAttr = isRowHead ? ' scope="row"' : '';
                return `<${tag}${scopeAttr} style="text-align:${alignOf(i)}">${applyInlineFormatting(esc(c))}</${tag}>`;
              }).join('');
              return `<tr>${cells}</tr>`;
            }).join('');
            const tbody = tbodyRows ? `<tbody>${tbodyRows}</tbody>` : '';
            return stash(`<div class="desc-table-wrap"><table class="desc-table">${thead}${tbody}</table></div>`);
          });
          src = src.replace(/\[img:([^\|\]]+)(?:\|(\d+))?\]/g, (m, url, size) => {
            const s = size || '300';
            return stash(`<div class="desc-img-wrapper"><img src="${esc(url.trim())}" alt="Ảnh minh hoạ" class="desc-img" style="max-height:${s}px;" onerror="this.outerHTML='<div class=img-broken-note>⚠️ Không tải được ảnh minh hoạ — kiểm tra lại link</div>'"></div>`);
          });
          src = src.replace(/\[align=(left|center|right)\]([\s\S]*?)\[\/align\]/g, (m, dir, inner) => {
            return stash(`<div style="text-align:${dir}">${buildBlocks(inner.trim())}</div>`);
          });
          return src;
        }

        // split (already token-resolved) text into <p> blocks by blank lines, resolving placeholder markers as-is
        function buildBlocks(src) {
          src = renderFlat(src);
          const blocks = src.split(/\n\s*\n/).map(b => b.trim()).filter(Boolean);
          return blocks.map(b => {
            const ph = b.match(/^\u0000PH(\d+)\u0000$/);
            if (ph) return placeholders[Number(ph[1])];
            return `<p>${applyInlineFormatting(esc(b).replace(/\n/g, '<br>'))}</p>`;
          }).join('');
        }

        // buildBlocks chỉ tự giải placeholder khi CẢ khối chỉ gồm 1 marker (bảng/ảnh/align đứng riêng 1 đoạn);
        // marker công thức thường nằm XEN GIỮA câu chữ nên còn sót lại dạng thô trong HTML — thay nốt ở đây.
        return buildBlocks(raw).replace(/\u0000PH(\d+)\u0000/g, (m, i) => placeholders[Number(i)]);
      }
      // Auto-wrap bare LaTeX math expressions (e.g. "1 \le n \le 10^5") in $...$ so KaTeX renders them cleanly everywhere!
      function getBareTexCmdRe() {
        return /\\(?:le|ge|leq|geq|ne|neq|lt|gt|times|cdot|div|frac|dfrac|tfrac|sqrt|sum|prod|infty|ldots|cdots|dots|bmod|pmod|mod|lfloor|rfloor|lceil|rceil|in|notin|subset|subseteq|supset|supseteq|cup|cap|setminus|emptyset|forall|exists|pm|mp|approx|equiv|sim|simeq|to|rightarrow|leftarrow|leftrightarrow|Rightarrow|Leftarrow|Leftrightarrow|iff|binom|max|min|gcd|lcm|log|ln|exp|sin|cos|tan|alpha|beta|gamma|delta|epsilon|varepsilon|theta|lambda|mu|pi|sigma|phi|varphi|omega|Delta|Sigma|Omega|Pi|Gamma|Phi|Theta|Lambda|overline|underline|widehat|hat|bar|tilde|vec|mathcal|mathbb|mathrm|mathbf|text|operatorname|left|right|quad|qquad|mid|parallel|perp|angle|triangle|circ|oplus|otimes)\b/;
      }
      function wrapBareLatexLine(line) {
        if (!line || line.includes('$') || line.includes('\\(') || line.includes('\\[')) return line;
        const cmdRe = getBareTexCmdRe();
        if (!cmdRe.test(line)) return line;
        if (/https?:\/\/|file:\/\//i.test(line)) return line;
        const trimmed = line.trim();
        const stripped = trimmed
          .replace(/\\(?:text|mathrm|mathbf|operatorname)\{[^}]*\}/g, ' ')
          .replace(/\\[A-Za-z]+/g, ' ');
        if (!/[\u00C0-\u1EF9]/.test(stripped) && !/[A-Za-z]{4,}/.test(stripped)) {
          const lead = line.match(/^\s*/)[0];
          const trail = line.match(/\s*$/)[0];
          return `${lead}$${trimmed}$${trail}`;
        }
        // Mixed prose + bare math: handle segments after ':' cleanly so labels like "Subtask 1:" stay text
        return line.split(/(:)/).map((chunk) => {
          if (chunk === ':' || !cmdRe.test(chunk)) return chunk;
          const ct = chunk.trim();
          const cStrip = ct.replace(/\\(?:text|mathrm|mathbf|operatorname)\{[^}]*\}/g, ' ').replace(/\\[A-Za-z]+/g, ' ');
          if (!/[\u00C0-\u1EF9]/.test(cStrip) && !/[A-Za-z]{4,}/.test(cStrip)) {
            return `${chunk.match(/^\s*/)[0]}$${ct}$${chunk.match(/\s*$/)[0]}`;
          }
          return chunk.replace(
            /((?:(?<![A-Za-z\u00C0-\u1EF9])(?:\\[A-Za-z]+(?:\{[^}]*\})*|\d+(?:\.\d+)?(?:\^(?:\{[^}]+\}|[A-Za-z0-9-]+))?|[A-Za-z](?:_(?:\{[^}]+\}|[A-Za-z0-9]))?(?:\^(?:\{[^}]+\}|[A-Za-z0-9-]+))?)(?![A-Za-z\u00C0-\u1EF9])|[-+*/^_=<>(),.|\[\]{}\s])+)/g,
            (seg) => {
              if (!cmdRe.test(seg)) return seg;
              const m = seg.match(/^(\s*[,;.]?\s*)([\s\S]*?)(\s*[,;.]?\s*)$/);
              if (!m || !m[2].trim()) return seg;
              return `${m[1]}$${m[2].trim()}$${m[3]}`;
            }
          );
        }).join('');
      }
      function autoWrapBareLatex(src) {
        const s = String(src || '');
        if (!getBareTexCmdRe().test(s)) return s;
        const parts = s.split(/(\$\$[\s\S]+?\$\$|\$(?:\\\$|[^$])+\$|\\\([\s\S]+?\\\)|\\\[[\s\S]+?\\\]|`[^`]*`)/g);
        return parts.map((p, i) => (i % 2 === 1 ? p : p.split('\n').map(wrapBareLatexLine).join('\n'))).join('');
      }
      function inlineMath(str) {
        // escape rồi cho phép **in đậm** / ==tô nền==; KaTeX auto-render sẽ tự quét DOM để tìm $...$/$$...$$.
        // Giữ nguyên dấu xuống dòng người dùng gõ (Enter) bằng cách đổi \n -> <br>, để có thể liệt kê từng dòng/bước
        // (ví dụ trong ô "Giải thích" test mẫu) mà không bị dồn lại thành một dòng duy nhất.
        // Công thức $...$/$$...$$ được stash tạm trước để xuống dòng BÊN TRONG công thức (vd \begin{cases}...)
        // không bị đổi thành <br>, tránh làm hỏng cú pháp LaTeX khiến KaTeX không nhận ra công thức nữa.
        const raw = autoWrapBareLatex(str || '');
        const mathList = [];
        const protectedStr = raw.replace(/\$\$[\s\S]+?\$\$|\$(?:\\\$|[^$])+\$/g, m => {
          mathList.push(esc(m));
          return `\u0000MH${mathList.length - 1}\u0000`;
        });
        const html = applyInlineFormatting(esc(protectedStr).replace(/\n/g, '<br>'));
        return html.replace(/\u0000MH(\d+)\u0000/g, (m, i) => mathList[Number(i)]);
      }

      const $ = id => document.getElementById(id);

      // ---- Ràng buộc chung: mỗi dòng 1 gạch đầu dòng (bỏ "- " / "• " đầu dòng nếu có); có khối [ul]/[table]/[code]… thì dựng như văn bản thường ----
      const GCONS_BLOCK_RE = /\[(?:ul|ol|table|code|align|indent|img|hr)(?:[\]=:\s])/i;
      function gconsItems(text) {
        return String(text || '').replace(/\r\n/g, '\n').split('\n').map(l => l.trim().replace(/^[-•*+]\s+/, '')).filter(Boolean);
      }
      function gconsColorHtml(text) {
        const t = String(text || '').trim();
        if (!t) return '';
        if (GCONS_BLOCK_RE.test(t)) return `<div class="subtask-row side-accent-teal">${toParagraphs(t)}</div>`;
        return `<div class="subtask-row side-accent-teal"><ul class="subtask-cond-list" style="margin-top:0">${gconsItems(t).map(l => `<li>${inlineMath(l)}</li>`).join('')}</ul></div>`;
      }
      // ---------- Non-destructive Exam Translation Cache (en / bi print modes) ----------
      const _biCache = new WeakMap();
      const _metaTrCache = {};
      const META_TR_KEYS = [
        'overviewNotes',
        'coverOrg', 'coverTitle', 'coverSub', 'coverNotesTitle', 'coverNotes', 'coverCmTitle', 'coverCm',
        'storyTitle', 'storyBody', 'storyNote',
        'examHeaderOrg', 'examHeaderOrgSub', 'examHeaderType', 'examHeaderName', 'examHeaderNameSub',
        'examHeaderSubject', 'examHeaderDuration', 'examHeaderDurationNote', 'examHeaderDayLabel',
      ];
      let _trBusy = false;
      function _getProbTr(probObj, tgt) {
        if (!probObj || !tgt || tgt === 'vi') return null;
        const mem = _biCache.get(probObj);
        if (mem && mem[tgt]) return mem[tgt];
        if (probObj.translations && probObj.translations[tgt]) return probObj.translations[tgt];
        return null;
      }
      function _setProbTr(probObj, tgt, hash, data) {
        if (!probObj) return;
        const rec = { hash, data };
        const mem = _biCache.get(probObj) || {};
        mem[tgt] = rec;
        _biCache.set(probObj, mem);
        probObj.translations = probObj.translations || {};
        probObj.translations[tgt] = rec;
      }
      function _stateForLang(pr, rawSt) {
        const pl = getPrintOpts().lang;
        if ((pl !== 'en' && pl !== 'bi') || !window.PokeTranslate || !rawSt) return rawSt;
        const rec = _getProbTr(pr, 'en');
        if (!rec || !rec.data) return rawSt;
        if (pl === 'en') return window.PokeTranslate.applyFields(rawSt, rec.data);
        const d = rec.data;
        const m = JSON.parse(JSON.stringify(rawSt));
        const pair = (a, b) => (b && String(b).trim() && String(b).trim() !== String(a || '').trim()) ? `${a || ''}\n[EN] ${b}` : (a || '');
        const pairInline = (a, b) => (b && String(b).trim() && String(b).trim() !== String(a || '').trim()) ? `${a || ''} / ${b}` : (a || '');
        const hasProse = (s) => /\p{L}{2,}/u.test(String(s || '').replace(/\$\$[\s\S]*?\$\$/g, '').replace(/\$[^$]*\$/g, ''));
        m.meta = m.meta || {}; m.body = m.body || {}; m.note = m.note || {};
        if (d.title && d.title !== m.meta['f-title']) m.meta['f-title'] = `${m.meta['f-title'] || ''} / ${d.title}`;
        if (d.time && d.time !== m.meta['f-time']) m.meta['f-time'] = `${m.meta['f-time'] || ''} / ${d.time}`;
        m.body['f-desc'] = pair(m.body['f-desc'], d.desc);
        m.body['f-requirement'] = pair(m.body['f-requirement'], d.req);
        m.body['f-input-req'] = pair(m.body['f-input-req'], d.inReq);
        m.body['f-output-req'] = pair(m.body['f-output-req'], d.outReq);
        if (hasProse(m.body['f-gcons'])) m.body['f-gcons'] = pair(m.body['f-gcons'], d.gcons);
        m.note['f-note'] = pair(m.note['f-note'], d.note);
        if (Array.isArray(m.sub)) {
          m.sub.forEach((s, i) => {
            if (s && d[`sub_${i}`]) s.desc = pairInline(s.desc, d[`sub_${i}`]);
          });
        }
        if (Array.isArray(m.io)) {
          m.io.forEach((t, i) => {
            if (t && d[`io_exp_${i}`]) t.explain = pair(t.explain, d[`io_exp_${i}`]);
          });
        }
        if (m.score) {
          if (d.sc_title) m.score.title = pairInline(m.score.title, d.sc_title);
          if (d.sc_intro) m.score.intro = pair(m.score.intro, d.sc_intro);
          if (d.sc_outro) m.score.outro = pair(m.score.outro, d.sc_outro);
        }
        return m;
      }
      function _trProbTitle(p) {
        const meta = (p && p.state && p.state.meta) || {};
        const orig = meta['f-title'] || (p && p.name) || '';
        const pl = getPrintOpts().lang;
        if (pl === 'vi') return orig;
        const rec = _getProbTr(p, 'en');
        const trT = rec && rec.data && rec.data.title;
        if (!trT || trT === orig) return orig;
        return pl === 'en' ? trT : `${orig} / ${trT}`;
      }
      function _metaForLang(m) {
        if (!m) return m;
        const pl = getPrintOpts().lang;
        if (pl !== 'en' && pl !== 'bi') return m;
        const rec = _metaTrCache[activeFolderIdx];
        if (!rec || !rec.data) return m;
        const d = rec.data;
        const out = Object.assign({}, m);
        const pairLines = (orig, en, inlineSep) => {
          const a = String(orig || '').split('\n').map(x => x.trim()).filter(Boolean);
          const b = String(en || '').split('\n').map(x => x.trim()).filter(Boolean);
          if (!b.length) return orig;
          if (a.length === b.length) {
            return a.map((line, i) => (b[i] && b[i] !== line) ? (inlineSep ? `${line} ||BI_EN|| ${b[i]}` : `${line}\n[EN] ${b[i]}`) : line).join('\n');
          }
          return `${String(orig || '').trim()}\n[EN] ${String(en || '').trim()}`;
        };
        META_TR_KEYS.forEach((k) => {
          const enVal = d[`__meta_${k}`];
          if (!enVal || !String(enVal).trim()) return;
          const origVal = String(m[k] || '').trim();
          if (pl === 'en') {
            out[k] = enVal;
          } else if (origVal && enVal.trim() !== origVal) {
            if (k === 'overviewNotes') {
              out[k] = pairLines(origVal, enVal, true);
            } else if (k === 'coverNotes' || k === 'storyBody') {
              out[k] = pairLines(origVal, enVal, false);
            } else if (k === 'storyTitle' || k === 'coverSub' || k === 'coverTitle') {
              out[k] = `${origVal} / ${enVal}`;
            }
          }
        });
        return out;
      }
      let _autoTrTimer = null;
      let _lastTrFailAt = 0;
      let _suppressAutoTr = false;
      function scheduleAutoRetranslate() {
        if (_suppressAutoTr || _trBusy) return;
        const pl = getPrintOpts().lang;
        if (pl !== 'en' && pl !== 'bi') return;
        if (!window.PokeTranslate || !problems[activeProblemIdx]) return;
        if (Date.now() <= (window.__efUpdatingPagesUntil || 0)) return;
        if (Date.now() - _lastTrFailAt < 8000) return;
        // Quick hash pre-check — skip scheduling completely if already translated & fresh!
        const pr = problems[activeProblemIdx];
        const st = collectState();
        const fields = window.PokeTranslate.extractFields(st);
        const em = (folders[activeFolderIdx] && folders[activeFolderIdx].examMeta) || examMeta || {};
        const metaFields = {};
        META_TR_KEYS.forEach((k) => {
          const v = String(em[k] || '').trim();
          if (v) metaFields[`__meta_${k}`] = v;
        });
        const hash = window.PokeTranslate.fnv(JSON.stringify(fields));
        const mHash = window.PokeTranslate.fnv(JSON.stringify(metaFields));
        const cur = _getProbTr(pr, 'en');
        const curM = _metaTrCache[activeFolderIdx];
        if (cur && cur.hash === hash && cur.data && (!Object.keys(metaFields).length || (curM && curM.hash === mHash))) {
          return;
        }
        clearTimeout(_autoTrTimer);
        _autoTrTimer = setTimeout(() => {
          const curPl = getPrintOpts().lang;
          if ((curPl !== 'en' && curPl !== 'bi') || _trBusy || _suppressAutoTr) return;
          window.__ensureExamTranslation(curPl, false, true);
        }, 900);
      }

      window.__ensureAllProblemsTranslated = async function ensureAllProblemsTranslated(items, mode) {
        if ((mode !== 'en' && mode !== 'bi') || !window.PokeTranslate || !Array.isArray(items)) return;
        const origFi = activeFolderIdx;
        const em = (folders[origFi] && folders[origFi].examMeta) || examMeta || {};
        for (const it of items) {
          const f = folders[it.fi];
          const pr = f && f.problems && f.problems[it.pi];
          if (!pr || !pr.state) continue;
          const fields = window.PokeTranslate.extractFields(pr.state);
          const hash = window.PokeTranslate.fnv(JSON.stringify(fields));
          const cur = _getProbTr(pr, 'en');
          if (!cur || cur.hash !== hash || !cur.data) {
            try {
              const res = await window.PokeTranslate.translateBatch(fields, 'en', { force: false });
              _setProbTr(pr, 'en', hash, res.translations || {});
            } catch (_) { /* keep existing */ }
          }
        }
        // Ensure active folder's examMeta (cover/overview/story/header) is also fresh
        await window.__ensureExamTranslation(mode, false, true);
        void em;
      };

      window.__ensureExamTranslation = async function ensureExamTranslation(mode, force, silent) {
        if (mode !== 'en' && mode !== 'bi') return null;
        if (!window.PokeTranslate || !problems[activeProblemIdx]) return null;
        if (_trBusy) return null;
        const pr = problems[activeProblemIdx];
        const st = collectState();
        const fields = window.PokeTranslate.extractFields(st);
        // Include Overview notes, Cover page, Story & Exam Header in the SAME translation batch!
        const em = (folders[activeFolderIdx] && folders[activeFolderIdx].examMeta) || examMeta || {};
        const metaFields = {};
        META_TR_KEYS.forEach((k) => {
          const v = String(em[k] || '').trim();
          if (v) metaFields[`__meta_${k}`] = v;
        });
        const allFields = Object.assign({}, fields, metaFields);
        const hash = window.PokeTranslate.fnv(JSON.stringify(fields));
        const mHash = window.PokeTranslate.fnv(JSON.stringify(metaFields));
        const cur = _getProbTr(pr, 'en');
        const curM = _metaTrCache[activeFolderIdx];
        if (!force && cur && cur.hash === hash && cur.data && (!Object.keys(metaFields).length || (curM && curM.hash === mHash))) {
          return cur.data;
        }
        _trBusy = true;
        const stEl = document.getElementById('pkTrStatus');
        if (stEl) stEl.textContent = 'Đang tự dịch đề, tổng quan, trang bìa & cốt truyện…';
        if (!silent && typeof window.showPokeToast === 'function') {
          window.showPokeToast('Đang tự dịch đề, tổng quan, trang bìa & câu chuyện sang Tiếng Anh…', { tone: 'info', title: 'AUTO TRANSLATE', duration: 3000 });
        }
        try {
          const res = await window.PokeTranslate.translateBatch(allFields, 'en', { force: Boolean(force) });
          const probData = {};
          const metaData = {};
          Object.keys(res.translations || {}).forEach((k) => {
            if (k.startsWith('__meta_')) metaData[k] = res.translations[k];
            else probData[k] = res.translations[k];
          });
          _setProbTr(pr, 'en', hash, probData);
          if (Object.keys(metaData).length) _metaTrCache[activeFolderIdx] = { hash: mHash, data: metaData };
          const engLabel = res.engine === 'gemini' ? 'Gemini AI' : res.engine === 'google' ? 'Google Translate' : res.engine === 'cache' ? 'Bộ nhớ đệm' : 'Từ điển Offline';
          if (stEl) stEl.textContent = `Đã dịch (${engLabel}) · gồm bìa, tổng quan & cốt truyện`;
          if (!silent && typeof window.showPokeToast === 'function') {
            window.showPokeToast(
              res.engine === 'offline'
                ? 'Đang Offline — áp dụng từ điển thuật ngữ OI cơ bản.'
                : `Đã dịch xong đề, tổng quan, bìa & cốt truyện (${engLabel})!`,
              { tone: res.engine === 'offline' ? 'warn' : 'ok', title: mode === 'bi' ? 'SONG NGỮ VI · EN' : 'ENGLISH PRINT', duration: 3600 },
            );
          }
          _suppressAutoTr = true;
          try {
            renderPreview();
          } finally {
            _suppressAutoTr = false;
          }
          if (document.body.classList.contains('v2-plain-view') && typeof window.__redrawPlainNow === 'function') {
            window.__redrawPlainNow();
          }
          return probData;
        } catch (err) {
          _lastTrFailAt = Date.now();
          if (stEl) stEl.textContent = 'Chưa dịch được — giữ nguyên bản gốc.';
          if (!silent && typeof window.showPokeToast === 'function') {
            window.showPokeToast('Chưa dịch được đề: ' + (err && err.message ? err.message : err), { tone: 'err', duration: 4000 });
          }
          return null;
        } finally {
          _trBusy = false;
        }
      };
      const _biWrap = (enHtml, isTitle) => enHtml
        ? `<div class="bi-en-block${isTitle ? ' bi-title' : ''}"><span class="bi-en-tag">EN</span><div class="bi-en-body">${enHtml}</div></div>`
        : '';

      function renderPreview() {
        applySheetI18n();
        const _pLang = getPrintOpts().lang;
        const _trRec = (_pLang === 'en' || _pLang === 'bi') ? _getProbTr(problems[activeProblemIdx], 'en') : null;
        const _tr = (_trRec && _trRec.data) || null;
        $('p-org').textContent = trVal($('f-org').value) || '\u00A0';
        {
          const orgSub = $('f-org-sub').value.trim();
          const orgSubEl = $('p-org-sub');
          orgSubEl.textContent = orgSub;
          orgSubEl.classList.toggle('hidden', !orgSub);
        }
        {
          const origTitle = $('f-title').value || 'Tiêu đề bài tập';
          if (_pLang === 'en' && _tr && _tr.title) {
            $('p-title').textContent = _tr.title;
          } else if (_pLang === 'bi' && _tr && _tr.title && _tr.title !== origTitle) {
            $('p-title').innerHTML = `${esc(origTitle)}<span class="bi-title-sub">${esc(_tr.title)}</span>`;
          } else {
            $('p-title').textContent = origTitle;
          }
        }
        $('p-code').textContent = $('f-code').value || '—';
        $('p-file').textContent = $('f-file').value || '—';
        $('p-time').textContent = (_pLang === 'en' && _tr && _tr.time) ? _tr.time : (trVal($('f-time').value) || '—');
        $('p-mem').textContent = $('f-mem').value || '—';

        // official exam letterhead (đầu đề thi — dùng chung cho mọi trang)
        const _emLang = _metaForLang(examMeta || {});
        $('p-header-org').textContent = trVal(_emLang.examHeaderOrg || $('f-header-org').value) || '\u00A0';
        $('p-header-org-sub').textContent = trVal(_emLang.examHeaderOrgSub || $('f-header-org-sub').value) || '';
        $('p-header-examtype').textContent = trVal(_emLang.examHeaderType || $('f-header-examtype').value) || '\u00A0';
        {
          const typeColor = $('f-header-examtype-color').value || '#ff0000';
          $('p-header-examtype').style.color = typeColor;
          $('p-header-examtype').style.borderColor = typeColor;
        }
        $('p-header-examname').textContent = trVal(_emLang.examHeaderName || $('f-header-examname').value) || '\u00A0';
        $('p-header-examname-sub').textContent = trVal(_emLang.examHeaderNameSub || $('f-header-examname-sub').value) || '\u00A0';
        $('p-header-subject').textContent = trVal(_emLang.examHeaderSubject || $('f-header-subject').value) || '—';
        $('p-header-duration').textContent = trVal(_emLang.examHeaderDuration || $('f-header-duration').value) || '—';
        $('p-header-duration-note').textContent = trVal(_emLang.examHeaderDurationNote || $('f-header-duration-note').value) || '';
        $('p-header-day-label').textContent = trVal(_emLang.examHeaderDayLabel || $('f-header-day-label').value) || T('examDay');
        $('p-header-day').textContent = $('f-header-day').value || '—';
        {
          // "Đề thi gồm .. trang, .. bài" / "This exam has .. pages, .. problems" (giữ id để in gộp còn cập nhật được tổng số bài)
          const pg = $('f-header-pages').value || '—';
          const pagesEl = document.querySelector('#printSheet .exam-header-pages');
          if (pagesEl) pagesEl.innerHTML = '<i>' + T('examPages', `<span id="p-header-pages">${esc(pg)}</span>`, `<span id="p-header-total-bai">${String(problems.length).padStart(2, '0')}</span>`, parseInt(pg, 10), problems.length) + '</i>';
        }
        const examHeaderEl = document.querySelector('#printSheet .exam-header');
        if (examHeaderEl) examHeaderEl.style.display = examMeta.examHeaderEnabled ? 'block' : 'none';
        {
          const stEl = document.getElementById('p-header-stamp');
          if (stEl) {
            const on = !!(examMeta.stampEnabled && examMeta.stampImg);
            if (on) { if (stEl.getAttribute('src') !== examMeta.stampImg) stEl.src = examMeta.stampImg; stEl.setAttribute('style', stampStyle(examMeta) + 'display:block'); }
            else { stEl.removeAttribute('src'); stEl.style.display = 'none'; }
          }
        }

        const pImg = $('p-img');
        pImg.classList.add('hidden');

        // Render description image if provided
        const _descSrc = (_pLang === 'en' && _tr && _tr.desc) ? _tr.desc : $('f-desc').value;
        let descHtml = toParagraphs(_descSrc);
        if (_pLang === 'bi' && _tr && _tr.desc && _tr.desc.trim() !== $('f-desc').value.trim()) {
          descHtml += _biWrap(toParagraphs(_tr.desc));
        }
        const descImg = $('f-desc-img').value.trim();
        if (descImg) {
          const imgSize = document.getElementById('f-desc-img-size')?.value || '250';
          descHtml += `<div class="desc-img-wrapper"><img src="${esc(descImg)}" alt="Ảnh minh họa mô tả" class="desc-img" style="max-height:${imgSize}px;" onerror="this.outerHTML='<div class=img-broken-note>⚠️ Không tải được ảnh minh hoạ — kiểm tra lại link</div>'"></div>`;
        }
        $('p-desc').innerHTML = descHtml;
        {
          const _reqSrc = (_pLang === 'en' && _tr && _tr.req) ? _tr.req : $('f-requirement').value;
          let reqHtml = toParagraphs(_reqSrc);
          if (_pLang === 'bi' && _tr && _tr.req && _tr.req.trim() !== $('f-requirement').value.trim()) {
            reqHtml += _biWrap(toParagraphs(_tr.req));
          }
          $('p-requirement').innerHTML = reqHtml;
        }
        {
          // dòng tự động thêm đầu mục Input/Output: tên tệp lấy theo Mã bài (ô "Ký hiệu bài"), in đậm + nghiêng
          const codeVal = $('f-code').value.trim();
          const std = isStd(); // stdin/stdout: luôn hiện dòng tự động, không cần mã bài
          const autoLine = txt => txt ? `<p class="io-auto-line"><strong><em>${txt}</em></strong></p>` : '';
          const _inSrc = (_pLang === 'en' && _tr && _tr.inReq) ? _tr.inReq : $('f-input-req').value;
          const _outSrc = (_pLang === 'en' && _tr && _tr.outReq) ? _tr.outReq : $('f-output-req').value;
          let inHtml = autoLine(std ? T('inStdLine') : (codeVal ? T('inFileLine', esc(codeVal)) : '')) + toParagraphs(_inSrc);
          if (_pLang === 'bi' && _tr && _tr.inReq && _tr.inReq.trim() !== $('f-input-req').value.trim()) {
            inHtml += _biWrap(toParagraphs(_tr.inReq));
          }
          let outHtml = autoLine(std ? T('outStdLine') : (codeVal ? T('outFileLine', esc(codeVal)) : '')) + toParagraphs(_outSrc);
          if (_pLang === 'bi' && _tr && _tr.outReq && _tr.outReq.trim() !== $('f-output-req').value.trim()) {
            outHtml += _biWrap(toParagraphs(_tr.outReq));
          }
          $('p-input-req').innerHTML = inHtml;
          $('p-output-req').innerHTML = outHtml;
        }
        {
          const _noteSrc = (_pLang === 'en' && _tr && _tr.note) ? _tr.note : $('f-note').value;
          let noteHtml = toParagraphs(_noteSrc);
          if (_pLang === 'bi' && _tr && _tr.note && _tr.note.trim() !== $('f-note').value.trim()) {
            noteHtml += _biWrap(toParagraphs(_tr.note));
          }
          $('p-note').innerHTML = noteHtml;
        }

        // ràng buộc chung (in ngay trước Subtask); khi có thì mục bên dưới đổi tên thành "Subtask" cho khỏi trùng chữ "Ràng buộc"
        {
          const gRaw = (($('f-gcons') && $('f-gcons').value) || '').trim();
          const gSec = document.getElementById('gcons-section');
          if (gSec) {
            gSec.classList.toggle('hidden', !gRaw);
            const _gSrc = (_pLang === 'en' && _tr && _tr.gcons) ? _tr.gcons : gRaw;
            let gHtml = gconsColorHtml(_gSrc);
            if (_pLang === 'bi' && _tr && _tr.gcons && _tr.gcons.trim() !== gRaw) {
              gHtml += _biWrap(gconsColorHtml(_tr.gcons));
            }
            $('p-gcons').innerHTML = gHtml;
            $('p-gcons-title').textContent = T('gconstraints');
          }
          const subTitleEl = document.getElementById('p-sub-title');
          if (subTitleEl) subTitleEl.textContent = gRaw ? T('subtaskWord') : T('constraints');
        }

        // subtasks
        const subSection = document.getElementById('sub-section');
        const pSub = $('p-sub');
        if (subtasks.length === 0 || subtasks.every(s => !s.desc && !s.cond)) {
          subSection.classList.add('hidden');
        } else {
          subSection.classList.remove('hidden');
          pSub.innerHTML = subtasks.map((s, si) => {
            const condLines = (s.cond || '').split('\n').map(l => l.trim()).filter(Boolean);
            const trSubDesc = (_tr && _tr[`sub_${si}`]) || '';
            const descShow = (_pLang === 'en' && trSubDesc)
              ? esc(trSubDesc)
              : (_pLang === 'bi' && trSubDesc && trSubDesc !== s.desc)
                ? `${esc(s.desc)} <span class="text-xs italic text-sky-700">(${esc(trSubDesc)})</span>`
                : esc(trVal(s.desc));
            if (condLines.length > 1) {
              return `
            <div class="subtask-row side-accent-teal">
              <div class="font-bold text-sm">${descShow}</div>
              <ul class="subtask-cond-list">${condLines.map(l => `<li>${inlineMath(l)}</li>`).join('')}</ul>
            </div>
          `;
            }
            return `
          <div class="subtask-row side-accent-teal flex items-baseline gap-2">
            <span class="font-bold text-sm shrink-0">${descShow}</span>
            <span class="text-sm text-stone-600">${inlineMath(condLines[0] || '')}</span>
          </div>
        `;
          }).join('');
        }

        // bảng chấm điểm (Scoring table): đoạn mở đầu + bảng tuỳ chỉnh cột + đoạn ghi chú
        {
          const scoreSection = document.getElementById('score-section');
          const subSecEl = document.getElementById('sub-section');
          const ncols = scoring.headers.length;
          const rows = scoring.rows.filter(r => r.some(c => (c || '').trim()));
          const hasTable = ncols > 0 && rows.length > 0;
          const hasIntro = !!(scoring.intro || '').trim(), hasOutro = !!(scoring.outro || '').trim();
          if (!scoring.enabled || (!hasTable && !hasIntro && !hasOutro)) {
            scoreSection.classList.add('hidden');
            $('p-score').innerHTML = '';
          } else {
            scoreSection.classList.remove('hidden');
            $('p-score-title').textContent = trVal((scoring.title || '').trim()) || T('scoring');
            if (subSecEl && subSecEl.parentNode) {
              if (scoring.position === 'after') { if (subSecEl.nextSibling !== scoreSection) subSecEl.parentNode.insertBefore(scoreSection, subSecEl.nextSibling); }
              else { const anc = document.getElementById('gcons-section') || subSecEl; if (scoreSection.nextSibling !== anc) subSecEl.parentNode.insertBefore(scoreSection, anc); }
            }
            const lastCls = scoring.sumLast ? ' score-col-last' : '';
            let tableHtml = '';
            if (hasTable) {
              const showHead = scoring.headers.some(h => (h || '').trim());
              const thead = showHead ? `<thead><tr>${scoring.headers.map((h, c) => `<th class="${c === ncols - 1 ? lastCls.trim() : ''}">${inlineMath(trVal(h))}</th>`).join('')}</tr></thead>` : '';
              const tbody = rows.map(r => `<tr>${r.map((cell, c) => `<td class="${c === ncols - 1 ? lastCls.trim() : ''}">${inlineMath(cell)}</td>`).join('')}</tr>`).join('');
              const tfoot = scoring.sumLast ? `<tfoot><tr>${ncols > 1 ? `<td colspan="${ncols - 1}" class="score-total-label">${T('totalPts')}</td>` : ''}<td class="score-col-last">${esc(fmtPts(scoreSum({ headers: scoring.headers, rows })))}</td></tr></tfoot>` : '';
              tableHtml = `<div class="desc-table-wrap score-table-wrap"><table class="desc-table score-table">${thead}<tbody>${tbody}</tbody>${tfoot}</table></div>`;
            }
            $('p-score').innerHTML =
              (hasIntro ? `<div class="score-text">${toParagraphs(scoring.intro)}</div>` : '') +
              tableHtml +
              (hasOutro ? `<div class="score-text">${toParagraphs(scoring.outro)}</div>` : '');
          }
        }

        // note section visibility
        const noteSection = document.getElementById('note-section');
        if (!$('f-note').value.trim()) { noteSection.classList.add('hidden'); } else { noteSection.classList.remove('hidden'); }

        // ---- lời giải (mới): nằm trong tờ xem trước, dưới đề ----
        solHook.sheet();

        // io samples — card style: header bar + Sample Input/Output boxes + copy buttons
        const copyIcon = `<svg width="12" height="12" viewBox="0 0 24 24" fill="none"><rect x="9" y="9" width="12" height="12" rx="2.5" stroke="currentColor" stroke-width="2"/><path d="M5 15H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v1" stroke="currentColor" stroke-width="2"/></svg>`;
        const checkIcon = `<svg width="12" height="12" viewBox="0 0 24 24" fill="none"><path d="M5 12l4 4 10-10" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>`;

        const pIo = $('p-io');
        pIo.innerHTML = ioSamples.map((s, i) => {
          migrateIOExplain(s);
          const sp = ioExplainSplit(s);
          const trExp = (_tr && _tr[`io_exp_${i}`]) || '';
          const col3Raw = (_pLang === 'en' && sp.col3 && trExp) ? trExp : sp.col3;
          const belowRaw = (_pLang === 'en' && sp.below && trExp && !sp.col3) ? trExp : sp.below;
          const hasCol3 = !!col3Raw;
          const belowText = belowRaw;
          const hasExplain = !!(belowText && belowText.trim());
          const col3Bi = (_pLang === 'bi' && sp.col3 && trExp && trExp.trim() !== sp.col3.trim()) ? _biWrap(toParagraphs(trExp)) : '';
          const belowBi = (_pLang === 'bi' && sp.below && !sp.col3 && trExp && trExp.trim() !== sp.below.trim()) ? _biWrap(toParagraphs(trExp)) : '';
          return `
      <div class="test-card">
        <div class="test-card-core avoid-break">
          <div class="test-card-head">
            <span class="badge">${i + 1}</span>
            <span class="label"><strong> Example test ${i + 1} </strong></span>
          </div>
          <div class="test-card-io-row${hasCol3 ? ' has-col3' : ''}">
            <div class="test-card-body">
              <p class="test-sub-label"><span class="dot" style="background:var(--amber-deep)"></span>Sample Input ${i + 1}</p>
              <div class="test-box input">
                <pre class="test-box-code font-mono">${esc(s.input)}</pre>
                <button type="button" class="copy-btn no-print" data-copy="${encodeURIComponent(s.input)}">${copyIcon}<span class="btn-txt">Copy</span></button>
              </div>
            </div>
            <div class="test-card-body">
              <p class="test-sub-label"><span class="dot" style="background:var(--teal)"></span>Sample Output ${i + 1}</p>
              <div class="test-box output">
                <pre class="test-box-code font-mono">${esc(s.output)}</pre>
                <button type="button" class="copy-btn no-print" data-copy="${encodeURIComponent(s.output)}">${copyIcon}<span class="btn-txt">Copy</span></button>
              </div>
            </div>
            ${hasCol3 ? `<div class="test-card-body test-card-col3">
              <p class="test-sub-label"><span class="dot" style="background:#7C3AED"></span>${T('explanation')} ${i + 1}</p>
              <div class="test-box explain3"><div class="test-explain-rich">${toParagraphs(col3Raw)}${col3Bi}</div></div>
            </div>` : ''}
          </div>
        </div>
        ${hasExplain ? `<div class="test-card-explain-block">
          <p class="test-sub-label test-explain-label"><span class="dot" style="background:#7C3AED"></span>${hasCol3 ? T('moreExplanation') : T('explanation')}</p>
          <div class="test-explain-rich">${toParagraphs(belowText)}${belowBi}</div>
        </div>` : ''}
      </div>
    `;
        }).join('');

        pIo.querySelectorAll('.copy-btn').forEach(btn => {
          btn.addEventListener('click', () => {
            const text = decodeURIComponent(btn.dataset.copy);
            const txt = btn.querySelector('.btn-txt');
            navigator.clipboard.writeText(text).then(() => {
              btn.classList.add('copied');
              btn.innerHTML = `${checkIcon}<span class="btn-txt">Đã copy</span>`;
              setTimeout(() => {
                btn.classList.remove('copied');
                btn.innerHTML = `${copyIcon}<span class="btn-txt">Copy</span>`;
              }, 1300);
            });
          });
        });

        // render KaTeX across the preview sheet
        if (window.renderMathInElement) {
          renderMathInElement(document.getElementById('printSheet'), {
            delimiters: [
              { left: '$$', right: '$$', display: true },
              { left: '$', right: '$', display: false }
            ],
            throwOnError: false
          });
        }

        // Unified Watermark builder: auto-detects text only / image only / BOTH alternating!
        function buildWatermarkOverlay(cfg) {
          const rawText = String(cfg['f-watermark-text'] || '').trim();
          const rawImg = String(cfg['f-watermark-img'] || '').trim();
          const useText = Boolean(rawText);
          const useImg = Boolean(rawImg);
          if (!useText && !useImg) return null;
          const effMix = (useText && useImg) ? 'alternate' : (useText ? 'text' : 'img');

          const opRaw = parseFloat(cfg['f-watermark-opacity']);
          const op = String(Math.max(0, Math.min(100, Number.isFinite(opRaw) ? opRaw : 20)) / 100);
          const pat = String(cfg['f-watermark-pattern'] || 'single');
          const ang = parseFloat(cfg['f-watermark-angle']);
          const angle = Number.isFinite(ang) ? ang : (pat === 'band' ? -25 : pat === 'corner-4' ? 0 : -45);
          const rawSizeParsed = parseFloat(cfg['f-watermark-size']);
          const rawSize = Number.isFinite(rawSizeParsed) && rawSizeParsed > 0 ? rawSizeParsed : 120;
          const color = String(cfg['f-watermark-color'] || '#94A3B8');
          const imgSizeParsed = parseFloat(cfg['f-watermark-img-size']);
          const imgSize = Number.isFinite(imgSizeParsed) && imgSizeParsed > 0 ? Math.max(20, Math.min(2000, imgSizeParsed)) : 120;

          const makeTxtEl = (cls) => {
            const s = document.createElement('span');
            s.className = cls;
            s.style.opacity = op;
            s.textContent = rawText;
            return s;
          };
          const makeImgEl = (cls, wPx) => {
            const im = document.createElement('img');
            im.className = cls; im.alt = '';
            if (wPx) im.style.width = `${wPx}px`;
            im.style.opacity = op;
            im.onerror = () => { im.style.display = 'none'; };
            im.src = rawImg;
            return im;
          };
          const makeBothTile = (cls, wPx) => {
            const wrap = document.createElement('div');
            wrap.className = `wm-tile-both ${cls || ''}`.trim();
            wrap.appendChild(makeImgEl('wm-tile-img', wPx));
            wrap.appendChild(makeTxtEl('wm-tile-txt'));
            return wrap;
          };

          const wm = document.createElement('div');
          wm.className = `wm-overlay wm-pat-${pat}`;
          wm.setAttribute('aria-hidden', 'true');
          wm.style.setProperty('--wm-angle', `${angle}deg`);
          wm.style.setProperty('--wm-color', color);
          if (String(cfg['f-watermark-skipfirst']) === '1') wm.dataset.skipFirst = '1';

          if (pat === 'multi' || pat === 'multi-dense') {
            const dense = pat === 'multi-dense';
            const cols = dense ? 5 : 3;
            const rows = dense ? 8 : 6;
            const grid = document.createElement('div');
            grid.className = `wm-grid${dense ? ' dense' : ''}`;
            const tileFont = Math.max(10, Math.min(dense ? 82 : 110, Math.round(rawSize * (dense ? 0.25 : 0.36))));
            const tileImgW = Math.max(16, Math.min(dense ? 300 : 480, Math.round(imgSize * (dense ? 0.52 : 0.72))));
            wm.style.setProperty('--wm-size', `${tileFont}px`);
            for (let r = 0; r < rows; r++) {
              for (let c = 0; c < cols; c++) {
                if (effMix === 'both') {
                  grid.appendChild(makeBothTile('', Math.round(tileImgW * 0.78)));
                } else if (effMix === 'alternate') {
                  // Checkerboard alternation: text ↔ image across both rows & columns!
                  grid.appendChild((r + c) % 2 === 0 ? makeTxtEl('wm-tile-txt') : makeImgEl('wm-tile-img', tileImgW));
                } else if (effMix === 'text') {
                  grid.appendChild(makeTxtEl('wm-tile-txt'));
                } else {
                  grid.appendChild(makeImgEl('wm-tile-img', tileImgW));
                }
              }
            }
            wm.appendChild(grid);
          } else if (pat === 'corner-4') {
            wm.classList.add('wm-corners');
            const cFont = Math.max(10, Math.min(96, Math.round(rawSize * 0.30)));
            const cImgW = Math.max(18, Math.min(360, Math.round(imgSize * 0.58)));
            wm.style.setProperty('--wm-size', `${cFont}px`);
            ['tl', 'tr', 'bl', 'br'].forEach((pos, idx) => {
              if (effMix === 'both') {
                wm.appendChild(makeBothTile(`wm-c-item ${pos}`, Math.round(cImgW * 0.8)));
              } else if (effMix === 'alternate') {
                // Diagonal symmetry: TL/BR text, TR/BL logo!
                const isTxt = idx === 0 || idx === 3;
                wm.appendChild(isTxt ? makeTxtEl(`wm-c-item ${pos}`) : makeImgEl(`wm-c-item ${pos}`, cImgW));
              } else if (effMix === 'text') {
                wm.appendChild(makeTxtEl(`wm-c-item ${pos}`));
              } else {
                wm.appendChild(makeImgEl(`wm-c-item ${pos}`, cImgW));
              }
            });
          } else if (pat === 'band') {
            const bFont = Math.max(12, Math.min(120, Math.round(rawSize * 0.40)));
            const bImgH = Math.max(18, Math.min(260, Math.round(imgSize * 0.45)));
            wm.style.setProperty('--wm-size', `${bFont}px`);
            const band = document.createElement('div');
            band.className = 'wm-band';
            band.style.opacity = op;
            const sep = () => { const sp = document.createElement('span'); sp.className = 'wm-band-sep'; sp.textContent = '◆'; return sp; };
            const makeBandImg = () => {
              const im = makeImgEl('wm-band-img', 0);
              im.style.height = `${bImgH}px`;
              im.style.width = 'auto';
              return im;
            };
            for (let i = 0; i < 10; i++) {
              if (i > 0) band.appendChild(sep());
              if (effMix === 'alternate' || effMix === 'both') {
                band.appendChild(i % 2 === 0 ? makeTxtEl('wm-band-txt') : makeBandImg());
              } else if (effMix === 'text') {
                band.appendChild(makeTxtEl('wm-band-txt'));
              } else {
                band.appendChild(makeBandImg());
              }
            }
            // Strip redundant inner opacity on band children so opacity doesn't multiply twice!
            band.querySelectorAll('.wm-band-txt, .wm-band-img').forEach((ch) => { ch.style.opacity = '1'; });
            wm.appendChild(band);
          } else {
            // single (default)
            wm.style.setProperty('--wm-size', `${rawSize}px`);
            if (useText && useImg) {
              const stack = document.createElement('div');
              stack.className = 'wm-single-stack';
              stack.appendChild(makeImgEl('wm-img', imgSize));
              stack.appendChild(makeTxtEl('wm-text'));
              wm.appendChild(stack);
            } else if (useText) {
              wm.appendChild(makeTxtEl('wm-text'));
            } else if (useImg) {
              wm.appendChild(makeImgEl('wm-img', imgSize));
            }
          }
          return wm;
        }
        window.__buildWatermarkOverlay = buildWatermarkOverlay;

        // apply watermark — chèn lớp .wm-overlay thật vào tờ giấy (chỉ dựng lại khi cấu hình thay đổi để chống nhấp nháy/reload liên tục)
        const printSheet = document.getElementById('printSheet');
        const wmSkipFirst = (document.getElementById('f-watermark-skipfirst') || {}).value === '1';
        const wmCfgNow = {
          'f-watermark-text': (document.getElementById('f-watermark-text') || {}).value || '',
          'f-watermark-img': (document.getElementById('f-watermark-img') || {}).value || '',
          'f-watermark-img-size': (document.getElementById('f-watermark-img-size') || {}).value || '120',
          'f-watermark-opacity': (document.getElementById('f-watermark-opacity') || {}).value ?? '20',
          'f-watermark-skipfirst': wmSkipFirst ? '1' : '0',
          'f-watermark-pattern': (document.getElementById('f-watermark-pattern') || {}).value || 'single',
          'f-watermark-angle': (document.getElementById('f-watermark-angle') || {}).value ?? '-45',
          'f-watermark-size': (document.getElementById('f-watermark-size') || {}).value || '120',
          'f-watermark-color': (document.getElementById('f-watermark-color') || {}).value || '#94a3b8',
        };
        const wmSigOf = (c) => JSON.stringify([
          String(c['f-watermark-text'] || ''),
          String(c['f-watermark-img'] || ''),
          String(c['f-watermark-img-size'] || '120'),
          String(c['f-watermark-opacity'] ?? '20'),
          String(c['f-watermark-skipfirst'] === '1' ? '1' : '0'),
          String(c['f-watermark-pattern'] || 'single'),
          String(c['f-watermark-angle'] ?? '-45'),
          String(c['f-watermark-size'] || '120'),
          String(c['f-watermark-color'] || '#94a3b8').toLowerCase(),
        ]);
        window.__wmSigOf = wmSigOf;
        const wmSig = wmSigOf(wmCfgNow);
        const mountWmIfChanged = (hostEl) => {
          if (!hostEl) return;
          const existing = hostEl.querySelector(':scope > .wm-overlay, :scope > .wm-first-wrap');
          if (existing && existing.dataset && existing.dataset.wmSig === wmSig) return;
          hostEl.querySelectorAll(':scope > .wm-overlay, :scope > .wm-first-wrap').forEach(el => el.remove());
          const built = buildWatermarkOverlay(wmCfgNow);
          if (!built) return;
          const node = wmSkipFirst ? wmWrapSkipFirst(built) : built;
          node.dataset.wmSig = wmSig;
          if (hostEl.classList && hostEl.classList.contains('plain-doc')) hostEl.style.position = 'relative';
          hostEl.insertBefore(node, hostEl.firstChild);
        };
        mountWmIfChanged(printSheet);
        // Keep watermark live on Plain Preview ONLY when Plain View is active
        if (document.body.classList.contains('v2-plain-view')) {
          mountWmIfChanged(document.querySelector('#plainPreview .plain-doc'));
        }

        // Only rebuild sidebar problem tabs when active index, count, or active title actually changed!
        const tabsRow = document.getElementById('problemTabsRow');
        if (tabsRow) {
          const curTitle = (document.getElementById('f-title') || {}).value || '';
          const nextSig = `${activeFolderIdx}|${activeProblemIdx}|${problems.length}|${curTitle}`;
          if (nextSig !== window.__lastTabsSig) {
            window.__lastTabsSig = nextSig;
            renderProblemTabs();
          }
        }
        scheduleAutosave();
        scheduleAutoRetranslate();
      }

      // Debounced preview scheduler — cuts KaTeX + DOM rebuilds by ~8x during fast typing / slider drags!
      let _rpDebTimer = null;
      function scheduleRenderPreview(delayMs) {
        clearTimeout(_rpDebTimer);
        _rpDebTimer = setTimeout(() => { _rpDebTimer = null; renderPreview(); }, delayMs == null ? 105 : delayMs);
      }

      // "tên bài" (problems[].name) tự đổi theo Tiêu đề khi gõ, không cần đổi tên tay nữa —
      // vẫn có thể đổi tên tay (double-click tab) để đặt tên khác tiêu đề nếu muốn.
      const fTitleEl = document.getElementById('f-title');
      if (fTitleEl) fTitleEl.addEventListener('input', () => {
        const v = fTitleEl.value.trim();
        problems[activeProblemIdx].name = v || ('Bài ' + (activeProblemIdx + 1));
      });

      // bind all simple inputs (debounced for silky typing!)
      ['f-org', 'f-title', 'f-file', 'f-code', 'f-time', 'f-mem', 'f-desc', 'f-desc-img', 'f-requirement', 'f-input-req', 'f-output-req', 'f-gcons', 'f-note', 'f-watermark-text', 'f-watermark-img', 'f-watermark-skipfirst', 'f-watermark-pattern', 'f-watermark-color', 'f-sol-idea', 'f-sol-complexity', 'f-sol-code']
        .forEach(id => $(id).addEventListener('input', () => scheduleRenderPreview(110)));
      // Ensure <select> / color watermark controls fire immediately on change across all browsers
      ['f-watermark-pattern', 'f-watermark-skipfirst', 'f-watermark-color']
        .forEach(id => { const el = document.getElementById(id); if (el) el.addEventListener('change', () => renderPreview()); });

      // bind solution language select + "show in print" checkbox
      const solLangSelect = document.getElementById('f-sol-lang');
      if (solLangSelect) solLangSelect.addEventListener('change', renderPreview);
      const solShowPrintCheckbox = document.getElementById('f-sol-showprint');
      if (solShowPrintCheckbox) solShowPrintCheckbox.addEventListener('change', renderPreview);

      // pressing Tab inside the sample-code textarea inserts an indent instead of moving focus
      const solCodeTextarea = document.getElementById('f-sol-code');
      if (solCodeTextarea) {
        solCodeTextarea.addEventListener('keydown', e => {
          if (e.key !== 'Tab') return;
          e.preventDefault();
          const start = solCodeTextarea.selectionStart, end = solCodeTextarea.selectionEnd;
          solCodeTextarea.value = solCodeTextarea.value.slice(0, start) + '    ' + solCodeTextarea.value.slice(end);
          solCodeTextarea.selectionStart = solCodeTextarea.selectionEnd = start + 4;
          solCodeTextarea.dispatchEvent(new Event('input', { bubbles: true }));
        });
      }

      // "Sao chép Code" button in the preview/print sheet
      document.getElementById('btnCopySolCode').addEventListener('click', function () {
        const btn = this;
        const text = document.getElementById('p-sol-code').textContent;
        navigator.clipboard.writeText(text).then(() => {
          const txt = btn.querySelector('.btn-txt');
          const original = txt.textContent;
          btn.classList.add('copied');
          txt.textContent = 'Đã copy';
          setTimeout(() => { btn.classList.remove('copied'); txt.textContent = original; }, 1300);
        });
      });

      // nút "Sao chép Code" cho các khung code chèn TRONG mô tả/yêu cầu/input/output/chú thích (cú pháp [code:lang]),
      // gắn 1 LẦN DUY NHẤT bằng event delegation trên #printSheet vì các khung này được innerHTML lại (mất listener
      // cũ) mỗi khi renderPreview() chạy lại.
      document.getElementById('printSheet').addEventListener('click', function (e) {
        const btn = e.target.closest('.inline-code-copy');
        if (!btn) return;
        const text = decodeURIComponent(btn.dataset.copy);
        const txt = btn.querySelector('.btn-txt');
        const original = txt.textContent;
        navigator.clipboard.writeText(text).then(() => {
          btn.classList.add('copied');
          txt.textContent = 'Đã copy';
          setTimeout(() => { btn.classList.remove('copied'); txt.textContent = original; }, 1300);
        });
      });

      // bind image size selector
      const imgSizeSelect = document.getElementById('f-desc-img-size');
      if (imgSizeSelect) imgSizeSelect.addEventListener('change', renderPreview);

      // bind watermark size selector
      const watermarkSizeSelect = document.getElementById('f-watermark-img-size');
      if (watermarkSizeSelect) { watermarkSizeSelect.addEventListener('input', renderPreview); watermarkSizeSelect.addEventListener('change', renderPreview); }

      // ---------- toggle form panel ----------
      document.getElementById('togglePanel').addEventListener('click', () => {
        const panel = document.getElementById('formPanel');
        const grid = document.getElementById('layoutGrid');
        if (panel.classList.contains('hidden')) {
          panel.classList.remove('hidden');
          grid.classList.remove('lg:grid-cols-1');
          grid.classList.add('lg:grid-cols-[650px_1fr]');
        } else {
          panel.classList.add('hidden');
          grid.classList.remove('lg:grid-cols-[650px_1fr]');
          grid.classList.add('lg:grid-cols-1');
        }
      });

      // ---------- helper dùng chung: tải file / kéo-thả / dán (Ctrl+V) ảnh cho MỌI ô ảnh trong app ----------
      // dropEl: vùng kéo-thả hiển thị; fileEl: <input type=file> ẩn; inputEl: ô lưu giá trị (link hoặc base64);
      // onChange: callback gọi lại sau khi ảnh được chọn/dán/thả xong (thường là renderPreview hoặc cập nhật state)
      function setupImagePicker(dropEl, fileEl, inputEl, onChange) {
        if (!dropEl || !fileEl || !inputEl) return;
        const activeStyle = () => { dropEl.style.borderColor = '#EA580C'; dropEl.style.backgroundColor = '#FFF6EC'; };
        const resetStyle = () => { dropEl.style.borderColor = ''; dropEl.style.backgroundColor = 'transparent'; };
        const readFile = file => {
          if (!file || !file.type || file.type.indexOf('image/') !== 0) return;
          const reader = new FileReader();
          reader.onload = evt => { inputEl.value = evt.target.result; if (onChange) onChange(); };
          reader.readAsDataURL(file);
        };
        dropEl.addEventListener('click', () => fileEl.click());
        dropEl.addEventListener('dragover', e => { e.preventDefault(); activeStyle(); });
        dropEl.addEventListener('dragleave', resetStyle);
        dropEl.addEventListener('drop', e => {
          e.preventDefault(); resetStyle();
          if (e.dataTransfer.files && e.dataTransfer.files[0]) readFile(e.dataTransfer.files[0]);
        });
        fileEl.addEventListener('change', () => {
          if (fileEl.files[0]) readFile(fileEl.files[0]);
          fileEl.value = '';
        });
        // dán ảnh (Ctrl+V) — cho phép dán khi vùng kéo-thả hoặc ô link đang được focus
        if (!dropEl.hasAttribute('tabindex')) dropEl.setAttribute('tabindex', '0');
        const handlePaste = e => {
          const cd = e.clipboardData || window.clipboardData;
          if (!cd || !cd.items) return;
          for (const item of cd.items) {
            if (item.type && item.type.indexOf('image/') === 0) {
              readFile(item.getAsFile());
              e.preventDefault();
              break;
            }
          }
        };
        dropEl.addEventListener('paste', handlePaste);
        inputEl.addEventListener('paste', handlePaste);
      }

      // ---------- kéo-thả / tải / dán ảnh minh họa mô tả đề ----------
      setupImagePicker(
        document.getElementById('f-desc-img-drop'),
        document.getElementById('f-desc-img-file'),
        document.getElementById('f-desc-img'),
        renderPreview
      );

      // ---------- kéo-thả / tải / dán logo watermark ----------
      setupImagePicker(
        document.getElementById('f-watermark-img-drop'),
        document.getElementById('f-watermark-img-file'),
        document.getElementById('f-watermark-img'),
        renderPreview
      );


      // ---------- logo đầu đề: thay draco.webp bằng ảnh tải lên / dán (mặc định draco.webp) ----------
      const HL_KEY = 'techai_header_logo_v1', HL_DEFAULT = 'assets/img/draco.webp';
      function currentHeaderLogo() {
        try { return localStorage.getItem(HL_KEY) || HL_DEFAULT; } catch (e) { return HL_DEFAULT; }
      }
      function applyHeaderLogo(src) {
        src = src || HL_DEFAULT;
        const slotImg = document.querySelector('#header-logo-slot img');
        if (slotImg) slotImg.setAttribute('src', src);
        const tplImg = document.getElementById('tpl-logo').content.querySelector('img'); // dùng cho trang tổng quan khi in
        if (tplImg) tplImg.setAttribute('src', src);
        const prev = document.getElementById('hl-preview-img');
        if (prev) prev.setAttribute('src', src);
        const inp = document.getElementById('f-header-logo-img');
        if (inp) inp.value = (src === HL_DEFAULT || src.indexOf('data:') === 0) ? '' : src;
      }
      function setHeaderLogo(src) {
        src = (src || '').trim();
        try {
          if (src && src !== HL_DEFAULT) localStorage.setItem(HL_KEY, src); else localStorage.removeItem(HL_KEY);
        } catch (e) { /* ảnh quá lớn / không lưu được: vẫn dùng cho phiên này */ }
        applyHeaderLogo(src || HL_DEFAULT);
      }
      // thu nhỏ ảnh tải lên (tối đa 320px) để lưu gọn, giữ nền trong suốt
      function downscaleLogo(dataUrl) {
        return new Promise(resolve => {
          const im = new Image();
          im.onload = () => {
            const k = Math.min(1, 320 / Math.max(im.naturalWidth, im.naturalHeight));
            if (k >= 1 && dataUrl.length < 200000) return resolve(dataUrl);
            const c = document.createElement('canvas');
            c.width = Math.max(1, Math.round(im.naturalWidth * k));
            c.height = Math.max(1, Math.round(im.naturalHeight * k));
            c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
            try { resolve(c.toDataURL('image/png')); } catch (e) { resolve(dataUrl); }
          };
          im.onerror = () => resolve(dataUrl);
          im.src = dataUrl;
        });
      }
      function onHeaderLogoInput() {
        const v = document.getElementById('f-header-logo-img').value.trim();
        if (!v) { setHeaderLogo(''); return; }
        if (/^data:image\/(?!svg)/.test(v)) downscaleLogo(v).then(setHeaderLogo); else setHeaderLogo(v);
      }
      setupImagePicker(
        document.getElementById('f-header-logo-drop'),
        document.getElementById('f-header-logo-file'),
        document.getElementById('f-header-logo-img'),
        onHeaderLogoInput
      );
      document.getElementById('f-header-logo-img').addEventListener('change', onHeaderLogoInput);
      document.getElementById('btn-header-logo-reset').addEventListener('click', () => setHeaderLogo(''));
      applyHeaderLogo(currentHeaderLogo());

      // ---------- watermark sliders & interactive rotary angle dial ----------
      const syncRangeFill = (el) => {
        if (!el) return;
        const mn = parseFloat(el.min) || 0, mx = parseFloat(el.max) || 100, v = parseFloat(el.value) || 0;
        const f = Math.max(0, Math.min(1, (v - mn) / Math.max(1, mx - mn)));
        el.style.setProperty('--p', `${(f * 100).toFixed(1)}%`);
        el.style.setProperty('--pf', f.toFixed(4));
      };
      const opacitySlider = document.getElementById('f-watermark-opacity');
      const opacityDisplay = document.getElementById('watermark-opacity-display');
      if (opacitySlider) {
        const onOpChange = () => {
          if (opacityDisplay) opacityDisplay.textContent = opacitySlider.value + '%';
          syncRangeFill(opacitySlider);
          scheduleRenderPreview(60);
        };
        syncRangeFill(opacitySlider);
        opacitySlider.addEventListener('input', onOpChange);
        opacitySlider.addEventListener('change', onOpChange);
      }
      const wmSizeEl = document.getElementById('f-watermark-size');
      if (wmSizeEl) {
        const onSzChange = () => {
          const sd = document.getElementById('watermark-size-display');
          if (sd) sd.textContent = `${wmSizeEl.value}px`;
          syncRangeFill(wmSizeEl);
          scheduleRenderPreview(60);
        };
        syncRangeFill(wmSizeEl);
        wmSizeEl.addEventListener('input', onSzChange);
        wmSizeEl.addEventListener('change', onSzChange);
      }
      const wmColorEl = document.getElementById('f-watermark-color');
      if (wmColorEl) {
        wmColorEl.addEventListener('input', (e) => {
          const cd = document.getElementById('watermark-color-display');
          if (cd) cd.textContent = String(e.target.value || '#94a3b8').toUpperCase();
          renderPreview();
        });
      }
      const wmAngleEl = document.getElementById('f-watermark-angle');
      const wmAngleNumEl = document.getElementById('f-watermark-angle-num');
      const wmDial = document.getElementById('wmAngleDial');
      const wmNeedle = document.getElementById('wmDialNeedle');
      const setWmAngle = (deg, skipSnap) => {
        let a = Math.round(Number(deg));
        if (!Number.isFinite(a)) a = -45;
        while (a > 180) a -= 360;
        while (a < -180) a += 360;
        // Snap gently near cardinal 0, ±45, ±90, ±135, ±180 within 3 degrees when dragging
        if (!skipSnap) {
          for (const s of [-180, -135, -90, -45, 0, 45, 90, 135, 180]) {
            if (Math.abs(a - s) <= 3) { a = s; break; }
          }
        }
        if (wmAngleEl) wmAngleEl.value = String(a);
        if (wmAngleNumEl && document.activeElement !== wmAngleNumEl) wmAngleNumEl.value = String(a);
        if (wmNeedle) wmNeedle.style.transform = `rotate(${a}deg)`;
        if (wmDial) wmDial.setAttribute('aria-valuenow', String(a));
        const ad = document.getElementById('watermark-angle-display');
        if (ad) ad.textContent = `${a}°`;
        scheduleRenderPreview(45);
      };
      if (wmAngleNumEl) {
        const onAngInput = () => {
          const raw = wmAngleNumEl.value.trim();
          if (raw === '' || raw === '-') return;
          const v = parseFloat(raw);
          if (!Number.isFinite(v)) return;
          setWmAngle(Math.max(-180, Math.min(180, v)), true);
        };
        wmAngleNumEl.addEventListener('input', onAngInput);
        wmAngleNumEl.addEventListener('change', () => {
          const v = parseFloat(wmAngleNumEl.value);
          const clamped = Number.isFinite(v) ? Math.max(-180, Math.min(180, Math.round(v))) : -45;
          wmAngleNumEl.value = String(clamped);
          setWmAngle(clamped, true);
        });
      }
      if (wmDial) {
        let dragging = false;
        const angleFromPtr = (e) => {
          const r = wmDial.getBoundingClientRect();
          const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
          return (Math.atan2(e.clientY - cy, e.clientX - cx) * 180) / Math.PI;
        };
        const onMove = (e) => {
          if (!dragging) return;
          setWmAngle(angleFromPtr(e), e.shiftKey);
        };
        const stopDrag = () => {
          if (!dragging) return;
          dragging = false;
          wmDial.classList.remove('dragging');
          window.removeEventListener('pointermove', onMove);
          window.removeEventListener('pointerup', stopDrag);
          window.removeEventListener('pointercancel', stopDrag);
        };
        wmDial.addEventListener('pointerdown', (e) => {
          if (e.button && e.button !== 0) return;
          e.preventDefault();
          dragging = true;
          wmDial.classList.add('dragging');
          try { wmDial.setPointerCapture(e.pointerId); } catch (_) { }
          window.addEventListener('pointermove', onMove);
          window.addEventListener('pointerup', stopDrag);
          window.addEventListener('pointercancel', stopDrag);
          setWmAngle(angleFromPtr(e), e.shiftKey);
        });
        wmDial.addEventListener('wheel', (e) => {
          e.preventDefault();
          const cur = parseFloat((wmAngleEl && wmAngleEl.value) || '-45') || 0;
          const step = e.shiftKey ? 1 : 5;
          setWmAngle(cur + (e.deltaY < 0 ? step : -step), true);
        }, { passive: false });
        wmDial.addEventListener('dblclick', () => setWmAngle(-45, true));
        wmDial.addEventListener('keydown', (e) => {
          const cur = parseFloat((wmAngleEl && wmAngleEl.value) || '-45') || 0;
          const step = e.shiftKey ? 1 : 5;
          if (e.key === 'ArrowRight' || e.key === 'ArrowUp') { e.preventDefault(); setWmAngle(cur + step, true); }
          else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') { e.preventDefault(); setWmAngle(cur - step, true); }
          else if (e.key === 'Home') { e.preventDefault(); setWmAngle(0, true); }
        });
        // Sync initial needle position & input
        const initA = parseFloat((wmAngleEl && wmAngleEl.value) || '-45');
        const safeA = Number.isFinite(initA) ? initA : -45;
        if (wmNeedle) wmNeedle.style.transform = `rotate(${safeA}deg)`;
        if (wmAngleNumEl) wmAngleNumEl.value = String(safeA);
      }

      // ---------- print (single active problem) ----------
      document.getElementById('btnPrint').addEventListener('click', async () => {
        problems[activeProblemIdx].state = collectState();
        if (!await confirmValidation([[problems[activeProblemIdx].state, problems[activeProblemIdx].name]])) return;
        const meta = problems[activeProblemIdx].state.meta || {};
        document.title = sanitizeFileTitle(meta['f-title'], problems[activeProblemIdx].name);
        forceSolutionOverride = solHook.mode() !== 'none';
        renderPreview();
        applyPrintCfg('single');
        window.print();
      });
      document.getElementById('btnPrintSetup').addEventListener('click', () => window.__goDock && window.__goDock('setup'));

      // ---------- export / import .json ----------
      document.getElementById('btnExportJSON').addEventListener('click', exportJSON);
      const importJSONInput = document.getElementById('importJSONFile');
      document.getElementById('btnImportJSON').addEventListener('click', () => importJSONInput.click());
      importJSONInput.addEventListener('change', () => {
        const files = Array.from(importJSONInput.files || []);
        importJSONInput.value = '';
        if (!files.length) return;
        openImportPanel('json');
        loadJSONFilesToStage(files);
      });

      // insert a <wbr> break-opportunity right before the file extension, and keep the
      // extension itself non-breakable — so wrapping only ever pushes ".INP"/".OUT"/etc.
      // as a whole unit to the next line, never splits it mid-way
      function wbrBeforeExt(str) {
        const s = str || '';
        const idx = s.lastIndexOf('.');
        if (idx <= 0) return esc(s);
        return esc(s.slice(0, idx)) + '<wbr><span class="ov-file-ext-suffix">' + esc(s.slice(idx)) + '</span>';
      }


      // =====================================================================
      // CỐT TRUYỆN / CẢM HỨNG ĐỀ — nhập tự do, in sau trang tổng quan và trước bài 1
      // =====================================================================
      function storyTheme(k) {
        const T = {
          amber:  { a: '#F97316', d: '#C2410C', t: '#FFF7ED', l: '#FDBA74' },
          blue:   { a: '#2563EB', d: '#1E40AF', t: '#EFF5FF', l: '#9DBAF7' },
          violet: { a: '#7C3AED', d: '#5B21B6', t: '#F7F3FF', l: '#C9B6F6' },
          rose:   { a: '#E11D48', d: '#9F1239', t: '#FFF1F3', l: '#F9A8B8' },
          green:  { a: '#059669', d: '#047857', t: '#EDFBF4', l: '#86D9B5' }
        };
        return T[k] || T.amber;
      }
      function storyActive(m) {
        return !!(m && m.storyEnabled && (String(m.storyTitle || '').trim() || String(m.storyBody || '').trim()));
      }
      // tách nội dung thành các khối: dòng trống = đoạn mới; mọi dòng bắt đầu bằng ">" = khung trích dẫn
      // căn lề: [l] trái · [c] giữa · [r] phải · [j] đều — đặt ở đầu đoạn / đầu khung trích dẫn / đầu ô tiêu đề, chú thích
      const STORY_AL_RE = /^\s*\[(l|c|r|j|left|center|centre|right|justify)\][ \t]*/i;
      function storyAlignParse(text) {
        const m = STORY_AL_RE.exec(String(text || ''));
        if (!m) return { align: '', text: String(text || '') };
        const k = m[1].toLowerCase()[0];
        return { align: { l: 'left', c: 'center', r: 'right', j: 'justify' }[k], text: String(text).slice(m[0].length) };
      }
      function storyAlignAttr(a) { return a ? ` al-${a}` : ''; }
      function storyAlignStyle(a) { return a ? ` style="text-align:${a};"` : ''; }
      function storyBlocks(raw) {
        return String(raw || '').replace(/\r/g, '').split(/\n\s*\n/).map(b => b.trim()).filter(Boolean).map(b => {
          const lines = b.split('\n');
          if (lines.every(l => /^>\s?/.test(l))) {
            const t = storyAlignParse(lines.map(l => l.replace(/^>\s?/, '')).join('\n'));
            return { quote: true, text: t.text, align: t.align };
          }
          const t = storyAlignParse(b);
          return { quote: false, text: t.text, align: t.align };
        });
      }
      function storyBodyHTML(raw) {
        return storyBlocks(raw).map((b, i) => b.quote
          ? `<blockquote class="story-q${storyAlignAttr(b.align)}"${storyAlignStyle(b.align)}>${inlineMath(b.text)}</blockquote>`
          : `<p class="story-p${storyAlignAttr(b.align)}${i === 0 && b.text.length >= 140 && /^\p{L}/u.test(b.text) && (!b.align || b.align === 'left' || b.align === 'justify') ? ' story-dc' : ''}"${storyAlignStyle(b.align)}>${inlineMath(b.text)}</p>`).join('');
      }
      function buildStoryHTML(m) {
        if (!storyActive(m)) return '';
        m = _metaForLang(m);
        const th = storyTheme(m.storyTheme);
        const tP = storyAlignParse(String(m.storyTitle || '').trim()), nP = storyAlignParse(String(m.storyNote || '').trim());
        const title = tP.text.trim(), note = nP.text.trim();
        return `<section class="story-card" style="--st-a:${th.a};--st-d:${th.d};--st-t:${th.t};--st-l:${th.l};">
        <span class="story-medal"><i class="fa-solid fa-book-open"></i></span>
        ${title ? `<h2 class="story-title"${storyAlignStyle(tP.align)}>${inlineMath(title)}</h2>` : ''}
        <div class="story-orn" aria-hidden="true"><span></span><i></i><span></span></div>
        <div class="story-body">${storyBodyHTML(m.storyBody)}</div>
        ${note ? `<p class="story-note"${storyAlignStyle(nP.align)}>${inlineMath(note)}</p>` : ''}
      </section>`;
      }
      // trang riêng (dùng khi tắt tổng quan hoặc chọn "Tách sang trang riêng")
      function buildStoryPage(m) {
        return `<article class="print-sheet paper-sheet story-page rounded-3xl border border-stone-200 w-full max-w-[794px] mx-auto px-8 sm:px-12 py-10" style="margin:0 auto;">${buildStoryHTML(m)}</article>`;
      }
      function buildPlainStory(m) {
        if (!storyActive(m)) return '';
        m = _metaForLang(m);
        const tP = storyAlignParse(String(m.storyTitle || '').trim()), nP = storyAlignParse(String(m.storyNote || '').trim());
        const title = tP.text.trim(), note = nP.text.trim();
        const body = storyBlocks(m.storyBody).map(b => b.quote
          ? `<blockquote class="pl-story-q${storyAlignAttr(b.align)}"${storyAlignStyle(b.align)}>${inlineMath(b.text)}</blockquote>`
          : `<p${storyAlignStyle(b.align)}>${inlineMath(b.text)}</p>`).join('');
        return `<div class="pl-story${m.storySeparatePage ? ' pl-story-sep' : ''}">${title ? `<div class="pl-story-title"${storyAlignStyle(tP.align)}>${inlineMath(title)}</div>` : ''}${body}${note ? `<p class="pl-story-note"${storyAlignStyle(nP.align)}>${inlineMath(note)}</p>` : ''}</div>`;
      }
      function drawStoryPreview() {
        const host = document.getElementById('storyPreview');
        if (!host) return;
        const m = settingsMeta();
        const on = storyActive(m);
        host.style.display = on ? 'block' : 'none';
        host.innerHTML = on ? buildStoryHTML(m) : '';
        if (on && window.renderMathInElement) {
          try { renderMathInElement(host, { delimiters: [{ left: '$$', right: '$$', display: true }, { left: '$', right: '$', display: false }], throwOnError: false }); } catch (e) { /* bỏ qua */ }
        }
      }
      function syncStorySettingsUI() {
        const g = id => document.getElementById(id), sm = settingsMeta();
        if (g('story-enabled')) g('story-enabled').checked = !!sm.storyEnabled;
        if (g('story-title')) g('story-title').value = sm.storyTitle || '';
        if (g('story-body')) g('story-body').value = sm.storyBody || '';
        if (g('story-note')) g('story-note').value = sm.storyNote || '';
        if (g('story-sep')) g('story-sep').checked = !!sm.storySeparatePage;
        document.querySelectorAll('#story-themes .story-sw').forEach(b => b.classList.toggle('on', b.dataset.theme === (sm.storyTheme || 'amber')));
        drawStoryPreview();
        if (typeof syncCoverSettingsUI === 'function') syncCoverSettingsUI();
      }


      // ---------- TRANG BÌA giới thiệu kỳ thi ----------
      const coverLinesOf = raw => String(raw || '').replace(/\r/g, '').split('\n').map(x => x.trim()).filter(Boolean);
      function coverTitleLines(m) {
        let L = coverLinesOf(m.coverTitle);
        if (!L.length) L = [m.examHeaderName, m.examHeaderNameSub].map(x => String(x || '').trim()).filter(Boolean).map(trVal);
        return L;
      }
      function coverSubLine(m) {
        const typed = String(m.coverSub || '').trim();
        if (typed) return typed;
        const subj = String(m.examHeaderSubject || '').trim(), day = String(m.examHeaderDay || '').trim();
        const dl = trVal(String(m.examHeaderDayLabel || '').trim()) || T('examDay');
        const a = subj ? `${T('subject')}: ${trVal(subj)}` : '', b = day ? `${dl} (${day})` : '';
        return [a, b].filter(Boolean).join(' — ');
      }
      function coverActive(m) {
        if (!m || !m.coverEnabled) return false;
        return !!(coverTitleLines(m).length || String(m.coverOrg || '').trim() || String(m.coverLogo || '').trim() || String(m.coverNotes || '').trim() || String(m.coverCm || '').trim());
      }
      function storyOnCover(m) { return !!(coverActive(m) && storyActive(m) && m.storyPlacement === 'cover'); }
      function coverListHTML(raw) {
        const items = [];
        coverLinesOf(raw).forEach(l => {
          const isSub = /^[-–—]\s+/.test(l), t = l.replace(/^[-–—]\s+/, '');
          if (isSub && items.length) items[items.length - 1].subs.push(t); else items.push({ t, subs: [] });
        });
        if (!items.length) return '';
        return '<ul>' + items.map(i => `<li>${inlineMath(i.t)}${i.subs.length ? '<ul>' + i.subs.map(x => `<li>${inlineMath(x)}</li>`).join('') + '</ul>' : ''}</li>`).join('') + '</ul>';
      }
      function coverParts(m) {
        const logo = String(m.coverLogo || '').trim();
        const size = Math.max(40, Math.min(600, parseInt(m.coverLogoSize, 10) || 210));
        return {
          cls: m.coverFont === 'app' ? '' : ' cv-cm',
          logo: logo ? `<img src="${esc(logo)}" alt="" style="width:${size}px" onerror="this.style.display='none'">` : '',
          org: String(m.coverOrg || '').trim(),
          title: coverTitleLines(m),
          sub: coverSubLine(m),
          nt: String(m.coverNotesTitle || '').trim(),
          notes: coverListHTML(m.coverNotes),
          ct: String(m.coverCmTitle || '').trim(),
          cm: coverLinesOf(m.coverCm)
        };
      }
      function buildCoverHTML(m) {
        m = _metaForLang(m);
        const c = coverParts(m);
        return `<section class="cover-card${c.cls}">
        ${c.logo ? `<div class="cv-logo">${c.logo}</div>` : ''}
        ${c.org ? `<p class="cv-org">${inlineMath(c.org)}</p>` : ''}
        ${c.title.length ? `<h1 class="cv-title">${c.title.map(t => `<span>${inlineMath(t)}</span>`).join('')}</h1>` : ''}
        ${c.sub ? `<p class="cv-sub">${inlineMath(c.sub)}</p>` : ''}
        ${storyOnCover(m) ? `<div class="cv-story">${buildStoryHTML(m)}</div>` : ''}
        ${c.notes ? `<div class="cv-notes">${c.nt ? `<div class="cv-nt">${inlineMath(c.nt)}</div>` : ''}${c.notes}</div>` : ''}
        ${c.cm.length ? `<div class="cv-cm">${c.ct ? `<div class="cv-ct">${inlineMath(c.ct)}</div>` : ''}${c.cm.map(x => `<p>${inlineMath(x)}</p>`).join('')}</div>` : ''}
      </section>`;
      }
      function buildCoverPage(m) {
        return `<article class="print-sheet paper-sheet cover-page rounded-3xl border border-stone-200 w-full max-w-[794px] mx-auto px-8 sm:px-12 py-10" style="margin:0 auto;">${buildCoverHTML(m)}</article>`;
      }
      function buildPlainCover(m) {
        m = _metaForLang(m);
        const c = coverParts(m);
        const story = storyOnCover(m) ? buildPlainStory(m).replace(' pl-story-sep', '') : '';
        return `<section class="pl-cover${c.cls}">
        ${c.logo ? `<div class="pl-cv-logo">${c.logo}</div>` : ''}
        ${c.org ? `<p class="pl-cv-org">${inlineMath(c.org)}</p>` : ''}
        ${c.title.length ? `<h1 class="pl-cv-title">${c.title.map(t => `<span>${inlineMath(t)}</span>`).join('')}</h1>` : ''}
        ${c.sub ? `<p class="pl-cv-sub">${inlineMath(c.sub)}</p>` : ''}
        ${story}
        ${c.notes ? `${c.nt ? `<div class="pl-cv-nt">${inlineMath(c.nt)}</div>` : ''}<div class="pl-cv-notes">${c.notes}</div>` : ''}
        ${c.cm.length ? `<div class="pl-cv-cm">${c.ct ? `<div class="pl-cv-ct">${inlineMath(c.ct)}</div>` : ''}${c.cm.map(x => `<p>${inlineMath(x)}</p>`).join('')}</div>` : ''}
      </section>`;
      }
      function syncCoverSettingsUI() {
        const g = id => document.getElementById(id), sm = settingsMeta();
        if (!g('cover-enabled')) return;
        g('cover-enabled').checked = !!sm.coverEnabled;
        [['cover-org', 'coverOrg'], ['cover-title', 'coverTitle'], ['cover-sub', 'coverSub'], ['cover-notes-title', 'coverNotesTitle'],
         ['cover-notes', 'coverNotes'], ['cover-cm-title', 'coverCmTitle'], ['cover-cm', 'coverCm']].forEach(([id, k]) => { if (g(id)) g(id).value = sm[k] || ''; });
        const logo = String(sm.coverLogo || '');
        if (g('cover-logo-url')) { g('cover-logo-url').value = /^data:/.test(logo) ? '' : logo; g('cover-logo-url').placeholder = /^data:/.test(logo) ? '(ảnh đã tải lên từ máy)' : 'https://… hoặc bấm Tải ảnh'; }
        if (g('cover-logo-size')) g('cover-logo-size').value = sm.coverLogoSize || 210;
        if (g('cover-font')) g('cover-font').value = sm.coverFont === 'app' ? 'app' : 'cm';
        if (g('story-place')) g('story-place').value = sm.storyPlacement === 'cover' ? 'cover' : 'after';
        const pv = g('cover-logo-prev');
        if (pv) { if (logo) { pv.src = logo; pv.style.display = 'inline-block'; } else { pv.removeAttribute('src'); pv.style.display = 'none'; } }
      }
      function coverLoadLogoFile(file, cb) {
        const fr = new FileReader();
        fr.onload = () => {
          const im = new Image();
          im.onload = () => {
            if (!im.width) { cb(fr.result); return; }
            const sc = Math.min(1, 700 / im.width), c = document.createElement('canvas');
            c.width = Math.round(im.width * sc); c.height = Math.round(im.height * sc);
            c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
            let url; try { url = c.toDataURL('image/png'); } catch (e) { url = fr.result; }
            cb(url);
          };
          im.onerror = () => cb(fr.result);
          im.src = fr.result;
        };
        fr.readAsDataURL(file);
      }
      function bindCoverSettings() {
        const g = id => document.getElementById(id);
        if (!g('cover-enabled')) return;
        const changed = () => { if (!printSettingsTarget) renderPreview(); scheduleAutosave(); };
        const bind = (id, key) => { const el = g(id); if (el) el.addEventListener('input', () => { settingsMeta()[key] = el.value; changed(); }); };
        [['cover-org', 'coverOrg'], ['cover-title', 'coverTitle'], ['cover-sub', 'coverSub'], ['cover-notes-title', 'coverNotesTitle'],
         ['cover-notes', 'coverNotes'], ['cover-cm-title', 'coverCmTitle'], ['cover-cm', 'coverCm']].forEach(([id, k]) => bind(id, k));
        g('cover-enabled').addEventListener('change', () => { settingsMeta().coverEnabled = g('cover-enabled').checked; changed(); });
        g('cover-font').addEventListener('change', () => { settingsMeta().coverFont = g('cover-font').value; changed(); });
        g('story-place').addEventListener('change', () => { settingsMeta().storyPlacement = g('story-place').value; changed(); });
        g('cover-logo-size').addEventListener('input', () => { settingsMeta().coverLogoSize = Math.max(40, Math.min(600, parseInt(g('cover-logo-size').value, 10) || 210)); changed(); });
        g('cover-logo-url').addEventListener('input', () => { settingsMeta().coverLogo = g('cover-logo-url').value.trim(); syncCoverSettingsUI(); changed(); });
        g('cover-logo-pick').addEventListener('click', () => g('cover-logo-file').click());
        g('cover-logo-clear').addEventListener('click', () => { settingsMeta().coverLogo = ''; syncCoverSettingsUI(); changed(); });
        g('cover-logo-file').addEventListener('change', () => {
          const f = g('cover-logo-file').files && g('cover-logo-file').files[0];
          if (!f) return;
          coverLoadLogoFile(f, url => { settingsMeta().coverLogo = url; g('cover-logo-file').value = ''; syncCoverSettingsUI(); changed(); });
        });
        syncCoverSettingsUI();
      }
      // tuỳ chọn cột Thời gian / Bộ nhớ trong bảng Tổng quan của đề thuần văn bản
      // ---------- cỡ chữ từng phần của đề thuần văn bản (đơn vị %, 100 = mặc định) ----------
      const PLAIN_FS_KEY = 'techai_plain_fs_v1';
      const PLAIN_FS_GROUPS = [
        ['body', 'Nội dung chung (mô tả, yêu cầu…)'], ['head', 'Tiêu đề từng bài'], ['ovtitle', 'Tổng quan: tiêu đề "Tổng quan đề thi"'],
        ['ovtable', 'Tổng quan: bảng (số, tên bài, tệp…)'], ['note', 'Tổng quan: ghi chú dưới bảng'],
        ['subtask', 'Bảng Subtask / Ràng buộc'], ['table', 'Bảng Ví dụ & bảng thông tin đầu bài'],
        ['explain', 'Giải thích test mẫu'], ['mono', 'Code, tên tệp, ô test mẫu'],
        ['header', 'Đầu đề thi (khung trên cùng)'], ['cover', 'Trang bìa'], ['story', 'Cốt truyện']
      ];
      function getPlainFs() {
        let o = {}; try { o = JSON.parse(localStorage.getItem(PLAIN_FS_KEY) || '{}') || {}; } catch (e) { o = {}; }
        const r = {}; PLAIN_FS_GROUPS.forEach(([k]) => {
          const v = parseFloat(o[k]);
          r[k] = (v >= 40 && v <= 300) ? v : 100;
        });
        return r;
      }
      function setPlainFs(o) { try { localStorage.setItem(PLAIN_FS_KEY, JSON.stringify(o)); } catch (e) { /* bỏ qua */ } }
      function applyPlainFs() {
        const f = getPlainFs(), out = [];
        const px = (k, base, extra) => `calc(${base}px * ${f[k] / 100}${extra ? ' * ' + extra / 100 : ''})`;
        const R = (sel, k, base, extra) => { if (f[k] !== 100 || (extra && extra !== 100)) out.push(`.plain-doc ${sel}{font-size:${px(k, base, extra)}!important}`); };
        if (f.body !== 100) out.push(`.plain-doc{font-size:${px('body', 14.5)}!important}`);
        R('.pl-head', 'head', 24); R('.pl-head .pl-pts', 'head', 15); R('.pl-ov-title', 'ovtitle', 30);
        R('table.pl-ov', 'ovtable', 13.3); R('.pl-ov td.pl-mono', 'ovtable', 12);
        R('table.pl-sub', 'subtask', 13.3); R('ul.pl-gcons li', 'subtask', 14.5);
        R('table.pl-sample', 'table', 13.3); R('table.pl-info', 'table', 13.3);
        R('.pl-sample th.pl-th-text', 'explain', 13.3); R('.pl-sample td.pl-expcell', 'explain', 14);
        if (f.explain !== 100 || f.body !== 100) out.push(`.plain-doc .pl-exp{font-size:${px('explain', 14.5, f.body)}!important}`);
        R('pre', 'mono', 12.8); R('.pl-sample th', 'mono', 12);
        R('.pl-note-small', 'note', 12.5);
        R('.pl-header .pl-b', 'header', 17.5); R('.pl-header p', 'header', 15.5); R('.pl-header .pl-small', 'header', 14); R('.pl-header .pl-sub', 'header', 14);
        R('.pl-cover .pl-cv-org', 'cover', 19); R('.pl-cover .pl-cv-title', 'cover', 27); R('.pl-cover .pl-cv-sub', 'cover', 15.5);
        R('.pl-cover .pl-cv-nt', 'cover', 16); R('.pl-cover .pl-cv-ct', 'cover', 16); R('.pl-cover .pl-cv-notes', 'cover', 14.6); R('.pl-cover .pl-cv-cm p', 'cover', 15);
        R('.pl-story .pl-story-title', 'story', 19); R('.pl-story .pl-story-note', 'story', 12.5);
        if (f.story !== 100) out.push(`.plain-doc .pl-story p:not(.pl-story-note){font-size:${px('story', 14.5, f.body)}!important}`);
        let st = document.getElementById('plainFsStyle');
        if (!st) { st = document.createElement('style'); st.id = 'plainFsStyle'; document.head.appendChild(st); }
        st.textContent = out.join('\n');
      }
      applyPlainFs();
      document.addEventListener('input', e => {
        const t = e.target;
        if (!t || !t.classList || !(t.classList.contains('pl-fs') || t.classList.contains('pl-all'))) return;
        const v = Math.max(40, Math.min(300, parseFloat(t.value) || 100));
        if (t.classList.contains('pl-all')) {
          const f = {};
          PLAIN_FS_GROUPS.forEach(([k]) => { f[k] = v; });
          setPlainFs(f); applyPlainFs();
          document.querySelectorAll('.pl-all').forEach(i => { if (i !== t) i.value = v; });
          PLAIN_FS_GROUPS.forEach(([k]) => {
            document.querySelectorAll('.pl-fs[data-k="' + k + '"]').forEach(i => { i.value = f[k]; });
          });
          syncHlines();
          return;
        }
        const f = getPlainFs(); f[t.dataset.k] = v;
        setPlainFs(f); applyPlainFs();
        document.querySelectorAll('.pl-fs[data-k="' + t.dataset.k + '"]').forEach(i => { if (i !== t) i.value = f[t.dataset.k]; });
        syncHlines();
      });
      document.addEventListener('click', e => {
        const b = e.target && e.target.closest && e.target.closest('[data-plfsreset]');
        if (!b) return;
        setPlainFs({}); applyPlainFs();
        const def = getPlainFs();
        document.querySelectorAll('.pl-all').forEach(i => { i.value = 100; });
        PLAIN_FS_GROUPS.forEach(([k]) => {
          document.querySelectorAll('.pl-fs[data-k="' + k + '"]').forEach(i => { i.value = def[k]; });
        });
        syncHlines();
      });
      // ---------- kích cỡ từng phần của BẢN IN MÀU (đơn vị %; mặc định 80 = thu nhỏ còn 80% so với trước, 100 = cỡ cũ) ----------
      // Mỗi phần được phóng/thu bằng CSS `zoom` trên đúng khối của nó (chữ, khoảng cách, icon, ảnh… co giãn cùng nhau),
      // áp dụng cho cả khung xem trước lẫn khi in (in 1 bài / in gộp đều dùng chung bản sao của tờ đề).
      const COLOR_FS_KEY = 'techai_color_fs_v1';
      const COLOR_FS_DEFAULT = 80;
      const COLOR_FS_GROUPS = [
        ['header', 'Đầu đề thi (khung trên cùng)', '.exam-header'],
        ['ident', 'Logo CLB & Mã bài', '[data-cfs="ident"]'],
        ['title', 'Tên bài', '[data-cfs="title"]'],
        ['info', 'Khung Tệp / Thời gian / Bộ nhớ', '.doc-info-box'],
        ['desc', 'Mô tả bài toán', '[data-cfs="desc"]'],
        ['req', 'Yêu cầu', '[data-cfs="req"]'],
        ['io', 'Input / Output (dữ liệu vào – ra)', '[data-cfs="io"]'],
        ['gcons', 'Ràng buộc chung', '[data-cfs="gcons"]'],
        ['sub', 'Ràng buộc (Subtask)', '[data-cfs="sub"]'],
        ['score', 'Bảng chấm điểm', '[data-cfs="score"]'],
        ['samples', 'Input / Output mẫu', '[data-cfs="samples"]'],
        ['note', 'Ghi chú', '[data-cfs="note"]'],
        ['solution', 'Hướng dẫn giải & Code mẫu', '[data-cfs="solution"]'],
        ['cover', 'Trang bìa', '.cover-card'],
        ['ov', 'Trang tổng quan (bảng)', '.ov-wrap']
      ];
      function getColorFs() {
        let o = {}; try { o = JSON.parse(localStorage.getItem(COLOR_FS_KEY) || '{}') || {}; } catch (e) { o = {}; }
        const r = {}; COLOR_FS_GROUPS.forEach(([k]) => { const v = parseFloat(o[k]); r[k] = (v >= 40 && v <= 200) ? v : COLOR_FS_DEFAULT; });
        return r;
      }
      function setColorFs(o) { try { localStorage.setItem(COLOR_FS_KEY, JSON.stringify(o)); } catch (e) { /* bỏ qua */ } }
      function applyColorFs() {
        const f = getColorFs(), out = [];
        COLOR_FS_GROUPS.forEach(([k, , sel]) => { if (f[k] !== 100) out.push(`.print-sheet ${sel}{zoom:${(f[k] / 100).toFixed(3)}}`); });
        let st = document.getElementById('colorFsStyle');
        if (!st) { st = document.createElement('style'); st.id = 'colorFsStyle'; document.head.appendChild(st); }
        st.textContent = out.join('\n');
      }
      applyColorFs();
      document.addEventListener('input', e => {
        const t = e.target;
        if (!t || !t.classList || !(t.classList.contains('cl-fs') || t.classList.contains('cl-all'))) return;
        const v = Math.max(40, Math.min(200, parseFloat(t.value) || COLOR_FS_DEFAULT));
        const f = getColorFs();
        if (t.classList.contains('cl-all')) {
          COLOR_FS_GROUPS.forEach(([k]) => { f[k] = v; });
          document.querySelectorAll('.cl-fs, .cl-all').forEach(i => { if (i !== t) i.value = v; });
        } else {
          f[t.dataset.k] = v;
          document.querySelectorAll('.cl-fs[data-k="' + t.dataset.k + '"]').forEach(i => { if (i !== t) i.value = v; });
        }
        setColorFs(f); applyColorFs();
      });
      document.addEventListener('click', e => {
        const b = e.target && e.target.closest && e.target.closest('[data-clfsreset]');
        if (!b) return;
        const v = parseFloat(b.getAttribute('data-clfsreset')) || COLOR_FS_DEFAULT;
        const f = {}; COLOR_FS_GROUPS.forEach(([k]) => { f[k] = v; });
        setColorFs(f); applyColorFs();
        document.querySelectorAll('.cl-fs, .cl-all').forEach(i => { i.value = v; });
      });
      // ---------- thanh kéo "1 nét ngang": cập nhật phần đã kéo (biến --pf = 0…1) ----------
      function syncHlines(root) {
        (root || document).querySelectorAll('input.hline').forEach(el => {
          const mn = parseFloat(el.min) || 0, mx = parseFloat(el.max) || 100, v = parseFloat(el.value);
          const p = (mx > mn && isFinite(v)) ? Math.min(1, Math.max(0, (v - mn) / (mx - mn))) : 0;
          el.style.setProperty('--pf', p.toFixed(4));
        });
      }
      window.syncHlines = syncHlines;
      document.addEventListener('input', e => {
        const t = e.target;
        if (t && t.tagName === 'INPUT' && (t.type === 'range' || t.type === 'number')) requestAnimationFrame(() => syncHlines());
      }, true);
      document.addEventListener('click', e => {
        if (e.target && e.target.closest && e.target.closest('[data-plfsreset],[data-clfsreset],[data-act="psreset"],[data-preset]')) requestAnimationFrame(() => syncHlines());
      });
      syncHlines();
      const PLAIN_FONT_KEY = 'techai_plain_font_v2';
      function getPlainFontCm() { try { return localStorage.getItem(PLAIN_FONT_KEY) === '1'; } catch (e) { return false; } }
      function setPlainFontCm(v) { try { localStorage.setItem(PLAIN_FONT_KEY, v ? '1' : '0'); } catch (e) { /* bỏ qua */ } }
      // "Tô màu code" khi in/xem đề thuần văn bản (mặc định BẬT) — lưu chung trong examBuilder_dockopts_v1.codeColor
      function getPlainCodeColor() {
        try { const o = JSON.parse(localStorage.getItem('examBuilder_dockopts_v1') || '{}') || {}; return o.codeColor !== false; } catch (e) { return true; }
      }
      const PLAIN_OV_KEY = 'techai_plain_ov_v1';
      function getPlainOvOpts() {
        let o = {}; try { o = JSON.parse(localStorage.getItem(PLAIN_OV_KEY) || '{}') || {}; } catch (e) { o = {}; }
        return { time: !!o.time, mem: !!o.mem };
      }
      function setPlainOvOpts(o) { try { localStorage.setItem(PLAIN_OV_KEY, JSON.stringify({ time: !!o.time, mem: !!o.mem })); } catch (e) { /* bỏ qua */ } }

      // ---------- print all problems combined into one document ----------
      function buildOverviewHTML(items, ovMeta) {
        // items: [{ fi, pi }] — các bài sẽ in (có thể thuộc nhiều thư mục), đúng thứ tự in; ovMeta: examMeta của thư mục "nguồn" (đầu đề + ghi chú chung)
        ovMeta = _metaForLang(ovMeta);
        const first = items[0];
        const firstMeta = ((folders[first.fi].problems[first.pi].state) || {}).meta || {};
        const ovOrg = trVal(firstMeta['f-org'] || 'PokéLab Studio');
        const ovOrgSub = trVal((firstMeta['f-org-sub'] !== undefined ? firstMeta['f-org-sub'] : 'Created with love by Ceoworldmaster').trim());
        const rows = items.map(({ fi, pi }, k) => {
          const p = folders[fi].problems[pi];
          const st = p.state || {};
          const meta = st.meta || {};
          const title = _trProbTitle(p);
          const fileRaw = (meta['f-file'] || '').trim();
          const base = (fileRaw.split('.')[0] || fileRaw || '—').trim() || '—';
          const timeRaw = (meta['f-time'] || '').trim();
          const timeMatch = timeRaw.match(/(\d+(?:[.,]\d+)?)/);
          const time = timeMatch ? `${timeMatch[1].replace(',', '.')}s` : (timeRaw || '—');
          const mem = meta['f-mem'] || '—';
          const progFile = fileRaw || '—';
          // Xử lý công thức inline trong tiêu đề
          const processedTitle = inlineMath(title);
          return `<tr>
        <td><span class="ov-idx-badge">${k + 1}</span></td>
        <td class="ov-title-cell">${processedTitle}</td>
        <td class="ov-file-cell"><span class="ov-file-ext ov-file-prog">${wbrBeforeExt(progFile)}</span></td>
        <td class="ov-file-cell"><span class="ov-file-ext ov-file-in">${isStd() ? 'stdin' : esc(base) + '<wbr><span class="ov-file-ext-suffix">.INP</span>'}</span></td>
        <td class="ov-file-cell"><span class="ov-file-ext ov-file-out">${isStd() ? 'stdout' : esc(base) + '<wbr><span class="ov-file-ext-suffix">.OUT</span>'}</span></td>
        <td class="ov-meta-cell ov-time-cell">${esc(time)}</td>
        <td class="ov-meta-cell">${esc(mem)}</td>
      </tr>`;
        }).join('');
        const notesLines = (ovMeta.overviewNotes || '').split('\n').map(l => l.trim()).filter(Boolean);
        const notesHTML = notesLines.length ? `
      <div class="callout-note mt-6">
        <div class="flex items-center gap-2 mb-2">
          <i class="fa-solid fa-circle-info" style="color:var(--amber-deep);"></i>
          <p class="font-extrabold text-sm" style="color:var(--amber-deep);">${T('generalNotes')}</p>
        </div>
        <ul class="ov-notes-list">${notesLines.map(l => {
          if (l.includes(' ||BI_EN|| ')) {
            const [vi, en] = l.split(' ||BI_EN|| ');
            return `<li>${inlineMath(vi)}<br><span style="font-style:italic;color:#475569;font-size:.92em">[EN] ${inlineMath(en)}</span></li>`;
          }
          return `<li>${inlineMath(l)}</li>`;
        }).join('')}</ul>
      </div>` : '';
        return `<article class="print-sheet paper-sheet rounded-3xl border border-stone-200 w-full max-w-[794px] mx-auto px-8 sm:px-12 py-9" style="margin:0 auto;">

      <!-- HEADER: official exam letterhead (đồng bộ với trang đề bài) -->
      <div class="exam-header pb-3 mb-3">
        <div class="exam-header-grid">
          <div class="exam-header-col exam-header-col-left">
            <p class="exam-header-line">${esc(trVal(ovMeta.examHeaderOrg || ''))}</p>
            <p class="exam-header-line-sub">${esc(trVal(ovMeta.examHeaderOrgSub || ''))}</p>
            <p class="exam-header-examtype-box" style="color:${esc(ovMeta.examHeaderTypeColor || '#ff0000')}; border-color:${esc(ovMeta.examHeaderTypeColor || '#ff0000')};">${esc(trVal(ovMeta.examHeaderType || ''))}</p>
            ${stampHTML(ovMeta)}
          </div>
          <div class="exam-header-col exam-header-col-right">
            <p class="exam-header-title-line">${esc(trVal(ovMeta.examHeaderName || ''))}</p>
            <p class="exam-header-title-line">${esc(trVal(ovMeta.examHeaderNameSub || ''))}</p>
            <div class="exam-header-details">
              <p><span class="exam-header-label">${T('subject')}:</span> <b>${esc(trVal(ovMeta.examHeaderSubject || ''))}</b></p>
              <p><span class="exam-header-label">${T('time')}:</span> <b>${esc(trVal(ovMeta.examHeaderDuration || ''))}</b> <i>(${esc(trVal(ovMeta.examHeaderDurationNote || ''))})</i></p>
              <p>${esc(trVal(ovMeta.examHeaderDayLabel || '') || T('examDay'))}: <b>${esc(ovMeta.examHeaderDay || '')}</b></p>
              <p class="exam-header-pages"><i>${T('examPages', esc(ovMeta.examHeaderPages || ''), String(items.length).padStart(2, '0'), parseInt(ovMeta.examHeaderPages, 10), items.length)}</i></p>
            </div>
          </div>
        </div>
      </div>

      <!-- sub-row: club identity -->
      <div class="flex items-center justify-between gap-4 pb-4 mb-5 border-b-2" style="border-color:var(--amber-pale);">
        <div class="flex items-center gap-2">
          <div class="w-12 h-12 shrink-0 ov-logo-slot"></div>
          <div>
            <p class="text-[12px] font-bold tracking-wide" style="color:var(--teal); font-family:'Coiny', 'Fira Sans', sans-serif; font-weight:400;">${esc(ovOrg)}</p>
            ${ovOrgSub ? `<p class="text-[10.5px] text-stone-400 mt-0.5" style="font-family:'Tinos', 'Times New Roman', serif;">${esc(ovOrgSub)}</p>` : ''}
          </div>
        </div>
        <div class="text-right shrink-0">
          <p class="text-[9px] font-bold uppercase tracking-wider" style="color:var(--amber-deep);">${T('problemCount')}</p>
          <p class="font-mono font-extrabold text-base mt-0.5 px-2.5 py-1.5 rounded-lg ov-badge-count">${T('nProblems', items.length)}</p>
        </div>
      </div>

      <h1 class="text-[18px] sm:text-[22px] font-black leading-tight tracking-tight mb-5" style="font-family:var(--font-title, 'Playfair Display', serif); font-weight:900; color:#0F172A;">${T('overviewTitle')}</h1>

      <div class="ov-wrap">
        <table class="ov-table">
          <colgroup>
            <col style="width:6%;"><col style="width:25%;"><col style="width:16%;">
            <col style="width:15%;"><col style="width:15%;"><col style="width:9%;"><col style="width:14%;">
          </colgroup>
          <thead><tr>
            <th>#</th><th>Title</th><th>Program file</th><th>INPUT</th>
            <th>OUTPUT</th><th>Time</th><th>Memory</th>
          </tr></thead>
          <tbody>${rows}</tbody>
        </table>
      </div>
      ${notesHTML}
      ${(ovMeta.storySeparatePage || storyOnCover(ovMeta)) ? '' : buildStoryHTML(ovMeta)}

      <!-- FOOTER: số thứ tự bài (khi in gộp) -->
      <div class="mt-10 pt-4 border-t border-stone-100 text-[10.5px] text-stone-400 text-center">
        <span class="footer-page-count"></span>
      </div>

    </article>`;
      }


      // ---------- Tổng quan đề thi TỰ DO: nhập tay tên bài / mã bài / thời gian / bộ nhớ / điểm ----------
      // Tệp INPUT/OUTPUT tự sinh theo mã bài: [MÃ BÀI].INP / [MÃ BÀI].OUT
      const FREE_OV_KEY = 'techai_free_overview_v1';
      function freeOvDefaults() {
        return {
          title: 'Tổng quan đề thi',
          org: ($('f-org') && $('f-org').value) || '',
          orgSub: '',
          rows: [{ name: '', code: '', time: '1 giây', mem: '256 MB', score: '' }]
        };
      }
      function loadFreeOv() {
        const d = freeOvDefaults();
        try {
          const raw = localStorage.getItem(FREE_OV_KEY);
          if (!raw) return d;
          const o = JSON.parse(raw);
          if (!o || !Array.isArray(o.rows) || !o.rows.length) return d;
          return {
            title: typeof o.title === 'string' ? o.title : d.title,
            org: typeof o.org === 'string' ? o.org : d.org,
            orgSub: typeof o.orgSub === 'string' ? o.orgSub : '',
            rows: o.rows.map(r => ({
              name: String(r.name || ''), code: String(r.code || ''), time: String(r.time || ''),
              mem: String(r.mem || ''), score: String(r.score || '')
            }))
          };
        } catch (e) { return d; }
      }
      function saveFreeOv(data) {
        try { localStorage.setItem(FREE_OV_KEY, JSON.stringify(data)); } catch (e) { /* bỏ qua */ }
      }
      function parseScore(v) {
        const t = String(v || '').trim().replace(',', '.');
        if (!t || !/^-?\d+(\.\d+)?$/.test(t)) return null;
        return parseFloat(t);
      }
      function fmtScore(n) { return (Math.round(n * 1000) / 1000).toString().replace('.', ','); }
      function freeOvTotal(rows) {
        let sum = 0, any = false;
        rows.forEach(r => { const n = parseScore(r.score); if (n !== null) { sum += n; any = true; } });
        return any ? sum : null;
      }

      function buildFreeOverviewHTML(data, ovMeta) {
        ovMeta = ovMeta || settingsMeta() || {};
        const rows = data.rows.filter(r => (r.name || r.code || r.time || r.mem || r.score).toString().trim());
        const n = rows.length;
        const total = freeOvTotal(rows);
        const body = rows.map((r, k) => {
          const code = (r.code || '').trim();
          const inp = isStd() ? 'stdin' : (code ? `${esc(code)}<wbr><span class="ov-file-ext-suffix">.INP</span>` : '—');
          const out = isStd() ? 'stdout' : (code ? `${esc(code)}<wbr><span class="ov-file-ext-suffix">.OUT</span>` : '—');
          const sc = parseScore(r.score);
          return `<tr>
        <td><span class="ov-idx-badge">${k + 1}</span></td>
        <td class="ov-title-cell">${inlineMath(r.name || '')}</td>
        <td class="ov-file-cell"><span class="ov-file-ext ov-file-prog">${code ? esc(code) : '—'}</span></td>
        <td class="ov-file-cell"><span class="ov-file-ext ov-file-in">${inp}</span></td>
        <td class="ov-file-cell"><span class="ov-file-ext ov-file-out">${out}</span></td>
        <td class="ov-meta-cell ov-time-cell">${esc(trVal((r.time || '').trim()) || '—')}</td>
        <td class="ov-meta-cell">${esc((r.mem || '').trim() || '—')}</td>
        <td class="ov-score-cell">${sc !== null ? fmtScore(sc) : esc((r.score || '').trim() || '—')}</td>
      </tr>`;
        }).join('');
        const totalRow = total !== null
          ? `<tfoot><tr class="ov-total-row"><td colspan="7" style="text-align:right;">TOTAL</td><td class="ov-score-cell" style="color:inherit;">${fmtScore(total)}</td></tr></tfoot>` : '';
        const typeColor = esc(ovMeta.examHeaderTypeColor || '#ff0000');
        const headerHTML = ovMeta.examHeaderEnabled ? `
      <div class="exam-header pb-3 mb-3" style="display:block;">
        <div class="exam-header-grid">
          <div class="exam-header-col exam-header-col-left">
            <p class="exam-header-line">${esc(trVal(ovMeta.examHeaderOrg || ''))}</p>
            <p class="exam-header-line-sub">${esc(trVal(ovMeta.examHeaderOrgSub || ''))}</p>
            <p class="exam-header-examtype-box" style="color:${typeColor}; border-color:${typeColor};">${esc(trVal(ovMeta.examHeaderType || ''))}</p>
            ${stampHTML(ovMeta)}
          </div>
          <div class="exam-header-col exam-header-col-right">
            <p class="exam-header-title-line">${esc(trVal(ovMeta.examHeaderName || ''))}</p>
            <p class="exam-header-title-line">${esc(trVal(ovMeta.examHeaderNameSub || ''))}</p>
            <div class="exam-header-details">
              <p><span class="exam-header-label">${T('subject')}:</span> <b>${esc(trVal(ovMeta.examHeaderSubject || ''))}</b></p>
              <p><span class="exam-header-label">${T('time')}:</span> <b>${esc(trVal(ovMeta.examHeaderDuration || ''))}</b> <i>(${esc(trVal(ovMeta.examHeaderDurationNote || ''))})</i></p>
              <p>${esc(trVal(ovMeta.examHeaderDayLabel || '') || T('examDay'))}: <b>${esc(ovMeta.examHeaderDay || '')}</b></p>
              <p class="exam-header-pages"><i>${T('examPages', esc(ovMeta.examHeaderPages || ''), String(n).padStart(2, '0'), parseInt(ovMeta.examHeaderPages, 10), n)}</i></p>
            </div>
          </div>
        </div>
      </div>` : '';
        const orgSub = (data.orgSub || '').trim();
        const notesLines = (ovMeta.overviewNotes || '').split('\n').map(l => l.trim()).filter(Boolean);
        const notesHTML = notesLines.length ? `
      <div class="callout-note mt-6">
        <div class="flex items-center gap-2 mb-2">
          <i class="fa-solid fa-circle-info" style="color:var(--amber-deep);"></i>
          <p class="font-extrabold text-sm" style="color:var(--amber-deep);">${T('generalNotes')}</p>
        </div>
        <ul class="ov-notes-list">${notesLines.map(l => {
          if (l.includes(' ||BI_EN|| ')) {
            const [vi, en] = l.split(' ||BI_EN|| ');
            return `<li>${inlineMath(vi)}<br><span style="font-style:italic;color:#475569;font-size:.92em">[EN] ${inlineMath(en)}</span></li>`;
          }
          return `<li>${inlineMath(l)}</li>`;
        }).join('')}</ul>
      </div>` : '';
        return `<article class="print-sheet paper-sheet rounded-3xl border border-stone-200 w-full max-w-[794px] mx-auto px-8 sm:px-12 py-9" style="margin:0 auto;">
      ${headerHTML}
      <div class="flex items-center justify-between gap-4 pb-4 mb-5 border-b-2" style="border-color:var(--amber-pale);">
        <div class="flex items-center gap-2">
          <div class="w-12 h-12 shrink-0 ov-logo-slot"></div>
          <div>
            <p class="text-[12px] font-bold tracking-wide" style="color:var(--teal); font-family:'Coiny', 'Fira Sans', sans-serif; font-weight:400;">${esc(trVal(data.org || ''))}</p>
            ${orgSub ? `<p class="text-[10.5px] text-stone-400 mt-0.5" style="font-family:'Tinos', 'Times New Roman', serif;">${esc(orgSub)}</p>` : ''}
          </div>
        </div>
        <div class="text-right shrink-0">
          <p class="text-[9px] font-bold uppercase tracking-wider" style="color:var(--amber-deep);">${T('problemCount')}</p>
          <p class="font-mono font-extrabold text-base mt-0.5 px-2.5 py-1.5 rounded-lg ov-badge-count">${T('nProblems', n)}</p>
        </div>
      </div>
      <h1 class="text-[18px] sm:text-[22px] font-black leading-tight tracking-tight mb-5" style="font-family:var(--font-title, 'Playfair Display', serif); font-weight:900; color:#0F172A;">${esc(trVal(data.title || '') || T('overviewTitle'))}</h1>
      <div class="ov-wrap">
        <table class="ov-table">
          <colgroup>
            <col style="width:5%;"><col style="width:23%;"><col style="width:12%;"><col style="width:14%;">
            <col style="width:14%;"><col style="width:10%;"><col style="width:11%;"><col style="width:11%;">
          </colgroup>
          <thead><tr>
            <th>#</th><th>TITLE</th><th>PROGRAM FILE</th><th>INPUT</th><th>OUTPUT</th><th>TIME</th><th>MEMORY</th><th>SCORE</th>
          </tr></thead>
          <tbody>${body}</tbody>
          ${totalRow}
        </table>
      </div>
      ${notesHTML}
    </article>`;
      }

      function openFreeOverviewDialog() {
        const data = loadFreeOv();
        const overlay = document.createElement('div');
        overlay.className = 'pokewin-overlay';
        overlay.innerHTML = `
        <div class="pasel-box fov-box" role="dialog" aria-modal="true">
          <div class="pasel-head">
            <div class="pasel-title"><span class="pokewin-ball"></span>Tổng quan đề thi tự do</div>
            <p class="pasel-sub">Nhập từng bài: tên bài, <b>mã bài</b> (tệp <code>MÃ.INP</code> / <code>MÃ.OUT</code> tự sinh theo mã), thời gian, bộ nhớ, điểm. Dữ liệu được lưu lại cho lần sau.</p>
          </div>
          <div class="pasel-body">
            <div class="fov-top">
              <div><label class="fov-lbl">Tiêu đề trang</label><input class="fov-in" data-f="title"></div>
              <div><label class="fov-lbl">Đơn vị / kỳ thi</label><input class="fov-in" data-f="org"></div>
              <div><label class="fov-lbl">Dòng phụ (không bắt buộc)</label><input class="fov-in" data-f="orgSub"></div>
            </div>
            <div class="fov-grid fov-head"><span>#</span><span>Tên bài</span><span>Mã bài</span><span>Thời gian</span><span>Bộ nhớ</span><span>Điểm</span><span></span></div>
            <div class="fov-rows"></div>
            <button type="button" class="chip-btn fov-add" data-act="add">+ Thêm bài</button>
            <div class="fov-total"></div>
            <div class="pasel-settings">
              <div class="pasel-settings-title">⚙️ Đầu đề &amp; ghi chú của trang tổng quan</div>
              <div class="pasel-src">
                <label>Lấy theo thư mục:</label>
                <select class="pasel-src-select"></select>
              </div>
              <details class="pasel-det">
                <summary><span>📋 Tiêu đề đầu đề thi (Quốc gia / Bộ GD-ĐT)</span><em class="pasel-det-state" data-for="hdr"></em></summary>
                <div class="pasel-det-body" data-slot="hdr"></div>
              </details>
              <details class="pasel-det" open>
                <summary><span>📝 Ghi chú chung</span></summary>
                <div class="pasel-det-body" data-slot="ov"></div>
              </details>
            </div>
          </div>
          <div class="pasel-foot">
            <div class="pokewin-footer" style="margin-top:0;">
              <button type="button" class="pokewin-btn pokewin-btn-ghost" data-act="cancel">Đóng</button>
              <button type="button" class="pokewin-btn pokewin-btn-primary" data-act="ok">In / Xuất PDF</button>
            </div>
          </div>
        </div>`;
        const rowsEl = overlay.querySelector('.fov-rows');
        const totalEl = overlay.querySelector('.fov-total');

        // ---- mượn 2 hộp cài đặt có sẵn (Đầu đề + Ghi chú chung) từ "kho", trả lại khi đóng ----
        const stash = document.getElementById('printSettingsStash');
        const ovBox = document.getElementById('ovSettingsBox');
        const hdrBox = document.getElementById('examHeaderSettingsBox');
        const ovToggleLabel = ovBox.querySelector('label.flex'); // ô "Kèm trang tổng quan..." chỉ dành cho in gộp
        if (ovToggleLabel) ovToggleLabel.style.display = 'none';
        overlay.querySelector('[data-slot="ov"]').appendChild(ovBox);
        overlay.querySelector('[data-slot="hdr"]').appendChild(hdrBox);
        const srcSel = overlay.querySelector('.pasel-src-select');
        folders.forEach((f, i) => {
          const o = document.createElement('option');
          o.value = String(i); o.textContent = f.name; srcSel.appendChild(o);
        });
        if (folders.length < 2) overlay.querySelector('.pasel-src').style.display = 'none';
        let srcIdx = activeFolderIdx;
        function refreshHdrState() {
          const h = document.getElementById('f-header-enabled');
          const tag = overlay.querySelector('[data-for="hdr"]');
          const on = !!(h && h.checked);
          tag.textContent = on ? '● Bật' : '○ Tắt';
          tag.classList.toggle('on', on);
        }
        function setSource(i) {
          srcIdx = i; srcSel.value = String(i);
          if (!folders[i].examMeta) folders[i].examMeta = defaultExamMeta();
          printSettingsTarget = folders[i].examMeta;
          syncExamHeaderSettingsUI();
          syncOverviewSettingsUI();
          refreshHdrState();
        }
        srcSel.addEventListener('change', () => setSource(+srcSel.value));
        hdrBox.addEventListener('change', refreshHdrState);
        setSource(activeFolderIdx);

        overlay.querySelectorAll('[data-f]').forEach(el => {
          const f = el.dataset.f;
          if (el.type === 'checkbox') el.checked = !!data[f]; else el.value = data[f] || '';
          el.addEventListener('input', () => { data[f] = el.type === 'checkbox' ? el.checked : el.value; saveFreeOv(data); });
          el.addEventListener('change', () => { data[f] = el.type === 'checkbox' ? el.checked : el.value; saveFreeOv(data); });
        });

        function autoText(code) {
          const c = (code || '').trim();
          return c ? `${esc(c)}.INP<br>${esc(c)}.OUT` : 'INP/OUT tự sinh theo mã';
        }
        function updateTotal() {
          const t = freeOvTotal(data.rows);
          totalEl.textContent = t === null ? '' : 'Tổng điểm: ' + fmtScore(t);
        }
        function renderRows() {
          rowsEl.innerHTML = '';
          data.rows.forEach((r, i) => {
            const row = document.createElement('div');
            row.className = 'fov-grid fov-row';
            row.innerHTML = `
              <span class="fov-idx">${i + 1}</span>
              <input class="fov-in" data-k="name" placeholder="Tên bài" value="${esc(r.name).replace(/"/g, '&quot;')}">
              <div><input class="fov-in" data-k="code" placeholder="VD: PKL01" value="${esc(r.code).replace(/"/g, '&quot;')}"><div class="fov-auto">${autoText(r.code)}</div></div>
              <input class="fov-in" data-k="time" placeholder="1 giây" value="${esc(r.time).replace(/"/g, '&quot;')}">
              <input class="fov-in" data-k="mem" placeholder="256 MB" value="${esc(r.mem).replace(/"/g, '&quot;')}">
              <input class="fov-in" data-k="score" placeholder="điểm" value="${esc(r.score).replace(/"/g, '&quot;')}">
              <button type="button" class="fov-del" title="Xoá bài này">×</button>`;
            row.querySelectorAll('[data-k]').forEach(inp => {
              inp.addEventListener('input', () => {
                r[inp.dataset.k] = inp.value;
                if (inp.dataset.k === 'code') row.querySelector('.fov-auto').innerHTML = autoText(inp.value);
                if (inp.dataset.k === 'score') updateTotal();
                saveFreeOv(data);
              });
            });
            row.querySelector('.fov-del').addEventListener('click', () => {
              data.rows.splice(i, 1);
              if (!data.rows.length) data.rows.push({ name: '', code: '', time: '1 giây', mem: '256 MB', score: '' });
              saveFreeOv(data); renderRows();
            });
            rowsEl.appendChild(row);
          });
          updateTotal();
        }
        renderRows();

        function close() {
          const meta = folders[srcIdx].examMeta;
          if (ovToggleLabel) ovToggleLabel.style.display = '';
          stash.appendChild(ovBox);
          stash.appendChild(hdrBox);
          printSettingsTarget = null;
          syncExamHeaderSettingsUI();
          syncOverviewSettingsUI();
          overlay.remove();
          return meta;
        }
        overlay.addEventListener('mousedown', e => { if (e.target === overlay) close(); });
        overlay.querySelector('[data-act="add"]').addEventListener('click', () => {
          const last = data.rows[data.rows.length - 1] || {};
          data.rows.push({ name: '', code: '', time: last.time || '1 giây', mem: last.mem || '256 MB', score: '' });
          saveFreeOv(data); renderRows();
          const ins = rowsEl.querySelectorAll('.fov-row'); ins[ins.length - 1].querySelector('[data-k="name"]').focus();
        });
        overlay.querySelector('[data-act="cancel"]').addEventListener('click', close);
        overlay.querySelector('[data-act="ok"]').addEventListener('click', () => {
          saveFreeOv(data);
          const meta = close();
          printFreeOverview(data, meta);
        });
        document.body.appendChild(overlay);
        const first = overlay.querySelector('[data-k="name"]'); if (first) first.focus();
      }

      function printFreeOverview(data, meta) {
        const container = document.getElementById('printAllContainer');
        container.innerHTML = `<div class="print-multi-page ov-page fov-print-page">${buildFreeOverviewHTML(data, meta)}</div>`;
        container.querySelectorAll('.ov-logo-slot').forEach(slot => {
          const tplLogo = document.getElementById('tpl-logo');
          if (tplLogo) slot.appendChild(tplLogo.content.cloneNode(true));
        });
        document.title = sanitizeFileTitle(data.title, 'Tong quan de thi');

        const go = () => {
          document.body.classList.add('printing-all');
          window.print();
        };
        if (window.renderMathInElement) {
          setTimeout(() => {
            renderMathInElement(container, {
              delimiters: [{ left: '$$', right: '$$', display: true }, { left: '$', right: '$', display: false }],
              throwOnError: false
            });
            go();
          }, 100);
        } else { go(); }
      }

      // ---------- chọn thư mục + chọn bài trước khi in gộp ----------
      // Cú pháp ô "Bài": để trống = tất cả · "3" · "1-3" · "2-6" · "1,3,5" · "1-3,5"
      function parseProblemRange(text, n) {
        const t = (text || '').trim().replace(/\s*([-–—~:])\s*/g, '$1');
        if (!t) return { ok: true, list: Array.from({ length: n }, (_, i) => i + 1) };
        const set = new Set();
        for (const tok of t.split(/[\s,;]+/).filter(Boolean)) {
          const m = tok.match(/^(\d+)(?:[-–—~:](\d+))?$/);
          if (!m) return { ok: false, error: `Không hiểu "${tok}" — ví dụ đúng: 1-3 hoặc 1,3,5` };
          let a = +m[1], b = m[2] != null ? +m[2] : a;
          if (a > b) { const tmp = a; a = b; b = tmp; }
          if (a < 1 || b > n) return { ok: false, error: `Thư mục này chỉ có ${n} bài (nhập từ 1 đến ${n})` };
          for (let k = a; k <= b; k++) set.add(k);
        }
        return { ok: true, list: Array.from(set).sort((x, y) => x - y) };
      }
      function compressRange(list) {
        const arr = Array.from(list).sort((x, y) => x - y);
        const out = [];
        for (let i = 0; i < arr.length;) {
          let j = i;
          while (j + 1 < arr.length && arr[j + 1] === arr[j] + 1) j++;
          out.push(j > i + 1 ? `${arr[i]}-${arr[j]}` : (j === i + 1 ? `${arr[i]},${arr[j]}` : `${arr[i]}`));
          i = j + 1;
        }
        return out.join(',');
      }

      // trả về Promise<null | { sel: Array<{ fi, idxs }>, src: số thứ tự thư mục lấy cài đặt Đầu đề/Tổng quan }>
      function openPrintSelectDialog(mode) { return solHook.pick(mode); }

      // ---------- in gộp: 1 trang tổng quan ở TRANG ĐẦU TIÊN (cho cả đợt in) + lần lượt các bài của từng thư mục được chọn ----------
      async function printAll(forceSolutions) {
        problems[activeProblemIdx].state = collectState();
        syncCurrentIntoFolder();

        const picked = await openPrintSelectDialog(!!forceSolutions);
        if (!picked) return;
        const sel = picked.sel;
        const srcMeta = folders[picked.src].examMeta || defaultExamMeta();

        // danh sách phẳng các bài sẽ in, đúng thứ tự: [{ fi, pi }]
        const items = [];
        sel.forEach(({ fi, idxs }) => idxs.forEach(pi => items.push({ fi, pi })));
        const total = items.length;
        const multiFolder = sel.length > 1;

        // kiểm tra thiếu sót trên đúng các bài được chọn
        const list = items.map(({ fi, pi }) => {
          const f = folders[fi], p = f.problems[pi];
          return [p.state || blankState(), multiFolder ? `${f.name} › ${p.name}` : p.name];
        });
        if (!await confirmValidation(list)) return;
        forceSolutionOverride = !!forceSolutions || solHook.mode() === 'each';

        // tiêu đề file khi xuất: 1 bài thì lấy tên bài đó; 1 thư mục thì lấy tên kỳ thi/thư mục; nhiều thư mục thì ghép tên
        if (total === 1) {
          const p = folders[items[0].fi].problems[items[0].pi];
          const soloMeta = (p.state && p.state.meta) || {};
          document.title = sanitizeFileTitle(soloMeta['f-title'], p.name);
        } else if (!multiFolder) {
          document.title = sanitizeFileTitle(srcMeta.examHeaderName || folders[sel[0].fi].name);
        } else {
          document.title = sanitizeFileTitle(sel.map(g => folders[g.fi].name).join(' + '));
        }

        const container = document.getElementById('printAllContainer');
        container.innerHTML = '';
        const originalFolderIdx = activeFolderIdx;
        const originalProblemIdx = activeProblemIdx;
        const hasOverview = !!srcMeta.overviewEnabled;
        const parts = []; // [{ html, ov }]

        try {
          if (getPrintOpts().lang !== 'vi' && typeof window.__ensureAllProblemsTranslated === 'function') {
            await window.__ensureAllProblemsTranslated(items, getPrintOpts().lang);
          }
          // các ô Đầu đề luôn hiển thị giá trị của thư mục "nguồn" -> mọi trang dựng ra đều dùng chung 1 đầu đề
          printSettingsTarget = srcMeta;
          syncExamHeaderSettingsUI();
          if (coverActive(srcMeta)) parts.push({ html: buildCoverPage(srcMeta), ov: false, cover: true });
          if (hasOverview) parts.push({ html: buildOverviewHTML(items, srcMeta), ov: true });
          // cốt truyện: nằm ngay trong trang tổng quan; chỉ tạo trang riêng khi tắt tổng quan hoặc chọn "Tách sang trang riêng"
          if (storyActive(srcMeta) && !storyOnCover(srcMeta) && (srcMeta.storySeparatePage || !hasOverview)) parts.push({ html: buildStoryPage(srcMeta), ov: false, story: true });

          let k = 0;
          sel.forEach(({ fi, idxs }) => {
            syncCurrentIntoFolder();
            loadFolderIntoCurrent(fi); // để renderPreview đọc đúng cài đặt riêng của thư mục này (vd. ảnh test dưới/bên cạnh)
            const folderName = folders[fi].name;
            idxs.forEach(pi => {
              const p = problems[pi];
              activeProblemIdx = pi; // ensure renderPreview picks THIS problem's translation!
              solHook.n = k + 1;
              applyState(p.state || blankState());
              k++;
              const pageInfo = T('problemOf', k, total); // đánh số theo thứ tự in, khớp với bảng tổng quan
              let html = document.getElementById('printSheet').outerHTML.replace('id="printSheet"', `id="printSheet-clone-${fi}-${pi}"`);
              html = html.replace(/<div class="mt-10 pt-4 border-t border-stone-100[^"]*">\s*<span class="footer-page-count"><\/span>\s*<\/div>/, '');
              const label = `<div class="print-multi-page-label">${multiFolder ? esc(folderName) + ' · ' : ''}${esc(p.name)} — ${esc(pageInfo)}</div>`;
              parts.push({ html: `${label}${html}`, ov: false });
            });
          });
        } finally {
          // trả lại đúng thư mục + bài đang mở trên màn hình (kể cả khi có lỗi giữa chừng)
          printSettingsTarget = null;
          syncCurrentIntoFolder();
          loadFolderIntoCurrent(originalFolderIdx);
          activeProblemIdx = originalProblemIdx;
          syncExamHeaderSettingsUI();
          syncOverviewSettingsUI();
          applyState(problems[activeProblemIdx].state);
        }

        solHook.n = 0;
        { const sa = solHook.afterColor(items); if (sa) parts.push({ html: sa, ov: false, sol: true }); }
        container.innerHTML = parts.map((pt, i) =>
          `<div class="print-multi-page${i > 0 ? ' page-break' : ''}${pt.ov ? ' ov-page' : ''}${pt.story ? ' story-page' : ''}${pt.cover ? ' cover-page' : ''}">${pt.html}</div>`).join('');

        // watermark in ra lặp ở mọi trang -> chỉ giữ 1 lớp (của bài đầu tiên có watermark) và đặt ở cấp container,
        // nếu để trong từng tờ thì các tờ sau (nền trắng) sẽ che mất lớp watermark của tờ trước
        {
          const wms = container.querySelectorAll('.wm-overlay');
          if (wms.length) {
            const keep = wms[0];
            wms.forEach((el, i) => { if (i > 0) el.remove(); });
            keep.remove();
            container.querySelectorAll('.wm-first-wrap').forEach(w => w.remove());
            container.appendChild(keep.dataset.skipFirst === '1' ? wmWrapSkipFirst(keep) : keep);
          }
        }
        container.querySelectorAll('.ov-logo-slot').forEach(slot => {
          const tplLogo = document.getElementById('tpl-logo');
          if (tplLogo) slot.appendChild(tplLogo.content.cloneNode(true));
        });

        // đầu đề thi (letterhead): chỉ hiện 1 lần duy nhất ở trang đầu tiên của cả bản in
        container.querySelectorAll('.exam-header').forEach((el, idx) => {
          const show = !!srcMeta.examHeaderEnabled && idx === 0;
          el.style.display = show ? 'block' : 'none';
          if (show) {
            const tb = el.querySelector('#p-header-total-bai');
            if (tb) tb.textContent = String(total).padStart(2, '0');
          }
        });

        // Render math AFTER all HTML has been inserted into DOM
        if (window.renderMathInElement) {
          setTimeout(() => {
            if (container.innerHTML.trim()) {
              renderMathInElement(container, {
                delimiters: [{ left: '$$', right: '$$', display: true }, { left: '$', right: '$', display: false }],
                throwOnError: false
              });
            }
            applyPrintCfg(forceSolutions ? 'answer' : 'all');
            document.body.classList.add('printing-all');
            window.print();
          }, 100);
        } else {
          applyPrintCfg(forceSolutions ? 'answer' : 'all');
          document.body.classList.add('printing-all');
          window.print();
        }
      }


      // =====================================================================
      // THIẾT LẬP TRANG IN (khổ giấy, hướng, 4 lề, tỷ lệ) — lưu RIÊNG cho từng loại in:
      //   single = in bài đang mở · all = In gộp đề · plain = In đề thuần văn bản · answer = Xuất PDF Đáp án
      // =====================================================================
      const PRINT_CFG_KEY = 'examBuilder_printcfg_v1';
      const PRINT_MODE_NAME = { single: 'In bài đang mở', all: 'In gộp đề', plain: 'In đề thuần văn bản', answer: 'Xuất PDF Đáp án' };
      const PRINT_BASE = { enabled: true, paper: 'A4', orient: 'portrait', mt: 21, mb: 22, ml: 16, mr: 16, scale: 100 };
      const PRINT_DEFAULT = {
        single: Object.assign({}, PRINT_BASE, { scale: 80 }), all: Object.assign({}, PRINT_BASE, { scale: 80 }), answer: Object.assign({}, PRINT_BASE, { scale: 80 }),
        plain: Object.assign({}, PRINT_BASE, { mt: 16, hdrOn: true, hdr: 'Ceoworldmaster & Ceodragonite', hdrFirst: false, ftrOn: true, ftr: 'Ceoworldmaster & Ceodragonite' })
      };
      function clampCfg(c) {
        const num = (v, lo, hi, d) => { v = parseFloat(v); return isFinite(v) ? Math.min(hi, Math.max(lo, v)) : d; };
        const papers = ['A4', 'A5', 'A3', 'Letter', 'Legal'];
        return {
          enabled: c.enabled !== false,
          paper: papers.includes(c.paper) ? c.paper : 'A4',
          orient: c.orient === 'landscape' ? 'landscape' : 'portrait',
          mt: num(c.mt, 0, 80, 21), mb: num(c.mb, 0, 80, 22), ml: num(c.ml, 0, 80, 16), mr: num(c.mr, 0, 80, 16),
          scale: Math.round(num(c.scale, 30, 200, 100)),
          hdrOn: c.hdrOn !== false, hdrFirst: c.hdrFirst === true, ftrOn: c.ftrOn !== false,
          hdr: String(c.hdr == null ? '' : c.hdr).slice(0, 120), ftr: String(c.ftr == null ? '' : c.ftr).slice(0, 120)
        };
      }
      function getPrintCfg(mode) {
        let saved = {};
        try { saved = JSON.parse(localStorage.getItem(PRINT_CFG_KEY) || '{}') || {}; } catch (e) { saved = {}; }
        return clampCfg(Object.assign({}, PRINT_DEFAULT[mode] || PRINT_BASE, saved[mode] || {}));
      }
      function setPrintCfg(mode, cfg) {
        let saved = {};
        try { saved = JSON.parse(localStorage.getItem(PRINT_CFG_KEY) || '{}') || {}; } catch (e) { saved = {}; }
        saved[mode] = clampCfg(Object.assign({}, PRINT_DEFAULT[mode] || PRINT_BASE, saved[mode] || {}, cfg));
        try { localStorage.setItem(PRINT_CFG_KEY, JSON.stringify(saved)); } catch (e) { /* bỏ qua */ }
      }
      function clearPrintCfgStyle() {
        const st = document.getElementById('userPrintStyle');
        if (st) st.remove();
      }
      // chèn @page (khổ giấy + lề) và tỷ lệ cho loại in `mode` (nếu tắt "enabled" thì để trình duyệt tự quyết)
      function applyPrintCfg(mode) {
        const c = getPrintCfg(mode);
        clearPrintCfgStyle();
        if (!c.enabled) return;
        const st = document.createElement('style');
        st.id = 'userPrintStyle';
        const z = (c.scale / 100).toFixed(3);
        const mar = `${c.mt}mm ${c.mr}mm ${c.mb}mm ${c.ml}mm`;
        const firstMt = Math.max(c.mt - 5, 5);
        let css = `@media print { @page { size: ${c.paper} ${c.orient}; margin: ${mar}; } @page :first { size: ${c.paper} ${c.orient}; margin: ${firstMt}mm ${c.mr}mm ${c.mb}mm ${c.ml}mm; } :root { --wm-first-extra: ${c.mt - firstMt}mm; --wm-first-zoom: ${mode === 'single' ? z : 1}; }`;
        if (mode === 'plain') {
          css += ` @page plainexam { size: ${c.paper} ${c.orient}; margin: ${mar}; } @page plainexam:first { size: ${c.paper} ${c.orient}; margin: ${mar}; } body.printing-plain #printAllContainer .plain-doc { zoom: ${z}; }`;
        } else if (mode === 'single') {
          css += ` .print-wrap { zoom: ${z}; }`;
        } else {
          css += ` body.printing-all #printAllContainer > :not(.wm-overlay):not(.wm-first-wrap) { zoom: ${z}; }`;
        }
        css += ' }';
        st.textContent = css;
        document.head.appendChild(st);
      }
      window.addEventListener('beforeprint', () => {
        const b = document.body.classList;
        const mode = b.contains('printing-plain') ? 'plain' : b.contains('printing-all') ? 'all' : 'single';
        if (getPrintCfg(mode).enabled) applyPrintCfg(mode);
        else clearPrintCfgStyle();
      });
      function printSetupHTML(mode) {
        const c = getPrintCfg(mode);
        const opt = (v, t, cur) => `<option value="${v}"${cur === v ? ' selected' : ''}>${t}</option>`;
        const m = (k, label) => `<label class="ps-m"><span>${label}</span><input type="number" min="0" max="80" step="1" data-k="${k}" value="${c[k]}"><em>mm</em></label>`;
        const po = getPrintOpts();
        const seg = (key, items) => `<div class="po-seg" data-po="${key}">${items.map(([v, t]) => `<label><input type="radio" name="po-${key}-${mode}" value="${v}"${po[key] === v ? ' checked' : ''}><span>${t}</span></label>`).join('')}</div>`;
        return `<div class="ps-form" data-mode="${mode}">
          <label class="v2-switch" style="margin-bottom:.75rem;padding:.55rem .7rem;border-radius:10px;border:1px solid var(--ui-border,#E2E8F0);background:var(--ui-surface-2,#F8FAFC);">
            <span>Áp dụng thiết lập trang in của web</span>
            <input type="checkbox" data-k="enabled"${c.enabled ? ' checked' : ''}>
          </label>
          <p class="po-hint" style="margin-top:-.35rem;margin-bottom:.65rem;">Bật để áp dụng khổ giấy, hướng, lề và tỷ lệ bên dưới vào bản in (trong hộp thoại in Chrome/Edge hãy để <b>Margins: Default</b> và <b>Scale: 100%</b> để không bị nhân đôi). Tắt nếu muốn chỉnh trực tiếp trong hộp thoại in của trình duyệt.</p>
          <div class="ps-sub">Ngôn ngữ bản in</div>
          ${seg('lang', [['vi', 'Tiếng Việt'], ['en', 'English'], ['bi', 'Song ngữ (VI · EN)']])}
          <div id="pkTrBar" style="margin:.42rem 0 .25rem;display:flex;align-items:center;gap:.5rem;flex-wrap:wrap">
            <button type="button" class="chip-btn" data-act="pk-retranslate" style="font-size:.72rem;padding:.24rem .64rem">
              <i class="fa-solid fa-language"></i> Dịch lại bằng AI
            </button>
            <span class="po-hint" id="pkTrStatus" style="margin:0;font-size:.69rem">Đổi ngôn ngữ in sẽ tự dịch nội dung đề (giữ nguyên LaTeX, code &amp; file gốc).</span>
          </div>
          <div class="ps-sub">Nhập / xuất dữ liệu</div>
          ${seg('io', [['file', 'Tệp (MÃ.INP / MÃ.OUT)'], ['std', 'stdin / stdout']])}
          <p class="po-hint">Khác với nút <b>VI / EN</b> trên thanh nav (chỉ đổi ngôn ngữ giao diện), lựa chọn này dịch &amp; xuất bản đề thi sang <b>Tiếng Việt</b>, <b>English</b> hoặc <b>Song ngữ (VI · EN)</b> mà không ghi đè nội dung gốc của bạn.</p>
          <div class="ps-override-fields" style="${c.enabled ? '' : 'opacity:.48;pointer-events:none;'}transition:opacity .15s;">
          <div class="ps-row">
            <label class="ps-f"><span>Khổ giấy</span><select data-k="paper">${['A4', 'A5', 'A3', 'Letter', 'Legal'].map(v => opt(v, v, c.paper)).join('')}</select></label>
            <label class="ps-f"><span>Hướng giấy</span><select data-k="orient">${opt('portrait', 'Dọc', c.orient)}${opt('landscape', 'Ngang', c.orient)}</select></label>
          </div>
          <div class="ps-sub">Lề trang</div>
          <div class="ps-margins">${m('mt', 'Trên')}${m('mb', 'Dưới')}${m('ml', 'Trái')}${m('mr', 'Phải')}</div>
          <div class="ps-presets">
            <button type="button" data-preset="narrow">Lề hẹp (10 mm)</button>
            <button type="button" data-preset="normal">Lề mặc định</button>
            <button type="button" data-preset="wide">Lề rộng (25 mm)</button>
          </div>
          <div class="ps-sub">Tỷ lệ in</div>
          <div class="ps-scale">
            <input type="range" class="hline" min="50" max="150" step="1" data-k="scaleRange" value="${c.scale}">
            <label><input type="number" min="30" max="200" step="1" data-k="scale" value="${c.scale}"><em>%</em></label>
          </div>
          </div>
          <div class="ps-actions"><button type="button" data-act="psreset">↺ Khôi phục mặc định của loại này</button></div>
        </div>`;
      }
      function bindPrintSetup(root, mode) {
        const form = root.querySelector('.ps-form[data-mode="' + mode + '"]');
        if (!form) return;
        const q = k => form.querySelector('[data-k="' + k + '"]');
        const overrideBox = form.querySelector('.ps-override-fields');
        const syncEnabledUI = (on) => {
          if (overrideBox) {
            overrideBox.style.opacity = on ? '' : '.48';
            overrideBox.style.pointerEvents = on ? '' : 'none';
          }
        };
        // ngôn ngữ bản in + chế độ nhập/xuất: lưu ngay khi đổi, tự dịch khi sang en / bi, vẽ lại bản xem trước
        form.querySelectorAll('.po-seg').forEach(seg => {
          const key = seg.getAttribute('data-po');
          seg.querySelectorAll('input[type=radio]').forEach(inp => inp.addEventListener('change', () => {
            if (!inp.checked) return;
            setPrintOpts({ [key]: inp.value });
            try { renderPreview(); } catch (e) { /* bỏ qua */ }
            if (key === 'lang' && (inp.value === 'en' || inp.value === 'bi') && typeof window.__ensureExamTranslation === 'function') {
              window.__ensureExamTranslation(inp.value, false);
            }
          }));
        });
        const reTrBtn = form.querySelector('[data-act="pk-retranslate"]');
        if (reTrBtn) {
          reTrBtn.addEventListener('click', () => {
            const curLang = getPrintOpts().lang;
            const target = curLang === 'vi' ? 'en' : curLang;
            if (curLang === 'vi') {
              setPrintOpts({ lang: 'en' });
              const enRadio = form.querySelector('.po-seg[data-po="lang"] input[value="en"]');
              if (enRadio) enRadio.checked = true;
            }
            if (typeof window.__ensureExamTranslation === 'function') {
              window.__ensureExamTranslation(target, true);
            }
          });
        }
        const read = () => ({
          enabled: q('enabled') ? q('enabled').checked : true,
          paper: q('paper').value, orient: q('orient').value,
          mt: q('mt').value, mb: q('mb').value, ml: q('ml').value, mr: q('mr').value, scale: q('scale').value
        });
        const save = () => {
          const next = read();
          setPrintCfg(mode, next);
          syncEnabledUI(next.enabled);
        };
        const fill = c => {
          if (q('enabled')) q('enabled').checked = c.enabled !== false;
          syncEnabledUI(c.enabled !== false);
          q('paper').value = c.paper; q('orient').value = c.orient;
          ['mt', 'mb', 'ml', 'mr', 'scale'].forEach(k => { q(k).value = c[k]; });
          q('scaleRange').value = Math.min(150, Math.max(50, c.scale)); if (window.syncHlines) window.syncHlines(form);
        };
        if (q('enabled')) {
          q('enabled').addEventListener('change', () => {
            save();
            applyPrintCfg(mode);
          });
        }
        form.querySelectorAll('select, input[type=number]').forEach(el => el.addEventListener('input', () => {
          if (el.getAttribute('data-k') === 'scale') q('scaleRange').value = Math.min(150, Math.max(50, parseFloat(el.value) || 100));
          save();
        }));
        form.querySelectorAll('select, input[type=number]').forEach(el => el.addEventListener('change', () => { fill(getPrintCfg(mode)); }));
        if (window.syncHlines) window.syncHlines(form);
        q('scaleRange').addEventListener('input', () => { q('scale').value = q('scaleRange').value; save(); });
        form.querySelectorAll('[data-preset]').forEach(b => b.addEventListener('click', () => {
          const kind = b.getAttribute('data-preset');
          const c = getPrintCfg(mode), d = PRINT_DEFAULT[mode] || PRINT_BASE;
          const v = kind === 'narrow' ? { mt: 10, mb: 10, ml: 10, mr: 10 } : kind === 'wide' ? { mt: 25, mb: 25, ml: 25, mr: 25 } : { mt: d.mt, mb: d.mb, ml: d.ml, mr: d.mr };
          setPrintCfg(mode, Object.assign(c, v));
          fill(getPrintCfg(mode));
        }));
        form.querySelector('[data-act="psreset"]').addEventListener('click', () => {
          setPrintCfg(mode, PRINT_DEFAULT[mode] || PRINT_BASE);
          fill(getPrintCfg(mode));
        });
      }
      // cửa sổ nhỏ riêng cho "In bài đang mở" (loại này không có hộp thoại chọn bài)
      function openPrintSetupDialog(mode) {
        const ov = document.createElement('div');
        ov.className = 'pokewin-overlay';
        ov.innerHTML = `<div class="ps-modal" role="dialog" aria-modal="true">
          <div class="ps-modal-head"><span class="pasel-card-ico">📐</span><div><div class="ps-modal-title">Thiết lập trang in</div><div class="ps-modal-sub">${esc(PRINT_MODE_NAME[mode])}</div></div></div>
          <div class="ps-modal-body">${printSetupHTML(mode)}</div>
          <div class="ps-modal-foot"><button type="button" class="pokewin-btn pokewin-btn-primary" data-act="psclose">Xong</button></div>
        </div>`;
        document.body.appendChild(ov);
        bindPrintSetup(ov, mode);
        const close = () => { ov.remove(); document.removeEventListener('keydown', onKey, true); };
        const onKey = e => { if (e.key === 'Escape') { e.preventDefault(); close(); } };
        document.addEventListener('keydown', onKey, true);
        ov.querySelector('[data-act="psclose"]').addEventListener('click', close);
        ov.addEventListener('mousedown', e => { if (e.target === ov) close(); });
      }

      // =====================================================================
      // IN ĐỀ THUẦN VĂN BẢN — đề thi giấy: không hình ảnh / màu sắc / hoạt hoạ, các phần viết liền nhau
      // đúng cấu trúc đề PDF mẫu: [đầu đề] → [Tổng quan đề thi] → Bài 1 … Bài n (mỗi bài: mô tả → Yêu cầu → Dữ liệu →
      // Kết quả → Ràng buộc/bảng subtask → Ví dụ (bảng INP|OUT) → Giải thích). Dựng thẳng từ dữ liệu từng bài (không chụp
      // lại tờ xem trước) nên không dính bất kỳ trang trí nào của giao diện.
      // =====================================================================
      function plainSanitize(html) {
        const tpl = document.createElement('template');
        tpl.innerHTML = html || '';
        const root = tpl.content;
        root.querySelectorAll('svg, button, .no-print, .code-block-head, .img-broken-note').forEach(el => el.remove());
        // ảnh minh hoạ vẫn giữ nguyên (kích thước max-height như bản đồ họa), chỉ bỏ khung/viền/hiệu ứng của giao diện
        root.querySelectorAll('.desc-img-wrapper').forEach(w => { w.className = 'pl-img-w'; });
        root.querySelectorAll('img').forEach(im => {
          im.className = 'pl-img';
          im.removeAttribute('onerror');
          im.setAttribute('onerror', "this.style.display='none'");
        });
        root.querySelectorAll('.code-block-wrap').forEach(w => {
          const c = w.querySelector('pre code') || w.querySelector('pre');
          const pre = document.createElement('pre');
          pre.className = 'pl-code';
          // bật "Tô màu code": giữ nguyên các <span class="hc-…"> do hlCode dựng (đã escape sẵn); tắt thì chỉ lấy chữ thuần
          if (c && getPlainCodeColor() && /class="hc-/.test(c.innerHTML)) pre.innerHTML = c.innerHTML; else pre.textContent = c ? c.textContent : '';
          w.replaceWith(pre);
        });
        root.querySelectorAll('.desc-table-wrap').forEach(w => w.replaceWith(...Array.from(w.childNodes)));
        root.querySelectorAll('mark').forEach(m => m.replaceWith(...Array.from(m.childNodes)));
        root.querySelectorAll('[class]').forEach(el => { if (!el.classList.contains('pl-code') && !el.classList.contains('pl-img-w') && !el.classList.contains('pl-img') && !/(^|\s)hc-/.test(el.getAttribute('class') || '')) el.removeAttribute('class'); });
        root.querySelectorAll('[style]').forEach(el => {
          if (el.tagName === 'IMG') return; // giữ max-height (cỡ ảnh) như bản đồ họa
          const ta = el.style.textAlign;
          el.removeAttribute('style');
          if (ta) el.style.textAlign = ta;
        });
        return tpl.innerHTML;
      }
      // các dòng bắt đầu bằng "- " / "• " / "* " -> danh sách chấm tròn như đề PDF
      function plainBullets(html) {
        const tpl = document.createElement('template');
        tpl.innerHTML = html || '';
        const re = /^\s*(?:[-•–]|\*(?!\*))\s+/;
        Array.from(tpl.content.children).forEach(el => {
          if (el.tagName !== 'P') return;
          const parts = el.innerHTML.split(/<br\s*\/?>/i);
          if (parts.length && parts.every(x => re.test(x))) {
            const ul = document.createElement('ul');
            parts.forEach(x => { const li = document.createElement('li'); li.innerHTML = x.replace(re, ''); ul.appendChild(li); });
            el.replaceWith(ul);
          }
        });
        return tpl.innerHTML;
      }
      // điểm của bài: do người dùng tự nhập trong hộp thoại (pr.plainPts); chưa nhập thì lấy tạm ô "Tổng điểm" của bài (nếu có)
      function plainPtsOf(pr) {
        if (pr && pr.plainPts !== undefined) return String(pr.plainPts);
        return ((normalizeScore(((pr || {}).state || {}).score).target) || '').trim();
      }
      function plainText(text) {
        const t = String(text || '');
        if (!t.trim()) return '';
        return plainBullets(plainSanitize(toParagraphs(t)));
      }
      // nhãn đậm chạy liền vào đầu đoạn đầu tiên, vd "Yêu cầu: Với mỗi truy vấn…"
      function plainRunIn(label, bodyHtml) {
        const lab = `<span class="pl-run">${label}</span>`;
        const b = (bodyHtml || '').trim();
        if (!b) return `<p class="pl-keep">${lab}</p>`;
        if (/^<p>/i.test(b)) return b.replace(/^<p>/i, `<p>${lab} `);
        return `<p class="pl-keep">${lab}</p>${b}`;
      }
      function plainFileBase(meta) {
        const code = (meta['f-code'] || '').trim();
        if (code) return code;
        const fr = (meta['f-file'] || '').trim();
        return (fr.split('.')[0] || fr || '').trim();
      }
      function plainScoreHtml(sc) {
        sc = normalizeScore(sc);
        const ncols = sc.headers.length;
        const rows = sc.rows.filter(r => r.some(c => (c || '').trim()));
        const hasTable = ncols > 0 && rows.length > 0;
        const intro = plainText(sc.intro), outro = plainText(sc.outro);
        if (!sc.enabled || (!hasTable && !intro && !outro)) return '';
        const title = trVal((sc.title || '').trim()) || T('constraints');
        let out = intro ? plainRunIn(esc(title) + ':', intro) : `<p class="pl-keep"><span class="pl-run">${esc(title)}:</span></p>`;
        if (hasTable) {
          const showHead = sc.headers.some(h => (h || '').trim());
          const thead = showHead ? `<thead><tr>${sc.headers.map(h => `<th>${inlineMath(trVal(h))}</th>`).join('')}</tr></thead>` : '';
          const tbody = rows.map(r => `<tr>${r.map(c => `<td>${inlineMath(c)}</td>`).join('')}</tr>`).join('');
          const tfoot = sc.sumLast ? `<tfoot><tr>${ncols > 1 ? `<td colspan="${ncols - 1}"><b>${T('totalPts')}</b></td>` : ''}<td><b>${esc(fmtPts(scoreSum(sc)))}</b></td></tr></tfoot>` : '';
          out += `<table>${thead}<tbody>${tbody}</tbody>${tfoot}</table>`;
        }
        return out + outro;
      }
      // Subtask -> BẢNG. Nếu mọi dòng có dạng "Subtask 1 (30 điểm)" thì tách thêm cột Điểm; không thì 2 cột (Subtask | Ràng buộc).
      // Ràng buộc chung -> nhãn đậm "Ràng buộc chung:" + danh sách gạch đầu dòng (hoặc văn bản thường nếu có khối [table]/[ul]/[code]…)
      function plainGconsHtml(text) {
        const t = String(text || '').trim();
        if (!t) return '';
        const label = `<p class="pl-keep"><span class="pl-run">${T('gconstraints')}:</span></p>`;
        if (GCONS_BLOCK_RE.test(t)) return label + plainText(t);
        return label + `<ul class="pl-gcons">${gconsItems(t).map(l => `<li>${inlineMath(l)}</li>`).join('')}</ul>`;
      }
      function plainSubtasksHtml(subs, hasG) {
        const list = (subs || []).filter(x => (x.desc || '').trim() || (x.cond || '').trim());
        if (!list.length) return '';
        const re = /^(.*?)\s*[\(\[]\s*([\d.,]+\s*(?:%|điểm|đ|pts?|points?)?)\s*[\)\]]\s*:?\s*$/i;
        // Handle bilingual "Subtask 1 (30 điểm) / Subtask 1 (30 points)" cleanly without breaking 3-column table!
        const parsed = list.map(x => {
          const raw = String(x.desc || '').trim();
          const primary = raw.includes(' / ') ? raw.split(' / ')[0].trim() : raw;
          const m = primary.match(re);
          return m && m[1].trim() ? { name: m[1].trim(), pts: m[2].trim() } : null;
        });
        const withPts = parsed.every(Boolean);
        const cell = x => {
          const lines = (x.cond || '').split('\n').map(l => l.trim()).filter(Boolean);
          return lines.map(l => inlineMath(l)).join('<br>');
        };
        const head = withPts ? `<th style="width:16%">Subtask</th><th style="width:14%">${T('points')}</th><th>${T('constraints')}</th>` : `<th style="width:26%">Subtask</th><th>${T('constraints')}</th>`;
        const body = list.map((x, i) => withPts
          ? `<tr><td>${inlineMath(trVal(parsed[i].name))}</td><td>${esc(trVal(parsed[i].pts))}</td><td>${cell(x)}</td></tr>`
          : `<tr><td>${inlineMath(trVal(x.desc || ''))}</td><td>${cell(x)}</td></tr>`).join('');
        return `<p class="pl-keep"><span class="pl-run">${T(hasG ? 'subtaskWord' : 'constraints')}:</span></p><table class="pl-sub"><thead><tr>${head}</tr></thead><tbody>${body}</tbody></table>`;
      }
      function buildPlainProblem(st, k, opt) {
        st = st || blankState();
        const meta = st.meta || {}, body = st.body || {}, noteO = st.note || {};
        const base = plainFileBase(meta);
        const sc = normalizeScore(st.score);
        const rawTitle = (meta['f-title'] || '').trim() || (T('problemWord') + ' ' + k);
        const head = /^(bài|problem)\s*\d+/i.test(rawTitle) ? rawTitle : `${T('problemWord')} ${k}. ${rawTitle}`;
        const tgt = (opt.pts == null ? '' : String(opt.pts)).trim();
        const pts = tgt ? `(${esc(/điểm|points?|pts?/i.test(tgt) ? trVal(tgt) : T('ptsOf', tgt))})` : '';
        let h = `<div class="pl-head"><span>${inlineMath(head)}</span><span class="pl-pts">${pts}</span></div>`;
        if (opt.showLimits) {
          const cols = [];
          const fileRaw = (meta['f-file'] || '').trim();
          if (fileRaw) cols.push([T('progName'), `<span class="pl-mono">${esc(fileRaw)}</span>`]);
          if (isStd()) { cols.push([T('inCol'), '<span class="pl-mono">stdin</span>']); cols.push([T('outCol'), '<span class="pl-mono">stdout</span>']); }
          else if (base) { cols.push([T('inCol'), `<span class="pl-mono">${esc(base)}.INP</span>`]); cols.push([T('outCol'), `<span class="pl-mono">${esc(base)}.OUT</span>`]); }
          if ((meta['f-time'] || '').trim()) cols.push([T('plainTimeLimit'), inlineMath(trVal(meta['f-time']))]);
          if ((meta['f-mem'] || '').trim()) cols.push([T('plainMemLimit'), inlineMath(trVal(meta['f-mem']))]);
          if (cols.length) h += `<table class="pl-info"><thead><tr>${cols.map(c => `<th>${c[0]}</th>`).join('')}</tr></thead><tbody><tr>${cols.map(c => `<td>${c[1]}</td>`).join('')}</tr></tbody></table>`;
        }
        if (typeof window.__renderPlainTagsHtml === 'function') {
          h += window.__renderPlainTagsHtml(st);
        }
        h += plainText(body['f-desc']);
        {
          const di = (body['f-desc-img'] || '').trim();
          if (di) h += `<div class="pl-img-w"><img class="pl-img" src="${esc(di)}" alt="" style="max-height:${esc(String(body['f-desc-img-size'] || '250'))}px;" onerror="this.style.display='none'"></div>`;
        }
        const req = plainText(body['f-requirement']);
        if (req) h += '<div class="pl-req">' + plainRunIn(T('reqRun'), req) + '</div>';

        // Dữ liệu vào (tự thêm dấu đầu dòng • cho các dòng mô tả thuần, không nhân đôi nếu đã có list/bảng)
        {
          const rawIn = String(body['f-input-req'] || '');
          let user = plainText(rawIn);
          if (user && !/<(ul|ol|table|pre)\b/i.test(user)) {
            const items = [];
            const pRe = /<p[^>]*>([\s\S]*?)<\/p>/gi;
            let m, matched = false;
            while ((m = pRe.exec(user)) !== null) {
              matched = true;
              const inner = m[1].trim();
              if (!inner) continue;
              if (/katex-display|\$\$/i.test(inner)) {
                items.push({ raw: `<p>${inner}</p>` });
              } else {
                inner.split(/<br\s*\/?>/i).forEach(seg => {
                  const s = seg.trim().replace(/^([•\-*+]|\u2022|\u2013|\u2014)\s+/, '');
                  if (s) items.push({ li: s });
                });
              }
            }
            if (matched && items.length) {
              let out = '', buf = [];
              const flush = () => { if (buf.length) { out += `<ul class="pl-in-list">${buf.map(x => `<li>${x}</li>`).join('')}</ul>`; buf = []; } };
              items.forEach(it => { if (it.li) buf.push(it.li); else { flush(); out += it.raw; } });
              flush();
              user = out;
            }
          }
          if (isStd()) h += `<p class="pl-keep"><span class="pl-run">${T('dataRun')}</span> ${T('plainInStd')}</p>` + user;
          else if (base) h += `<p class="pl-keep"><span class="pl-run">${T('dataRun')}</span> ${T('plainInFile', esc(base))}</p>` + user;
          else if (user) h += plainRunIn(T('dataRun'), user);
        }
        // Kết quả ra
        {
          const user = plainText(body['f-output-req']);
          const auto = isStd() ? T('plainOutStd') : (base ? T('plainOutFile', esc(base)) : '');
          if (auto) {
            if (/^<p>/i.test(user)) {
              const first = user.replace(/<[^>]*>/g, '').trim().charAt(0);
              const glue = (first && first === first.toLowerCase() && first !== first.toUpperCase()) ? ' ' : '. ';
              h += user.replace(/^<p>/i, `<p><span class="pl-run">${T('resultRun')}</span> ${auto}${glue}`);
            } else h += `<p><span class="pl-run">${T('resultRun')}</span> ${auto}.</p>` + user;
          } else if (user) h += plainRunIn(T('resultRun'), user);
        }
        // Ràng buộc + bảng chấm điểm (đúng thứ tự "trước/sau" như ở bản xem trước)
        {
          const gHtml = plainGconsHtml(body['f-gcons']);
          const subHtml = plainSubtasksHtml(st.sub, !!gHtml);
          const scHtml = plainScoreHtml(sc);
          h += sc.position === 'after' ? (gHtml + subHtml + scHtml) : (scHtml + gHtml + subHtml);
        }
        // Ví dụ: 1 bảng, mỗi test 1 dòng (cột INP | OUT). Giải thích của từng test có công tắc hiện/ẩn riêng (opt.hideExp = chỉ số test bị ẩn).
        // Chế độ của TỪNG BÀI (opt.expMode): 'col3' = giải thích ở CỘT THỨ 3 cạnh test; 'end' = gộp ở cuối phần Ví dụ như đề mẫu; 'none' = không hiện giải thích.
        {
          const hide = new Set(opt.hideExp || []);
          const ios = (st.io || []).map((x, oi) => ({ x, oi })).filter(o => (o.x.input || '').trim() || (o.x.output || '').trim());
          if (ios.length) {
            const thIn = isStd() ? 'stdin' : (base ? base + '.INP' : 'INPUT'), thOut = isStd() ? 'stdout' : (base ? base + '.OUT' : 'OUTPUT');
            const trim = v => esc(String(v || '').replace(/\s+$/, ''));
            const expOf = o => ((opt.expMode === 'none' || hide.has(o.oi)) ? '' : plainText(o.x.explain));
            h += `<p class="pl-keep"><span class="pl-run">${T('example')}</span></p>`;
            if (opt.expMode !== 'col3') {
              h += `<table class="pl-sample"><colgroup><col style="width:50%"><col style="width:50%"></colgroup><thead><tr><th>${esc(thIn)}</th><th>${esc(thOut)}</th></tr></thead><tbody>` +
                ios.map(o => `<tr><td><pre>${trim(o.x.input)}</pre></td><td><pre>${trim(o.x.output)}</pre></td></tr>`).join('') + `</tbody></table>`;
              let firstExp = true;
              ios.forEach((o, i) => {
                const ex = expOf(o);
                if (!ex) return;
                const lead = (firstExp ? `<span class="pl-run">${T('explRun')}</span> ` : '') + (ios.length > 1 ? `<em>${T('exampleN', i + 1)}</em> ` : '');
                firstExp = false;
                h += '<div class="pl-exp">' + (/^<p>/i.test(ex) ? ex.replace(/^<p>/i, '<p>' + lead) : `<p class="pl-keep">${lead}</p>${ex}`) + '</div>';
              });
            } else {
              const exps = ios.map(expOf);
              const has3 = exps.some(Boolean);                       // không test nào hiện giải thích -> bảng chỉ 2 cột
              const cols = has3 ? '<col style="width:24%"><col style="width:24%"><col style="width:52%">' : '<col style="width:50%"><col style="width:50%">';
              const tb = ios.map((o, i) => `<tbody class="pl-smp"><tr><td><pre>${trim(o.x.input)}</pre></td><td><pre>${trim(o.x.output)}</pre></td>${has3 ? `<td class="pl-expcell">${exps[i]}</td>` : ''}</tr></tbody>`).join('');
              h += `<table class="pl-sample"><colgroup>${cols}</colgroup><thead><tr><th>${esc(thIn)}</th><th>${esc(thOut)}</th>${has3 ? `<th class="pl-th-text">${T('explanation')}</th>` : ''}</tr></thead>${tb}</table>`;
            }
          }
        }
        const note = plainText(noteO['f-note']);
        if (note) h += plainRunIn(T('noteRun'), note);
        return `<section class="pl-prob${opt.flow ? ' pl-flow' : ''}${opt.first ? ' pl-first' : ''}">${h}</section>`;
      }
      function buildPlainHeader(m, total) {
        m = _metaForLang(m);
        const t = v => esc(trVal((v == null ? '' : String(v)).trim()));
        const pages = (m.examHeaderPages == null ? '' : String(m.examHeaderPages)).trim();
        // 2 cột dùng chung 5 hàng (subgrid) để "ĐỀ THI CHÍNH THỨC" ngang hàng "Môn", dòng số trang ngang hàng "Thời gian"
        const r = (n, h) => h ? h.replace('<p', `<p style="grid-row:${n}"`).replace('<div', `<div style="grid-row:${n}"`) : '';
        const left = [
          r(1, t(m.examHeaderOrg) ? `<p class="pl-b">${t(m.examHeaderOrg)}</p>` : ''),
          r(2, t(m.examHeaderOrgSub) ? `<p class="pl-sub">${t(m.examHeaderOrgSub)}</p>` : ''),
          t(m.examHeaderType) ? `<div class="pl-typebox" style="grid-row:4"><p class="pl-b">${t(m.examHeaderType)}</p><div class="pl-rule"></div></div>` : '',
          r(5, pages ? `<p class="pl-small">${T('plainPages', esc(pages), String(total).padStart(2, '0'), parseInt(pages, 10), total)}</p>` : ''),
          stampHTML(m)
        ].join('');
        const right = [
          r(1, t(m.examHeaderName) ? `<p class="pl-b">${t(m.examHeaderName)}</p>` : ''),
          r(2, t(m.examHeaderNameSub) ? `<p class="pl-b">${t(m.examHeaderNameSub)}</p>` : ''),
          '<div class="pl-details">' + [
            r(3, t(m.examHeaderSubject) ? `<p>${T('subject')}: <b>${t(m.examHeaderSubject)}</b></p>` : ''),
            r(4, t(m.examHeaderDuration) ? `<p>${T('time')}: <b>${t(m.examHeaderDuration)}</b>${t(m.examHeaderDurationNote) ? ` <i>(${t(m.examHeaderDurationNote)})</i>` : ''}</p>` : ''),
            r(5, t(m.examHeaderDay) ? `<p>${t(m.examHeaderDayLabel) || T('examDay')}: <b>${t(m.examHeaderDay)}</b></p>` : '')
          ].join('') + '</div>'
        ].join('');
        return `<div class="pl-header"><div class="pl-col-l" style="grid-column:1">${left}</div><div class="pl-col-r" style="grid-column:2">${right}</div></div>`;
      }
      function buildPlainOverview(items, m, showPts, ovOpt) {
        m = _metaForLang(m);
        const oo = ovOpt || getPlainOvOpts();
        const sT = !!(oo.time), sM = !!(oo.mem);
        const ptsList = []; let allPts = true;
        const rows = items.map(({ fi, pi }, k) => {
          const p = folders[fi].problems[pi];
          const meta = ((p.state || {}).meta) || {};
          const base = plainFileBase(meta) || '—';
          const fileRaw = (meta['f-file'] || '').trim() || '—';
          const tg = plainPtsOf(p).trim();
          if (tg) { ptsList.push(parsePts(tg)); } else allPts = false;
          const tm = (meta['f-time'] || '').trim(), mm = (meta['f-mem'] || '').trim();
          return `<tr><td>${k + 1}</td><td class="pl-l">${inlineMath(_trProbTitle(p))}</td><td class="pl-mono">${esc(fileRaw)}</td><td class="pl-mono">${isStd() ? 'stdin' : esc(base) + '.INP'}</td><td class="pl-mono">${isStd() ? 'stdout' : esc(base) + '.OUT'}</td>${sT ? `<td>${tm ? inlineMath(trVal(tm)) : '—'}</td>` : ''}${sM ? `<td>${mm ? inlineMath(trVal(mm)) : '—'}</td>` : ''}${showPts ? `<td>${tg ? esc(trVal(tg)) : '—'}</td>` : ''}</tr>`;
        }).join('');
        const sumPts = ptsList.reduce((a, b) => a + b, 0);
        const spanN = 5 + (sT ? 1 : 0) + (sM ? 1 : 0);
        const totalRow = (showPts && allPts && items.length > 1) ? `<tr><td colspan="${spanN}"><b>${T('totalPts')}</b></td><td><b>${esc(fmtPts(sumPts))}</b></td></tr>` : '';
        const notes = (m.overviewNotes || '').split('\n').map(l => l.trim()).filter(Boolean)
          .map(l => {
            if (l.includes(' ||BI_EN|| ')) {
              const [vi, en] = l.split(' ||BI_EN|| ');
              return `<li class="pl-note-small">${inlineMath(vi)}<br><span style="font-style:italic;opacity:.82">[EN] ${inlineMath(en)}</span></li>`;
            }
            return `<li class="pl-note-small">${inlineMath(l)}</li>`;
          }).join('');
        const nExtra = (sT ? 1 : 0) + (sM ? 1 : 0) + (showPts ? 1 : 0);
        const wFile = [21, 18, 16, 14][nExtra];
        const w = (n) => `style="width:${n}%"`;
        return `<div class="pl-ov-title">${T('overviewTitle')}</div>
          <table class="pl-ov"><thead><tr><th ${w(nExtra >= 3 ? 6 : 7)}>${T('numCol')}</th><th>${T('titleCol')}</th><th ${w(wFile)}>${T('programCol')}</th><th ${w(wFile)}>${T('inCol')}</th><th ${w(wFile)}>${T('outCol')}</th>${sT ? `<th ${w(11)}>${T('timeLimit')}</th>` : ''}${sM ? `<th ${w(10)}>${T('memLimit')}</th>` : ''}${showPts ? `<th ${w(9)}>${T('points')}</th>` : ''}</tr></thead><tbody>${rows}${totalRow}</tbody></table>${notes ? `<ul class="pl-note-list">${notes}</ul>` : ''}`;
      }
      async function printPlain() {
        problems[activeProblemIdx].state = collectState();
        syncCurrentIntoFolder();
        const picked = await openPrintSelectDialog('plain');
        if (!picked) return;
        const sel = picked.sel;
        const srcMeta = folders[picked.src].examMeta || defaultExamMeta();
        const items = [];
        sel.forEach(({ fi, idxs }) => idxs.forEach(pi => items.push({ fi, pi })));
        const total = items.length;
        const multiFolder = sel.length > 1;
        const list = items.map(({ fi, pi }) => {
          const f = folders[fi], p = f.problems[pi];
          return [p.state || blankState(), multiFolder ? `${f.name} › ${p.name}` : p.name];
        });
        if (!await confirmValidation(list)) return;
        forceSolutionOverride = false;

        if (total === 1) {
          const p = folders[items[0].fi].problems[items[0].pi];
          document.title = sanitizeFileTitle(((p.state && p.state.meta) || {})['f-title'], p.name);
        } else if (!multiFolder) {
          document.title = sanitizeFileTitle(srcMeta.examHeaderName || folders[sel[0].fi].name);
        } else {
          document.title = sanitizeFileTitle(sel.map(g => folders[g.fi].name).join(' + '));
        }

        if (getPrintOpts().lang !== 'vi' && typeof window.__ensureAllProblemsTranslated === 'function') {
          await window.__ensureAllProblemsTranslated(items, getPrintOpts().lang);
        }
        const parts = [];
        if (coverActive(srcMeta)) parts.push(buildPlainCover(srcMeta));
        if (srcMeta.examHeaderEnabled) parts.push(buildPlainHeader(srcMeta, picked.headerTotal || total));
        if (srcMeta.overviewEnabled) parts.push(buildPlainOverview(items, srcMeta, picked.showPts, { time: picked.showOvTime, mem: picked.showOvMem }));
        if (storyActive(srcMeta) && !storyOnCover(srcMeta)) parts.push(buildPlainStory(srcMeta));
        items.forEach(({ fi, pi }, i) => {
          const pObj = folders[fi].problems[pi];
          const st = _stateForLang(pObj, pObj.state || blankState());
          parts.push(buildPlainProblem(st, i + 1, {
            first: i === 0,                 // bài đầu nằm ngay dưới đầu đề/tổng quan (cùng trang 1) như đề mẫu
            flow: i > 0 && !picked.newPage, // tắt "mỗi bài một trang" -> các bài nối liền nhau
            showLimits: picked.showLimits,
            expMode: folders[fi].problems[pi].plainExpMode || 'col3',
            hideExp: folders[fi].problems[pi].plainExpHide || [],
            pts: plainPtsOf(folders[fi].problems[pi])
          }));
          { const sx = solHook.inlinePlain(st, i + 1, fi); if (sx) parts.push(sx); }
        });
        { const sa = solHook.afterPlain(items); if (sa) parts.push(sa); }

        const container = document.getElementById('printAllContainer');
        clearPrintCfgStyle();
        container.innerHTML = `<div class="plain-doc${getPlainFontCm() ? ' cm-all' : ''}${getPlainCodeColor() ? ' pl-cc' : ''}"><div class="pl-zoom" style="zoom:${(getPrintCfg('plain').scale / 100).toFixed(3)}">${parts.join('')}</div></div>`;

        // watermark (chữ/logo mờ lặp ở mọi trang): lấy cấu hình của bài đầu tiên có watermark, đặt ngoài .plain-doc để giữ nguyên màu/độ mờ
        for (const { fi, pi } of items) {
          const w = ((folders[fi].problems[pi].state || {}).wm) || {};
          const wm = window.__buildWatermarkOverlay ? window.__buildWatermarkOverlay(w) : null;
          if (!wm) continue;
          const pd = container.querySelector('.plain-doc');
          if (String(w['f-watermark-skipfirst']) === '1') { pd.style.position = 'relative'; pd.appendChild(wmWrapSkipFirst(wm)); }
          else pd.appendChild(wm);
          break;
        }

        // chân trang GIỐNG bản in đồ họa: đường kẻ mờ dần hai bên + "TRANG X / Y" ở giữa (ô lề trang — Chrome/Edge ≥ 131); không đầu trang
        const pc = getPrintCfg('plain');
        const none = 'content: none; background: none;';
        const cssStr = t => '"' + String(t).replace(/\\/g, '\\\\').replace(/"/g, '\\"').replace(/[\r\n]+/g, ' ') + '"';
        const lineBg = (dir, y) => `content: ""; background: linear-gradient(${dir}, rgba(148,163,184,0), #94A3B8) 0 ${y} / 100% .6pt no-repeat; -webkit-print-color-adjust: exact; print-color-adjust: exact;`;
        const hdrText = pc.hdrOn ? (pc.hdr || '').trim() : '';
        const ftrText = pc.ftrOn ? (pc.ftr || '').trim() : '';
        // đầu trang: đường kẻ mờ dần hai bên + chữ ở giữa (như bản đồ họa); mặc định không có ở trang đầu (trang đầu đã có đầu đề thi)
        const wHdr = Math.max(5, Math.ceil(hdrText.length * 0.2) + 1);
        const topBoxes = hdrText
          ? `@top-left { ${lineBg('90deg', '.5cm')} } @top-right { ${lineBg('270deg', '.5cm')} } @top-center { content: ${cssStr(hdrText)}; width: ${wHdr}cm; font-family: var(--font-ui, 'Fira Sans','Be Vietnam Pro',sans-serif); font-size: 10.5px; color: #94A3B8; text-align: center; vertical-align: bottom; padding-bottom: .5cm; white-space: nowrap; }`
          : `@top-left { ${none} } @top-center { ${none} } @top-right { ${none} }`;
        const topNone = `@top-left { ${none} } @top-center { ${none} } @top-right { ${none} }`;
        // chân trang: đường kẻ mờ dần hai bên + "TRANG X / Y" ở giữa, tên tổ chức ngay dưới số trang
        const wFtr = Math.max(3.4, Math.ceil(ftrText.length * 0.21) + 0.8);
        const botBoxes = `@bottom-left { ${lineBg('90deg', '.56cm')} } @bottom-right { ${lineBg('270deg', '.56cm')} }
          @bottom-center { content: ${cssStr(T('page') + ' ')} counter(page) " / " counter(pages)${ftrText ? ' "\\A " ' + cssStr(ftrText) : ''}; white-space: ${ftrText ? 'pre' : 'nowrap'}; width: ${ftrText ? wFtr : 3.4}cm; font-family: var(--font-ui, 'Fira Sans','Be Vietnam Pro',sans-serif); font-size: 10.5px; font-weight: 700; letter-spacing: .08em; text-transform: uppercase; line-height: 1.5; color: #334155; text-align: center; vertical-align: top; padding-top: .38cm; }`;
        const pmar = `${pc.mt}mm ${pc.mr}mm ${pc.mb}mm ${pc.ml}mm`;
        const psize = pc.enabled ? `size: ${pc.paper} ${pc.orient}; margin: ${pmar};` : '';
        const pzoom = pc.enabled ? `body.printing-plain #printAllContainer .plain-doc { zoom: ${(pc.scale / 100).toFixed(3)}; }` : '';
        const pageCss = `@media print { @page plainexam { ${psize} ${topBoxes} ${botBoxes} } @page plainexam:first { ${psize} ${pc.hdrFirst ? topBoxes : topNone} ${botBoxes} } ${pzoom} }`;
        let pst = document.getElementById('plainPageStyle');
        if (!pst) { pst = document.createElement('style'); pst.id = 'plainPageStyle'; document.head.appendChild(pst); }
        pst.textContent = pageCss;

        // chờ ảnh (nếu có) tải xong để không in ra khung trống
        await Promise.all(Array.from(container.querySelectorAll('img')).map(im => im.complete ? null : new Promise(r => { im.onload = im.onerror = r; setTimeout(r, 5000); })));
        const go = () => {
          document.body.classList.add('printing-all', 'printing-plain');
          window.print();
        };
        if (window.renderMathInElement) {
          setTimeout(() => {
            renderMathInElement(container, {
              delimiters: [{ left: '$$', right: '$$', display: true }, { left: '$', right: '$', display: false }],
              throwOnError: false
            });
            go();
          }, 100);
        } else go();
      }
      document.getElementById('btnPrintPlain').addEventListener('click', printPlain);
      document.getElementById('btnPrintAll').addEventListener('click', () => printAll(false));
      document.getElementById('btnPrintAnswerKey').addEventListener('click', () => printAll(true));
      document.getElementById('btnFreeOverview').addEventListener('click', () => window.__goDock && window.__goDock('fov'));
      window.addEventListener('afterprint', () => {
        document.title = DEFAULT_DOC_TITLE;
        document.body.classList.remove('printing-all', 'printing-plain');
        const plainPst = document.getElementById('plainPageStyle');
        if (plainPst) plainPst.remove();
        clearPrintCfgStyle();
        document.getElementById('printAllContainer').innerHTML = '';
        if (forceSolutionOverride) {
          forceSolutionOverride = false;
          renderPreview();
        }
      });

      // ---------- sample data reset ----------
      document.getElementById('btnSample').addEventListener('click', () => {
        renderPreview();
      });

      // ---------- init ----------
      function init() {
        const restored = loadFromLocalStorage();
        if (restored) {
          applyState(problems[activeProblemIdx].state);
        } else {
          renderIOForm();
          renderSubForm();
          renderPreview();
          problems[0].state = collectState();
        }
        renderFolderTabs();
        renderProblemTabs();
        syncOverviewSettingsUI();
        syncExamHeaderSettingsUI();
        window.__mainInitDone = true;
        window.__problemMetaBridge = {
          getProblems: () => problems,
          getActiveProblemIdx: () => activeProblemIdx,
          onTagsChanged: (mt) => {
            if (problems[activeProblemIdx]) {
              if (!problems[activeProblemIdx].state) problems[activeProblemIdx].state = collectState();
              problems[activeProblemIdx].state.metaTags = mt;
            }
            scheduleAutosave();
            if (document.body.classList.contains('v2-plain-view')) {
              const seg = document.querySelector('#v2ModeSeg button[data-m="plain"]');
              if (seg) renderPreview();
            }
          },
        };
        if (window.__problemTags && typeof window.__problemTags.set === 'function') {
          window.__problemTags.set((problems[activeProblemIdx] && problems[activeProblemIdx].state && problems[activeProblemIdx].state.metaTags) || null);
        }
        const ovEnabledEl = document.getElementById('ov-enabled');
        const ovNotesEl = document.getElementById('ov-notes');
        if (ovEnabledEl) ovEnabledEl.addEventListener('change', () => { settingsMeta().overviewEnabled = ovEnabledEl.checked; if (!printSettingsTarget) renderPreview(); scheduleAutosave(); });
        if (ovNotesEl) ovNotesEl.addEventListener('input', () => { settingsMeta().overviewNotes = ovNotesEl.value; scheduleAutosave(); });
        // cốt truyện / cảm hứng đề
        {
          const storyChanged = () => { drawStoryPreview(); if (!printSettingsTarget) renderPreview(); scheduleAutosave(); };
          const bindText = (id, key) => { const el = document.getElementById(id); if (el) el.addEventListener('input', () => { settingsMeta()[key] = el.value; storyChanged(); }); };
          bindText('story-title', 'storyTitle'); bindText('story-body', 'storyBody'); bindText('story-note', 'storyNote');
          const stEn = document.getElementById('story-enabled');
          if (stEn) stEn.addEventListener('change', () => { settingsMeta().storyEnabled = stEn.checked; storyChanged(); });
          const stSep = document.getElementById('story-sep');
          if (stSep) stSep.addEventListener('change', () => { settingsMeta().storySeparatePage = stSep.checked; storyChanged(); });
          document.querySelectorAll('#story-themes .story-sw').forEach(b => b.addEventListener('click', () => {
            settingsMeta().storyTheme = b.dataset.theme;
            document.querySelectorAll('#story-themes .story-sw').forEach(x => x.classList.toggle('on', x === b));
            storyChanged();
          }));
          // nút căn lề: gắn/đổi/bỏ thẻ [l]/[c]/[r]/[j] ở đầu các đoạn đang chọn trong ô nội dung
          const stBody = document.getElementById('story-body');
          document.querySelectorAll('#storyAlignBar .story-al-btn').forEach(btn => {
            btn.addEventListener('mousedown', e => e.preventDefault());
            btn.addEventListener('click', () => {
              if (!stBody) return;
              const a = btn.dataset.al, v = stBody.value.replace(/\r/g, '');
              const selS = stBody.selectionStart, selE = stBody.selectionEnd;
              const spans = []; let last = 0, mm; const sepRe = /\n[ \t]*\n+/g;
              while ((mm = sepRe.exec(v))) { spans.push([last, mm.index]); last = mm.index + mm[0].length; }
              spans.push([last, v.length]);
              const hit = spans.filter(([s, e]) => e > s && e >= selS && s <= selE);
              let out = v, newSel = selS;
              if (!hit.length) {
                if (!a) return;
                out = v.slice(0, selS) + `[${a}] ` + v.slice(selE); newSel = selS + 4;
              } else {
                for (let k = hit.length - 1; k >= 0; k--) {
                  const [s, e] = hit[k], seg = out.slice(s, e);
                  const m2 = /^(\s*>?[ \t]?)(?:\[(?:l|c|r|j|left|center|centre|right|justify)\][ \t]*)?/i.exec(seg);
                  out = out.slice(0, s) + m2[1] + (a ? `[${a}] ` : '') + seg.slice(m2[0].length) + out.slice(e);
                }
                newSel = Math.min(out.length, hit[0][0]);
              }
              stBody.value = out;
              stBody.focus(); stBody.setSelectionRange(newSel, newSel);
              stBody.dispatchEvent(new Event('input', { bubbles: true }));
            });
          });
          syncStorySettingsUI();
        }
        bindCoverSettings();
        const ioImgBelowToggleEl = document.getElementById('io-img-below-toggle');
        if (ioImgBelowToggleEl) ioImgBelowToggleEl.addEventListener('change', () => { examMeta.ioImageBelow = ioImgBelowToggleEl.checked; renderPreview(); scheduleAutosave(); });
        const headerEnabledEl = document.getElementById('f-header-enabled');
        if (headerEnabledEl) headerEnabledEl.addEventListener('change', () => {
          settingsMeta().examHeaderEnabled = headerEnabledEl.checked;
          if (!printSettingsTarget) renderPreview();
          scheduleAutosave();
        });
        Object.keys(EXAM_HEADER_FIELD_MAP).forEach(id => {
          const el = document.getElementById(id);
          if (el) el.addEventListener('input', () => {
            settingsMeta()[EXAM_HEADER_FIELD_MAP[id]] = el.value;
            if (!printSettingsTarget) renderPreview();
            scheduleAutosave();
          });
        });
        // ----- dấu mộc -----
        {
          const g = id => document.getElementById(id);
          const refreshStamp = () => { if (!printSettingsTarget) renderPreview(); scheduleAutosave(); };
          const en = g('f-stamp-enabled');
          if (en) en.addEventListener('change', () => { settingsMeta().stampEnabled = en.checked; refreshStamp(); });
          Object.keys(STAMP_SLIDERS).forEach(id => {
            const el = g(id); if (!el) return;
            const [k, , u] = STAMP_SLIDERS[id];
            el.addEventListener('input', () => {
              settingsMeta()[k] = parseFloat(el.value);
              const o = el.parentElement.querySelector('output'); if (o) o.textContent = el.value + u;
              refreshStamp();
            });
          });
          const file = g('f-stamp-file'), pick = g('f-stamp-pick'), clr = g('f-stamp-clear'), wh = g('f-stamp-white');
          if (pick && file) pick.addEventListener('click', () => file.click());
          if (file) file.addEventListener('change', async () => {
            const f = file.files && file.files[0]; if (!f) return;
            try {
              const sm = settingsMeta();
              sm.stampRaw = await stampLoadFile(f);
              await stampProcess(sm);
              sm.stampEnabled = true;
              syncStampSettingsUI(); refreshStamp();
            } catch (e) { alert('Không chèn được ảnh dấu: ' + e.message); }
            file.value = '';
          });
          if (clr) clr.addEventListener('click', () => { const sm = settingsMeta(); sm.stampRaw = ''; sm.stampImg = ''; syncStampSettingsUI(); refreshStamp(); });
          if (wh) wh.addEventListener('change', async () => { const sm = settingsMeta(); sm.stampRemoveWhite = wh.checked; await stampProcess(sm); syncStampSettingsUI(); refreshStamp(); });
        }
      }
      if (window.katex) { init(); }
      else { window.addEventListener('load', init); }

      // =====================================================================
      // V2 UPGRADE: icon mới · gom thanh công cụ · đánh số trang tùy ý · xem trước / in 2 chế độ
      // (chèn TRONG IIFE để dùng lại buildPlainProblem, printPlain, collectState...)
      // =====================================================================
      (function v2Upgrade() {
        const $id = id => document.getElementById(id);
        const P = {
          sparkles: '<path d="M9.5 4l1.3 3.2L14 8.5l-3.2 1.3L9.5 13 8.2 9.8 5 8.5l3.2-1.3z"/><path d="M18 12.5l.9 2.1 2.1.9-2.1.9-.9 2.1-.9-2.1-2.1-.9 2.1-.9z"/>',
          info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/>',
          file: '<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5M9 13h6M9 17h4"/>',
          io: '<path d="M4 8h14m-4-4 4 4-4 4M20 16H6m4-4-4 4 4 4"/>',
          list: '<path d="M3.5 6.5l1.5 1.5 2.5-3M3.5 12.5l1.5 1.5 2.5-3M3.5 18.5l1.5 1.5 2.5-3M11 6h10M11 12h10M11 18h10"/>',
          bulb: '<path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.6.5.9 1.1.9 1.9V16h5.2v-.1c0-.8.3-1.4.9-1.9A6 6 0 0 0 12 3z"/>',
          sliders: '<path d="M4 6h8M18 6h2M4 12h2M12 12h8M4 18h10M20 18h0"/><circle cx="15" cy="6" r="2"/><circle cx="9" cy="12" r="2"/><circle cx="17" cy="18" r="2"/>',
          printer: '<path d="M7 9V3h10v6"/><rect x="4" y="9" width="16" height="8" rx="2"/><path d="M7 14h10v7H7z"/>',
          printers: '<path d="M8 8V3h9v5"/><rect x="3" y="8" width="18" height="9" rx="2"/><path d="M7 13h10v8H7z"/>',
          text: '<path d="M5 7V5h14v2M12 5v14M9 19h6"/>',
          download: '<path d="M12 4v11m0 0-4-4m4 4 4-4M5 20h14"/>',
          upload: '<path d="M12 16V5m0 0-4 4m4-4 4 4M5 20h14"/>',
          inbox: '<path d="M4 13l2-8h12l2 8v6H4z"/><path d="M4 13h5l1 2h4l1-2h5"/>',
          plus: '<path d="M12 5v14M5 12h14"/>',
          code: '<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5M10 13l-2 2 2 2M14 13l2 2-2 2"/>',
          panel: '<rect x="3" y="4" width="18" height="16" rx="3"/><path d="M9 4v16"/>',
          key: '<path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.6.5.9 1.1.9 1.9V16h5.2v-.1c0-.8.3-1.4.9-1.9A6 6 0 0 0 12 3z"/>',
          table: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 10h18M9 10v10"/>',
          page: '<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M9 8h6M9 12h6"/>',
          hash: '<path d="M5 9h14M5 15h14M10 3 8 21M16 3l-2 18"/>',
          chev: '<path d="M6 9l6 6 6-6"/>',
          palette: '<circle cx="12" cy="12" r="9"/><circle cx="8.5" cy="10" r="1" fill="currentColor"/><circle cx="12" cy="7.5" r="1" fill="currentColor"/><circle cx="15.5" cy="10" r="1" fill="currentColor"/><path d="M12 21a2 2 0 0 1-1-3.7c.9-.6.5-2.3-1-2.3H8"/>',
          menu: '<path d="M4 6h16M4 12h16M4 18h16"/>'
        };
        const ic = n => `<svg class="v2-ic" viewBox="0 0 24 24" aria-hidden="true">${P[n]}</svg>`;
        const swapIcon = (el, name) => { if (!el) return; const old = el.querySelector('svg:not(.chevron), i'); const t = document.createElement('span'); t.style.display = 'inline-flex'; t.innerHTML = ic(name); if (old && !/hidden/.test(old.className || '')) old.replaceWith(t.firstChild); else el.prepend(t.firstChild); };

        // ---------- 1) Icon tab + tiêu đề panel ----------
        const TAB_IC = { import: 'sparkles', meta: 'info', body: 'file', io: 'io', sub: 'list', solution: 'file', solx: 'bulb', watermark: 'sliders' };
        document.querySelectorAll('#formPanel .poke-tab').forEach(t => {
          const k = t.getAttribute('data-tab'); const box = t.querySelector('.poke-tab-icon');
          if (box && TAB_IC[k]) box.innerHTML = k === 'import' ? '<i class="fa-solid fa-robot" aria-hidden="true" style="font-size:15px"></i>' : ic(TAB_IC[k]);
          if (k === 'watermark') t.querySelector('.poke-tab-label').textContent = 'Cài đặt';
          t.setAttribute('title', t.querySelector('.poke-tab-label').textContent);
        });
        document.querySelectorAll('#formPanel [data-panel]').forEach(p => {
          const k = p.getAttribute('data-panel'); const h = p.querySelector('.panel-heading-icon');
          if (h && TAB_IC[k]) h.innerHTML = k === 'import' ? '<i class="fa-solid fa-robot" aria-hidden="true"></i>' : ic(TAB_IC[k]);
        });

        // ---------- 2) Thanh trên: icon đồng nhất + gom nhóm In/Xuất ----------
        swapIcon($id('importDropdownToggle'), 'inbox');
        swapIcon($id('btnSample'), 'plus'); swapIcon($id('btnOpenImportText'), 'sparkles');
        swapIcon($id('btnOpenImportJSON'), 'code'); swapIcon($id('btnImportJSON'), 'upload');
        swapIcon($id('btnExportJSON'), 'download'); swapIcon($id('togglePanel'), 'panel');
        swapIcon($id('btnPrint'), 'printer');
        const imp = $id('importDropdownToggle'); if (imp) { const c = imp.querySelector('.chevron'); if (c) c.outerHTML = `<svg class="v2-ic chevron" viewBox="0 0 24 24" style="width:12px;height:12px">${P.chev}</svg>`; }

        const exp = $id('btnExportJSON');
        const dd = document.createElement('div');
        dd.className = 'hdr-dropdown'; dd.id = 'v2PrintDropdown';
        const items = [
          ['btnPrintAll', 'printers', 'In gộp cả đề'], ['btnPrintPlain', 'text', 'In đề thuần văn bản'],
          ['btnPrintAnswerKey', 'bulb', 'Xuất PDF đáp án'], ['btnFreeOverview', 'table', 'Tổng quan tự do'], null,
          ['btnPrintSetup', 'page', 'Lề / tỷ lệ in…'], ['v2PageNumGo', 'hash', 'Đánh số trang…']
        ];
        dd.innerHTML = `<button type="button" class="chip-btn hdr-dropdown-toggle" id="v2PrintToggle">${ic('printers')}<span>In &amp; xuất</span>${ic('chev').replace('class="v2-ic"', 'class="v2-ic chevron" style="width:12px;height:12px"')}</button>
          <div class="hdr-dropdown-menu">${items.map(it => it ? `<button type="button" class="hdr-dropdown-item" data-v2="${it[0]}">${ic(it[1])}${it[2]}</button>` : '<div class="hdr-dropdown-divider"></div>').join('')}</div>`;
        if (exp) exp.after(dd);
        ['btnPrintAll', 'btnPrintPlain', 'btnPrintAnswerKey', 'btnFreeOverview', 'btnPrintSetup'].forEach(id => $id(id) && $id(id).classList.add('v2-hide'));
        $id('v2PrintToggle').addEventListener('click', e => { e.stopPropagation(); dd.classList.toggle('open'); });
        document.addEventListener('click', e => { if (!dd.contains(e.target)) dd.classList.remove('open'); });
        dd.querySelectorAll('[data-v2]').forEach(b => b.addEventListener('click', () => {
          dd.classList.remove('open'); const id = b.getAttribute('data-v2');
          if (id === 'v2PageNumGo') {
            const tab = document.querySelector('#formPanel [data-tab="watermark"]'); if (tab) tab.click();
            const card = $id('v2PageNum'); if (card) card.scrollIntoView({ behavior: 'smooth', block: 'center' });
          } else $id(id) && $id(id).click();
        }));

        // ---------- 3) Đánh số trang tùy ý ----------
        const PN_KEY = 'examBuilder_pagenum_v1';
        const PN_DEF = { on: true, start: 1, total: 'auto', fixed: '', fmt: 'trang_xy', align: 'center', skipFirst: false };
        const pnGet = () => { try { return Object.assign({}, PN_DEF, JSON.parse(localStorage.getItem(PN_KEY) || '{}')); } catch (e) { return Object.assign({}, PN_DEF); } };
        const pnSet = c => { try { localStorage.setItem(PN_KEY, JSON.stringify(c)); } catch (e) { /* bỏ qua */ } };
        const FMT = { trang_xy: 'Trang X / Y', xy: 'X / Y', trang: 'Trang X', dash: '– X –', x: 'X' };
        const cssStr = t => '"' + String(t).replace(/\\/g, '\\\\').replace(/"/g, '\\"').replace(/[\r\n]+/g, ' ') + '"';
        function pnContent(c, forPreview) {
          const n = forPreview ? String(c.start) : 'counter(page)';
          const hasT = c.total !== 'none' && (c.fmt === 'trang_xy' || c.fmt === 'xy');
          let t = c.total === 'fixed' && String(c.fixed).trim() ? String(c.fixed).trim() : (forPreview ? 'Y' : 'counter(pages)');
          const isFixed = c.total === 'fixed' && String(c.fixed).trim();
          const lit = s => forPreview ? s : cssStr(s);
          const num = forPreview ? n : n, tot = forPreview ? t : (isFixed ? cssStr(t) : t);
          const parts = c.fmt === 'trang_xy' ? [lit(T('page') + ' '), num].concat(hasT ? [lit(' / '), tot] : [])
            : c.fmt === 'xy' ? [num].concat(hasT ? [lit(' / '), tot] : [])
              : c.fmt === 'trang' ? [lit(T('page') + ' '), num] : c.fmt === 'dash' ? [lit('– '), num, lit(' –')] : [num];
          return forPreview ? parts.join('') : parts.join(' ');
        }
        function pnCss(mode) {
          const c = pnGet(), plain = mode === 'plain';
          const none = 'content:none;background:none;';
          const font = "font-family:var(--font-ui, 'Fira Sans','Be Vietnam Pro',sans-serif);font-size:10.5px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;color:#334155;vertical-align:top;";
          let ftr = '';
          if (plain) { let s = {}; try { s = (JSON.parse(localStorage.getItem('examBuilder_printcfg_v1') || '{}') || {}).plain || {}; } catch (e) { s = {}; } ftr = s.ftrOn === false ? '' : String(s.ftr == null ? 'Ceoworldmaster & Ceodragonite' : s.ftr).trim(); }
          const mk = (hide) => {
            if (!c.on || hide) return '@bottom-left{' + none + '}@bottom-center{' + none + '}@bottom-right{' + none + '}';
            const num = pnContent(c, false);
            if (c.align === 'center') {
              const w = Math.max(3.4, Math.ceil(ftr.length * 0.21) + 0.8);
              return `@bottom-center{content:${num}${ftr ? ' "\\A " ' + cssStr(ftr) : ''};${font}text-align:center;padding-top:${ftr ? '.38' : '.6'}cm;white-space:${ftr ? 'pre' : 'nowrap'};width:${ftr ? w : 3.4}cm;line-height:1.5}`;
            }
            const box = c.align === 'left' ? 'left' : 'right', other = box === 'left' ? 'right' : 'left';
            return `@bottom-${box}{content:${num};background:none;${font}text-align:${box};padding-top:.6cm;white-space:nowrap}@bottom-${other}{${none}}@bottom-center{${none}}`;
          };
          const a = plain ? 'plainexam' : '', b = plain ? 'plainexam:first' : ':first';
          const reset = (+c.start > 1 || +c.start < 1) ? `body{counter-reset:page ${parseInt(c.start, 10) || 1}}` : '';
          return `@media print{${reset}@page${a ? ' ' + a : ''}{${mk(false)}}@page ${b}{${mk(c.skipFirst)}}}`;
        }
        function applyPnStyle() {
          const old = $id('v2PageNumStyle'); if (old) old.remove();
          const b = document.body.classList; const mode = b.contains('printing-plain') ? 'plain' : 'other';
          const st = document.createElement('style'); st.id = 'v2PageNumStyle'; st.textContent = pnCss(mode); document.head.appendChild(st);
        }
        const nativePrint = window.print.bind(window);
        window.print = function () { applyPnStyle(); nativePrint(); };
        window.__v2Pn = { get: pnGet, label: c => pnContent(c, true) };
        window.addEventListener('afterprint', () => { const s = $id('v2PageNumStyle'); if (s) s.remove(); });

        const wmPanel = document.querySelector('#formPanel [data-panel="watermark"]');
        if (wmPanel) {
          const card = document.createElement('div'); card.className = 'v2-card'; card.id = 'v2PageNum';
          const c0 = pnGet();
          const opt = (v, t, cur) => `<option value="${v}"${cur === v ? ' selected' : ''}>${t}</option>`;
          card.innerHTML = `<div class="v2-card-t">${ic('hash')}Đánh số trang</div>
            <label class="v2-switch"><span>Hiện số trang ở chân trang khi in</span><input type="checkbox" data-k="on"${c0.on ? ' checked' : ''}></label>
            <div class="v2-grid2" style="margin-top:.9rem">
              <label class="v2-f"><span>Bắt đầu từ trang số</span><input type="number" data-k="start" min="1" max="9999" step="1" value="${c0.start}"></label>
              <label class="v2-f"><span>Kiểu hiển thị</span><select data-k="fmt">${Object.keys(FMT).map(k => opt(k, FMT[k], c0.fmt)).join('')}</select></label>
              <label class="v2-f"><span>Tổng số trang (Y)</span><select data-k="total">${opt('auto', 'Tự động (đếm theo bản in)', c0.total)}${opt('fixed', 'Nhập số cố định', c0.total)}${opt('none', 'Không hiện tổng', c0.total)}</select></label>
              <label class="v2-f" id="v2FixedWrap"><span>Số trang tổng</span><input type="number" data-k="fixed" min="1" max="9999" step="1" placeholder="VD: 12" value="${c0.fixed}"></label>
            </div>
            <div style="display:flex;align-items:center;justify-content:space-between;gap:.8rem;margin-top:.9rem;flex-wrap:wrap">
              <div class="v2-seg" id="v2Align">${[['left', 'Trái'], ['center', 'Giữa'], ['right', 'Phải']].map(a => `<button type="button" data-a="${a[0]}" class="${c0.align === a[0] ? 'on' : ''}">${a[1]}</button>`).join('')}</div>
              <label class="v2-switch" style="gap:.6rem"><span>Ẩn ở trang đầu</span><input type="checkbox" data-k="skipFirst"${c0.skipFirst ? ' checked' : ''}></label>
            </div>
            <div class="v2-pnprev"><i></i><div id="v2PnSample" style="text-align:center"></div></div>
            <p class="v2-hint">Áp dụng cho mọi kiểu in (bài đang mở, in gộp, đề thuần văn bản, đáp án). Khi bắt đầu từ trang khác 1 và muốn hiện tổng, hãy chọn “Nhập số cố định” (vd: đề thuộc tập 12 trang). Cần Chrome/Edge 131 trở lên; trong hộp thoại in nhớ tắt “Đầu trang và chân trang” của trình duyệt.</p>`;
          wmPanel.insertBefore(card, wmPanel.firstChild);
          const q = k => card.querySelector('[data-k="' + k + '"]');
          const sync = () => {
            const c = pnGet();
            $id('v2FixedWrap').style.display = c.total === 'fixed' ? '' : 'none';
            const s = $id('v2PnSample'); s.textContent = c.on ? pnContent(c, true) : '(không đánh số)';
            s.style.textAlign = c.align; s.style.opacity = c.on ? 1 : .45;
          };
          const save = () => {
            const c = pnGet();
            c.on = q('on').checked; c.skipFirst = q('skipFirst').checked; c.fmt = q('fmt').value; c.total = q('total').value;
            c.start = Math.max(1, Math.min(9999, parseInt(q('start').value, 10) || 1)); c.fixed = q('fixed').value;
            pnSet(c); sync();
          };
          card.querySelectorAll('[data-k]').forEach(el => el.addEventListener('input', save));
          card.querySelectorAll('#v2Align button').forEach(b => b.addEventListener('click', () => {
            const c = pnGet(); c.align = b.getAttribute('data-a'); pnSet(c);
            card.querySelectorAll('#v2Align button').forEach(x => x.classList.toggle('on', x === b)); sync();
          }));
          sync();
        }

        // ---------- 4) Xem trước 2 chế độ + in từng chế độ ----------
        const sec = document.querySelector('#layoutGrid > section.flex');
        const frame = sec && sec.querySelector('.poke-tablet-frame');
        if (sec && frame) {
          sec.classList.remove('justify-center'); sec.classList.add('flex-col', 'items-center', 'gap-3');
          const bar = document.createElement('div'); bar.className = 'v2-prevbar no-print';
          bar.innerHTML = `<div class="v2-seg" id="v2ModeSeg"><button type="button" data-m="color" class="on">${ic('palette')}Bản màu</button><button type="button" data-m="plain">${ic('text')}Văn bản thuần</button></div>
            <span class="grow"></span>
            <button type="button" class="v2-pbtn" id="v2PrintColor" title="In / xuất PDF bài đang mở với đầy đủ màu sắc">${ic('printer')}In bản màu</button>
            <button type="button" class="v2-pbtn pri" id="v2PrintPlain" title="In bài đang mở dạng đề thi giấy: đen trắng, không trang trí">${ic('text')}In văn bản thuần</button>`;
          sec.insertBefore(bar, frame);
          const host = document.createElement('div'); host.id = 'plainPreview'; host.className = 'no-print'; frame.after(host);
          const colorMultiHost = document.createElement('div'); colorMultiHost.id = 'colorMultiPreview'; colorMultiHost.className = 'no-print hidden';
          const colorSingleFront = document.createElement('div'); colorSingleFront.id = 'colorSingleFront'; colorSingleFront.className = 'no-print hidden';
          const origSheet = document.getElementById('printSheet');
          if (origSheet && origSheet.parentElement) {
            origSheet.before(colorSingleFront);
            origSheet.after(colorMultiHost);
          }
          const drawColorSingleFront = () => {
            const isPlain = document.body.classList.contains('v2-plain-view');
            if (isPlain || multiPreviewOn) {
              colorSingleFront.classList.add('hidden');
              colorSingleFront.innerHTML = '';
              return;
            }
            const locMeta = (typeof _metaForLang === 'function') ? _metaForLang(examMeta) : examMeta;
            const frontChunks = [];
            if (coverActive(examMeta)) frontChunks.push(`<div class="pt-cm-page">${buildCoverPage(locMeta)}</div>`);
            if (storyActive(examMeta) && !storyOnCover(examMeta)) frontChunks.push(`<div class="pt-cm-page">${buildStoryPage(locMeta)}</div>`);
            if (!frontChunks.length) {
              colorSingleFront.classList.add('hidden');
              colorSingleFront.innerHTML = '';
              return;
            }
            colorSingleFront.innerHTML = frontChunks.join('');
            colorSingleFront.classList.remove('hidden');
            if (window.renderMathInElement) {
              try { renderMathInElement(colorSingleFront, { delimiters: [{ left: '$$', right: '$$', display: true }, { left: '$', right: '$', display: false }], throwOnError: false }); } catch (e) { /* bỏ qua */ }
            }
          };
          window.__drawColorSingleFront = drawColorSingleFront;
          let timer = null;
          let multiPreviewOn = false;
          let renderingColorMulti = false;
          const drawColorMulti = () => {
            if (renderingColorMulti || !multiPreviewOn || document.body.classList.contains('v2-plain-view')) return;
            renderingColorMulti = true;
            const liveSheet = document.getElementById('printSheet');
            const savedIdx = activeProblemIdx;
            const savedState = collectState();
            if (problems[savedIdx]) problems[savedIdx].state = savedState;
            const chunks = [];
            try {
              const locMeta = (typeof _metaForLang === 'function') ? _metaForLang(examMeta) : examMeta;
              const items = problems.map((_, i) => ({ fi: activeFolderIdx, pi: i }));
              if (coverActive(examMeta)) chunks.push(`<div class="pt-cm-page">${buildCoverPage(locMeta)}</div>`);
              if (examMeta.overviewEnabled) chunks.push(`<div class="pt-cm-page">${buildOverviewHTML(items, locMeta)}</div>`);
              if (storyActive(examMeta) && !storyOnCover(examMeta) && (examMeta.storySeparatePage || !examMeta.overviewEnabled)) {
                chunks.push(`<div class="pt-cm-page">${buildStoryPage(locMeta)}</div>`);
              }
              problems.forEach((pr, i) => {
                try {
                  activeProblemIdx = i;
                  const pState = _stateForLang(pr, pr.state || blankState());
                  applyState(pState);
                  if (typeof _rp === 'function') _rp();
                  const cloneNode = liveSheet.cloneNode(true);
                  cloneNode.id = `printSheet-mp-${i}`;
                  cloneNode.classList.remove('hidden');
                  cloneNode.style.display = '';
                  if (i < problems.length - 1) {
                    cloneNode.querySelectorAll('.ef-end-block').forEach((n) => n.remove());
                  }
                  const html = cloneNode.outerHTML
                    .replace(/<div class="mt-10 pt-4 border-t border-stone-100[^"]*">\s*<span class="footer-page-count"><\/span>\s*<\/div>/, '');
                  chunks.push(`<div class="pt-cm-page">${html}</div>`);
                } catch (pe) {
                  chunks.push(`<div class="pt-cm-page" style="padding:1rem;color:#DC2626">Bài ${i + 1}: ${esc(pe.message)}</div>`);
                }
              });
            } catch (e) {
              chunks.push(`<div style="padding:1rem;color:#DC2626">Không dựng được bản màu nhiều bài: ${esc(e.message)}</div>`);
            } finally {
              activeProblemIdx = savedIdx;
              applyState(savedState);
              renderingColorMulti = false;
            }
            colorMultiHost.innerHTML = chunks.join('');
            if (liveSheet) liveSheet.classList.add('hidden');
            colorMultiHost.classList.remove('hidden');
            if (window.renderMathInElement) {
              renderMathInElement(colorMultiHost, { delimiters: [{ left: '$$', right: '$$', display: true }, { left: '$', right: '$', display: false }], throwOnError: false });
            }
          };
          const syncMultiVisibility = () => {
            const liveSheet = document.getElementById('printSheet');
            const isPlain = document.body.classList.contains('v2-plain-view');
            if (multiPreviewOn && !isPlain) {
              colorSingleFront.classList.add('hidden');
              drawColorMulti();
            } else {
              colorMultiHost.classList.add('hidden');
              if (liveSheet) liveSheet.classList.remove('hidden');
              drawColorSingleFront();
            }
            if (multiPreviewOn && isPlain) drawPlain();
          };
          const drawPlain = () => {
            if (!document.body.classList.contains('v2-plain-view')) return;
            try {
              const cur = problems[activeProblemIdx], st = collectState();
              if (cur) cur.state = st;
              const locMeta = (typeof _metaForLang === 'function') ? _metaForLang(examMeta) : examMeta;
              let pre = '';
              if (coverActive(examMeta)) pre += buildPlainCover(locMeta);
              if (examMeta.examHeaderEnabled) pre += buildPlainHeader(locMeta, problems.length);
              const itemsForOv = multiPreviewOn
                ? problems.map((_, i) => ({ fi: activeFolderIdx, pi: i }))
                : [{ fi: activeFolderIdx, pi: activeProblemIdx }];
              if (examMeta.overviewEnabled) pre += buildPlainOverview(itemsForOv, locMeta, true);
              if (storyActive(examMeta) && !storyOnCover(examMeta)) pre += buildPlainStory(locMeta);
              const _plainSt = (pr, rawSt) => _stateForLang(pr, rawSt);
              const renderOnePlain = (pr, i, flowFlag) => {
                try {
                  const safePr = pr || { plainExpMode: 'col3', plainExpHide: [] };
                  const raw = (i === activeProblemIdx) ? st : (safePr.state || blankState());
                  return buildPlainProblem(_plainSt(safePr, raw), i + 1, {
                    first: i === 0 || !flowFlag,
                    flow: flowFlag,
                    showLimits: true,
                    expMode: safePr.plainExpMode || 'col3',
                    hideExp: Array.isArray(safePr.plainExpHide) ? safePr.plainExpHide : [],
                    pts: plainPtsOf(safePr),
                  });
                } catch (pe) {
                  return `<div style="padding:1rem;color:#DC2626">Bài ${i + 1}: ${esc(pe.message)}</div>`;
                }
              };
              const bodyHtml = multiPreviewOn
                ? problems.map((pr, i) => renderOnePlain(pr, i, true)).join('<hr class="pl-sep" style="border:0;border-top:1px dashed #CBD5E1;margin:1.6rem 0">')
                : renderOnePlain(cur, activeProblemIdx, false);
              host.innerHTML = '<div class="plain-doc' + (getPlainFontCm() ? ' cm-all' : '') + (getPlainCodeColor() ? ' pl-cc' : '') + '"><div class="pl-zoom">' + pre + bodyHtml + '</div></div>';
              {
                const pd = host.querySelector('.plain-doc');
                const wCfg = (st && st.wm) || {};
                const wmPl = (pd && window.__buildWatermarkOverlay) ? window.__buildWatermarkOverlay(wCfg) : null;
                if (wmPl && pd) {
                  pd.style.position = 'relative';
                  const node = String(wCfg['f-watermark-skipfirst']) === '1' ? wmWrapSkipFirst(wmPl) : wmPl;
                  node.dataset.wmSig = window.__wmSigOf ? window.__wmSigOf(wCfg) : JSON.stringify(wCfg);
                  pd.insertBefore(node, pd.firstChild);
                }
              }
              if (window.renderMathInElement) renderMathInElement(host, { delimiters: [{ left: '$$', right: '$$', display: true }, { left: '$', right: '$', display: false }], throwOnError: false });
              // Append end-of-exam / QR block SYNCHRONOUSLY so #plainPreview never flashes without it or shrinks height!
              if (typeof window.__syncEndBlockNow === 'function') window.__syncEndBlockNow();
            } catch (e) { host.textContent = 'Không dựng được bản thuần văn bản: ' + e.message; }
          };
          window.__redrawPlainNow = () => {
            if (document.body.classList.contains('v2-plain-view')) drawPlain();
          };
          window.__previewMultiPlain = (force) => {
            multiPreviewOn = typeof force === 'boolean' ? force : !multiPreviewOn;
            syncMultiVisibility();
            if (!multiPreviewOn && document.body.classList.contains('v2-plain-view')) drawPlain();
            return multiPreviewOn;
          };
          window.__getFolderProblemCount = () => problems.length;
          window.__slideOrganizerBridge = {
            getAll: () => {
              if (problems[activeProblemIdx]) problems[activeProblemIdx].state = collectState();
              syncCurrentIntoFolder();
              return {
                activeFolderIdx,
                folders: folders.map((f, fi) => ({
                  fi,
                  name: f.name,
                  activeProblemIdx: f.activeProblemIdx || 0,
                  problems: (f.problems || []).map((p, pi) => {
                    const meta = (p.state && p.state.meta) || {};
                    const body = (p.state && p.state.body) || {};
                    const rawSnip = String(body['f-desc'] || body['f-requirement'] || '').replace(/\[[^\]]+\]/g, ' ').replace(/\s+/g, ' ').trim();
                    const subs = (p.state && Array.isArray(p.state.sub) ? p.state.sub.length : 0);
                    const ios = (p.state && Array.isArray(p.state.io) ? p.state.io.filter(t => (t.input || '').trim() || (t.output || '').trim()).length : 0);
                    return {
                      pi,
                      name: meta['f-title'] || p.name || `Bài ${pi + 1}`,
                      code: meta['f-code'] || '',
                      file: meta['f-file'] || '',
                      time: meta['f-time'] || '',
                      snippet: rawSnip.slice(0, 140),
                      subs,
                      ios,
                      metaTags: (p.state && p.state.metaTags) || null,
                    };
                  }),
                })),
              };
            },
            switchFolder: (fi) => {
              if (!folders[fi]) return;
              if (problems[activeProblemIdx]) problems[activeProblemIdx].state = collectState();
              syncCurrentIntoFolder();
              loadFolderIntoCurrent(fi);
              renderFolderTabs();
              renderProblemTabs();
              applyState(problems[activeProblemIdx] ? problems[activeProblemIdx].state : blankState());
              syncMultiVisibility();
            },
            openProblem: (fi, pi) => {
              if (!folders[fi]) return;
              if (fi !== activeFolderIdx) {
                if (problems[activeProblemIdx]) problems[activeProblemIdx].state = collectState();
                syncCurrentIntoFolder();
                loadFolderIntoCurrent(fi);
                renderFolderTabs();
              }
              if (problems[pi]) {
                activeProblemIdx = pi;
                renderProblemTabs();
                applyState(problems[pi].state || blankState());
                syncMultiVisibility();
              }
            },
            reorderFolder: (from, to) => {
              if (from === to || !folders[from] || !folders[to]) return;
              reorderFolders(from, to);
            },
            reorderProblem: (fi, from, to) => {
              if (!folders[fi] || from === to) return;
              if (fi !== activeFolderIdx) {
                if (problems[activeProblemIdx]) problems[activeProblemIdx].state = collectState();
                syncCurrentIntoFolder();
                loadFolderIntoCurrent(fi);
              }
              reorderProblems(from, to);
              syncMultiVisibility();
            },
          };
          window.__printExamVariants = (variants, mode) => {
            if (!Array.isArray(variants) || !variants.length) return;
            const isPlain = mode !== 'color';
            const container = document.getElementById('printAllContainer');
            if (!container) return;
            const savedIdx = activeProblemIdx;
            const savedState = collectState();
            if (problems[savedIdx]) problems[savedIdx].state = savedState;
            const liveSheet = document.getElementById('printSheet');
            const outParts = [];
            try {
              variants.forEach((v, vi) => {
                const badgeHtml = `<div style="display:flex;justify-content:flex-end;margin:.35rem 0 .7rem;break-inside:avoid"><div style="border:2px solid #0F172A;border-radius:6px;padding:.24rem .8rem;font-weight:900;font-size:.92rem;letter-spacing:.08em;background:#FFFFFF;color:#0F172A">MÃ ĐỀ ${esc(v.code)}</div></div>`;
                const order = Array.isArray(v.order) && v.order.length ? v.order : problems.map((_, i) => i);
                if (isPlain) {
                  let html = '';
                  if (examMeta.examHeaderEnabled) html += buildPlainHeader(examMeta, order.length);
                  html += badgeHtml;
                  const ovItems = order.map((pi) => ({ fi: activeFolderIdx, pi }));
                  if (examMeta.overviewEnabled) html += buildPlainOverview(ovItems, examMeta, true);
                  html += order.map((pi, k) => {
                    const pr = problems[pi];
                    return buildPlainProblem(_stateForLang(pr, (pr && pr.state) || blankState()), k + 1, {
                      first: k === 0,
                      flow: true,
                      showLimits: true,
                      expMode: (pr && pr.plainExpMode) || 'col3',
                      hideExp: (pr && pr.plainExpHide) || [],
                      pts: pr ? plainPtsOf(pr) : '',
                    });
                  }).join('');
                  const efHtml = document.getElementById('efEndSingle') ? document.getElementById('efEndSingle').outerHTML.replace('id="efEndSingle"', '') : '';
                  outParts.push(`<div class="print-multi-page${vi > 0 ? ' page-break' : ''}"><div class="plain-doc${getPlainFontCm() ? ' cm-all' : ''}${getPlainCodeColor() ? ' pl-cc' : ''}"><div class="pl-zoom" style="zoom:${(getPrintCfg('plain').scale / 100).toFixed(3)}">${html}${efHtml}</div></div></div>`);
                } else {
                  let html = '';
                  let badgePlaced = false;
                  const ovItems = order.map((pi) => ({ fi: activeFolderIdx, pi }));
                  if (examMeta.overviewEnabled) {
                    const ovNode = document.createElement('div');
                    ovNode.innerHTML = buildOverviewHTML(ovItems, examMeta);
                    const hdr = ovNode.querySelector('.exam-header-band, .official-exam-header, #examHeaderBlock');
                    if (hdr) { hdr.insertAdjacentHTML('afterend', badgeHtml); badgePlaced = true; }
                    html += ovNode.innerHTML;
                  }
                  order.forEach((pi, k) => {
                    const pr = problems[pi];
                    applyState((pr && pr.state) || blankState());
                    const cloneNode = liveSheet.cloneNode(true);
                    cloneNode.id = `printSheet-v-${vi}-${k}`;
                    if (k === 0 && !badgePlaced) {
                      const hdr = cloneNode.querySelector('.exam-header-band, .official-exam-header, header');
                      if (hdr) hdr.insertAdjacentHTML('afterend', badgeHtml);
                      else cloneNode.insertAdjacentHTML('afterbegin', badgeHtml);
                      badgePlaced = true;
                    }
                    if (k < order.length - 1) {
                      cloneNode.querySelectorAll('.ef-end-block').forEach((n) => n.remove());
                    }
                    const sheetHtml = cloneNode.outerHTML
                      .replace('<span class="footer-page-count"></span>', `<span class="footer-page-count">${esc(T('problemOf', k + 1, order.length))} · Mã đề ${esc(v.code)}</span>`);
                    html += `<div class="print-multi-page${k > 0 ? ' page-break' : ''}">${sheetHtml}</div>`;
                  });
                  outParts.push(`<div class="${vi > 0 ? 'page-break' : ''}">${html}</div>`);
                }
              });
            } finally {
              activeProblemIdx = savedIdx;
              applyState(savedState);
            }
            container.dataset.efManual = '1';
            container.innerHTML = outParts.join('');
            document.title = sanitizeFileTitle(
              (examMeta.examHeaderName || folders[activeFolderIdx].name || 'de-thi') +
              '-ma-' + variants.map((v) => v.code).join('-'),
            );
            const go = () => {
              document.body.classList.add('printing-all');
              if (isPlain) document.body.classList.add('printing-plain');
              window.print();
            };
            if (window.renderMathInElement) {
              setTimeout(() => {
                renderMathInElement(container, {
                  delimiters: [{ left: '$$', right: '$$', display: true }, { left: '$', right: '$', display: false }],
                  throwOnError: false,
                });
                go();
              }, 120);
            } else go();
          };
          function absolutizeHtmlImages(html) {
            try {
              const tmp = document.createElement('div');
              tmp.innerHTML = html;
              tmp.querySelectorAll('img[src]').forEach((img) => {
                const raw = img.getAttribute('src') || '';
                if (!raw || /^(data:|blob:|https?:|\/\/)/i.test(raw)) return;
                try {
                  img.setAttribute('src', new URL(raw, window.location.href).href);
                } catch {}
              });
              return tmp.innerHTML;
            } catch {
              return html;
            }
          }
          function collectPdfStylesAndFonts() {
            const fontLinks = Array.from(document.querySelectorAll('link[rel="stylesheet"]'))
              .map((l) => l.getAttribute('href') || '')
              .filter((href) => /fonts\.googleapis|katex|computer-modern|font-awesome/i.test(href));
            const styleCss = Array.from(document.querySelectorAll('style'))
              .filter((s) => !/poke-bg|poke-cursor|tour/i.test(s.id || ''))
              .map((s) => s.textContent || '')
              .join('\n');
            const rootStyle = getComputedStyle(document.documentElement);
            const varNames = [
              '--font-doc', '--font-title', '--font-mono', '--font-ui',
              '--teal', '--teal-pale', '--amber-deep', '--ink', '--soft', '--line',
              '--doc-fs', '--doc-lh', '--h-scale',
            ];
            const collected = new Map();
            varNames.forEach((name) => {
              const val = rootStyle.getPropertyValue(name).trim();
              if (val) collected.set(name, val);
            });
            // Also grab ALL custom CSS properties set inline on :root (from Font/Setting tab)
            const inlineStyle = document.documentElement.style;
            for (let i = 0; i < inlineStyle.length; i++) {
              const prop = inlineStyle[i];
              if (prop.startsWith('--')) {
                const val = inlineStyle.getPropertyValue(prop).trim();
                if (val) collected.set(prop, val);
              }
            }
            const rootVars = Array.from(collected.entries())
              .map(([k, v]) => `${k}: ${v};`)
              .join(' ');
            const baseOrigin = window.location.href.replace(/[^/]*([?#].*)?$/, '');
            return { fontLinks, styleCss, rootVars, baseOrigin };
          }
          window.__exportShareFolder = (scope) => {
            const liveState = collectState();
            if (problems[activeProblemIdx]) problems[activeProblemIdx].state = liveState;
            syncCurrentIntoFolder();
            const f = folders[activeFolderIdx];
            const isFolder = scope === 'folder';
            const curProb = f.problems[activeProblemIdx];
            const liveTitle = (liveState.meta && liveState.meta['f-title'] && liveState.meta['f-title'].trim())
              || (curProb && curProb.name)
              || 'Bài thi chia sẻ';
            const pickedProblems = isFolder
              ? JSON.parse(JSON.stringify(f.problems))
              : [{
                  id: (curProb && curProb.id) || `p_${Date.now()}`,
                  name: liveTitle,
                  state: JSON.parse(JSON.stringify(liveState)),
                  plainExpMode: (curProb && curProb.plainExpMode) || 'col3',
                  plainExpHide: (curProb && curProb.plainExpHide) || [],
                }];
            const title = isFolder
              ? ((f.examMeta && f.examMeta.examHeaderName) || f.name || 'Đề thi chia sẻ')
              : liveTitle;
            return {
              title,
              count: pickedProblems.length,
              scope: isFolder ? 'folder' : 'current',
              folderData: {
                scope: isFolder ? 'folder' : 'current',
                name: isFolder ? f.name : liveTitle,
                examMeta: JSON.parse(JSON.stringify(f.examMeta || defaultExamMeta())),
                activeProblemIdx: isFolder ? Math.min(activeProblemIdx, Math.max(0, pickedProblems.length - 1)) : 0,
                problems: pickedProblems,
                extra: {
                  plainFontCm: localStorage.getItem('techai_plain_font_v2') || '0',
                  examFooter: localStorage.getItem('printpdf_exam_footer_v1') || '',
                  dockOpts: localStorage.getItem('examBuilder_dockopts_v1') || '',
                  pageNum: localStorage.getItem('examBuilder_pagenum_v1') || '',
                  prevMode: document.body.classList.contains('v2-plain-view') ? 'plain' : 'color',
                },
              },
            };
          };
          window.__importShareFolder = (folderData, shareId) => {
            if (!folderData || !Array.isArray(folderData.problems) || !folderData.problems.length) return false;
            const hadUserData = Boolean(localStorage.getItem(STORAGE_KEY));
            try {
              const ex = folderData.extra || {};
              if (ex.plainFontCm !== undefined) localStorage.setItem('techai_plain_font_v2', ex.plainFontCm);
              if (ex.examFooter) localStorage.setItem('printpdf_exam_footer_v1', ex.examFooter);
              if (ex.dockOpts) localStorage.setItem('examBuilder_dockopts_v1', ex.dockOpts);
              if (ex.pageNum) localStorage.setItem('examBuilder_pagenum_v1', ex.pageNum);
              if (ex.prevMode) localStorage.setItem('examBuilder_prevmode', ex.prevMode);
            } catch {}
            if (problems[activeProblemIdx]) problems[activeProblemIdx].state = collectState();
            syncCurrentIntoFolder();

            const targetId = `share_${shareId || Date.now()}`;
            const newFolder = {
              id: targetId,
              name: folderData.name || 'Đề chia sẻ',
              examMeta: Object.assign(defaultExamMeta(), folderData.examMeta || {}),
              activeProblemIdx: Math.min(Math.max(0, Number(folderData.activeProblemIdx) || 0), folderData.problems.length - 1),
              problems: JSON.parse(JSON.stringify(folderData.problems)),
            };

            const existingIdx = folders.findIndex((x) => x && x.id === targetId);
            const looksLikeDefaultSample = (() => {
              if (!(folders.length === 1 && folders[0].problems && folders[0].problems.length === 1)) return false;
              const titleTmp = String((folders[0].problems[0].state && folders[0].problems[0].state.meta && folders[0].problems[0].state.meta['f-title']) || folders[0].problems[0].name || '');
              return titleTmp.includes('Dragonite Thu Hoạch Táo') || titleTmp.includes('Pikachu Sạc Năng Lượng');
            })();
            if (__SHARE_PARAM_ID) {
              // Isolated share session: ALWAYS show only the shared exam & never touch main exams!
              folders.splice(0, folders.length, newFolder);
              activeFolderIdx = 0;
            } else if (existingIdx !== -1) {
              folders[existingIdx] = newFolder;
              activeFolderIdx = existingIdx;
            } else if ((!hadUserData && folders.length === 1) || looksLikeDefaultSample) {
              // Replace default sample folder completely so ONLY the shared exam shows!
              folders.splice(0, folders.length, newFolder);
              activeFolderIdx = 0;
            } else {
              folders.unshift(newFolder);
              activeFolderIdx = 0;
            }

            loadFolderIntoCurrent(activeFolderIdx);
            renderFolderTabs();
            renderProblemTabs();
            syncExamHeaderSettingsUI();
            syncOverviewSettingsUI();
            const targetState = problems[activeProblemIdx] && problems[activeProblemIdx].state
              ? problems[activeProblemIdx].state
              : blankState();
            applyState(targetState);
            renderPreview();

            // Persist to isolated share session key (never touches examBuilder_autosave_v2 on main app)
            try {
              localStorage.setItem(STORAGE_KEY, JSON.stringify({ folders, activeFolderIdx }));
            } catch {}

            const wantMode = (folderData.extra && folderData.extra.prevMode) === 'plain' ? 'plain' : 'color';
            setMode(wantMode);
            if (wantMode === 'plain') {
              setTimeout(drawPlain, 40);
            }
            scheduleAutosave();
            return true;
          };
          window.__buildShareHTML = (scope) => {
            const isFolder = scope === 'folder';
            const savedIdx = activeProblemIdx;
            const savedState = collectState();
            if (problems[savedIdx]) problems[savedIdx].state = savedState;
            const list = isFolder ? problems : [problems[savedIdx]].filter(Boolean);
            const title = isFolder
              ? (examMeta.examHeaderName || folders[activeFolderIdx].name || 'Đề thi Tin học')
              : ((savedState.meta && savedState.meta['f-title']) || (problems[savedIdx] && problems[savedIdx].name) || 'Bài thi Tin học');
            let htmlPlain = '';
            let htmlColor = '';
            try {
              // 1) Plain text HTML (exact .plain-doc markup + cover + header + overview + story)
              let pInner = '';
              if (coverActive(examMeta)) pInner += buildPlainCover(examMeta);
              if (examMeta.examHeaderEnabled) pInner += buildPlainHeader(examMeta, list.length);
              if (isFolder && examMeta.overviewEnabled) {
                pInner += buildPlainOverview(problems.map((_, i) => ({ fi: activeFolderIdx, pi: i })), examMeta, true);
              }
              if (storyActive(examMeta) && !storyOnCover(examMeta)) pInner += buildPlainStory(examMeta);
              pInner += list.map((pr, k) => buildPlainProblem(_stateForLang(pr, (pr && pr.state) || blankState()), isFolder ? k + 1 : savedIdx + 1, {
                first: k === 0,
                flow: isFolder,
                showLimits: true,
                expMode: (pr && pr.plainExpMode) || 'col3',
                hideExp: (pr && pr.plainExpHide) || [],
                pts: pr ? plainPtsOf(pr) : '',
              })).join('<hr class="pl-sep" style="border:0;border-top:1px dashed #CBD5E1;margin:1.4rem 0">');
              const efNode = document.getElementById('efEndSingle');
              const efMarkup = efNode ? efNode.outerHTML.replace(/id="efEndSingle"/g, '') : '';
              htmlPlain = absolutizeHtmlImages(`<div class="plain-doc${getPlainFontCm() ? ' cm-all' : ''}${getPlainCodeColor() ? ' pl-cc' : ''}"><div class="pl-zoom">${pInner}${efMarkup}</div></div>`);

              // 2) Color HTML (exact #printSheet clone + cover + overview + story)
              const liveSheet = document.getElementById('printSheet');
              const parts = [];
              if (coverActive(examMeta)) parts.push(buildCoverPage(examMeta));
              if (isFolder && examMeta.overviewEnabled) {
                parts.push(buildOverviewHTML(problems.map((_, i) => ({ fi: activeFolderIdx, pi: i })), examMeta));
              }
              if (storyActive(examMeta) && !storyOnCover(examMeta) && (examMeta.storySeparatePage || !isFolder || !examMeta.overviewEnabled)) {
                parts.push(buildStoryPage(examMeta));
              }
              list.forEach((pr, k) => {
                applyState((pr && pr.state) || blankState());
                const cloneNode = liveSheet.cloneNode(true);
                cloneNode.id = `sh-ps-${k}`;
                if (k < list.length - 1) {
                  cloneNode.querySelectorAll('.ef-end-block').forEach((n) => n.remove());
                }
                const cloned = cloneNode.outerHTML
                  .replace(/<div class="mt-10 pt-4 border-t border-stone-100[^"]*">\s*<span class="footer-page-count"><\/span>\s*<\/div>/, '');
                parts.push(`<div class="${k > 0 ? 'page-break' : ''}">${cloned}</div>`);
              });
              htmlColor = absolutizeHtmlImages(parts.join(''));
            } finally {
              activeProblemIdx = savedIdx;
              applyState(savedState);
            }
            const bundle = collectPdfStylesAndFonts();
            return {
              title,
              htmlPlain,
              htmlColor,
              cmFont: getPlainFontCm(),
              codeColor: getPlainCodeColor(),
              fontLinks: bundle.fontLinks,
              styleCss: bundle.styleCss,
              rootVars: bundle.rootVars,
              baseOrigin: bundle.baseOrigin,
            };
          };
          const _rp = renderPreview;
          renderPreview = function () {
            const r = _rp.apply(this, arguments);
            // Skip blowing away #plainPreview when only auto page count changed (kills 1↔2 page oscillation loop!)
            if (!renderingColorMulti && Date.now() > (window.__efUpdatingPagesUntil || 0)) {
              clearTimeout(timer);
              timer = setTimeout(() => {
                if (document.body.classList.contains('v2-plain-view')) drawPlain();
                else if (multiPreviewOn) drawColorMulti();
                else drawColorSingleFront();
              }, 220);
            }
            return r;
          };
          const setMode = m => {
            document.body.classList.toggle('v2-plain-view', m === 'plain');
            bar.querySelectorAll('#v2ModeSeg button').forEach(b => b.classList.toggle('on', b.getAttribute('data-m') === m));
            try { localStorage.setItem('examBuilder_prevmode', m); } catch (e) { /* bỏ qua */ }
            syncMultiVisibility();
            if (m === 'plain') drawPlain();
          };
          bar.querySelectorAll('#v2ModeSeg button').forEach(b => b.addEventListener('click', () => setMode(b.getAttribute('data-m'))));
          $id('v2PrintColor').addEventListener('click', () => $id('btnPrint').click());
          // In thuần văn bản cho bài đang mở: bỏ qua hộp thoại chọn bài, dùng đúng quy trình printPlain
          let forceCurrent = false;
          const _opsd = openPrintSelectDialog;
          openPrintSelectDialog = function (mode) {
            if (forceCurrent && mode === 'plain') {
              forceCurrent = false;
              return Promise.resolve({ sel: [{ fi: activeFolderIdx, idxs: [activeProblemIdx] }], src: activeFolderIdx, newPage: false, showLimits: true, showPts: true, showOvTime: getPlainOvOpts().time, showOvMem: getPlainOvOpts().mem, headerTotal: problems.length });
            }
            return _opsd.apply(this, arguments);
          };
          $id('v2PrintPlain').addEventListener('click', () => { forceCurrent = true; Promise.resolve(printPlain()).finally(() => { forceCurrent = false; }); });
          let saved = 'color'; try { saved = localStorage.getItem('examBuilder_prevmode') || 'color'; } catch (e) { /* bỏ qua */ }
          if (saved === 'plain') setMode('plain');
        }
      })();

      // =====================================================================
      // V3: ô soạn thảo hiển thị ảnh base64 dạng rút gọn [img|abc123...|250]
      // Giá trị thật (el.value / selectionStart...) vẫn là chuỗi đầy đủ nên xem trước, lưu, xuất JSON không đổi.
      // =====================================================================
      (function v3ImgShort() {
        const store = new Map();
        const TOK = /\[img:(data:image\/[a-z0-9.+-]+;base64,[^|\]\s]{150,})(\|\d+)?\]/gi;
        const BARE = /^\s*(data:image\/[a-z0-9.+-]+;base64,[^\s]{150,})\s*$/i;
        const SHORT = /\[img\|([0-9a-z]{6})\.\.\.(\|\d+)?\]/g;
        const hash = s => { let h = 5381; for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) >>> 0; return h.toString(36).padStart(6, '0').slice(-6); };
        const reg = (kind, url) => { const k = hash(kind + url); store.set(k, { kind, url }); return k; };
        const shorten = s => {
          if (s.indexOf('data:image') < 0) return s;
          const m = BARE.exec(s); if (m) return `[img|${reg('b', m[1])}...]`;
          return s.replace(TOK, (a, url, size) => `[img|${reg('t', url)}...${size || ''}]`);
        };
        const expandOne = (a, k, size) => { const e = store.get(k); if (!e) return a; return e.kind === 'b' ? e.url : `[img:${e.url}${size || ''}]`; };
        const expand = s => s.indexOf('[img|') < 0 ? s : s.replace(SHORT, expandOne);
        const toks = disp => { const r = []; if (disp.indexOf('[img|') < 0) return r; for (const m of disp.matchAll(SHORT)) { if (store.has(m[1])) r.push({ s: m.index, dl: m[0].length, fl: expandOne(m[0], m[1], m[2]).length }); } return r; };
        const d2f = (disp, d) => { let diff = 0; for (const t of toks(disp)) { if (d >= t.s + t.dl) diff += t.fl - t.dl; else if (d > t.s) return t.s + diff + (d - t.s < t.dl / 2 ? 0 : t.fl); else break; } return d + diff; };
        const f2d = (disp, f) => { let diff = 0; for (const t of toks(disp)) { const fs = t.s + diff; if (f >= fs + t.fl) diff += t.fl - t.dl; else if (f > fs) return t.s + (f - fs < t.fl / 2 ? 0 : t.dl); else break; } return f - diff; };
        window.__v3Img = { shorten, expand, d2f, f2d };

        function patch(el) {
          if (el._v3) return; el._v3 = true;
          const proto = el instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
          const dv = Object.getOwnPropertyDescriptor(proto, 'value');
          const dS = Object.getOwnPropertyDescriptor(proto, 'selectionStart'), dE = Object.getOwnPropertyDescriptor(proto, 'selectionEnd');
          const nsr = proto.setSelectionRange;
          const raw = () => dv.get.call(el);
          Object.defineProperty(el, 'value', { configurable: true, get() { return expand(raw()); }, set(v) { dv.set.call(el, shorten(String(v == null ? '' : v))); } });
          [['selectionStart', dS], ['selectionEnd', dE]].forEach(([n, d]) => Object.defineProperty(el, n, {
            configurable: true,
            get() { const r = d.get.call(el); return r == null ? r : d2f(raw(), r); },
            set(x) { d.set.call(el, f2d(raw(), x)); }
          }));
          el.setSelectionRange = (a, b, dir) => nsr.call(el, f2d(raw(), a), f2d(raw(), b), dir);
          el.setRangeText = (text, s, e, mode) => {
            const full = el.value;
            if (s === undefined) { s = el.selectionStart; e = el.selectionEnd; }
            el.value = full.slice(0, s) + text + full.slice(e);
            const p = s + text.length; el.setSelectionRange(mode === 'select' ? s : p, p);
          };
          // dán/gõ trực tiếp chuỗi base64 dài -> rút gọn ngay, giữ vị trí con trỏ
          el.addEventListener('input', () => {
            const r = raw(); if (r.indexOf('data:image') < 0) return;
            const sh = shorten(r); if (sh === r) return;
            const f = dS.get.call(el); dv.set.call(el, sh); const d = f2d(sh, f); nsr.call(el, d, d);
          }, true);
          const cur = raw(), sh = shorten(cur); if (sh !== cur) dv.set.call(el, sh);
        }
        const SEL = '#formPanel textarea, #formPanel input:not([type]), #formPanel input[type=text]';
        const SKIP = { importText: 1, impJsonText: 1, importFolderName: 1 };
        const scan = () => document.querySelectorAll(SEL).forEach(el => { if (!SKIP[el.id]) patch(el); });
        scan();
        const fp = document.getElementById('formPanel');
        if (fp) new MutationObserver(scan).observe(fp, { childList: true, subtree: true });
      })();

      // =====================================================================
      // V4: hộp thoại In / Xuất PDF chia BƯỚC (Chọn bài → Đầu đề → Nội dung → Trang in → Xem lại & in), không phải cuộn dài
      // =====================================================================
      (function v4PrintDialog() {
        const $id = id => document.getElementById(id);
        const SV = {
          folder: '<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
          file: '<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5M9 13h6M9 17h4"/>',
          mark: '<path d="M6 3h12v18l-6-4-6 4z"/>', chat: '<path d="M4 5h16v11H9l-5 4z"/>',
          target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="4"/>',
          page: '<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M9 8h6M9 12h6"/>',
          gear: '<circle cx="12" cy="12" r="3"/><path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M18.4 5.6l-2.1 2.1M7.7 16.3l-2.1 2.1"/>'
        };
        const EMO = { '📂': 'folder', '🧾': 'file', '🔖': 'mark', '💬': 'chat', '🎯': 'target', '📐': 'page', '⚙️': 'gear' };
        const _o = openPrintSelectDialog;
        openPrintSelectDialog = function (mode) {
          const p = _o.apply(this, arguments);
          const ov = Array.from(document.querySelectorAll('.pokewin-overlay')).find(o => o.querySelector('.pasel-box:not([data-v2ps])'));
          if (ov) { try { upgrade(ov, mode); } catch (e) { console.error('v4 print dialog', e); } }
          return p;
        };

        function upgrade(ov, mode) {
          const box = ov.querySelector('.pasel-box'); box.setAttribute('data-v2ps', '1');
          const plain = mode === 'plain', answerKey = mode === true || mode === 'answer';
          const psMode = answerKey ? 'answer' : plain ? 'plain' : 'all';
          const q = s => box.querySelector(s);
          const pick = q('.pasel-card-pick'), side = q('.pasel-side');
          const cards = Array.from(side.querySelectorAll(':scope > .pasel-card'));
          const by = s => cards.find(c => c.querySelector(s));
          const cOpt = by('.pasel-plainopt'), cHf = by('.pl-hf'), cExp = by('.pl-explist'), cPts = by('.pl-ptslist'), cSetup = by('.ps-form'), cSet = by('.pasel-settings');
          const pn = $id('v2PageNum'), pnHome = pn && pn.parentNode;
          const okBtn = q('[data-act="ok"]'), summaryEl = q('.pasel-summary');

          // icon emoji -> SVG nét mảnh
          cards.concat([pick]).forEach(c => { const i = c.querySelector('.pasel-card-ico'); if (!i) return; const k = EMO[i.textContent.trim()]; if (k) { i.className = 'v2ps-ico'; i.style.background = 'none'; i.innerHTML = `<svg viewBox="0 0 24 24">${SV[k]}</svg>`; } });
          // dòng hướng dẫn chuyển vào bước 1
          const sub = q('.pasel-sub'); if (sub) { sub.className = 'pasel-settings-hint'; sub.style.margin = '0 0 .7rem'; pick.querySelector('.pasel-tools').before(sub); }
          if (cSet) cSet.querySelectorAll('details').forEach(d => { d.open = true; });

          const col = (...els) => { const d = document.createElement('div'); d.className = 'v2ps-col'; els.filter(Boolean).forEach(e => d.appendChild(e)); return d; };
          const steps = plain ? [
            { k: 'pick', t: 'Chọn bài', n: [pick], c: 'c1' },
            { k: 'head', t: 'Đầu đề & tổng quan', n: [cSet], c: 'c1 narrow' },
            { k: 'content', t: 'Nội dung & điểm', n: [col(cOpt, cPts), cExp], c: 'c2' },
            { k: 'page', t: 'Trang in', n: [cSetup, col(cHf, pn)], c: 'c2' },
            { k: 'review', t: 'Xem lại & in', n: [], c: 'c3' }
          ] : [
            { k: 'pick', t: 'Chọn bài', n: [pick], c: 'c1' },
            { k: 'head', t: 'Đầu đề & tổng quan', n: [cSet], c: 'c1 narrow' },
            { k: 'page', t: 'Trang in', n: [cSetup, col(pn)], c: 'c2' },
            { k: 'review', t: 'Xem lại & in', n: [], c: 'c3' }
          ];
          const body = q('.pasel-body'); body.innerHTML = '';
          const wrap = document.createElement('div'); wrap.className = 'v2ps-panels'; body.appendChild(wrap);
          const nav = document.createElement('div'); nav.className = 'v2ps-steps';
          const panels = steps.map((s, i) => {
            const p = document.createElement('div'); p.className = 'v2ps-panel ' + s.c; s.n.forEach(e => e && p.appendChild(e)); wrap.appendChild(p);
            const b = document.createElement('button'); b.type = 'button'; b.className = 'v2ps-step';
            const SI = { pick: 'folder', head: 'head', content: 'file', page: 'page', review: 'check' }; b.innerHTML = `<b>${window.__v6ic ? window.__v6ic(SI[s.k] || 'check') : i + 1}</b><span>${s.t}</span>`; b.setAttribute('data-tip', s.t); b.addEventListener('click', () => go(i)); nav.appendChild(b);
            return p;
          });
          q('.pasel-head-in').appendChild(nav);

          const foot = q('.pokewin-footer');
          const back = document.createElement('button'); back.type = 'button'; back.className = 'pokewin-btn pokewin-btn-ghost v2ps-nav'; back.innerHTML = window.__v6ic ? window.__v6ic('left') : '←'; back.setAttribute('data-tip', 'Quay lại (Alt + ←)'); back.classList.add('v2-ionly');
          const next = document.createElement('button'); next.type = 'button'; next.className = 'pokewin-btn pokewin-btn-ghost v2ps-nav'; next.innerHTML = window.__v6ic ? window.__v6ic('right') : '→'; next.setAttribute('data-tip', 'Tiếp tục (Alt + →)'); next.classList.add('v2-ionly');
          foot.insertBefore(next, okBtn); foot.insertBefore(back, next);
          let cur = 0;
          function go(i) {
            if (i > 0 && okBtn.disabled) i = 0;
            cur = Math.max(0, Math.min(steps.length - 1, i));
            panels.forEach((p, k) => p.classList.toggle('on', k === cur));
            Array.from(nav.children).forEach((b, k) => { b.classList.toggle('on', k === cur); b.classList.toggle('done', k < cur); });
            if (steps[cur].k === 'review') review(panels[cur]);
            syncNav();
          }
          function syncNav() {
            const bad = okBtn.disabled;
            nav.children[0].classList.toggle('warn', bad);
            back.disabled = cur === 0; next.style.display = cur === steps.length - 1 ? 'none' : ''; next.disabled = bad;
          }
          back.addEventListener('click', () => go(cur - 1)); next.addEventListener('click', () => go(cur + 1));
          new MutationObserver(syncNav).observe(summaryEl, { attributes: true, childList: true, characterData: true, subtree: true });
          ov.addEventListener('keydown', e => { if (e.altKey && e.key === 'ArrowRight') { e.preventDefault(); go(cur + 1); } else if (e.altKey && e.key === 'ArrowLeft') { e.preventDefault(); go(cur - 1); } });

          // ---------- bước cuối: tóm tắt mọi lựa chọn, mỗi mục có nút "Sửa" nhảy về đúng bước ----------
          const idx = k => steps.findIndex(s => s.k === k);
          function review(host) {
            const tag = (t, on) => `<span class="v2ps-tag${on ? ' on' : ''}">${t}</span>`;
            const card = (title, ico, rows) => `<section class="pasel-card"><h3 class="pasel-card-title"><span class="v2ps-ico"><svg viewBox="0 0 24 24">${SV[ico]}</svg></span>${title}</h3>${rows.map(r => `<div class="v2ps-row"><span>${r[0]}</span><div>${r[1]}</div>${r[2] ? `<button type="button" class="v2ps-edit" data-goto="${r[2]}">Sửa</button>` : ''}</div>`).join('')}</section>`;
            const sel = Array.from(box.querySelectorAll('.pasel-row.on')).filter(r => !r.querySelector('.pasel-err').textContent).map(r => {
              const ch = Array.from(r.querySelectorAll('.pasel-chip.sel')).map(c => c.textContent);
              return [esc(r.querySelector('.pasel-name').textContent), ch.length ? (ch.length > 12 ? ch.length + ' bài' : 'Bài ' + ch.join(', ')) : 'Chưa chọn bài', 'pick'];
            });
            const cfg = getPrintCfg(psMode);
            const pnc = window.__v2Pn ? window.__v2Pn.get() : { on: false };
            const pnTxt = pnc.on ? `${tag(esc(window.__v2Pn.label(pnc)), true)} bắt đầu từ trang ${pnc.start}${pnc.skipFirst ? ' · ẩn ở trang đầu' : ''}` : tag('Không đánh số');
            const ck = id => { const e = $id(id); return !!(e && e.checked); };
            const qc = s => { const e = box.querySelector(s); return !!(e && e.checked); };
            const po = getPrintOpts();
            const content = [['Ngôn ngữ bản in', tag(po.lang === 'bi' ? 'Song ngữ (VI · EN)' : po.lang === 'en' ? 'English' : 'Tiếng Việt', po.lang !== 'vi'), 'page'], ['Nhập / xuất', tag(po.io === 'std' ? 'stdin / stdout' : 'Tệp .INP / .OUT', po.io === 'std'), 'page'], ['Tổng quan', tag(ck('ov-enabled') ? 'Có' : 'Không', ck('ov-enabled')), 'head'], ['Đầu đề thi', tag(ck('f-header-enabled') ? 'Có' : 'Không', ck('f-header-enabled')), 'head']];
            if (plain) content.push(['Mỗi bài trang mới', tag(qc('.pl-newpage') ? 'Có' : 'Không', qc('.pl-newpage')), 'content'], ['Cột Điểm', tag(qc('.pl-showpts') ? 'Có' : 'Không', qc('.pl-showpts')), 'content'], ['Bảng thông tin bài', tag(qc('.pl-showtime') ? 'Có' : 'Không', qc('.pl-showtime')), 'content'], ['Đầu / chân trang', tag(cfg.hdrOn ? 'Đầu trang' : 'Không đầu trang', cfg.hdrOn) + tag(cfg.ftrOn ? 'Chân trang' : 'Không chân trang', cfg.ftrOn), 'page']);
            if (answerKey) content.push(['Kèm', 'Lời giải + Code mẫu của từng bài']);
            host.innerHTML = card('Bài sẽ in', 'folder', sel.length ? sel : [['—', 'Chưa chọn bài nào', 'pick']]) +
              card('Trang in', 'page', [['Khổ giấy', `${cfg.paper} · ${cfg.orient === 'landscape' ? 'ngang' : 'dọc'}`, 'page'], ['Lề (mm)', `Trên ${cfg.mt} · Phải ${cfg.mr} · Dưới ${cfg.mb} · Trái ${cfg.ml}`, 'page'], ['Tỷ lệ', cfg.scale + '%', 'page'], ['Số trang', pnTxt, 'page']]) +
              card('Nội dung', 'file', content);
            host.querySelectorAll('[data-goto]').forEach(b => b.addEventListener('click', () => go(Math.max(0, idx(b.getAttribute('data-goto'))))));
          }

          // trả thẻ "Đánh số trang" về tab Cài đặt khi đóng hộp thoại
          const mo = new MutationObserver(() => {
            if (document.body.contains(ov)) return;
            mo.disconnect(); if (pn && pnHome) pnHome.insertBefore(pn, pnHome.firstChild);
          });
          mo.observe(document.body, { childList: true });
          go(0);
        }
      })();

      // =====================================================================
      // V5: preview đúng cỡ giấy khi in (khổ giấy, lề, tỷ lệ in của cài đặt "Lề / tỷ lệ in") + đường ngắt trang ước lượng
      // =====================================================================
      (function v5TruePreview() {
        const $id = id => document.getElementById(id);
        const sheet = $id('printSheet'), plainHost = $id('plainPreview'), bar = document.querySelector('.v2-prevbar');
        if (!sheet || !bar) return;
        const PAPER = { A4: [210, 297], A5: [148, 210], A3: [297, 420], Letter: [215.9, 279.4], Legal: [215.9, 355.6] };
        const PX = 96 / 25.4;
        const LS = 'examBuilder_prevview_v1';
        let view = { fit: 'actual', breaks: true };
        try { view = Object.assign(view, JSON.parse(localStorage.getItem(LS) || '{}')); } catch (e) { /* bỏ qua */ }

        const mini = document.createElement('div'); mini.className = 'v2-mini';
        mini.innerHTML = `<select id="v2Fit" title="Cỡ hiển thị"><option value="actual">Cỡ thực khi in</option><option value="fit">Vừa khung</option></select>
          <label><input type="checkbox" id="v2Breaks"> Đường ngắt trang</label><span class="v2-pages" id="v2Pages" title="Ước lượng số trang của bài đang mở theo khổ giấy & lề đã chọn">≈ 1 trang</span>`;
        bar.insertBefore(mini, bar.querySelector('.grow'));
        $id('v2Fit').value = view.fit; $id('v2Breaks').checked = view.breaks;

        const geo = c => {
          const [a, b] = PAPER[c.paper] || PAPER.A4, land = c.orient === 'landscape';
          return { w: land ? b : a, h: land ? a : b, z: (c.scale || 100) / 100 };
        };
        function rule(sel, brk, c, fit, firstTweak) {
          const g = geo(c), z = g.z, f = r => +(r / z).toFixed(3);
          const P = f(g.h - c.mt - c.mb);
          const mtf = firstTweak ? Math.max(c.mt - 5, 5) : c.mt;
          const T = f(c.mt + (g.h - mtf - c.mb) - (g.h - c.mt - c.mb));
          let css = `${sel}{box-sizing:border-box!important;width:${f(g.w)}mm!important;max-width:none!important;min-height:${f(g.h)}mm;padding:${f(c.mt)}mm ${f(c.mr)}mm ${f(c.mb)}mm ${f(c.ml)}mm!important;zoom:${(z * fit).toFixed(4)};background-color:#fff}`;
          if (brk && P > 20) css += `${sel}{position:relative}${sel}::after{content:"";position:absolute;left:0;right:0;top:${T}mm;bottom:0;pointer-events:none;z-index:6;background:repeating-linear-gradient(to bottom,transparent 0,transparent calc(${P}mm - 1.5px),rgba(239,68,68,.6) calc(${P}mm - 1.5px),rgba(239,68,68,.6) ${P}mm)}`;
          return css;
        }
        function apply() {
          const cs = getPrintCfg('single'), cp = getPrintCfg('plain');
          const sec = sheet.closest('section');
          const avail = Math.max(300, (sec ? sec.clientWidth : 900) - 56);
          const fitOf = c => view.fit === 'fit' ? Math.min(1, avail / (geo(c).w * PX)) : 1;
          let st = $id('v2PreviewSize'); if (!st) { st = document.createElement('style'); st.id = 'v2PreviewSize'; document.head.appendChild(st); }
          st.textContent = '@media screen{' + rule('#printSheet', view.breaks, cs, fitOf(cs), true) + rule('#plainPreview', view.breaks, cp, fitOf(cp), false) + '}';
          pages();
        }
        function pages() {
          const plainOn = document.body.classList.contains('v2-plain-view');
          const el = plainOn ? plainHost : sheet, c = getPrintCfg(plainOn ? 'plain' : 'single'), g = geo(c);
          const fit = view.fit === 'fit' ? Math.min(1, Math.max(300, (el.closest('section').clientWidth) - 56) / (g.w * PX)) : 1;
          const hLayoutMm = el.offsetHeight / PX;               // chiều cao bố cục (mm, trước zoom)
          const content = hLayoutMm - (c.mt + c.mb) / g.z;
          const per = (g.h - c.mt - c.mb) / g.z;
          const n = Math.max(1, Math.ceil((content - 0.5) / per));
          const t = $id('v2Pages'); if (t) t.textContent = '≈ ' + n + ' trang ' + c.paper;
        }
        const save = () => { try { localStorage.setItem(LS, JSON.stringify(view)); } catch (e) { /* bỏ qua */ } };
        $id('v2Fit').addEventListener('change', e => { view.fit = e.target.value; save(); apply(); });
        $id('v2Breaks').addEventListener('change', e => { view.breaks = e.target.checked; save(); apply(); });
        window.addEventListener('resize', apply);
        // đổi khổ giấy / lề / tỷ lệ trong hộp thoại thiết lập -> preview cập nhật ngay
        document.addEventListener('input', e => { if (e.target.closest && e.target.closest('.ps-form')) apply(); });
        document.addEventListener('change', e => { if (e.target.closest && e.target.closest('.ps-form')) setTimeout(apply, 0); });
        document.addEventListener('click', e => { if (e.target.closest && e.target.closest('.ps-form, .ps-modal, #v2ModeSeg')) setTimeout(apply, 30); });
        new MutationObserver(() => setTimeout(apply, 0)).observe(document.body, { childList: true });
        if (window.ResizeObserver) { const ro = new ResizeObserver(pages); ro.observe(sheet); ro.observe(plainHost); }
        apply();
      })();

      // =====================================================================
      // V6: icon-only (tooltip) · thanh cố định · đầu đề/tổng quan chỉnh trong tab Cài đặt
      // =====================================================================
      (function v6Polish() {
        const $id = id => document.getElementById(id);
        const SVG = {
          max: '<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>',
          cut: '<path d="M3 12h4M10 12h4M17 12h4"/><path d="M6 5v4M18 5v4M6 15v4M18 15v4" opacity=".55"/>',
          left: '<path d="M15 6l-6 6 6 6"/>', right: '<path d="M9 6l6 6-6 6"/>',
          folder: '<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
          head: '<path d="M4 6h16M4 11h10M4 16h16"/>', file: '<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5M9 13h6M9 17h4"/>',
          page: '<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M9 8h6M9 12h6"/>', check: '<path d="M5 12l4 4 10-10"/>'
        };
        const ic = n => `<svg class="v2-ic" viewBox="0 0 24 24" aria-hidden="true">${SVG[n]}</svg>`;
        window.__v6ic = ic;

        // ---- icon-only: bọc chữ trong .v2-lbl, chuyển title -> tooltip nhanh ----
        function iconOnly(el, tip) {
          if (!el) return;
          const t = tip || (el.getAttribute('title') || el.textContent || '').trim().replace(/\s+/g, ' ');
          Array.from(el.childNodes).forEach(n => { if (n.nodeType === 3 && n.textContent.trim()) { const s = document.createElement('span'); s.className = 'v2-lbl'; s.textContent = n.textContent.trim(); n.replaceWith(s); } });
          el.querySelectorAll(':scope > span').forEach(s => { if (!s.querySelector('svg') && !s.classList.contains('v2-ic')) s.classList.add('v2-lbl'); });
          el.removeAttribute('title'); el.setAttribute('data-tip', t); el.classList.add('v2-ionly');
        }
        const TIP = { importDropdownToggle: 'Nhập đề', btnExportJSON: 'Lưu .json', togglePanel: 'Ẩn/hiện bảng nhập', v2PrintToggle: 'In & xuất', btnPrint: 'Xuất PDF bài này' };
        Object.keys(TIP).forEach(id => iconOnly($id(id), TIP[id]));
        document.querySelectorAll('#formPanel .poke-tab').forEach(t => { const l = t.querySelector('.poke-tab-label'); t.removeAttribute('title'); t.setAttribute('data-tip', l ? l.textContent.trim() : ''); });
        const bar = document.querySelector('.v2-prevbar');
        if (bar) {
          [['#v2ModeSeg [data-m="color"]', 'Bản màu'], ['#v2ModeSeg [data-m="plain"]', 'Văn bản thuần'], ['#v2PrintColor', 'In bản màu'], ['#v2PrintPlain', 'In văn bản thuần']].forEach(([s, t]) => iconOnly(bar.querySelector(s), t));
          bar.querySelectorAll('.v2-pbtn.v2-ionly').forEach(b => b.classList.add('v2-ionly'));
          // 2 nút bật/tắt dạng icon điều khiển các ô gốc (ẩn) của preview
          const fit = $id('v2Fit'), brk = $id('v2Breaks'), pages = $id('v2Pages');
          const mk = (id, icon, tip, on, fn) => { const b = document.createElement('button'); b.type = 'button'; b.id = id; b.className = 'v2-tgl' + (on ? ' on' : ''); b.setAttribute('data-tip', tip); b.innerHTML = ic(icon); b.addEventListener('click', () => { fn(); b.classList.toggle('on'); }); return b; };
          const grow = bar.querySelector('.grow');
          if (fit && brk) {
            bar.insertBefore(mk('v2FitBtn', 'max', 'Thu vừa khung / cỡ thực khi in', fit.value === 'fit', () => { fit.value = fit.value === 'fit' ? 'actual' : 'fit'; fit.dispatchEvent(new Event('change')); }), grow);
            bar.insertBefore(mk('v2BrkBtn', 'cut', 'Hiện/ẩn đường ngắt trang', brk.checked, () => { brk.checked = !brk.checked; brk.dispatchEvent(new Event('change')); }), grow);
          }
          if (pages) bar.insertBefore(pages, grow);
          // vùng cuộn ngang riêng cho tờ đề -> thanh công cụ vẫn dính (sticky) khi cuộn trang
          const sec = bar.parentElement, frame = sec.querySelector('.poke-tablet-frame'), host = $id('plainPreview');
          if (frame && host) { const st = document.createElement('div'); st.id = 'v2Stage'; frame.before(st); st.append(frame, host); }
        }
        const sty = document.getElementById('v2-ui');
        if (sty && sty.tagName === 'STYLE') sty.textContent = sty.textContent.replace('#layoutGrid>section.flex{min-width:0;overflow-x:auto}', '#layoutGrid>section.flex{min-width:0}');

        // ---- Đầu đề thi & Tổng quan: chuyển hẳn vào tab Cài đặt (hộp thoại in vẫn mượn/trả về đúng chỗ này) ----
        const wm = document.querySelector('#formPanel [data-panel="watermark"]');
        const oldStash = $id('printSettingsStash'), hdr = $id('examHeaderSettingsBox'), ov = $id('ovSettingsBox');
        if (wm && oldStash && hdr && ov) {
          const card = document.createElement('div'); card.className = 'v2-card'; card.id = 'v2HdrCard';
          card.innerHTML = `<div class="v2-card-t">${ic('head')}Đầu đề thi &amp; trang tổng quan</div>`;
          oldStash.removeAttribute('id'); card.id = 'printSettingsStash'; card.setAttribute('data-v2hdr', '1');
          card.append(hdr, ov);
          wm.insertBefore(card, wm.firstChild);
          {
            const fc = document.createElement('div'); fc.className = 'v2-card v2-fscard'; fc.id = 'v2FsCard';
            const pf = getPlainFs();
            const pAllVal = pf.body || 100;
            fc.innerHTML = `<div class="v2-card-t">${ic('text')}Cỡ chữ bản thuần văn bản</div><p class="v2-fsnote">% so với mặc định (100 = giữ nguyên). Chuyển sang "Văn bản thuần" ở khung xem trước để thấy thay đổi ngay; cũng áp dụng khi in.</p><div class="pl-fsgrid">` +
              `<div class="pl-fsrow cl-allrow"><span><b>Tất cả các phần (Tổng thể)</b></span><div class="fs-ctl"><input type="range" class="pl-all hline" data-k="all" min="40" max="200" step="5" value="${Math.min(200, Math.max(40, pAllVal))}"><input type="number" class="pl-all" data-k="all" min="40" max="200" step="5" value="${pAllVal}"></div></div>` +
              PLAIN_FS_GROUPS.map(([k, lb]) => { const v = pf[k]; return `<div class="pl-fsrow"><span>${lb}</span><div class="fs-ctl"><input type="range" class="pl-fs hline" data-k="${k}" min="40" max="300" step="5" value="${v}"><input type="number" class="pl-fs" data-k="${k}" min="40" max="300" step="5" value="${v}"></div></div>`; }).join('') +
              '</div><button type="button" class="cover-mini-btn" data-plfsreset="1">Về 100% hết</button>';
            wm.insertBefore(fc, card.nextSibling);
            syncHlines(fc);
            {
              const cc = document.createElement('div'); cc.className = 'v2-card v2-fscard'; cc.id = 'v2CFsCard';
              const cf = getColorFs(), cvals = COLOR_FS_GROUPS.map(([k]) => cf[k]);
              const allVal = cvals.every(v => v === cvals[0]) ? cvals[0] : COLOR_FS_DEFAULT;
              const crow = (k, lb, cls, v, extra) => `<div class="pl-fsrow${extra || ''}"><span>${lb}</span><div class="fs-ctl"><input type="range" class="${cls} hline" data-k="${k}" min="40" max="200" step="5" value="${v}"><input type="number" class="${cls}" data-k="${k}" min="40" max="200" step="5" value="${v}"></div></div>`;
              cc.innerHTML = `<div class="v2-card-t">${ic('palette')}Kích cỡ các phần — bản in màu</div><p class="v2-fsnote">% so với cỡ cũ (100 = như trước, mặc định 80). Kéo từng thanh để thu/phóng riêng từng phần; thấy ngay ở khung xem trước \"Bản màu\" và áp dụng khi in.</p><div class="pl-fsgrid">` +
                crow('all', '<b>Tất cả các phần</b>', 'cl-all', allVal, ' cl-allrow') +
                COLOR_FS_GROUPS.map(([k, lb]) => crow(k, lb, 'cl-fs', cf[k])).join('') +
                '</div><button type="button" class="cover-mini-btn" data-clfsreset="80">Về 80% (mặc định)</button> <button type="button" class="cover-mini-btn" data-clfsreset="100">Về 100% (cỡ cũ)</button>';
              wm.insertBefore(cc, card.nextSibling);
              syncHlines(cc);
            }
          }
          card.style.cssText = '';
          const sw = id => { const e = $id(id); const l = e && e.closest('label'); if (l) l.classList.add('v2-switch'); };
          sw('f-header-enabled'); sw('ov-enabled'); sw('cover-enabled'); sw('story-enabled');
          // CSS dùng #v2HdrCard -> giữ lại id này bằng thuộc tính bọc ngoài
          const style = document.createElement('style');
          style.textContent = '#printSettingsStash[data-v2hdr]{display:flex!important;flex-direction:column;gap:.9rem}#printSettingsStash[data-v2hdr] #examHeaderSettingsBox{order:1}#printSettingsStash[data-v2hdr] #ovSettingsBox{order:2;padding-top:.9rem;border-top:1px dashed var(--v2-line)}#printSettingsStash[data-v2hdr] .v2-switch{flex-direction:row-reverse;justify-content:space-between}';
          document.head.appendChild(style);
        }
      })();

      // =====================================================================
      // LỜI GIẢI + CÀI ĐẶT IN (gắn cố định trong tab Setting, không còn pop-up)
      //  - Tab "Lời giải": soạn lời giải của TỪNG bài (subtask → ý giải thích / code có số dòng), lưu trong state.sol
      //  - Setting › In ấn: chọn bài in, kiểu in lời giải, thiết lập trang…  (thay hộp thoại "In gộp đề")
      //  - Setting › Thuần văn bản / Lời giải / Tổng quan: các cài đặt trước đây nằm trong pop-up
      //  - Xem trước: Đề | Lời giải | Đề + lời giải
      // =====================================================================
      (function solModule() {
        const $q = id => document.getElementById(id);
        const ea = s => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
        const num = (v, a, b, d) => { v = parseFloat(v); if (!isFinite(v)) v = d; return Math.min(b, Math.max(a, v)); };
        const cssStr = t => '"' + String(t == null ? '' : t).replace(/\\/g, '\\\\').replace(/"/g, '\\"').replace(/[\r\n]+/g, ' ') + '"';
        const toast = m => { if (typeof showBulkToast === 'function') showBulkToast(m); };
        const clone = o => JSON.parse(JSON.stringify(o));
        const ic = n => `<i class="fa-solid fa-${n}"></i>`;
        const LANGS = [['cpp', 'C++'], ['py', 'Python'], ['pas', 'Pascal'], ['java', 'Java'], ['js', 'JavaScript'], ['text', 'Văn bản']];

        // ------------------------------------------------------------ dữ liệu lời giải của bài
        const newText = t => ({ id: uid(), t: 'text', text: t || '' });
        const newCode = (lang, code) => ({ id: uid(), t: 'code', lang: lang || 'cpp', code: code || '', caption: '' });
        const newSub = (title, kind) => ({ id: uid(), title: title || '', kind: kind === 'note' ? 'note' : '', blocks: [newText('')] });
        const NOTE_TITLES = ['Nhận xét chung', 'Nhận xét', 'Đánh giá chung', 'Đánh giá', 'Lưu ý chung'];
        function normSol(s) {
          s = (s && typeof s === 'object') ? s : {};
          if (!Array.isArray(s.subs)) s.subs = [];
          s.head = String(s.head || ''); s.note = String(s.note || ''); s.noteTitle = String(s.noteTitle || '');
          // nhận xét chung kiểu cũ (một ô chữ) -> chuyển thành một mục "Nhận xét" đứng đầu, soạn như subtask
          if (String(s.note || '').trim()) { s.subs.unshift({ id: uid(), title: String(s.noteTitle || '').trim(), kind: 'note', blocks: [newText(String(s.note).trim())] }); }
          s.note = ''; s.noteTitle = '';
          s.subs.forEach(u => {
            u.id = u.id || uid(); u.title = String(u.title || ''); u.kind = u.kind === 'note' ? 'note' : '';
            if (!Array.isArray(u.blocks)) u.blocks = [];
            u.blocks.forEach(k => {
              k.id = k.id || uid();
              if (k.t === 'code') { k.lang = k.lang || 'cpp'; k.code = String(k.code || ''); k.caption = String(k.caption || ''); }
              else { k.t = 'text'; k.text = String(k.text || ''); }
            });
          });
          return s;
        }
        const subHas = u => u.blocks.some(k => String(k.t === 'code' ? k.code : k.text).trim());
        const solHas = s => !!(s && ((s.subs && s.subs.some(subHas)) || String(s.note || '').trim()));
        // dữ liệu cũ (tab Lời giải cũ: Ý tưởng / Độ phức tạp / Code mẫu) -> subtask "Lời giải"
        function legacyOf(state) {
          const o = (state && state.solution) || {};
          const idea = String(o['f-sol-idea'] || '').trim(), cx = String(o['f-sol-complexity'] || '').trim(), code = String(o['f-sol-code'] || '').replace(/\s+$/, '');
          if (!idea && !cx && !code) return null;
          const blocks = [];
          const txt = [idea, cx ? '- Độ phức tạp: ' + cx : ''].filter(Boolean).join('\n\n');
          if (txt) blocks.push(newText(txt));
          if (code) blocks.push(newCode(o['f-sol-lang'] || 'cpp', code));
          return normSol({ subs: [{ id: uid(), title: 'Lời giải', blocks }] });
        }
        function solOfState(st) {           // chỉ đọc, không sửa state
          if (st && st.sol && solHas(st.sol)) return normSol(clone(st.sol));
          return legacyOf(st) || normSol(clone((st && st.sol) || {}));
        }
        let sol = normSol({});

        // ------------------------------------------------------------ cài đặt tài liệu lời giải (theo thư mục: folder.solDoc)
        function defaultDoc(f) {
          return { v: 2, title: 'LỜI GIẢI ' + String((f && f.name) || '').toUpperCase(), hdrL: '', hdrR: '', pageNum: true, numbering: true, lineNo: true, color: false, newPageSection: false, fs: 11, codeFs: 7.5, margin: 22 };
        }
        function D(f) {
          f = f || folders[activeFolderIdx];
          const d = Object.assign(defaultDoc(f), f.solDoc && typeof f.solDoc === 'object' ? f.solDoc : {});
          if (!Array.isArray(d.sections)) d.sections = [];
          f.solDoc = d;
          // bản trước từng lưu lời giải theo "mục" trong thư mục -> chuyển về từng bài (một lần)
          if (d.sections.length) {
            d.sections.forEach((s, i) => {
              const p = f.problems[i]; if (!p || !s || !Array.isArray(s.subs)) return;
              if (!p.state) p.state = blankState();
              if (!solHas(p.state.sol)) { p.state.sol = normSol({ subs: s.subs, head: s.title || '' }); if (p === problems[activeProblemIdx] && f === folders[activeFolderIdx]) { sol = normSol(clone(p.state.sol)); } }
            });
            d.legacy = d.sections; d.sections = [];
          }
          return d;
        }

        // ------------------------------------------------------------ tô màu code (tuỳ chọn)
        const KW = new Set(('alignas alignof and asm auto break case catch class const constexpr continue default delete do else enum explicit extern false for friend goto if inline namespace new noexcept not nullptr operator or private protected public register return sizeof static struct switch template this throw true try typedef typename union using virtual volatile while final override import package interface extends implements instanceof null function var let await async yield in of def elif from as pass lambda None True False with except finally raise global nonlocal is del assert').split(' '));
        const TY = new Set('int long short char bool float double void unsigned signed string vector map set pair size_t int8_t int16_t int32_t int64_t uint8_t uint16_t uint32_t uint64_t byte boolean String list dict tuple deque queue stack bitset array priority_queue multiset unordered_map unordered_set ll ull pii'.split(' '));
        const KWP = new Set('and array begin case const div do downto else end file for function goto if in label mod nil not of or packed procedure program record repeat set then to type until var while with break continue exit uses unit'.split(' '));
        const TYP = new Set('integer longint int64 byte word shortint smallint cardinal qword boolean char string real double single extended text'.split(' '));
        function hlLines(code, lang) { return hlCode(code, lang); }
        function hlLinesOld(code, lang) {
          lang = String(lang || '').toLowerCase();
          if (lang === 'text' || lang === 'txt') return code.split('\n').map(esc);
          const isPy = lang === 'py' || lang === 'python', isPas = lang === 'pas' || lang === 'pascal';
          const re = isPy ? /(#[^\n]*|"""[\s\S]*?(?:"""|$)|'''[\s\S]*?(?:'''|$)|"(?:\\.|[^"\\\n])*"?|'(?:\\.|[^'\\\n])*'?|\b\d[\w.]*|[A-Za-z_]\w*)/g
            : isPas ? /(\/\/[^\n]*|\{[\s\S]*?(?:\}|$)|\(\*[\s\S]*?(?:\*\)|$)|'(?:''|[^'\n])*'?|\b\d[\w.]*|[A-Za-z_]\w*)/g
              : /(\/\/[^\n]*|\/\*[\s\S]*?(?:\*\/|$)|"(?:\\.|[^"\\\n])*"?|'(?:\\.|[^'\\\n])*'?|#[ \t]*[A-Za-z_]+|\b\d[\w.]*|[A-Za-z_]\w*)/g;
          const toks = []; let last = 0, m;
          while ((m = re.exec(code))) {
            if (m.index > last) toks.push(['', code.slice(last, m.index)]);
            const t = m[0]; let c = '';
            if (t[0] === '#') c = isPy ? 'c' : 'p';
            else if ((t[0] === '/' && (t[1] === '/' || t[1] === '*')) || t[0] === '{' || t.startsWith('(*')) c = 'c';
            else if (t[0] === '"' || t[0] === "'") c = 's';
            else if (/^\d/.test(t)) c = 'n';
            else { const w = isPas ? t.toLowerCase() : t; if ((isPas ? KWP : KW).has(w)) c = 'k'; else if ((isPas ? TYP : TY).has(w)) c = 't'; }
            toks.push([c, t]); last = re.lastIndex;
          }
          if (last < code.length) toks.push(['', code.slice(last)]);
          const lines = [''];
          toks.forEach(([c, txt]) => txt.split('\n').forEach((part, i) => {
            if (i > 0) lines.push('');
            if (part) lines[lines.length - 1] += c ? `<span class="h-${c}">${esc(part)}</span>` : esc(part);
          }));
          return lines;
        }

        // ------------------------------------------------------------ dựng HTML lời giải (xem trước + in)
        function renderText(text) {
          text = String(text || '').replace(/\r/g, '');
          if (!text.trim()) return '';
          if (/\[table|\[align=/.test(text)) return `<div class="sd-par">${toParagraphs(text)}</div>`;
          const items = []; let cur = null;
          text.split('\n').forEach(raw => {
            const m = raw.match(/^(\s*)([-−–—•*+])\s+(\S.*)$/);
            if (m) { cur = { t: 'li', lvl: (m[2] === '+' || m[1].length >= 2) ? 2 : 1, s: m[3].trim() }; items.push(cur); return; }
            if (!raw.trim()) { cur = null; return; }
            if (cur) { cur.s += ' ' + raw.trim(); return; }
            cur = { t: 'p', s: raw.trim() }; items.push(cur);
          });
          return items.map(it => it.t === 'li'
            ? `<div class="sd-li l${it.lvl}"><span class="sd-mk">${it.lvl === 2 ? '+' : '−'}</span><div class="sd-tx">${toParagraphs(it.s)}</div></div>`
            : `<div class="sd-par">${toParagraphs(it.s)}</div>`).join('');
        }
        // Nhận xét chung: tách [code:lang]…[/code] hoặc khối ```lang … ``` thành khung code (cùng kiểu "Code mẫu"), phần còn lại là văn bản
        function renderNote(text, d, col) {
          text = String(text || '').replace(/\r/g, '');
          const re = /(?:^|\n)[ \t]*\[code(?::([\w+#-]+))?\][ \t]*\n([\s\S]*?)\n?[ \t]*\[\/code\][ \t]*(?=\n|$)|(?:^|\n)[ \t]*(?:```|~~~)[ \t]*([\w+#-]*)[ \t]*\n([\s\S]*?)\n?[ \t]*(?:```|~~~)[ \t]*(?=\n|$)/gi;
          let h = '', last = 0, m;
          while ((m = re.exec(text))) {
            h += renderText(text.slice(last, m.index));
            const code = m[2] != null ? m[2] : m[4], lang = (m[1] || m[3] || '');
            const qa = (typeof qiLang === 'function') ? qiLang(lang, code) : (lang || 'cpp');
            h += renderCode({ code: code, lang: qa, caption: '' }, d, col);
            last = re.lastIndex;
          }
          return h + renderText(text.slice(last));
        }
        // mỗi dòng code = 1 hàng flex; dòng trống có ký tự rộng-0 để số dòng canh đúng baseline với chữ
        function renderCode(k, d, col) {
          const code = String(k.code || '').replace(/\r/g, '').replace(/\t/g, '    ').replace(/^(?:[ \t]*\n)+/, '').replace(/\s+$/, '');
          if (!code) return '';
          const lines = (d.color || col) ? hlLines(code, k.lang) : code.split('\n').map(esc);
          const cap = (k.caption || '').trim() ? `<div class="sd-cap">${inlineMath(k.caption)}</div>` : '';
          return `<div class="sd-code${d.lineNo ? '' : ' nol'}">${cap}<pre class="sd-pre">${lines.map(l => `<span class="l"><span class="t">${l || '&#8203;'}</span></span>`).join('')}</pre></div>`;
        }
        const solHead = (s, n, title) => (s.head && s.head.trim()) ? s.head.trim() : `Bài ${n}: ${title}`;
        // phần thân (các subtask) của 1 bài
        function subsHtml(s, n, d, o) {
          o = o || {};
          const bid = id => o.preview ? ` data-bid="${id}"` : '';
          let h = '', sn = 0;
          s.subs.forEach((u, ui) => {
            const blks = u.blocks.map(k => {
              const inner = k.t === 'code' ? renderCode(k, d, o.col) : renderText(k.text);
              return inner ? `<div class="sd-blk"${bid(k.id)}>${inner}</div>` : '';
            }).join('');
            if (u.kind === 'note') {   // mục "Nhận xét": soạn như subtask nhưng không đánh số, hiện dạng khung ghi chú
              if (!blks) return;
              h += `<div class="sd-note"${ui ? ' style="margin-top:1.1em"' : ''}><h3 class="sd-h3 sd-note-t"${bid(u.id)}>${inlineMath((u.title || '').trim() || NOTE_TITLES[0])}</h3>${blks}</div>`;
              return;
            }
            sn++;
            if (u.title.trim()) h += `<h3 class="sd-h3"${bid(u.id)}>${d.numbering ? `<span class="sd-num">${n}.${sn}</span>` : ''}${inlineMath(u.title)}</h3>`;
            h += blks;
          });
          return h;
        }
        // 1 bài trong tài liệu lời giải: tiêu đề mục + thân
        function secHtml(s, n, title, d, o) {
          o = o || {};
          return `<section class="sd-sec${o.newPage ? ' sd-newpage' : ''}"><h2 class="sd-h2"${o.preview ? ` data-bid="sec"` : ''}>${d.numbering ? `<span class="sd-num">${n}</span>` : ''}${inlineMath(solHead(s, n, title))}</h2>${subsHtml(s, n, d, o)}</section>`;
        }
        const titleOfState = (st, p) => String(((st && st.meta) || {})['f-title'] || '').trim() || (p && p.name) || '';
        // toàn bộ tài liệu lời giải cho danh sách bài [{ fi, pi }]
        function docHtml(items, d, o) {
          o = o || {};
          let h = `<h1 class="sd-title">${inlineMath(d.title || '')}</h1>`;
          if (!(d.title || '').trim()) h = '';
          let any = false;
          items.forEach(({ fi, pi, n }, k) => {
            const p = folders[fi].problems[pi], st = p.state || blankState();
            const s = solOfState(st); if (!solHas(s)) return;
            h += secHtml(s, n || k + 1, titleOfState(st, p), d, { col: o.col, newPage: d.newPageSection && any });
            any = true;
          });
          return any ? h : '';
        }
        function mathRender(el) {
          if (!window.renderMathInElement) return;
          try { renderMathInElement(el, { delimiters: [{ left: '$$', right: '$$', display: true }, { left: '$', right: '$', display: false }], throwOnError: false }); } catch (e) { /* bỏ qua */ }
        }
        const docVars = d => `--sd-fs:${num(d.fs, 8, 16, 11)}pt;--sd-cfs:${num(d.codeFs, 5, 12, 7.5)}pt`;

        // ------------------------------------------------------------ cấu hình in lời giải (lưu trình duyệt)
        const SP_KEY = 'examBuilder_solprint_v1';
        const spGet = () => { try { const o = JSON.parse(localStorage.getItem(SP_KEY) || '{}'); return { mode: ['none', 'after', 'each'].includes(o.mode) ? o.mode : 'none' }; } catch (e) { return { mode: 'none' }; } };
        const spSet = o => { try { localStorage.setItem(SP_KEY, JSON.stringify(o)); } catch (e) { /* bỏ qua */ } };

        // ------------------------------------------------------------ nối vào app: state.sol, tờ xem trước, in
        solHook.get = () => clone(sol);
        let ovMode = null, ovPick = null;      // ghi đè tạm thời khi bấm các nút "In nhanh"
        solHook.mode = () => ovMode || spGet().mode;
        solHook.setTempMode = (m) => { ovMode = m; };
        solHook.n = 0;
        solHook.set = function (state) {
          let s;
          if (state && state.sol && solHas(state.sol)) s = normSol(clone(state.sol));
          else {
            const lg = legacyOf(state);
            if (lg) {                      // chuyển một lần Ý tưởng/Code mẫu cũ sang cấu trúc mới
              s = lg;
              state.sol = clone(lg);   // lưu vào bài (kể cả bài không phải bài đang mở)
              if (state.solution) { ['f-sol-idea', 'f-sol-complexity', 'f-sol-code'].forEach(k => { state.solution[k] = ''; const el = $q(k); if (el) el.value = ''; }); }
            } else s = normSol(clone((state && state.sol) || {}));
          }
          sol = s;
          D();   // chạy chuyển đổi dữ liệu thư mục cũ nếu có
          paintEditor();
        };
        // tờ xem trước dạng màu: phần "Hướng dẫn giải" nằm ngay dưới đề
        solHook.sheet = function () {
          const sec = $q('solution-section'), body = $q('solSheetBody'); if (!sec || !body) return;
          const has = solHas(sol), d = D();
          const n = solHook.n || (activeProblemIdx + 1);
          body.setAttribute('style', docVars(d));
          body.innerHTML = has ? subsHtml(sol, n, d, { col: true }) : '';
          sec.classList.toggle('hidden', !has);
          sec.classList.toggle('solution-hide-print', has && !forceSolutionOverride);
        };
        // đề thuần văn bản: khối lời giải ngay sau bài (mode "each") hoặc cả tài liệu sau đề (mode "after")
        solHook.inlinePlain = function (st, n, fi) {
          if (solHook.mode() !== 'each') return '';
          const s = solOfState(st); if (!solHas(s)) return '';
          const d = D(folders[fi]);
          return `<div class="sd-doc sd-inline" style="${docVars(d)}"><h3 class="sd-h3 sd-sol-t">Lời giải</h3>${subsHtml(s, n, d, { col: getPlainCodeColor() })}</div>`;
        };
        solHook.afterPlain = function (items) {
          if (solHook.mode() !== 'after') return '';
          const d = D(folders[items[0].fi]);
          const h = docHtml(items, d, { col: getPlainCodeColor() });
          return h ? `<div class="sd-doc sd-after" style="${docVars(d)}">${h}</div>` : '';
        };
        solHook.afterColor = function (items) {
          if (solHook.mode() !== 'after' || forceSolutionOverride) return '';
          const d = D(folders[items[0].fi]);
          const h = docHtml(items, d, { col: true });
          return h ? `<div class="sd-doc sd-col sd-after" style="${docVars(d)}">${h}</div>` : '';
        };

        // ------------------------------------------------------------ tab "Lời giải" (soạn lời giải của bài đang mở)
        const collapsed = new Set();
        let fileTarget = null, rpT = 0;
        const ctl = (id, i, len) => `<button type="button" class="sol-ib" data-a="up" data-id="${id}" title="Lên"${i === 0 ? ' disabled' : ''}>${ic('arrow-up')}</button>`
          + `<button type="button" class="sol-ib" data-a="down" data-id="${id}" title="Xuống"${i === len - 1 ? ' disabled' : ''}>${ic('arrow-down')}</button>`
          + `<button type="button" class="sol-ib dan" data-a="del" data-id="${id}" title="Xoá">${ic('trash-can')}</button>`;
        function blkHtml(u, k, ki) {
          const lines = String(k.t === 'code' ? k.code : k.text).split('\n').length;
          if (k.t === 'code') {
            return `<div class="sol-blk-ed"><div class="sol-blk-h"><span class="sol-tag c">CODE</span>
              <select class="field-input sol-lang" data-id="${k.id}" data-f="lang">${LANGS.map(([v, l]) => `<option value="${v}"${k.lang === v ? ' selected' : ''}>${l}</option>`).join('')}</select>
              <button type="button" class="sol-btn sm" data-a="code-file" data-id="${k.id}" title="Nạp code từ file">${ic('file-import')} Nạp file</button>
              <span class="sol-sp"></span>${ctl(k.id, ki, u.blocks.length)}</div>
              <textarea class="field-textarea sol-code-ta" rows="${Math.min(18, Math.max(6, lines + 1))}" spellcheck="false" data-id="${k.id}" data-f="code" placeholder="Dán code vào đây… (Tab để thụt lề, Shift+Tab để lùi)">${esc(k.code)}</textarea>
              <input class="field-input sol-cap" data-id="${k.id}" data-f="caption" value="${ea(k.caption)}" placeholder="Chú thích phía trên code (tuỳ chọn)"></div>`;
          }
          return `<div class="sol-blk-ed"><div class="sol-blk-h"><span class="sol-tag t">Ý GIẢI</span><span class="sol-sp"></span>${ctl(k.id, ki, u.blocks.length)}</div>
            <textarea class="field-textarea" rows="${Math.min(14, Math.max(4, lines + 1))}" data-tools="bold,math,highlight,align,table,image" data-id="${k.id}" data-f="text" placeholder="- Ràng buộc $m \\le 40$ suy ra $n \\le 41$.&#10;- Dijkstra từ đỉnh 1 để tìm đường ngắn nhất.&#10;+ ý cấp 2 (thụt vào)">${esc(k.text)}</textarea></div>`;
        }
        function subHtml(u, ui) {
          const open = !collapsed.has(u.id), n = activeProblemIdx + 1, d = D();
          const isNote = u.kind === 'note', sn = sol.subs.slice(0, ui + 1).filter(x => x.kind !== 'note').length;
          return `<div class="sol-sub">
            <div class="sol-row"><button type="button" class="sol-ib" data-a="toggle" data-id="${u.id}" title="Thu gọn / mở rộng">${ic(open ? 'chevron-down' : 'chevron-right')}</button>
              ${isNote ? `<span class="sol-tag t" title="Mục nhận xét">NHẬN XÉT</span>` : `<span class="sol-no">${d.numbering ? `${n}.${sn}` : '–'}</span>`}
              <input class="field-input" data-id="${u.id}" data-f="title" value="${ea(u.title)}" placeholder="${isNote ? 'Tiêu đề nhận xét (để trống = Nhận xét chung)' : 'Tên mục con, vd: Subtask ' + sn}">${ctl(u.id, ui, sol.subs.length)}</div>
            ${open ? u.blocks.map((k, ki) => blkHtml(u, k, ki)).join('') + `<div class="sol-add"><button type="button" class="sol-btn sm" data-a="blk-text" data-id="${u.id}">＋ Ý giải thích</button><button type="button" class="sol-btn sm" data-a="blk-code" data-id="${u.id}">＋ Code</button></div>` : `<div class="sol-hint" style="margin:.3rem 0 0 2.4rem">${u.blocks.length} khối nội dung (đã thu gọn)</div>`}
          </div>`;
        }
        // ------------------------------------------------------------ NHẬP NHANH LỜI GIẢI bằng cấu trúc ###
        // Dán một đoạn văn bản chia mục bằng dòng "### Tên mục" (hoặc <### Tên mục>) -> tự tách thành tiêu đề / nhận xét / subtask / code.
        let qiText = '', qiOpen = false, qiMode = 'replace', addMenu = false;
        const QI_LANG = { cpp: 'cpp', 'c++': 'cpp', c: 'cpp', cc: 'cpp', py: 'py', py3: 'py', python: 'py', pas: 'pas', pascal: 'pas', java: 'java', js: 'js', javascript: 'js', text: 'text', txt: 'text', plain: 'text' };
        const qiFold = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/đ/g, 'd').replace(/[^a-z0-9+# ]+/g, ' ').replace(/\s+/g, ' ').trim();
        const QI_HEAD = /^\s*(?:<\s*#{2,4}\s*(.*?)\s*>?|#{2,4}(?:[ \t]+(.*?)[ \t]*#*)?)\s*$/;
        const QI_NOTE = new Set(NOTE_TITLES.map(qiFold).concat(['ghi chu', 'nhan xet', 'nhan xet chung', 'danh gia', 'danh gia chung', 'luu y', 'luu y chung', 'note']));
        const QI_TITLE = new Set(['tieu de', 'ten bai', 'title', 'head', 'dau de', 'tieu de muc']);
        const qiTrim = arr => { let a = 0, b = arr.length; while (a < b && !arr[a].trim()) a++; while (b > a && !arr[b - 1].trim()) b--; return arr.slice(a, b); };
        function qiLang(l, code) {
          const k = String(l || '').toLowerCase().trim();
          if (QI_LANG[k]) return QI_LANG[k];
          try { if (typeof hlGuess === 'function') { const g = String(hlGuess(code) || '').toLowerCase(); if (QI_LANG[g]) return QI_LANG[g]; } } catch (e) { /* bỏ qua */ }
          return 'cpp';
        }
        function qiParse(text) {
          const out = { head: '', note: '', noteTitle: '', subs: [], nCode: 0 };
          const newS = title => ({ id: uid(), title: title || '', blocks: [] });
          let cur = null, inFence = null, fbuf = [], pend = false;
          function flush() {
            if (!cur) return;
            const t = qiTrim(cur.buf); cur.buf = [];
            if (!t.length) return;
            if (cur.kind === 'head') out.head = t.join(' ').replace(/\s+/g, ' ').trim();
            else if (cur.kind === 'sub') cur.sub.blocks.push(newText(t.join('\n')));
            else if (cur.kind === 'code') { const code = t.join('\n'); cur.sub.blocks.push(newCode(cur.lang || qiLang('', code), code)); out.nCode++; }
          }
          function defaultSub() { const u = newS('Lời giải'); out.subs.push(u); cur = { kind: 'sub', sub: u, buf: [] }; }
          function start(title) {
            flush(); pend = false;
            const f = qiFold(title);
            if (!f) { const u = newS(''); out.subs.push(u); cur = { kind: 'sub', sub: u, buf: [] }; pend = true; return; }
            if (QI_TITLE.has(f)) { cur = { kind: 'head', buf: [] }; return; }
            if (QI_NOTE.has(f) || /^(nhan xet|ghi chu|danh gia|luu y)\b/.test(f)) { const u = newS(title.trim()); u.kind = 'note'; out.subs.push(u); cur = { kind: 'sub', sub: u, buf: [] }; return; }
            const m = f.match(/^(?:code|ma nguon|source|source code|ma mau)(?: (.+))?$/);
            if (m) {
              const toks = (m[1] || '').split(' ').filter(t => t && t !== 'mau' && t !== 'ma' && t !== 'nguon');
              if (toks.length <= 1 && toks.every(t => QI_LANG[t])) {
                const u = out.subs.length ? out.subs[out.subs.length - 1] : (() => { const x = newS('Lời giải'); out.subs.push(x); return x; })();
                cur = { kind: 'code', sub: u, lang: toks[0] ? QI_LANG[toks[0]] : '', buf: [] }; return;
              }
            }
            const u = newS(title.trim()); out.subs.push(u); cur = { kind: 'sub', sub: u, buf: [] };
          }
          String(text || '').replace(/\r/g, '').split('\n').forEach(raw => {
            if (inFence) {
              const closing = inFence.t === 'md' ? /^\s*(```|~~~)\s*$/.test(raw) : /^\s*\[\/code\]\s*$/i.test(raw);
              if (closing) {
                if (inFence.own) { const t = qiTrim(fbuf); if (t.length) { const code = t.join('\n'); cur.sub.blocks.push(newCode(qiLang(inFence.lang, code), code)); out.nCode++; } fbuf = []; }
                inFence = null; return;
              }
              if (inFence.own) fbuf.push(raw); else cur.buf.push(raw);
              return;
            }
            const canFence = !cur || cur.kind === 'sub' || cur.kind === 'code';
            if (canFence) {
              const fm = raw.match(/^\s*(```|~~~)\s*([\w+#-]*)\s*$/), tm = raw.match(/^\s*\[code(?::([\w+#-]+))?\]\s*$/i);
              if (fm || tm) {
                const lang = (fm ? fm[2] : tm[1]) || '';
                if (cur && cur.kind === 'code') { inFence = { t: fm ? 'md' : 'tag', own: false }; if (lang && QI_LANG[lang.toLowerCase()] && !cur.lang) cur.lang = QI_LANG[lang.toLowerCase()]; return; }
                if (!cur) defaultSub(); else flush();
                inFence = { t: fm ? 'md' : 'tag', own: true, lang }; fbuf = []; return;
              }
            }
            const h = raw.match(QI_HEAD);
            if (h && raw.trim()) { start(h[1] !== undefined ? h[1] : (h[2] || '')); return; }
            if (pend) { if (!raw.trim()) return; cur.sub.title = raw.trim(); pend = false; return; }
            if (!cur) { if (!raw.trim()) return; defaultSub(); }
            cur.buf.push(raw);
          });
          if (inFence && inFence.own) { const t = qiTrim(fbuf); if (t.length) { const code = t.join('\n'); cur.sub.blocks.push(newCode(qiLang(inFence.lang, code), code)); out.nCode++; } }
          flush();
          out.subs.forEach(u => { if (!u.blocks.length) u.blocks.push(newText('')); });
          return out;
        }
        // cầu nối cho bộ nhập đề (### Lời giải … #### mục con): dựng cấu trúc lời giải từ văn bản
        function qiToSol(text) { const r = qiParse(text); return (r.subs.length || r.head) ? normSol({ head: r.head, subs: r.subs }) : null; }
        window.__solParseToSol = text => { const s = qiToSol(text); return s ? clone(s) : null; };
        window.__solFromText = text => { const s = qiToSol(text); if (!s) return; sol = s; solChanged(true); };
        function qiStatus(text) {
          if (!String(text || '').trim()) return '';
          const r = qiParse(text), parts = [];
          if (r.head) parts.push('tiêu đề');
          const nn = r.subs.filter(u => u.kind === 'note').length;
          parts.push((r.subs.length - nn) + ' subtask'); if (nn) parts.push(nn + ' nhận xét');
          parts.push(r.nCode + ' khối code');
          return 'Nhận diện: ' + parts.join(' · ');
        }
        const QI_SAMPLE = [
          '### Tiêu đề', 'Bài 1: Đếm cặp', '',
          '### Nhận xét chung', '- Bài cơ bản, cần chú ý tràn số: dùng kiểu 64 bit.', '',
          '### Subtask 1: $n \\le 1000$', '- Duyệt mọi cặp $(i, j)$ và kiểm tra điều kiện.', '- Độ phức tạp: $O(n^2)$.', '',
          '### Code C++', '#include <bits/stdc++.h>', 'using namespace std;', 'int main() {', '    int n; cin >> n;', '    return 0;', '}', '',
          '### Subtask 2: $n \\le 10^5$', '- Sắp xếp rồi dùng hai con trỏ.', '- Độ phức tạp: $O(n \\log n)$.'
        ].join('\n');
        function qiExport() {
          const o = [];
          if ((sol.head || '').trim()) o.push('### Tiêu đề\n' + sol.head.trim());
          sol.subs.forEach((u, i) => {
            const bl = u.blocks.map(k => k.t === 'code' ? (String(k.code || '').trim() ? '```' + (k.lang || 'cpp') + '\n' + String(k.code).replace(/\s+$/, '') + '\n```' : '') : String(k.text || '').trim()).filter(Boolean);
            o.push('### ' + (u.title.trim() || (u.kind === 'note' ? NOTE_TITLES[0] : 'Subtask ' + (i + 1))) + (bl.length ? '\n' + bl.join('\n\n') : ''));
          });
          qiText = o.join('\n\n'); qiOpen = true; paintEditor();
        }
        async function qiApply() {
          const r = qiParse(qiText);
          if (!r.subs.length && !r.head) return toast('Chưa nhận diện được nội dung — hãy mở đầu mỗi mục bằng một dòng ### Tên mục.');
          if (qiMode === 'replace' && solHas(sol) && !await pokeConfirm('Thay các subtask hiện tại của bài này bằng nội dung vừa nhập? Không thể hoàn tác.', { okText: 'Thay thế', danger: true })) return;
          if (qiMode === 'replace') {
            sol.subs = r.subs;
            if (r.head) sol.head = r.head;
          } else {
            r.subs.forEach(u => sol.subs.push(u));
            if (r.head && !String(sol.head || '').trim()) sol.head = r.head;
          }
          normSol(sol);
          qiText = ''; qiOpen = false;
          solChanged(true);
          { const nn = r.subs.filter(u => u.kind === 'note').length; toast('Đã nhập ' + (r.subs.length - nn) + ' subtask' + (nn ? ', ' + nn + ' nhận xét' : '') + ', ' + r.nCode + ' khối code.'); }
        }
        function qiDrawerHtml() {
          if (!qiOpen) return '';
          return `<div class="sol-qi-drawer">
            <textarea id="solQiTa" class="field-textarea sol-qi-ta sol-code-ta" rows="12" spellcheck="false" placeholder="### Subtask 1: $n \\le 1000$&#10;- Ý giải thích…&#10;&#10;### Code C++&#10;#include &lt;bits/stdc++.h&gt;&#10;…&#10;&#10;### Subtask 2&#10;…">${esc(qiText)}</textarea>
            <div class="sol-qi-st" id="solQiSt">${esc(qiStatus(qiText))}</div>
            <div class="sol-qi-opt"><label><input type="radio" name="qiMode" value="replace"${qiMode === 'replace' ? ' checked' : ''}> Thay các subtask hiện có</label><label><input type="radio" name="qiMode" value="append"${qiMode === 'append' ? ' checked' : ''}> Thêm vào cuối</label></div>
            <div class="sol-view-row" style="margin-top:.45rem"><button type="button" class="sol-btn pri" data-a="qi-apply">${ic('wand-magic-sparkles')} Áp dụng</button><button type="button" class="sol-btn sm" data-a="qi-sample">${ic('file-lines')} Chèn mẫu</button><button type="button" class="sol-btn sm" data-a="qi-export">${ic('file-export')} Lấy từ lời giải hiện tại</button><button type="button" class="sol-btn sm" data-a="qi-clear">${ic('eraser')} Xoá ô</button></div>
            <div class="sol-qi-ex"><b>Quy ước:</b> <code>### Tiêu đề</code> · <code>### Nhận xét chung</code> · <code>### Subtask ...</code> · <code>### Code C++ / Python / Pascal / Java</code> · hoặc khối <code>&#96;&#96;&#96;cpp … &#96;&#96;&#96;</code>.</div>
          </div>`;
        }
        function paintEditor() {
          const host = $q('solxBody'); if (!host) return;
          const st = host.scrollTop;
          const p = problems[activeProblemIdx];
          const liveT = ($q('f-title') || {}).value; const autoHead = `Bài ${activeProblemIdx + 1}: ${(liveT || '').trim() || (p && p.name) || ''}`;
          host.innerHTML = `
            <div class="sol-ctrl-card">
              <label class="sol-fld"><span>Tiêu đề mục trong tài liệu lời giải</span><input class="field-input" data-id="head" data-f="head" value="${ea(sol.head)}" placeholder="${ea(autoHead)} (để trống = tự động)"></label>
              <div class="sol-ctrl-bar">
                <div class="sol-view-row">
                  <button type="button" class="sol-btn sm" data-a="view" data-v="sol">${ic('eye')} Chỉ lời giải</button>
                  <button type="button" class="sol-btn sm" data-a="view" data-v="both">${ic('layer-group')} Đề + lời giải</button>
                  <button type="button" class="sol-btn sm" data-a="goprint">${ic('print')} Cài đặt in</button>
                </div>
                <button type="button" class="sol-btn sm${qiOpen ? ' pri' : ''}" data-a="qi-toggle">${ic('bolt')} ${qiOpen ? 'Ẩn nhập nhanh' : 'Nhập nhanh ###'}</button>
              </div>
              ${qiDrawerHtml()}
            </div>
            ${sol.subs.length ? sol.subs.map((u, ui) => subHtml(u, ui)).join('') : `<div class="sol-empty-clean">
              <div class="sol-empty-art">
                <img src="https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/151.png" alt="Mew" onerror="this.remove()">
              </div>
              <b>Bài này chưa có lời giải</b>
              <p>Chia lời giải thành từng subtask (kèm ý giải thích &amp; code mẫu), tự đồng bộ sang PDF &amp; Word.</p>
              <div class="sol-empty-actions">
                <button type="button" class="sol-btn pri" data-a="sub-add">${ic('list-check')} Thêm Subtask đầu tiên</button>
                <button type="button" class="sol-btn" data-a="note-add">${ic('comment-dots')} Thêm Nhận xét</button>
              </div>
            </div>`}
            ${sol.subs.length ? `<div class="sol-add">${addMenu
              ? `<span class="sol-hint" style="align-self:center">Thêm mục:</span><button type="button" class="sol-btn pri" data-a="sub-add">${ic('list-check')} Subtask</button><button type="button" class="sol-btn pri" data-a="note-add">${ic('comment-dots')} Nhận xét</button><button type="button" class="sol-btn sm" data-a="add-menu">Huỷ</button>`
              : `<button type="button" class="sol-btn pri" data-a="add-menu">＋ Thêm mục</button>`}</div>` : ''}
            <details class="sol-cheat"><summary>Cú pháp nhanh trong ô “Ý giải thích”</summary>
              <ul>
                <li><code>- ý</code> → gạch đầu dòng “−”; <code>+ ý</code> (hoặc thụt 2 dấu cách) → ý cấp 2 “+”</li>
                <li>Dòng viết tiếp ngay dưới sẽ nối vào ý trên; <b>dòng trống</b> = đoạn mới</li>
                <li><code>$m \\le 40$</code> công thức · <code>**đậm**</code> · <code>__nghiêng__</code> · <code>==tô nền==</code></li>
                <li>Tiêu đề tài liệu, đầu trang, cỡ chữ, số dòng code… chỉnh ở <b>Setting › Lời giải</b></li>
              </ul>
            </details>`;
          host.querySelectorAll('textarea[data-tools]').forEach(attachToolbar);
          host.scrollTop = st;
        }
        function nodeOf(id) { for (const u of sol.subs) { if (u.id === id) return u; for (const k of u.blocks) if (k.id === id) return k; } return null; }
        function locate(id) {
          for (let ui = 0; ui < sol.subs.length; ui++) {
            const u = sol.subs[ui];
            if (u.id === id) return { arr: sol.subs, i: ui, node: u, kind: 'sub' };
            for (let ki = 0; ki < u.blocks.length; ki++) if (u.blocks[ki].id === id) return { arr: u.blocks, i: ki, node: u.blocks[ki], kind: 'blk' };
          }
          return null;
        }
        function solChanged(structural) {
          scheduleAutosave();
          if (structural) paintEditor();
          clearTimeout(rpT); rpT = setTimeout(() => renderPreview(), structural ? 0 : 220);
        }
        async function doDelete(id) {
          const L = locate(id); if (!L) return;
          let need = true, msg;
          if (L.kind === 'sub') msg = `Xoá subtask “${L.node.title || '(chưa đặt tên)'}” cùng ${L.node.blocks.length} khối nội dung? Không thể hoàn tác.`;
          else { need = !!String(L.node.t === 'code' ? L.node.code : L.node.text).trim(); msg = 'Xoá khối này? Không thể hoàn tác.'; }
          if (need && !await pokeConfirm(msg, { okText: 'Xoá', danger: true })) return;
          L.arr.splice(L.i, 1); solChanged(true);
        }
        function bindEditor() {
          const host = $q('solxBody');
          host.addEventListener('input', e => {
            if (e.target && e.target.id === 'solQiTa') { qiText = e.target.value; const sx = $q('solQiSt'); if (sx) sx.textContent = qiStatus(qiText); return; }
            const t = e.target, id = t.dataset && t.dataset.id, f = t.dataset && t.dataset.f; if (!id || !f) return;
            if (id === 'head') { sol.head = t.value; return solChanged(false); }
            const n = nodeOf(id); if (!n) return;
            n[f] = t.value; solChanged(false);
          });
          host.addEventListener('change', e => { if (e.target && e.target.name === 'qiMode') qiMode = e.target.value === 'append' ? 'append' : 'replace'; });
          host.addEventListener('focusin', e => {
            const id = e.target.dataset && e.target.dataset.id; if (!id || id === 'head') return;
            if (!document.body.classList.contains('pv-sol') && !document.body.classList.contains('pv-both')) return;
            const el = document.querySelector(`#solPreview [data-bid="${id}"], #solution-section [data-bid="${id}"]`);
            if (el) { el.scrollIntoView({ block: 'center', behavior: 'smooth' }); el.classList.add('sd-flash'); setTimeout(() => el.classList.remove('sd-flash'), 1100); }
          });
          host.addEventListener('keydown', e => {
            const t = e.target;
            if (e.key !== 'Tab' || !t.classList || !t.classList.contains('sol-code-ta')) return;
            e.preventDefault();
            const v = t.value, s = t.selectionStart, en = t.selectionEnd;
            if (s === en && !e.shiftKey) t.setRangeText('    ', s, en, 'end');
            else {
              const ls = v.lastIndexOf('\n', s - 1) + 1; let le = v.indexOf('\n', en); if (le < 0) le = v.length;
              const seg = v.slice(ls, le);
              t.setRangeText(e.shiftKey ? seg.replace(/^( {1,4}|\t)/gm, '') : seg.replace(/^(?=.)/gm, '    '), ls, le, 'select');
            }
            t.dispatchEvent(new Event('input', { bubbles: true }));
          });
          host.addEventListener('click', e => {
            const b = e.target.closest('[data-a]'); if (!b || b.disabled) return;
            const a = b.dataset.a, id = b.dataset.id;
            if (a === 'view') return setView(b.dataset.v);
            if (a === 'goprint') return goDock('sol');
            if (a === 'qi-toggle') { qiOpen = !qiOpen; return paintEditor(); }
            if (a === 'qi-apply') return qiApply();
            if (a === 'qi-sample') { qiText = QI_SAMPLE; return paintEditor(); }
            if (a === 'qi-export') return qiExport();
            if (a === 'qi-clear') { qiText = ''; return paintEditor(); }
            if (a === 'add-menu') { addMenu = !addMenu; return paintEditor(); }
            if (a === 'sub-add') { addMenu = false; const u = newSub(`Subtask ${sol.subs.filter(x => x.kind !== 'note').length + 1}`); sol.subs.push(u); return solChanged(true); }
            if (a === 'note-add') { addMenu = false; sol.subs.push(newSub('', 'note')); return solChanged(true); }
            if (a === 'blk-text') { nodeOf(id).blocks.push(newText('')); return solChanged(true); }
            if (a === 'blk-code') { nodeOf(id).blocks.push(newCode('cpp', '')); return solChanged(true); }
            if (a === 'toggle') { collapsed.has(id) ? collapsed.delete(id) : collapsed.add(id); return paintEditor(); }
            if (a === 'code-file') { fileTarget = id; return $q('solxFile').click(); }
            if (a === 'del') return doDelete(id);
            if (a === 'up' || a === 'down') {
              const L = locate(id); if (!L) return;
              const j = L.i + (a === 'up' ? -1 : 1); if (j < 0 || j >= L.arr.length) return;
              [L.arr[L.i], L.arr[j]] = [L.arr[j], L.arr[L.i]]; solChanged(true);
            }
          });
          $q('solxFile').addEventListener('change', e => {
            const f = e.target.files[0]; e.target.value = ''; const k = fileTarget && nodeOf(fileTarget); if (!f || !k) return;
            const r = new FileReader();
            r.onload = () => {
              k.code = String(r.result || '');
              const map = { cpp: 'cpp', cc: 'cpp', cxx: 'cpp', c: 'cpp', h: 'cpp', py: 'py', pas: 'pas', pp: 'pas', java: 'java', js: 'js', txt: 'text' };
              const ext = (f.name.split('.').pop() || '').toLowerCase(); if (map[ext]) k.lang = map[ext];
              solChanged(true);
            };
            r.readAsText(f);
          });
        }

        // ------------------------------------------------------------ xem trước: Đề | Lời giải | Đề + lời giải
        const VIEW_KEY = 'examBuilder_solview_v1';
        let view = 'exam';
        function setView(v) {
          view = ['exam', 'sol', 'both'].includes(v) ? v : 'exam';
          document.body.classList.remove('pv-exam', 'pv-sol', 'pv-both'); document.body.classList.add('pv-' + view);
          document.querySelectorAll('#v2ViewSeg button').forEach(b => b.classList.toggle('on', b.dataset.v === view));
          try { localStorage.setItem(VIEW_KEY, view); } catch (e) { /* bỏ qua */ }
          drawSolPreview(); drawPlainSol();
        }
        function drawSolPreview() {
          const host = $q('solPreview'); if (!host || view !== 'sol') return;
          const d = D(), has = solHas(sol);
          const p = problems[activeProblemIdx];
          host.innerHTML = `<div class="sd-doc sd-prevpaper${spColor() ? ' sd-col' : ''}" style="${docVars(d)}">${has ? secHtml(sol, activeProblemIdx + 1, titleOfState(p && p.state, p), d, { preview: true, col: spColor() }) : '<p class="sd-empty">Bài này chưa có lời giải — mở tab “Lời giải” để soạn.</p>'}</div>`;
          mathRender(host);
        }
        const spColor = () => !document.body.classList.contains('v2-plain-view');
        function drawPlainSol() {
          const host = $q('plainPreview'); if (!host) return;
          const old = host.querySelector('.sd-solpv'); if (old) old.remove();
          if (view !== 'both' || !document.body.classList.contains('v2-plain-view') || !solHas(sol)) return;
          const d = D();
          const el = document.createElement('div'); el.className = 'sd-doc sd-solpv'; el.setAttribute('style', docVars(d));
          el.innerHTML = `<h3 class="sd-h3 sd-sol-t">Lời giải</h3>${subsHtml(sol, activeProblemIdx + 1, d, { preview: true, col: getPlainCodeColor() })}`;
          host.appendChild(el); mathRender(el);
        }
        function initView() {
          const bar = document.querySelector('.v2-prevbar'), frame = document.querySelector('#layoutGrid > section .poke-tablet-frame');
          if (!bar || !frame) return;
          const seg = document.createElement('div'); seg.className = 'v2-seg'; seg.id = 'v2ViewSeg';
          seg.innerHTML = '<button type="button" data-v="exam" title="Chỉ đề bài">Đề</button><button type="button" data-v="sol" title="Chỉ lời giải của bài đang mở">Lời giải</button><button type="button" data-v="both" title="Đề bài, lời giải ngay bên dưới">Đề + lời giải</button>';
          const grow = bar.querySelector('.grow'); bar.insertBefore(seg, grow);
          const qb = document.createElement('button'); qb.type = 'button'; qb.className = 'v2-pbtn'; qb.id = 'v2SolPrint'; qb.title = 'In kèm lời giải (theo chế độ xem trước đang chọn)';
          qb.innerHTML = ic('lightbulb') + ' In lời giải ' + ic('chevron-down'); bar.appendChild(qb);
          qb.addEventListener('click', e => { e.stopPropagation(); quickMenu(qb); });
          seg.addEventListener('click', e => { const b = e.target.closest('button'); if (b) setView(b.dataset.v); });
          const host = document.createElement('div'); host.id = 'solPreview'; host.className = 'no-print'; frame.after(host);
          const _rp = renderPreview;
          renderPreview = function () { const r = _rp.apply(this, arguments); setTimeout(() => { drawSolPreview(); drawPlainSol(); }, 230); return r; };
          const ph = $q('plainPreview');
          if (ph) new MutationObserver(() => { if (view === 'both' && document.body.classList.contains('v2-plain-view') && !ph.querySelector('.sd-solpv')) drawPlainSol(); }).observe(ph, { childList: true });
          new MutationObserver(() => { drawSolPreview(); drawPlainSol(); }).observe(document.body, { attributes: true, attributeFilter: ['class'] });
          let saved = 'exam'; try { saved = localStorage.getItem(VIEW_KEY) || 'exam'; } catch (e) { /* bỏ qua */ }
          setView(saved);
        }

        // ------------------------------------------------------------ SETTING: các thẻ (thay các pop-up)
        const card = (id, title, icon, body) => `<div class="v2-card pdock-card" id="${id}"><div class="v2-card-t">${ic(icon)}${title}</div>${body}</div>`;
        function buildShells() {
          const wm = document.querySelector('#formPanel [data-panel="watermark"]'); if (!wm) return false;
          const dock = document.createElement('div'); dock.id = 'printDock'; dock.style.display = 'contents';
          dock.innerHTML =
            card('dkPick', 'Chọn bài để in', 'folder-open', `<p class="v2-hint" style="margin:0 0 .6rem">Tick thư mục rồi nhập khoảng bài (vd <code>1-3</code> <code>2-6</code> <code>1,3,5</code>) hoặc bấm các số. Để trống = tất cả bài. Áp dụng cho <b>In gộp</b>, <b>Đề thuần văn bản</b> và <b>In lời giải riêng</b>.</p>
              <div class="pasel-tools"><button type="button" class="pasel-link" data-dk="all">Chọn tất cả thư mục</button><button type="button" class="pasel-link" data-dk="none">Bỏ chọn hết</button></div>
              <div class="pasel-src" style="display:none"><label>Đầu đề &amp; tổng quan lấy theo thư mục:</label><select class="pasel-src-select"></select></div>
              <div class="pasel-list" id="dkList"></div><div class="pasel-summary" id="dkSummary"></div>`) +
            card('dkSol', 'Lời giải khi in', 'lightbulb', `
              <p class="v2-hint" style="margin:0 0 .6rem">Áp dụng cho <b>In gộp cả đề</b> (màu), <b>In đề thuần văn bản</b> và <b>In bài đang mở</b>. Lời giải của từng bài soạn ở tab <b>Lời giải</b>.</p>
              <div class="sol-modes" id="dkModes">
                <label><input type="radio" name="dkSolMode" value="none"><span><b>Không in lời giải</b><em>Chỉ in đề bài.</em></span></label>
                <label><input type="radio" name="dkSolMode" value="after"><span><b>In toàn bộ lời giải sau đề</b><em>Hết đề mới tới lời giải; Bài 1 bắt đầu ở trang mới.</em></span></label>
                <label><input type="radio" name="dkSolMode" value="each"><span><b>In lời giải sau mỗi bài</b><em>Lời giải của bài nào nằm ngay sau bài đó.</em></span></label>
              </div>
              <div class="ps-sub" style="margin-top:.9rem">In nhanh — không cần đổi cài đặt ở trên</div>
              <div class="sol-qgrid"><span></span><b>Bản màu</b><b>Bản thuần</b>${QUICK.map(q => `<span>${q[1]}</span><button type="button" class="sol-btn sm" data-qa="col:${q[0]}">${ic('print')} In</button><button type="button" class="sol-btn sm" data-qa="plain:${q[0]}">${ic('print')} In</button>`).join('')}</div>
              <p class="v2-hint" style="margin:.6rem 0 0">“Các bài đã chọn” lấy theo thẻ <b>Chọn bài để in</b>. Bản màu giống đề màu; bản thuần là đề thi giấy đen trắng. Phần chỉ-lời-giải theo Tiêu đề, đầu trang, cỡ chữ chỉnh ở nhóm <b>Lời giải</b>.</p>`) +
            card('dkSetup', 'Thiết lập trang in', 'file', `<label class="v2-f" style="display:block;margin-bottom:.7rem"><span>Áp dụng cho kiểu in</span><select id="dkSetupSel"><option value="single">In bài đang mở</option><option value="all">In gộp đề (màu)</option><option value="plain">In đề thuần văn bản</option><option value="answer">Xuất PDF đáp án</option></select></label><div id="dkSetupBody"></div>`) +
            card('dkPlain', 'Tuỳ chọn đề thuần văn bản', 'font', `<div class="pasel-plainopt">
                <label><input type="checkbox" class="pl-newpage"><span><b>Mỗi bài bắt đầu ở trang mới</b><em>Mặc định tắt: các bài viết liền nhau.</em></span></label>
                <label><input type="checkbox" class="pl-showpts"><span><b>Hiện cột Điểm trong trang Tổng quan</b><em>Điểm từng bài nhập ở khung “Điểm từng bài” bên dưới.</em></span></label>
                <label><input type="checkbox" class="pl-codecolor"><span><b>Tô màu code khi in</b><em>Khung code trong đề và code mẫu trong lời giải có màu từ khoá, chuỗi, số, chú thích… (nền vẫn trắng).</em></span></label>
                <label><input type="checkbox" class="pl-fontcm"><span><b>Dùng font Computer Modern</b><em>Chuyển toàn bộ đề sang font LaTeX như đề mẫu PDF.</em></span></label>
                <label><input type="checkbox" class="pl-ovtime"><span><b>Hiện cột Thời gian trong trang Tổng quan</b><em>Lấy từ ô “Thời gian” của từng bài.</em></span></label>
                <label><input type="checkbox" class="pl-ovmem"><span><b>Hiện cột Bộ nhớ trong trang Tổng quan</b><em>Lấy từ ô “Bộ nhớ” của từng bài.</em></span></label>
                <label><input type="checkbox" class="pl-showtime"><span><b>Bảng thông tin ở đầu mỗi bài</b><em>Tên chương trình, tệp vào/ra, giới hạn thời gian và bộ nhớ.</em></span></label></div>`) +
            card('dkHf', 'Đầu trang &amp; chân trang (thuần văn bản)', 'bookmark', `<div class="pl-hf">
                <div class="pl-hf-row"><label class="pl-hf-on"><input type="checkbox" data-hf="hdrOn"><b>Đầu trang</b></label><input type="text" data-hf="hdr" maxlength="120" spellcheck="false"></div>
                <label class="pl-hf-sub"><input type="checkbox" data-hf="hdrFirst"> Hiện cả ở trang đầu <em>(mặc định chỉ từ trang 2)</em></label>
                <div class="pl-hf-row"><label class="pl-hf-on"><input type="checkbox" data-hf="ftrOn"><b>Tên tổ chức ở chân trang</b></label><input type="text" data-hf="ftr" maxlength="120" spellcheck="false"></div>
                <div class="ps-actions"><button type="button" data-hf-reset="1">↺ Về mặc định</button></div></div>`) +
            card('dkExp', 'Giải thích của từng test mẫu', 'comment-dots', `<div class="pasel-tools"><button type="button" class="pasel-link" data-expall="1">Hiện tất cả</button><button type="button" class="pasel-link" data-expall="0">Ẩn tất cả</button>
                <select class="pl-expmode pl-expmode-all"><option value="">Đặt cho tất cả bài…</option><option value="col3">Cột thứ 3 cạnh test</option><option value="end">Cuối phần Ví dụ</option><option value="none">Không hiện giải thích</option></select></div><div class="pl-explist"></div>`) +
            card('dkPts', 'Điểm từng bài (tự nhập)', 'bullseye', `<div class="pl-ptslist"></div>`) +
            card('dkSolDoc', 'Tài liệu lời giải', 'file-pen', `<div id="dkSolDocBody"></div>`) +
            card('dkFov', 'Tổng quan đề thi tự do', 'table-list', `<div id="dkFovBody"></div>`);
          wm.appendChild(dock);
          return true;
        }

        // ---- dock: chọn bài ----
        const dk = { st: [], folders: [], touched: false, srcIdx: 0, srcManual: false, sig: '' };
        const dkq = (s, r) => (r || $q('printDock')).querySelector(s);
        const dkSig = () => folders.map(f => f.id + ':' + f.problems.length + ':' + f.name + ':' + (dk.touched ? '' : activeFolderIdx)).join('|');
        function dkRefreshRow(fi) {
          const row = dk.rows[fi], s = dk.st[fi];
          row.el.classList.toggle('on', s.checked); row.cb.checked = s.checked;
          row.input.disabled = !s.checked; row.input.value = s.text; row.input.classList.toggle('bad', !!s.error);
          row.err.textContent = s.error; row.chipsEl.classList.toggle('off', !s.checked);
          row.chips.forEach((c, i) => c.classList.toggle('sel', s.sel.has(i + 1)));
          dkSummary();
        }
        function dkSummary() {
          const el = $q('dkSummary'); let bad = false, total = 0; const picked = [];
          dk.st.forEach((s, fi) => {
            if (!s.checked) return;
            if (s.error) bad = true;
            else if (s.sel.size) { total += s.sel.size; picked.push(`${folders[fi].name} (${s.sel.size === folders[fi].problems.length ? 'tất cả' : 'bài ' + compressRange(s.sel)})`); }
          });
          let msg, ok = true;
          if (bad) { msg = 'Có ô nhập chưa hợp lệ — sửa lại để in.'; ok = false; }
          else if (!total) { msg = 'Chưa chọn bài nào để in.'; ok = false; }
          else msg = `Sẽ in <b>${total} bài</b> từ <b>${picked.length} thư mục</b>: ` + picked.map(x => esc(x)).join(' · ');
          el.innerHTML = msg; el.classList.toggle('warn', !ok);
          dkPlainLists();
          if (!dk.srcManual) {
            const want = (dk.st[activeFolderIdx] && dk.st[activeFolderIdx].checked) ? activeFolderIdx : dk.st.findIndex(s => s.checked);
            if (want >= 0) { dk.srcIdx = want; const sel = dkq('.pasel-src-select'); if (sel) sel.value = String(want); }
          }
        }
        function dkRebuildList() {
          const prev = new Map(); dk.folders.forEach((f, i) => { if (dk.st[i]) prev.set(f.id, dk.st[i]); });
          dk.folders = folders.slice();
          dk.st = folders.map((f, fi) => {
            const p = prev.get(f.id), n = f.problems.length;
            const s = { checked: dk.touched && p ? p.checked : fi === activeFolderIdx, sel: new Set(f.problems.map((_, i) => i + 1)), text: '', error: '' };
            if (dk.touched && p && p.text) { const r = parseProblemRange(p.text, n); if (r.ok) { s.sel = new Set(r.list); s.text = p.text; } }
            return s;
          });
          const listEl = $q('dkList'); listEl.innerHTML = '';
          const srcSel = dkq('.pasel-src-select'); srcSel.innerHTML = '';
          folders.forEach((f, i) => { const o = document.createElement('option'); o.value = String(i); o.textContent = f.name; srcSel.appendChild(o); });
          dkq('.pasel-src').style.display = folders.length < 2 ? 'none' : '';
          dk.srcIdx = Math.min(dk.srcIdx, folders.length - 1); srcSel.value = String(dk.srcIdx);
          dk.rows = folders.map((f, fi) => {
            const n = f.problems.length;
            const el = document.createElement('div'); el.className = 'pasel-row'; el.style.setProperty('--folder-color', f.color);
            el.innerHTML = `<div class="pasel-row-top"><label class="pasel-check"><input type="checkbox" class="pasel-cb"><span class="pasel-dot" style="background:${esc(f.color)}"></span><span class="pasel-name"></span><span class="pasel-count">${n} bài</span></label>
              <input type="text" class="pasel-range" placeholder="Tất cả (1-${n})" spellcheck="false" autocomplete="off" aria-label="Khoảng bài cần in"></div><div class="pasel-chips"></div><div class="pasel-err"></div>`;
            el.querySelector('.pasel-name').textContent = f.name; el.querySelector('.pasel-name').title = f.name;
            const chipsEl = el.querySelector('.pasel-chips');
            const chips = f.problems.map((p, i) => {
              const b = document.createElement('button'); b.type = 'button'; b.className = 'pasel-chip'; b.textContent = String(i + 1);
              const t = p.state && p.state.meta && p.state.meta['f-title']; b.title = p.name + (t ? ' — ' + t : '');
              b.addEventListener('click', () => {
                dk.touched = true; const s = dk.st[fi]; s.checked = true;
                if (s.error && s.error.indexOf('Chưa chọn') !== 0) s.sel = new Set(f.problems.map((_, k) => k + 1));
                if (s.sel.has(i + 1)) s.sel.delete(i + 1); else s.sel.add(i + 1);
                s.text = (s.sel.size === n || s.sel.size === 0) ? '' : compressRange(s.sel);
                s.error = s.sel.size === 0 ? 'Chưa chọn bài nào trong thư mục này.' : '';
                dkRefreshRow(fi);
              });
              chipsEl.appendChild(b); return b;
            });
            const row = { el, cb: el.querySelector('.pasel-cb'), input: el.querySelector('.pasel-range'), err: el.querySelector('.pasel-err'), chipsEl, chips };
            row.cb.addEventListener('change', () => { dk.touched = true; dk.st[fi].checked = row.cb.checked; dkRefreshRow(fi); if (row.cb.checked) row.input.focus(); });
            row.input.addEventListener('input', () => {
              dk.touched = true; const s = dk.st[fi]; s.text = row.input.value;
              const r = parseProblemRange(s.text, n);
              if (r.ok) { s.sel = new Set(r.list); s.error = ''; } else s.error = r.error;
              row.input.classList.toggle('bad', !!s.error); row.err.textContent = s.error;
              row.chips.forEach((c, k) => c.classList.toggle('sel', s.sel.has(k + 1)));
              dkSummary();
            });
            listEl.appendChild(el); return row;
          });
          folders.forEach((_, fi) => dkRefreshRow(fi));
          dk.sig = dkSig();
        }
        // ---- dock: điểm + giải thích test mẫu (chỉ các bài đang chọn) ----
        let expInputs = [], expModes = [];
        function dkPlainLists() {
          const ptsBox = dkq('.pl-ptslist'), expBox = dkq('.pl-explist'); if (!ptsBox || !expBox) return;
          const sel = [];
          dk.st.forEach((s0, fi0) => { if (!s0.checked || s0.error || !folders[fi0]) return; folders[fi0].problems.forEach((pr, i) => { if (s0.sel.has(i + 1)) sel.push({ f: folders[fi0], pr }); }); });
          ptsBox.innerHTML = ''; expBox.innerHTML = ''; expInputs = []; expModes = [];
          if (!sel.length) { ptsBox.innerHTML = expBox.innerHTML = '<p class="pasel-settings-hint">Chưa chọn bài nào để in.</p>'; return; }
          const multi = new Set(sel.map(x => x.f)).size > 1;
          const titleOf = (f, pr) => (multi ? f.name + ' › ' : '') + ((pr.state && pr.state.meta && pr.state.meta['f-title']) || pr.name);
          sel.forEach(({ f, pr }) => {
            const row = document.createElement('div'); row.className = 'pl-ptsrow';
            const lab = document.createElement('span'); lab.textContent = titleOf(f, pr);
            const inp = document.createElement('input'); inp.type = 'text'; inp.placeholder = 'điểm'; inp.value = plainPtsOf(pr);
            inp.addEventListener('input', () => { pr.plainPts = inp.value.trim(); scheduleAutosave(); });
            row.append(lab, inp); ptsBox.appendChild(row);
          });
          sel.forEach(({ f, pr }) => {
            const ios = ((pr.state && pr.state.io) || []).map((x, oi) => ({ x, oi })).filter(o => ((o.x.input || '').trim() || (o.x.output || '').trim()));
            const items = ios.map((o, k) => ({ o, k })).filter(it => String(it.o.x.explain || '').replace(/\[img:[^\]]*\]/g, '').trim() || /\[img:/.test(it.o.x.explain || ''));
            if (!items.length) return;
            const grp = document.createElement('div'); grp.className = 'pl-expgrp';
            const gh = document.createElement('div'); gh.className = 'pl-expgrp-h';
            const gt = document.createElement('span'); gt.textContent = titleOf(f, pr);
            const gs = document.createElement('select'); gs.className = 'pl-expmode';
            [['col3', 'Cột thứ 3 cạnh test'], ['end', 'Cuối phần Ví dụ'], ['none', 'Không hiện giải thích']].forEach(([v, t]) => { const op = document.createElement('option'); op.value = v; op.textContent = t; gs.appendChild(op); });
            gs.value = pr.plainExpMode || 'col3'; grp.classList.toggle('off', gs.value === 'none');
            gs.addEventListener('change', () => { pr.plainExpMode = gs.value; grp.classList.toggle('off', gs.value === 'none'); scheduleAutosave(); });
            expModes.push({ gs, pr }); gh.append(gt, gs); grp.appendChild(gh);
            items.forEach(({ o, k }) => {
              const lb = document.createElement('label'); lb.className = 'pl-exprow';
              const cb = document.createElement('input'); cb.type = 'checkbox'; cb.checked = !(pr.plainExpHide || []).includes(o.oi);
              const sync = () => { const set = new Set(pr.plainExpHide || []); if (cb.checked) set.delete(o.oi); else set.add(o.oi); pr.plainExpHide = Array.from(set).sort((a0, b0) => a0 - b0); scheduleAutosave(); };
              cb.addEventListener('change', sync); expInputs.push({ cb, sync });
              const txt = document.createElement('span'); txt.innerHTML = '<b></b><i></i>';
              const prev = String(o.x.explain || '').replace(/\[img:[^\]]*\]/g, ' 🖼 ').replace(/\s+/g, ' ').trim();
              txt.firstChild.textContent = 'Test ' + (k + 1); txt.lastChild.textContent = prev.length > 90 ? prev.slice(0, 90) + '…' : prev;
              lb.append(cb, txt); grp.appendChild(lb);
            });
            expBox.appendChild(grp);
          });
          if (!expInputs.length) expBox.innerHTML = '<p class="pasel-settings-hint">Các bài được chọn chưa có test mẫu nào có nội dung giải thích.</p>';
        }
        // ---- dock: tuỳ chọn thuần văn bản (bind một lần) ----
        const DK_KEY = 'examBuilder_dockopts_v1';
        function dkLoadOpts() {
          let o = {}; try { o = JSON.parse(localStorage.getItem(DK_KEY) || '{}') || {}; } catch (e) { o = {}; }
          const po = getPlainOvOpts();
          dkq('.pl-newpage').checked = !!o.newPage; dkq('.pl-showpts').checked = o.showPts !== false; dkq('.pl-showtime').checked = !!o.showLimits;
          dkq('.pl-fontcm').checked = !!getPlainFontCm(); dkq('.pl-codecolor').checked = o.codeColor !== false; dkq('.pl-ovtime').checked = !!po.time; dkq('.pl-ovmem').checked = !!po.mem;
        }
        function dkSaveOpts() {
          try { localStorage.setItem(DK_KEY, JSON.stringify({ newPage: dkq('.pl-newpage').checked, showPts: dkq('.pl-showpts').checked, showLimits: dkq('.pl-showtime').checked, codeColor: dkq('.pl-codecolor').checked })); } catch (e) { /* bỏ qua */ }
          setPlainOvOpts({ time: dkq('.pl-ovtime').checked, mem: dkq('.pl-ovmem').checked }); setPlainFontCm(dkq('.pl-fontcm').checked);
          try { renderPreview(); } catch (e) { /* bỏ qua */ }
        }
        function dkHf() {
          const q = k => dkq('[data-hf="' + k + '"]');
          const fill = () => { const c = getPrintCfg('plain'); q('hdrOn').checked = c.hdrOn; q('hdr').value = c.hdr; q('hdrFirst').checked = c.hdrFirst; q('ftrOn').checked = c.ftrOn; q('ftr').value = c.ftr; q('hdr').disabled = q('hdrFirst').disabled = !c.hdrOn; q('ftr').disabled = !c.ftrOn; };
          const save = () => { setPrintCfg('plain', { hdrOn: q('hdrOn').checked, hdr: q('hdr').value, hdrFirst: q('hdrFirst').checked, ftrOn: q('ftrOn').checked, ftr: q('ftr').value }); q('hdr').disabled = q('hdrFirst').disabled = !q('hdrOn').checked; q('ftr').disabled = !q('ftrOn').checked; };
          fill(); dkq('#dkHf').querySelectorAll('[data-hf]').forEach(el => el.addEventListener('input', save));
          dkq('[data-hf-reset]').addEventListener('click', () => { const d = PRINT_DEFAULT.plain; setPrintCfg('plain', { hdrOn: d.hdrOn, hdr: d.hdr, hdrFirst: d.hdrFirst, ftrOn: d.ftrOn, ftr: d.ftr }); fill(); });
        }
        // ---- dock: thiết lập trang in (4 loại in) ----
        function dkSetup(mode) {
          const body = $q('dkSetupBody'); body.innerHTML = printSetupHTML(mode); bindPrintSetup(body, mode);
        }
        // ---- đọc lựa chọn khi bấm In (thay hộp thoại) ----
        function dkPick(mode) {
          dkEnsure();
          const plain = mode === 'plain', result = [];
          dk.st.forEach((s, fi) => { if (s.checked && !s.error && s.sel.size) result.push({ fi, idxs: Array.from(s.sel).sort((a, b) => a - b).map(x => x - 1) }); });
          if (!result.length) return null;
          const c = x => !!(dkq(x) || {}).checked;
          return { sel: result, src: Math.min(dk.srcIdx, folders.length - 1), newPage: plain ? c('.pl-newpage') : true, showLimits: plain ? c('.pl-showtime') : false, showPts: plain ? c('.pl-showpts') : false, showOvTime: plain ? c('.pl-ovtime') : false, showOvMem: plain ? c('.pl-ovmem') : false };
        }
        function dkEnsure() {
          if (!$q('printDock')) return;
          if (dk.sig !== dkSig()) dkRebuildList();
          else if (!dk.touched) { /* vẫn bám thư mục đang mở */ }
        }
        // ---- tài liệu lời giải (cài đặt theo thư mục) ----
        const chk = (f, label, v) => `<label class="sol-chk"><input type="checkbox" data-df="${f}"${v ? ' checked' : ''}><span>${label}</span></label>`;
        const numIn = (f, label, v, step, min, max) => `<label class="sol-numf"><span>${label}</span><input type="number" class="field-input" data-df="${f}" value="${ea(v)}" step="${step}" min="${min}" max="${max}"></label>`;
        function renderDocCard() {
          const body = $q('dkSolDocBody'); if (!body) return;
          const d = D(), f = folders[activeFolderIdx];
          body.innerHTML = `<p class="v2-hint" style="margin:0 0 .7rem">Cài đặt cho thư mục “${esc(f.name)}” — dùng khi in lời giải riêng và phần lời giải sau đề.</p>
            <div class="sol-grid">
              <label class="sol-fld sol-span2"><span>Tiêu đề tài liệu</span><input class="field-input" data-df="title" value="${ea(d.title)}" placeholder="LỜI GIẢI BÀI TẬP BUỔI 4"></label>
              <label class="sol-fld"><span>Đầu trang — bên trái</span><input class="field-input" data-df="hdrL" value="${ea(d.hdrL)}" placeholder="Năm học 2026-2027"></label>
              <label class="sol-fld"><span>Đầu trang — bên phải</span><input class="field-input" data-df="hdrR" value="${ea(d.hdrR)}" placeholder="Chuyên đề quay lui - nhánh cận"></label>
            </div>
            <div class="sol-chks">${chk('pageNum', 'Số trang (bản in lời giải riêng)', d.pageNum)}${chk('numbering', 'Đánh số mục (1, 1.1…)', d.numbering)}${chk('lineNo', 'Số dòng trong code', d.lineNo)}${chk('color', 'Tô màu cú pháp code (bản thường)', d.color)}${chk('newPageSection', 'Mỗi bài bắt đầu trang mới', d.newPageSection)}</div>
            <div class="sol-nums">${numIn('fs', 'Cỡ chữ (pt)', d.fs, 0.5, 8, 16)}${numIn('codeFs', 'Cỡ chữ code (pt)', d.codeFs, 0.5, 5, 12)}${numIn('margin', 'Lề trang (mm)', d.margin, 1, 10, 40)}</div>`;
        }
        function bindDocCard() {
          const body = $q('dkSolDocBody');
          body.addEventListener('input', e => {
            const t = e.target, f = t.dataset && t.dataset.df; if (!f) return;
            const d = D();
            if (t.type === 'checkbox') d[f] = t.checked; else if (t.type === 'number') { const x = parseFloat(t.value); if (!isFinite(x)) return; d[f] = x; } else d[f] = t.value;
            scheduleAutosave(); if (f === 'numbering') paintEditor(); renderPreview();
          });
        }

        // ---- tổng quan tự do (thay pop-up) ----
        function mountFov() {
          const host = $q('dkFovBody'), data = loadFreeOv();
          host.innerHTML = `<p class="v2-hint" style="margin:0 0 .7rem">Nhập từng bài: tên bài, <b>mã bài</b> (tệp <code>MÃ.INP</code> / <code>MÃ.OUT</code> tự sinh theo mã), thời gian, bộ nhớ, điểm. Dữ liệu được lưu cho lần sau. Đầu đề &amp; ghi chú chỉnh ở nhóm <b>Đầu đề</b>.</p>
            <div class="fov-top"><div><label class="fov-lbl">Tiêu đề trang</label><input class="fov-in" data-f="title"></div><div><label class="fov-lbl">Đơn vị / kỳ thi</label><input class="fov-in" data-f="org"></div><div><label class="fov-lbl">Dòng phụ (không bắt buộc)</label><input class="fov-in" data-f="orgSub"></div></div>
            <div class="fov-grid fov-head"><span>#</span><span>Tên bài</span><span>Mã bài</span><span>Thời gian</span><span>Bộ nhớ</span><span>Điểm</span><span></span></div>
            <div class="fov-rows"></div><button type="button" class="chip-btn fov-add" data-act="add">+ Thêm bài</button><div class="fov-total"></div>
            <div class="sol-actions" style="margin-top:.8rem"><button type="button" class="sol-btn pri" data-act="print">${ic('print')} In / Xuất PDF tổng quan</button></div>`;
          const rowsEl = host.querySelector('.fov-rows'), totalEl = host.querySelector('.fov-total');
          host.querySelectorAll('[data-f]').forEach(el => {
            const f = el.dataset.f; el.value = data[f] || '';
            const upd = () => { data[f] = el.value; saveFreeOv(data); }; el.addEventListener('input', upd); el.addEventListener('change', upd);
          });
          const autoText = code => { const c = (code || '').trim(); return c ? `${esc(c)}.INP<br>${esc(c)}.OUT` : 'INP/OUT tự sinh theo mã'; };
          const updateTotal = () => { const t = freeOvTotal(data.rows); totalEl.textContent = t === null ? '' : 'Tổng điểm: ' + fmtScore(t); };
          function renderRows() {
            rowsEl.innerHTML = '';
            data.rows.forEach((r, i) => {
              const row = document.createElement('div'); row.className = 'fov-grid fov-row';
              row.innerHTML = `<span class="fov-idx">${i + 1}</span><input class="fov-in" data-k="name" placeholder="Tên bài" value="${ea(r.name)}"><div><input class="fov-in" data-k="code" placeholder="VD: PKL01" value="${ea(r.code)}"><div class="fov-auto">${autoText(r.code)}</div></div><input class="fov-in" data-k="time" placeholder="1 giây" value="${ea(r.time)}"><input class="fov-in" data-k="mem" placeholder="256 MB" value="${ea(r.mem)}"><input class="fov-in" data-k="score" placeholder="điểm" value="${ea(r.score)}"><button type="button" class="fov-del" title="Xoá bài này">×</button>`;
              row.querySelectorAll('[data-k]').forEach(inp => inp.addEventListener('input', () => {
                r[inp.dataset.k] = inp.value;
                if (inp.dataset.k === 'code') row.querySelector('.fov-auto').innerHTML = autoText(inp.value);
                if (inp.dataset.k === 'score') updateTotal();
                saveFreeOv(data);
              }));
              row.querySelector('.fov-del').addEventListener('click', () => { data.rows.splice(i, 1); if (!data.rows.length) data.rows.push({ name: '', code: '', time: '1 giây', mem: '256 MB', score: '' }); saveFreeOv(data); renderRows(); });
              rowsEl.appendChild(row);
            });
            updateTotal();
          }
          renderRows();
          host.querySelector('[data-act="add"]').addEventListener('click', () => {
            const last = data.rows[data.rows.length - 1] || {};
            data.rows.push({ name: '', code: '', time: last.time || '1 giây', mem: last.mem || '256 MB', score: '' }); saveFreeOv(data); renderRows();
            const ins = rowsEl.querySelectorAll('.fov-row'); ins[ins.length - 1].querySelector('[data-k="name"]').focus();
          });
          host.querySelector('[data-act="print"]').addEventListener('click', () => { saveFreeOv(data); printFreeOverview(data, folders[activeFolderIdx].examMeta || defaultExamMeta()); });
        }

        // ---- in lời giải riêng ----
        async function printSolOnly(style, scope) {
          problems[activeProblemIdx].state = collectState(); syncCurrentIntoFolder();
          let items = [], d;
          if (scope === 'cur') { items = [{ fi: activeFolderIdx, pi: activeProblemIdx, n: activeProblemIdx + 1 }]; d = D(); }
          else {
            const picked = dkPick('all');
            if (!picked) { toast('Chưa chọn bài nào để in — vào Setting › In ấn › Chọn bài.'); return; }
            picked.sel.forEach(({ fi, idxs }) => idxs.forEach(pi => items.push({ fi, pi })));
            d = D(folders[picked.src]);
          }
          const col = style === 'col';
          const html = docHtml(items, d, { col });
          if (!html) { toast('Các bài đã chọn chưa có lời giải — mở tab “Lời giải” để soạn.'); return; }
          const container = $q('printAllContainer');
          if (typeof clearPrintCfgStyle === 'function') clearPrintCfgStyle();
          container.innerHTML = `<div class="sd-doc sd-print${col ? ' sd-col' : ''}" style="${docVars(d)}">${html}</div>`;
          // watermark: lấy cấu hình của bài đầu tiên có watermark, đặt trong tài liệu lời giải (in ra lặp ở mọi trang)
          for (const { fi, pi } of items) {
            const w = ((folders[fi].problems[pi].state || {}).wm) || {};
            const wm = window.__buildWatermarkOverlay ? window.__buildWatermarkOverlay(w) : null;
            if (!wm) continue;
            const doc = container.querySelector('.sd-print');
            if (String(w['f-watermark-skipfirst']) === '1') {
              doc.style.position = 'relative';
              const wrap = document.createElement('div'); wrap.className = 'wm-first-wrap'; wrap.setAttribute('aria-hidden', 'true'); wrap.appendChild(wm); doc.appendChild(wrap);
            } else doc.appendChild(wm);
            break;
          }
          const m = num(d.margin, 10, 40, 22), fam = "'CMU Serif','Latin Modern Roman','Computer Modern Serif','Source Serif 4','Times New Roman',serif";
          const hasHdr = (d.hdrL || '').trim() || (d.hdrR || '').trim();
          const box = (al, txt) => `content:${cssStr(txt)};width:50%;text-align:${al};vertical-align:bottom;padding-bottom:5mm;font-family:${fam};font-size:10pt;color:#000;background:linear-gradient(#000,#000) 0 calc(100% - 3.2mm) / 100% .5pt no-repeat;-webkit-print-color-adjust:exact;print-color-adjust:exact;`;
          const none = 'content:none;background:none;';
          const boxes = `@top-left{${hasHdr ? box('left', d.hdrL) : none}}@top-right{${hasHdr ? box('right', d.hdrR) : none}}@top-center{${none}}@bottom-left{${none}}@bottom-right{${none}}`
            + `@bottom-center{${d.pageNum ? `content:counter(page);width:3cm;text-align:center;font-family:${fam};font-size:10pt;color:#000;vertical-align:top;padding-top:5mm;background:none` : none}}`;
          const pm = `size:A4;margin:${m}mm ${m}mm ${m + 4}mm;`;
          let st = $q('solPageStyle'); if (!st) { st = document.createElement('style'); st.id = 'solPageStyle'; document.head.appendChild(st); }
          st.textContent = `@media print{@page soldoc{${pm}${boxes}}@page soldoc:first{${pm}${boxes}}}`;
          document.title = sanitizeFileTitle(d.title, 'Loi-giai');
          try { await document.fonts.ready; } catch (e) { /* bỏ qua */ }
          mathRender(container);
          document.body.classList.add('printing-all', 'printing-sol');
          setTimeout(() => window.print(), 60);
        }
        window.addEventListener('afterprint', () => { document.body.classList.remove('printing-sol'); const st = $q('solPageStyle'); if (st) st.remove(); });

        // ---- 5 kiểu in lời giải, dùng chung cho bản màu ('col') và bản thuần ('plain') ----
        const QUICK = [
          ['cur+sol', 'Bài đang mở + lời giải', 'file-circle-check'],
          ['cur-sol', 'Chỉ lời giải bài đang mở', 'lightbulb'],
          ['all-sol', 'Chỉ lời giải của các bài đã chọn', 'list-check'],
          ['all+after', 'Các bài đã chọn + lời giải sau cùng', 'layer-group'],
          ['all+each', 'Các bài đã chọn + lời giải sau mỗi bài', 'arrows-split-up-and-left']
        ];
        async function quick(style, act) {
          problems[activeProblemIdx].state = collectState(); syncCurrentIntoFolder();
          try {
            if (act === 'cur-sol') return await printSolOnly(style, 'cur');
            if (act === 'all-sol') return await printSolOnly(style, 'sel');
            const cur = act === 'cur+sol';
            ovMode = (cur || act === 'all+each') ? 'each' : 'after'; ovPick = cur ? 'cur' : null;
            if (style === 'col') { if (cur) $q('btnPrint').click(); else await printAll(false); }
            else await printPlain();
            await new Promise(r => setTimeout(r, 500));
          } finally { ovMode = null; ovPick = null; }
        }
        window.__solQuick = quick;
        function quickMenu(btn) {
          const old = document.querySelector('.sol-qmenu'); if (old) { old.remove(); return; }
          const style = document.body.classList.contains('v2-plain-view') ? 'plain' : 'col';
          const m = document.createElement('div'); m.className = 'sol-qmenu';
          m.innerHTML = `<div class="sol-qhead">In kèm lời giải — <b>${style === 'col' ? 'bản màu' : 'bản thuần văn bản'}</b><em>theo chế độ xem trước đang chọn</em></div>` + QUICK.map(q => `<button type="button" data-q="${q[0]}">${ic(q[2])}${q[1]}</button>`).join('');
          document.body.appendChild(m);
          const r = btn.getBoundingClientRect(); m.style.top = (r.bottom + 6) + 'px'; m.style.left = Math.max(8, Math.min(window.innerWidth - m.offsetWidth - 8, r.right - m.offsetWidth)) + 'px';
          m.addEventListener('click', e => { const b = e.target.closest('[data-q]'); if (!b) return; m.remove(); quick(style, b.dataset.q); });
          setTimeout(() => document.addEventListener('click', function f(e) { if (!m.contains(e.target)) { m.remove(); document.removeEventListener('click', f); } }), 0);
        }

        // ---- chuyển tới đúng nhóm trong Setting ----
        function goDock(key) {
          const tab = document.querySelector('#formPanel .section-tab[data-tab="watermark"]'); if (tab) tab.click();
          const titles = { pick: 'In ấn', sol: 'In ấn', setup: 'In ấn', plain: 'Thuần văn bản', doc: 'Lời giải', fov: 'Tổng quan' };
          setTimeout(() => {
            const b = Array.from(document.querySelectorAll('#snHost .sn-btn')).find(x => x.title === titles[key]); if (b) b.click();
            const target = { pick: 'dkPick', sol: 'dkSol', setup: 'dkSetup', plain: 'dkPlain', doc: 'dkSolDoc', fov: 'dkFov' }[key];
            const el = $q(target); if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
          }, 30);
        }
        window.__goDock = goDock;

        // ------------------------------------------------------------ khởi tạo
        function init() {
          // tab Lời giải
          const host = $q('solxHost');
          if (host) {
            host.innerHTML = '<div id="solxBody"></div><input type="file" id="solxFile" accept=".cpp,.cc,.cxx,.c,.h,.py,.pas,.pp,.java,.js,.txt,text/*" style="display:none">';
            bindEditor();
          }
          // phần "Hướng dẫn giải" trong tờ xem trước dạng màu
          const blk = document.querySelector('#solution-section .solution-block');
          if (blk) { blk.id = 'solSheetBody'; blk.className = 'solution-block sd-doc sd-col'; blk.innerHTML = ''; }
          const sp = document.querySelector('#solution-section [data-i18n="solution"]'); if (sp) { sp.removeAttribute('data-i18n'); sp.textContent = 'Lời giải'; }
          if (!buildShells()) return;
          // chọn bài + chế độ in lời giải
          dkRebuildList();
          dkq('[data-dk="all"]').addEventListener('click', () => { dk.touched = true; dk.st.forEach(s => { s.checked = true; }); folders.forEach((_, fi) => dkRefreshRow(fi)); });
          dkq('[data-dk="none"]').addEventListener('click', () => { dk.touched = true; dk.st.forEach(s => { s.checked = false; }); folders.forEach((_, fi) => dkRefreshRow(fi)); });
          dkq('.pasel-src-select').addEventListener('change', e => { dk.srcManual = true; dk.srcIdx = +e.target.value; });
          const mode = spGet().mode; dkq(`input[name="dkSolMode"][value="${mode}"]`).checked = true;
          $q('dkModes').addEventListener('change', e => { if (e.target.name === 'dkSolMode') { spSet({ mode: e.target.value }); renderPreview(); } });
          dkq('#dkSol').addEventListener('click', e => { const b = e.target.closest('[data-qa]'); if (!b) return; const [st, act] = b.dataset.qa.split(':'); quick(st, act); });
          // thuần văn bản
          dkLoadOpts(); ['.pl-newpage', '.pl-showpts', '.pl-codecolor', '.pl-fontcm', '.pl-ovtime', '.pl-ovmem', '.pl-showtime'].forEach(s => dkq(s).addEventListener('change', dkSaveOpts));
          dkHf();
          const allSel = dkq('.pl-expmode-all');
          allSel.addEventListener('change', () => { if (!allSel.value) return; expModes.forEach(({ gs, pr }) => { gs.value = allSel.value; pr.plainExpMode = allSel.value; gs.dispatchEvent(new Event('change')); }); scheduleAutosave(); allSel.value = ''; });
          dkq('#dkExp').querySelectorAll('[data-expall]').forEach(btn => btn.addEventListener('click', () => { const on = btn.getAttribute('data-expall') === '1'; expInputs.forEach(({ cb, sync }) => { cb.checked = on; sync(); }); }));
          // trang in
          let sm = 'single'; try { sm = localStorage.getItem('examBuilder_dksetup') || 'single'; } catch (e) { /* bỏ qua */ }
          $q('dkSetupSel').value = sm; dkSetup(sm);
          $q('dkSetupSel').addEventListener('change', e => { dkSetup(e.target.value); try { localStorage.setItem('examBuilder_dksetup', e.target.value); } catch (er) { /* bỏ qua */ } });
          renderDocCard(); bindDocCard(); mountFov();
          // làm mới khi mở tab Setting
          const tab = document.querySelector('#formPanel .section-tab[data-tab="watermark"]');
          if (tab) tab.addEventListener('click', () => { problems[activeProblemIdx].state = collectState(); syncCurrentIntoFolder(); dkRebuildList(); renderDocCard(); });
          initView();
          solHook.set(problems[activeProblemIdx] && problems[activeProblemIdx].state);
          renderPreview();
        }
        // thay hộp thoại chọn bài bằng đọc thẳng từ Setting
        solHook.pick = function (mode) {
          if (ovPick === 'cur') return Promise.resolve({ sel: [{ fi: activeFolderIdx, idxs: [activeProblemIdx] }], src: activeFolderIdx, newPage: false, showLimits: mode === 'plain', showPts: mode === 'plain', showOvTime: getPlainOvOpts().time, showOvMem: getPlainOvOpts().mem, headerTotal: problems.length });
          const p = dkPick(mode);
          if (!p) { toast('Chưa chọn bài nào để in — vào Setting › In ấn › Chọn bài.'); return Promise.resolve(null); }
          return Promise.resolve(p);
        };
        if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
      })();

      // ---------- Cầu nối cho Google AI Studio Compiler (assets/js/ai-studio.js) ----------
      window.__aiStudioBridge = {
        getCurrentState: () => {
          try { return collectState(); } catch (e) { return null; }
        },
        // Render EXACT main-page print DOM (color or plain, with/without full solutions) into #printAllContainer without calling window.print()
        buildPrintContainer: async (opts) => {
          const o = opts || {};
          const mode = o.mode === 'plain' ? 'plain' : 'color';
          const includeSolutions = Boolean(o.includeSolutions);
          const solutionsOnly = Boolean(o.solutionsOnly);
          const scope = o.scope || 'folder';
          const container = document.getElementById('printAllContainer');
          if (!container) return null;

          if (problems[activeProblemIdx]) problems[activeProblemIdx].state = collectState();
          syncCurrentIntoFolder();
          const originalFolderIdx = activeFolderIdx;
          const originalProblemIdx = activeProblemIdx;
          const prevForce = forceSolutionOverride;
          const prevTarget = printSettingsTarget;
          const prevOvMode = solHook.mode ? null : null;

          const items = [];
          if (Array.isArray(o.items) && o.items.length) {
            o.items.forEach(({ fi, pi }) => {
              if (folders[fi] && folders[fi].problems && folders[fi].problems[pi]) {
                items.push({ fi, pi });
              }
            });
          } else if (scope === 'current') {
            items.push({ fi: activeFolderIdx, pi: activeProblemIdx });
          } else if (scope === 'all') {
            folders.forEach((f, fi) => (f.problems || []).forEach((_, pi) => items.push({ fi, pi })));
          } else {
            (folders[activeFolderIdx].problems || []).forEach((_, pi) => items.push({ fi: activeFolderIdx, pi }));
          }
          if (!items.length) return null;

          const includeFront = !o.skipFront;
          const srcMeta = folders[items[0].fi].examMeta || defaultExamMeta();
          const total = items.length;
          const multiFolder = new Set(items.map((x) => x.fi)).size > 1;
          const hasOverview = Boolean(srcMeta.overviewEnabled);

          try {
            if (solHook.setTempMode) solHook.setTempMode(includeSolutions ? 'after' : 'none');
            forceSolutionOverride = false;
            printSettingsTarget = srcMeta;
            syncExamHeaderSettingsUI();
            container.innerHTML = '';

            if (mode === 'plain') {
              const parts = [];
              if (solutionsOnly) {
                const sa = solHook.afterPlain(items);
                if (sa) parts.push(sa);
              } else {
                if (includeFront && coverActive(srcMeta)) parts.push(buildPlainCover(srcMeta));
                if (includeFront && srcMeta.examHeaderEnabled) parts.push(buildPlainHeader(srcMeta, total));
                if (includeFront && hasOverview) {
                  const po = getPlainOvOpts();
                  parts.push(buildPlainOverview(items, srcMeta, true, { time: po.time, mem: po.mem }));
                }
                if (includeFront && storyActive(srcMeta) && !storyOnCover(srcMeta)) parts.push(buildPlainStory(srcMeta));
                items.forEach(({ fi, pi }, i) => {
                  const pObj = folders[fi].problems[pi];
                  const st = _stateForLang(pObj, pObj.state || blankState());
                  parts.push(buildPlainProblem(st, i + 1, {
                    first: i === 0,
                    flow: i > 0 && o.pageBreakEach === false,
                    showLimits: true,
                    expMode: folders[fi].problems[pi].plainExpMode || 'col3',
                    hideExp: folders[fi].problems[pi].plainExpHide || [],
                    pts: plainPtsOf(folders[fi].problems[pi]),
                  }));
                });
                if (includeSolutions) {
                  const sa = solHook.afterPlain(items);
                  if (sa) parts.push(sa);
                }
              }
              container.innerHTML = `<div class="plain-doc${getPlainFontCm() ? ' cm-all' : ''}${getPlainCodeColor() ? ' pl-cc' : ''}" style="background:#fff;color:#000;box-shadow:none;margin:0;padding:8px 10px;max-width:100%;width:100%;box-sizing:border-box;">${parts.join('')}</div>`;
              container.querySelectorAll('.plain-doc .no-print, .solution-hide-print').forEach((el) => el.remove());
            } else {
              const parts = [];
              if (solutionsOnly) {
                const prevF = forceSolutionOverride;
                forceSolutionOverride = false;
                const sa = solHook.afterColor(items);
                forceSolutionOverride = prevF;
                if (sa) parts.push({ html: sa, ov: false, sol: true });
              } else {
                if (includeFront && coverActive(srcMeta)) parts.push({ html: buildCoverPage(srcMeta), ov: false, cover: true });
                if (includeFront && hasOverview) parts.push({ html: buildOverviewHTML(items, srcMeta), ov: true });
                if (includeFront && storyActive(srcMeta) && !storyOnCover(srcMeta) && (srcMeta.storySeparatePage || !hasOverview)) {
                  parts.push({ html: buildStoryPage(srcMeta), ov: false, story: true });
                }
                let k = 0;
                items.forEach(({ fi, pi }) => {
                  syncCurrentIntoFolder();
                  loadFolderIntoCurrent(fi);
                  const p = problems[pi];
                  solHook.n = k + 1;
                  applyState(p.state || blankState());
                  k++;
                  const pageInfo = T('problemOf', k, total);
                  let html = document.getElementById('printSheet').outerHTML.replace('id="printSheet"', `id="printSheet-exp-${fi}-${pi}"`);
                  html = html.replace(/<div class="mt-10 pt-4 border-t border-stone-100[^"]*">\s*<span class="footer-page-count"><\/span>\s*<\/div>/, '');
                  parts.push({ html, ov: false });
                });
                solHook.n = 0;
                if (includeSolutions) {
                  // Force afterColor even if forceSolutionOverride was set
                  const prevF = forceSolutionOverride;
                  forceSolutionOverride = false;
                  const sa = solHook.afterColor(items);
                  forceSolutionOverride = prevF;
                  if (sa) parts.push({ html: sa, ov: false, sol: true });
                }
              }
              container.innerHTML = parts.map((pt, i) =>
                `<div class="print-multi-page${i > 0 ? ' page-break' : ''}${pt.ov ? ' ov-page' : ''}${pt.story ? ' story-page' : ''}${pt.cover ? ' cover-page' : ''}" style="background:#fff;color:#000;padding:0;box-sizing:border-box;${i > 0 ? 'page-break-before:always;break-before:page;' : ''}">${pt.html}</div>`
              ).join('');
              // Strip print-hidden inline sections (otherwise .solution-hide-print leaks outside @media print!)
              container.querySelectorAll('.solution-hide-print, .print-sheet .no-print').forEach((el) => el.remove());
              // Show exam-header on the very first sheet that contains .exam-header when examHeaderEnabled is ON!
              const hdrEls = Array.from(container.querySelectorAll('.exam-header'));
              hdrEls.forEach((el, idx) => {
                const show = Boolean(srcMeta.examHeaderEnabled && idx === 0);
                el.style.display = show ? 'block' : 'none';
                if (show) {
                  const tb = el.querySelector('#p-header-total-bai');
                  if (tb) tb.textContent = String(total).padStart(2, '0');
                }
              });
              // Remove floating/decorative shadow on cloned sheets (keep cover/story nicely centered!)
              container.querySelectorAll('.print-sheet').forEach((s) => {
                s.style.boxShadow = 'none';
                s.style.border = '0';
                s.style.borderRadius = '0';
                s.style.maxWidth = '100%';
                s.style.width = '100%';
                s.style.margin = '0';
                s.style.background = '#ffffff';
                s.style.color = '#000000';
                s.style.padding = '8px 10px';
              });
              container.querySelectorAll('.print-multi-page.cover-page, .print-multi-page.story-page').forEach((pg) => {
                pg.style.display = 'flex';
                pg.style.flexDirection = 'column';
                pg.style.justifyContent = 'center';
                pg.style.minHeight = mode === 'color' ? '115vh' : '96vh';
              });
            }

            // Wait briefly for KaTeX + images + fonts (supports all 4 LaTeX delimiters!)
            if (!window.renderMathInElement) {
              await new Promise((r) => setTimeout(r, 400));
            }
            if (window.renderMathInElement) {
              try {
                renderMathInElement(container, {
                  delimiters: [
                    { left: '$$', right: '$$', display: true },
                    { left: '$', right: '$', display: false },
                    { left: '\\[', right: '\\]', display: true },
                    { left: '\\(', right: '\\)', display: false },
                  ],
                  ignoredTags: ['script', 'noscript', 'style', 'textarea', 'pre', 'code'],
                  throwOnError: false,
                });
              } catch {}
            }
            await Promise.all(Array.from(container.querySelectorAll('img')).map((im) =>
              im.complete ? null : new Promise((r) => { im.onload = im.onerror = r; setTimeout(r, 3500); })
            ));
            if (document.fonts && document.fonts.ready) {
              await Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 1200))]);
            }
            return { container, itemCount: total, mode, includeSolutions, multiFolder };
          } finally {
            if (solHook.setTempMode) solHook.setTempMode(prevOvMode);
            forceSolutionOverride = prevForce;
            printSettingsTarget = prevTarget;
            solHook.n = 0;
            syncCurrentIntoFolder();
            loadFolderIntoCurrent(originalFolderIdx);
            activeProblemIdx = originalProblemIdx;
            syncExamHeaderSettingsUI();
            syncOverviewSettingsUI();
            if (problems[activeProblemIdx]) applyState(problems[activeProblemIdx].state);
          }
        },
        clearPrintContainer: () => {
          const c = document.getElementById('printAllContainer');
          if (c) { c.innerHTML = ''; c.removeAttribute('style'); }
        },
        // Build 100% standalone EXACT HTML using the real page CSS + JS print DOM (Color & Plain, identical to Chrome Ctrl+P!)
        buildExactPrintHtml: async (opts) => {
          const o = opts || {};
          const mode = o.mode === 'plain' ? 'plain' : 'color';
          const includeSolutions = Boolean(o.includeSolutions);
          const solutionsOnly = Boolean(o.solutionsOnly);
          const scope = o.scope || 'folder';

          if (!window.__pkExactCssCache) {
            const cssFiles = [
              'assets/css/print-base.css',
              'assets/css/core.css',
              'assets/css/v2-ui.css',
              'assets/css/cover-page.css',
              'assets/css/solutions.css',
              'assets/css/exam-footer.css',
            ];
            const parts = await Promise.all(cssFiles.map(async (u) => {
              try {
                const r = await fetch(u, { cache: 'no-store' });
                return r.ok ? `/* === ${u} === */\n` + await r.text() : '';
              } catch { return ''; }
            }));
            window.__pkExactCssCache = parts.join('\n');
          }

          const res = await window.__aiStudioBridge.buildPrintContainer({
            mode,
            includeSolutions: solutionsOnly ? true : includeSolutions,
            solutionsOnly,
            scope,
            items: o.items,
            skipFront: Boolean(o.skipFront),
            pageBreakEach: o.pageBreakEach !== false,
          });
          if (!res || !res.container) return null;
          if (solutionsOnly && !res.container.textContent.trim()) return null;

          let innerHtml = '';
          try {
            const wrap = document.createElement('div');
            wrap.innerHTML = res.container.innerHTML;
            wrap.querySelectorAll('.solution-hide-print, .no-print').forEach((el) => el.remove());

            // Always rebuild ◆ HẾT ◆ + Closing Note + QR Code directly from saved footer config (skip on editorial-only PDF!)
            wrap.querySelectorAll('.ef-end-block').forEach((n) => n.remove());
            let efCfg = { showEndMark: true, endText: 'HẾT', showEndNote: true, endNote: '- Thí sinh không được sử dụng tài liệu.\n- Giám thị không giải thích gì thêm.', showQr: false, qrUrl: '', qrLabel: '', qrSize: 76 };
            try {
              const savedEf = JSON.parse(localStorage.getItem('printpdf_exam_footer_v1') || '{}') || {};
              efCfg = Object.assign(efCfg, savedEf);
            } catch {}
            const hasQr = Boolean(efCfg.showQr && String(efCfg.qrUrl || '').trim());
            if (!solutionsOnly && (efCfg.showEndMark || efCfg.showEndNote || hasQr)) {
              const sz = Math.min(128, Math.max(54, Number(efCfg.qrSize) || 78));
              const word = String(efCfg.endText || 'HẾT').trim() || 'HẾT';
              const note = String(efCfg.endNote || '').trim();
              const qrInner = (hasQr && window.PokeQR && typeof window.PokeQR.renderHtml === 'function')
                ? window.PokeQR.renderHtml(String(efCfg.qrUrl).trim(), { size: sz, variant: 'print', alt: 'QR' })
                : (hasQr ? `<img class="ef-qr-img" src="${esc(`https://api.qrserver.com/v1/create-qr-code/?size=280x280&ecc=H&margin=2&color=0F172A&bgcolor=FFFFFF&data=${encodeURIComponent(String(efCfg.qrUrl).trim())}`)}" alt="QR" width="${sz}" height="${sz}">` : '');
              const qrLbl = String(efCfg.qrLabel || '').trim();
              const endDiv = document.createElement('div');
              endDiv.className = 'ef-end-block';
              endDiv.innerHTML =
                (efCfg.showEndMark ? `<div class="ef-end-line"><span class="ef-end-word">${esc(word)}</span></div>` : '') +
                (efCfg.showEndNote && note ? `<div class="ef-end-note">${esc(note)}</div>` : '') +
                (hasQr ? `<div><div class="ef-qr-wrap" style="--ef-qr-sz:${sz}px">${qrInner}${qrLbl ? `<span class="ef-qr-lbl">${esc(qrLbl)}</span>` : ''}</div></div>` : '');
              const target = wrap.querySelector('.plain-doc') || wrap.querySelector('.print-multi-page:last-of-type .print-sheet') || wrap;
              target.appendChild(endDiv);
            }

            // Inline same-origin images + QR code images as data URIs so PDF works 100% identically offline & in Headless Chromium!
            const imgs = Array.from(wrap.querySelectorAll('img'));
            await Promise.all(imgs.map(async (im) => {
              const rawSrc = im.getAttribute('src') || '';
              if (!rawSrc || rawSrc.startsWith('data:')) return;
              const isQr = im.classList.contains('ef-qr-img') || rawSrc.includes('api.qrserver.com');
              const isExternal = /^https?:\/\//i.test(rawSrc);
              if (isExternal && !isQr) return;
              try {
                const abs = isExternal ? rawSrc : new URL(rawSrc, window.location.href).href;
                const ctrl = new AbortController();
                const timer = setTimeout(() => ctrl.abort(), 4500);
                const resp = await fetch(abs, { signal: ctrl.signal });
                clearTimeout(timer);
                if (!resp.ok) { im.setAttribute('src', abs); return; }
                const blob = await resp.blob();
                const dataUrl = await new Promise((resolve) => {
                  const fr = new FileReader();
                  fr.onload = () => resolve(String(fr.result || abs));
                  fr.onerror = () => resolve(abs);
                  fr.readAsDataURL(blob);
                });
                im.setAttribute('src', dataUrl);
              } catch {
                try { im.setAttribute('src', isExternal ? rawSrc : new URL(rawSrc, window.location.href).href); } catch {}
              }
            }));

            innerHtml = wrap.innerHTML;
          } finally {
            window.__aiStudioBridge.clearPrintContainer();
          }

          // Gather dynamic page/font styles + computed font variables + user-uploaded IndexedDB fonts!
          const rootCs = getComputedStyle(document.documentElement);
          const fontVarCss = ['--font-ui', '--font-display', '--font-doc', '--font-title', '--font-mono']
            .map((v) => { const val = rootCs.getPropertyValue(v).trim(); return val ? `${v}: ${val};` : ''; })
            .filter(Boolean).join(' ');
          const rootStyle = document.documentElement.getAttribute('style') || '';
          const dynIds = ['plainPageStyle', 'printCfgStyle', 'pf-style', 'fontVarStyle', 'solPrintStyle', 'pkQrCss'];
          const dynStyles = dynIds.map((id) => {
            const el = document.getElementById(id);
            return el && el.textContent ? `/* #${id} */\n${el.textContent}` : '';
          }).filter(Boolean).join('\n');

          let customFontsCss = '';
          try {
            customFontsCss = await new Promise((resolve) => {
              const req = indexedDB.open('examBuilderFonts', 1);
              req.onerror = () => resolve('');
              req.onsuccess = () => {
                try {
                  const db = req.result;
                  if (!db.objectStoreNames.contains('fonts')) { db.close(); resolve(''); return; }
                  const tx = db.transaction('fonts', 'readonly').objectStore('fonts').getAll();
                  tx.onerror = () => { db.close(); resolve(''); };
                  tx.onsuccess = () => {
                    const recs = tx.result || [];
                    db.close();
                    if (!recs.length) { resolve(''); return; }
                    const css = recs.map((r) => {
                      const bytes = new Uint8Array(r.buf);
                      let bin = '';
                      for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
                      const ext = /\.woff2$/i.test(r.name || '') ? 'woff2' : /\.woff$/i.test(r.name || '') ? 'woff' : /\.otf$/i.test(r.name || '') ? 'opentype' : 'truetype';
                      const mime = ext === 'woff2' ? 'font/woff2' : ext === 'woff' ? 'font/woff' : ext === 'opentype' ? 'font/otf' : 'font/ttf';
                      const fam = String(r.family || 'CustomFont').replace(/'/g, "\\'");
                      return `@font-face{font-family:'${fam}';src:url(data:${mime};base64,${btoa(bin)}) format('${ext}');font-weight:${r.weight || 400};font-style:${r.style || 'normal'};font-display:swap;}`;
                    }).join('\n');
                    resolve(css);
                  };
                } catch { resolve(''); }
              };
            });
          } catch {}

          // Ensure plain @page header/footer exists even if user hasn't clicked Print Plain yet
          let plainPageFallback = '';
          if (mode === 'plain' && !document.getElementById('plainPageStyle')) {
            let ftr = 'Ceoworldmaster & Ceodragonite';
            try {
              const pc = (JSON.parse(localStorage.getItem('examBuilder_printcfg_v1') || '{}') || {}).plain || {};
              if (pc.ftrOn === false) ftr = '';
              else if (pc.ftr != null) ftr = String(pc.ftr).trim();
            } catch {}
            const safeFtr = ftr.replace(/"/g, '\\"');
            plainPageFallback = `@media print {
              @page plainexam {
                size: A4 portrait;
                margin: 1.6cm 1.6cm 2.2cm;
                @top-left { content: ""; background: linear-gradient(90deg, rgba(148,163,184,0), #94A3B8) 0 .5cm / 100% .6pt no-repeat; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
                @top-right { content: ""; background: linear-gradient(270deg, rgba(148,163,184,0), #94A3B8) 0 .5cm / 100% .6pt no-repeat; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
                @top-center { content: "${safeFtr}"; width: 7cm; font-family: 'Fira Sans','Be Vietnam Pro',sans-serif; font-size: 10.5px; color: #94A3B8; text-align: center; vertical-align: bottom; padding-bottom: .5cm; white-space: nowrap; }
                @bottom-left { content: ""; background: linear-gradient(90deg, rgba(148,163,184,0), #94A3B8) 0 .78cm / 100% .6pt no-repeat; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
                @bottom-right { content: ""; background: linear-gradient(270deg, rgba(148,163,184,0), #94A3B8) 0 .78cm / 100% .6pt no-repeat; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
                @bottom-center { content: "TRANG " counter(page) " / " counter(pages) "\\A ${safeFtr}"; white-space: pre; width: 6.5cm; font-family: 'Fira Sans','Be Vietnam Pro',sans-serif; font-size: 9.5px; font-weight: 700; letter-spacing: .06em; color: #0F172A; text-align: center; vertical-align: top; padding-top: .55cm; line-height: 1.5; }
              }
              @page plainexam:first {
                @top-left { content: none; background: none; }
                @top-right { content: none; background: none; }
                @top-center { content: none; }
              }
            }`;
          }

          // Extract live compiled Tailwind Play CDN <style> CSS so PDF renders identically offline & in Headless Chromium!
          const twCss = Array.from(document.querySelectorAll('style'))
            .filter((st) => !st.id && st.textContent && (st.textContent.includes('--tw-') || st.textContent.includes('tailwindcss')))
            .map((st) => st.textContent)
            .join('\n');
          const twFallbackScript = twCss ? '' : '<script src="https://cdn.tailwindcss.com"></script>';

          const titleText = String(o.title || (document.getElementById('f-title') || {}).value || 'Đề thi Tin học').replace(/[<>&]/g, '');
          const bodyCls = mode === 'plain' ? 'printing-plain' : 'printing-all';

          return `<!DOCTYPE html>
<html lang="vi" data-theme="light" style="${rootStyle.replace(/"/g, '&quot;')}">
<head>
  <meta charset="UTF-8">
  <title>${titleText}</title>
  ${twFallbackScript}
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/computer-modern@0.1.3/cmu-serif.css">
  <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/computer-modern@0.1.3/cmu-typewriter-text.css">
  <link href="https://fonts.googleapis.com/css2?family=Fira+Sans:ital,wght@0,400;0,500;0,600;0,700;0,800;0,900;1,400;1,500&family=Source+Serif+4:ital,wght@0,400;0,500;0,600;0,700;0,800;1,400;1,500;1,600&family=Black+Ops+One&family=Coiny&family=Tinos:ital,wght@0,400;0,700;1,400;1,700&family=Be+Vietnam+Pro:ital,wght@0,400;0,500;0,600;0,700;0,800;1,500&family=Montserrat:wght@400;500;600;700;800&family=Playfair+Display:wght@700;800;900&family=JetBrains+Mono:wght@400;500;700&family=STIX+Two+Text:ital,wght@0,400;0,500;0,600;0,700;1,400&family=Baloo+2:wght@500;600;700;800&display=swap" rel="stylesheet">
  <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.2/css/all.min.css">
  <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/katex@0.16.9/dist/katex.min.css">
  <script defer src="https://cdn.jsdelivr.net/npm/katex@0.16.9/dist/katex.min.js"></script>
  <script defer src="https://cdn.jsdelivr.net/npm/katex@0.16.9/dist/contrib/auto-render.min.js"></script>
  <style>${twCss}</style>
  <style>${customFontsCss}\n:root{${fontVarCss}}</style>
  <style>${window.__pkExactCssCache}</style>
  <style>${dynStyles}\n${plainPageFallback}</style>
  <style>
    @page { size: A4 portrait; margin: 14mm 14mm 16mm; }
    *, *::before, *::after {
      box-sizing: border-box !important;
      -webkit-print-color-adjust: exact !important;
      print-color-adjust: exact !important;
    }
    html, body {
      background: #ffffff !important;
      background-image: none !important;
      color: ${mode === 'plain' ? '#000000' : '#0F172A'} !important;
      margin: 0 !important;
      padding: 0 !important;
      width: 100% !important;
    }
    #printAllContainer {
      display: block !important;
      position: static !important;
      width: 100% !important;
      max-width: 100% !important;
      margin: 0 !important;
      padding: 0 !important;
      background: #ffffff !important;
      zoom: 1 !important;
      transform: none !important;
    }
    body.printing-all #printAllContainer .print-multi-page {
      zoom: 1 !important;
      width: 100% !important;
      max-width: 100% !important;
      margin: 0 !important;
      padding: 0 !important;
      background: #ffffff !important;
      border: 0 !important;
      box-shadow: none !important;
    }
    .print-sheet {
      box-shadow: none !important;
      border: 0 !important;
      border-radius: 0 !important;
      max-width: 100% !important;
      width: 100% !important;
      margin: 0 !important;
      padding: 0 !important;
      background: #ffffff !important;
      zoom: 1 !important;
    }
    .print-sheet.cover-page,
    .print-sheet.story-page {
      padding: 0 !important;
      min-height: auto !important;
    }
    .cover-card {
      min-height: 0 !important;
      padding: 2.2rem 2rem 1.8rem !important;
      page-break-inside: avoid;
      break-inside: avoid;
    }
    .plain-doc {
      max-width: 100% !important;
      width: 100% !important;
      margin: 0 !important;
      padding: 0 !important;
      background: #ffffff !important;
      color: #000000 !important;
    }
    ${mode === 'plain' ? `
    .plain-doc { page: plainexam; }
    .plain-doc table { width: 100% !important; border-collapse: collapse !important; }
    .plain-doc pre, .plain-doc code { white-space: pre-wrap !important; word-break: break-word !important; }
    ` : `
    table { width: 100%; border-collapse: collapse; }
    pre { white-space: pre-wrap; word-break: break-word; }
    `}
    thead { display: table-header-group; }
    tr, .avoid-break, .callout-note, .solution-block, .story-card, .ef-end-block {
      break-inside: avoid;
      page-break-inside: avoid;
    }
    h1, h2, h3, h4, .doc-subhead {
      break-after: avoid;
      page-break-after: avoid;
    }
    img { max-width: 100%; height: auto; }
    .print-multi-page.page-break { break-before: page; page-break-before: always; }
    .pk-qr-card { --qr-sz: 78px; position: relative !important; display: inline-flex !important; align-items: center !important; justify-content: center !important; width: calc(var(--qr-sz) + 14px) !important; height: calc(var(--qr-sz) + 14px) !important; padding: 7px !important; border-radius: 10px !important; border: 1.25px solid #334155 !important; background: #fff !important; box-sizing: border-box !important; flex-shrink: 0 !important; }
    .pk-qr-img { display: block !important; width: var(--qr-sz) !important; height: var(--qr-sz) !important; border-radius: 4px !important; object-fit: contain !important; image-rendering: pixelated !important; }
    .pk-qr-shield { position: absolute !important; left: 50% !important; top: 50% !important; transform: translate(-50%, -50%) !important; width: calc(var(--qr-sz) * 0.27) !important; height: calc(var(--qr-sz) * 0.27) !important; min-width: 18px !important; min-height: 18px !important; max-width: 44px !important; max-height: 44px !important; border-radius: 26% !important; background: #fff !important; border: 1.4px solid #0F172A !important; padding: 2px !important; box-sizing: border-box !important; display: flex !important; align-items: center !important; justify-content: center !important; pointer-events: none !important; }
    .pk-qr-logo { display: block !important; width: 100% !important; height: 100% !important; object-fit: contain !important; border-radius: 20% !important; }
    .katex-mathml { position: absolute !important; clip: rect(1px,1px,1px,1px) !important; padding: 0 !important; border: 0 !important; height: 1px !important; width: 1px !important; overflow: hidden !important; }
    .no-print, .solution-hide-print { display: none !important; }
    @media screen {
      body { background: #eef4fc !important; padding: 20px !important; }
      #printAllContainer { max-width: 794px !important; margin: 0 auto !important; background: #fff !important; padding: 28px 34px !important; border-radius: 12px !important; box-shadow: 0 18px 46px -22px rgba(15,42,102,.28) !important; }
    }
    @media print {
      body { background: #fff !important; padding: 0 !important; }
      #printAllContainer { max-width: none !important; padding: 0 !important; box-shadow: none !important; border-radius: 0 !important; }
      .katex-display { overflow: visible !important; }
    }
  </style>
</head>
<body class="${bodyCls}">
  <div id="printAllContainer">${innerHtml}</div>
  <script>
    (function () {
      function run() {
        if (typeof window.renderMathInElement === 'function') {
          try {
            window.renderMathInElement(document.body, {
              delimiters: [{ left: '$$', right: '$$', display: true }, { left: '$', right: '$', display: false }],
              ignoredTags: ['script','noscript','style','textarea','pre','code'],
              throwOnError: false
            });
          } catch (e) {}
        } else {
          setTimeout(run, 80);
        }
      }
      if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', run);
      else run();
    })();
  </script>
</body>
</html>`;
        },
        getExportBundle: () => {
          try {
            if (problems[activeProblemIdx]) problems[activeProblemIdx].state = collectState();
            syncCurrentIntoFolder();
            const clone = (o) => JSON.parse(JSON.stringify(o));
            const packFolder = (f) => ({
              name: f.name,
              color: f.color,
              activeProblemIdx: f.activeProblemIdx || 0,
              examMeta: f.examMeta ? clone(f.examMeta) : defaultExamMeta(),
              solDoc: f.solDoc ? clone(f.solDoc) : null,
              problems: (f.problems || []).map((pr) => ({
                name: pr.name || 'Bài',
                state: pr.state ? clone(pr.state) : null,
              })),
            });
            return {
              activeFolderIdx,
              activeProblemIdx,
              folders: folders.map(packFolder),
            };
          } catch (e) {
            return null;
          }
        },
        getOrgDefaults: () => ({
          org: (impEl('f-org') && impEl('f-org').value) || '',
          orgSub: (impEl('f-org-sub') && impEl('f-org-sub').value) || '',
        }),
        applyToCurrent: (st, title) => {
          if (!st) return;
          backupNow('Trước khi áp dụng từ AI Studio', true);
          const merged = normalizeImportedProblem({ name: title, state: st }, activeProblemIdx);
          if (!merged) return;
          problems[activeProblemIdx].state = merged.state;
          if (merged.name) problems[activeProblemIdx].name = merged.name;
          applyState(problems[activeProblemIdx].state);
          renderProblemTabs();
          scheduleAutosave();
          showBulkToast(`Đã áp dụng bài "${merged.name}" từ AI Studio.`);
          setTimeout(() => {
            const metaTab = document.querySelector('.section-tab[data-tab="meta"]');
            if (metaTab) metaTab.click();
          }, 350);
        },
        addProblems: (list) => {
          if (!Array.isArray(list) || !list.length) return;
          backupNow('Trước khi nhập nhiều bài từ AI Studio', true);
          const normalized = list
            .map((item, i) => normalizeImportedProblem({ name: item.name, state: item.state }, i))
            .filter(Boolean);
          if (!normalized.length) return;
          addProblemsToCurrentFolder(normalized);
          showBulkToast(`Đã nhập ${normalized.length} bài từ AI Studio.`);
        },
        addProblemsToNewFolder: (list, folderName) => {
          if (!Array.isArray(list) || !list.length) return;
          backupNow('Trước khi tạo thư mục mới từ AI Studio', true);
          const normalized = list
            .map((item, i) => normalizeImportedProblem({ name: item.name, state: item.state }, i))
            .filter(Boolean);
          if (!normalized.length) return;
          const nm = String(folderName || '').trim() || 'Thư mục nhập AI';
          const f = makeFolder(nm, FOLDER_COLORS[folders.length % FOLDER_COLORS.length]);
          f.problems = normalized;
          f.activeProblemIdx = 0;
          addFolderObjects([f]);
          showBulkToast(`Đã tạo thư mục “${nm}” với ${normalized.length} bài từ AI Studio.`);
          return nm;
        },
        saveDraft: (st, draftName) => {
          if (!st) return;
          const normalized = normalizeImportedProblem({ name: draftName || 'Bản nháp AI', state: st }, problems.length);
          if (!normalized) return;
          problems[activeProblemIdx].state = collectState();
          problems.push(normalized);
          renderProblemTabs();
          scheduleAutosave();
          showBulkToast(`Đã lưu nháp "${normalized.name}" vào thư mục "${folders[activeFolderIdx].name}".`);
        },
        pushToTextMode: (text) => {
          const ta = document.getElementById('importText');
          const statusEl = document.getElementById('importStatus');
          if (ta) {
            ta.value = text || '';
            ta.dispatchEvent(new Event('input', { bubbles: true }));
          }
          if (statusEl) {
            statusEl.style.color = '#15803D';
            statusEl.textContent = '✓ Đã chuyển nội dung từ AI Studio sang định dạng ### — kiểm tra rồi bấm Biên dịch.';
          }
          setImportMode('text');
        },
        setImportMode,
        openImportPanel,
      };
    })();
