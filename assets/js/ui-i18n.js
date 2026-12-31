/* =====================================================================
 * PokéLab Studio — Comprehensive Independent UI Language Engine (VI ↔ EN)
 * - Uses WeakMap to preserve exact original Vietnamese text/attributes so
 *   switching EN → VI restores 100% faithfully with ZERO drift.
 * - Strictly translates UI CHROME (never touches exam content, preview
 *   sheets, user inputs, problem names, LaTeX, or code blocks!).
 * - Covers: Editor (all tabs), Meta, Tags card, Body, IO, Subtask,
 *   Scoring, Editorial, Settings Hub, Watermark, AI Studio chrome,
 *   Sidebar, Topbar, Status pills, Sinh Test, Stress Arena & Guide.
 * ===================================================================== */
(function initUiI18n() {
  if (window.PokeUI) return;

  const KEY = 'pokelab_ui_lang_v1';
  const getLang = () => {
    try { return localStorage.getItem(KEY) === 'en' ? 'en' : 'vi'; } catch { return 'vi'; }
  };
  let curLang = getLang();

  // Exact Vietnamese -> English dictionary (case-preserving trimmed match)
  const DICT = {
    // ---- Topbar & Navigation ----
    'Trình Soạn Đề Thi': 'Exam Editor Studio',
    'Trình soạn & xuất PDF đề bài Tin học': 'Competitive Programming Exam & PDF Studio',
    'Đã lưu tự động': 'Auto-saved',
    'Đang lưu…': 'Saving…',
    'Nhập đề': 'Import',
    'Đề mẫu': 'Sample Exam',
    'Nhập nhiều đề từ Text': 'Bulk Import from Text',
    'Tiện ích': 'Tools',
    'Sinh test': 'Test Gen',
    'Stress': 'Stress',
    'In / Xuất': 'Print / Export',
    'In lời giải': 'Print Sol',
    'In bản màu': 'Print Color',
    'In văn bản thuần': 'Print Plain',
    'Gói bài thi (.zip)': 'Contest Package (.zip)',
    'Kiểm tra test mẫu': 'Verify Samples',
    'Ủng hộ': 'Support',
    'Soạn đề': 'Editor',
    'Hướng dẫn': 'Guide',
    'Sinh bộ test': 'Test Generator',
    'Mẫu': 'Samples',

    // ---- Sidebar ----
    'Cấu trúc đề': 'Exam Structure',
    '+ Thêm bài': '+ New Problem',
    'Thêm bài': 'New Problem',
    'Nhân bản': 'Duplicate',
    'Thư mục mới': 'New Folder',
    'Tìm bài…': 'Search problems…',

    // ---- Preview Bar ----
    'Đề': 'Exam',
    'Lời giải': 'Editorial',
    'Đề + lời giải': 'Exam + Sol',
    'Cỡ thực khi in': 'Actual size',
    'Vừa khung': 'Fit width',
    'Đường ngắt trang': 'Page breaks',

    // ---- Tabs & Pokédex Studio Banners ----
    'Nhập AI': 'AI Import',
    'Thông tin': 'Info',
    'Nội dung': 'Statement',
    'Ví dụ': 'Samples',
    'Subtask': 'Subtasks',
    'Chấm điểm': 'Scoring',
    'Cài đặt': 'Settings',
    'Thông tin chung (Meta)': 'General Info (Meta)',
    'Tiêu đề, mã bài, tên file, giới hạn thời gian & bộ nhớ': 'Title, problem code, file name, time & memory limits',
    'Nội dung đề bài': 'Problem Statement',
    'Hỗ trợ Markdown, LaTeX $...$ và thanh định dạng nhanh': 'Supports Markdown, LaTeX $...$, and quick formatting bar',
    'Test mẫu (Input / Output)': 'Sample Tests (Input / Output)',
    'Mỗi bộ nên có đủ Input, Output và giải thích ngắn gọn': 'Each sample should include Input, Output, and a brief explanation',
    'Ràng buộc & Subtask': 'Constraints & Subtasks',
    'Phân bổ điểm rõ ràng — tổng nên đúng 100%': 'Distribute points clearly — total should equal 100%',
    'Lời giải & Code mẫu': 'Editorial & Sample Code',
    'Ý tưởng thuật toán, phân tích từng subtask và mã nguồn': 'Algorithm ideas, subtask analysis, and reference code',
    'Đề này chưa có lời giải': 'No editorial yet',
    'Bài này chưa có lời giải': 'No editorial for this problem yet',
    'Đã có lời giải': 'Has editorial',
    'Chưa có lời giải': 'No editorial',

    // ---- Meta Tab ----
    'Tiêu đề bài tập': 'Problem Title',
    'Tên file': 'File Name',
    'Ký hiệu bài': 'Problem Code',
    'Giới hạn thời gian': 'Time Limit',
    'Giới hạn bộ nhớ': 'Memory Limit',
    'Đơn vị, tiêu đề phụ & logo đầu đề nằm ở Setting → Đầu & Cuối đề': 'Organization, subtitle & header logo are in Settings → Header & Footer',
    'Đơn vị / Kỳ thi': 'Organization / Contest',
    'Tiêu đề phụ (dòng nhỏ bên dưới, tuỳ chọn — để trống nếu không cần)': 'Subtitle (optional small line below)',

    // ---- Tags, Difficulty & Algorithm Card ----
    'Tag, Độ khó & Thuật toán': 'Tags, Difficulty & Algorithms',
    'Độ khó bài toán': 'Problem Difficulty',
    'ĐỘ KHÓ BÀI TOÁN': 'PROBLEM DIFFICULTY',
    'Chưa gắn': 'Unset',
    'Dễ': 'Easy',
    'Trung bình': 'Medium',
    'Khó': 'Hard',
    'Rất khó': 'Very Hard',
    'HSG Tỉnh': 'Provincial OI',
    'HSG QG': 'National OI',
    'Xoá hết': 'Clear all',
    'Xóa hết': 'Clear all',
    '+ Thêm': '+ Add',
    'Thêm': 'Add',
    'Gợi ý dạng bài phổ biến': 'Suggested algorithm tags',
    'GỢI Ý DẠNG BÀI PHỔ BIẾN': 'SUGGESTED ALGORITHM TAGS',
    'Chọn tag mẫu bên dưới hoặc tự nhập tag mới...': 'Pick preset tags below or add your own...',
    'Thêm tag riêng (Enter, ngăn cách dấu phẩy)...': 'Add custom tag (Enter, comma-separated)...',
    'Thuật toán / ghi chú ngắn (tuỳ chọn)': 'Algorithm / short note (optional)',
    'VD: QHD trên cây, Dijkstra + nén số...': 'e.g. Tree DP, Dijkstra + compression...',

    // ---- Body / Statement Tab ----
    'Link ảnh minh họa hoặc kéo thả (tuỳ chọn)': 'Illustration image URL or drag & drop (optional)',
    'hoặc dán link ảnh tại đây...': 'or paste image URL here...',
    'Mô tả đề bài (hỗ trợ $...$ và $$...$$, dòng trống = đoạn mới, có thể chèn': 'Problem statement (supports $...$ and $$...$$, blank line = new paragraph, can insert',
    'Yêu cầu (câu lệnh chính của bài toán)': 'Task (main problem objective)',
    'Input (định dạng dữ liệu vào)': 'Input format',
    'Output (định dạng kết quả)': 'Output format',
    'Bộ Input / Output mẫu': 'Sample Input / Output Sets',
    'Ràng buộc chung': 'General Constraints',
    '(in ngay trước phần Subtask)': '(printed right before Subtasks)',
    'Danh sách Subtask': 'Subtask List',
    '(ràng buộc riêng từng subtask)': '(per-subtask constraints)',
    'Bảng điểm': 'Scoring Table',
    'Đoạn mở đầu (trước bảng, tuỳ chọn)': 'Intro paragraph (before table, optional)',
    'Đoạn ghi chú sau bảng (tuỳ chọn)': 'Outro note (after table, optional)',
    'Hướng dẫn / Ý tưởng giải (hỗ trợ $...$ và in đậm)': 'Hint / Solution idea (supports $...$ and bold)',
    'Trình bày ý tưởng, phương pháp giải bài toán...': 'Describe the algorithm idea and approach...',
    'Hiển thị Lời giải & Code mẫu khi xuất PDF/In': 'Include Editorial & Sample Code in PDF/Print',
    'Thêm Subtask': 'Add Subtask',
    'Thêm ví dụ': 'Add Sample',
    'Thêm dòng': 'Add Row',
    'Xoá': 'Delete',
    'Xóa': 'Delete',
    'Lưu': 'Save',
    'Đóng': 'Close',
    'Huỷ': 'Cancel',
    'Hủy': 'Cancel',
    'Mặc định': 'Default',
    'Đặt lại': 'Reset',
    'Tìm kiếm': 'Search',
    'Tất cả': 'All',
    'Bỏ chọn': 'Clear',

    // ---- AI Studio Chrome ----
    'Chưa nối backend': 'Backend offline',
    'Ảnh · PDF · DOCX · Chat → JSON chuẩn lưu bài': 'Image · PDF · DOCX · Chat → structured exam JSON',
    'Văn bản': 'Plain Text',
    'Dán mẫu ###': 'Paste ### template',
    'File JSON': 'JSON File',
    'Nhập / sao lưu': 'Import / Backup',
    'Mở rộng': 'Expand',
    'Thu gọn': 'Collapse',
    'Đính kèm': 'Attach',
    'Biên dịch AI →': 'Compile AI →',
    'Nhập mô tả, dán đề thô, hoặc dán ảnh trực tiếp (Ctrl+V)...': 'Type a prompt, paste raw exam text, or paste an image (Ctrl+V)...',
    'Enter để biên dịch · Shift+Enter xuống dòng': 'Enter to compile · Shift+Enter for new line',
    'Nơi đặt đề sau khi biên dịch': 'Target folder after compiling',

    // ---- Settings Hub Categories & Key Cards ----
    'Đầu & Cuối đề': 'Header & Footer',
    'Trang in & Số trang': 'Page Setup & Numbers',
    'Thuần văn bản': 'Plain Text Mode',
    'Lời giải & TQ': 'Editorial & Overview',
    'Font & Watermark': 'Fonts & Watermark',
    'Hệ thống & Lưu': 'System & Storage',
    'Định danh đơn vị & Logo bài (bản màu)': 'Brand Organization & Logo (Color Print)',
    'Kiểu bố cục': 'Layout Pattern',
    'Đơn (1 cái ở giữa)': 'Single (Centered)',
    'Đa (lặp đều toàn trang)': 'Multi (Tiled across page)',
    'Đa dày (chống chụp lén)': 'Dense Multi (Anti-leak)',
    '4 góc trang': '4 Corners',
    'Dải băng chéo/ngang': 'Diagonal/Horizontal Band',
    'Màu chữ watermark': 'Watermark Text Color',
    'Góc xoay': 'Rotation Angle',
    'Độ mờ (Opacity)': 'Opacity',
    'Kích thước': 'Size',
    'Cỡ chữ': 'Font Size',
    'Ngôn ngữ bản in': 'Print Language',
    'Song ngữ (VI · EN)': 'Bilingual (VI · EN)',
    'Dịch lại bằng AI': 'Re-translate with AI',
    'Nhập / xuất dữ liệu': 'I/O Format',
    'Tệp (MÃ.INP / MÃ.OUT)': 'File (CODE.INP / CODE.OUT)',
    'Áp dụng thiết lập trang in của web': 'Apply web page print setup',
    'Khổ giấy': 'Paper Size',
    'Hướng giấy': 'Orientation',
    'Dọc': 'Portrait',
    'Ngang': 'Landscape',
    'Lề trang': 'Margins',
    'Trên': 'Top',
    'Dưới': 'Bottom',
    'Trái': 'Left',
    'Phải': 'Right',
    'Lề hẹp (10 mm)': 'Narrow (10 mm)',
    'Lề mặc định': 'Normal',
    'Lề rộng (25 mm)': 'Wide (25 mm)',
    'Tỷ lệ in': 'Scale',
    '↺ Khôi phục mặc định của loại này': '↺ Reset defaults for this mode',
    'Chọn bài để in': 'Select Problems to Print',
    'Chọn tất cả thư mục': 'Select All Folders',
    'Bỏ chọn hết': 'Deselect All',
    'Lời giải khi in': 'Editorial on Print',
    '✓ Đã đồng bộ': '✓ Synced',
    'Đồng bộ': 'Sync',
    'Tải ảnh': 'Upload image',

    // ---- Graphics & Network Popover ----
    'Đồ họa & Dịu mắt': 'Graphics & Eye Comfort',
    'Chế độ': 'Mode',
    'Độ dịu nền': 'Backdrop Calm',
    'Tắt': 'Off',
    'Nhẹ': 'Soft',
    'Rõ': 'Vivid',
    'Mức chi tiết': 'Detail Level',
    'Kéo 1 → 10': 'Drag 1 → 10',
    'Tối giản': 'Minimal',
    'Chuẩn': 'Balanced',
    'Đầy đủ': 'Full',
    'Sao nền': 'Stars',
    'Sao băng': 'Meteors',
    'Khối SVG': 'Wireframes',
    'Chòm sao': 'Constellations',
    'Dải chữ': 'Tickers',
    'Đổi màu': 'Color Cycle',
    'Tạo link chia sẻ': 'Create share link',
    'Tạo link & QR': 'Create Link & QR',
    'Link tạm Online': 'Temporary Online Link',
    'Link tĩnh nén URL': 'Permanent Compressed URL',
    'Phạm vi chia sẻ': 'Share Scope',
    'Thời hạn link': 'Expiration',
    'Tải QR PNG': 'Download QR PNG',
    'Copy lời nhắn': 'Copy message',
    'Mở xem': 'Open preview',

    // ---- Extended Editor, Test Gen, Stress & Guide Coverage ----
    'Tổng quan tự do': 'Custom Overview',
    'Lề / tỷ lệ in': 'Margins / Scale',
    'In gộp cả đề': 'Print Combined Exam',
    'In đề thuần văn bản': 'Print Plain Exam',
    'Xuất PDF Đáp án': 'Export Answer Key PDF',
    'Xuất PDF bài này': 'Export Problem PDF',
    'Lưu .json': 'Save .json',
    'Nhập nhiều đề từ JSON': 'Bulk Import from JSON',
    'Chọn nhanh file .json…': 'Quick pick .json…',
    'Chọn nhiều': 'Multi-select',
    'Quản lý font': 'Manage Fonts',
    'Kiểm tra lỗi': 'Exam Linter',
    'Tìm nhanh': 'Quick Search',
    'Chế độ nhẹ': 'Lite Mode',
    'Hoàn tác': 'Undo',
    'Làm lại': 'Redo',
    'Cỡ chữ bản thuần văn bản': 'Plain Text Font Sizes',
    'Cỡ chữ bản màu': 'Color Print Font Sizes',
    'Tất cả các phần (Tổng thể)': 'All Sections (Master Scale)',
    'Về 100% hết': 'Reset all to 100%',
    'Đầu đề thi (khung trên cùng)': 'Exam Header (Top Frame)',
    'Trang bìa': 'Cover Page',
    'Cốt truyện': 'Story / Lore',
    'Đơn vị / trường': 'Org / School',
    'Ghi chú': 'Notes',
    'Constraints': 'Constraints',
    'Mô tả': 'Statement',
    'Yêu cầu': 'Task',
    'Vào / ra': 'I/O Format',
    'Gợi ý': 'Hint',
    'Mã bài': 'Code',
    'Số test': 'Tests',
    'Giới hạn (s)': 'Limit (s)',
    'Cấu trúc .zip': '.zip Layout',
    'Tạo bộ test & tải .zip': 'Build Tests & Download .zip',
    'Khối input': 'Input Blocks',
    'Cấu trúc input': 'Input Structure',
    'Preview full test': 'Full Test Preview',
    'Sinh xem hết': 'Generate All',
    'AI ráp khối': 'AI Build Blocks',
    'Mẫu nhanh': 'Quick Templates',
    'Chung': 'Common',
    'Số nguyên': 'Integer',
    'Số thực': 'Float',
    'Mảng': 'Array',
    'Hoán vị': 'Permutation',
    'Chuỗi': 'String',
    'Ma trận': 'Matrix',
    'Cặp (l, r)': 'Pair (l, r)',
    'Truy vấn q': 'Queries q',
    'Điểm 2D': '2D Points',
    'Cây': 'Tree',
    'Đồ thị': 'Graph',
    'Lặp T lần': 'Repeat T×',
    'Nhiều test': 'Multi-test',
    'Truy vấn': 'Queries',
    'Hình học': 'Geometry',
    'Đã lưu': 'Saved',
    'Gói .zip': '.zip Pack',
    'Chế độ so sánh / Checker': 'Comparison / Checker',
    'Bỏ khoảng trắng': 'Ignore Whitespace',
    'Dừng ngay khi WA': 'Stop on First WA',
    'Chạy Stress Test': 'Run Stress Test',
    'Bộ sinh Input': 'Input Generator',
    'Code trâu': 'Brute Force',
    'Code chuẩn': 'Solution',
    'Kết quả & Diff': 'Verdict & Diff',
    'Sẵn sàng': 'Ready',
    'Chưa chạy': 'Idle',
    'Tiến độ làm chủ của Trainer': 'Trainer Mastery Progress',
    'Làm chủ Soạn đề thi & Sinh bộ test chuẩn OI': 'Master Competitive Exam Authoring & Test Generation',
    'Tải AI Skill': 'Get AI Skill',
    'In & Chia sẻ': 'Print & Share',
    'Phím tắt & FAQ': 'Shortcuts & FAQ',
    'Bảo mật': 'Privacy',
    'Bài giải': 'Solution',
    'Đầu #1': 'First #1',
    'Giữa #10': 'Mid #10',
  };

  // Precomputed lowercase lookup map for O(1) miss/uppercase checks
  const LOWER_DICT = {};
  Object.keys(DICT).forEach((k) => { LOWER_DICT[k.toLowerCase()] = DICT[k]; });

  // Dynamic regex rules: [regex, replacer]
  const REGEX_RULES = [
    [/^(\d+)\/(\d+)\s*mục chính$/i, '$1/$2 core fields'],
    [/^(\d+)\s*mục$/i, '$1 items'],
    [/^(\d+)\s*thư mục\s*·\s*(\d+)\s*bài$/i, '$1 folder(s) · $2 problem(s)'],
    [/^Thư mục\s+(\d+)$/i, 'Folder $1'],
    [/^Bài\s+(\d+)$/i, 'Problem $1'],
    [/^≈\s*(\d+)\s*trang\s*(A\d|Letter|Legal)?$/i, '≈ $1 $2 page(s)'],
    [/^TAG ĐÃ CHỌN\s*\((\d+)\/(\d+)\)$/i, 'SELECTED TAGS ($1/$2)'],
    [/^Tag đã chọn\s*\((\d+)\/(\d+)\)$/i, 'Selected Tags ($1/$2)'],
    [/^Mức\s+(\d+)\/10\s*—/i, 'Level $1/10 —'],
  ];

  // Never touch exam output, user content, code, math, or chat messages!
  const SKIP_SELECTOR = [
    '#printSheet',
    '#plainPreview',
    '#colorMultiPreview',
    '#printAllContainer',
    '#solPreview',
    '.katex',
    'pre',
    'code',
    'script',
    'style',
    '.ais-messages',
    '.ais-msg-text',
    '.poke-chip-title',
    '.pk-skip-ui-i18n',
    '[contenteditable="true"]',
  ].join(',');

  const origText = new WeakMap();
  const origAttrs = new WeakMap();
  const ATTRS = ['placeholder', 'title', 'aria-label'];
  let obs = null;
  let translating = false;
  let schedTimer = null;

  function translateStr(raw) {
    const lead = raw.match(/^\s*/)[0];
    const trail = raw.match(/\s*$/)[0];
    const core = raw.trim();
    if (!core) return raw;
    if (Object.prototype.hasOwnProperty.call(DICT, core)) {
      return lead + DICT[core] + trail;
    }
    const hit = LOWER_DICT[core.toLowerCase()];
    if (hit !== undefined) {
      return lead + (core === core.toUpperCase() && core !== core.toLowerCase() ? hit.toUpperCase() : hit) + trail;
    }
    for (const [re, rep] of REGEX_RULES) {
      if (re.test(core)) return lead + core.replace(re, rep) + trail;
    }
    return raw;
  }

  const SKIP_IDS = new Set(['printSheet', 'plainPreview', 'colorMultiPreview', 'printAllContainer', 'solPreview', 'pkToastStack']);
  function isSkippedEl(el) {
    if (!el || el.nodeType !== 1) return false;
    if (el.id && SKIP_IDS.has(el.id)) return true;
    return Boolean(el.closest && el.closest(SKIP_SELECTOR));
  }

  function walkAndApply(root, toEn) {
    if (!root || translating) return;
    translating = true;
    try {
      // 1. Text nodes
      const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
        acceptNode(node) {
          if (!node.nodeValue || !node.nodeValue.trim()) return NodeFilter.FILTER_REJECT;
          const p = node.parentElement;
          if (!p || isSkippedEl(p)) return NodeFilter.FILTER_REJECT;
          return NodeFilter.FILTER_ACCEPT;
        },
      });
      let n;
      while ((n = walker.nextNode())) {
        if (toEn) {
          if (!origText.has(n)) origText.set(n, n.nodeValue);
          const src = origText.get(n);
          const tr = translateStr(src);
          if (n.nodeValue !== tr) n.nodeValue = tr;
        } else if (origText.has(n)) {
          const src = origText.get(n);
          if (n.nodeValue !== src) n.nodeValue = src;
        }
      }

      // 2. Attributes (placeholder, title, aria-label)
      const els = root.querySelectorAll('[placeholder], [title], [aria-label]');
      els.forEach((el) => {
        if (isSkippedEl(el)) return;
        let map = origAttrs.get(el);
        if (toEn) {
          if (!map) { map = {}; origAttrs.set(el, map); }
          ATTRS.forEach((a) => {
            if (!el.hasAttribute(a)) return;
            if (map[a] === undefined) map[a] = el.getAttribute(a);
            const tr = translateStr(map[a]);
            if (el.getAttribute(a) !== tr) el.setAttribute(a, tr);
          });
        } else if (map) {
          ATTRS.forEach((a) => {
            if (map[a] !== undefined && el.getAttribute(a) !== map[a]) {
              el.setAttribute(a, map[a]);
            }
          });
        }
      });
    } finally {
      translating = false;
    }
  }

  let origDocTitle = document.title;
  const TITLE_MAP = {
    'Trình soạn đề thi · PokéLab Studio': 'Exam Editor Studio · PokéLab Studio',
    'Sinh bộ test · PokéLab Studio': 'Test Generator · PokéLab Studio',
    'Stress Test · PokéLab Studio': 'Stress Arena · PokéLab Studio',
    'Hướng dẫn toàn tập · PokéLab Studio': 'Field Guide · PokéLab Studio',
  };

  function applyLang(lang, silent) {
    curLang = lang === 'en' ? 'en' : 'vi';
    try { localStorage.setItem(KEY, curLang); } catch {}
    document.documentElement.setAttribute('data-ui-lang', curLang);
    const toEn = curLang === 'en';

    if (toEn) {
      if (TITLE_MAP[origDocTitle]) document.title = TITLE_MAP[origDocTitle];
    } else if (origDocTitle) {
      document.title = origDocTitle;
    }

    walkAndApply(document.body, toEn);

    const btn = document.getElementById('pkUiLangBtn');
    if (btn) {
      btn.innerHTML = `<span class="pkul-flag">${toEn ? 'EN' : 'VI'}</span>`;
      btn.title = toEn
        ? 'Language: English (click to switch both UI & exam back to Vietnamese)'
        : 'Ngôn ngữ: Tiếng Việt (bấm để tự chuyển cả giao diện & đề sang English)';
    }
    if (!silent) {
      window.dispatchEvent(new CustomEvent('pokelab:ui-lang', { detail: { lang: curLang } }));
    }
  }

  function startObserver() {
    if (obs || !document.body) return;
    obs = new MutationObserver((muts) => {
      if (curLang !== 'en' || translating || document.hidden) return;
      // Ignore pure preview/print updates to keep zero lag
      const relevant = muts.some((m) => {
        const t = m.target && m.target.nodeType === 1 ? m.target : m.target && m.target.parentElement;
        return t && !isSkippedEl(t);
      });
      if (!relevant) return;
      clearTimeout(schedTimer);
      schedTimer = setTimeout(() => {
        if (curLang === 'en') walkAndApply(document.body, true);
      }, 90);
    });
    obs.observe(document.body, { childList: true, subtree: true });
  }

  function ensureCss() {
    if (document.getElementById('pkUiLangCss')) return;
    const st = document.createElement('style');
    st.id = 'pkUiLangCss';
    st.textContent = `
      #pkUiLangBtn{
        display:inline-flex;align-items:center;justify-content:center;gap:4px;
        height:30px;padding:0 10px;border-radius:999px;flex-shrink:0;
        border:1.5px solid rgba(148,163,184,.36);
        background:rgba(255,255,255,.92);color:#0F172A;
        font-family:'JetBrains Mono',monospace;font-size:10.5px;font-weight:800;letter-spacing:.06em;
        cursor:pointer;transition:transform .14s ease,border-color .14s ease;
      }
      html[data-theme="dark"] #pkUiLangBtn{
        background:rgba(15,26,56,.92);border-color:rgba(96,165,250,.32);color:#E0F2FE;
      }
      #pkUiLangBtn:hover{transform:translateY(-1px);border-color:#38BDF8}
      @media print{#pkUiLangBtn{display:none!important}}
    `;
    document.head.appendChild(st);
  }

  function mountBtn() {
    if (document.getElementById('pkUiLangBtn')) return;
    ensureCss();
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.id = 'pkUiLangBtn';
    btn.className = 'no-print';
    btn.onclick = () => {
      applyLang(curLang === 'vi' ? 'en' : 'vi');
      if (typeof window.showPokeToast === 'function') {
        window.showPokeToast(
          curLang === 'en'
            ? 'Switched UI & exam preview to English (auto-translating, LaTeX preserved).'
            : 'Đã chuyển giao diện & bản xem trước đề về Tiếng Việt gốc.',
          { tone: 'info', title: curLang === 'en' ? 'UI LANGUAGE' : 'GIAO DIỆN', duration: 2600 },
        );
      }
    };

    const rs = document.getElementById('rsGlobalPill');
    const net = document.getElementById('pkNetPill');
    const gfx = document.getElementById('pkGfxFab');
    const anchor = (net && net.classList.contains('in-nav') ? net : null)
      || (gfx && gfx.classList.contains('in-nav') ? gfx : null)
      || rs;
    if (anchor && anchor.parentElement) {
      anchor.after(btn);
    } else {
      const host = document.querySelector('.tg-h-right, .st-nav-r, .g-nav-acts');
      if (host) host.prepend(btn);
      else return;
    }
    applyLang(curLang, true);
    startObserver();
  }

  window.PokeUI = {
    getLang: () => curLang,
    setLang: (l) => applyLang(l),
    toggle: () => applyLang(curLang === 'vi' ? 'en' : 'vi'),
    refresh: () => { if (curLang === 'en') walkAndApply(document.body, true); },
  };

  window.addEventListener('pokelab:rs-mounted', () => setTimeout(mountBtn, 25));
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => setTimeout(mountBtn, 80));
  else setTimeout(mountBtn, 80);
})();
