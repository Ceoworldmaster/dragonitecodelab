/* PokéLab Studio Service Worker — Offline-ready static shell & CDN cache */
const SW_VERSION = 'pokelab-v112';
const SHELL_CACHE = `pokelab-shell-${SW_VERSION}`;
const RUNTIME_CACHE = `pokelab-runtime-${SW_VERSION}`;

const CLEAN_ROUTES = {
  '/': '/index.html',
  '/huong-dan': '/huong-dan.html',
  '/sinhtest-studio': '/sinh-test-trinh-duyet.html',
  '/stress-test': '/stress-test.html',
  '/pokelabstudiothanks': '/Pokelabstudiothanks.html',
  '/thanks': '/Pokelabstudiothanks.html',
};

const CORE_SHELL = [
  '/',
  '/index.html',
  '/huong-dan',
  '/huong-dan.html',
  '/sinhtest-studio',
  '/sinh-test-trinh-duyet.html',
  '/stress-test',
  '/stress-test.html',
  '/pokelabstudiothanks',
  '/Pokelabstudiothanks.html',
  '/sinhtest-loading.html',
  '/manifest.json',
  '/assets/img/logomain.png',
  '/assets/img/draco.webp',
  '/assets/img/logo.png',
  '/assets/img/daumoc.png',
  '/assets/js/theme-boot.js',
  '/assets/js/theme.js',
  '/assets/js/poke-random.js',
  '/assets/js/poke-graphics.js',
  '/assets/css/poke-graphics.css',
  '/assets/js/pwa-offline.js',
  '/assets/js/share-loader.js',
  '/assets/js/test-relay.js',
  '/assets/js/poke-qr.js',
  '/assets/js/exam-translate.js',
  '/assets/js/ui-i18n.js',
  '/assets/js/poke-toast.js',
  '/assets/css/poke-toast.css',
  '/assets/js/app-core.js',
  '/assets/js/exam-export-kit.js',
  '/assets/js/pokedex-studio.js',
  '/assets/js/sub-nav.js',
  '/assets/css/core.css',
  '/assets/css/print-base.css',
  '/assets/css/dark-obsidian.css',
  '/assets/css/main-glass-poke.css',
  '/assets/css/pokedex-studio.css',
  '/assets/css/poke-live-fx.css',
  '/assets/css/poke-radial.css',
  '/assets/js/poke-radial.js',
  '/assets/css/pokelab-fixes.css',
  '/assets/css/poke-footer-bar.css',
  '/assets/js/poke-footer-bar.js',
  '/assets/css/dark-mode-pro.css',
  '/assets/css/home-pro.css',
  '/assets/js/home-ux.js',
  '/assets/css/pdf-lightbox.css',
  '/assets/js/pdf-lightbox.js',
  '/assets/css/stress-pro.css',
  // Full offline cache for Sinh test JS & Stress test JS engines
  '/assets/js/testgen-browser.js',
  '/assets/js/testgen-stress.js',
  '/assets/js/stress-page.js',
  '/assets/js/checker-engine.js',
  '/assets/js/testgen-tour.js',
  '/assets/js/render-status.js',
  '/assets/js/poke-alert.js',
  '/assets/js/poke-tooltip.js',
  '/assets/js/poke-cursor.js',
  '/assets/js/poke-donate.js',
  '/assets/js/poke-live-fx.js',
  '/assets/css/testgen-browser.css',
  '/assets/css/testgen-glass-poke.css',
  '/assets/css/testgen-tour.css',
  '/assets/css/testgen-stress.css',
  '/assets/css/stress-page.css',
  '/assets/css/guide-v2.css',
  '/assets/css/guide-pro.css',
  '/assets/js/guide-v2.js',
  '/assets/css/poke-alert.css',
  '/assets/css/render-status.css',
  '/assets/css/poke-tooltip.css',
  '/assets/css/poke-cursor.css',
  '/assets/css/cosmic-fx.css',
];

const CACHEABLE_CDN_HOSTS = new Set([
  'cdn.tailwindcss.com',
  'fonts.googleapis.com',
  'fonts.gstatic.com',
  'cdn.jsdelivr.net',
  'cdnjs.cloudflare.com',
]);

function shouldBypass(url) {
  if (url.protocol !== 'http:' && url.protocol !== 'https:') return true;
  if (url.searchParams.has('__netprobe')) return true;
  if (url.pathname.startsWith('/api/')) return true;
  if (url.hostname.endsWith('.onrender.com')) return true;
  if (url.hostname === 'dragonitecodelab.onrender.com') return true;
  return false;
}

// Strip redirected flag so Chromium never rejects cached HTML on navigate requests (ERR_FAILED)
async function cleanResponse(resp) {
  if (!resp || !resp.redirected) return resp;
  const buf = await resp.clone().arrayBuffer();
  const headers = new Headers(resp.headers);
  return new Response(buf, { status: resp.status, statusText: resp.statusText, headers });
}

