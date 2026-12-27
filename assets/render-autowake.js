/* =====================================================================
 * Silent Background Render Auto-Wake (for secondary studio pages)
 * Pre-warms remote Render backend as soon as /sinhtest-studio,
 * /stress-test, or /huong-dan.html opens so the server is ready
 * before the user runs compile/stress tests.
 * Zero UI clutter · Skips localhost/file:// automatically.
 * ===================================================================== */
(function () {
  'use strict';

  const apiBase = String(window.AI_STUDIO_API_BASE || '').trim().replace(/\/+$/, '');
  const isRemoteHost =
    Boolean(apiBase) ||
    Boolean(location.hostname && !/^(localhost|127\.0\.0\.1|::1)$/i.test(location.hostname));

  if (!isRemoteHost) return;

  const healthUrl = `${apiBase}/api/health`;
  const MAX_ATTEMPTS = 12;
  const RETRY_MS = 5000;
  const TIMEOUT_MS = 9000;

  let running = false;
  let online = false;

  async function probe() {
    const ctrl = new AbortController();
    const to = setTimeout(() => ctrl.abort(), TIMEOUT_MS);
    try {
      const res = await fetch(healthUrl, { cache: 'no-store', signal: ctrl.signal });
      clearTimeout(to);
      if (!res.ok) return false;
      const data = await res.json().catch(() => ({}));
      return { ok: true, data };
    } catch {
      clearTimeout(to);
      return false;
    }
  }

  async function wakeSilently() {
    if (running || online) return;
    running = true;

    if (apiBase) {
      fetch(`${apiBase}/`, { mode: 'no-cors', cache: 'no-store' }).catch(() => {});
    }

    for (let i = 0; i < MAX_ATTEMPTS; i++) {
      const r = await probe();
      if (r && r.ok) {
        online = true;
        running = false;
        window.dispatchEvent(new CustomEvent('render-online', { detail: r.data }));
        return;
      }
      if (i < MAX_ATTEMPTS - 1) {
        await new Promise((resolve) => setTimeout(resolve, RETRY_MS));
      }
    }
    running = false;
  }

  window.__renderAutoWake = {
    wake: wakeSilently,
    isOnline: () => online,
    isRunning: () => running,
  };

  wakeSilently();
})();
