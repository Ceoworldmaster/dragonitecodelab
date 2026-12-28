/* =====================================================================
 * Live Spotlight Tour inside /sinhtest-studio (PokéLab Test Studio)
 * Paired with assets/css/testgen-tour.css — triggered by #tgTourBtn or ?tour=1
 * ===================================================================== */
(function () {
  'use strict';

  const sprite = (id) => `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/${id}.png`;

  const STEPS = [
    {
      sel: '.tg-cfg-card',
      poke: 376,
      title: '1. Thanh cấu hình & mẫu .zip',
      body: 'Nhập Mã bài, Số test (1–200), Seed ngẫu nhiên, Giới hạn thời gian (s) và chọn cấu trúc gói .zip (Chuẩn OI, Themis, Theo Subtask, OJ phẳng hoặc tuỳ chỉnh). Mọi thay đổi đều tự động lưu nháp!',
    },
    {
      sel: '.tg-col-pal',
      poke: 25,
      title: '2. Kho 12 khối input góc cạnh',
      body: 'Kéo thả hoặc bấm để thêm: Số nguyên, Số thực, Mảng, Hoán vị, Chuỗi, Ma trận, Cặp (l, r), Truy vấn q, Điểm 2D, Cây, Đồ thị (DAG/liên thông) và Lặp T lần. Có thể kéo khối vào trong khung Lặp T lần!',
    },
    {
      sel: '.tg-sub-toggle',
      poke: 448,
      title: '3. Chế độ Chung & Subtask (%)',
      body: 'Gạt sang Subtask để tạo nhiều mức ràng buộc (S1, S2, S3…), chia tỉ lệ % test và bấm nút Cân 100% khi cần. Mỗi subtask có bộ khối và điều kiện hoàn toàn độc lập.',
    },
    {
      sel: '#tgAiOpenBtn',
      poke: 150,
      title: '4. AI Test Architect & Tự chia Subtask',
      body: 'Bấm nút này để mở AI đọc test mẫu (.INP/.OUT). Dữ liệu đề bài từ trang chính tự động điền sẵn — chọn Gemini hoặc Phân tích nhanh (Offline) để tự ráp khối và tự chia điểm Subtask!',
    },
    {
      sel: '#tgCanvas',
      poke: 133,
      title: '5. Khung cấu trúc & nút Xúc xắc ngẫu nhiên',
      body: 'Bấm dấu ⌄ trên mỗi khối để chỉnh chi tiết. Trên các ô độ dài (Mảng, Chuỗi, Đồ thị…), bấm nút xúc xắc để bật ngẫu nhiên [từ .. đến] — nếu chưa có biến phía trên, hệ thống tự fallback màu vàng an toàn.',
    },
    {
      sel: '#tgModeSwitch',
      poke: 94,
      title: '6. Chế độ Code Gen (3 ngôn ngữ)',
      body: 'Chuyển sang Code Gen để xem & chỉnh sửa trực tiếp cả JS, gen.py và gen.cpp (có tô màu cú pháp, Wrap, phím Tab). Bấm Từ khối bất cứ lúc nào để sinh lại từ các khối kéo thả.',
    },
    {
      sel: '.tg-col-full',
      poke: 149,
      title: '7. Preview full test & lọc Subtask',
      body: 'Bấm Sinh xem hết (Ctrl+Enter) để duyệt từng test #01..#N (dùng phím ↑/↓), lọc theo S1/S2/S3, bật Wrap chống cuộn ngang và kiểm tra cảnh báo test trùng.',
    },
    {
      sel: '.tg-col-right',
      poke: 479,
      title: '8. Bài giải tạo .OUT & Popup Psyduck',
      body: 'Nạp code C++ (g++), Python 3 hoặc JS Offline (Web Worker chống TLE). Nếu code biên dịch lỗi, popup Psyduck sẽ hiển thị output.log rõ ràng kèm nút Copy log 1 chạm!',
    },
    {
      sel: '#tgBuildBtn',
      poke: 384,
      title: '9. Đóng gói & tải bộ test .zip',
      body: 'Khi đã kiểm tra ổn định trên Preview, bấm nút cam này để sinh toàn bộ test #1..#N, chạy solution tạo .OUT và tải ngay tệp .zip chuẩn chấm thi!',
    },
  ];

  let active = false;
  let idx = 0;
  let els = null;

  function ensureUI() {
    if (els) return els;
    const backdrop = document.createElement('div');
    backdrop.className = 'tgt-backdrop';
    backdrop.addEventListener('click', (e) => { if (e.target === backdrop) stop(); });

    const ring = document.createElement('div');
    ring.className = 'tgt-ring';

    const card = document.createElement('div');
    card.className = 'tgt-card';
    card.innerHTML = `
      <div class="tgt-head">
        <img id="tgtImg" alt="Pokémon">
        <div class="tgt-meta">
          <span class="tgt-step" id="tgtStep">1 / ${STEPS.length}</span>
          <b id="tgtTitle"></b>
        </div>
        <button type="button" class="tgt-x" id="tgtClose" title="Đóng tour (Esc)">✕</button>
      </div>
      <div class="tgt-body" id="tgtBody"></div>
      <div class="tgt-foot">
        <div class="tgt-dots" id="tgtDots"></div>
        <div class="tgt-acts">
          <button type="button" class="tgt-btn" id="tgtPrev">Trước</button>
          <button type="button" class="tgt-btn pri" id="tgtNext">Tiếp</button>
        </div>
      </div>
    `;

    document.body.appendChild(backdrop);
    document.body.appendChild(ring);
    document.body.appendChild(card);

    els = {
      backdrop,
      ring,
      card,
      img: card.querySelector('#tgtImg'),
      step: card.querySelector('#tgtStep'),
      title: card.querySelector('#tgtTitle'),
      body: card.querySelector('#tgtBody'),
      dots: card.querySelector('#tgtDots'),
      prev: card.querySelector('#tgtPrev'),
      next: card.querySelector('#tgtNext'),
      close: card.querySelector('#tgtClose'),
    };

    els.close.onclick = stop;
    els.prev.onclick = () => { if (idx > 0) { idx--; render(); } };
    els.next.onclick = () => {
      if (idx < STEPS.length - 1) { idx++; render(); }
      else stop();
    };
    return els;
  }

  function findTarget(step) {
    const el = document.querySelector(step.sel);
    if (!el) return null;
    const r = el.getBoundingClientRect();
    if (r.width === 0 && r.height === 0) return null;
    return el;
  }

  function positionFor(target) {
    if (!els) return;
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const cardW = Math.min(360, vw * 0.92);
    const cardH = els.card.offsetHeight || 220;

    if (!target) {
      els.ring.style.left = `${vw / 2}px`;
      els.ring.style.top = `${vh / 2}px`;
      els.ring.style.width = '0px';
      els.ring.style.height = '0px';
      els.card.style.left = `${Math.max(12, (vw - cardW) / 2)}px`;
      els.card.style.top = `${Math.max(12, (vh - cardH) / 2)}px`;
      return;
    }

    const r = target.getBoundingClientRect();
    const pad = 6;
    const left = Math.max(4, r.left - pad);
    const top = Math.max(4, r.top - pad);
    const width = Math.min(vw - left - 4, r.width + pad * 2);
    const height = Math.min(vh - top - 4, r.height + pad * 2);

    els.ring.style.left = `${left}px`;
    els.ring.style.top = `${top}px`;
    els.ring.style.width = `${Math.max(24, width)}px`;
    els.ring.style.height = `${Math.max(24, height)}px`;

    // Choose best floating placement around target
    let cx, cy;
    const spaceBelow = vh - (top + height);
    const spaceAbove = top;
    const spaceRight = vw - (left + width);
    const spaceLeft = left;

    if (spaceBelow >= cardH + 20) {
      cx = left + width / 2 - cardW / 2;
      cy = top + height + 14;
    } else if (spaceAbove >= cardH + 20) {
      cx = left + width / 2 - cardW / 2;
      cy = top - cardH - 14;
    } else if (spaceRight >= cardW + 20) {
      cx = left + width + 14;
      cy = top + height / 2 - cardH / 2;
    } else if (spaceLeft >= cardW + 20) {
      cx = left - cardW - 14;
      cy = top + height / 2 - cardH / 2;
    } else {
      cx = (vw - cardW) / 2;
      cy = Math.max(14, Math.min(vh - cardH - 14, top + 24));
    }

    cx = Math.max(12, Math.min(vw - cardW - 12, cx));
    cy = Math.max(12, Math.min(vh - cardH - 12, cy));
    els.card.style.left = `${cx}px`;
    els.card.style.top = `${cy}px`;
  }

  function render() {
    if (!active || !els) return;
    const step = STEPS[idx];
    const target = findTarget(step);
    els.img.src = sprite(step.poke);
    els.step.textContent = `BƯỚC ${idx + 1} / ${STEPS.length}`;
    els.title.textContent = step.title;
    els.body.textContent = step.body;
    els.prev.disabled = idx === 0;
    els.next.textContent = idx === STEPS.length - 1 ? 'Hoàn tất ✓' : 'Tiếp →';
    els.dots.innerHTML = STEPS.map((_, i) => `<i class="${i === idx ? 'on' : ''}"></i>`).join('');

    if (target && typeof target.scrollIntoView === 'function') {
      target.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'nearest' });
    }
    positionFor(target);
    setTimeout(() => positionFor(target), 220);
  }

  function onKey(e) {
    if (!active) return;
    if (e.key === 'Escape') { e.preventDefault(); stop(); }
    else if (e.key === 'ArrowRight' && idx < STEPS.length - 1) { e.preventDefault(); idx++; render(); }
    else if (e.key === 'ArrowLeft' && idx > 0) { e.preventDefault(); idx--; render(); }
  }

  function onResize() {
    if (!active) return;
    positionFor(findTarget(STEPS[idx]));
  }

  function start(startIdx) {
    idx = Number.isInteger(startIdx) ? Math.max(0, Math.min(STEPS.length - 1, startIdx)) : 0;
    active = true;
    ensureUI();
    els.backdrop.style.display = 'block';
    els.ring.style.display = 'block';
    els.card.style.display = 'block';
    window.addEventListener('keydown', onKey);
    window.addEventListener('resize', onResize);
    window.addEventListener('scroll', onResize, true);
    render();
  }

  function stop() {
    active = false;
    window.removeEventListener('keydown', onKey);
    window.removeEventListener('resize', onResize);
    window.removeEventListener('scroll', onResize, true);
    if (els) {
      els.backdrop.style.display = 'none';
      els.ring.style.display = 'none';
      els.card.style.display = 'none';
    }
  }

  window.__tgTour = { start, stop };

  function init() {
    const btn = document.getElementById('tgTourBtn');
    if (btn) btn.addEventListener('click', () => start(0));
    if (new URLSearchParams(window.location.search).get('tour') === '1') {
      setTimeout(() => start(0), 650);
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
