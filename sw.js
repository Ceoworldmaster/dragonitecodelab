/* PokéLab Studio Service Worker — Offline-ready static shell & CDN cache */
const SW_VERSION = 'pokelab-v22';
const SHELL_CACHE = `pokelab-shell-${SW_VERSION}`;
const RUNTIME_CACHE = `pokelab-runtime-${SW_VERSION}`;

const CLEAN_ROUTES = {
  '/': '/index.html',
  '/huong-dan': '/huong-dan.html',
  '/sinhtest-studio': '/sinh-test-trinh-duyet.html',
  '/stress-test': '/stress-test.html',
  '/trinh-soan-van-ban': '/trinh-soan-van-ban.html',
  '/pokelabstudiothanks': '/Pokelabstudiothanks.html',
  '/thanks': '/Pokelabstudiothanks.html',
};

const CORE_SHELL = [
  '/',
  '/index.html',
  '/huong-dan.html',
  '/sinh-test-trinh-duyet.html',
  '/stress-test.html',
  '/trinh-soan-van-ban.html',
  '/Pokelabstudiothanks.html',
  '/sinhtest-loading.html',
  '/manifest.json',
  '/assets/img/logomain.png',
  '/assets/img/draco.webp',
  '/assets/img/logo.png',
  '/assets/img/daumoc.png',
  '/assets/js/theme-boot.js',
  '/assets/js/poke-random.js',
  '/assets/js/poke-graphics.js',
  '/assets/css/poke-graphics.css',
  '/assets/js/pwa-offline.js',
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
  '/assets/css/testgen-stress.css',
  '/assets/css/stress-page.css',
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
  if (url.pathname.startsWith('/api/')) return true;
  if (url.hostname.endsWith('.onrender.com')) return true;
  if (url.hostname === 'dragonitecodelab.onrender.com') return true;
  return false;
}

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(SHELL_CACHE).then(async (cache) => {
      // Cache individually so one slow/missing resource never aborts install
      await Promise.allSettled(
        CORE_SHELL.map(async (assetUrl) => {
          try {
            const resp = await fetch(assetUrl, { cache: 'no-cache' });
            if (resp && resp.ok) {
              await cache.put(assetUrl, resp);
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

async function networkFirst(request, fallbackUrl) {
  const cache = await caches.open(SHELL_CACHE);
  try {
    const resp = await fetch(request);
    if (resp && resp.ok) {
      cache.put(fallbackUrl || request, resp.clone());
    }
    return resp;
  } catch (_) {
    const hit = (fallbackUrl && (await cache.match(fallbackUrl))) || (await cache.match(request));
    if (hit) return hit;
    const home = await cache.match('/index.html');
    if (home) return home;
    return new Response(
      '<!doctype html><meta charset="utf-8"><title>PokéLab Studio Offline</title><body style="font-family:system-ui;background:#070D1E;color:#E2E8F0;display:grid;place-items:center;min-height:100vh;text-align:center"><div><h2>Đang ở chế độ Offline</h2><p>Trang này chưa được lưu cache. Vui lòng mở lại khi có mạng một lần.</p><a href="/" style="color:#38BDF8">← Về Trang Soạn Đề</a></div></body>',
      { status: 503, headers: { 'Content-Type': 'text/html; charset=utf-8' } },
    );
  }
}

async function staleWhileRevalidate(request) {
  const cache = await caches.open(RUNTIME_CACHE);
  const cached = await cache.match(request);
  const fetchPromise = fetch(request)
    .then((resp) => {
      if (resp && (resp.ok || resp.type === 'opaque')) {
        cache.put(request, resp.clone());
      }
      return resp;
    })
    .catch(() => null);

  if (cached) return cached;
  const fresh = await fetchPromise;
  if (fresh) return fresh;

  const shellHit = await caches.match(request);
  if (shellHit) return shellHit;
  return new Response('', { status: 504, statusText: 'Offline' });
}

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);
  if (shouldBypass(url)) return;

  const sameOrigin = url.origin === self.location.origin;

  // Navigation requests (HTML pages & clean URLs) -> Network-first with cached fallback
  if (req.mode === 'navigate') {
    const cleanTarget = sameOrigin ? (CLEAN_ROUTES[url.pathname.replace(/\/+$/, '') || '/'] || null) : null;
    event.respondWith(networkFirst(req, cleanTarget));
    return;
  }

  // Always keep runtime-config fresh when online, fallback to cached copy offline
  if (sameOrigin && url.pathname.endsWith('/runtime-config.js')) {
    event.respondWith(networkFirst(req));
    return;
  }

  // Same-origin static assets (CSS/JS/img/fonts) -> Stale-While-Revalidate
  if (sameOrigin) {
    event.respondWith(staleWhileRevalidate(req));
    return;
  }

  // Cache trusted CDN assets (KaTeX, Tailwind, Google Fonts, FontAwesome) for offline math/fonts
  if (CACHEABLE_CDN_HOSTS.has(url.hostname)) {
    event.respondWith(staleWhileRevalidate(req));
  }
});
