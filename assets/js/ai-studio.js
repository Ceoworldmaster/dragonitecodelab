/* =====================================================================
 * Google AI Studio (Gemini API) Integration for Trình soạn đề thi Tin học
 * Mounts into #impModeAi inside the existing "Nhập AI" tab.
 * Never holds or sends any API key — all Gemini calls go through /api/compile-post.
 * ===================================================================== */
(function () {
  'use strict';

  const STORAGE_THEME_KEY = 'printpdf_ai_theme_v1';
  const STORAGE_SESSION_KEY = 'printpdf_ai_session_v1';
  const MAX_HISTORY_SAVED = 20;
  const API_BASE = String(window.AI_STUDIO_API_BASE || '').trim().replace(/\/+$/, '');
  const apiUrl = (path) => `${API_BASE}${path}`;

  // Pokémon companion roster (uses same open PokeAPI sprites dataset already used in index.html)
  const AI_POKEMON = [
    { id: 149, name: 'Dragonite', color: '#EA580C' },
    { id: 25, name: 'Pikachu', color: '#D97706' },
    { id: 479, name: 'Rotom', color: '#EF4444' },
    { id: 151, name: 'Mew', color: '#EC4899' },
    { id: 133, name: 'Eevee', color: '#B45309' },
    { id: 94, name: 'Gengar', color: '#7C3AED' },
    { id: 448, name: 'Lucario', color: '#2563EB' },
    { id: 282, name: 'Gardevoir', color: '#059669' },
    { id: 1, name: 'Bulbasaur', color: '#0D9488' },
    { id: 7, name: 'Squirtle', color: '#0284C7' },
    { id: 6, name: 'Charizard', color: '#F97316' },
    { id: 65, name: 'Alakazam', color: '#9333EA' },
    { id: 700, name: 'Sylveon', color: '#DB2777' },
    { id: 658, name: 'Greninja', color: '#1D4ED8' },
    { id: 131, name: 'Lapras', color: '#0EA5E9' },
    { id: 778, name: 'Mimikyu', color: '#64748B' },
  ];

  function pokeSpriteUrl(id) {
    return `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/${id}.png`;
  }

  function pickPokemonForTurn(turnId) {
    const s = String(turnId || '0');
    let h = 0;
    for (let i = 0; i < s.length; i++) {
      h = (h * 31 + s.charCodeAt(i)) >>> 0;
    }
    return AI_POKEMON[h % AI_POKEMON.length];
  }

  const POKEBALL_SVG =
    '<svg class="ais-pokeball-svg" viewBox="0 0 24 24" aria-hidden="true">' +
    '<circle cx="12" cy="12" r="10" fill="#FFFFFF" stroke="#0F172A" stroke-width="2"/>' +
    '<path d="M2 12a10 10 0 0 1 20 0z" fill="#EF4444" stroke="#0F172A" stroke-width="2"/>' +
    '<line x1="2" y1="12" x2="22" y2="12" stroke="#0F172A" stroke-width="2"/>' +
    '<circle cx="12" cy="12" r="3.4" fill="#FFFFFF" stroke="#0F172A" stroke-width="2"/>' +
    '<circle cx="12" cy="12" r="1.2" fill="#2563EB"/>' +
    '</svg>';

  const DEFAULT_LIMITS = {
    maxFiles: 6,
    maxFileSizeMB: 15,
    maxTotalSizeMB: 30,
    allowedTypes: ['png', 'jpg', 'jpeg', 'webp', 'pdf', 'docx'],
  };

  function esc(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function formatBytes(bytes) {
    if (!Number.isFinite(bytes) || bytes < 1024) return `${bytes || 0} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / 1024 / 1024).toFixed(2)} MB`;
  }

  function slugifyLocal(input) {
    return String(input || '')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/đ/g, 'd')
      .replace(/Đ/g, 'D')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 80);
  }

  function detectClientFileKind(file) {
    const name = (file.name || '').toLowerCase();
    const mime = (file.type || '').toLowerCase();
    if (mime === 'image/png' || mime === 'image/jpeg' || mime === 'image/webp' || /\.(png|jpe?g|webp)$/i.test(name)) {
      return 'image';
    }
    if (mime === 'application/pdf' || /\.pdf$/i.test(name)) return 'pdf';
    if (
      mime === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' ||
      /\.docx$/i.test(name)
    ) {
      return 'docx';
    }
    return null;
  }

  function loadSessionTurns() {
    try {
      const raw = sessionStorage.getItem(STORAGE_SESSION_KEY);
      if (!raw) return [];
      const arr = JSON.parse(raw);
      return Array.isArray(arr) ? arr.slice(-MAX_HISTORY_SAVED) : [];
    } catch {
      return [];
    }
  }

  function saveSessionTurns(turns) {
    try {
      const slim = turns.slice(-MAX_HISTORY_SAVED);
      sessionStorage.setItem(STORAGE_SESSION_KEY, JSON.stringify(slim));
    } catch {
      // sessionStorage đầy thì bỏ qua an toàn
    }
  }

  function initAiStudio() {
    const host = document.getElementById('impModeAi');
    if (!host || host.dataset.aisMounted === '1') return;
    host.dataset.aisMounted = '1';

    const initialTheme =
      (window.__uiTheme && window.__uiTheme.get()) ||
      document.documentElement.dataset.theme ||
      localStorage.getItem(STORAGE_THEME_KEY) ||
      'dark';

    // ---------- Local UI State ----------
    const state = {
      theme: initialTheme === 'dark' ? 'dark' : 'light',
      expanded: false,
      health: { checked: false, reachable: false, configured: false, model: '', limits: { ...DEFAULT_LIMITS } },
      files: [], // [{ id, file, kind, previewUrl }]
      banner: null, // { type: 'warn'|'err'|'ok', html: string }
      loading: false,
      stepIdx: 0, // 0, 1, 2
      stepTimer: null,
      abortCtrl: null,
      turns: loadSessionTurns(), // [{ id, role, text, attachments, result?, ts }]
      activeTurnId: null,
      activeResult: null, // CompileSuccessResponse
      resultOpen: true, // toggle hiện/ẩn bảng xem trước khi bấm vào thẻ AI Studio
      activeProblemIdx: 0,
      previewTab: 'preview', // 'preview' | 'json' | 'notes'
      jsonView: 'state', // 'state' | 'full'
      revisionMode: false, // true khi bấm "Biên dịch lại với góp ý"
      applyTarget: 'auto', // 'auto' | 'add' | 'folder'
      applyFolderName: '',
    };

    // Restore last compiled snapshot from session
    for (let i = state.turns.length - 1; i >= 0; i--) {
      if (state.turns[i].role === 'assistant' && state.turns[i].result) {
        state.activeTurnId = state.turns[i].id;
        state.activeResult = state.turns[i].result;
        break;
      }
    }

    // ---------- DOM Containers (embedded vs expanded centered/split modal) ----------
    const placeholder = document.createElement('div');
    placeholder.className = 'hidden';
    const backdrop = document.createElement('div');
    backdrop.className = 'ais-backdrop';
    backdrop.dataset.aiTheme = state.theme;
    backdrop.setAttribute('role', 'dialog');
    backdrop.setAttribute('aria-modal', 'true');
    backdrop.setAttribute('aria-label', 'Khung biên dịch AI Studio');

    const stage = document.createElement('div');
    stage.className = 'ais-stage';
    backdrop.appendChild(stage);

    // Sleek Sapphire Left Navigation Rail (shown inside expanded modal)
    const navRail = document.createElement('aside');
    navRail.className = 'ais-nav-rail';
    navRail.setAttribute('aria-label', 'Điều hướng Pokédex AI Studio');
    navRail.innerHTML = `
      <div class="ais-rail-nav">
        <button type="button" class="ais-rail-btn active" data-rail="studio"><i class="fa-solid fa-wand-magic-sparkles"></i><span>AI Studio</span></button>
        <button type="button" class="ais-rail-btn" data-rail="history"><i class="fa-solid fa-clock-rotate-left"></i><span>Lịch sử</span></button>
        <button type="button" class="ais-rail-btn" data-rail="files"><i class="fa-solid fa-file-arrow-up"></i><span>Tài liệu</span></button>
        <button type="button" class="ais-rail-btn" data-rail="settings"><i class="fa-solid fa-gear"></i><span>Cài đặt</span></button>
      </div>
      <div class="ais-rail-decor" aria-hidden="true">
        <span class="ais-rail-ball"></span>
        <img class="ais-rail-pika" src="https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/25.png" alt="" loading="lazy" onerror="this.style.display='none'">
      </div>
    `;
    stage.appendChild(navRail);

    const detailPane = document.createElement('div');
    detailPane.className = 'ais-detail-pane';
    detailPane.setAttribute('aria-label', 'Bảng thông tin chi tiết bài');
    detailPane.innerHTML = `
      <div class="ais-detail-head">
        <div class="ais-detail-head-left">
          <span class="ais-detail-ico"><i class="fa-regular fa-rectangle-list"></i></span>
          <div class="ais-detail-head-text">
            <div class="ais-detail-title"><span>Chi tiết bài</span></div>
            <div class="ais-detail-sub" id="aisDetailSub">Xem trước &amp; chỉnh sửa trước khi áp dụng</div>
          </div>
        </div>
        <button type="button" class="ais-icon-btn ais-close-pill" id="aisCloseDetailBtn" title="Đóng bảng chi tiết (đưa khung AI về giữa)">
          <i class="fa-solid fa-xmark"></i>
          <span>Đóng</span>
        </button>
      </div>
      <div class="ais-detail-body" id="aisDetailBody"></div>
    `;
    const elDetailSub = detailPane.querySelector('#aisDetailSub');
    const elDetailBody = detailPane.querySelector('#aisDetailBody');
    const elCloseDetailBtn = detailPane.querySelector('#aisCloseDetailBtn');
    stage.appendChild(detailPane);

    document.body.appendChild(backdrop);

    // Floating round quick-launch AI button (bottom-right)
    const fab = document.createElement('button');
    fab.type = 'button';
    fab.id = 'aisFab';
    fab.className = 'ais-fab no-print';
    fab.title = 'Mở nhanh khung nhập AI Studio';
    fab.setAttribute('aria-label', 'Mở nhanh khung nhập AI Studio');
    fab.innerHTML = '<i class="fa-solid fa-wand-magic-sparkles"></i>';
    document.body.appendChild(fab);

    const root = document.createElement('div');
    root.className = 'ais-root';
    root.dataset.aiTheme = state.theme;
    host.appendChild(root);

    function setTheme(next, syncOuter) {
      state.theme = next === 'dark' ? 'dark' : 'light';
      root.dataset.aiTheme = state.theme;
      backdrop.dataset.aiTheme = state.theme;
      try { localStorage.setItem(STORAGE_THEME_KEY, state.theme); } catch {}
      if (syncOuter !== false && window.__uiTheme && window.__uiTheme.get() !== state.theme) {
        window.__uiTheme.set(state.theme);
      }
      renderHeader();
    }

    window.addEventListener('printpdf-theme-change', (e) => {
      const next = e && e.detail && e.detail.theme;
      if (next && next !== state.theme) {
        setTheme(next, false);
      }
    });

    function syncDetailPlacement() {
      const p = currentProblem();
      const showSplit = !!(state.expanded && p && state.activeResult && state.resultOpen && !state.loading);
      if (showSplit) {
        if (elResult.parentNode !== elDetailBody) {
          elDetailBody.appendChild(elResult);
        }
        elDetailSub.textContent = p.title || p.name || 'Xem trước & chỉnh sửa trước khi áp dụng';
        backdrop.classList.add('has-detail');
      } else {
        backdrop.classList.remove('has-detail');
        if (elResult.parentNode !== elScrollBody) {
          elScrollBody.appendChild(elResult);
        }
      }
    }

    function setExpanded(next) {
      state.expanded = !!next;
      fab.classList.toggle('hidden-fab', state.expanded);
      if (state.expanded) {
        host.insertBefore(placeholder, root);
        stage.insertBefore(root, detailPane);
        backdrop.classList.add('open');
        document.body.style.overflow = 'hidden';
      } else {
        backdrop.classList.remove('open');
        backdrop.classList.remove('has-detail');
        if (elResult.parentNode !== elScrollBody) {
          elScrollBody.appendChild(elResult);
        }
        if (placeholder.parentNode) {
          placeholder.parentNode.insertBefore(root, placeholder);
          placeholder.remove();
        } else {
          host.appendChild(root);
        }
        document.body.style.overflow = '';
      }
      renderHeader();
      syncDetailPlacement();
      const ta = root.querySelector('#aisPrompt');
      if (ta) {
        autoGrow(ta);
        if (state.expanded) ta.focus();
      }
    }

    elCloseDetailBtn.addEventListener('click', () => {
      state.resultOpen = false;
      renderHistory();
      renderResult();
    });

    fab.addEventListener('click', () => setExpanded(true));

    backdrop.addEventListener('click', (e) => {
      if (e.target === backdrop || e.target === stage) setExpanded(false);
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && state.expanded) setExpanded(false);
    });
    document.addEventListener('click', (e) => {
      const m = root.querySelector('#aisDockMore.open');
      if (m && !m.contains(e.target)) m.classList.remove('open');
    });

    // ---------- Static Skeleton ----------
    root.innerHTML = `
      <div class="ais-header" id="aisHeader"></div>
      <div class="ais-scroll-body" id="aisScrollBody">
        <div id="aisBannerHost"></div>
        <div id="aisHistoryHost"></div>
        <div id="aisLoadingHost"></div>
        <div id="aisResultHost"></div>
      </div>
      <div id="aisRevHost"></div>
      <div id="aisActionDockHost"></div>
      <div class="ais-composer" id="aisComposer">
        <div class="ais-drop-overlay">
          <i class="fa-solid fa-cloud-arrow-up" style="font-size:1.45rem"></i>
          <span>Thả ảnh (PNG/JPG/WEBP), PDF hoặc DOCX vào đây</span>
        </div>
        <div class="ais-chips" id="aisChips"></div>
        <div class="ais-upload-cue" id="aisUploadCue" aria-hidden="true">
          <span class="ais-upload-badge"><i class="fa-solid fa-cloud-arrow-up"></i></span>
        </div>
        <textarea id="aisPrompt" class="ais-textarea" rows="2"
          placeholder="Nhập mô tả, dán đề thô, hoặc dán ảnh trực tiếp (Ctrl+V)…&#10;Enter để biên dịch · Shift+Enter xuống dòng"></textarea>
        <div class="ais-toolbar">
          <div class="ais-toolbar-left">
            <button type="button" class="ais-attach-btn" id="aisAttachBtn" title="Đính kèm ảnh, PDF hoặc DOCX">
              <i class="fa-solid fa-paperclip"></i> Đính kèm
            </button>
            <input type="file" id="aisFileInput" class="hidden" multiple
              accept=".png,.jpg,.jpeg,.webp,.pdf,.docx,image/png,image/jpeg,image/webp,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document">
            <span class="ais-hint-inline">PNG/JPG/WEBP · PDF · DOCX · Ctrl+V ảnh</span>
          </div>
          <div id="aisSendHost"></div>
        </div>
      </div>
    `;

    const elHeader = root.querySelector('#aisHeader');
    const elBanner = root.querySelector('#aisBannerHost');
    const elHistory = root.querySelector('#aisHistoryHost');
    const elLoading = root.querySelector('#aisLoadingHost');
    const elResult = root.querySelector('#aisResultHost');
    const elRev = root.querySelector('#aisRevHost');
    const elActionDock = root.querySelector('#aisActionDockHost');
    const elComposer = root.querySelector('#aisComposer');
    const elChips = root.querySelector('#aisChips');
    const elPrompt = root.querySelector('#aisPrompt');
    const elFileInput = root.querySelector('#aisFileInput');
    const elAttachBtn = root.querySelector('#aisAttachBtn');
    const elSendHost = root.querySelector('#aisSendHost');
    const elScrollBody = root.querySelector('#aisScrollBody');
    const elUploadCue = root.querySelector('#aisUploadCue');

    function syncUploadCue() {
      if (!elUploadCue) return;
      const busy = Boolean(elPrompt.value.trim()) || Boolean(state.files && state.files.length > 0);
      elUploadCue.classList.toggle('is-hidden', busy);
    }
    elPrompt.addEventListener('input', syncUploadCue);

    navRail.querySelectorAll('.ais-rail-btn').forEach((btn) => {
      btn.onclick = () => {
        navRail.querySelectorAll('.ais-rail-btn').forEach((b) => b.classList.toggle('active', b === btn));
        const key = btn.dataset.rail;
        if (key === 'studio') {
          if (backdrop.classList.contains('has-detail')) elCloseDetailBtn.click();
          elPrompt.focus();
        } else if (key === 'history') {
          elScrollBody.scrollTo({ top: 0, behavior: 'smooth' });
        } else if (key === 'files') {
          elFileInput.click();
        } else if (key === 'settings') {
          setExpanded(false);
          const tab = document.querySelector('#formPanel [data-tab="watermark"]');
          if (tab) tab.click();
        }
      };
    });

    function autoGrow(ta) {
      ta.style.height = 'auto';
      ta.style.height = Math.min(Math.max(ta.scrollHeight, 60), 220) + 'px';
    }

    function setBanner(type, html) {
      state.banner = type ? { type, html } : null;
      renderBanner();
    }

    // ---------- Render Functions ----------
    function renderHeader() {
      let statusCls = '';
      let statusLabel = 'Đang kiểm tra…';
      if (state.health.checked) {
        if (!state.health.reachable) {
          statusCls = 'warn';
          statusLabel = 'Chưa nối backend';
        } else if (!state.health.configured) {
          statusCls = 'warn';
          statusLabel = 'Thiếu API Key';
        } else {
          statusCls = 'ok';
          statusLabel = state.health.model || 'Gemini sẵn sàng';
        }
      }

      elHeader.innerHTML = `
        <div class="ais-brand">
          <div class="ais-brand-badge" title="Pokédex AI Studio">${POKEBALL_SVG}</div>
          <div class="ais-brand-text">
            <div class="ais-brand-title">
              <span>Pokédex AI Studio</span>
            </div>
            <div class="ais-brand-sub">Ảnh · PDF · DOCX · Chat → JSON chuẩn lưu bài</div>
          </div>
        </div>
        <div class="ais-header-actions">
          <span class="ais-status-dot ${statusCls}" title="Trạng thái kết nối /api/compile-post">${esc(statusLabel)}</span>
          ${state.turns.length ? `<button type="button" class="ais-icon-btn" id="aisClearSession" title="Xoá lịch sử phiên này"><i class="fa-regular fa-trash-can"></i></button>` : ''}
          <button type="button" class="ais-icon-btn" id="aisThemeBtn" title="${state.theme === 'dark' ? 'Chuyển nền sáng' : 'Chuyển nền tối'}">
            <i class="fa-solid fa-${state.theme === 'dark' ? 'sun' : 'moon'}"></i>
          </button>
          <button type="button" class="ais-icon-btn" id="aisExpandBtn" title="${state.expanded ? 'Thu gọn về thanh bên (Esc)' : 'Mở rộng khung chat dạng Drawer'}">
            <i class="fa-solid fa-${state.expanded ? 'compress' : 'expand'}"></i>
            <span>${state.expanded ? 'Thu gọn' : 'Mở rộng'}</span>
          </button>
        </div>
      `;

      elHeader.querySelector('#aisThemeBtn').onclick = () => setTheme(state.theme === 'dark' ? 'light' : 'dark');
      elHeader.querySelector('#aisExpandBtn').onclick = () => setExpanded(!state.expanded);
      const clearBtn = elHeader.querySelector('#aisClearSession');
      if (clearBtn) {
        clearBtn.onclick = () => {
          state.turns = [];
          state.activeTurnId = null;
          state.activeResult = null;
          state.activeProblemIdx = 0;
          state.revisionMode = false;
          saveSessionTurns(state.turns);
          renderAll();
        };
      }
    }

    function renderBanner() {
      if (!state.banner) {
        elBanner.innerHTML = '';
        return;
      }
      const ico = state.banner.type === 'err' ? 'circle-exclamation' : state.banner.type === 'ok' ? 'circle-check' : 'triangle-exclamation';
      elBanner.innerHTML = `
        <div class="ais-banner ${state.banner.type}">
          <i class="fa-solid fa-${ico}" style="margin-top:2px"></i>
          <div style="flex:1;min-width:0">${state.banner.html}</div>
          <button type="button" class="ais-banner-close" id="aisBannerClose" title="Đóng thông báo">✕</button>
        </div>
      `;
      elBanner.querySelector('#aisBannerClose').onclick = () => setBanner(null);
    }

    function renderHistory() {
      if (!state.turns.length && !state.activeResult && !state.loading) {
        syncUploadCue();
        elHistory.innerHTML = `
          <div class="ais-empty">
            <div class="ais-empty-hero">
              <div class="ais-empty-sprite ais-orbit-ball">
                ${POKEBALL_SVG}
              </div>
              <div class="ais-empty-hero-copy">
                <div class="ais-empty-title">Xin chào Trainer! Gửi đề để AI biên dịch nhé</div>
                <div class="ais-empty-sub">Kết hợp tự do 1 hoặc nhiều nguồn đầu vào trong cùng 1 lần gửi</div>
              </div>
              <img class="ais-hero-sil" src="https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/6.png" alt="" aria-hidden="true" loading="lazy" onerror="this.style.display='none'">
            </div>
            <div class="ais-empty-grid">
              <button type="button" class="ais-cap cap-fire" data-cap="text">
                <span class="ais-cap-ico"><i class="fa-regular fa-comment-dots"></i></span>
                <span class="ais-cap-text"><b>Văn bản chat / đề thô</b><small>Chat với AI, tạo đề nhanh</small></span>
                <i class="fa-solid fa-chevron-right ais-cap-arr"></i>
              </button>
              <button type="button" class="ais-cap cap-elec" data-cap="img">
                <span class="ais-cap-ico"><i class="fa-regular fa-image"></i></span>
                <span class="ais-cap-text"><b>Ảnh PNG/JPG/WEBP (Ctrl+V)</b><small>Dán ảnh, phân tích nội dung</small></span>
                <i class="fa-solid fa-chevron-right ais-cap-arr"></i>
              </button>
              <button type="button" class="ais-cap cap-water" data-cap="pdf">
                <span class="ais-cap-ico"><i class="fa-regular fa-file-pdf"></i></span>
                <span class="ais-cap-text"><b>PDF gửi trực tiếp Gemini</b><small>Xử lý file PDF nhanh chóng</small></span>
                <i class="fa-solid fa-chevron-right ais-cap-arr"></i>
              </button>
              <button type="button" class="ais-cap cap-grass" data-cap="docx">
                <span class="ais-cap-ico"><i class="fa-regular fa-file-word"></i></span>
                <span class="ais-cap-text"><b>DOCX (giữ tiêu đề &amp; bảng)</b><small>Đọc file Word thông minh</small></span>
                <i class="fa-solid fa-chevron-right ais-cap-arr"></i>
              </button>
            </div>
            <div class="ais-quick-row">
              <button type="button" class="ais-quick-btn q-gold" data-prompt="Chuẩn hóa nội dung sau thành đề thi Tin học chuẩn (tách riêng Ràng buộc chung, Subtask và Test mẫu). Giữ nguyên số liệu gốc."><i class="fa-solid fa-bolt"></i><span>Chuẩn hóa đề thô</span></button>
              <button type="button" class="ais-quick-btn q-ball" data-prompt="Đọc toàn bộ file PDF/ảnh đính kèm, tách thành từng bài riêng nếu có nhiều bài và kiểm tra định dạng KaTeX."><span class="ais-mini-ball" aria-hidden="true"></span><span>Chuyển đề từ PDF/ảnh</span></button>
              <button type="button" class="ais-quick-btn q-green" data-prompt="Trích xuất đề bài từ file DOCX và giữ nguyên bảng điểm, công thức, danh sách."><i class="fa-solid fa-arrows-rotate"></i><span>Biên dịch từ DOCX</span></button>
            </div>
          </div>
        `;
        elHistory.querySelectorAll('.ais-cap').forEach((card) => {
          card.onclick = () => {
            if (card.dataset.cap === 'text') elPrompt.focus();
            else elFileInput.click();
          };
        });
        elHistory.querySelectorAll('.ais-quick-btn').forEach((btn) => {
          btn.onclick = () => {
            elPrompt.value = btn.dataset.prompt || '';
            autoGrow(elPrompt);
            syncUploadCue();
            elPrompt.focus();
          };
        });
        return;
      }

      if (!state.turns.length) {
        elHistory.innerHTML = '';
        return;
      }

      elHistory.innerHTML = `<div class="ais-history">${state.turns
        .map((t) => {
          const isActive = t.id === state.activeTurnId;
          const fileTags = (t.attachments || [])
            .map((a) => {
              const ic = a.kind === 'pdf' ? 'fa-file-pdf' : a.kind === 'docx' ? 'fa-file-word' : 'fa-image';
              return `<span class="ais-mini-tag"><i class="fa-regular ${ic}"></i>${esc(a.name)}</span>`;
            })
            .join('');
          const timeStr = t.ts ? new Date(t.ts).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }) : '';
          if (t.role === 'user') {
            return `
              <div class="ais-turn user">
                <div class="ais-turn-head">
                  <span class="ais-who"><span class="ais-trainer-dot"><i class="fa-solid fa-user-astronaut"></i></span>Trainer</span>
                  <span>${esc(timeStr)}</span>
                </div>
                ${t.text ? `<div class="ais-turn-body">${esc(t.text)}</div>` : ''}
                ${fileTags ? `<div class="ais-turn-files">${fileTags}</div>` : ''}
              </div>
            `;
          }
          const nProb = t.result && Array.isArray(t.result.problems) ? t.result.problems.length : 0;
          const firstTitle = nProb ? t.result.problems[0].title : 'Kết quả biên dịch';
          const isOpen = isActive && state.resultOpen;
          const poke = pickPokemonForTurn(t.id);
          return `
            <div class="ais-turn assistant ${isOpen ? 'active' : ''}" style="--poke-c:${poke.color}" data-turn-id="${esc(t.id)}" title="${isOpen ? 'Bấm để ẩn bảng xem trước' : 'Bấm để mở bảng xem trước'}">
              <div class="ais-poke-av" title="${esc(poke.name)}">
                <img src="${pokeSpriteUrl(poke.id)}" alt="${esc(poke.name)}" loading="lazy" onerror="this.remove();this.parentElement.classList.add('fallback')">
              </div>
              <div class="ais-turn-content">
                <div class="ais-turn-head">
                  <span class="ais-who">
                    <span class="ais-poke-name">${esc(poke.name)}</span>
                    <span class="ais-poke-role">AI${nProb > 1 ? ` · ${nProb} bài` : ''}</span>
                  </span>
                  <span style="display:inline-flex;align-items:center;gap:.35rem">
                    <span>${esc(timeStr)}</span>
                    <i class="fa-solid fa-chevron-${isOpen ? 'down' : 'right'}" style="font-size:.62rem;opacity:.85"></i>
                  </span>
                </div>
                <div class="ais-turn-body">${esc(firstTitle)}${t.text ? ` — ${esc(t.text)}` : ''}</div>
              </div>
            </div>
          `;
        })
        .join('')}</div>`;

      elHistory.querySelectorAll('.ais-turn.assistant').forEach((el) => {
        el.onclick = () => {
          const id = el.dataset.turnId;
          const found = state.turns.find((x) => x.id === id);
          if (!found || !found.result) return;
          if (state.activeTurnId === found.id) {
            state.resultOpen = !state.resultOpen;
          } else {
            state.activeTurnId = found.id;
            state.activeResult = found.result;
            state.activeProblemIdx = 0;
            state.resultOpen = true;
          }
          renderHistory();
          renderResult();
        };
      });
    }

    function renderChips() {
      syncUploadCue();
      if (!state.files.length) {
        elChips.innerHTML = '';
        return;
      }
      elChips.innerHTML = state.files
        .map((item) => {
          const thumb =
            item.kind === 'image' && item.previewUrl
              ? `<img class="ais-chip-thumb" src="${item.previewUrl}" alt="${esc(item.file.name)}">`
              : `<span class="ais-chip-ico ${item.kind}"><i class="fa-solid fa-${item.kind === 'pdf' ? 'file-pdf' : item.kind === 'docx' ? 'file-word' : 'image'}"></i></span>`;
          return `
            <span class="ais-chip" title="${esc(item.file.name)} (${formatBytes(item.file.size)})">
              ${thumb}
              <span class="ais-chip-meta">
                <span class="ais-chip-name">${esc(item.file.name)}</span>
                <span class="ais-chip-size">${formatBytes(item.file.size)} · ${item.kind.toUpperCase()}</span>
              </span>
              <button type="button" class="ais-chip-del" data-del-id="${esc(item.id)}" title="Gỡ tệp">✕</button>
            </span>
          `;
        })
        .join('');

      elChips.querySelectorAll('.ais-chip-del').forEach((btn) => {
        btn.onclick = () => removeFile(btn.dataset.delId);
      });
    }

    function renderRevBar() {
      if (!state.revisionMode || !state.activeResult) {
        elRev.innerHTML = '';
        return;
      }
      const p = state.activeResult.problems[state.activeProblemIdx];
      elRev.innerHTML = `
        <div class="ais-rev-bar">
          <span><i class="fa-solid fa-pen-to-square"></i> Chế độ góp ý chỉnh sửa: <b>${esc(p ? p.title : 'bản hiện tại')}</b></span>
          <button type="button" id="aisCancelRev" title="Thoát chế độ góp ý">Hủy</button>
        </div>
      `;
      elRev.querySelector('#aisCancelRev').onclick = () => {
        state.revisionMode = false;
        renderRevBar();
      };
    }

    function renderSendButton() {
      if (state.loading) {
        elSendHost.innerHTML = `<button type="button" class="ais-cancel-btn" id="aisCancelReq"><i class="fa-solid fa-stop"></i> Hủy</button>`;
        elSendHost.querySelector('#aisCancelReq').onclick = () => {
          if (state.abortCtrl) state.abortCtrl.abort();
        };
      } else {
        elSendHost.innerHTML = `<button type="button" class="ais-send-btn" id="aisSendBtn"><i class="fa-solid fa-wand-magic-sparkles"></i><span>Biên dịch AI</span><i class="fa-solid fa-arrow-right ais-send-arr"></i></button>`;
        elSendHost.querySelector('#aisSendBtn').onclick = () => submitCompile();
      }
    }

    function renderLoading() {
      if (!state.loading) {
        elLoading.innerHTML = '';
        return;
      }
      const hasDocx = state.files.some((f) => f.kind === 'docx');
      const steps = [
        hasDocx ? 'Đang đọc DOCX (giữ tiêu đề, danh sách, bảng)...' : 'Đang kiểm tra & đóng gói tệp đính kèm...',
        'Đang biên dịch đa phương thức với AI Studio...',
        'Đang chuẩn hóa cấu trúc & validate JSON...',
      ];
      elLoading.innerHTML = `
        <div class="ais-loading">
          <div class="ais-loading-head">
            <span class="ais-spin-ball">${POKEBALL_SVG}</span>
            <span>Đang triệu hồi AI biên dịch đề...</span>
          </div>
          <div class="ais-steps">
            ${steps
              .map((label, i) => {
                const cls = i < state.stepIdx ? 'done' : i === state.stepIdx ? 'active' : '';
                const ico = i < state.stepIdx ? 'fa-circle-check' : i === state.stepIdx ? 'fa-spinner fa-spin' : 'fa-regular fa-circle';
                return `<div class="ais-step ${cls}"><i class="fa-solid ${ico}"></i><span>${esc(label)}</span></div>`;
              })
              .join('')}
          </div>
          <div class="ais-skel-wrap" aria-hidden="true">
            <div class="ais-skel lg"></div>
            <div class="ais-skel md"></div>
            <div class="ais-skel sm"></div>
            <div class="ais-skel box"></div>
          </div>
        </div>
      `;
    }

    function currentProblem() {
      if (!state.activeResult || !state.activeResult.problems.length) return null;
      const idx = Math.min(Math.max(state.activeProblemIdx, 0), state.activeResult.problems.length - 1);
      state.activeProblemIdx = idx;
      return state.activeResult.problems[idx];
    }

    function rebuildCompiledTextForProblem(p) {
      if (!p || !p.state) return p ? p.compiledText || '' : '';
      const st = p.state;
      const lines = [];
      const pushSec = (h, v) => {
        const clean = String(v || '').trim();
        if (clean) lines.push(`### ${h}\n${clean}`);
      };
      pushSec('Đơn vị', st.meta['f-org']);
      pushSec('Đơn vị phụ', st.meta['f-org-sub']);
      pushSec('Tiêu đề', st.meta['f-title']);
      pushSec('File', st.meta['f-file']);
      pushSec('Mã bài', st.meta['f-code']);
      pushSec('Thời gian', st.meta['f-time']);
      pushSec('Bộ nhớ', st.meta['f-mem']);
      pushSec('Mô tả', st.body['f-desc']);
      pushSec('Yêu cầu', st.body['f-requirement']);
      pushSec('Input', st.body['f-input-req']);
      pushSec('Output', st.body['f-output-req']);
      pushSec('Ràng buộc chung', st.body['f-gcons']);
      if (st.sub && st.sub.length) {
        pushSec(
          'Subtask',
          st.sub
            .map((s, i) => {
              const m = (s.desc || '').match(/\(([^)]+)\)/);
              const label = m ? m[1].trim() : '';
              return label ? `#sub${i + 1}: ${label} | ${s.cond}` : `#sub${i + 1}\n${s.cond}`;
            })
            .join('\n'),
        );
      }
      if (st.score && st.score.enabled && ((st.score.headers.length && st.score.rows.length) || st.score.intro || st.score.outro)) {
        const sc = [];
        if (st.score.title) sc.push(`title: ${st.score.title}`);
        sc.push(`position: ${st.score.position || 'after'}`);
        if (st.score.target) sc.push(`total: ${st.score.target}`);
        if (st.score.sumLast && st.score.headers.length) sc.push('sum: yes');
        if (st.score.intro) sc.push(`intro: ${st.score.intro}`);
        if (st.score.headers.length && st.score.rows.length) {
          sc.push(`| ${st.score.headers.join(' | ')} |`);
          sc.push(`| ${st.score.headers.map(() => '---').join(' | ')} |`);
          st.score.rows.forEach((r) => sc.push(`| ${r.join(' | ')} |`));
        }
        if (st.score.outro) sc.push(`outro: ${st.score.outro}`);
        pushSec('Scoring', sc.join('\n'));
      }
      const validIO = (st.io || []).filter((t) => t.input || t.output || t.explain);
      if (validIO.length) {
        pushSec(
          'Test mẫu',
          validIO
            .map((t, i) => {
              const inp = (t.input || '').includes('\n') || /^\s*#/m.test(t.input || '') ? `\n\`\`\`\n${t.input}\n\`\`\`` : ` ${t.input}`;
              const out = (t.output || '').includes('\n') || /^\s*#/m.test(t.output || '') ? `\n\`\`\`\n${t.output}\n\`\`\`` : ` ${t.output}`;
              return `#test${i + 1}\ninput:${inp}\noutput:${out}${t.explain ? `\nexplain: ${t.explain}` : ''}`;
            })
            .join('\n'),
        );
      }
      pushSec('Note', st.note['f-note']);
      if (st.sol && Array.isArray(st.sol.subs) && st.sol.subs.length) {
        const parts = [];
        if (st.sol.head) parts.push(`#### Tiêu đề\n${st.sol.head}`);
        st.sol.subs.forEach((u) => {
          parts.push(`#### ${u.title || (u.kind === 'note' ? 'Nhận xét chung' : 'Lời giải')}`);
          (u.blocks || []).forEach((b) => {
            if (b.t === 'code') parts.push(`\`\`\`${b.lang || 'cpp'}\n${b.code || ''}\n\`\`\``);
            else if ((b.text || '').trim()) parts.push(b.text.trim());
          });
        });
        pushSec('Lời giải', parts.join('\n\n'));
      }
      p.compiledText = lines.join('\n\n');
      return p.compiledText;
    }

    function renderPreviewTab(p) {
      const st = p.state;
      const tagsStr = (p.tags || []).join(', ');
      const validTests = (st.io || []).filter((t) => t.input || t.output || t.explain);
      const subHtml = (st.sub || []).length
        ? `<div class="ais-pv-section">
            <div class="ais-pv-sec-head"><span>Subtask (${st.sub.length})</span></div>
            <ul class="ais-note-list">${st.sub.map((s) => `<li><b>${esc(s.desc)}</b> ${esc(s.cond)}</li>`).join('')}</ul>
          </div>`
        : '';

      const scoreHasTable = st.score && st.score.headers && st.score.headers.length && st.score.rows && st.score.rows.length;
      const scoreHtml =
        st.score && st.score.enabled && (scoreHasTable || st.score.intro || st.score.outro)
          ? `<div class="ais-pv-section">
              <div class="ais-pv-sec-head"><span>${esc(st.score.title || 'Bảng chấm điểm')}</span><span>${esc(st.score.target ? `Tổng: ${st.score.target}` : '')}</span></div>
              ${st.score.intro ? `<div style="font-size:.74rem;color:var(--ais-ink-soft);margin-bottom:.3rem;white-space:pre-wrap">${esc(st.score.intro)}</div>` : ''}
              ${scoreHasTable
                ? `<div class="ais-table-wrap">
                    <table class="ais-table">
                      <thead><tr>${st.score.headers.map((h) => `<th>${esc(h)}</th>`).join('')}</tr></thead>
                      <tbody>${st.score.rows.map((r) => `<tr>${r.map((c) => `<td>${esc(c)}</td>`).join('')}</tr>`).join('')}</tbody>
                    </table>
                  </div>`
                : ''}
              ${st.score.outro ? `<div style="font-size:.72rem;color:var(--ais-ink-muted);margin-top:.3rem;white-space:pre-wrap">${esc(st.score.outro)}</div>` : ''}
            </div>`
          : '';

      const ioHtml = validTests.length
        ? `<div class="ais-pv-section">
            <div class="ais-pv-sec-head"><span>Test mẫu (${validTests.length})</span></div>
            ${validTests
              .map(
                (t, i) => `
              <div class="ais-test-card">
                <div><span class="ais-pv-label">Input #${i + 1}</span><pre>${esc(t.input)}</pre></div>
                <div><span class="ais-pv-label">Output #${i + 1}</span><pre>${esc(t.output)}</pre></div>
                ${t.explain ? `<div class="ais-test-explain"><b>Giải thích:</b> ${esc(t.explain)}</div>` : ''}
              </div>`,
              )
              .join('')}
          </div>`
        : '';

      const solSubs = st.sol && Array.isArray(st.sol.subs) ? st.sol.subs : [];
      const solHtml = solSubs.length
        ? `<div class="ais-pv-section">
            <div class="ais-pv-sec-head"><span>Lời giải (${solSubs.length} mục)</span></div>
            ${solSubs
              .map(
                (u) => `
              <div style="margin-top:.35rem">
                <div style="font-weight:700;font-size:.75rem">${u.kind === 'note' ? '📝 ' : '💡 '}${esc(u.title)}</div>
                ${(u.blocks || [])
                  .map((b) =>
                    b.t === 'code'
                      ? `<pre class="ais-pre-json" style="max-height:160px;margin-top:.25rem">${esc(b.code || '')}</pre>`
                      : `<div style="font-size:.74rem;white-space:pre-wrap;color:var(--ais-ink-soft);margin-top:.2rem">${esc(b.text || '')}</div>`,
                  )
                  .join('')}
              </div>`,
              )
              .join('')}
          </div>`
        : '';

      return `
        <div class="ais-pv-cards">
          <div class="ais-pv-card">
            <div class="ais-pv-card-head">
              <span class="ais-pv-badge b-blue pk-poke-badge" style="--bc:#0EA5E9" title="Rotom — #479"><img class="pk-poke-badge-img" src="https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/479.png" alt="Rotom" loading="lazy" onerror="this.remove();this.parentElement.innerHTML='<i class=&quot;fa-solid fa-circle-info&quot;></i>'"></span>
              <div><b>Thông tin chung</b><small>Tiêu đề, định danh, chuyên mục &amp; nhãn</small></div>
            </div>
            <div class="ais-pv-grid">
              <div class="ais-pv-field full">
                <label class="ais-pv-label">Tiêu đề bài</label>
                <input class="ais-pv-input" data-edit="title" value="${esc(st.meta['f-title'])}" placeholder="Nhập tên bài toán…">
              </div>
              <div class="ais-pv-field">
                <label class="ais-pv-label">Slug</label>
                <input class="ais-pv-input ais-pv-mono" data-edit="slug" value="${esc(p.slug)}" placeholder="ten-bai-toan">
              </div>
              <div class="ais-pv-field">
                <label class="ais-pv-label">Chuyên mục</label>
                <input class="ais-pv-input" data-edit="category" value="${esc(p.category)}" placeholder="Đề thi Tin học">
              </div>
              <div class="ais-pv-field full">
                <label class="ais-pv-label">Tóm tắt (Excerpt)</label>
                <input class="ais-pv-input" data-edit="excerpt" value="${esc(p.excerpt)}" placeholder="Mô tả ngắn 1 dòng…">
              </div>
              <div class="ais-pv-field full">
                <label class="ais-pv-label">Tags (ngăn cách bằng dấu phẩy)</label>
                <input class="ais-pv-input" data-edit="tags" value="${esc(tagsStr)}" placeholder="dp, graph, greedy…">
              </div>
            </div>
          </div>

          <div class="ais-pv-card">
            <div class="ais-pv-card-head">
              <span class="ais-pv-badge b-gold pk-poke-badge" style="--bc:#F59E0B" title="Metagross — #376"><img class="pk-poke-badge-img" src="https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/376.png" alt="Metagross" loading="lazy" onerror="this.remove();this.parentElement.innerHTML='<i class=&quot;fa-solid fa-gauge-high&quot;></i>'"></span>
              <div><b>Cấu hình bài thi</b><small>Tên file, mã bài, giới hạn thời gian &amp; bộ nhớ</small></div>
            </div>
            <div class="ais-pv-grid">
              <div class="ais-pv-field">
                <label class="ais-pv-label">Tên file</label>
                <input class="ais-pv-input ais-pv-mono" data-edit="file" value="${esc(st.meta['f-file'])}" placeholder="TASK.*">
              </div>
              <div class="ais-pv-field">
                <label class="ais-pv-label">Mã bài</label>
                <input class="ais-pv-input ais-pv-mono" data-edit="code" value="${esc(st.meta['f-code'])}" placeholder="BAI01">
              </div>
              <div class="ais-pv-field">
                <label class="ais-pv-label">Thời gian</label>
                <input class="ais-pv-input" data-edit="time" value="${esc(st.meta['f-time'])}" placeholder="1 giây / test">
              </div>
              <div class="ais-pv-field">
                <label class="ais-pv-label">Bộ nhớ</label>
                <input class="ais-pv-input" data-edit="mem" value="${esc(st.meta['f-mem'])}" placeholder="256 MB">
              </div>
            </div>
          </div>

          <div class="ais-pv-card">
            <div class="ais-pv-card-head">
              <span class="ais-pv-badge b-green pk-poke-badge" style="--bc:#10B981" title="Dragonite — #149"><img class="pk-poke-badge-img" src="https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/149.png" alt="Dragonite" loading="lazy" onerror="this.remove();this.parentElement.innerHTML='<i class=&quot;fa-solid fa-scroll&quot;></i>'"></span>
              <div><b>Nội dung đề bài</b><small>Mô tả, yêu cầu, Input/Output, ràng buộc &amp; ghi chú</small></div>
            </div>
            <div class="ais-pv-grid">
              <div class="ais-pv-field full">
                <label class="ais-pv-label">Mô tả</label>
                <textarea class="ais-pv-textarea" rows="3" data-edit="desc" placeholder="Nội dung câu chuyện &amp; đề bài…">${esc(st.body['f-desc'])}</textarea>
              </div>
              <div class="ais-pv-field full">
                <label class="ais-pv-label">Yêu cầu</label>
                <textarea class="ais-pv-textarea" rows="2" data-edit="req" placeholder="Yêu cầu bài toán cần giải…">${esc(st.body['f-requirement'])}</textarea>
              </div>
              <div class="ais-pv-field">
                <label class="ais-pv-label">Định dạng Input</label>
                <textarea class="ais-pv-textarea" rows="2" data-edit="inReq" placeholder="Dòng đầu chứa n…">${esc(st.body['f-input-req'])}</textarea>
              </div>
              <div class="ais-pv-field">
                <label class="ais-pv-label">Định dạng Output</label>
                <textarea class="ais-pv-textarea" rows="2" data-edit="outReq" placeholder="In ra kết quả…">${esc(st.body['f-output-req'])}</textarea>
              </div>
              <div class="ais-pv-field full">
                <label class="ais-pv-label">Ràng buộc chung (mỗi dòng 1 ràng buộc)</label>
                <textarea class="ais-pv-textarea ais-pv-mono" rows="2" data-edit="gcons" placeholder="$1 \\le n \\le 10^5$">${esc(st.body['f-gcons'])}</textarea>
              </div>
              <div class="ais-pv-field full">
                <label class="ais-pv-label">Ghi chú (hiện cho thí sinh)</label>
                <textarea class="ais-pv-textarea" rows="2" data-edit="note" placeholder="Lưu ý thêm nếu có…">${esc(st.note['f-note'])}</textarea>
              </div>
            </div>
          </div>
          ${subHtml}
          ${scoreHtml}
          ${ioHtml}
          ${solHtml}
        </div>
      `;
    }

    function bindPreviewEdits(p) {
      elResult.querySelectorAll('[data-edit]').forEach((el) => {
        el.addEventListener('input', () => {
          const key = el.dataset.edit;
          const val = el.value;
          const st = p.state;
          if (key === 'title') {
            st.meta['f-title'] = val;
            p.title = val;
            p.name = val || p.name;
          } else if (key === 'slug') {
            p.slug = val;
          } else if (key === 'category') {
            p.category = val;
          } else if (key === 'excerpt') {
            p.excerpt = val;
          } else if (key === 'tags') {
            p.tags = val.split(',').map((s) => s.trim()).filter(Boolean);
          } else if (key === 'file') st.meta['f-file'] = val;
          else if (key === 'code') st.meta['f-code'] = val.toUpperCase();
          else if (key === 'time') st.meta['f-time'] = val;
          else if (key === 'mem') st.meta['f-mem'] = val;
          else if (key === 'desc') st.body['f-desc'] = val;
          else if (key === 'req') st.body['f-requirement'] = val;
          else if (key === 'inReq') st.body['f-input-req'] = val;
          else if (key === 'outReq') st.body['f-output-req'] = val;
          else if (key === 'gcons') st.body['f-gcons'] = val;
          else if (key === 'note') st.note['f-note'] = val;
          rebuildCompiledTextForProblem(p);
          saveSessionTurns(state.turns);
        });
      });
    }

    function buildJsonPayload(p) {
      if (state.jsonView === 'full') {
        return {
          title: p.title,
          slug: p.slug,
          excerpt: p.excerpt,
          category: p.category,
          tags: p.tags,
          metadata: p.metadata,
          sections: p.sections,
          state: p.state,
          compiledText: p.compiledText,
        };
      }
      return { name: p.name, state: p.state };
    }

    function highlightJson(jsonStr) {
      const escaped = esc(jsonStr);
      return escaped.replace(
        /(&quot;(?:\\&quot;|\\.|[^&"\\]|&(?!quot;))*&quot;)(\s*:)?|\b(true|false|null)\b|(-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?)/g,
        (match, str, colon, boolNull, num) => {
          if (str) {
            if (colon) return `<span class="jk">${str}</span>${colon}`;
            return `<span class="js">${str}</span>`;
          }
          if (boolNull === 'null') return `<span class="jnull">${boolNull}</span>`;
          if (boolNull) return `<span class="jb">${boolNull}</span>`;
          if (num) return `<span class="jn">${num}</span>`;
          return match;
        },
      );
    }

    function renderKaTeXIn(container) {
      if (!container || typeof window.renderMathInElement !== 'function') return;
      try {
        window.renderMathInElement(container, {
          delimiters: [
            { left: '$$', right: '$$', display: true },
            { left: '\\[', right: '\\]', display: true },
            { left: '$', right: '$', display: false },
            { left: '\\(', right: '\\)', display: false },
          ],
          throwOnError: false,
          strict: false,
        });
      } catch {
        // ignore malformed math inside preview
      }
    }

    function renderNotesAndDiffTab(p) {
      const res = state.activeResult;
      const allNotes = [...(res.aiNotes || []), ...(p.notes || [])];
      const allWarns = [...(res.warnings || []), ...(p.warnings || [])];
      const bridge = window.__aiStudioBridge;
      const curState = bridge && bridge.getCurrentState ? bridge.getCurrentState() : null;

      const diffRows = [];
      if (curState) {
        const compare = [
          ['Tiêu đề', curState.meta['f-title'], p.state.meta['f-title']],
          ['Mã / File', `${curState.meta['f-code']} / ${curState.meta['f-file']}`, `${p.state.meta['f-code']} / ${p.state.meta['f-file']}`],
          ['Mô tả', curState.body['f-desc'], p.state.body['f-desc']],
          ['Yêu cầu', curState.body['f-requirement'], p.state.body['f-requirement']],
          ['Input', curState.body['f-input-req'], p.state.body['f-input-req']],
          ['Output', curState.body['f-output-req'], p.state.body['f-output-req']],
          ['Ràng buộc', curState.body['f-gcons'], p.state.body['f-gcons']],
          ['Subtask', `${(curState.sub || []).length} mục`, `${(p.state.sub || []).length} mục`],
          ['Test mẫu', `${(curState.io || []).filter((x) => x.input || x.output).length} test`, `${(p.state.io || []).filter((x) => x.input || x.output).length} test`],
          ['Lời giải', `${((curState.sol && curState.sol.subs) || []).length} mục`, `${((p.state.sol && p.state.sol.subs) || []).length} mục`],
        ];
        compare.forEach(([label, oldVal, newVal]) => {
          const sOld = String(oldVal || '').trim();
          const sNew = String(newVal || '').trim();
          const changed = sOld !== sNew;
          const badge = changed
            ? `<span class="ais-diff-tag ${!sOld && sNew ? 'new' : 'chg'}">${!sOld && sNew ? 'Mới' : 'Đổi'}</span>`
            : `<span class="ais-diff-tag same">Giữ</span>`;
          diffRows.push(`
            <div class="ais-diff-row ${changed ? 'ais-diff-changed' : ''}">
              <div class="ais-diff-key"><span>${esc(label)}</span>${badge}</div>
              <div class="ais-diff-val">${esc(oldVal || '—')}</div>
              <div class="ais-diff-val ais-diff-new">${esc(newVal || '—')}</div>
            </div>
          `);
        });
      }

      return `
        ${res.changesSummary ? `<div class="ais-banner ok"><i class="fa-solid fa-code-compare"></i><div><b>Tóm tắt:</b> ${esc(res.changesSummary)}</div></div>` : ''}
        ${allWarns.length
          ? `<div class="ais-pv-section" style="border-color:var(--ais-warn-border);background:var(--ais-warn-soft)">
              <div class="ais-pv-sec-head" style="color:var(--ais-warn)"><span>⚠ Cần bạn kiểm tra (${allWarns.length})</span></div>
              <ul class="ais-note-list" style="color:var(--ais-warn)">${allWarns.map((w) => `<li>${esc(w)}</li>`).join('')}</ul>
            </div>`
          : ''}
        ${allNotes.length
          ? `<div class="ais-pv-section">
              <div class="ais-pv-sec-head"><span>Ghi chú của AI</span><span>${esc(res.model)} · ${(res.processingMs / 1000).toFixed(1)}s</span></div>
              <ul class="ais-note-list">${allNotes.map((n) => `<li>${esc(n)}</li>`).join('')}</ul>
            </div>`
          : ''}
        ${(res.attachments || []).length
          ? `<div class="ais-pv-section">
              <div class="ais-pv-sec-head"><span>Nguồn đầu vào đã xử lý</span></div>
              <ul class="ais-note-list">${res.attachments.map((a) => `<li><b>${esc(a.name)}</b> (${formatBytes(a.sizeBytes)})${a.detail ? ` — ${esc(a.detail)}` : ''}</li>`).join('')}</ul>
            </div>`
          : ''}
        ${diffRows.length
          ? `<div class="ais-pv-section" style="padding:0;overflow:hidden">
              <div class="ais-diff-row head"><div>Trường</div><div>Đang mở trên form</div><div>Bản AI mới</div></div>
              ${diffRows.join('')}
            </div>`
          : ''}
      `;
    }

    function executeApply(listToApply) {
      const bridge = window.__aiStudioBridge;
      if (!bridge) {
        setBanner('err', 'Không tìm thấy cầu nối dữ liệu với form bài viết.');
        return;
      }
      if (!listToApply || !listToApply.length) return;
      const normalizedItems = listToApply.map((item) => {
        item.slug = slugifyLocal(item.slug || item.title) || item.slug;
        return {
          name: item.state.meta['f-title'] || item.name,
          state: JSON.parse(JSON.stringify(item.state)),
        };
      });
      const mode = state.applyTarget || 'auto';
      if (mode === 'folder') {
        if (bridge.addProblemsToNewFolder) {
          const nm = bridge.addProblemsToNewFolder(normalizedItems, state.applyFolderName);
          setBanner('ok', `Đã tạo thư mục mới <b>"${esc(nm || state.applyFolderName || 'Thư mục nhập AI')}"</b> chứa <b>${normalizedItems.length} bài</b>!`);
        } else {
          bridge.addProblems(normalizedItems);
          setBanner('ok', `Đã thêm <b>${normalizedItems.length} bài</b> vào thư mục đang mở!`);
        }
      } else if (mode === 'add' || normalizedItems.length > 1) {
        bridge.addProblems(normalizedItems);
        setBanner('ok', `Đã thêm <b>${normalizedItems.length} bài mới</b> vào thư mục đang mở!`);
      } else {
        const single = normalizedItems[0];
        bridge.applyToCurrent(single.state, single.name);
        setBanner('ok', `Đã đổ bài <b>"${esc(single.name)}"</b> vào bài đang mở và cập nhật bản xem trước!`);
      }
      if (state.expanded) setExpanded(false);
    }

    function renderActionDock() {
      const p = currentProblem();
      const res = state.activeResult;
      if (!p || !res || state.loading || !state.resultOpen) {
        elActionDock.innerHTML = '';
        return;
      }
      const n = res.problems.length;
      elActionDock.innerHTML = `
        <div class="ais-dock">
          <select id="aisApplyTarget" class="ais-dock-select" title="Chọn nơi đặt bài khi áp dụng">
            <option value="auto" ${state.applyTarget === 'auto' ? 'selected' : ''}>Tự động</option>
            <option value="add" ${state.applyTarget === 'add' ? 'selected' : ''}>+ Bài mới</option>
            <option value="folder" ${state.applyTarget === 'folder' ? 'selected' : ''}>+ Thư mục mới</option>
          </select>
          <input id="aisFolderName" type="text" class="ais-dock-folder ${state.applyTarget === 'folder' ? '' : 'hidden'}"
            placeholder="Tên thư mục..." value="${esc(state.applyFolderName)}">
          <button type="button" class="ais-dock-btn pri" id="aisApplyBtn" title="Áp dụng kết quả theo lựa chọn nơi đặt bài">
            <i class="fa-solid fa-check"></i>
            <span>${n > 1 ? `Áp dụng (${n})` : 'Áp dụng'}</span>
          </button>
          <span class="ais-dock-sp"></span>
          <button type="button" class="ais-dock-btn" id="aisReviseBtn" title="Biên dịch lại với góp ý">
            <i class="fa-solid fa-rotate"></i>
            <span>Góp ý</span>
          </button>
          <div class="ais-dock-more" id="aisDockMore">
            <button type="button" class="ais-dock-btn icon" id="aisMoreBtn" title="Thêm thao tác" aria-label="Thêm thao tác">
              <i class="fa-solid fa-ellipsis"></i>
            </button>
            <div class="ais-dock-menu" role="menu">
              ${n > 1 ? `<button type="button" id="aisApplySingleBtn"><i class="fa-regular fa-file-lines"></i> Chỉ áp dụng bài này</button>` : ''}
              <button type="button" id="aisSaveDraftBtn"><i class="fa-regular fa-floppy-disk"></i> Lưu nháp</button>
              <button type="button" id="aisCopyJsonBtn"><i class="fa-regular fa-copy"></i> Copy JSON</button>
            </div>
          </div>
        </div>
      `;

      const targetSel = elActionDock.querySelector('#aisApplyTarget');
      const folderInp = elActionDock.querySelector('#aisFolderName');
      targetSel.onchange = () => {
        state.applyTarget = targetSel.value;
        folderInp.classList.toggle('hidden', state.applyTarget !== 'folder');
        if (state.applyTarget === 'folder') folderInp.focus();
      };
      folderInp.oninput = () => {
        state.applyFolderName = folderInp.value;
      };

      elActionDock.querySelector('#aisApplyBtn').onclick = () => executeApply(res.problems);
      elActionDock.querySelector('#aisReviseBtn').onclick = () => {
        state.revisionMode = true;
        renderRevBar();
        elPrompt.placeholder = 'Nhập góp ý cần sửa, vd: "Tách subtask 2 thành 20 điểm và bỏ bảng điểm"…';
        elPrompt.focus();
      };

      const moreWrap = elActionDock.querySelector('#aisDockMore');
      const moreBtn = elActionDock.querySelector('#aisMoreBtn');
      moreBtn.onclick = (e) => {
        e.stopPropagation();
        moreWrap.classList.toggle('open');
      };

      const singleBtn = elActionDock.querySelector('#aisApplySingleBtn');
      if (singleBtn) {
        singleBtn.onclick = () => {
          moreWrap.classList.remove('open');
          executeApply([p]);
        };
      }
      elActionDock.querySelector('#aisSaveDraftBtn').onclick = () => {
        moreWrap.classList.remove('open');
        const bridge = window.__aiStudioBridge;
        if (!bridge) return;
        const draftName = `${p.state.meta['f-title'] || p.name} (Nháp AI)`;
        bridge.saveDraft(JSON.parse(JSON.stringify(p.state)), draftName);
        setBanner('ok', `Đã lưu nháp <b>"${esc(draftName)}"</b> vào thư mục đang mở.`);
      };
      elActionDock.querySelector('#aisCopyJsonBtn').onclick = async () => {
        moreWrap.classList.remove('open');
        const jsonStr = JSON.stringify(buildJsonPayload(p), null, 2);
        try {
          await navigator.clipboard.writeText(jsonStr);
          setBanner('ok', 'Đã copy JSON cấu trúc vào clipboard!');
        } catch {
          setBanner('warn', 'Trình duyệt chưa cấp quyền clipboard — hãy mở tab JSON cấu trúc rồi copy thủ công.');
        }
      };
    }

    function renderResult() {
      const p = currentProblem();
      renderActionDock();
      syncDetailPlacement();
      if (!p || !state.activeResult || !state.resultOpen) {
        elResult.innerHTML = '';
        return;
      }

      const res = state.activeResult;
      const warnCount = (res.warnings || []).length + (p.warnings || []).length;

      const pillsHtml =
        res.problems.length > 1
          ? `<div class="ais-problem-pills">
              ${res.problems
                .map(
                  (item, i) =>
                    `<button type="button" class="ais-pill ${i === state.activeProblemIdx ? 'active' : ''}" data-pidx="${i}">Bài ${i + 1}: ${esc(item.title)}</button>`,
                )
                .join('')}
            </div>`
          : '';

      let bodyHtml = '';
      if (state.previewTab === 'preview') {
        bodyHtml = renderPreviewTab(p);
      } else if (state.previewTab === 'json') {
        const jsonStr = JSON.stringify(buildJsonPayload(p), null, 2);
        const lines = jsonStr.split('\n');
        const lineCount = lines.length;
        const sizeStr = formatBytes(new Blob([jsonStr]).size);
        const fileName = `${(p.state.meta['f-code'] || p.slug || 'problem').toString().toLowerCase()}_${state.jsonView === 'full' ? 'full' : 'state'}.json`;
        const gutter = lines.map((_, i) => i + 1).join('\n');
        bodyHtml = `
          <div class="ais-json-toolbar">
            <div class="ais-seg-mini">
              <button type="button" class="${state.jsonView === 'state' ? 'active' : ''}" data-jview="state">Schema lưu web (state)</button>
              <button type="button" class="${state.jsonView === 'full' ? 'active' : ''}" data-jview="full">Đầy đủ (+ metadata)</button>
            </div>
            <div class="ais-json-acts">
              <button type="button" class="ais-btn" id="aisJsonCopyBtn" title="Sao chép JSON">
                <i class="fa-regular fa-copy"></i> Copy JSON
              </button>
              <button type="button" class="ais-btn ais-btn-pri" id="aisPushText" title="Chuyển sang định dạng ### ở tab Nhập từ Text">
                <i class="fa-solid fa-arrow-right-arrow-left"></i> Đẩy sang ô Text (###)
              </button>
            </div>
          </div>
          <div class="ais-json-win">
            <div class="ais-json-win-bar">
              <div class="ais-json-dots"><span></span><span></span><span></span></div>
              <span class="ais-json-fname"><i class="fa-regular fa-file-code"></i> ${esc(fileName)}</span>
              <span class="ais-json-stats">${lineCount} dòng · ${sizeStr}</span>
            </div>
            <div class="ais-json-scroll">
              <pre class="ais-json-gutter" aria-hidden="true">${gutter}</pre>
              <pre class="ais-pre-json" data-raw-json="1">${highlightJson(jsonStr)}</pre>
            </div>
          </div>
        `;
      } else {
        bodyHtml = renderNotesAndDiffTab(p);
      }

      elResult.innerHTML = `
        <div class="ais-result">
          ${pillsHtml}
          <div class="ais-tabs" role="tablist">
            <button type="button" class="ais-tab ${state.previewTab === 'preview' ? 'active' : ''}" data-ptab="preview">
              <i class="fa-regular fa-eye"></i> Xem trước bài
            </button>
            <button type="button" class="ais-tab ${state.previewTab === 'json' ? 'active' : ''}" data-ptab="json">
              <i class="fa-solid fa-code"></i> JSON cấu trúc
            </button>
            <button type="button" class="ais-tab ${state.previewTab === 'notes' ? 'active' : ''}" data-ptab="notes">
              <i class="fa-solid fa-code-compare"></i> So sánh / Ghi chú AI
              ${warnCount ? `<span class="ais-badge-count">${warnCount}</span>` : ''}
            </button>
          </div>
          <div class="ais-tab-body">${bodyHtml}</div>
        </div>
      `;

      // Bind pills, tabs
      elResult.querySelectorAll('[data-pidx]').forEach((btn) => {
        btn.onclick = () => {
          state.activeProblemIdx = +btn.dataset.pidx;
          renderResult();
          renderRevBar();
        };
      });
      elResult.querySelectorAll('[data-ptab]').forEach((btn) => {
        btn.onclick = () => {
          state.previewTab = btn.dataset.ptab;
          renderResult();
        };
      });
      elResult.querySelectorAll('[data-jview]').forEach((btn) => {
        btn.onclick = () => {
          state.jsonView = btn.dataset.jview;
          renderResult();
        };
      });
      if (state.previewTab === 'preview') {
        bindPreviewEdits(p);
        elResult.querySelectorAll('.ais-pv-section').forEach((sec) => renderKaTeXIn(sec));
      } else if (state.previewTab === 'notes') {
        elResult.querySelectorAll('.ais-diff-val, .ais-note-list, .ais-pv-section').forEach((node) => renderKaTeXIn(node));
      }

      const jsonCopyBtn = elResult.querySelector('#aisJsonCopyBtn');
      if (jsonCopyBtn) {
        jsonCopyBtn.onclick = async () => {
          const raw = JSON.stringify(buildJsonPayload(p), null, 2);
          try {
            await navigator.clipboard.writeText(raw);
            jsonCopyBtn.innerHTML = '<i class="fa-solid fa-check"></i> Đã copy';
            setTimeout(() => { jsonCopyBtn.innerHTML = '<i class="fa-regular fa-copy"></i> Copy JSON'; }, 1600);
          } catch {
            setBanner('warn', 'Chưa cấp quyền clipboard — hãy bôi đen và Ctrl+C.');
          }
        };
      }

      const pushTextBtn = elResult.querySelector('#aisPushText');
      if (pushTextBtn) {
        pushTextBtn.onclick = () => {
          const text = rebuildCompiledTextForProblem(p);
          if (window.__aiStudioBridge && window.__aiStudioBridge.pushToTextMode) {
            if (state.expanded) setExpanded(false);
            window.__aiStudioBridge.pushToTextMode(text);
          }
        };
      }
    }

    function renderAll() {
      renderHeader();
      renderBanner();
      renderHistory();
      renderLoading();
      renderResult();
      renderRevBar();
      renderChips();
      renderSendButton();
    }

    // ---------- File Handling ----------
    function addFiles(fileList) {
      const limits = state.health.limits || DEFAULT_LIMITS;
      const incoming = Array.from(fileList || []);
      if (!incoming.length) return;

      const errors = [];
      let currentBytes = state.files.reduce((s, f) => s + f.file.size, 0);

      for (const file of incoming) {
        if (state.files.length >= limits.maxFiles) {
          errors.push(`Chỉ được đính kèm tối đa ${limits.maxFiles} tệp mỗi lần gửi.`);
          break;
        }
        const kind = detectClientFileKind(file);
        if (!kind) {
          errors.push(`"${file.name}": chỉ hỗ trợ ảnh (PNG/JPG/WEBP), PDF và DOCX.`);
          continue;
        }
        if (file.size > limits.maxFileSizeMB * 1024 * 1024) {
          errors.push(`"${file.name}" (${formatBytes(file.size)}) vượt mức ${limits.maxFileSizeMB} MB/tệp.`);
          continue;
        }
        if (currentBytes + file.size > limits.maxTotalSizeMB * 1024 * 1024) {
          errors.push(`Tổng dung lượng tệp vượt mức ${limits.maxTotalSizeMB} MB/lần.`);
          break;
        }
        const previewUrl = kind === 'image' ? URL.createObjectURL(file) : '';
        state.files.push({
          id: `f_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
          file,
          kind,
          previewUrl,
        });
        currentBytes += file.size;
      }

      if (errors.length) {
        setBanner('err', errors.map((e) => esc(e)).join('<br>'));
      }
      renderChips();
    }

    function removeFile(id) {
      const idx = state.files.findIndex((f) => f.id === id);
      if (idx === -1) return;
      if (state.files[idx].previewUrl) URL.revokeObjectURL(state.files[idx].previewUrl);
      state.files.splice(idx, 1);
      renderChips();
    }

    function clearFiles() {
      state.files.forEach((f) => {
        if (f.previewUrl) URL.revokeObjectURL(f.previewUrl);
      });
      state.files = [];
      renderChips();
    }

    // ---------- Composer events ----------
    elAttachBtn.onclick = () => elFileInput.click();
    elFileInput.onchange = () => {
      addFiles(elFileInput.files);
      elFileInput.value = '';
    };

    elPrompt.addEventListener('input', () => autoGrow(elPrompt));
    elPrompt.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) {
        e.preventDefault();
        submitCompile();
      }
    });

    // Hỗ trợ dán ảnh trực tiếp (Ctrl+V) trong ô nhập chat
    elPrompt.addEventListener('paste', (e) => {
      const items = e.clipboardData && e.clipboardData.items ? Array.from(e.clipboardData.items) : [];
      const pastedFiles = [];
      for (const it of items) {
        if (it.kind === 'file') {
          const f = it.getAsFile();
          if (f && detectClientFileKind(f)) {
            const ext = (f.type || '').includes('png') ? 'png' : (f.type || '').includes('webp') ? 'webp' : 'jpg';
            const renamed = f.name && f.name !== 'image.png' ? f : new File([f], `anh-dan-${Date.now()}.${ext}`, { type: f.type });
            pastedFiles.push(renamed);
          }
        }
      }
      if (pastedFiles.length) {
        e.preventDefault();
        addFiles(pastedFiles);
        setBanner('ok', `Đã dán ${pastedFiles.length} ảnh từ clipboard.`);
      }
    });

    // Drag & Drop trên toàn vùng composer
    let dragDepth = 0;
    elComposer.addEventListener('dragenter', (e) => {
      e.preventDefault();
      dragDepth++;
      elComposer.classList.add('dragover');
    });
    elComposer.addEventListener('dragover', (e) => {
      e.preventDefault();
    });
    elComposer.addEventListener('dragleave', (e) => {
      e.preventDefault();
      dragDepth = Math.max(0, dragDepth - 1);
      if (dragDepth === 0) elComposer.classList.remove('dragover');
    });
    elComposer.addEventListener('drop', (e) => {
      e.preventDefault();
      dragDepth = 0;
      elComposer.classList.remove('dragover');
      if (e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files.length) {
        addFiles(e.dataTransfer.files);
      }
    });

    // ---------- Submit Compile to /api/compile-post ----------
    async function submitCompile() {
      if (state.loading) return;
      const prompt = elPrompt.value.trim();
      if (!prompt && !state.files.length) {
        setBanner('warn', 'Hãy nhập nội dung chat hoặc đính kèm ít nhất 1 tệp (ảnh, PDF, DOCX).');
        elPrompt.focus();
        return;
      }

      if (!state.health.reachable) {
        await checkHealth();
        if (!state.health.reachable) {
          setBanner(
            'err',
            'Không kết nối được backend <code>/api/compile-post</code>. Hãy chạy lệnh <code>npm run build && npm start</code> rồi mở trang qua <code>http://localhost:3000</code>.',
          );
          return;
        }
      }

      const filesSnapshot = state.files.slice();
      const userTurn = {
        id: `u_${Date.now()}`,
        role: 'user',
        text: prompt,
        attachments: filesSnapshot.map((f) => ({ name: f.file.name, kind: f.kind, sizeBytes: f.file.size })),
        ts: Date.now(),
      };
      state.turns.push(userTurn);
      saveSessionTurns(state.turns);

      const formData = new FormData();
      formData.append('prompt', prompt);
      filesSnapshot.forEach((item) => formData.append('files', item.file, item.file.name));

      // Ngữ cảnh hội thoại ngắn gọn
      const historyPayload = state.turns
        .slice(-7, -1)
        .map((t) => ({ role: t.role, text: t.role === 'user' ? t.text : (t.result && t.result.problems[0] ? t.result.problems[0].title : t.text) }));
      formData.append('history', JSON.stringify(historyPayload));

      const bridge = window.__aiStudioBridge;
      if (bridge && bridge.getOrgDefaults) {
        const d = bridge.getOrgDefaults();
        formData.append('orgDefault', d.org || '');
        formData.append('orgSubDefault', d.orgSub || '');
      }

      if (state.revisionMode && state.activeResult) {
        const cur = currentProblem();
        if (cur) formData.append('currentDraftJson', JSON.stringify(cur.state));
      }

      state.loading = true;
      state.resultOpen = false; // Tự động ẩn kết quả & thanh action cũ ngay khi gửi câu hỏi mới
      state.stepIdx = 0;
      state.abortCtrl = new AbortController();
      setBanner(null);
      renderHistory();
      renderResult();
      renderLoading();
      renderSendButton();
      elScrollBody.scrollTop = elScrollBody.scrollHeight;

      const t1 = setTimeout(() => {
        if (state.loading) { state.stepIdx = 1; renderLoading(); }
      }, 650);
      const t2 = setTimeout(() => {
        if (state.loading) { state.stepIdx = 2; renderLoading(); }
      }, 3200);

      try {
        const res = await fetch(apiUrl('/api/compile-post'), {
          method: 'POST',
          body: formData,
          signal: state.abortCtrl.signal,
        });
        let data = null;
        try {
          data = await res.json();
        } catch {
          throw new Error(`Máy chủ trả về phản hồi không hợp lệ (HTTP ${res.status}).`);
        }
        if (!res.ok || !data || !data.ok) {
          throw new Error((data && data.error) || `Lỗi biên dịch (HTTP ${res.status}).`);
        }

        const aiTurn = {
          id: `a_${Date.now()}`,
          role: 'assistant',
          text: data.changesSummary || `Đã biên dịch ${data.problems.length} bài`,
          result: data,
          ts: Date.now(),
        };
        state.turns.push(aiTurn);
        state.activeTurnId = aiTurn.id;
        state.activeResult = data;
        state.resultOpen = true;
        state.activeProblemIdx = 0;
        state.previewTab = 'preview';
        state.revisionMode = false;
        saveSessionTurns(state.turns);

        elPrompt.value = '';
        elPrompt.placeholder = 'Nhập mô tả, dán đề thô, hoặc dán ảnh trực tiếp (Ctrl+V)…\nEnter để biên dịch · Shift+Enter xuống dòng';
        autoGrow(elPrompt);
        clearFiles();
      } catch (err) {
        if (err && err.name === 'AbortError') {
          setBanner('warn', 'Đã hủy yêu cầu biên dịch.');
        } else {
          setBanner('err', esc(err instanceof Error ? err.message : 'Không thể biên dịch. Vui lòng thử lại.'));
        }
      } finally {
        clearTimeout(t1);
        clearTimeout(t2);
        state.loading = false;
        state.abortCtrl = null;
        renderAll();
        elScrollBody.scrollTop = elScrollBody.scrollHeight;
      }
    }

    // ---------- Health check (reuses shared Render Manager to avoid duplicate pings) ----------
    async function checkHealth() {
      try {
        let data = null;
        if (window.__renderStatus && typeof window.__renderStatus.getHealth === 'function') {
          data = await window.__renderStatus.getHealth(false);
        } else {
          const res = await fetch(apiUrl('/api/health'), { cache: 'no-store' });
          if (!res.ok) throw new Error('bad status');
          data = await res.json();
        }
        if (!data) throw new Error('offline');
        state.health = {
          checked: true,
          reachable: true,
          configured: !!data.configured,
          model: data.model || 'gemini-2.5-flash',
          limits: data.limits || { ...DEFAULT_LIMITS },
        };
        if (!state.health.configured) {
          setBanner(
            'warn',
            'Server đã chạy nhưng chưa có <code>GEMINI_API_KEY</code>. Hãy tạo file <code>.env.local</code> từ <code>.env.example</code>, điền key Google AI Studio rồi khởi động lại server.',
          );
        }
      } catch {
        state.health = {
          checked: true,
          reachable: false,
          configured: false,
          model: '',
          limits: { ...DEFAULT_LIMITS },
        };
      }
      renderHeader();
    }

    renderAll();
    checkHealth();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initAiStudio);
  } else {
    initAiStudio();
  }
})();
