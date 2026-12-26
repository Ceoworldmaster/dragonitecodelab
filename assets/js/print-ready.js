    // Chờ font (Source Serif 4, KaTeX...) và ảnh tải xong rồi mới in -> tránh chữ rơi về font dự phòng / ảnh trống
    (function () {
      const origPrint = window.print.bind(window);
      let busy = false;
      window.print = function () {
        if (busy) return;
        busy = true;
        const waits = [];
        if (document.fonts && document.fonts.ready) waits.push(document.fonts.ready);
        document.querySelectorAll('#printSheet img, #printAllContainer img, .wm-overlay img').forEach(im => {
          if (!im.complete) waits.push(new Promise(r => { im.addEventListener('load', r, { once: true }); im.addEventListener('error', r, { once: true }); }));
        });
        Promise.race([Promise.all(waits), new Promise(r => setTimeout(r, 4000))])
          .catch(() => { })
          .then(() => requestAnimationFrame(() => { busy = false; origPrint(); }));
      };
    })();
