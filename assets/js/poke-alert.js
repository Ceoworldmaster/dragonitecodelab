/* =====================================================================
 * Shared Pokémon Diagnostic Alert Popup & API Error Parser
 * Cleanly turns ugly JSON errors (e.g. SINHTEST_RATE_LIMITED, HTTP 429,
 * compile logs, TLE/MLE/RTE, offline) into crisp Pokémon alert dialogs.
 * Exposes: window.parseApiError(raw, status) & window.showPokeAlert(msg, opts)
 * ===================================================================== */
(function () {
  'use strict';

  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function parseApiError(raw, status) {
    const txt = String(raw == null ? '' : raw).trim();
    let code = '';
    let message = txt;
    const tryParse = (s) => {
      if (!s || (s[0] !== '{' && !s.includes('"error"'))) return null;
      const start = s.indexOf('{');
      const end = s.lastIndexOf('}');
      if (start < 0 || end <= start) return null;
      try {
        return JSON.parse(s.slice(start, end + 1));
      } catch {
        return null;
      }
    };
    const obj = tryParse(txt);
    if (obj && typeof obj === 'object') {
      code = String(obj.code || '').trim();
      if (obj.error) message = String(obj.error).trim();
      else if (obj.message) message = String(obj.message).trim();
    }
    if (!message) message = status ? `HTTP ${status}` : 'Đã xảy ra lỗi không xác định.';
    return { message, code, raw: txt };
  }

  function formatLogHtml(raw) {
    const cleaned = String(raw || '')
      .replace(/[A-Za-z]:\\[^\s:']*?\\tmp[a-zA-Z0-9_-]+\\/g, '')
      .replace(/\/tmp\/tmp[a-zA-Z0-9_-]+\//g, '');
    return cleaned.split('\n').map((line) => {
      const safe = esc(line);
      if (/\berror\b|Traceback|SyntaxError|NameError|TypeError|IndentationError|MLE|TLE|RTE|RATE_LIMITED/i.test(line)) {
        return `<span class="plg-err">${safe}</span>`;
      }
      if (/\bwarning\b|thử lại sau|quá nhiều yêu cầu/i.test(line)) {
        return `<span class="plg-warn">${safe}</span>`;
      }
      if (/^\s*\d*\s*\|\s*[\^~]+/.test(line)) {
        return `<span class="plg-caret">${safe}</span>`;
      }
      if (/(solve|gen|brute)\.(cpp|py|js):\d+(:\d+)?/.test(line)) {
        return `<span class="plg-loc">${safe}</span>`;
      }
      return `<span class="plg-line">${safe}</span>`;
    }).join('\n');
  }

  function showPokeAlert(rawMsg, opts) {
    const o = opts || {};
    const parsed = parseApiError(rawMsg);
    const msg = parsed.message;
    const code = String(o.code || parsed.code || '').toUpperCase();
    const rawCopy = String(o.raw || msg);

    const isRate = /RATE_LIMITED|429/.test(code) || /quá nhiều yêu cầu|too many requests|rate.?limit/i.test(msg);
    const isCompile = !isRate && (/biên dịch|compile|error:|solve\.cpp|gen\.cpp|brute\.cpp|traceback|syntaxerror/i.test(msg) || code === 'CE');
    const isTle = !isRate && !isCompile && (/\bTLE\b|quá thời gian|timeout|timed out/i.test(msg) || code === 'TLE');
    const isOffline = !isRate && !isCompile && !isTle && /failed to fetch|offline|chưa sẵn sàng|kết nối/i.test(msg);

    let tone = '';
    let badge = 'THÔNG BÁO';
    let title = 'Oops! Có trục trặc rồi';
    let sub = 'PokéLab Engine gặp sự cố trong lúc xử lý';
    let spriteId = 479; // Rotom
    let logName = 'output.log';
    let tipHtml = '<i class="fa-regular fa-lightbulb"></i> Mẹo: kiểm tra lại dữ liệu đầu vào hoặc thử chạy lại nhé';

    if (isRate) {
      tone = 'tone-warn';
      badge = 'RATE LIMIT · 429';
      title = 'Chờ một chút nhé! Gửi quá nhanh';
      sub = 'Slowpoke đang hãm tốc để bảo vệ máy chủ khỏi quá tải';
      spriteId = 79; // Slowpoke
      logName = 'rate-limit.log';
      tipHtml = '<i class="fa-regular fa-lightbulb"></i> Mẹo: chờ vài giây rồi bấm chạy lại, hoặc chọn <code>JS (Offline)</code> không giới hạn!';
    } else if (isCompile) {
      tone = 'tone-compile';
      badge = 'COMPILER LOG';
      title = 'Lỗi biên dịch code!';
      sub = 'Psyduck đang soi log giúp bạn — sửa rồi thử chạy lại nhé';
      spriteId = 54; // Psyduck
      logName = 'compiler.log';
      tipHtml = '<i class="fa-regular fa-lightbulb"></i> Mẹo: kiểm tra dấu <code>&lt;&lt;</code> / <code>&gt;&gt;</code>, dấu <code>;</code> hoặc tên biến';
    } else if (isTle) {
      tone = 'tone-tle';
      badge = 'TIME LIMIT · TLE';
      title = 'Chạy quá thời gian (TLE)!';
      sub = 'Snorlax ngủ quên vì thuật toán hơi chậm hoặc vòng lặp vô tận';
      spriteId = 143; // Snorlax
      logName = 'runtime.log';
      tipHtml = '<i class="fa-regular fa-lightbulb"></i> Mẹo: giảm số test / giới hạn nhỏ hơn hoặc kiểm tra vòng lặp <code>while</code>';
    } else if (isOffline) {
      tone = 'tone-warn';
      badge = 'SERVER OFFLINE';
      title = 'Không kết nối được máy chủ';
      sub = 'Rotom đang thử đánh thức Render — bạn đợi 15–30s nhé';
      spriteId = 479;
      logName = 'network.log';
      tipHtml = '<i class="fa-regular fa-lightbulb"></i> Mẹo: bạn vẫn có thể dùng chế độ <code>JS (Offline)</code> ngay lập tức!';
    }

    if (o.title) title = o.title;
    if (o.sub) sub = o.sub;
    const randPk = (!o.spriteId && window.PokeDexRand && typeof window.PokeDexRand.pick === 'function')
      ? window.PokeDexRand.pick()
      : null;
    if (o.spriteId) spriteId = o.spriteId;
    else if (randPk) spriteId = randPk.id;
    if (o.badge) badge = o.badge;

    const existing = document.getElementById('tgPokeAlert');
    if (existing) existing.remove();

    const bd = document.createElement('div');
    bd.id = 'tgPokeAlert';
    bd.className = 'tg-palert-bd';
    bd.setAttribute('role', 'alertdialog');
    bd.setAttribute('aria-modal', 'true');
    bd.innerHTML = `
      <div class="tg-palert-card ${tone}">
        <div class="tg-palert-head">
          <div class="tg-palert-mascot">
            <img data-pk-rand-done="1" src="https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/${spriteId}.png" alt="Pokémon" onerror="this.style.display='none'">
          </div>
          <div class="tg-palert-htxt">
            <div class="tg-palert-badge"><span class="tg-palert-dot"></span><span>${esc(badge)}</span></div>
            <h3>${esc(title)}</h3>
            <p>${esc(sub)}</p>
          </div>
          <button type="button" class="tg-palert-x" data-close aria-label="Đóng"><i class="fa-solid fa-xmark"></i></button>
        </div>
        <div class="tg-palert-body">
          <div class="tg-palert-console-bar">
            <span class="tg-pc-dots"><i></i><i></i><i></i></span>
            <span class="tg-pc-name"><i class="fa-solid fa-terminal"></i> ${esc(logName)}</span>
            <button type="button" class="tg-pc-copy" id="tgAlertCopy"><i class="fa-regular fa-copy"></i> Copy log</button>
          </div>
          <pre class="tg-palert-log">${formatLogHtml(msg)}</pre>
        </div>
        <div class="tg-palert-foot">
          <span class="tg-palert-tip">${tipHtml}</span>
          <button type="button" class="tg-palert-ok" data-close><i class="fa-solid fa-check"></i> Đã hiểu</button>
        </div>
      </div>
    `;
    document.body.appendChild(bd);
    if (randPk && window.PokeDexRand) {
      const mImg = bd.querySelector('.tg-palert-mascot img');
      const mBox = bd.querySelector('.tg-palert-mascot');
      const cardEl = bd.querySelector('.tg-palert-card');
      const headEl = bd.querySelector('.tg-palert-head');
      if (mImg && mBox && cardEl) {
        window.PokeDexRand.bindImageWithColor(mImg, cardEl, randPk, {
          vars: ['--pa-c'],
          onPalette: (pal) => {
            mBox.style.borderColor = pal.hex;
            mBox.style.boxShadow = `0 0 18px -4px ${pal.glow}`;
            cardEl.style.borderColor = pal.border;
            if (headEl) headEl.style.background = `linear-gradient(95deg, ${pal.soft}, transparent 68%)`;
          },
        });
      }
    }

    const close = () => {
      bd.classList.add('closing');
      window.removeEventListener('keydown', onKey);
      setTimeout(() => bd.remove(), 180);
    };
    const onKey = (e) => {
      if (e.key === 'Escape' || e.key === 'Enter') {
        e.preventDefault();
        close();
      }
    };
    window.addEventListener('keydown', onKey);
    bd.addEventListener('click', (e) => {
      if (e.target === bd || e.target.closest('[data-close]')) close();
    });
    const cp = bd.querySelector('#tgAlertCopy');
    if (cp) {
      cp.onclick = async () => {
        try {
          await navigator.clipboard.writeText(rawCopy);
          cp.innerHTML = '<i class="fa-solid fa-check"></i> Đã copy';
          setTimeout(() => { cp.innerHTML = '<i class="fa-regular fa-copy"></i> Copy log'; }, 1600);
        } catch {}
      };
    }
    requestAnimationFrame(() => bd.classList.add('open'));
  }

  window.parseApiError = parseApiError;
  window.showPokeAlert = showPokeAlert;
})();
