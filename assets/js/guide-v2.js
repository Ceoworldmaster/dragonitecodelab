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
    sinhtest: { inp: 'PKL01/TEST00{i}/PKL01.inp', out: 'PKL01/TEST00{i}/PKL01.out' },
    themis: { inp: 'Test0{i}/PKL01.INP', out: 'Test0{i}/PKL01.OUT' },
    sub: { inp: 'Sub{s}/Test0{j}/PKL01.INP', out: 'Sub{s}/Test0{j}/PKL01.OUT' },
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
    if ($('gZipOut')) $('gZipOut').textContent = `PKL01_20tests.zip\n${lines.join('\n')}`;
  };
  document.querySelectorAll('[data-zlab]').forEach((b) => {
    b.onclick = () => {
      document.querySelectorAll('[data-zlab]').forEach((x) => x.classList.toggle('on', x === b));
      renderZipLab(b.dataset.zlab);
    };
  });
  renderZipLab('sinhtest');

  // ---------- Triple Interactive Tours (Viết đề · Sinh test · Stress & Checker) ----------
  const TOURS = {
    exam: {
      title: 'Tour Soạn Đề Thi (v4)',
      liveUrl: '/?tour=1',
      liveLabel: 'Mở Tour thực hành (20 bước) trên /',
      steps: [
        { poke: 25, h: '1. Tổ chức cây thư mục & mẫu PokéLab', p: 'Thanh bên trái chứa cây Thư mục → Bài (mẫu mới: Pikachu Sạc Năng Lượng Phòng Lab · PKL01). Bấm + Thêm bài, kéo thả sắp xếp, hoặc dùng bộ lọc Tag/Độ khó.', tip: 'Giao diện mở mặc định ở Dark Mode kèm nền Galaxy Neon 5 hệ Pokémon trong suốt vừa mắt.' },
        { poke: 149, h: '2. Meta, Logo & nén ảnh tự động', p: 'Điền tiêu đề, mã bài (dùng đặt tên file & thư mục khi xuất .ZIP), tên file, giới hạn thời gian/bộ nhớ. Dán ảnh bằng Ctrl+V — tự nén sang WebP giảm 70–85% dung lượng.', tip: 'Đầu đề & cốt truyện trang bìa xuất chuẩn cả PDF lẫn Word (.docx).' },
        { poke: 479, h: '3. Gõ nội dung & gợi ý LaTeX tức thì', p: 'Gõ dấu \\ trong ô Mô tả / Yêu cầu / Ràng buộc để mở bảng gợi ý nhanh (\\le, \\ge, \\sum, \\binom, ma trận...). Hỗ trợ dấu đầu dòng • ở Dữ liệu vào.', tip: 'Dùng phím ↑/↓ để chọn, Tab/Enter để chèn.' },
        { poke: 151, h: '4. Nhập đề siêu tốc bằng Pokédex AI Studio', p: 'Tab Nhập AI hỗ trợ AI Studio / Văn bản ### / File JSON. Dán ảnh chụp đề, PDF, DOCX hoặc đoạn chat để AI tự tách đủ trường, subtask, test mẫu và tag độ khó.', tip: 'Cả 3 tab Xem trước bài · JSON · So sánh đều đồng bộ Dark Mode sắc nét.' },
        { poke: 448, h: '5. Nhãn Độ khó, Thuật toán & Tag', p: 'Gắn mức độ (Dễ → HSG QG), chọn 24 tag dạng bài (DP, Graph, Greedy…) và bật/tắt hiển thị độc lập cho Bản màu, Thuần VB và Lời giải.', tip: 'Tag tự động đồng bộ sang sidebar, Canva Grid và link chia sẻ.' },
        { poke: 94, h: '6. Trang bìa, Đầu đề & QR PokéLab Thanks', p: 'Sắp xếp trực quan Trang bìa → Đầu đề → Tổng quan → Cốt truyện. Đuôi đề ◆ HẾT ◆ điền sẵn link QR mặc định tới /pokelabstudiothanks.', tip: 'Có thể đổi sang link VNOJ / nộp bài riêng bất cứ lúc nào.' },
        { poke: 384, h: '7. Preview Bản màu 80% khớp hệt khi in', p: 'Bản màu rực rỡ tự thu nhỏ tỷ lệ 80% ngay trên màn hình xem trước giống hệt file PDF xuất ra; Bản thuần đen trắng dùng font Computer Modern chuẩn HSG.', tip: 'Trộn nhiều mã đề (101, 102, 103…) kèm QR riêng từng đề!' },
        { poke: 6, h: '8. Xuất Gói bài thi .ZIP 3 thư mục (1-click)', p: 'Bấm tải gói để gom tự động: 01_De_Thi/ (PDF màu 80% + PDF thuần + Word .docx căn giữa tiêu đề bảng), 02_Test_Va_Cham/ (test + cấu hình chấm) và 03_Code/ (C++ / Python / JS).', tip: 'PDF được xuất bằng Chrome Headless vector thật — giữ đủ KaTeX, QR và font tuỳ chỉnh!' },
        { poke: 133, h: '9. Thanh Render toàn trang & Chia sẻ an toàn', p: 'Theo dõi trạng thái máy chủ Render ngay trên mọi trang (tự đánh thức khi bấm). Link chia sẻ ?share=<id> cô lập dữ liệu khỏi bài gốc của bạn.', tip: 'Nhấn Ctrl+K bất cứ lúc nào để mở Bảng lệnh nhanh.' },
        { poke: 700, h: '10. Trang Cảm ơn & Ủng hộ', p: 'Bấm nút Ủng hộ ở góc màn hình để xem mã QR cố định (assets/img/qr.png). Chỉ riêng trang /pokelabstudiothanks mới bật lời nhắc nhẹ mỗi 60 giây.', tip: 'Đổi màu chủ đề Neon mượt theo 5 Pokémon: Dragonite, Pikachu, Lucario, Mew, Charizard.' },
      ],
    },
    testgen: {
      title: 'Tour Sinh Bộ Test (PokéLab Studio v2)',
      liveUrl: '/sinhtest-studio?tour=1',
      liveLabel: 'Mở Tour thực hành (12 bước) trên /sinhtest-studio',
      steps: [
        { poke: 376, h: '1. Thanh cấu hình & cấu trúc .zip', p: 'Nhập Mã bài, Số test (1–200), Seed, Giới hạn (s) và chọn mẫu .zip (Chuẩn OI, Themis, Subtask, OJ phẳng) hoặc tuỳ chỉnh riêng.', tip: 'Mọi thay đổi tự động lưu nháp vào trình duyệt.' },
        { poke: 25, h: '2. Kho 12 khối input góc cạnh', p: 'Kéo thả hoặc bấm để thêm: Số nguyên, Số thực, Mảng, Hoán vị, Chuỗi, Ma trận, Cặp (l, r), Truy vấn q, Điểm 2D, Cây, Đồ thị, Lặp T lần.', tip: 'Kéo thẳng khối vào trong khung Lặp T lần để tạo multi-test.' },
        { poke: 448, h: '3. Kích thước ngẫu nhiên với nút Xúc xắc', p: 'Trên mọi ô độ dài, bấm nút xúc xắc để bật ngẫu nhiên [từ .. đến], hoặc gõ 3..10 / auto. Thiếu biến phía trên sẽ hiện fallback màu vàng an toàn.', tip: 'Chạy đồng nhất ở cả Preview JS lẫn gen.py / gen.cpp.' },
        { poke: 150, h: '4. AI Test Architect & Tự chia Subtask', p: 'AI đọc test mẫu từ trang chính, tự ráp đủ khối, tự chia % Subtask (tổng 100%) và gán điều kiện từng sub (n ≤ 1000, k = n…).', tip: 'Hoàn tác nhanh bằng Ctrl+Z bất cứ lúc nào.' },
        { poke: 94, h: '5. Code Gen đủ 3 ngôn ngữ & AI chuyển đổi', p: 'Chỉnh trực tiếp JS, gen.py và gen.cpp (tô màu cú pháp, đánh số dòng, Wrap). Khi xuất gói .zip, hệ thống tự gom đủ 3 ngôn ngữ cho gen và solve!', tip: 'Kéo 2 thanh dọc giữa các cột để chỉnh tỉ lệ tuỳ ý.' },
        { poke: 149, h: '6. Preview full test / Preview Stress', p: 'Bấm Sinh xem hết (Ctrl+Enter), duyệt bằng ↑/↓, lọc theo S1/S2/S3 và cảnh báo test trùng. Bật Stress thì cột preview tự đổi sang danh sách test Stress!', tip: 'Khung có độ đậm .66 rõ nét mà vẫn thoáng nhẹ nền neon.' },
        { poke: 54, h: '7. Bài giải, Stress tích hợp & Popup Psyduck', p: 'Nạp C++ (g++), Python 3 hoặc JS Offline. Ô thứ 2 ngay dưới cột bài giải cho phép chạy Stress Test trực tiếp khi đang sinh test. Lỗi biên dịch hiện popup Psyduck rõ ràng.', tip: 'Bấm nút Copy log 1 chạm trong popup Psyduck để dán thẳng cho AI sửa.' },
        { poke: 175, h: '8. Verify Samples & Custom Checker', p: 'Bấm nút Mẫu để tự kiểm tra #test1, #test2… trong đề bài. Bấm Checker để chọn 6 chế độ so sánh hoặc dùng AI tự sinh file Checker C++/Python/JS theo đề!', tip: 'Hoạt động đồng bộ ở cả Sinh test lẫn trang Stress Test.' },
        { poke: 384, h: '9. Đóng gói 1-click Gói .ZIP 3 thư mục', p: 'Tự động gom: 01_De_Thi/ (PDF màu 80% + PDF thuần + Word .docx), 02_Test_Va_Cham/ (samples, tests, cấu hình chấm) và 03_Code/ (gen, solve, checker đủ C++/Py/JS).', tip: 'Không cần qua bảng tích chọn — bấm là tải ngay kèm thông báo tiến độ.' },
      ],
    },
    stress: {
      title: 'Tour Stress Arena & Checker',
      liveUrl: '/stress-test',
      liveLabel: 'Mở Stress Arena trên /stress-test',
      steps: [
        { poke: 448, h: '1. Bố cục IDE 4 cột kéo giãn tự do', p: 'Gồm: (1) Code sinh .INP (C++/Python/JS) · (2) Code chuẩn · (3) Code trâu · (4) Kết quả & Diff từng dòng. Mọi vạch chia dọc/ngang đều kéo giãn mượt mà.', tip: 'Cố định 100vh trên màn hình, không xuất hiện thanh cuộn tổng.' },
        { poke: 25, h: '2. Sinh tới đâu — Chấm tới đó', p: 'Không cần sinh hết rồi mới kiểm tra! Từng test được sinh và so sánh nối tiếp để ngắt ngay khi gặp WA, tiết kiệm RAM và thời gian tối đa.', tip: 'Bật "Dừng ngay khi WA" để bắt bug test nhỏ nhất nhanh chóng.' },
        { poke: 149, h: '3. Màu verdict chuẩn thi lập trình', p: 'Tự nhận diện và dừng khi quá thời gian nhập: AC (xanh lá) · WA (đỏ) · TLE (xám) · RTE (vàng) · MLE (cam) · CE (tím) kèm thanh tiến độ realtime.', tip: 'Bấm vào bất kỳ ô #test nào để xem lại Input & Diff đối chiếu chi tiết.' },
        { poke: 282, h: '4. 6 chế độ so sánh & AI Custom Checker', p: 'Chọn nhanh bỏ khoảng trắng thừa, chính xác tuyệt đối, float 1e-6 / 1e-9, không phân biệt hoa/thường, không xét thứ tự — hoặc bấm nút Cân để AI tự sinh Custom Checker theo đề!', tip: 'Checker chạy được cả JS Offline lẫn C++/Python trên máy chủ Render.' },
        { poke: 94, h: '5. Nạp nhanh từ Sinh test & Popup báo lỗi', p: 'Bấm nút đám mây để kéo code & bài giải trực tiếp từ bản nháp Sinh test. Mọi lỗi biên dịch / mạng đều hiện popup thông báo dễ đọc kèm Copy log.', tip: 'Tô màu code tự động đồng bộ theo Dark Mode & Light Mode.' },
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

  // ---------- DonaSky-Style Scroll-Triggered Particle Reveal Engine ----------
  (function initRevealParticles() {
    const reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const targets = Array.from(document.querySelectorAll('.g-hero, .g-prog-card, .g-sec, .g-card, .g-priv-card, .g-foot-pro'));
    if (!targets.length) return;
    if (reduced || !('IntersectionObserver' in window)) {
      targets.forEach((el) => el.classList.add('g-in'));
      return;
    }

    const canvas = document.createElement('canvas');
    canvas.id = 'gBurstCanvas';
    canvas.setAttribute('aria-hidden', 'true');
    document.body.appendChild(canvas);
    const ctx = canvas.getContext('2d');
    let W = 0, H = 0, raf = 0;
    const particles = [];

    const resize = () => {
      W = canvas.width = window.innerWidth;
      H = canvas.height = window.innerHeight;
    };
    resize();
    window.addEventListener('resize', resize);

    const readNeon = () => {
      const st = getComputedStyle(document.documentElement);
      return [
        (st.getPropertyValue('--plfx-1') || '').trim() || '#FF5500',
        (st.getPropertyValue('--plfx-2') || '').trim() || '#0099FF',
        (st.getPropertyValue('--plfx-3') || '').trim() || '#FFB700',
        '#FFFFFF',
      ];
    };

    function spawnBurst(rect) {
      if (document.hidden || document.body.classList.contains('ui-lite-mode')) return;
      const cols = readNeon();
      const count = rect.width > 560 ? 28 : 16;
      const baseY = Math.max(20, Math.min(H - 20, rect.top + 14));
      for (let i = 0; i < count; i++) {
        const px = rect.left + Math.random() * Math.max(40, rect.width);
        const angle = -Math.PI / 2 + (Math.random() - 0.5) * 1.9;
        const speed = 0.7 + Math.random() * 2.1;
        particles.push({
          x: Math.max(4, Math.min(W - 4, px)),
          y: baseY + (Math.random() - 0.5) * 18,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 0.35,
          r: 1.4 + Math.random() * 2.2,
          life: 1,
          decay: 0.014 + Math.random() * 0.014,
          col: cols[i % cols.length],
        });
      }
      if (!raf) raf = requestAnimationFrame(tick);
    }

    function tick() {
      ctx.clearRect(0, 0, W, H);
      // Connecting tech lines between nearby live particles (DonaSky aesthetic)
      ctx.lineWidth = 0.8;
      for (let i = 0; i < particles.length; i++) {
        const a = particles[i];
        for (let j = i + 1; j < particles.length; j++) {
          const b = particles[j];
          const d = Math.hypot(a.x - b.x, a.y - b.y);
          if (d < 68) {
            ctx.globalAlpha = Math.min(a.life, b.life) * (1 - d / 68) * 0.34;
            ctx.strokeStyle = a.col;
            ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
          }
        }
      }
      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.018;
        p.life -= p.decay;
        if (p.life <= 0) { particles.splice(i, 1); continue; }
        ctx.globalAlpha = Math.max(0, p.life);
        ctx.fillStyle = p.col;
        ctx.shadowColor = p.col;
        ctx.shadowBlur = 8;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
      }
      ctx.shadowBlur = 0;
      ctx.globalAlpha = 1;
      raf = particles.length ? requestAnimationFrame(tick) : 0;
    }

    targets.forEach((el) => el.classList.add('g-reveal'));
    const io = new IntersectionObserver((entries) => {
      entries.forEach((en) => {
        if (!en.isIntersecting) return;
        const el = en.target;
        if (!el.classList.contains('g-in')) {
          el.classList.add('g-in');
          spawnBurst(el.getBoundingClientRect());
        }
        io.unobserve(el);
      });
    }, { threshold: 0.08, rootMargin: '0px 0px -30px 0px' });

    targets.forEach((el) => io.observe(el));
    // Re-trigger subtle reveal when user switches filter tab
    document.querySelectorAll('[data-gtab]').forEach((tab) => {
      tab.addEventListener('click', () => {
        setTimeout(() => {
          document.querySelectorAll('.g-sec:not(.g-hidden), .g-sec:not(.g-hidden) .g-card').forEach((el) => {
            el.classList.add('g-in');
            const r = el.getBoundingClientRect();
            if (r.top < window.innerHeight && r.bottom > 0 && el.classList.contains('g-sec')) spawnBurst(r);
          });
        }, 40);
      });
    });
  })();
})();
