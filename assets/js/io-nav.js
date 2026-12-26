    // ===== Tab IO: mỗi bộ test là một nút điều hướng riêng, mỗi lần chỉ hiện 1 bộ =====
    (function ioNav() {
      function init() {
        const list = document.getElementById('ioList'), host = document.getElementById('snHost'), add = document.getElementById('btnAddIO');
        if (!list || !host || !add) return;
        const wrap = document.createElement('div'); wrap.className = 'sn-wrap'; wrap.dataset.for = 'io';
        const bar = document.createElement('div'); bar.className = 'sn-bar sn-scroll'; bar.setAttribute('role', 'tablist'); wrap.appendChild(bar);
        host.appendChild(wrap);
        let cur = 0, want = null;
        const rows = () => [...list.children];
        function show(n) {
          const r = rows(); bar.innerHTML = '';
          wrap.dataset.empty = r.length ? '0' : '1';
          cur = Math.max(0, Math.min(n, r.length - 1));
          r.forEach((e, k) => {
            e.setAttribute('data-sn-g', 'io'); e.hidden = k !== cur;
            const b = document.createElement('button'); b.type = 'button'; b.className = 'sn-btn num' + (k === cur ? ' on' : '');
            b.style.setProperty('--sn-c', '#2563EB'); b.title = 'Test #' + (k + 1); b.setAttribute('role', 'tab');
            b.textContent = k === cur ? 'Test ' + (k + 1) : String(k + 1);
            b.onclick = () => { show(k); const f = document.getElementById('formPanel'); if (f) f.scrollTop = 0; };
            bar.appendChild(b);
          });
          const a = document.createElement('button'); a.type = 'button'; a.className = 'sn-btn num add'; a.title = 'Thêm bộ test'; a.textContent = '+';
          a.onclick = () => add.click(); bar.appendChild(a);
          // chỉ cuộn NGANG bên trong thanh nút; KHÔNG dùng scrollIntoView vì nó kéo cả trang/bố cục sang trái khi chọn test cuối
          const on = bar.querySelector('.on');
          if (on && bar.scrollWidth > bar.clientWidth) { const br = bar.getBoundingClientRect(), or = on.getBoundingClientRect(); bar.scrollLeft += (or.left - br.left) - (br.width - or.width) / 2; }
          if (window.__snSync) window.__snSync();
        }
        // đoán bộ test cần mở sau khi danh sách được dựng lại (thêm → bộ mới, xoá/di chuyển → theo bộ đó)
        list.addEventListener('click', e => {
          const m = e.target.closest('.io-move'), d = e.target.closest('.io-del');
          if (m) want = +m.dataset.idx + +m.dataset.dir; else if (d) want = Math.min(+d.dataset.idx, rows().length - 2);
        }, true);
        add.addEventListener('click', () => { want = 'last'; }, true);
        new MutationObserver(() => { const n = want === 'last' ? rows().length - 1 : want === null ? cur : want; want = null; show(n); }).observe(list, { childList: true });
        show(0);
      }
      if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
    })();
