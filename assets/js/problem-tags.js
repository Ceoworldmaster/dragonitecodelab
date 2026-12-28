/* =====================================================================
 * Problem Tags, Difficulty & Algorithm Manager
 * - Stores per-problem metadata inside problem.state.metaTags so it
 *   persists automatically in localStorage, JSON Export/Import,
 *   Share Links (?share=<id>), Duplicate, and Undo/Redo.
 * - Renders an editor picker inside [data-panel="meta"], mini pills +
 *   filter bar in #navSidebar, and toggleable badges on Color & Plain
 *   previews / prints.
 * - Exposes window.__problemTags API for Tour, Canva Grid & Markdown.
 * ===================================================================== */
(function () {
  'use strict';

  const DIFFICULTIES = [
    { id: '', label: 'Chưa gắn', color: '#64748B', icon: 'fa-regular fa-circle' },
    { id: 'easy', label: 'Dễ', color: '#10B981', icon: 'fa-solid fa-seedling' },
    { id: 'medium', label: 'Trung bình', color: '#F59E0B', icon: 'fa-solid fa-bolt' },
    { id: 'hard', label: 'Khó', color: '#EF4444', icon: 'fa-solid fa-fire' },
    { id: 'vhard', label: 'Rất khó', color: '#9333EA', icon: 'fa-solid fa-skull' },
    { id: 'hsg-tinh', label: 'HSG Tỉnh', color: '#0284C7', icon: 'fa-solid fa-award' },
    { id: 'hsg-qg', label: 'HSG QG', color: '#DC2626', icon: 'fa-solid fa-trophy' },
  ];

  const PRESET_TAGS = [
    { label: 'DP', color: '#8B5CF6' },
    { label: 'Greedy', color: '#10B981' },
    { label: 'Graph', color: '#0EA5E9' },
    { label: 'BFS/DFS', color: '#0284C7' },
    { label: 'Binary Search', color: '#F59E0B' },
    { label: 'Two Pointers', color: '#EC4899' },
    { label: 'Sliding Window', color: '#DB2777' },
    { label: 'Prefix Sum', color: '#14B8A6' },
    { label: 'Segment Tree', color: '#6366F1' },
    { label: 'BIT/Fenwick', color: '#4F46E5' },
    { label: 'DSU', color: '#2563EB' },
    { label: 'Dijkstra', color: '#0369A1' },
    { label: 'MST', color: '#0D9488' },
    { label: 'Math', color: '#D97706' },
    { label: 'Number Theory', color: '#B45309' },
    { label: 'Combinatorics', color: '#EA580C' },
    { label: 'String', color: '#E11D48' },
    { label: 'Hashing', color: '#BE123C' },
    { label: 'Bitmask', color: '#7C3AED' },
    { label: 'Backtracking', color: '#C026D3' },
    { label: 'Sorting', color: '#059669' },
    { label: 'Ad-hoc', color: '#64748B' },
    { label: 'Geometry', color: '#0891B2' },
    { label: 'Tree', color: '#16A34A' },
  ];

  const FALLBACK_COLORS = ['#2563EB', '#0EA5E9', '#10B981', '#F59E0B', '#EC4899', '#8B5CF6', '#EF4444', '#14B8A6'];

  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function defaultMetaTags() {
    return {
      difficulty: '',
      tags: [],
      algo: '',
      showInColor: false,
      showInPlain: false,
      showInSol: true,
    };
  }

  function normalizeMetaTags(raw) {
    const base = defaultMetaTags();
    if (!raw || typeof raw !== 'object') return base;
    const diffOk = DIFFICULTIES.some((d) => d.id === raw.difficulty);
    const seen = new Set();
    const tags = Array.isArray(raw.tags)
      ? raw.tags
          .map((t) => String(t || '').trim().slice(0, 32))
          .filter((t) => {
            if (!t) return false;
            const k = t.toLowerCase();
            if (seen.has(k)) return false;
            seen.add(k);
            return true;
          })
          .slice(0, 12)
      : [];
    return {
      difficulty: diffOk ? raw.difficulty : '',
      tags,
      algo: String(raw.algo || '').trim().slice(0, 220),
      showInColor: Boolean(raw.showInColor),
      showInPlain: Boolean(raw.showInPlain),
      showInSol: raw.showInSol !== false,
    };
  }

  function getDiffInfo(id) {
    return DIFFICULTIES.find((d) => d.id === id) || DIFFICULTIES[0];
  }

  function getTagColor(label) {
    const low = String(label || '').trim().toLowerCase();
    const hit = PRESET_TAGS.find((t) => t.label.toLowerCase() === low);
    if (hit) return hit.color;
    let h = 0;
    for (let i = 0; i < low.length; i++) h = (h * 31 + low.charCodeAt(i)) >>> 0;
    return FALLBACK_COLORS[h % FALLBACK_COLORS.length];
  }

  let current = defaultMetaTags();
  let activeFilter = ''; // '' = all, 'diff:<id>', 'tag:<lower>'

  function getCurrent() {
    return normalizeMetaTags(current);
  }

  function setCurrent(raw) {
    current = normalizeMetaTags(raw);
    renderEditorCard();
    renderColorStrip();
    syncSidebarBadges();
  }

  function notifyChange() {
    const bridge = window.__problemMetaBridge;
    if (bridge && typeof bridge.onTagsChanged === 'function') {
      bridge.onTagsChanged(getCurrent());
    }
    renderEditorCard();
    renderColorStrip();
    syncSidebarBadges();
  }

  function toggleTag(label) {
    const clean = String(label || '').trim().slice(0, 32);
    if (!clean) return;
    const low = clean.toLowerCase();
    const idx = current.tags.findIndex((t) => t.toLowerCase() === low);
    if (idx !== -1) current.tags.splice(idx, 1);
    else if (current.tags.length < 12) current.tags.push(clean);
    notifyChange();
  }

  function addCustomTag(raw) {
    const parts = String(raw || '')
      .split(/[,;]+/)
      .map((s) => s.trim().slice(0, 32))
      .filter(Boolean);
    if (!parts.length) return;
    let changed = false;
    parts.forEach((p) => {
      if (current.tags.length >= 12) return;
      if (!current.tags.some((t) => t.toLowerCase() === p.toLowerCase())) {
        current.tags.push(p);
        changed = true;
      }
    });
    if (changed) notifyChange();
  }

  // ---------- 1) Editor Card inside [data-panel="meta"] ----------
  function ensureEditorCard() {
    const panel = document.querySelector('#formPanel [data-panel="meta"]');
    if (!panel) return null;
    let card = document.getElementById('ptTagsCard');
    if (card) return card;
    card = document.createElement('div');
    card.id = 'ptTagsCard';
    card.className = 'ptg-card no-print';
    panel.appendChild(card);
    return card;
  }

  function renderEditorCard() {
    const card = ensureEditorCard();
    if (!card) return;
    const total = current.tags.length + (current.difficulty ? 1 : 0) + (current.algo ? 1 : 0);
    const hasTag = (lbl) => current.tags.some((t) => t.toLowerCase() === lbl.toLowerCase());

    card.innerHTML = `
      <div class="ptg-head">
        <div class="ptg-head-title">
          <span class="ptg-head-ico pk-poke-badge" style="--bc:#F59E0B" title="Eevee — #133"><img class="pk-poke-badge-img" src="https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/133.png" alt="Eevee" loading="lazy" onerror="this.remove();this.parentElement.innerHTML='<i class=&quot;fa-solid fa-tags&quot;></i>'"></span>
          <span>Tag, Độ khó &amp; Thuật toán</span>
        </div>
        <span class="ptg-count-badge">${total} mục</span>
      </div>
      <div class="ptg-body">
        <div>
          <div class="ptg-label"><span><i class="fa-solid fa-gauge-high"></i> Độ khó bài toán</span></div>
          <div class="ptg-diff-row">
            ${DIFFICULTIES.map((d) => `
              <button type="button" class="ptg-diff-btn ${current.difficulty === d.id ? 'on' : ''}" data-diff="${esc(d.id)}" style="--dc:${d.color}">
                <i class="${d.icon}"></i><span>${esc(d.label)}</span>
              </button>
            `).join('')}
          </div>
        </div>

        <div>
          <div class="ptg-label">
            <span><i class="fa-solid fa-hashtag"></i> Tag đã chọn (${current.tags.length}/12)</span>
            ${current.tags.length ? '<button type="button" class="ptg-clear-btn" id="ptgClearAll">Xoá hết</button>' : ''}
          </div>
          <div class="ptg-selected">
            ${current.tags.length
              ? current.tags
                  .map((t) => `
                    <span class="ptg-chip" style="--tc:${getTagColor(t)}">
                      <span>${esc(t)}</span>
                      <button type="button" class="ptg-chip-x" data-rm="${esc(t)}" title="Gỡ tag"><i class="fa-solid fa-xmark"></i></button>
                    </span>
                  `)
                  .join('')
              : '<span class="ptg-empty">Chọn tag mẫu bên dưới hoặc tự nhập tag mới…</span>'}
          </div>
        </div>

        <div class="ptg-add-row">
          <input type="text" id="ptgCustomInp" class="ptg-add-input" placeholder="Thêm tag riêng (Enter, ngăn cách dấu phẩy)…">
          <button type="button" id="ptgAddBtn" class="ptg-add-btn"><i class="fa-solid fa-plus"></i> Thêm</button>
        </div>

        <div>
          <div class="ptg-label"><span><i class="fa-solid fa-wand-magic-sparkles"></i> Gợi ý dạng bài phổ biến</span></div>
          <div class="ptg-bank">
            ${PRESET_TAGS.map((t) => `
              <button type="button" class="ptg-preset ${hasTag(t.label) ? 'on' : ''}" data-tag="${esc(t.label)}" style="--tc:${t.color}">
                ${hasTag(t.label) ? '<i class="fa-solid fa-check"></i>' : ''}${esc(t.label)}
              </button>
            `).join('')}
          </div>
        </div>

        <div>
          <div class="ptg-label"><span><i class="fa-solid fa-microchip"></i> Thuật toán / Ý tưởng ngắn (tuỳ chọn)</span></div>
          <input type="text" id="ptgAlgoInp" class="ptg-add-input" style="width:100%" value="${esc(current.algo)}" placeholder="VD: Cửa sổ trượt (Sliding Window) — O(n)">
        </div>

        <div>
          <div class="ptg-label"><span><i class="fa-solid fa-eye"></i> Tuỳ chọn hiển thị khi xem trước &amp; in</span></div>
          <div class="ptg-toggles">
            <label class="ptg-tog" title="Bật nếu muốn in tag/thuật toán ngay trên bản đề màu">
              <input type="checkbox" id="ptgShowColor" ${current.showInColor ? 'checked' : ''}>
              <span>Bản đề màu</span>
            </label>
            <label class="ptg-tog" title="Bật nếu muốn in dòng chủ đề/thuật toán trên bản thuần văn bản">
              <input type="checkbox" id="ptgShowPlain" ${current.showInPlain ? 'checked' : ''}>
              <span>Thuần VB</span>
            </label>
            <label class="ptg-tog" title="Luôn hiển thị khi xem/in chế độ Lời giải">
              <input type="checkbox" id="ptgShowSol" ${current.showInSol ? 'checked' : ''}>
              <span>Lời giải</span>
            </label>
          </div>
        </div>
      </div>
    `;

    card.querySelectorAll('[data-diff]').forEach((btn) => {
      btn.onclick = () => {
        current.difficulty = btn.dataset.diff || '';
        notifyChange();
      };
    });
    card.querySelectorAll('[data-tag]').forEach((btn) => {
      btn.onclick = () => toggleTag(btn.dataset.tag);
    });
    card.querySelectorAll('[data-rm]').forEach((btn) => {
      btn.onclick = () => toggleTag(btn.dataset.rm);
    });
    const clr = card.querySelector('#ptgClearAll');
    if (clr) {
      clr.onclick = () => {
        current.tags = [];
        notifyChange();
      };
    }
    const inp = card.querySelector('#ptgCustomInp');
    const addBtn = card.querySelector('#ptgAddBtn');
    const submitCustom = () => {
      if (!inp) return;
      addCustomTag(inp.value);
      inp.value = '';
    };
    if (addBtn) addBtn.onclick = submitCustom;
    if (inp) {
      inp.onkeydown = (e) => {
        if (e.key === 'Enter') {
          e.preventDefault();
          submitCustom();
        }
      };
    }
    const algoInp = card.querySelector('#ptgAlgoInp');
    if (algoInp) {
      algoInp.oninput = () => {
        current.algo = algoInp.value.slice(0, 220);
        const bridge = window.__problemMetaBridge;
        if (bridge && typeof bridge.onTagsChanged === 'function') {
          bridge.onTagsChanged(getCurrent());
        }
        renderColorStrip();
        syncSidebarBadges();
      };
    }
    const cbColor = card.querySelector('#ptgShowColor');
    const cbPlain = card.querySelector('#ptgShowPlain');
    const cbSol = card.querySelector('#ptgShowSol');
    if (cbColor) cbColor.onchange = () => { current.showInColor = cbColor.checked; notifyChange(); };
    if (cbPlain) cbPlain.onchange = () => { current.showInPlain = cbPlain.checked; notifyChange(); };
    if (cbSol) cbSol.onchange = () => { current.showInSol = cbSol.checked; notifyChange(); };
  }

  // ---------- 2) Color Sheet Printable Tag Strip ----------
  function buildSheetStripInner(mt) {
    const parts = [];
    if (mt.difficulty) {
      const d = getDiffInfo(mt.difficulty);
      parts.push(`<span class="ptg-sheet-badge diff" style="--dc:${d.color}"><i class="${d.icon}"></i> ${esc(d.label)}</span>`);
    }
    mt.tags.forEach((t) => {
      parts.push(`<span class="ptg-sheet-badge tag" style="--tc:${getTagColor(t)}">#${esc(t)}</span>`);
    });
    if (mt.algo) {
      parts.push(`<span class="ptg-sheet-algo"><b>Thuật toán:</b> ${esc(mt.algo)}</span>`);
    }
    return parts.join('');
  }

  function renderColorStrip() {
    const sheet = document.getElementById('printSheet');
    if (!sheet) return;
    let strip = document.getElementById('ptTagStripColor');
    if (!strip) {
      strip = document.createElement('div');
      strip.id = 'ptTagStripColor';
      strip.className = 'ptg-sheet-strip hidden';
      const infoBox = sheet.querySelector('.doc-info-box');
      if (infoBox && infoBox.parentElement) {
        infoBox.parentElement.insertBefore(strip, infoBox.nextSibling);
      } else {
        const title = sheet.querySelector('#p-title');
        if (title && title.parentElement) title.parentElement.insertBefore(strip, title.nextSibling);
      }
    }
    const mt = getCurrent();
    const hasAny = Boolean(mt.difficulty || mt.tags.length || mt.algo);
    const inSolView = document.body.classList.contains('sol-view-mode') || document.body.classList.contains('v2-sol-only');
    const shouldShow = hasAny && (mt.showInColor || (inSolView && mt.showInSol));
    if (!shouldShow) {
      strip.classList.add('hidden');
      strip.innerHTML = '';
      return;
    }
    strip.innerHTML = buildSheetStripInner(mt);
    strip.classList.remove('hidden');
  }

  // ---------- 3) Plain-Text Printable Tag Strip Hook ----------
  window.__renderPlainTagsHtml = function (state) {
    const mt = normalizeMetaTags(state && state.metaTags);
    const hasAny = Boolean(mt.difficulty || mt.tags.length || mt.algo);
    if (!hasAny || !mt.showInPlain) return '';
    const bits = [];
    if (mt.difficulty) bits.push(`<b>Độ khó:</b> ${esc(getDiffInfo(mt.difficulty).label)}`);
    if (mt.tags.length) bits.push(`<b>Chủ đề:</b> ${mt.tags.map((t) => esc(t)).join(', ')}`);
    if (mt.algo) bits.push(`<b>Thuật toán:</b> ${esc(mt.algo)}`);
    return `<div class="pl-tag-strip">${bits.join(' &nbsp;|&nbsp; ')}</div>`;
  };

  // ---------- 4) Sidebar Mini Badges & Filter Strip ----------
  function ensureFilterStrip() {
    const row = document.getElementById('problemTabsRow');
    if (!row || !row.parentElement) return null;
    let strip = document.getElementById('ptgSideFilter');
    if (strip) return strip;
    strip = document.createElement('div');
    strip.id = 'ptgSideFilter';
    strip.className = 'ptg-side-filter hidden no-print';
    row.parentElement.insertBefore(strip, row);
    return strip;
  }

  function applyFilterToChips(chips) {
    chips.forEach((chip) => {
      if (!activeFilter) {
        chip.classList.remove('ptg-filtered-out');
        return;
      }
      const diff = chip.dataset.ptgDiff || '';
      const tags = (chip.dataset.ptgTags || '').split('|').filter(Boolean);
      const match =
        (activeFilter.startsWith('diff:') && diff === activeFilter.slice(5)) ||
        (activeFilter.startsWith('tag:') && tags.includes(activeFilter.slice(4)));
      chip.classList.toggle('ptg-filtered-out', !match);
    });
  }

  function syncSidebarBadges() {
    const row = document.getElementById('problemTabsRow');
    const bridge = window.__problemMetaBridge;
    if (!row || !bridge || typeof bridge.getProblems !== 'function') return;

    const list = bridge.getProblems();
    const curIdx = bridge.getActiveProblemIdx();
    const usedDiffs = new Set();
    const usedTags = new Map();

    const chips = Array.from(row.querySelectorAll('.poke-chip[data-idx]'));
    chips.forEach((chip) => {
      const idx = Number(chip.dataset.idx);
      const pr = list[idx];
      const mt = idx === curIdx ? getCurrent() : normalizeMetaTags(pr && pr.state && pr.state.metaTags);

      chip.dataset.ptgDiff = mt.difficulty || '';
      chip.dataset.ptgTags = mt.tags.map((t) => t.toLowerCase()).join('|');

      if (mt.difficulty) usedDiffs.add(mt.difficulty);
      mt.tags.forEach((t) => {
        const k = t.toLowerCase();
        if (!usedTags.has(k)) usedTags.set(k, t);
      });

      const textBox = chip.querySelector('.poke-chip-text');
      if (!textBox) return;
      let box = textBox.querySelector('.ptg-chip-tags');
      const pills = [];
      if (mt.difficulty) {
        const d = getDiffInfo(mt.difficulty);
        pills.push(`<span class="ptg-mini" style="--tc:${d.color}">${esc(d.label)}</span>`);
      }
      mt.tags.slice(0, 2).forEach((t) => {
        pills.push(`<span class="ptg-mini" style="--tc:${getTagColor(t)}">${esc(t)}</span>`);
      });
      if (mt.tags.length > 2) {
        pills.push(`<span class="ptg-mini" style="--tc:#64748B">+${mt.tags.length - 2}</span>`);
      }
      if (!pills.length) {
        if (box) box.remove();
      } else {
        if (!box) {
          box = document.createElement('span');
          box.className = 'ptg-chip-tags';
          textBox.appendChild(box);
        }
        box.innerHTML = pills.join('');
      }
    });

    // Update filter strip
    const strip = ensureFilterStrip();
    if (!strip) return;
    if (!usedDiffs.size && !usedTags.size) {
      activeFilter = '';
      strip.classList.add('hidden');
      strip.innerHTML = '';
      applyFilterToChips(chips);
      return;
    }

    const filterButtons = [`<button type="button" class="ptg-sf-btn ${!activeFilter ? 'on' : ''}" data-f="">Tất cả</button>`];
    usedDiffs.forEach((id) => {
      const d = getDiffInfo(id);
      const fk = `diff:${id}`;
      filterButtons.push(
        `<button type="button" class="ptg-sf-btn ${activeFilter === fk ? 'on' : ''}" data-f="${esc(fk)}" style="--tc:${d.color}">${esc(d.label)}</button>`,
      );
    });
    Array.from(usedTags.entries())
      .slice(0, 6)
      .forEach(([low, label]) => {
        const fk = `tag:${low}`;
        filterButtons.push(
          `<button type="button" class="ptg-sf-btn ${activeFilter === fk ? 'on' : ''}" data-f="${esc(fk)}" style="--tc:${getTagColor(label)}">${esc(label)}</button>`,
        );
      });

    strip.innerHTML = filterButtons.join('');
    strip.classList.remove('hidden');
    strip.querySelectorAll('[data-f]').forEach((btn) => {
      btn.onclick = () => {
        activeFilter = btn.dataset.f || '';
        strip.querySelectorAll('[data-f]').forEach((b) => b.classList.toggle('on', b === btn));
        applyFilterToChips(Array.from(row.querySelectorAll('.poke-chip[data-idx]')));
      };
    });
    applyFilterToChips(chips);
  }

  // Observe sidebar re-renders so mini badges stay synced automatically
  let sideObs = null;
  function attachSidebarObserver() {
    const row = document.getElementById('problemTabsRow');
    if (!row || sideObs) return;
    sideObs = new MutationObserver(() => {
      if (sideObs._t) return;
      sideObs._t = setTimeout(() => {
        sideObs._t = null;
        syncSidebarBadges();
      }, 40);
    });
    sideObs.observe(row, { childList: true });
  }

  window.__problemTags = {
    get: getCurrent,
    set: setCurrent,
    normalize: normalizeMetaTags,
    getDiffInfo,
    getTagColor,
    refreshUI: () => {
      renderEditorCard();
      renderColorStrip();
      syncSidebarBadges();
    },
    buildSheetStripInner: (raw) => buildSheetStripInner(normalizeMetaTags(raw)),
    DIFFICULTIES,
    PRESET_TAGS,
  };

  function boot() {
    ensureEditorCard();
    renderEditorCard();
    renderColorStrip();
    attachSidebarObserver();
    syncSidebarBadges();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
  window.addEventListener('load', () => setTimeout(boot, 180));
})();
