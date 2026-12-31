/* =====================================================================
 * Global Unified Render Status Bar & Anti-Waste Manager — PokéLab Studio
 * - Mounts cleanly in header/topbar of ALL 4 pages (/, /sinhtest-studio,
 *   /stress-test, /huong-dan.html)
 * - Cross-tab localStorage cache (TTL 60s) + single in-flight dedupe
 *   so switching pages or mounting multiple widgets sends ONLY 1 request!
 * - Adaptive polling: every 3 min when Online (instead of 45s spam!)
 * - Auto-wakes sleeping Render gently with backoff (remote host only)
 * - Interactive popover: RAM meter, Gemini/Python/g++/Worker chips,
 *   Manual Check, Wake, and 1-click "Giải phóng RAM" (/api/sinhtest/gc)
 * Exposes window.__renderStatus & backwards-compatible window.__renderWake
 * ===================================================================== */
(function () {
  'use strict';

  if (window.__renderStatus) return;

  const apiBase = String(window.AI_STUDIO_API_BASE || '').trim().replace(/\/+$/, '');
  const healthUrl = `${apiBase}/api/health`;
  const gcUrl = `${apiBase}/api/sinhtest/gc`;
  const isRemoteHost =
    Boolean(apiBase) ||
    Boolean(location.hostname && !/^(localhost|127\.0\.0\.1|::1)$/i.test(location.hostname));

  const CACHE_KEY = 'pokelab_render_health_v1';
  const CACHE_TTL_MS = 60_000;          // Share health across pages/tabs for 60s
  const ONLINE_POLL_MS = 180_000;       // Re-check every 3 min when Online (cuts spam ~75%)
  const ONLINE_STALE_MS = 150_000;      // Only poll if cache is older than 2.5 min
  const TAB_WAKE_AFTER_MS = 10 * 60_000;// Check again if returning after >10 min idle
  const WAKE_DELAYS_MS = [3500, 4500, 5500, 6500, 7000];
  const MAX_WAKE_ATTEMPTS = 12;

  const srvName = apiBase ? 'Render' : 'Server';
  const okName = apiBase ? 'Render' : 'Local';

  let state = 'checking'; // 'checking' | 'ok' | 'warn' | 'err' | 'waking'
  let lastData = null;
  let lastMs = 0;
  let lastAt = 0;
  let waking = false;
  let wakeCancelled = false;
  let userCancelledWake = false;
  let wakeCtrl = null;
  let wakeTick = null;
  let wakeAttempt = 0;
  let wakeStartedAt = 0;
  let inflight = null;
  let pillEl = null;
  let popEl = null;

  function readCache() {
    try {
      const c = JSON.parse(localStorage.getItem(CACHE_KEY) || 'null');
      if (c && c.data && typeof c.at === 'number' && c.apiBase === apiBase) return c;
    } catch {}
    return null;
  }

  function writeCache(data, ms) {
    try {
      localStorage.setItem(CACHE_KEY, JSON.stringify({ data, ms, at: Date.now(), apiBase }));
    } catch {}
  }

  function ageText(ts) {
    if (!ts) return 'chưa kiểm tra';
    const sec = Math.max(0, Math.floor((Date.now() - ts) / 1000));
    if (sec < 5) return 'vừa xong';
    if (sec < 60) return `${sec}s trước`;
    return `${Math.floor(sec / 60)} phút trước`;
  }

  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function findMountTarget() {
    // 1. Main Editor (index.html)
    const brandTitle = document.querySelector('header.poke-topbar .poke-title');
    if (brandTitle && brandTitle.parentElement && brandTitle.parentElement.parentElement) {
      return { host: brandTitle.parentElement.parentElement, mode: 'append' };
    }
    // 2. Sinh Test Studio (sinh-test-trinh-duyet.html) — prefer dedicated top-right status strip!
    const tgStatus = document.getElementById('tgStatusStrip');
    if (tgStatus) {
      const old = document.getElementById('tgSrvPill');
      if (old) old.style.display = 'none';
      return { host: tgStatus, mode: 'prepend' };
    }
    const tgRight = document.querySelector('.tg-h-right');
    if (tgRight) {
      const old = document.getElementById('tgSrvPill');
      if (old) old.style.display = 'none';
      return { host: tgRight, mode: 'prepend' };
    }
    // 3. Stress Test Arena (stress-test.html)
    const stRight = document.querySelector('.st-nav-r');
    if (stRight) {
      const old = document.getElementById('stSrvPill');
      if (old) old.style.display = 'none';
      return { host: stRight, mode: 'prepend' };
    }
    // 4. Field Guide (huong-dan.html)
    const gActs = document.querySelector('.g-nav-acts');
    if (gActs) {
      return { host: gActs, mode: 'prepend' };
    }
    return null;
  }

  function ensurePill() {
    if (pillEl && document.body.contains(pillEl)) return pillEl;
    const t = findMountTarget();
    if (!t) return null;
    pillEl = document.createElement('button');
    pillEl.type = 'button';
    pillEl.id = 'rsGlobalPill';
    pillEl.className = 'rs-pill checking no-print';
    pillEl.setAttribute('aria-label', 'Quản lý trạng thái Render');
    pillEl.innerHTML =
      '<span class="rs-dot"></span>' +
      '<span class="rs-txt">Đang kiểm tra…</span>' +
      '<span class="rs-ram" style="display:none"><span class="rs-ram-bar"><span class="rs-ram-fill"></span></span><span class="rs-ram-t"></span></span>';
    pillEl.addEventListener('click', (e) => {
      e.stopPropagation();
      if (popEl) closePopover();
      else openPopover();
    });
    if (t.mode === 'prepend') t.host.prepend(pillEl);
    else t.host.appendChild(pillEl);
    window.dispatchEvent(new CustomEvent('pokelab:rs-mounted', { detail: pillEl }));
    return pillEl;
  }

  function renderPill() {
    const p = ensurePill();
    if (!p) return;
    p.className = `rs-pill ${state} no-print`;
    const txt = p.querySelector('.rs-txt');
    const ramWrap = p.querySelector('.rs-ram');
    const ramFill = p.querySelector('.rs-ram-fill');
    const ramTxt = p.querySelector('.rs-ram-t');

    if (state === 'waking') {
      const sec = Math.max(1, Math.floor((Date.now() - wakeStartedAt) / 1000));
      txt.textContent = `${srvName}: đánh thức ${wakeAttempt}/${MAX_WAKE_ATTEMPTS} (${sec}s)`;
      ramWrap.style.display = 'none';
    } else if (state === 'checking') {
      txt.textContent = `${srvName}: kiểm tra…`;
      ramWrap.style.display = 'none';
    } else if (state === 'ok' || state === 'warn') {
      txt.textContent = state === 'warn'
        ? `${okName}: thiếu key · ${lastMs}ms`
        : `${okName}: Online · ${lastMs}ms`;
      const mem = lastData && lastData.memory;
      if (mem && typeof mem.freePct === 'number') {
        const c = mem.freePct >= 40 ? '#10B981' : mem.freePct >= 20 ? '#F59E0B' : '#EF4444';
        ramWrap.style.display = 'inline-flex';
        ramFill.style.width = `${Math.max(4, Math.min(100, mem.freePct))}%`;
        ramFill.style.backgroundColor = c;
        ramTxt.textContent = `${mem.freePct}%`;
        ramTxt.style.color = c;
      } else {
        ramWrap.style.display = 'none';
      }
    } else {
      txt.textContent = `${srvName}: ${isRemoteHost ? 'Đang ngủ' : 'Offline'}`;
      ramWrap.style.display = 'none';
    }
    p.setAttribute('data-ptip', `Quản lý trạng thái ${srvName} & RAM — bấm để mở bảng điều khiển`);
    if (popEl) renderPopoverBody();
  }

  function closePopover() {
    if (popEl) { popEl.remove(); popEl = null; }
    document.removeEventListener('pointerdown', onOutsidePop, true);
    document.removeEventListener('keydown', onPopKey);
  }
  function onOutsidePop(e) {
    if (!popEl) return;
    if (popEl.contains(e.target) || (pillEl && pillEl.contains(e.target))) return;
    closePopover();
  }
  function onPopKey(e) {
    if (e.key === 'Escape') closePopover();
  }

  function renderPopoverBody() {
    if (!popEl) return;
    const badgeMap = {
      ok: ['ONLINE', 'ok'],
      warn: ['THIẾU KEY', 'warn'],
      waking: ['ĐANG ĐÁNH THỨC', 'waking'],
      checking: ['ĐANG PING', 'waking'],
      err: [isRemoteHost ? 'NGỦ / OFFLINE' : 'OFFLINE', 'err'],
    };
    const [bTxt, bCls] = badgeMap[state] || ['—', ''];
    const mem = lastData && lastData.memory;
    const st = lastData && lastData.sinhtest;
    const usedPct = mem && typeof mem.freePct === 'number' ? Math.max(0, Math.min(100, 100 - mem.freePct)) : 0;
    const ramCol = mem && mem.freePct >= 40 ? '#10B981' : mem && mem.freePct >= 20 ? '#F59E0B' : '#EF4444';

    const canGc = Boolean((state === 'ok' || state === 'warn') && st && st.running && !st.activeJobs);

    popEl.innerHTML = `
      <div class="rs-pop-bar"></div>
      <div class="rs-pop-head">
        <div class="rs-pop-title"><i class="fa-solid fa-server"></i><span>${esc(srvName)} Status</span></div>
        <span class="rs-pop-badge ${bCls}">${bTxt}${lastMs && (state === 'ok' || state === 'warn') ? ` · ${lastMs}ms` : ''}</span>
      </div>
      <div class="rs-pop-body">
        ${mem && typeof mem.totalMB === 'number' ? `
          <div class="rs-mem-box">
            <div class="rs-mem-row"><span>RAM máy chủ</span><span style="color:${ramCol}">Trống ${mem.freePct}% (${mem.usedMB}/${mem.totalMB} MB)</span></div>
            <div class="rs-mem-track"><div class="rs-mem-fill" style="width:${usedPct}%;background:${ramCol}"></div></div>
          </div>
        ` : `<div class="rs-mem-box"><div class="rs-mem-row" style="margin:0"><span>RAM máy chủ</span><span style="color:#64748B">Chưa có dữ liệu</span></div></div>`}
        <div class="rs-grid">
          <div class="rs-chip">
            <small>Gemini AI</small>
            <b class="${lastData ? (lastData.configured ? 'ok' : 'warn') : 'err'}">${lastData ? (lastData.configured ? 'Sẵn sàng' : 'Thiếu API Key') : 'Chưa kết nối'}</b>
          </div>
          <div class="rs-chip">
            <small>Biên dịch</small>
            <b class="${st && st.ready ? 'ok' : 'err'}">${st ? (st.ready ? (st.cppSupported ? 'g++ & Python' : 'Python') : 'Thiếu môi trường') : '—'}</b>
          </div>
          <div class="rs-chip">
            <small>Worker Sinh Test</small>
            <b class="${st && st.running ? 'warn' : 'ok'}">${st ? (st.running ? (st.activeJobs ? `${st.activeJobs} job chạy` : 'Rảnh (có thể dọn)') : 'Đã nghỉ (nhẹ RAM)') : '—'}</b>
          </div>
          <div class="rs-chip">
            <small>Model AI</small>
            <b>${esc((lastData && lastData.model) || '—').slice(0, 22)}</b>
          </div>
        </div>
        <div class="rs-meta"><i class="fa-solid fa-bolt"></i><span>Cập nhật ${ageText(lastAt)} · cache chung 60s giữa các tab</span></div>
      </div>
      <div class="rs-acts">
        <button type="button" class="rs-btn" id="rsActPing"><i class="fa-solid fa-rotate"></i> Kiểm tra</button>
        <button type="button" class="rs-btn pri" id="rsActWake">${waking ? '<i class="fa-solid fa-stop"></i> Dừng' : '<i class="fa-solid fa-bolt"></i> Đánh thức'}</button>
        <button type="button" class="rs-btn gc" id="rsActGc" ${canGc ? '' : 'disabled'} title="Dừng worker Python rảnh để giải phóng RAM Render"><i class="fa-solid fa-broom"></i> Dọn RAM</button>
      </div>
    `;

    popEl.querySelector('#rsActPing').onclick = () => check({ force: true, allowAutoWake: false });
    popEl.querySelector('#rsActWake').onclick = () => {
      if (waking) cancelWake();
      else wake();
    };
    popEl.querySelector('#rsActGc').onclick = async () => {
      const btn = popEl.querySelector('#rsActGc');
      btn.disabled = true;
      btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Đang dọn';
      try {
        await fetch(gcUrl, { method: 'POST', cache: 'no-store' });
        await check({ force: true, allowAutoWake: false });
      } catch {
        btn.disabled = false;
        btn.innerHTML = '<i class="fa-solid fa-broom"></i> Dọn RAM';
      }
    };
  }

  function openPopover() {
    ensurePill();
    if (!pillEl) return;
    closePopover();
    popEl = document.createElement('div');
    popEl.className = 'rs-pop no-print';
    document.body.appendChild(popEl);
    renderPopoverBody();
    const r = pillEl.getBoundingClientRect();
    const pw = popEl.offsetWidth || 320;
    const left = Math.max(8, Math.min(window.innerWidth - pw - 8, r.left));
    const top = Math.min(window.innerHeight - 280, r.bottom + 8);
    popEl.style.left = `${Math.round(left)}px`;
    popEl.style.top = `${Math.max(8, Math.round(top))}px`;
    setTimeout(() => {
      document.addEventListener('pointerdown', onOutsidePop, true);
      document.addEventListener('keydown', onPopKey);
    }, 0);
  }

  function applyOnline(data, ms, fromCache) {
    lastData = data;
    lastMs = ms;
    if (!fromCache) {
      lastAt = Date.now();
      writeCache(data, ms);
    }
    state = data && data.configured === false ? 'warn' : 'ok';
    userCancelledWake = false;
    renderPill();
    window.dispatchEvent(new CustomEvent('render-status-update', { detail: { ok: true, state, data, ms, fromCache } }));
    window.dispatchEvent(new CustomEvent('render-online', { detail: data }));
  }

  async function probe(timeoutMs, externalCtrl) {
    const t0 = performance.now();
    const ctrl = externalCtrl || new AbortController();
    const to = setTimeout(() => ctrl.abort(), timeoutMs);
    try {
      const res = await fetch(healthUrl, { cache: 'no-store', signal: ctrl.signal });
      clearTimeout(to);
      const ms = Math.round(performance.now() - t0);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json().catch(() => ({}));
      return { ok: true, data, ms };
    } catch (err) {
      clearTimeout(to);
      return { ok: false, err };
    }
  }

  function stopWakeTimers() {
    if (wakeTick) { clearInterval(wakeTick); wakeTick = null; }
    if (wakeCtrl) { try { wakeCtrl.abort(); } catch {} wakeCtrl = null; }
  }

  function cancelWake() {
    if (!waking) return;
    wakeCancelled = true;
    userCancelledWake = true;
    waking = false;
    stopWakeTimers();
    state = 'err';
    renderPill();
  }

  async function wake() {
    if (waking || navigator.onLine === false || window.__pokeNetOnline === false) return;
    waking = true;
    wakeCancelled = false;
    userCancelledWake = false;
    wakeStartedAt = Date.now();
    wakeAttempt = 1;
    state = 'waking';
    renderPill();
    wakeTick = setInterval(() => { if (waking) renderPill(); }, 1000);

    // Fire lightweight root ping ONLY when actually waking a sleeping remote Render
    if (apiBase) {
      fetch(`${apiBase}/`, { mode: 'no-cors', cache: 'no-store' }).catch(() => {});
    }

    for (wakeAttempt = 1; wakeAttempt <= MAX_WAKE_ATTEMPTS; wakeAttempt++) {
      if (wakeCancelled) return;
      renderPill();
      wakeCtrl = new AbortController();
      const r = await probe(9000, wakeCtrl);
      wakeCtrl = null;
      if (wakeCancelled) return;
      if (r.ok) {
        waking = false;
        stopWakeTimers();
        applyOnline(r.data, r.ms, false);
        return;
      }
      if (wakeAttempt < MAX_WAKE_ATTEMPTS) {
        const delay = WAKE_DELAYS_MS[Math.min(WAKE_DELAYS_MS.length - 1, wakeAttempt - 1)];
        await new Promise((res) => setTimeout(res, delay));
      }
    }
    waking = false;
    stopWakeTimers();
    state = 'err';
    renderPill();
    window.dispatchEvent(new CustomEvent('render-status-update', { detail: { ok: false, state, data: null, ms: 0 } }));
  }

  async function check(opts) {
    const o = opts || {};
    const force = Boolean(o.force);
    const allowAutoWake = o.allowAutoWake !== undefined ? Boolean(o.allowAutoWake) : isRemoteHost;

    if (navigator.onLine === false || window.__pokeNetOnline === false) {
      if (waking) cancelWake();
      state = 'err';
      lastData = null;
      try { localStorage.removeItem(CACHE_KEY); } catch {}
      renderPill();
      window.dispatchEvent(new CustomEvent('render-status-update', { detail: { ok: false, offline: true, state, data: null, ms: 0 } }));
      return { ok: false, offline: true };
    }

    if (!force) {
      const c = readCache();
      if (c && Date.now() - c.at < CACHE_TTL_MS) {
        lastAt = c.at;
        applyOnline(c.data, c.ms, true);
        return { ok: true, data: c.data, ms: c.ms, fromCache: true };
      }
    }

    if (inflight) return inflight;
    if (waking) return { ok: false, waking: true };

    state = 'checking';
    renderPill();

    inflight = (async () => {
      const r = await probe(7000);
      inflight = null;
      if (r.ok) {
        applyOnline(r.data, r.ms, false);
        return { ok: true, data: r.data, ms: r.ms, fromCache: false };
      }
      state = 'err';
      renderPill();
      window.dispatchEvent(new CustomEvent('render-status-update', { detail: { ok: false, state, data: null, ms: 0 } }));
      if (typeof window.__checkNetNow === 'function') window.__checkNetNow();
      if (allowAutoWake && !userCancelledWake) wake();
      return { ok: false, err: r.err };
    })();

    return inflight;
  }

  // Sync pill across open browser tabs with ZERO extra HTTP requests
  window.addEventListener('storage', (e) => {
    if (e.key !== CACHE_KEY || !e.newValue) return;
    const c = readCache();
    if (c) {
      lastAt = c.at;
      applyOnline(c.data, c.ms, true);
    }
  });

  // Only re-check when returning after >10 min idle
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState !== 'visible' || waking || inflight) return;
    if (isRemoteHost && !userCancelledWake && (!lastAt || Date.now() - lastAt > TAB_WAKE_AFTER_MS)) {
      check({ force: false, allowAutoWake: true });
    }
  });

  // Smart low-frequency keep-fresh poll: every 3 min, ONLY when visible & cache stale (>2.5 min)
  setInterval(() => {
    if (document.visibilityState !== 'visible' || waking || inflight) return;
    const c = readCache();
    if (c && Date.now() - c.at < ONLINE_STALE_MS) return;
    if (state === 'err' && !isRemoteHost) return;
    check({ force: true, allowAutoWake: isRemoteHost && !userCancelledWake });
  }, ONLINE_POLL_MS);

  const api = {
    check,
    ping: (opts) => check({ force: true, allowAutoWake: opts && opts.allowAutoWake }),
    wake,
    cancel: cancelWake,
    getState: () => state,
    getData: () => lastData,
    getHealth: async (force) => {
      const r = await check({ force: Boolean(force), allowAutoWake: false });
      return r && r.ok ? r.data : null;
    },
    mount: ensurePill,
  };

  window.__renderStatus = api;
  window.__renderWake = api;

  window.addEventListener('pokelab:net-change', (e) => {
    const online = Boolean(e && e.detail && e.detail.online);
    if (!online) {
      if (waking) cancelWake();
      state = 'err';
      lastData = null;
      try { localStorage.removeItem(CACHE_KEY); } catch {}
      renderPill();
      window.dispatchEvent(new CustomEvent('render-status-update', { detail: { ok: false, offline: true, state, data: null, ms: 0 } }));
    } else {
      userCancelledWake = false;
      check({ force: true, allowAutoWake: isRemoteHost });
    }
  });
  window.addEventListener('offline', () => {
    if (waking) cancelWake();
    state = 'err';
    lastData = null;
    renderPill();
    window.dispatchEvent(new CustomEvent('render-status-update', { detail: { ok: false, offline: true, state, data: null, ms: 0 } }));
  });
  window.addEventListener('online', () => {
    userCancelledWake = false;
    check({ force: true, allowAutoWake: isRemoteHost });
  });

  function boot() {
    ensurePill();
    check({ force: false, allowAutoWake: isRemoteHost });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
