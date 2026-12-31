/* PokéLab Studio — Lightweight PWA & Offline status helper */
(function initPokePwa() {
  if (window.__pokePwaInit) return;
  window.__pokePwaInit = true;

  let deferredInstall = null;
  let waitingWorker = null;
  let toastEl = null;
  let hideTimer = null;

  function ensureCss() {
    if (document.getElementById('pkPwaCss')) return;
    const st = document.createElement('style');
    st.id = 'pkPwaCss';
    st.textContent = `
      #pkPwaBanner{
        position:fixed;left:50%;top:64px;transform:translateX(-50%);z-index:99990;
        display:inline-flex;align-items:center;gap:9px;padding:7px 13px;border-radius:999px;
        background:rgba(10,19,40,.92);color:#F1F5F9;border:1.5px solid rgba(56,189,248,.48);
        box-shadow:0 14px 32px -12px rgba(0,0,0,.62);backdrop-filter:blur(10px);
        font-family:'Be Vietnam Pro',system-ui,sans-serif;font-size:12px;font-weight:700;
        max-width:92vw;white-space:nowrap;animation:pkPwaIn .22s ease;
      }
      @keyframes pkPwaIn{from{opacity:0;transform:translate(-50%,-8px)}to{opacity:1;transform:translate(-50%,0)}}
      #pkPwaBanner.ok{border-color:#10B981;color:#D1FAE5}
      #pkPwaBanner.warn{border-color:#F59E0B;color:#FEF3C7}
      #pkPwaBanner.upd{border-color:#38BDF8;color:#E0F2FE}
      #pkPwaBanner .pkp-dot{width:8px;height:8px;border-radius:50%;background:#F59E0B;flex-shrink:0;box-shadow:0 0 8px currentColor}
      #pkPwaBanner.ok .pkp-dot{background:#10B981}
      #pkPwaBanner.upd .pkp-dot{background:#38BDF8}
      #pkPwaBanner button{
        border:0;border-radius:999px;padding:3px 10px;font-size:11px;font-weight:800;cursor:pointer;
        background:#0EA5E9;color:#fff;font-family:inherit;
      }
      #pkPwaBanner button:hover{filter:brightness(1.08)}
      #pkPwaBanner button.ghost{background:transparent;color:#94A3B8;padding:2px 6px}
      /* Persistent Online / Offline Status Pill */
      #pkNetPill{
        position:fixed;left:16px;bottom:64px;z-index:99979;
        display:inline-flex;align-items:center;gap:6px;height:30px;padding:0 10px;
        border-radius:8px;border:1px solid rgba(16,185,129,.36);
        background:rgba(11,18,36,.92);color:#D1FAE5;
        font-family:'JetBrains Mono',ui-monospace,monospace;font-size:10.5px;font-weight:700;
        letter-spacing:.04em;cursor:pointer;
        box-shadow:0 8px 20px -10px rgba(0,0,0,.65);
        transition:border-color .18s ease,color .18s ease,background .18s ease,transform .14s ease,left .16s ease;
        user-select:none;
      }
      html:not([data-theme="dark"]) #pkNetPill{
        background:rgba(255,255,255,.96);color:#065F46;border-color:rgba(16,185,129,.42);
      }
      #pkNetPill:hover{transform:translateY(-1px)}
      #pkNetPill.in-nav{
        position:static!important;left:auto!important;bottom:auto!important;
        border-radius:999px;height:30px;padding:0 10px;flex-shrink:0;white-space:nowrap;
        z-index:auto;box-shadow:0 3px 10px -6px rgba(15,42,102,.24);
      }
      @media (max-width:640px){
        #pkNetPill.in-nav .pkn-lbl{display:none}
        #pkNetPill.in-nav{padding:0 8px}
      }
      #pkNetPill .pkn-dot{
        width:7px;height:7px;border-radius:50%;background:#10B981;flex-shrink:0;
      }
      #pkNetPill .pkn-ico{
        width:12px;height:12px;flex-shrink:0;display:block;
      }
      #pkNetPill.is-offline{
        border-color:rgba(245,158,11,.68);color:#FDE68A;
        background:rgba(28,18,8,.94);
      }
      html:not([data-theme="dark"]) #pkNetPill.is-offline{
        background:#FFFBEB;color:#92400E;border-color:rgba(217,119,6,.55);
      }
      #pkNetPill.is-offline .pkn-dot{
        background:#F59E0B;
        animation:pkNetPulse 2s ease-in-out infinite;
      }
      @keyframes pkNetPulse{
        0%,100%{opacity:1;transform:scale(1)}
        50%{opacity:.45;transform:scale(.85)}
      }
      html[data-gfx-lvl="1"] #pkNetPill .pkn-dot,
      html[data-gfx-lvl="2"] #pkNetPill .pkn-dot{animation:none!important}
      @media print{#pkPwaBanner,#pkNetPill{display:none!important}}
    `;
    document.head.appendChild(st);
  }

  function removeBanner() {
    clearTimeout(hideTimer);
    if (toastEl) {
      toastEl.remove();
      toastEl = null;
    }
  }

  function showBanner(kind, text, actionLabel, onAction, autoHideMs) {
    if (!document.body) return;
    ensureCss();
    removeBanner();
    const el = document.createElement('div');
    el.id = 'pkPwaBanner';
    el.className = kind || '';
    el.setAttribute('role', 'status');

    const dot = document.createElement('span');
    dot.className = 'pkp-dot';
    el.appendChild(dot);

    const msg = document.createElement('span');
    msg.textContent = text;
    el.appendChild(msg);

    if (actionLabel && typeof onAction === 'function') {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.textContent = actionLabel;
      btn.onclick = () => onAction();
      el.appendChild(btn);
    }

    const closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.className = 'ghost';
    closeBtn.setAttribute('aria-label', 'Đóng');
    closeBtn.textContent = '✕';
    closeBtn.onclick = removeBanner;
    el.appendChild(closeBtn);

    document.body.appendChild(el);
    toastEl = el;

    if (autoHideMs > 0) {
      hideTimer = setTimeout(removeBanner, autoHideMs);
    }
  }

  // ---------- Persistent Online / Offline Indicator Pill ----------
  let netPill = null;
  const WIFI_ON_SVG = '<svg class="pkn-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.55a11 11 0 0 1 14.08 0"/><path d="M1.42 9a16 16 0 0 1 21.16 0"/><path d="M8.53 16.11a6 6 0 0 1 6.95 0"/><line x1="12" y1="20" x2="12.01" y2="20"/></svg>';
  const WIFI_OFF_SVG = '<svg class="pkn-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="1" y1="1" x2="23" y2="23"/><path d="M16.72 11.06A10.94 10.94 0 0 1 19 12.55"/><path d="M5 12.55a10.94 10.94 0 0 1 5.17-2.39"/><path d="M10.71 5.05A16 16 0 0 1 22.58 9"/><path d="M1.42 9a15.91 15.91 0 0 1 4.7-2.88"/><path d="M8.53 16.11a6 6 0 0 1 6.95 0"/><line x1="12" y1="20" x2="12.01" y2="20"/></svg>';

  function dockNetPill() {
    if (!netPill) return false;
    const rs = document.getElementById('rsGlobalPill');
    if (!rs || !rs.parentElement) return false;
    const gfx = document.getElementById('pkGfxFab');
    const anchor = (gfx && gfx.parentElement === rs.parentElement) ? gfx : rs;
    if (netPill.previousElementSibling !== anchor) {
      anchor.after(netPill);
    }
    netPill.classList.add('in-nav');
    return true;
  }

  function positionNetPill() {
    if (!netPill) return;
    if (dockNetPill()) return;
    netPill.classList.remove('in-nav');
    const gfx = document.getElementById('pkGfxFab');
    if (gfx && !gfx.classList.contains('in-nav')) {
      const r = gfx.getBoundingClientRect();
      if (r.width > 0) {
        netPill.style.left = `${Math.round(r.right + 8)}px`;
        netPill.style.bottom = '64px';
        return;
      }
    }
    const donate = document.getElementById('pokeDonateFab');
    if (donate) {
      netPill.style.left = '16px';
      netPill.style.bottom = '64px';
    } else {
      netPill.style.left = '16px';
      netPill.style.bottom = '16px';
    }
  }

  // Real connectivity tracker (never trusts Windows/Chromium navigator.onLine alone!)
  let netOnline = navigator.onLine !== false;
  let netProbing = false;
  let netTimer = null;
  const isLocalHost = /^(localhost|127\.0\.0\.1|::1)$/i.test(location.hostname || '');

  function setRealNet(online, isInitial) {
    const next = Boolean(online);
    const changed = next !== netOnline;
    netOnline = next;
    window.__pokeNetOnline = next;
    renderNetPill();
    if (changed || isInitial) {
      window.dispatchEvent(new CustomEvent('pokelab:net-change', { detail: { online: next } }));
      if (!next) {
        notifyNetState(false, isInitial);
      } else if (!isInitial) {
        notifyNetState(true, false);
      }
    }
    scheduleNetProbe();
  }

  async function probeRealNet() {
    if (netProbing) return netOnline;
    if (navigator.onLine === false) {
      setRealNet(false, false);
      return false;
    }
    if (location.protocol !== 'http:' && location.protocol !== 'https:') {
      return netOnline;
    }
    netProbing = true;
    const ctrl = new AbortController();
    const to = setTimeout(() => ctrl.abort(), 3200);
    const ts = Date.now();
    try {
      const apiBase = String(window.AI_STUDIO_API_BASE || '').trim().replace(/\/+$/, '');
      if (isLocalHost && apiBase) {
        await fetch(`${apiBase}/api/health?__netprobe=${ts}`, { method: 'GET', mode: 'no-cors', cache: 'no-store', signal: ctrl.signal });
      } else if (isLocalHost) {
        await fetch(`https://pokelabstudio.vercel.app/manifest.json?__netprobe=${ts}`, { method: 'GET', mode: 'no-cors', cache: 'no-store', signal: ctrl.signal });
      } else {
        const res = await fetch(`/manifest.json?__netprobe=${ts}`, { method: 'HEAD', cache: 'no-store', signal: ctrl.signal });
        if (!res.ok && res.status >= 500) throw new Error(`HTTP ${res.status}`);
      }
      clearTimeout(to);
      netProbing = false;
      setRealNet(true, false);
      return true;
    } catch (_) {
      clearTimeout(to);
      netProbing = false;
      setRealNet(false, false);
      return false;
    }
  }

  function scheduleNetProbe() {
    clearTimeout(netTimer);
    if (document.hidden) return;
    // Fast re-check (6s) when Offline so recovery feels instant; gentle (15s) when Online
    netTimer = setTimeout(() => { probeRealNet(); }, netOnline ? 15000 : 6000);
  }

  window.__checkNetNow = probeRealNet;
  window.__setNetStatus = (online) => setRealNet(online, false);

  function renderNetPill() {
    if (!netPill) return;
    const online = netOnline;
    netPill.classList.toggle('is-offline', !online);
    netPill.setAttribute('aria-label', online ? 'Trạng thái mạng: Online' : 'Trạng thái mạng: Offline');
    netPill.title = online
      ? 'Đang Online — Bấm để kiểm tra lại kết nối. Mọi tính năng máy chủ, AI & C++/Python đều sẵn sàng.'
      : 'Đang Offline — Bấm để thử kết nối lại. Soạn đề, In PDF/Word, Sinh test JS, Stress JS, Checker JS & .zip vẫn chạy bình thường!';
    netPill.innerHTML = `<span class="pkn-dot"></span>${online ? WIFI_ON_SVG : WIFI_OFF_SVG}<span class="pkn-lbl">${online ? 'ONLINE' : 'OFFLINE'}</span>`;
    positionNetPill();
  }

  function notifyNetState(online, isInitial) {
    renderNetPill();
    if (!online) {
      const msg = 'Đang Offline — Sinh test JS, Stress JS & Soạn đề vẫn chạy bình thường!';
      if (typeof window.showPokeToast === 'function' && !isInitial) {
        window.showPokeToast(msg, { tone: 'warn', title: 'CHẾ ĐỘ OFFLINE', duration: 5200 });
      }
      showBanner('warn', msg, null, null, 0);
    } else if (!isInitial) {
      const msg = 'Đã kết nối mạng trở lại! Server & AI sẵn sàng.';
      if (typeof window.showPokeToast === 'function') {
        window.showPokeToast(msg, { tone: 'ok', title: 'ĐÃ ONLINE', duration: 3500 });
      }
      showBanner('ok', msg, null, null, 3500);
    }
  }

  function mountNetPill() {
    if (!document.body || document.getElementById('pkNetPill')) return;
    ensureCss();
    netPill = document.createElement('button');
    netPill.type = 'button';
    netPill.id = 'pkNetPill';
    netPill.className = 'no-print';
    netPill.onclick = async () => {
      netPill.title = 'Đang kiểm tra kết nối mạng…';
      const online = await probeRealNet();
      const text = online
        ? 'Đang Online — Kết nối ổn định. C++ / Python, AI & xuất PDF máy chủ hoạt động bình thường.'
        : 'Đang Offline — Bạn vẫn dùng mượt: Sinh test JS (khối / gen.js), Stress JS (Worker), Checker JS, Soạn đề & xuất .zip!';
      if (typeof window.showPokeToast === 'function') {
        window.showPokeToast(text, { tone: online ? 'ok' : 'warn', title: online ? 'MẠNG ONLINE' : 'CHẾ ĐỘ OFFLINE', duration: 4800 });
      } else {
        showBanner(online ? 'ok' : 'warn', text, null, null, online ? 3500 : 0);
      }
    };
    document.body.appendChild(netPill);
    renderNetPill();
    // Re-align once #pkGfxFab mounts or updates width (e.g. AUTO · 5 ↔ MANUAL · 10)
    setTimeout(positionNetPill, 150);
    setTimeout(positionNetPill, 700);
    window.addEventListener('resize', positionNetPill);
    window.addEventListener('pokelab:rs-mounted', () => dockNetPill());
    window.addEventListener('pokelab:gfx-change', () => setTimeout(positionNetPill, 30));
  }

  // Live online / offline awareness — combines browser events + active probe + failed API signals
  window.addEventListener('offline', () => setRealNet(false, false));
  window.addEventListener('online', () => { probeRealNet(); });
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) probeRealNet();
    else clearTimeout(netTimer);
  });
  window.addEventListener('render-status-update', (e) => {
    if (e.detail && e.detail.ok === false && !e.detail.offline && netOnline) {
      probeRealNet();
    }
  });

  const onReady = () => {
    mountNetPill();
    if (!navigator.onLine) {
      setRealNet(false, true);
    } else {
      probeRealNet();
    }
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', onReady);
  else onReady();

  // Install prompt API hook
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferredInstall = e;
    window.__pwaCanInstall = true;
    window.dispatchEvent(new CustomEvent('pokelab:pwa-installable'));
  });
  window.addEventListener('appinstalled', () => {
    deferredInstall = null;
    window.__pwaCanInstall = false;
    showBanner('ok', 'Đã cài đặt PokéLab Studio thành ứng dụng!', null, null, 3500);
  });
  window.__pwaInstall = async function () {
    if (!deferredInstall) return false;
    deferredInstall.prompt();
    const res = await deferredInstall.userChoice.catch(() => null);
    deferredInstall = null;
    window.__pwaCanInstall = false;
    return Boolean(res && res.outcome === 'accepted');
  };

  // Register Service Worker safely (HTTPS or localhost only, never inside file://)
  const canSW = 'serviceWorker' in navigator && (
    location.protocol === 'https:' ||
    location.hostname === 'localhost' ||
    location.hostname === '127.0.0.1'
  );
  if (!canSW) return;

  window.addEventListener('load', () => {
    navigator.serviceWorker
      .register('/sw.js', { scope: '/' })
      .then((reg) => {
        if (reg.waiting) {
          waitingWorker = reg.waiting;
          showBanner('upd', 'Có phiên bản PokéLab Studio mới!', 'Cập nhật', () => {
            waitingWorker.postMessage({ type: 'SKIP_WAITING' });
          }, 0);
        }
        reg.addEventListener('updatefound', () => {
          const nw = reg.installing;
          if (!nw) return;
          nw.addEventListener('statechange', () => {
            if (nw.state === 'installed' && navigator.serviceWorker.controller) {
              waitingWorker = nw;
              showBanner('upd', 'Có phiên bản PokéLab Studio mới!', 'Cập nhật', () => {
                waitingWorker.postMessage({ type: 'SKIP_WAITING' });
              }, 0);
            }
          });
        });
      })
      .catch(() => {
        // Ignore registration errors in restricted previews
      });

    let refreshing = false;
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (refreshing) return;
      refreshing = true;
      location.reload();
    });
  });
})();
