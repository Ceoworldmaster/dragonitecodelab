/* =====================================================================
 * PokéLab Field Guide v2 — Interactive Logic, Playgrounds & Dual Tours
 * ===================================================================== */
(function () {
  'use strict';

  const $ = (id) => document.getElementById(id);
  const sprite = (id) => `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/${id}.png`;

  // ---------- Theme & Pokémon Cursor Sync ----------
  const THEME_KEY = 'printpdf_ui_theme_v1';
  const applyTheme = (t) => {
    const dark = t === 'dark';
    document.documentElement.dataset.theme = dark ? 'dark' : 'light';
    const b = $('gThemeBtn');
    if (b) b.innerHTML = dark ? '<i class="fa-solid fa-sun"></i>' : '<i class="fa-solid fa-moon"></i>';
  };
  applyTheme(document.documentElement.dataset.theme || (localStorage.getItem(THEME_KEY) === 'light' ? 'light' : 'dark'));
  if ($('gThemeBtn')) {
    $('gThemeBtn').onclick = () => {
      const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
      try { localStorage.setItem(THEME_KEY, next); } catch {}
      applyTheme(next);
    };
  }
  if ($('gCursorBtn')) {
    const syncCur = () => {
      const on = window.__pokeCursor ? window.__pokeCursor.isEnabled() : localStorage.getItem('printpdf_poke_cursor_off') !== '1';
      $('gCursorBtn').style.opacity = on ? '1' : '.5';
    };
    $('gCursorBtn').onclick = () => { if (window.__pokeCursor) window.__pokeCursor.toggle(); syncCur(); };
    setTimeout(syncCur, 180);
  }

  // ---------- Trainer Mastery Checklist (localStorage) ----------
  const CHK_KEY = 'pokelab_guide_mastery_v2';
  let done = {};
  try { done = JSON.parse(localStorage.getItem(CHK_KEY) || '{}') || {}; } catch { done = {}; }
  const chkInputs = Array.from(document.querySelectorAll('[data-chk]'));
  const syncChecklist = () => {
    let n = 0;
    chkInputs.forEach((inp) => {
      const ok = Boolean(done[inp.dataset.chk]);
      inp.checked = ok;
      inp.closest('.g-chk').classList.toggle('done', ok);
      if (ok) n++;
    });
    const pct = chkInputs.length ? Math.round((n / chkInputs.length) * 100) : 0;
    if ($('gProgFill')) $('gProgFill').style.width = `${pct}%`;
    if ($('gProgPct')) $('gProgPct').textContent = `${n}/${chkInputs.length} (${pct}%)`;
  };
  chkInputs.forEach((inp) => {
    inp.addEventListener('change', () => {
      done[inp.dataset.chk] = inp.checked;
      try { localStorage.setItem(CHK_KEY, JSON.stringify(done)); } catch {}
      syncChecklist();
    });
  });
  syncChecklist();

  // ---------- Track Tabs & Live Search Filter ----------
  let activeCat = 'all';
  const applyFilter = () => {
    const q = ($('gSearch') ? $('gSearch').value : '').trim().toLowerCase();
    let visibleCards = 0;
    document.querySelectorAll('.g-sec').forEach((sec) => {
      const cat = sec.dataset.cat || '';
      const catMatch = activeCat === 'all' || cat.split(/\s+/).includes(activeCat);
      if (!catMatch) { sec.classList.add('g-hidden'); return; }
      const cards = Array.from(sec.querySelectorAll('[data-search]'));
      if (!cards.length) {
        const hit = !q || sec.textContent.toLowerCase().includes(q);
        sec.classList.toggle('g-hidden', !hit);
        if (hit) visibleCards++;
        return;
      }
      let secHits = 0;
      cards.forEach((c) => {
        const hay = `${c.dataset.search || ''} ${c.textContent}`.toLowerCase();
        const show = !q || hay.includes(q);
        c.classList.toggle('g-hidden', !show);
        if (show) { secHits++; visibleCards++; }
      });
      sec.classList.toggle('g-hidden', secHits === 0);
    });
    if ($('gEmpty')) $('gEmpty').classList.toggle('g-hidden', visibleCards > 0);
  };
  document.querySelectorAll('[data-gtab]').forEach((btn) => {
    btn.onclick = () => {
      document.querySelectorAll('[data-gtab]').forEach((b) => b.classList.toggle('on', b === btn));
      activeCat = btn.dataset.gtab;
      applyFilter();
    };
  });
  if ($('gSearch')) {
    $('gSearch').addEventListener('input', applyFilter);
    window.addEventListener('keydown', (e) => {
      if ((e.ctrlKey && e.key.toLowerCase() === 'k') || (e.key === '/' && document.activeElement.tagName !== 'INPUT' && document.activeElement.tagName !== 'TEXTAREA')) {
        e.preventDefault();
        $('gSearch').focus();
      }
    });
  }

  // ---------- Playground 1: Live KaTeX Sandbox ----------
  const renderLatexLab = () => {
    const out = $('gLatexOut'), inp = $('gLatexIn');
    if (!out || !inp) return;
    const raw = inp.value || '';
    if (window.katex) {
      try {
        const expr = raw.replace(/^\$\$|\$\$$/g, '').replace(/^\$|\$$/g, '');
        out.innerHTML = window.katex.renderToString(expr, { displayMode: true, throwOnError: false });
        return;
      } catch {}
    }
    out.textContent = raw;
  };
  document.querySelectorAll('[data-tex]').forEach((b) => {
    b.onclick = () => { if ($('gLatexIn')) { $('gLatexIn').value = b.dataset.tex; renderLatexLab(); } };
  });
  if ($('gLatexIn')) {
    $('gLatexIn').addEventListener('input', renderLatexLab);
    setTimeout(renderLatexLab, 250);
  }

  // ---------- Playground 2: Random Size Expression Tester ----------
  const testExpr = () => {
    const expr = (($('gExprIn') && $('gExprIn').value) || 'auto').trim();
    const out = $('gExprOut');
    if (!out) return;
    const r = (lo, hi) => lo + Math.floor(Math.random() * (hi - lo + 1));
    const genOne = () => {
      if (!expr || expr.toLowerCase() === 'auto' || expr === '?') return r(4, 10);
      const rm = expr.match(/^(\d+)\s*(?:\.\.|~)\s*(\d+)$/) || expr.match(/^rand\(\s*(\d+)\s*,\s*(\d+)\s*\)$/i);
      if (rm) return r(Math.min(+rm[1], +rm[2]), Math.max(+rm[1], +rm[2]));
      if (/^-?\d+$/.test(expr)) return parseInt(expr, 10);
      return r(4, 10); // fallback when var not declared
    };
    const arr = Array.from({ length: 6 }, genOne);
    out.textContent = `Biểu thức: "${expr}"\n6 test mẫu → [ ${arr.join(', ')} ]\nPython sinh: ${
      /^\d+\s*(?:\.\.|~)\s*\d+$/.test(expr)
        ? `random.randint(${expr.split(/\.\.|~/)[0].trim()}, ${expr.split(/\.\.|~/)[1].trim()})`
        : /^-?\d+$/.test(expr)
          ? expr
          : 'random.randint(4, 10)  # tự fallback khi chưa có biến'
    }`;
  };
  if ($('gExprBtn')) $('gExprBtn').onclick = testExpr;
  if ($('gExprIn')) $('gExprIn').addEventListener('keydown', (e) => { if (e.key === 'Enter') testExpr(); });
  testExpr();

  // ---------- Playground 3: ZIP Structure Tree Previewer ----------
  const ZIP_TPLS = {
    sinhtest: { inp: 'DRB01/TEST00{i}/DRB01.inp', out: 'DRB01/TEST00{i}/DRB01.out' },
    themis: { inp: 'Test0{i}/DRB01.INP', out: 'Test0{i}/DRB01.OUT' },
    sub: { inp: 'Sub{s}/Test0{j}/DRB01.INP', out: 'Sub{s}/Test0{j}/DRB01.OUT' },
    flat: { inp: '0{i}.inp', out: '0{i}.out' },
  };
  const renderZipLab = (key) => {
    const t = ZIP_TPLS[key] || ZIP_TPLS.sinhtest;
    const lines = [];
    for (let i = 1; i <= 3; i++) {
      const s = i <= 2 ? 1 : 2, j = i <= 2 ? i : 1;
      lines.push('├── ' + t.inp.replace('{i}', i).replace('{s}', s).replace('{j}', j));
      lines.push('├── ' + t.out.replace('{i}', i).replace('{s}', s).replace('{j}', j));
    }
    lines.push('└── … (tổng N × 2 file)');
    if ($('gZipOut')) $('gZipOut').textContent = `DRB01_20tests.zip\n${lines.join('\n')}`;
  };
  document.querySelectorAll('[data-zlab]').forEach((b) => {
    b.onclick = () => {
      document.querySelectorAll('[data-zlab]').forEach((x) => x.classList.toggle('on', x === b));
      renderZipLab(b.dataset.zlab);
    };
  });
  renderZipLab('sinhtest');

  // ---------- Dual Interactive Tours (Viết đề & Sinh test) ----------
  const TOURS = {
    exam: {
      title: 'Tour Soạn Đề Thi',
      liveUrl: '/?tour=1',
      liveLabel: 'Mở Tour thực hành trên /',
      steps: [
        { poke: 25, h: '1. Tổ chức cây thư mục & đề thi', p: 'Thanh bên trái chứa cây Thư mục → Bài. Bấm + Thêm bài để tạo nhanh, kéo thả để sắp xếp thứ tự, và dùng ô tìm kiếm khi bộ đề có nhiều bài.', tip: 'Bấm nút ẩn bảng nhập ở góc phải header để căn giữa tờ A4 khi xem trước.' },
        { poke: 149, h: '2. Meta, Logo & nén ảnh tự động', p: 'Điền tên kỳ thi, mã bài, tên file, giới hạn thời gian/bộ nhớ. Dán ảnh trực tiếp bằng Ctrl+V — hệ thống tự nén sang WebP (giảm 70–85% dung lượng).', tip: 'Ảnh nền trong suốt & GIF nhỏ vẫn được giữ nguyên.' },
        { poke: 479, h: '3. Gõ nội dung & gợi ý LaTeX tức thì', p: 'Gõ dấu \\ trong ô Mô tả / Yêu cầu / Ràng buộc để mở bảng gợi ý nhanh (\\le, \\ge, \\sum, \\binom, ma trận...). Hoặc dùng thanh snippet nổi.', tip: 'Dùng phím ↑/↓ để chọn, Tab/Enter để chèn.' },
        { poke: 151, h: '4. Nhập đề siêu tốc bằng Pokédex AI Studio', p: 'Chuyển sang tab Nhập AI (chọn 1 trong 3: AI Studio / Văn bản ### / File JSON). Dán ảnh chụp đề, PDF, DOCX hoặc đoạn chat thô để AI tự tách đủ trường, subtask, test mẫu và tag độ khó.', tip: 'Bấm Mở rộng để xem Chi tiết bài trượt sang phải — có tô màu JSON & KaTeX chuẩn.' },
        { poke: 448, h: '5. Nhãn Độ khó, Thuật toán & Tag', p: 'Gắn mức độ (Dễ → Cực khó), tag thuật toán (DP, Graph, Greedy…) và bật/tắt hiển thị độc lập cho Bản màu, Thuần VB và Lời giải.', tip: 'Tag tự động đồng bộ sang sidebar, Canva Grid và link chia sẻ.' },
        { poke: 94, h: '6. Trang bìa, Đầu đề & Tổng quan đề thi', p: 'Trong Cài đặt → Đầu đề thi & tổng quan, sắp xếp 4 ô trực quan (Trang bìa → Đầu đề → Tổng quan → Cốt truyện) hoặc chọn preset 1 chạm.', tip: 'Hỗ trợ chọn ngày tự động, số trang tự điền và chân đề -- HẾT --.' },
        { poke: 384, h: '7. Hai chế độ in PDF chuẩn chỉnh', p: 'Bản màu rực rỡ cho CLB/giảng dạy; Bản thuần văn bản đen trắng chuẩn đề thi HSG với font Computer Modern, thụt đầu dòng 1.5em và dấu đầu dòng • ở Dữ liệu vào.', tip: 'Có thể trộn nhiều mã đề (101, 102, 103…) kèm mã QR nộp bài!' },
        { poke: 133, h: '8. Chia sẻ an toàn (cô lập dữ liệu)', p: 'Link chia sẻ ?share=<id> nạp sẵn bài cần share trên phiên lưu trữ riêng biệt — người nhận thoải mái chỉnh sửa/xoá mà không ảnh hưởng bài gốc của bạn!', tip: 'Nhấn Ctrl+K bất cứ lúc nào để mở Bảng lệnh nhanh.' },
      ],
    },
    testgen: {
      title: 'Tour Sinh Bộ Test (PokéLab Studio)',
      liveUrl: '/sinhtest-studio?tour=1',
      liveLabel: 'Mở Tour thực hành trên /sinhtest-studio',
      steps: [
        { poke: 376, h: '1. Thanh cấu hình & cấu trúc .zip', p: 'Nhập Mã bài, Số test (1–200), Seed, Giới hạn (s) và chọn mẫu .zip (Chuẩn OI MABAI/TEST001, Themis Test01, Subtask, OJ phẳng) hoặc bấm nút tuỳ chỉnh riêng.', tip: 'Mọi thay đổi tự động lưu nháp vào trình duyệt.' },
        { poke: 25, h: '2. Kho 12 khối input góc cạnh', p: 'Kéo thả hoặc bấm để thêm: Số nguyên, Số thực, Mảng, Hoán vị, Chuỗi (đối xứng / ngoặc đúng), Ma trận, Cặp (l, r), Truy vấn q, Điểm 2D, Cây, Đồ thị (DAG/liên thông), Lặp T lần.', tip: 'Kéo thẳng các khối vào trong khung Lặp T lần để tạo multi-test.' },
        { poke: 448, h: '3. Kích thước ngẫu nhiên với nút Xúc xắc', p: 'Trên mọi ô độ dài (Mảng, Chuỗi, Ma trận, Cây, Đồ thị…), bấm nút xúc xắc để bật ngẫu nhiên [từ .. đến], hoặc gõ 3..10 / auto. Nếu chưa khai báo biến n phía trên, hệ thống tự hiện hộp fallback màu vàng!', tip: 'Chạy đúng cả ở Preview JS lẫn code gen.py (không lỗi NameError).' },
        { poke: 150, h: '4. AI Test Architect & Tự chia Subtask', p: 'Bấm nút AI ráp khối (tự điền sẵn test mẫu từ trang chính!). Gemini hoặc bộ Phân tích nhanh (Offline) sẽ tự đọc .INP/.OUT, ráp đủ khối, tự chia % Subtask (tổng 100%) và gán riêng điều kiện (vd: n ≤ 1000, k = n).', tip: 'Hoàn tác mọi thay đổi bằng Ctrl+Z bất cứ lúc nào.' },
        { poke: 94, h: '5. Chế độ Code Gen chỉnh trực tiếp', p: 'Chuyển sang Code Gen để xem & sửa trực tiếp cả 3 tab: JS, gen.py, gen.cpp (có tô màu cú pháp + đánh số dòng + phím Tab + Wrap). Bấm Từ khối để sinh lại từ các khối kéo thả.', tip: 'Kéo 2 thanh dọc giữa các cột để chỉnh bề ngang theo tỉ lệ (tự co giãn vừa khít màn hình).' },
        { poke: 149, h: '6. Preview full test & cảnh báo trùng', p: 'Duyệt từng test #01..#N (dùng phím ↑/↓), lọc theo subtask S1/S2/S3, bấm Sinh xem hết để phát hiện test trùng. Dữ liệu lớn tự rút gọn như máy chủ (… byte).', tip: 'Bật Wrap để không phải cuộn ngang khi đọc mảng/chuỗi dài.' },
        { poke: 54, h: '7. Chạy bài giải & Popup Psyduck', p: 'Nạp code C++ (g++), Python 3 hoặc JS Offline (chạy trong Web Worker có chống TLE). Nếu code bị lỗi biên dịch, popup Psyduck sẽ hiển thị log tô màu gọn gàng kèm nút Copy log 1 chạm!', tip: 'Xong xuôi bấm Tạo bộ test & tải .zip (Ctrl+Enter để sinh xem hết).' },
      ],
    },
  };

  let curTour = null, curStep = 0;
  const bd = $('gtBd');
  const renderTour = () => {
    if (!curTour || !bd) return;
    const t = TOURS[curTour], s = t.steps[curStep];
    $('gtTitle').textContent = t.title;
    $('gtStepPill').textContent = `${curStep + 1} / ${t.steps.length}`;
    $('gtImg').src = sprite(s.poke);
    $('gtH').textContent = s.h;
    $('gtP').textContent = s.p;
    $('gtTip').textContent = `Mẹo: ${s.tip}`;
    $('gtPrev').disabled = curStep === 0;
    $('gtNext').innerHTML = curStep === t.steps.length - 1 ? '<i class="fa-solid fa-check"></i> Hoàn tất' : 'Tiếp <i class="fa-solid fa-arrow-right"></i>';
    $('gtLive').href = t.liveUrl;
    $('gtLive').textContent = t.liveLabel;
    $('gtDots').innerHTML = t.steps.map((_, i) => `<span class="gt-dot ${i === curStep ? 'on' : ''}" data-di="${i}"></span>`).join('');
    $('gtDots').querySelectorAll('[data-di]').forEach((d) => { d.onclick = () => { curStep = Number(d.dataset.di); renderTour(); }; });
  };
  const openTour = (key) => { curTour = key; curStep = 0; bd.classList.remove('hidden'); renderTour(); };
  const closeTour = () => { bd.classList.add('hidden'); curTour = null; };

  document.querySelectorAll('[data-open-tour]').forEach((b) => { b.onclick = () => openTour(b.dataset.openTour); });
  if ($('gtClose')) $('gtClose').onclick = closeTour;
  if ($('gtPrev')) $('gtPrev').onclick = () => { if (curStep > 0) { curStep--; renderTour(); } };
  if ($('gtNext')) $('gtNext').onclick = () => {
    if (!curTour) return;
    if (curStep < TOURS[curTour].steps.length - 1) { curStep++; renderTour(); }
    else closeTour();
  };
  if (bd) bd.addEventListener('click', (e) => { if (e.target === bd) closeTour(); });
  window.addEventListener('keydown', (e) => {
    if (!curTour) return;
    if (e.key === 'Escape') closeTour();
    else if (e.key === 'ArrowRight' && curStep < TOURS[curTour].steps.length - 1) { curStep++; renderTour(); }
    else if (e.key === 'ArrowLeft' && curStep > 0) { curStep--; renderTour(); }
  });

  // ---------- AI Skill Download Deck (techai-exam-writer .zip / .md / Copy) ----------
  const skillEl = $('skillSrc');
  if (skillEl) {
    const NAME = 'techai-exam-writer';
    const src = skillEl.textContent.replace(/^\r?\n/, '');
    const pre = $('skillPreview');
    if (pre) pre.textContent = src;

    const saveFile = (blob, name) => {
      const u = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = u;
      a.download = name;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(u), 1500);
    };

    let crcTable = null;
    const crc32 = (bytes) => {
      if (!crcTable) {
        crcTable = new Uint32Array(256);
        for (let n = 0; n < 256; n++) {
          let c = n;
          for (let k = 0; k < 8; k++) c = (c & 1) ? (0xEDB88320 ^ (c >>> 1)) : (c >>> 1);
          crcTable[n] = c >>> 0;
        }
      }
      let c = -1;
      for (let i = 0; i < bytes.length; i++) c = crcTable[(c ^ bytes[i]) & 255] ^ (c >>> 8);
      return (c ^ -1) >>> 0;
    };

    const buildZip = (files) => {
      const enc = new TextEncoder();
      const parts = [], central = [];
      let off = 0;
      const d = new Date();
      const tm = (d.getHours() << 11) | (d.getMinutes() << 5) | (d.getSeconds() >> 1);
      const dt = ((d.getFullYear() - 1980) << 9) | ((d.getMonth() + 1) << 5) | d.getDate();
      files.forEach((f) => {
        const n = enc.encode(f.name);
        const crc = crc32(f.data);
        const sz = f.data.length;
        const h = new DataView(new ArrayBuffer(30));
        h.setUint32(0, 0x04034b50, true);
        h.setUint16(4, 20, true);
        h.setUint16(6, 0x0800, true);
        h.setUint16(8, 0, true);
        h.setUint16(10, tm, true);
        h.setUint16(12, dt, true);
        h.setUint32(14, crc, true);
        h.setUint32(18, sz, true);
        h.setUint32(22, sz, true);
        h.setUint16(26, n.length, true);
        h.setUint16(28, 0, true);
        parts.push(new Uint8Array(h.buffer), n, f.data);

        const c = new DataView(new ArrayBuffer(46));
        c.setUint32(0, 0x02014b50, true);
        c.setUint16(4, 20, true);
        c.setUint16(6, 20, true);
        c.setUint16(8, 0x0800, true);
        c.setUint16(10, 0, true);
        c.setUint16(12, tm, true);
        c.setUint16(14, dt, true);
        c.setUint32(16, crc, true);
        c.setUint32(20, sz, true);
        c.setUint32(24, sz, true);
        c.setUint16(28, n.length, true);
        c.setUint32(42, off, true);
        central.push(new Uint8Array(c.buffer), n);
        off += 30 + n.length + sz;
      });
      let cs = 0;
      central.forEach((x) => { cs += x.length; });
      const e = new DataView(new ArrayBuffer(22));
      e.setUint32(0, 0x06054b50, true);
      e.setUint16(8, files.length, true);
      e.setUint16(10, files.length, true);
      e.setUint32(12, cs, true);
      e.setUint32(16, off, true);
      return new Blob(parts.concat(central, [new Uint8Array(e.buffer)]), { type: 'application/zip' });
    };

    const flash = (btn, html) => {
      if (!btn) return;
      const old = btn.innerHTML;
      btn.innerHTML = html;
      btn.classList.add('done');
      setTimeout(() => { btn.innerHTML = old; btn.classList.remove('done'); }, 1700);
    };

    const copyText = (txt, btn, okLabel) => {
      const fallback = () => {
        const t = document.createElement('textarea');
        t.value = txt;
        t.style.position = 'fixed';
        t.style.opacity = '0';
        document.body.appendChild(t);
        t.select();
        try { document.execCommand('copy'); flash(btn, okLabel); }
        catch { flash(btn, 'Không copy được'); }
        t.remove();
      };
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(txt).then(() => flash(btn, okLabel), fallback);
      } else fallback();
    };

    if ($('dlZip')) {
      $('dlZip').addEventListener('click', function () {
        saveFile(buildZip([{ name: `${NAME}/SKILL.md`, data: new TextEncoder().encode(src) }]), `${NAME}.zip`);
        flash(this, '<i class="fa-solid fa-check"></i> Đã tải .zip!');
      });
    }
    if ($('dlMd')) {
      $('dlMd').addEventListener('click', function () {
        saveFile(new Blob([src], { type: 'text/markdown;charset=utf-8' }), 'SKILL.md');
        flash(this, '<i class="fa-solid fa-check"></i> Đã tải SKILL.md!');
      });
    }
    if ($('dlCopy')) {
      $('dlCopy').addEventListener('click', function () {
        copyText(src, this, '<i class="fa-solid fa-check"></i> Đã sao chép!');
      });
    }
    if ($('dlPromptCopy') && $('gSkillPromptTxt')) {
      $('dlPromptCopy').addEventListener('click', function () {
        copyText($('gSkillPromptTxt').textContent.trim(), this, '✓ Đã copy');
      });
    }
  }
})();
