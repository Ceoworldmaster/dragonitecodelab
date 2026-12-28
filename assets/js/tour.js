/* =====================================================================
 * Interactive Sci-Fi × Pokédex Spotlight Tour (v4 — Full Suite)
 * - Auto-loads a complete sample PokéLab Studio problem (WITH Tags,
 *   Difficulty & Algorithm!) into its own dedicated folder — never
 *   touches user data.
 * - 4 logical chapters · 20 accurate steps covering EVERY feature:
 *   Tags/Algo, AI Studio (Dark Mode synced), Settings Hub, Render Status,
 *   Sinh test, Stress Test Arena, Custom Checker, Verify Samples,
 *   1-Click 3-Folder ZIP (PDF 80% + Plain PDF + DOCX + 3-Lang Code),
 *   QR Pokelabstudiothanks, Donate, Galaxy Neon FX, Preview & Print.
 * - Exposes window.__pokeTour = { start, stop, goTo, version, stepCount }.
 * ===================================================================== */
(function () {
  'use strict';

  const sprite = (id) => `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/${id}.png`;
  const DEMO_FOLDER_NAME = 'Đề Mẫu Hướng Dẫn';
  const TOUR_STATE_KEY = 'printpdf_tour_progress_v4';
  let demoCreated = false;

  const CHAPTERS = [
    { id: 0, label: '1. Soạn & Tag', startIdx: 0 },
    { id: 1, label: '2. Test & Giải', startIdx: 6 },
    { id: 2, label: '3. Cài đặt', startIdx: 11 },
    { id: 3, label: '4. Xuất & Ích', startIdx: 14 },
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

  function clickSettingCat(index) {
    clickTab('watermark');
    const btns = document.querySelectorAll('.pk-cat');
    if (btns && btns[index]) {
      btns[index].click();
      return;
    }
    const oldBtns = document.querySelectorAll('.sn-wrap[data-for="watermark"] .sn-btn');
    if (oldBtns && oldBtns[index]) oldBtns[index].click();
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
        'f-org': 'PokéLab Studio',
        'f-org-sub': 'Created with love by Ceoworldmaster',
        'f-title': 'Pikachu Sạc Năng Lượng Phòng Lab',
        'f-file': 'POKELAB.*',
        'f-code': 'PKL01',
        'f-time': '1 giây / test',
        'f-mem': '256 MB',
      },
      metaTags: {
        difficulty: 'medium',
        tags: ['Two Pointers', 'Sliding Window', 'Prefix Sum'],
        algo: 'Cửa sổ trượt (Sliding Window) — O(n)',
        showInColor: false,
        showInPlain: false,
        showInSol: true,
      },
      body: {
        'f-desc-img': '',
        'f-desc-img-size': '250',
        'f-desc':
          'Trong phòng thí nghiệm của **PokéLab Studio** có $n$ trạm sạc xếp thành một hàng, trạm thứ $i$ tích sẵn $a_i$ đơn vị năng lượng.\n\nPikachu muốn chọn ra **một đoạn liên tiếp** tối đa $k$ trạm để nạp sao cho ==tổng năng lượng là lớn nhất==.',
        'f-requirement': 'Tính tổng năng lượng lớn nhất mà Pikachu có thể thu hoạch được.',
        'f-input-req':
          'Dòng đầu chứa hai số nguyên $n, k$.\nDòng thứ hai chứa $n$ số nguyên $a_1, a_2, \\dots, a_n$.',
        'f-output-req': 'In ra một số nguyên duy nhất là tổng năng lượng lớn nhất.',
        'f-gcons': '$1 \\le k \\le n \\le 10^5$\n$0 \\le a_i \\le 10^4$',
      },
      note: {
        'f-note': 'Đoạn được chọn phải gồm các trạm **liên tiếp** nhau. Chú ý tràn số nếu dùng số lớn.',
      },
      wm: {
        'f-watermark-text': 'POKELAB',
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
        head: 'Bài 1: Pikachu Sạc Năng Lượng Phòng Lab',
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
        [{ name: 'Pikachu Sạc Năng Lượng Phòng Lab', state: buildSampleProblemState() }],
        DEMO_FOLDER_NAME,
      );
      demoCreated = true;
    } catch {
      // ignore if app state isn't ready
    }
  }

  const STEPS = [
    // ---------- CHẶNG 1: SOẠN ĐỀ & TAG ----------
    {
      chapter: 0,
      selector: '#navSidebar',
      title: 'Tự động nạp đề mẫu PokéLab Studio!',
      pokeId: 25,
      pokeName: 'Pikachu',
      color: '#EA580C',
      desc: 'Tour đã tạo riêng thư mục <b>“Đề Mẫu Hướng Dẫn”</b> chứa bài <b>Pikachu Sạc Năng Lượng Phòng Lab</b> (mã <code>PKL01</code>) kèm sẵn <b>Độ khó, Tag dạng bài, Thuật toán, Test mẫu & Lời giải C++</b> — <b>không đụng tới bài cũ của bạn</b>.',
      tip: 'Thanh lọc nhanh phía trên danh sách bài giúp lọc tức thì theo <b>Độ khó</b> hoặc <b>Tag</b>!',
      beforeEnter: ensureSampleProblemLoaded,
    },
    {
      chapter: 0,
      selector: 'header.poke-topbar',
      title: 'Topbar · Render RAM · Dark Mode mặc định',
      pokeId: 149,
      pokeName: 'Dragonite',
      color: '#D97706',
      desc: 'Theo dõi máy chủ <b>Render Online / Offline</b> (tự đánh thức khi bấm), mở nhanh <b>Tìm lệnh (Ctrl+K)</b>, <b>Sinh test</b>, <b>Stress Test</b>, menu <b>Tiện ích</b> và nút đổi <b>Dark / Light Mode</b>.',
      tip: 'Web giờ mở sẵn <b>Dark Mode</b> làm giao diện chính kèm nền <b>Galaxy Neon 5 hệ Pokémon</b> tự chuyển màu mượt mà!',
    },
    {
      chapter: 0,
      navTab: 'import',
      selector: '#impModeAi',
      fallbackSelector: '#formPanel [data-panel="import"]',
      title: 'Pokédex AI Studio (Gemini)',
      pokeId: 479,
      pokeName: 'Rotom',
      color: '#EF4444',
      desc: 'Gửi cùng lúc <b>chat, ảnh chụp (Ctrl+V), PDF hoặc DOCX</b>. AI tự chuẩn hóa thành JSON bài thi, công thức KaTeX và test mẫu. Cả 3 tab <b>Xem trước bài · JSON · So sánh</b> đều đồng bộ chuẩn <b>Dark Mode</b>.',
      tip: 'Có đủ 3 chế độ nơi đặt bài: <b>Tự động thay thế</b>, <b>Thêm bài mới</b> và <b>Tạo thư mục mới</b>.',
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
      title: 'Meta — Tiêu đề, Mã bài PKL01 & Giới hạn',
      pokeId: 133,
      pokeName: 'Eevee',
      color: '#B45309',
      desc: 'Ô <b>Tiêu đề bài tập</b> đồng bộ ngay sang sidebar và tờ A4. Bên dưới còn có <b>Tên file</b> (<code>POKELAB.*</code>), <b>Ký hiệu bài</b> (đặt tên cho cả thư mục khi xuất gói <code>.zip</code>), <b>Thời gian</b> và <b>Bộ nhớ</b>.',
      tip: 'Nhấn nút bên dưới để xem tiêu đề trên tờ đề A4 thay đổi theo thời gian thực!',
      demo: {
        icon: 'fa-solid fa-bolt',
        label: 'Thử đổi tiêu đề bài mẫu',
        onClick: () => {
          const el = document.getElementById('f-title');
          if (!el) return;
          fireInput('f-title', el.value.includes('Pikachu') ? 'Dragonite Giao Hàng Siêu Tốc' : 'Pikachu Sạc Năng Lượng Phòng Lab');
        },
      },
      beforeEnter: () => clickTab('meta'),
    },
    {
      chapter: 0,
      navTab: 'meta',
      selector: '#ptTagsCard',
      fallbackSelector: '#formPanel [data-panel="meta"]',
      title: 'MỚI! Tag, Độ khó & Thuật toán',
      pokeId: 376,
      pokeName: 'Metagross',
      color: '#0EA5E9',
      desc: 'Gắn <b>Độ khó</b> (Dễ → HSG QG), chọn nhanh từ <b>24 tag dạng bài</b> (DP, Graph, Two Pointers…) hoặc tự tạo tag riêng, và ghi chú <b>Thuật toán / Ý tưởng</b>. Tự đồng bộ sang <b>Sidebar, Lưới Canva, Markdown & Link chia sẻ</b>!',
      tip: 'Mặc định <b>ẩn trên đề thi</b> để không lộ đáp án — bạn có thể bật hiện độc lập cho Đề màu, Thuần VB và Lời giải.',
      demo: {
        icon: 'fa-solid fa-tags',
        label: 'Thử bật/tắt hiện Tag trên tờ đề A4',
        onClick: () => {
          const cb = document.getElementById('ptgShowColor');
          if (cb) cb.click();
        },
      },
      beforeEnter: () => {
        clickTab('meta');
        const card = document.getElementById('ptTagsCard');
        if (card) card.scrollIntoView({ behavior: 'smooth', block: 'center' });
      },
    },
    {
      chapter: 0,
      navTab: 'body',
      selector: '#f-desc',
      title: 'Nội dung — Mô tả, Yêu cầu & KaTeX',
      pokeId: 448,
      pokeName: 'Lucario',
      color: '#2563EB',
      desc: 'Soạn bối cảnh bài, yêu cầu, định dạng Input/Output. Hỗ trợ đầy đủ <b>$công thức$</b> (KaTeX), <b>**đậm**</b>, <b>==tô nền==</b>, danh sách, bảng và dán ảnh trực tiếp bằng <b>Ctrl+V</b>.',
      tip: 'Dải nút nhảy nhanh phía trên giúp cuộn ngay tới <b>Mô tả · Yêu cầu · Input · Output</b>.',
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
      desc: 'Bài mẫu có sẵn <b>2 test</b>. Dễ dàng thêm/xoá, sắp xếp thứ tự ▲▼, và bật tuỳ chọn <b>Đặt giải thích vào cột thứ 3</b> cho bảng ví dụ chuẩn thi.',
      tip: 'Mọi ký tự đặc biệt như dấu <code>#</code> (mê cung / bản đồ) đều giữ nguyên từng dòng.',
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
      desc: 'Mỗi dòng là một gạch đầu dòng ràng buộc chung cho cả bài (vd: <code>$1 \\le k \\le n \\le 10^5$</code>). Subtask bên dưới chỉ ghi điều kiện thu hẹp thêm.',
      tip: 'Bản màu đóng khung nổi bật; bản thuần văn bản tự định dạng chấm tròn gọn gàng.',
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
      desc: 'Khai báo từng subtask kèm điểm (40đ, 60đ…). Có thể bật <b>Bảng chấm điểm</b> riêng cho bài có quy tắc checker đặc biệt hoặc cộng dồn điểm.',
      tip: 'Dùng nút <b>Kiểm lỗi đề</b> trong menu Tiện ích để tự phát hiện tổng điểm khác 100!',
      beforeEnter: () => clickTab('sub'),
    },
    {
      chapter: 1,
      navTab: 'solution',
      selector: '#formPanel [data-panel="solution"]',
      title: 'Ghi chú (In cho thí sinh)',
      pokeId: 175,
      pokeName: 'Togepi',
      color: '#7C3AED',
      desc: 'Dùng cho lưu ý ngắn in ngay <b>dưới đề bài</b> cho thí sinh (nhắc tràn số, thứ tự in, giải thích ký hiệu) — tách biệt hoàn toàn với tab Lời giải.',
      tip: 'Rất hữu ích khi muốn ghi nhắc nhở nhỏ mà không làm rối phần Yêu cầu.',
      beforeEnter: () => clickTab('solution'),
    },
    {
      chapter: 1,
      navTab: 'solx',
      selector: '#formPanel [data-panel="solx"]',
      title: 'Lời giải — Cửa sổ riêng & Code C++',
      pokeId: 94,
      pokeName: 'Gengar',
      color: '#6D28D9',
      desc: 'Bài mẫu có sẵn <b>Nhận xét chung</b>, phân tích <b>Subtask 2</b> và <b>Code C++ tô màu</b>. Hỗ trợ mở <b>cửa sổ soạn thảo riêng</b> cực rộng để gõ lời giải thoải mái.',
      tip: 'Khi in chế độ <b>Lời giải</b>, Tag & Thuật toán sẽ tự hiển thị gọn đẹp (có thể tắt nếu muốn).',
      beforeEnter: () => clickTab('solx'),
    },

    // ---------- CHẶNG 3: CÀI ĐẶT ----------
    {
      chapter: 2,
      navTab: 'watermark',
      selector: '.pk-cat-bar, .pk-hub-hero',
      fallbackSelector: '#formPanel [data-panel="watermark"]',
      title: 'Settings Hub 6 danh mục & Presets',
      pokeId: 131,
      pokeName: 'Lapras',
      color: '#0284C7',
      desc: 'Cài đặt được gom khoa học thành <b>6 danh mục</b> kèm bộ đếm, ô tìm kiếm nhanh (phím <code>/</code>) và <b>Preset 1-click</b>: <i>Chuẩn thi HSG</i>, <i>Tiết kiệm giấy</i>, <i>CLB Pokédex</i>.',
      tip: 'Mọi thiết lập phông chữ, lề in, trang bìa, đầu đề & đuôi đề đều được giữ nguyên khi <b>Chia sẻ link</b>!',
      beforeEnter: () => clickTab('watermark'),
    },
    {
      chapter: 2,
      navTab: 'watermark',
      selector: '#f-watermark-opacity',
      fallbackSelector: '#formPanel [data-panel="watermark"]',
      title: 'Watermark & Độ mờ thời gian thực',
      pokeId: 65,
      pokeName: 'Alakazam',
      color: '#6366F1',
      desc: 'Chèn chữ mờ (<code>DEMO</code>, <code>DRAFT</code>…) hoặc ảnh logo mờ giữa trang A4, kèm tuỳ chọn bỏ qua trang đầu tiên khi in.',
      tip: 'Nhấn nút bên dưới để thấy chữ mờ “DEMO” đậm / nhạt ngay trên tờ xem trước!',
      demo: {
        icon: 'fa-solid fa-droplet',
        label: 'Thử đổi độ mờ Watermark',
        onClick: () => {
          const el = document.getElementById('f-watermark-opacity');
          if (!el) return;
          fireInput('f-watermark-opacity', Number(el.value) > 20 ? '12' : '38');
        },
      },
      beforeEnter: () => clickSettingCat(4),
    },
    {
      chapter: 2,
      navTab: 'watermark',
      selector: '#efSettingsCard',
      fallbackSelector: '#formPanel [data-panel="watermark"]',
      title: 'Đuôi đề ◆ HẾT ◆ & QR PokéLab Thanks',
      pokeId: 282,
      pokeName: 'Gardevoir',
      color: '#0D9488',
      desc: 'Tự động điền <b>ngày thi</b>, <b>số trang</b>, đường kẻ <b>◆ HẾT ◆</b>, và gắn <b>Mã QR mặc định</b> trỏ về trang cảm ơn <code>pokelabstudio.vercel.app/pokelabstudiothanks</code> (có thể đổi sang link nộp bài riêng).',
      tip: 'Khi xuất PDF trong gói <code>.zip</code>, web tự nhúng ảnh QR, toàn bộ font chữ và công thức KaTeX sắc nét!',
      beforeEnter: () => {
        clickTab('watermark');
        const el = document.getElementById('efSettingsCard');
        if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      },
    },

    // ---------- CHẶNG 4: XUẤT GÓI & SIÊU TIỆN ÍCH ----------
    {
      chapter: 3,
      selector: '.v2-prevbar',
      title: 'Xem trước Bản màu 80% & Xuất Gói .ZIP',
      pokeId: 151,
      pokeName: 'Mew',
      color: '#EC4899',
      desc: 'Bản màu preview giờ hiển thị <b>tỷ lệ 80% khớp hệt khi in</b>! Bấm <b>In / Xuất ▾</b> để tải ngay <b>Gói bài thi (.zip)</b> gồm đúng 3 thư mục: <code>01_De_Thi/</code> (PDF màu + PDF thuần + Word <code>.docx</code>), <code>02_Test_Va_Cham/</code> và <code>03_Code/</code> (đủ C++ / Python / JS).',
      tip: 'Không còn modal tích chọn rườm rà — 1 bấm là tự đóng gói đầy đủ kèm thông báo tiến độ nổi!',
      demo: {
        icon: 'fa-solid fa-repeat',
        label: 'Thử đổi Bản màu / Thuần văn bản',
        onClick: () => {
          const isPlain = document.body.classList.contains('v2-plain-view');
          const btn = document.querySelector(isPlain ? '#v2ModeSeg [data-m="color"]' : '#v2ModeSeg [data-m="plain"]');
          if (btn) btn.click();
        },
      },
    },
    {
      chapter: 3,
      selector: '#btnOpenStress',
      fallbackSelector: '#btnOpenSinhtest',
      title: 'MỚI! Stress Arena & Custom Checker',
      pokeId: 448,
      pokeName: 'Lucario',
      color: '#E11D48',
      desc: 'Mở thẳng phòng <b>Stress Test</b> ngay cạnh nút Sinh test: chấm đối chiếu <b>Code chuẩn ↔ Code trâu</b> 4 cột có tô màu code, sinh tới đâu check tới đó, tự dừng khi gặp WA, đủ màu verdict (<b>AC / WA / TLE / RTE / MLE / CE</b>).',
      tip: 'Tích hợp <b>Custom Checker</b> (6 chế độ so sánh + <b>AI sinh Checker theo đề</b>) cho cả Stress Test lẫn Sinh Test!',
    },
    {
      chapter: 3,
      selector: '#ptUtilToggle',
      fallbackSelector: 'header.poke-topbar',
      title: 'Tiện ích: Lưới Canva · Trộn mã đề · Share',
      pokeId: 249,
      pokeName: 'Lugia',
      color: '#2563EB',
      desc: 'Gom trọn bộ công cụ mạnh nhất: <b>Lưới bài giống Canva</b> (kéo thả đổi thứ tự, hiện Tag!), <b>Trộn nhiều mã đề (101, 102, 103…)</b>, <b>Share link tạm (1h–6h + QR)</b>, <b>Xuất Markdown</b>, <b>Kiểm lỗi</b> và bật/tắt <b>Chuột Pokémon</b>.',
      tip: 'Link chia sẻ mở chính <b>web gốc</b> nạp sẵn đúng bài, toàn bộ setting, ảnh và Tag thuật toán!',
    },
    {
      chapter: 3,
      selector: '#v2FloatDock',
      title: 'Zoom nổi & Đường ngắt trang A4',
      pokeId: 700,
      pokeName: 'Sylveon',
      color: '#DB2777',
      desc: 'Thanh dock kính mờ ở đáy màn hình cho phép <b>Zoom − / +</b> đồng bộ mọi chế độ xem, bấm số <b>%</b> để reset và bật/tắt <b>đường ngắt trang A4</b>.',
      tip: 'Thử nhấn nút bên dưới để thu nhỏ 75% hoặc trả về 100%!',
      demo: {
        icon: 'fa-solid fa-magnifying-glass',
        label: 'Thử thu nhỏ 75% / 100%',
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
      chapter: 3,
      selector: '#pokeDonateFab',
      fallbackSelector: 'header.poke-topbar',
      title: 'Ủng hộ & Trang Cảm ơn PokéLab',
      pokeId: 384,
      pokeName: 'Rayquaza',
      color: '#F59E0B',
      desc: 'Nút <b>Ủng hộ</b> mở nhanh mã QR cố định (<code>assets/img/qr.png</code>) và không bao giờ tự bật nhắc ở các trang soạn đề / sinh test / stress.',
      tip: 'Bạn có thể mở trang <b>/pokelabstudiothanks</b> để xem màn hình cảm ơn Cyber-HUD neon đổi màu theo 5 Pokémon!',
    },
    {
      chapter: 3,
      selector: '#aisFab',
      fallbackSelector: '#btnOpenSinhtest',
      title: 'Hoàn tất! Nền Galaxy Neon & AI Studio',
      pokeId: 6,
      pokeName: 'Charizard',
      color: '#EA580C',
      desc: 'Toàn bộ web giờ có <b>nền sao băng rơi, 8 khối hình học, 3 dải chữ chạy nghiêng lệch</b> xuyên qua các khối kính mờ (45% trên trang chính, 66% trên Sinh test) cùng <b>Pokéball AI Studio</b> mở nhanh từ mọi tab!',
      tip: 'Muốn xem nền tĩnh gọn gàng hoặc khi in đề? Bật <b>Lite Mode</b> hoặc bấm In — hiệu ứng tự ẩn 100%!',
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
      if (e.key === 'Escape') { e.preventDefault(); stop(false); }
      else if (e.key === 'ArrowRight') { e.preventDefault(); goTo(idx + 1); }
      else if (e.key === 'ArrowLeft') { e.preventDefault(); goTo(idx - 1); }
      else if (e.key === 'Home') { e.preventDefault(); goTo(0); }
      else if (e.key === 'End') { e.preventDefault(); goTo(STEPS.length - 1); }
    });
  }

  function findTarget(step) {
    const selectors = [step.selector, step.fallbackSelector].filter(Boolean);
    for (const sel of selectors) {
      const candidates = document.querySelectorAll(sel);
      for (const el of candidates) {
        const st = getComputedStyle(el);
        if (st.display === 'none' || st.visibility === 'hidden' || parseFloat(st.opacity) === 0) continue;
        const r = el.getBoundingClientRect();
        if (r.width >= 6 && r.height >= 6) return el;
      }
    }
    return null;
  }

  function placeCard(targetRect) {
    const cw = Math.min(416, window.innerWidth - 24);
    const ch = card.offsetHeight || 320;
    const pad = 18;

    if (!targetRect) {
      card.style.left = `${Math.max(12, (window.innerWidth - cw) / 2)}px`;
      card.style.top = `${Math.max(12, (window.innerHeight - ch) / 2)}px`;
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
    const el = findTarget(step);

    if (!el) {
      spotlight.classList.add('hidden');
      fallbackBg.classList.remove('hidden');
      placeCard(null);
      return;
    }

    if (allowScroll) {
      const r0 = el.getBoundingClientRect();
      const outOfView = r0.top < 12 || r0.bottom > window.innerHeight - 12;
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

  function showCompletionToast() {
    const old = document.getElementById('ptDoneToast');
    if (old) old.remove();
    const t = document.createElement('div');
    t.id = 'ptDoneToast';
    t.className = 'pt-done-toast no-print';
    t.innerHTML =
      '<i class="fa-solid fa-circle-check"></i>' +
      '<span>Đã hoàn tất Tour v4 (20 bước)! Bạn có thể mở lại bất cứ lúc nào từ nút <b>Tour</b> hoặc trang <b>Hướng dẫn</b>.</span>';
    document.body.appendChild(t);
    setTimeout(() => t.remove(), 4200);
  }

  function renderStep() {
    const step = STEPS[idx];
    const isLast = idx === STEPS.length - 1;
    const pct = Math.round(((idx + 1) / STEPS.length) * 100);
    const dexStr = `#${String(step.pokeId).padStart(3, '0')}`;

    card.style.setProperty('--pt-c', step.color);
    card.innerHTML = `
      <div class="pt-chapters">
        ${CHAPTERS.map((ch) => {
          const cls = step.chapter === ch.id ? 'on' : ch.id < step.chapter ? 'done' : '';
          return `<button type="button" class="pt-chap ${cls}" data-pt-ch="${ch.startIdx}">${ch.id < step.chapter ? '<i class="fa-solid fa-check"></i> ' : ''}${ch.label}</button>`;
        }).join('')}
      </div>
      <div class="pt-body">
        <div class="pt-head">
          <div class="pt-sprite-wrap" title="${step.pokeName} (${dexStr})">
            <div class="pt-sprite">
              <img src="${sprite(step.pokeId)}" alt="${step.pokeName}" onerror="this.style.display='none'">
            </div>
            <span class="pt-dex-id">${dexStr}</span>
          </div>
          <div class="pt-meta">
            <div class="pt-step-badge"><i class="fa-solid fa-compass"></i> Bước ${idx + 1}/${STEPS.length} · ${step.pokeName}</div>
            <h3 class="pt-title">${step.title}</h3>
          </div>
          <button type="button" class="pt-close" id="ptClose" title="Đóng hướng dẫn (Esc)" aria-label="Đóng"><i class="fa-solid fa-xmark"></i></button>
        </div>
        <p class="pt-desc">${step.desc}</p>
        <div class="pt-tip"><i class="fa-solid fa-lightbulb"></i><span>${step.tip}</span></div>
        ${step.demo ? `<div class="pt-demo-row"><button type="button" class="pt-demo-btn" id="ptDemoBtn"><i class="${step.demo.icon || 'fa-solid fa-wand-magic-sparkles'}"></i> ${step.demo.label}</button></div>` : ''}
        <div class="pt-dots">
          ${STEPS.map((_, i) => `<button type="button" class="pt-dot ${i === idx ? 'on' : ''}" data-pt-i="${i}" aria-label="Bước ${i + 1}"></button>`).join('')}
        </div>
        <div class="pt-kbd-hint">Phím <kbd>←</kbd> <kbd>→</kbd> chuyển bước · <kbd>Home</kbd>/<kbd>End</kbd> đầu/cuối · <kbd>Esc</kbd> thoát</div>
      </div>
      <div class="pt-progress"><div class="pt-progress-fill" style="width:${pct}%"></div></div>
      <div class="pt-foot">
        <a class="pt-link" href="huong-dan.html" target="_blank" rel="noopener"><i class="fa-solid fa-book-open"></i> Cẩm nang đầy đủ</a>
        <div class="pt-nav">
          <button type="button" class="pt-btn" id="ptPrev" ${idx === 0 ? 'disabled' : ''}><i class="fa-solid fa-chevron-left"></i> Trước</button>
          <button type="button" class="pt-btn pri" id="ptNext">${isLast ? '<i class="fa-solid fa-check"></i> Hoàn tất' : 'Tiếp <i class="fa-solid fa-chevron-right"></i>'}</button>
        </div>
      </div>
    `;

    card.querySelector('#ptClose').onclick = () => stop(false);
    card.querySelector('#ptPrev').onclick = () => goTo(idx - 1);
    card.querySelector('#ptNext').onclick = () => (isLast ? stop(true) : goTo(idx + 1));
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
        setTimeout(() => positionCurrent(false), 160);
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
      stop(true);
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

  function stop(completed) {
    clearNavGlow();
    try { localStorage.setItem('pokelab_seen_exam_tour_v1', '1'); } catch { /* ignore */ }
    if (completed) {
      try { localStorage.setItem(TOUR_STATE_KEY, 'done'); } catch { /* ignore */ }
      showCompletionToast();
    }
    if (!root) return;
    active = false;
    root.classList.add('hidden');
  }

  window.__pokeTour = { start, stop, goTo, version: 4, stepCount: STEPS.length };

  function mountTopbarTourButton() {
    if (document.getElementById('btnStartTour')) return;
    const anchor = document.getElementById('btnThemeToggle') || document.getElementById('togglePanel') || document.getElementById('btnPrint');
    if (!anchor || !anchor.parentElement) return;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.id = 'btnStartTour';
    btn.className = 'chip-btn pt-top-btn';
    btn.title = 'Mở hướng dẫn đầy đủ (Tour v4 · 20 bước)';
    btn.setAttribute('aria-label', 'Hướng dẫn Tour');
    btn.innerHTML = '<i class="fa-regular fa-compass"></i><span>Tour</span>';
    btn.addEventListener('click', () => start(0));
    anchor.parentElement.insertBefore(btn, anchor);
  }

  function wireHelpTrigger() {
    mountTopbarTourButton();
    setTimeout(mountTopbarTourButton, 260);
    const params = new URLSearchParams(window.location.search);
    if (params.get('tour') === '1') {
      setTimeout(() => start(0), 600);
      return;
    }
    // Never auto-open inside hidden PDF export iframe (/?pkg_helper=1), embedded iframes, or ?share= links
    if (params.get('pkg_helper') === '1' || params.has('share') || window.self !== window.top) return;
    let seen = false;
    try {
      seen = localStorage.getItem('pokelab_seen_exam_tour_v1') === '1' || localStorage.getItem(TOUR_STATE_KEY) === 'done';
    } catch { seen = true; }
    if (!seen) {
      setTimeout(() => {
        try { localStorage.setItem('pokelab_seen_exam_tour_v1', '1'); } catch { /* ignore */ }
        start(0);
      }, 850);
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', wireHelpTrigger);
  } else {
    wireHelpTrigger();
  }
})();