function fetchWithTimeout(request, ms, init) {
  const ctrl = new AbortController();
  const to = setTimeout(() => ctrl.abort(), ms);
  return fetch(request, Object.assign({ signal: ctrl.signal }, init || {})).finally(() => clearTimeout(to));
}

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(SHELL_CACHE).then(async (cache) => {
      // Cache individually so one slow/missing resource never aborts install
      await Promise.allSettled(
        CORE_SHELL.map(async (assetUrl) => {
          try {
            const resp = await fetchWithTimeout(assetUrl, 8000, { cache: 'no-cache' });
            if (resp && resp.ok) {
              const safe = await cleanResponse(resp);
              await cache.put(assetUrl, safe);
            }
          } catch (_) {
            // Skip unreachable asset during install
          }
        }),
      );
    }).then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((k) => k !== SHELL_CACHE && k !== RUNTIME_CACHE)
          .map((k) => caches.delete(k)),
      ),
    ).then(() => self.clients.claim()),
  );
});

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});

async function networkFirst(request, fallbackUrl, opts) {
  const o = opts || {};
  const cache = await caches.open(SHELL_CACHE);
  const url = new URL(request.url);
  try {
    const resp = await fetchWithTimeout(request, o.timeoutMs || 2500);
    if (resp && resp.ok) {
      const safe = await cleanResponse(resp);
      cache.put(fallbackUrl || url.pathname, safe.clone());
      return safe;
    }
    return resp;
  } catch (_) {
    const candidates = [
      fallbackUrl,
      url.pathname,
      url.pathname.replace(/\/+$/, '') || '/',
    ].filter(Boolean);
    for (const c of candidates) {
      const hit = (await cache.match(c, { ignoreSearch: true })) || (await caches.match(c, { ignoreSearch: true }));
      if (hit) return cleanResponse(hit);
    }
    const reqHit = (await cache.match(request, { ignoreSearch: true })) || (await caches.match(request, { ignoreSearch: true }));
    if (reqHit) return cleanResponse(reqHit);
    if (o.emptyJsFallback) {
      return new Response('/* offline */', { status: 200, headers: { 'Content-Type': 'application/javascript; charset=utf-8' } });
    }
    const home = await cache.match('/index.html', { ignoreSearch: true });
    if (home) return cleanResponse(home);
    return new Response(
      '<!doctype html><meta charset="utf-8"><title>PokéLab Studio Offline</title><body style="font-family:system-ui;background:#070D1E;color:#E2E8F0;display:grid;place-items:center;min-height:100vh;text-align:center"><div><h2>Đang ở chế độ Offline</h2><p>Trang này chưa được lưu cache. Vui lòng mở lại khi có mạng một lần.</p><a href="/" style="color:#38BDF8">← Về Trang Soạn Đề</a></div></body>',
      { status: 503, headers: { 'Content-Type': 'text/html; charset=utf-8' } },
    );
  }
}

async function staleWhileRevalidate(request) {
  const runtimeCache = await caches.open(RUNTIME_CACHE);
  // Check BOTH runtime & shell caches immediately so offline Sinh test JS / Stress JS loads in 0ms!
  const cached = (await runtimeCache.match(request)) || (await caches.match(request));
  const fetchPromise = fetchWithTimeout(request, 4000)
    .then(async (resp) => {
      if (resp && (resp.ok || resp.type === 'opaque')) {
        const safe = resp.type === 'opaque' ? resp : await cleanResponse(resp);
        runtimeCache.put(request, safe.clone());
        return safe;
      }
      return resp;
    })
    .catch(() => null);

  if (cached) return cached;
  const fresh = await fetchPromise;
  if (fresh) return fresh;
  return new Response('', { status: 504, statusText: 'Offline' });
}

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);
  if (shouldBypass(url)) return;

  const sameOrigin = url.origin === self.location.origin;

  // Navigation requests (HTML pages & clean URLs) -> Network-first (fast 2.5s timeout) with redirect-safe cached fallback
  if (req.mode === 'navigate') {
    const cleanTarget = sameOrigin ? (CLEAN_ROUTES[url.pathname.replace(/\/+$/, '') || '/'] || null) : null;
    event.respondWith(networkFirst(req, cleanTarget, { timeoutMs: 2500 }));
    return;
  }

  // Always keep runtime-config fresh when online, return harmless stub offline (never blocks Sinh test / Stress!)
  if (sameOrigin && url.pathname.endsWith('/runtime-config.js')) {
    event.respondWith(networkFirst(req, url.pathname, { timeoutMs: 1800, emptyJsFallback: true }));
    return;
  }

  // Same-origin JS & CSS -> Network-first (2.5s timeout, offline cache fallback) so updates apply immediately on reload!
  if (sameOrigin && /\.(?:js|css)$/i.test(url.pathname)) {
    event.respondWith(networkFirst(req, url.pathname, { timeoutMs: 2500 }));
    return;
  }

  // Same-origin images/fonts/other static assets -> Stale-While-Revalidate
  if (sameOrigin) {
    event.respondWith(staleWhileRevalidate(req));
    return;
  }

  // Cache trusted CDN assets (KaTeX, Tailwind, Google Fonts, FontAwesome) for offline math/fonts
  if (CACHEABLE_CDN_HOSTS.has(url.hostname)) {
    event.respondWith(staleWhileRevalidate(req));
  }
});
