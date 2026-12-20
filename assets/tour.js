/* =====================================================================
 * Interactive Chaptered Pokédex Spotlight Tour (v2)
 * - Auto-loads a complete realistic sample Pokémon problem in its own
 *   dedicated folder (never overwrites user's existing problems!).
 * - Organized into 3 logical chapters (16 laser-precise steps).
 * - Includes LIVE interactive "Thử ngay" buttons so users see changes
 *   happen in real time on the A4 preview sheet!
 * - Exposes window.__pokeTour = { start, stop, goTo }.
 * ===================================================================== */
(function () {
  'use strict';

  const sprite = (id) => `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/${id}.png`;
  const DEMO_FOLDER_NAME = 'Đề Mẫu Hướng Dẫn';
  const TOUR_STATE_KEY = 'printpdf_tour_progress_v2';
  let demoCreated = false;

  const CHAPTERS = [
    { id: 0, label: '1. Soạn đề', startIdx: 0 },
    { id: 1, label: '2. Test & Giải', startIdx: 5 },
    { id: 2, label: '3. Cài đặt & In', startIdx: 10 },
  ];

  function openFormPanel() {
    const panel = document.getElementById('formPanel');
    if (panel && panel.classList.contains('hidden')) {
      const toggle = document.getElementById('togglePanel');
      if (toggle) toggle.click();
    }
    return panel;
  }

  function clickTab(tabName) {
    const panel = openFormPanel();
    const tab = document.querySelector(`#formPanel .section-tab[data-tab="${tabName}"]`);
    if (tab) tab.click();
    if (panel) panel.scrollTop = 0;
  }

  function clickSettingSub(index) {
    clickTab('watermark');
    const btns = document.querySelectorAll('.sn-wrap[data-for="watermark"] .sn-btn');
    if (btns && btns[index]) btns[index].click();
  }

  function fireInput(id, value) {
    const el = document.getElementById(id);
    if (!el) return;
    el.value = value;
    el.dispatchEvent(new Event('input', { bubbles: true }));
    el.dispatchEvent(new Event('change', { bubbles: true }));
  }

  function buildSampleProblemState() {
    return {
      meta: {
        'f-org': 'CLB TechAIFriends — Vòng loại Pokédex',
        'f-org-sub': 'Đề thi thử hướng dẫn (thư mục mẫu an toàn)',
        'f-title': 'Dragonite Thu Hoạch Táo',
        'f-file': 'APPLE.*',
        'f-code': 'DRG01',
        'f-time': '1 giây / test',
        'f-mem': '256 MB',
      },
      body: {
        'f-desc-img': '',
        'f-desc-img-size': '250',
        'f-desc':
          'Trong khu vườn của Dragonite có $n$ cây táo xếp thành một hàng, cây thứ $i$ có $a_i$ quả táo.\n\nDragonite muốn chọn ra **một đoạn liên tiếp** tối đa $k$ cây để hái sao cho ==tổng số táo là lớn nhất==.',
        'f-requirement': 'Tính tổng số táo lớn nhất mà Dragonite có thể thu hoạch được.',
        'f-input-req':
          'Dòng đầu chứa hai số nguyên $n, k$.\nDòng thứ hai chứa $n$ số nguyên $a_1, a_2, \\dots, a_n$.',
        'f-output-req': 'In ra một số nguyên duy nhất là tổng số táo lớn nhất.',
        'f-gcons': '$1 \\le k \\le n \\le 10^5$\n$0 \\le a_i \\le 10^4$',
      },
      note: {
        'f-note': 'Đoạn được chọn phải gồm các cây **liên tiếp** nhau. Chú ý tràn số nếu dùng số lớn.',
      },
      wm: {
        'f-watermark-text': 'DEMO',
        'f-watermark-opacity': '14',
        'f-watermark-img': '',
        'f-watermark-img-size': '120',
        'f-watermark-skipfirst': '0',
      },
      solution: {
        'f-sol-idea': 'Duy trì tổng của cửa sổ trượt độ dài tối đa k.',
        'f-sol-complexity': 'O(n)',
        'f-sol-lang': 'cpp',
        'f-sol-code': '',
        showInPrint: false,
      },
      io: [
        {
          input: '5 2\n3 7 2 9 4',
          output: '13',
          explain: 'Chọn đoạn liên tiếp $[9, 4]$ có tổng lớn nhất là $9 + 4 = 13$.',
        },
        {
          input: '4 3\n1 5 2 4',
          output: '11',
          explain: 'Chọn đoạn $[5, 2, 4]$ độ dài $3$ có tổng $11$.',
        },
      ],
      sub: [
        { desc: 'Subtask 1 (40 điểm):', cond: '$n \\le 1000$' },
        { desc: 'Subtask 2 (60 điểm):', cond: 'Không có ràng buộc gì thêm' },
      ],
      score: {
        enabled: true,
        title: 'Quy tắc chấm điểm (Minh họa Checker)',
        position: 'after',
        intro: 'Điểm của mỗi subtask chỉ được tính khi bài làm đúng **toàn bộ** test thuộc subtask đó.',
        headers: ['Subtask', 'Điều kiện', 'Điểm'],
        rows: [
          ['1', '$n \\le 1000$', '40'],
          ['2', 'Không giới hạn thêm', '60'],
        ],
        sumLast: true,
        target: '100',
        outro: 'Tổng điểm tối đa là $100$.',
      },
      sol: {
        head: 'Bài 1: Dragonite Thu Hoạch Táo',
        note: '',
        noteTitle: '',
        subs: [
          {
            id: 'tour_note_1',
            title: 'Nhận xét chung',
            kind: 'note',
            blocks: [
              {
                id: 'tour_blk_1',
                t: 'text',
                text: '- Vì $a_i \\ge 0$, chọn đoạn liên tiếp có càng nhiều cây càng có lợi (tối đa $k$ cây).',
              },
            ],
          },
          {
            id: 'tour_sub_1',
            title: 'Subtask 2: Toàn bộ giới hạn',
            kind: '',
            blocks: [
              {
                id: 'tour_blk_2',
                t: 'text',
                text: '- Duy trì **cửa sổ trượt** độ dài $k$ và cập nhật tổng lớn nhất.\n- Độ phức tạp thời gian: $O(n)$, bộ nhớ: $O(n)$.',
              },
              {
                id: 'tour_blk_3',
                t: 'code',
                lang: 'cpp',
                caption: 'Code mẫu C++ (Chuẩn AC)',
                code: '#include <bits/stdc++.h>\nusing namespace std;\nint main() {\n    ios::sync_with_stdio(false);\n    cin.tie(nullptr);\n    int n, k; cin >> n >> k;\n    vector<long long> a(n);\n    for (auto &x : a) cin >> x;\n    long long sum = 0, ans = 0;\n    for (int i = 0; i < n; i++) {\n        sum += a[i];\n        if (i >= k) sum -= a[i - k];\n        ans = max(ans, sum);\n    }\n    cout << ans << "\\n";\n}',
              },
            ],
          },
        ],
      },
    };
  }

  function ensureSampleProblemLoaded() {
    if (demoCreated) return;
    const bridge = window.__aiStudioBridge;
    if (!bridge || !bridge.addProblemsToNewFolder) return;
    try {
      bridge.addProblemsToNewFolder(
        [{ name: 'Dragonite Thu Hoạch Táo', state: buildSampleProblemState() }],
        DEMO_FOLDER_NAME,
      );
      demoCreated = true;
    } catch {
      // ignore if app state isn't ready
    }
  }

  const STEPS = [
    // ---------- CHẶNG 1: SOẠN & NHẬP ĐỀ ----------
    {
      chapter: 0,
      selector: '#navSidebar',
      title: 'Tự động nạp bài toán mẫu!',
      pokeId: 149,
      pokeName: 'Dragonite',
      color: '#EA580C',
      desc: 'Tour đã tạo riêng thư mục <b>“Đề Mẫu Hướng Dẫn”</b> chứa bài <b>Dragonite Thu Hoạch Táo</b> đầy đủ từ đầu đến cuối — <b>không đụng tới bài cũ của bạn</b>. Cây bên trái giúp bạn chuyển bài, tạo thư mục và sắp xếp thứ tự.',
      tip: '<b>Bắt đầu theo 3 chặng:</b> Soạn đề → Test & Lời giải → Cài đặt & Xuất PDF.',
      beforeEnter: ensureSampleProblemLoaded,
    },
    {
      chapter: 0,
      selector: '.poke-topbar',
      title: 'Thanh công cụ trên cùng',
      pokeId: 25,
      pokeName: 'Pikachu',
      color: '#D97706',
      desc: 'Các nút dùng thường xuyên nhất: <b>Nhập đề</b> (Text/JSON), <b>Lưu .json</b> (sao lưu toàn bộ thư mục), <b>In & xuất</b> (In gộp / Tổng quan tự do), <b>Tour</b>, <b>Sáng/Tối</b> và <b>Xuất PDF bài này</b>.',
      tip: '<b>An toàn:</b> Huy hiệu “Đã lưu tự động” luôn ghi tạm bài làm vào trình duyệt.',
    },
    {
      chapter: 0,
      navTab: 'import',
      selector: '#impModeAi',
      title: 'Pokédex AI Studio (Gemini)',
      pokeId: 479,
      pokeName: 'Rotom',
      color: '#EF4444',
      desc: 'Gửi cùng lúc <b>chat, ảnh chụp (Ctrl+V), PDF hoặc DOCX</b>. AI tự chuẩn hóa thành bài thi đúng cấu trúc JSON, công thức KaTeX và test mẫu. Có đủ 3 chế độ nơi đặt bài: <b>Tự động thay thế</b>, <b>Thêm bài mới</b>, <b>Tạo thư mục mới</b>.',
      tip: '<b>Gọn màn hình:</b> Bấm vào thẻ trả lời của Pokémon để thu gọn/mở bảng xem trước.',
      beforeEnter: () => {
        clickTab('import');
        if (window.__aiStudioBridge && window.__aiStudioBridge.setImportMode) {
          window.__aiStudioBridge.setImportMode('ai');
        }
      },
    },
    {
      chapter: 0,
      navTab: 'meta',
      selector: '#f-title',
      title: 'Meta — Tiêu đề, Mã bài & Giới hạn',
      pokeId: 133,
      pokeName: 'Eevee',
      color: '#B45309',
      desc: 'Ô <b>Tiêu đề bài tập</b> đồng bộ ngay sang tên tab ở sidebar và tiêu đề lớn trên tờ A4. Bên dưới còn có <b>Tên file</b> (`APPLE.*`), <b>Mã bài</b> (`DRG01`), <b>Thời gian</b>, <b>Bộ nhớ</b> và <b>Logo đầu đề</b>.',
      tip: '<b>Thử trực tiếp:</b> Bấm nút bên dưới để xem tờ đề đổi tiêu đề tức thì!',
      demo: {
        label: '⚡ Thử đổi tiêu đề bài mẫu',
        onClick: () => {
          const el = document.getElementById('f-title');
          if (!el) return;
          const next = el.value.includes('Dragonite')
            ? 'Pikachu Săn Táo Vàng'
            : 'Dragonite Thu Hoạch Táo';
          fireInput('f-title', next);
        },
      },
      beforeEnter: () => clickTab('meta'),
    },
    {
      chapter: 0,
      navTab: 'body',
      selector: '#f-desc',
      title: 'Nội dung — Mô tả, Yêu cầu & KaTeX',
      pokeId: 448,
      pokeName: 'Lucario',
      color: '#2563EB',
      desc: 'Viết bối cảnh bài, yêu cầu, định dạng Input/Output. Hỗ trợ đầy đủ <b>$công thức$</b> (KaTeX), <b>**đậm**</b>, <b>==tô nền==</b>, danh sách <code>[ul]</code>, bảng <code>[table]</code> và dán ảnh trực tiếp (Ctrl+V).',
      tip: '<b>Chuẩn đề thi:</b> Nên để miền giá trị biến ở tab Constraints thay vì nhét trong ngoặc ở Input.',
      beforeEnter: () => clickTab('body'),
    },

    // ---------- CHẶNG 2: TEST, RÀNG BUỘC & LỜI GIẢI ----------
    {
      chapter: 1,
      navTab: 'io',
      selector: '#ioList',
      title: 'IO — Test mẫu & Giải thích cột 3',
      pokeId: 7,
      pokeName: 'Squirtle',
      color: '#0284C7',
      desc: 'Bài mẫu đã có sẵn <b>2 test</b>. Bạn có thể chuyển qua lại giữa các test bằng thanh số phía trên, sắp xếp thứ tự ▲▼, và bật tuỳ chọn <b>Đặt giải thích vào cột thứ 3</b> cho bảng test mẫu.',
      tip: '<b>Mẹo:</b> Dữ liệu có dấu <code>#</code> (bảng mê cung) đều hiển thị chuẩn từng dòng.',
      beforeEnter: () => clickTab('io'),
    },
    {
      chapter: 1,
      navTab: 'sub',
      selector: '#f-gcons',
      title: 'Constraints — Ràng buộc chung',
      pokeId: 1,
      pokeName: 'Bulbasaur',
      color: '#059669',
      desc: 'Mỗi dòng là <b>một gạch đầu dòng ràng buộc chung</b> áp dụng cho cả bài (vd: <code>$1 \\le k \\le n \\le 10^5$</code>). Subtask ở bên dưới chỉ ghi điều kiện thu hẹp thêm, không lặp lại phần này.',
      tip: '<b>Gọn rõ:</b> Bản in màu sẽ đóng khung nổi bật; bản thuần văn bản tự thêm chấm tròn gọn gàng.',
      beforeEnter: () => clickTab('sub'),
    },
    {
      chapter: 1,
      navTab: 'sub',
      selector: '#subList',
      title: 'Subtask & Bảng chấm điểm (Scoring)',
      pokeId: 143,
      pokeName: 'Snorlax',
      color: '#0D9488',
      desc: 'Khai báo các subtask tăng dần độ khó (40 điểm, 60 điểm…). Bài mẫu còn bật sẵn <b>Bảng chấm điểm</b> minh họa quy tắc <i>“chỉ tính điểm khi đúng toàn bộ test của subtask”</i>.',
      tip: '<b>Logic AI thông minh:</b> AI Studio chỉ tự tạo bảng Scoring khi đề thực sự có checker hoặc quy tắc chấm riêng.',
      beforeEnter: () => clickTab('sub'),
    },
    {
      chapter: 1,
      navTab: 'solution',
      selector: '#formPanel [data-panel="solution"]',
      title: 'Ghi chú (Hiện cho thí sinh)',
      pokeId: 175,
      pokeName: 'Togepi',
      color: '#7C3AED',
      desc: 'Ô này dùng cho lưu ý ngắn in ngay <b>dưới đề bài</b> cho thí sinh đọc (khác hoàn toàn với <b>Lời giải</b> ở tab kế bên vốn là đáp án có thể ẩn khi phát đề).',
      tip: '<b>Gợi ý:</b> Dùng để nhắc tràn số, thứ tự in, hoặc giải thích ký hiệu đặc biệt.',
      beforeEnter: () => clickTab('solution'),
    },
    {
      chapter: 1,
      navTab: 'solx',
      selector: '#formPanel [data-panel="solx"]',
      title: 'Lời giải — Nhận xét, Subtask & Code C++',
      pokeId: 94,
      pokeName: 'Gengar',
      color: '#6D28D9',
      desc: 'Bài mẫu đã kèm sẵn <b>Nhận xét chung</b>, phân tích <b>Subtask 2 (Cửa sổ trượt)</b> và khối <b>Code C++ có tô màu</b>. Bạn có thể chèn xen kẽ ý giải thích & code, hoặc dán nhanh cả lời giải bằng <code>###</code>.',
      tip: '<b>Xem thử ngay:</b> Bấm nút ở bước Xem trước để xem riêng phần Đáp án / Lời giải.',
      beforeEnter: () => clickTab('solx'),
    },

    // ---------- CHẶNG 3: CÀI ĐẶT, TỔNG QUAN & XUẤT PDF ----------
    {
      chapter: 2,
      navTab: 'watermark',
      selector: '#f-watermark-opacity',
      title: 'Setting — Watermark & Độ mờ',
      pokeId: 65,
      pokeName: 'Alakazam',
      color: '#0EA5E9',
      desc: 'Chèn <b>chữ mờ (DEMO, DRAFT…)</b> hoặc <b>logo mờ</b> giữa trang A4, có tuỳ chọn bỏ trang đầu khi in. Kéo thanh <b>Opacity</b> để điều chỉnh độ đậm nhạt trực tiếp trên tờ đề.',
      tip: '<b>Thử trực tiếp:</b> Bấm nút bên dưới để thấy chữ “DEMO” đậm lên / mờ xuống!',
      demo: {
        label: '👻 Thử đổi độ mờ Watermark',
        onClick: () => {
          const el = document.getElementById('f-watermark-opacity');
          if (!el) return;
          const next = Number(el.value) > 20 ? '12' : '38';
          fireInput('f-watermark-opacity', next);
        },
      },
      beforeEnter: () => clickTab('watermark'),
    },
    {
      chapter: 2,
      navTab: 'watermark',
      selector: '.sn-wrap[data-for="watermark"]',
      title: 'Setting — Các nhóm cài đặt in',
      pokeId: 131,
      pokeName: 'Lapras',
      color: '#0284C7',
      desc: 'Thanh nút nhỏ gọn chia rõ từng nhóm cài đặt: <b>Đầu đề thi</b>, <b>Trang tổng quan</b>, <b>Trang bìa & Cốt truyện</b>, <b>Đánh số trang</b>, <b>Font chữ</b> và <b>Lề / tỷ lệ in</b>.',
      tip: '<b>Thiết kế gọn:</b> Chỉ mục đang chọn mở rộng hiện chữ; các mục khác thu về icon.',
      beforeEnter: () => clickSettingSub(1),
    },
    {
      chapter: 2,
      selector: '#v2PrintDropdown',
      title: 'Tiêu đề đầu đề & Tổng quan tự do',
      pokeId: 282,
      pokeName: 'Gardevoir',
      color: '#0D9488',
      desc: 'Trong menu <b>In & xuất</b> có đủ: <b>In gộp cả đề</b> (kèm tiêu đề đầu đề thi 1 lần ở trang đầu), <b>In đề thuần văn bản</b>, <b>Xuất PDF đáp án</b> và <b>Tổng quan tự do</b> (tự nhập bảng tên bài, mã <code>.INP/.OUT</code>, thời gian, điểm).',
      tip: '<b>Mẹo:</b> Sau khi chỉnh lề / đánh số trang, toàn bộ trang in gộp sẽ tự đồng bộ theo.',
    },
    {
      chapter: 2,
      selector: '.v2-prevbar',
      title: 'Thanh xem trước & In / Xuất PDF',
      pokeId: 151,
      pokeName: 'Mew',
      color: '#EC4899',
      desc: 'Chỉ 1 hàng thoáng đẹp: đổi nhanh giữa <b>Bản màu</b> / <b>Thuần văn bản</b>, xem riêng <b>Đề / Lời giải / Đề + LG</b>, theo dõi số trang A4 và bấm <b>In / Xuất ▾</b> để xuất PDF.',
      tip: '<b>Thử trực tiếp:</b> Đổi qua lại giữa đề màu & đề giấy thuần văn bản ngay!',
      demo: {
        label: '🔄 Thử đổi Bản màu / Thuần văn bản',
        onClick: () => {
          const isPlain = document.body.classList.contains('v2-plain-view');
          const sel = isPlain ? '#v2ModeSeg [data-m="color"]' : '#v2ModeSeg [data-m="plain"]';
          const btn = document.querySelector(sel);
          if (btn) btn.click();
        },
      },
    },
    {
      chapter: 2,
      selector: '#v2FloatDock',
      title: 'Zoom nổi & Đường ngắt trang',
      pokeId: 700,
      pokeName: 'Sylveon',
      color: '#DB2777',
      desc: 'Thanh pill ở đáy màn hình cho phép <b>Zoom − / +</b> đồng bộ cả bản màu, thuần văn bản lẫn lời giải; bấm số <b>%</b> để về vừa khung, và bật/tắt <b>đường ngắt trang A4</b>.',
      tip: '<b>Thử trực tiếp:</b> Nhấn nút bên dưới để thu nhỏ / phóng to tờ xem trước!',
      demo: {
        label: '🔍 Thử thu nhỏ 75% / 100%',
        onClick: () => {
          const cur = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--pv-zoom')) || 1;
          const next = cur > 0.85 ? 0.75 : 1;
          document.documentElement.style.setProperty('--pv-zoom', String(next));
          const lbl = document.getElementById('v2ZoomVal');
          if (lbl) lbl.textContent = `${Math.round(next * 100)}%`;
        },
      },
    },
    {
      chapter: 2,
      selector: '#aisFab',
      title: 'Hoàn tất! Nút Pokéball AI nhanh',
      pokeId: 6,
      pokeName: 'Charizard',
      color: '#EA580C',
      desc: 'Nút <b>Pokéball</b> ở góc dưới phải mở nhanh cửa sổ <b>Drawer AI Studio</b> rộng rãi từ bất kỳ tab nào. Bạn đã sẵn sàng làm chủ toàn bộ trình soạn đề thi cùng đội Pokémon AI! 🎉',
      tip: '<b>Gợi ý:</b> Thư mục mẫu <b>“Đề Mẫu Hướng Dẫn”</b> vẫn nằm ở sidebar trái để bạn thử nghịch tiếp hoặc xoá tuỳ ý.',
    },
  ];

  let root = null;
  let spotlight = null;
  let fallbackBg = null;
  let card = null;
  let idx = 0;
  let active = false;

  function ensureDOM() {
    if (root) return;
    root = document.createElement('div');
    root.id = 'pokeTourRoot';
    root.className = 'pt-root hidden no-print';
    root.setAttribute('role', 'dialog');
    root.setAttribute('aria-modal', 'true');
    root.setAttribute('aria-label', 'Hướng dẫn từng bước');

    fallbackBg = document.createElement('div');
    fallbackBg.className = 'pt-fallback-bg hidden';

    spotlight = document.createElement('div');
    spotlight.className = 'pt-spotlight';

    card = document.createElement('div');
    card.className = 'pt-card';

    root.appendChild(fallbackBg);
    root.appendChild(spotlight);
    root.appendChild(card);
    document.body.appendChild(root);

    window.addEventListener('resize', () => {
      if (active) positionCurrent(false);
    });
    window.addEventListener('scroll', () => {
      if (active) positionCurrent(false);
    }, true);
    document.addEventListener('keydown', (e) => {
      if (!active) return;
      if (e.key === 'Escape') { e.preventDefault(); stop(); }
      else if (e.key === 'ArrowRight') { e.preventDefault(); goTo(idx + 1); }
      else if (e.key === 'ArrowLeft') { e.preventDefault(); goTo(idx - 1); }
    });
  }

  function findTarget(sel) {
    const el = document.querySelector(sel);
    if (!el) return null;
    const r = el.getBoundingClientRect();
    if (r.width < 4 || r.height < 4) return null;
    return el;
  }

  function placeCard(targetRect) {
    const cw = Math.min(395, window.innerWidth - 28);
    const ch = card.offsetHeight || 290;
    const pad = 16;

    if (!targetRect) {
      card.style.left = `${Math.max(14, (window.innerWidth - cw) / 2)}px`;
      card.style.top = `${Math.max(14, (window.innerHeight - ch) / 2)}px`;
      return;
    }

    const candidates = [
      { x: targetRect.right + pad, y: targetRect.top + (targetRect.height - ch) / 2, fits: targetRect.right + pad + cw <= window.innerWidth - 12 },
      { x: targetRect.left - pad - cw, y: targetRect.top + (targetRect.height - ch) / 2, fits: targetRect.left - pad - cw >= 12 },
      { x: targetRect.left + (targetRect.width - cw) / 2, y: targetRect.bottom + pad, fits: targetRect.bottom + pad + ch <= window.innerHeight - 12 },
      { x: targetRect.left + (targetRect.width - cw) / 2, y: targetRect.top - pad - ch, fits: targetRect.top - pad - ch >= 12 },
    ];

    const pick = candidates.find((c) => c.fits) || candidates[2];
    const left = Math.min(Math.max(12, pick.x), window.innerWidth - cw - 12);
    const top = Math.min(Math.max(12, pick.y), window.innerHeight - ch - 12);
    card.style.left = `${Math.round(left)}px`;
    card.style.top = `${Math.round(top)}px`;
  }

  function positionCurrent(allowScroll) {
    const step = STEPS[idx];
    const el = findTarget(step.selector);

    if (!el) {
      spotlight.classList.add('hidden');
      fallbackBg.classList.remove('hidden');
      placeCard(null);
      return;
    }

    if (allowScroll) {
      const r0 = el.getBoundingClientRect();
      const outOfView = r0.top < 10 || r0.bottom > window.innerHeight - 10;
      if (outOfView && el.scrollIntoView) {
        el.scrollIntoView({ behavior: 'smooth', block: 'center', inline: 'nearest' });
      }
    }

    const r = el.getBoundingClientRect();
    const pad = 6;
    const top = Math.max(4, r.top - pad);
    const left = Math.max(4, r.left - pad);
    const width = Math.min(window.innerWidth - left - 4, r.width + pad * 2);
    const height = Math.min(window.innerHeight - top - 4, r.height + pad * 2);

    fallbackBg.classList.add('hidden');
    spotlight.classList.remove('hidden');
    spotlight.style.setProperty('--pt-c', step.color);
    spotlight.style.top = `${Math.round(top)}px`;
    spotlight.style.left = `${Math.round(left)}px`;
    spotlight.style.width = `${Math.round(width)}px`;
    spotlight.style.height = `${Math.round(height)}px`;

    placeCard({ top, left, right: left + width, bottom: top + height, width, height });
  }

  function renderStep() {
    const step = STEPS[idx];
    const isLast = idx === STEPS.length - 1;
    const pct = Math.round(((idx + 1) / STEPS.length) * 100);

    card.style.setProperty('--pt-c', step.color);
    card.innerHTML = `
      <div class="pt-chapters">
        ${CHAPTERS.map((ch) => `<button type="button" class="pt-chap ${step.chapter === ch.id ? 'on' : ''}" data-pt-ch="${ch.startIdx}">${ch.label}</button>`).join('')}
      </div>
      <div class="pt-body">
        <div class="pt-head">
          <div class="pt-sprite" title="${step.pokeName}">
            <img src="${sprite(step.pokeId)}" alt="${step.pokeName}" onerror="this.style.display='none'">
          </div>
          <div class="pt-meta">
            <div class="pt-step-badge">Bước ${idx + 1} / ${STEPS.length} · ${step.pokeName}</div>
            <h3 class="pt-title">${step.title}</h3>
          </div>
          <button type="button" class="pt-close" id="ptClose" title="Đóng hướng dẫn (Esc)" aria-label="Đóng">✕</button>
        </div>
        <p class="pt-desc">${step.desc}</p>
        <div class="pt-tip"><span>💡</span><span>${step.tip}</span></div>
        ${step.demo ? `<div class="pt-demo-row"><button type="button" class="pt-demo-btn" id="ptDemoBtn">${step.demo.label}</button></div>` : ''}
        <div class="pt-dots">
          ${STEPS.map((_, i) => `<button type="button" class="pt-dot ${i === idx ? 'on' : ''}" data-pt-i="${i}" aria-label="Bước ${i + 1}"></button>`).join('')}
        </div>
        <div class="pt-kbd-hint">Dùng phím <kbd>←</kbd> <kbd>→</kbd> để chuyển bước · <kbd>Esc</kbd> để thoát</div>
      </div>
      <div class="pt-progress"><div class="pt-progress-fill" style="width:${pct}%"></div></div>
      <div class="pt-foot">
        <a class="pt-link" href="/huong-dan" target="_blank" rel="noopener">📖 Cẩm nang đầy đủ</a>
        <div class="pt-nav">
          <button type="button" class="pt-btn" id="ptPrev" ${idx === 0 ? 'disabled' : ''}>← Trước</button>
          <button type="button" class="pt-btn pri" id="ptNext">${isLast ? 'Hoàn tất ✓' : 'Tiếp →'}</button>
        </div>
      </div>
    `;

    card.querySelector('#ptClose').onclick = stop;
    card.querySelector('#ptPrev').onclick = () => goTo(idx - 1);
    card.querySelector('#ptNext').onclick = () => (isLast ? stop() : goTo(idx + 1));
    card.querySelectorAll('[data-pt-i]').forEach((btn) => {
      btn.onclick = () => goTo(Number(btn.dataset.ptI));
    });
    card.querySelectorAll('[data-pt-ch]').forEach((btn) => {
      btn.onclick = () => goTo(Number(btn.dataset.ptCh));
    });
    const demoBtn = card.querySelector('#ptDemoBtn');
    if (demoBtn && step.demo && typeof step.demo.onClick === 'function') {
      demoBtn.onclick = () => {
        step.demo.onClick();
        setTimeout(() => positionCurrent(false), 120);
      };
    }
  }

  function clearNavGlow() {
    document.querySelectorAll('#formPanel .poke-tab.pt-nav-glow').forEach((el) => {
      el.classList.remove('pt-nav-glow');
      el.style.removeProperty('--pt-nav-c');
    });
  }

  function applyNavGlow(step) {
    clearNavGlow();
    if (!step || !step.navTab) return;
    const tabEl = document.querySelector(`#formPanel .section-tab[data-tab="${step.navTab}"]`);
    if (tabEl) {
      tabEl.style.setProperty('--pt-nav-c', step.color || '#2563EB');
      tabEl.classList.add('pt-nav-glow');
      if (tabEl.scrollIntoView) {
        tabEl.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' });
      }
    }
  }

  function goTo(nextIdx) {
    if (nextIdx >= STEPS.length) {
      try { localStorage.setItem(TOUR_STATE_KEY, 'done'); } catch { /* ignore */ }
      stop();
      return;
    }
    idx = Math.max(0, Math.min(nextIdx, STEPS.length - 1));
    const step = STEPS[idx];
    if (typeof step.beforeEnter === 'function') {
      try { step.beforeEnter(); } catch { /* ignore */ }
    }
    applyNavGlow(step);
    renderStep();
    requestAnimationFrame(() => {
      positionCurrent(true);
      setTimeout(() => positionCurrent(false), 260);
    });
  }

  function start(startIdx) {
    ensureDOM();
    active = true;
    root.classList.remove('hidden');
    goTo(typeof startIdx === 'number' ? startIdx : 0);
  }

  function stop() {
    clearNavGlow();
    if (!root) return;
    active = false;
    root.classList.add('hidden');
  }

  window.__pokeTour = { start, stop, goTo };

  function mountTopbarTourButton() {
    if (document.getElementById('btnStartTour')) return;
    const anchor = document.getElementById('btnThemeToggle') || document.getElementById('togglePanel') || document.getElementById('btnPrint');
    if (!anchor || !anchor.parentElement) return;

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.id = 'btnStartTour';
    btn.className = 'chip-btn pt-top-btn';
    btn.title = 'Mở hướng dẫn từng bước bằng bài mẫu';
    btn.setAttribute('aria-label', 'Hướng dẫn Tour');
    btn.innerHTML =
      '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      '<circle cx="12" cy="12" r="9"></circle>' +
      '<path d="M9.5 9a2.5 2.5 0 0 1 4.9.8c0 1.7-2.4 2.1-2.4 3.4"></path>' +
      '<circle cx="12" cy="16.8" r=".7" fill="currentColor" stroke="none"></circle>' +
      '</svg>' +
      '<span>Tour</span>';
    btn.addEventListener('click', () => start(0));
    anchor.parentElement.insertBefore(btn, anchor);
  }

  function wireHelpTrigger() {
    mountTopbarTourButton();
    setTimeout(mountTopbarTourButton, 250);

    const helpLink = document.querySelector('#navSidebar a[href="/huong-dan"]');
    if (helpLink && !helpLink.dataset.tourWired) {
      helpLink.dataset.tourWired = '1';
      helpLink.setAttribute('title', 'Hướng dẫn từng bước bằng bài toán mẫu');
      helpLink.addEventListener('click', (e) => {
        e.preventDefault();
        start(0);
      });
    }
    if (new URLSearchParams(window.location.search).get('tour') === '1') {
      setTimeout(() => start(0), 500);
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', wireHelpTrigger);
  } else {
    wireHelpTrigger();
  }
})();
