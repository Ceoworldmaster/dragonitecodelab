/* =====================================================================
 * Global Pokédex Tooltip Engine — Auto-upgrades ALL native [title]
 * tooltips across PokéLab Studio with zero flicker or duplication.
 * ===================================================================== */
(function () {
  'use strict';

  let tipEl = null;
  let txtEl = null;
  let arrEl = null;
  let curTarget = null;
  let showTimer = null;

  function ensureTip() {
    if (tipEl) return tipEl;
    tipEl = document.createElement('div');
    tipEl.className = 'pkt-tip';
    tipEl.setAttribute('role', 'tooltip');
    tipEl.innerHTML = '<span class="pkt-ball" aria-hidden="true"></span><span class="pkt-txt"></span><span class="pkt-arr" aria-hidden="true"></span>';
    txtEl = tipEl.querySelector('.pkt-txt');
    arrEl = tipEl.querySelector('.pkt-arr');
    document.body.appendChild(tipEl);
    return tipEl;
  }

  function findTipHost(node) {
    let el = node && node.nodeType === 1 ? node : (node && node.parentElement);
    while (el && el !== document.body) {
      if (el.hasAttribute && (el.hasAttribute('title') || el.hasAttribute('data-ptip'))) {
        // Keep iframe/svg <title> untouched
        const tag = (el.tagName || '').toUpperCase();
        if (tag !== 'IFRAME' && tag !== 'TITLE' && tag !== 'HTML') {
          const val = el.getAttribute('title') || el.getAttribute('data-ptip') || '';
          if (val.trim()) return el;
        }
      }
      el = el.parentElement;
    }
    return null;
  }

  function stashNativeTitle(el) {
    if (!el || !el.hasAttribute('title')) return;
    const t = el.getAttribute('title');
    if (t != null && t.trim()) {
      el.setAttribute('data-ptip', t);
      el.removeAttribute('title');
    }
  }

  function placeTip(target) {
    if (!tipEl || !target) return;
    const r = target.getBoundingClientRect();
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const tw = tipEl.offsetWidth || 160;
    const th = tipEl.offsetHeight || 34;

    const placeBelow = r.bottom + th + 12 <= vh || r.top < th + 12;
    let top = placeBelow ? r.bottom + 8 : r.top - th - 8;
    let left = r.left + r.width / 2 - tw / 2;

    left = Math.max(8, Math.min(vw - tw - 8, left));
    top = Math.max(8, Math.min(vh - th - 8, top));

    tipEl.classList.toggle('top', !placeBelow);
    tipEl.style.left = `${Math.round(left)}px`;
    tipEl.style.top = `${Math.round(top)}px`;

    const arrLeft = Math.max(12, Math.min(tw - 20, r.left + r.width / 2 - left - 4.5));
    arrEl.style.left = `${Math.round(arrLeft)}px`;
  }

  function showFor(target) {
    const text = (target.getAttribute('data-ptip') || target.getAttribute('title') || '').trim();
    if (!text) return;
    stashNativeTitle(target);
    ensureTip();
    txtEl.textContent = text;
    tipEl.classList.remove('show');
    // Measure off-transition before placing
    tipEl.style.left = '-9999px';
    tipEl.style.top = '-9999px';
    placeTip(target);
    requestAnimationFrame(() => {
      if (curTarget === target) {
        placeTip(target);
        tipEl.classList.add('show');
      }
    });
  }

  function hide() {
    clearTimeout(showTimer);
    curTarget = null;
    if (tipEl) tipEl.classList.remove('show');
  }

  function onEnter(e) {
    const host = findTipHost(e.target);
    if (!host) return;
    stashNativeTitle(host);
    if (host === curTarget) return;
    clearTimeout(showTimer);
    curTarget = host;
    showTimer = setTimeout(() => {
      if (curTarget === host) showFor(host);
    }, 90);
  }

  function onLeave(e) {
    if (!curTarget) return;
    const rel = e.relatedTarget;
    if (rel && curTarget.contains(rel)) return;
    hide();
  }

  document.addEventListener('pointerover', onEnter, true);
  document.addEventListener('pointerout', onLeave, true);
  document.addEventListener('focusin', onEnter, true);
  document.addEventListener('focusout', hide, true);
  document.addEventListener('pointerdown', hide, true);
  window.addEventListener('scroll', hide, true);
  window.addEventListener('resize', hide);
})();
