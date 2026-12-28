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
      @media print{#pkPwaBanner{display:none!important}}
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

  // Live online / offline awareness
  let wasOffline = !navigator.onLine;
  window.addEventListener('offline', () => {
    wasOffline = true;
    showBanner('warn', 'Đang mất mạng — chế độ Offline bật, bạn vẫn soạn & in đề bình thường!', null, null, 0);
  });
  window.addEventListener('online', () => {
    if (wasOffline) {
      wasOffline = false;
      showBanner('ok', 'Đã kết nối mạng trở lại!', null, null, 3500);
    }
  });
  if (!navigator.onLine) {
    const showInitOffline = () => showBanner('warn', 'Đang ở chế độ Offline — vẫn soạn & in đề mượt!', null, null, 0);
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', showInitOffline);
    else showInitOffline();
  }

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
