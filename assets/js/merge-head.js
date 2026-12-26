    // ===== Gộp thanh điều hướng nhóm lên cùng khối đầu với các tab chính (tab đang chọn hiện cả chữ) =====
    (function mergeHead() {
      function init() {
        const fp = document.getElementById('formPanel'), bar = fp && fp.querySelector('.poke-tabbar');
        if (!bar || document.getElementById('fpHead')) return;
        const head = document.createElement('div'); head.id = 'fpHead';
        const host = document.createElement('div'); host.id = 'snHost';
        bar.before(head); head.append(bar, host);
        [...fp.querySelectorAll('[data-panel] > .sn-wrap')].forEach(w => { w.dataset.for = w.parentElement.dataset.panel; host.appendChild(w); });
        const sync = window.__snSync = () => {
          host.querySelectorAll('.sn-wrap').forEach(w => { w.hidden = w.dataset.empty === '1' || fp.querySelector('[data-panel="' + w.dataset.for + '"]').classList.contains('hidden'); });
          host.hidden = !host.querySelector('.sn-wrap:not([hidden])');
        };
        sync();
        const mo = new MutationObserver(sync);
        fp.querySelectorAll('[data-panel]').forEach(p => mo.observe(p, { attributes: true, attributeFilter: ['class'] }));
      }
      if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
    })();
