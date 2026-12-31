/* =========================================================================
 * PokéLab Studio — Unified 5-Topic Bottom Footer Bar
 * Topics: Soạn đề · Sinh test · Stress · Hướng dẫn · Cảm ơn
 * Plus: Copyright · Radial Quick Dial button (Alt+Q) · Docked Support (#pokeDonateFab)
 * ========================================================================= */
(function initPokeFooterBar() {
  'use strict';
  if (window.PokeFooterBar) return;

  const TOPICS = [
    { key: 'editor',  href: 'index.html',                 vi: 'Soạn đề',   en: 'Editor',   icon: 'fa-file-pen',        color: '#0EA5E9', match: (p) => p === '/' || p.includes('index') },
    { key: 'testgen', href: 'sinh-test-trinh-duyet.html', vi: 'Sinh test', en: 'Test Gen', icon: 'fa-flask',           color: '#F59E0B', match: (p) => p.includes('sinh') },
    { key: 'stress',  href: 'stress-test.html',           vi: 'Stress',    en: 'Stress',   icon: 'fa-scale-balanced',  color: '#EF4444', match: (p) => p.includes('stress') },
    { key: 'guide',   href: 'huong-dan.html',             vi: 'Hướng dẫn', en: 'Guide',    icon: 'fa-book',            color: '#10B981', match: (p) => p.includes('huong-dan') },
    { key: 'thanks',  href: 'Pokelabstudiothanks.html',   vi: 'Cảm ơn',    en: 'Credits',  icon: 'fa-heart',           color: '#A855F7', match: (p) => p.includes('thanks') },
  ];

  const isEn = () => (window.PokeUI && window.PokeUI.getLang ? window.PokeUI.getLang() === 'en' : document.documentElement.getAttribute('data-ui-lang') === 'en');

  function syncLang() {
    const bar = document.getElementById('pkFooterBar');
    if (!bar) return;
    const en = isEn();
    bar.querySelectorAll('.pkfb-link').forEach((a) => {
      const t = TOPICS.find((x) => x.key === a.dataset.key);
      if (!t) return;
      const sp = a.querySelector('span');
      if (sp) sp.textContent = en ? t.en : t.vi;
      a.title = en ? t.en : t.vi;
    });
    const dialSp = bar.querySelector('.pkfb-dial-btn span');
    if (dialSp) dialSp.textContent = en ? 'Dial' : 'Menu tròn';
  }

  function adoptDonate(rightGrp) {
    const fab = document.getElementById('pokeDonateFab');
    if (!fab) return false;
    if (!fab.classList.contains('pkfb-docked')) {
      fab.classList.add('pkfb-docked');
      rightGrp.appendChild(fab);
    }
    return true;
  }

  function mount() {
    if (document.getElementById('pkFooterBar')) return;
    document.body.classList.add('has-pkfb');

    const curPath = (location.pathname || '/').toLowerCase();
    const en = isEn();
    const bar = document.createElement('footer');
    bar.id = 'pkFooterBar';
    bar.className = 'no-print';
    bar.setAttribute('aria-label', 'Điều hướng nhanh PokéLab Studio');

    bar.innerHTML = `
      <nav class="pkfb-nav" aria-label="5 chủ đề chính">
        ${TOPICS.map((t) => {
          const active = t.match(curPath);
          return `<a class="pkfb-link${active ? ' on' : ''}" data-key="${t.key}" href="${t.href}" style="--lc:${t.color}" title="${en ? t.en : t.vi}"${active ? ' aria-current="page"' : ''}>
            <i class="fa-solid ${t.icon}" aria-hidden="true"></i>
            <span>${en ? t.en : t.vi}</span>
          </a>`;
        }).join('')}
      </nav>
      <div class="pkfb-copy">
        © 2026 <b>PokéLab Studio</b><span class="pkfb-authors"> · Ceo_Dragonite &amp; Ceoworldmaster</span>
      </div>
      <div class="pkfb-right" id="pkfbRight">
        <button type="button" class="pkfb-dial-btn" id="pkfbDialBtn" title="Mở menu vòng tròn đồng hồ (Chuột phải / Alt+Q)">
          <i class="fa-regular fa-compass"></i><span>${en ? 'Dial' : 'Menu tròn'}</span>
        </button>
      </div>`;
    document.body.appendChild(bar);

    const dialBtn = document.getElementById('pkfbDialBtn');
    if (dialBtn) {
      dialBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        if (window.PokeRadial && typeof window.PokeRadial.openAt === 'function') {
          const r = dialBtn.getBoundingClientRect();
          window.PokeRadial.openAt(Math.min(window.innerWidth - 180, r.left), Math.max(180, r.top - 180));
        }
      });
    }

    const rightGrp = document.getElementById('pkfbRight');
    if (!adoptDonate(rightGrp)) {
      let tries = 0;
      const timer = setInterval(() => {
        tries++;
        if (adoptDonate(rightGrp) || tries > 25) clearInterval(timer);
      }, 180);
    }

    window.addEventListener('pokelab:ui-lang', syncLang);
  }

  window.PokeFooterBar = { syncLang };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount);
  else mount();
})();
