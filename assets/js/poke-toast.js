/* PokéLab Studio — Unified Pokémon Toast Popup API
 * Exposes: window.showPokeToast(msg, opts)
 *   opts: { tone: 'ok'|'warn'|'err'|'info', title, poke, duration, html }
 */
(function initPokeToast() {
  if (typeof window.showPokeToast === 'function') return;

  let lastToastPokeId = 0;
  function randomPoke() {
    if (window.PokeDexRand && typeof window.PokeDexRand.pick === 'function') {
      const pk = window.PokeDexRand.pick(lastToastPokeId);
      lastToastPokeId = pk.id;
      return pk;
    }
    const id = Math.floor(Math.random() * 1000) + 1;
    lastToastPokeId = id;
    const hue = Math.round((id * 137.508) % 360);
    return {
      id,
      code: `#${String(id).padStart(3, '0')}`,
      name: `Pokémon #${id}`,
      label: `#${String(id).padStart(3, '0')} POKÉMON`,
      url: `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/${id}.png`,
      color: `hsl(${hue}, 82%, 56%)`,
      glow: `hsla(${hue}, 82%, 56%, 0.48)`,
    };
  }

  const PRESETS = {
    ok: { badge: 'HOÀN TẤT', icon: 'fa-solid fa-circle-check' },
    warn: { badge: 'LƯU Ý', icon: 'fa-solid fa-bolt' },
    err: { badge: 'CẢNH BÁO', icon: 'fa-solid fa-triangle-exclamation' },
    info: { badge: 'POKELAB', icon: 'fa-solid fa-circle-info' },
  };

  const MAX_VISIBLE = 4;

  function stripTags(s) {
    const tmp = document.createElement('div');
    tmp.innerHTML = String(s == null ? '' : s);
    return (tmp.textContent || tmp.innerText || '').trim();
  }

  function detectTone(plainText, explicit) {
    if (explicit && PRESETS[explicit]) return explicit;
    const t = String(plainText || '').toLowerCase();
    if (/lỗi|không thể|thất bại|đã đầy|chưa lưu được|error|trống|chưa cho đọc|cảnh báo/.test(t)) return 'err';
    if (/cần ít nhất|lưu ý|còn thiếu|chưa chọn|chưa có|chưa nhận diện|giới hạn|tạm dừng|nhớ sao lưu/.test(t)) return 'warn';
    if (/đã copy|đã sao lưu|đã lưu|đã khôi phục|đã nhập|đã xuất|đã xoá|đã xóa|đã chuyển|đã áp dụng|đã tạo|đã tải|thành công|hoàn tất|ok\b/.test(t)) return 'ok';
    return 'info';
  }

  function ensureStack() {
    let stack = document.getElementById('pkToastStack');
    if (!stack) {
      stack = document.createElement('div');
      stack.id = 'pkToastStack';
      stack.className = 'no-print';
      stack.setAttribute('aria-live', 'polite');
      document.body.appendChild(stack);
    }
    return stack;
  }

  function removeCard(card) {
    if (!card || card._removing) return;
    card._removing = true;
    clearTimeout(card._timer);
    card.classList.add('pkt-out');
    setTimeout(() => card.remove(), 220);
  }

  window.showPokeToast = function showPokeToast(msg, opts) {
    if (!document.body) return null;
    const o = opts || {};
    const rawStr = String(msg == null ? '' : msg);
    const plain = stripTags(rawStr);
    if (!plain) return null;

    const tone = detectTone(plain, o.tone);
    const preset = PRESETS[tone] || PRESETS.info;
    const pk = randomPoke();
    const pokeLabel = o.poke || pk.label;
    const pokeSprite = o.sprite || pk.sprite;
    const dur = Number(o.duration) > 0 ? Number(o.duration) : (tone === 'err' ? 5000 : tone === 'warn' ? 4200 : 3400);
    const stack = ensureStack();

    // Dedupe identical active toast so spam clicks stay clean
    const dup = Array.from(stack.children).find((el) => el._plain === plain && !el._removing);
    if (dup) {
      dup.remove();
    }

    while (stack.children.length >= MAX_VISIBLE) {
      removeCard(stack.firstElementChild);
    }

    const card = document.createElement('div');
    card.className = `pkt-card tone-${tone}`;
    card.setAttribute('role', tone === 'err' ? 'alert' : 'status');
    card.style.setProperty('--pkt-dur', `${dur}ms`);
    card._plain = plain;

    const spBox = document.createElement('div');
    spBox.className = 'pkt-sprite-box';
    const img = document.createElement('img');
    img.className = 'pkt-sprite';
    img.dataset.pkRandDone = '1';
    img.alt = pokeLabel;
    img.loading = 'eager';
    img.onerror = () => {
      img.remove();
      const ic = document.createElement('i');
      ic.className = `pkt-fallback-ic ${preset.icon}`;
      spBox.appendChild(ic);
    };
    spBox.appendChild(img);

    const body = document.createElement('div');
    body.className = 'pkt-body';

    const meta = document.createElement('div');
    meta.className = 'pkt-meta';
    const badge = document.createElement('span');
    badge.className = 'pkt-badge';
    badge.textContent = o.badge || preset.badge;
    const poke = document.createElement('span');
    poke.className = 'pkt-poke';
    poke.textContent = pokeLabel;

    // Harmonize toast accent color & glow with this random Pokémon (1..1000)!
    if (window.PokeDexRand && !o.sprite) {
      window.PokeDexRand.bindImageWithColor(img, card, pk, {
        vars: ['--pkt-c'],
        onPalette: (pal) => {
          card.style.setProperty('--pkt-c', pal.hex);
          card.style.setProperty('--pkt-glow', pal.glow);
        },
        onName: (lbl) => {
          if (!o.poke) poke.textContent = lbl;
        },
      });
    } else {
      img.src = pokeSprite;
    }
    meta.appendChild(badge);
    meta.appendChild(poke);

    const msgEl = document.createElement('div');
    msgEl.className = 'pkt-msg';
    if (o.html) msgEl.innerHTML = rawStr;
    else msgEl.textContent = plain;

    body.appendChild(meta);
    body.appendChild(msgEl);

    const closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.className = 'pkt-x';
    closeBtn.setAttribute('aria-label', 'Đóng thông báo');
    closeBtn.textContent = '✕';
    closeBtn.onclick = () => removeCard(card);

    const bar = document.createElement('div');
    bar.className = 'pkt-bar';
    bar.appendChild(document.createElement('i'));

    card.appendChild(spBox);
    card.appendChild(body);
    card.appendChild(closeBtn);
    card.appendChild(bar);
    stack.appendChild(card);

    // Pause auto-dismiss while hovering
    let remaining = dur;
    let startedAt = Date.now();
    const startTimer = () => {
      clearTimeout(card._timer);
      startedAt = Date.now();
      card._timer = setTimeout(() => removeCard(card), remaining);
    };
    card.addEventListener('mouseenter', () => {
      clearTimeout(card._timer);
      remaining = Math.max(600, remaining - (Date.now() - startedAt));
    });
    card.addEventListener('mouseleave', startTimer);
    startTimer();

    return card;
  };
})();
