/* =========================================================================
 * PokéLab Studio — Shared Donate QR Button & Modal (NO auto-reminder!)
 * Fixed QR image only: assets/img/qr.png
 * Used on: index.html, sinh-test-trinh-duyet.html, stress-test.html, huong-dan.html
 * Exposes: window.PokeDonate.open()
 * ========================================================================= */
(function () {
  'use strict';

  const DONATE_CFG = {
    bank: 'Cập nhật trong code', // vd: 'MB Bank' / 'Vietcombank' / 'Techcombank'
    account: '',                 // vd: '0123456789'
    owner: 'PokéLab Studio',     // vd: 'NGUYEN VAN A'
    qrPath: 'assets/img/qr.png',
    thanksUrl: 'pokelabstudiothanks',
  };

  function ensureCss() {
    if (document.getElementById('pokeDonateCss')) return;
    const s = document.createElement('style');
    s.id = 'pokeDonateCss';
    s.textContent = `
      .pkd-fab {
        position: fixed; left: 16px; bottom: 16px; z-index: 9400;
        height: 36px; padding: 0 13px;
        clip-path: polygon(9px 0, 100% 0, 100% calc(100% - 9px), calc(100% - 9px) 100%, 0 100%, 0 9px);
        border: 1.5px solid #F59E0B;
        background: linear-gradient(120deg, rgba(255, 251, 235, .94), rgba(254, 243, 199, .92));
        color: #B45309;
        font-family: 'Chakra Petch', 'Be Vietnam Pro', system-ui, sans-serif;
        font-size: 11.5px; font-weight: 800; letter-spacing: .05em;
        display: inline-flex; align-items: center; gap: 6px; cursor: pointer;
        box-shadow: 0 8px 22px -10px rgba(245, 158, 11, .75);
        transition: transform .18s cubic-bezier(.34, 1.56, .64, 1), background .18s, color .18s, box-shadow .18s;
      }
      html[data-theme="dark"] .pkd-fab {
        background: rgba(12, 20, 42, .88);
        border-color: #FFB700;
        color: #FFD166;
        box-shadow: 0 0 18px -4px rgba(255, 183, 0, .55);
      }
      .pkd-fab:hover {
        transform: translateY(-2px) scale(1.04);
        background: linear-gradient(100deg, #FFB700, #FF6B00);
        color: #020617;
        border-color: #FFE600;
        box-shadow: 0 0 22px rgba(255, 183, 0, .75);
      }
      .pkd-bd {
        position: fixed; inset: 0; z-index: 99990;
        display: none; align-items: center; justify-content: center; padding: 16px;
        background: rgba(2, 6, 20, .72); backdrop-filter: blur(12px);
      }
      .pkd-bd.open { display: flex; }
      .pkd-shell {
        width: min(400px, 95vw); padding: 2px;
        clip-path: polygon(20px 0, 100% 0, 100% calc(100% - 20px), calc(100% - 20px) 100%, 0 100%, 0 20px);
        background: linear-gradient(135deg, #FFB700, #FF5500, #0099FF, #FFB700);
        background-size: 240% 240%;
        animation: pkdFlow 5s linear infinite;
      }
      @keyframes pkdFlow {
        0% { background-position: 0% 50%; }
        50% { background-position: 100% 50%; }
        100% { background-position: 0% 50%; }
      }
      .pkd-card {
        clip-path: polygon(20px 0, 100% 0, 100% calc(100% - 20px), calc(100% - 20px) 100%, 0 100%, 0 20px);
        background: #FFFFFF; color: #0F172A;
        padding: 18px 20px; display: flex; flex-direction: column; gap: 12px;
        font-family: 'Be Vietnam Pro', system-ui, sans-serif;
      }
      html[data-theme="dark"] .pkd-card { background: #071026; color: #F1F5F9; }
      .pkd-head { display: flex; align-items: center; justify-content: space-between; gap: 10px; }
      .pkd-head h3 {
        margin: 0; font-size: 16px; font-weight: 800; color: #B45309;
        display: flex; align-items: center; gap: 8px;
      }
      html[data-theme="dark"] .pkd-head h3 { color: #FFB700; }
      .pkd-x {
        width: 30px; height: 30px; border: 1.5px solid #CBD5E1; background: transparent;
        color: inherit; cursor: pointer; font-weight: 800;
        clip-path: polygon(7px 0, 100% 0, 100% calc(100% - 7px), calc(100% - 7px) 100%, 0 100%, 0 7px);
      }
      html[data-theme="dark"] .pkd-x { border-color: rgba(56, 189, 248, .36); }
      .pkd-x:hover { background: #EF4444; border-color: #EF4444; color: #fff; }
      .pkd-stage {
        width: 224px; height: 224px; margin: 0 auto; padding: 10px;
        background: #FFFFFF; border-radius: 14px; display: grid; place-items: center;
        box-shadow: 0 0 0 2px #FFB700, 0 14px 28px -12px rgba(255, 183, 0, .5);
      }
      .pkd-stage img { width: 100%; height: 100%; object-fit: contain; border-radius: 6px; display: block; }
      .pkd-empty {
        text-align: center; color: #334155; font-size: 11.5px; font-weight: 700; line-height: 1.45;
        padding: 12px; border: 2px dashed #94A3B8; border-radius: 10px; width: 100%; height: 100%;
        display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 8px;
      }
      .pkd-empty i { font-size: 28px; color: #F59E0B; }
      .pkd-meta {
        border: 1px solid rgba(148, 163, 184, .35); background: #F8FAFC;
        padding: 9px 12px; display: flex; flex-direction: column; gap: 5px; font-size: 12px;
        clip-path: polygon(8px 0, 100% 0, 100% calc(100% - 8px), calc(100% - 8px) 100%, 0 100%, 0 8px);
      }
      html[data-theme="dark"] .pkd-meta { background: rgba(12, 24, 52, .9); border-color: rgba(56, 189, 248, .25); }
      .pkd-row { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
      .pkd-row span { opacity: .72; font-size: 11px; }
      .pkd-row b { font-family: 'JetBrains Mono', monospace; font-size: 12px; }
      .pkd-acts { display: flex; gap: 8px; }
      .pkd-acts button, .pkd-acts a {
        flex: 1; height: 36px; text-decoration: none;
        clip-path: polygon(7px 0, 100% 0, 100% calc(100% - 7px), calc(100% - 7px) 100%, 0 100%, 0 7px);
        border: 1.5px solid #0EA5E9; background: transparent; color: inherit;
        font-size: 12px; font-weight: 800; cursor: pointer;
        display: inline-flex; align-items: center; justify-content: center; gap: 6px;
      }
      .pkd-acts .pri { background: linear-gradient(90deg, #FFB700, #FF6B00); border-color: transparent; color: #020617; }
      .pkd-acts button:hover, .pkd-acts a:hover { filter: brightness(1.08); }
      @media print { .pkd-fab, .pkd-bd { display: none !important; } }
    `;
    document.head.appendChild(s);
  }

  let modalEl = null;

  function ensureModal() {
    if (modalEl) return modalEl;
    ensureCss();
    const bd = document.createElement('div');
    bd.id = 'pokeDonateModal';
    bd.className = 'pkd-bd no-print';
    bd.setAttribute('role', 'dialog');
    bd.setAttribute('aria-modal', 'true');
    bd.setAttribute('aria-label', 'Ủng hộ PokéLab Studio');
    bd.innerHTML = `
      <div class="pkd-shell">
        <div class="pkd-card">
          <div class="pkd-head">
            <h3><i class="fa-solid fa-mug-hot"></i> Ủng hộ PokéLab Studio</h3>
            <button type="button" class="pkd-x" data-close>✕</button>
          </div>
          <div class="pkd-stage">
            <img id="pkdQrImg" src="${DONATE_CFG.qrPath}" alt="Mã QR ủng hộ PokéLab Studio">
            <div class="pkd-empty" id="pkdQrEmpty" style="display:none">
              <i class="fa-solid fa-qrcode"></i>
              <span>Đặt ảnh <b>qr.png</b> vào thư mục<br><code>assets/img/qr.png</code> để hiển thị.</span>
            </div>
          </div>
          <div class="pkd-meta">
            <div class="pkd-row"><span>Ngân hàng</span><b>${DONATE_CFG.bank || '—'}</b></div>
            <div class="pkd-row"><span>Số tài khoản</span><b>${DONATE_CFG.account || '—'}</b></div>
            <div class="pkd-row"><span>Chủ tài khoản</span><b>${DONATE_CFG.owner || '—'}</b></div>
          </div>
          <div class="pkd-acts">
            <button type="button" class="pri" id="pkdCopy"><i class="fa-regular fa-copy"></i> Copy STK</button>
            <a href="${DONATE_CFG.thanksUrl}"><i class="fa-solid fa-heart" style="color:#F43F5E"></i> Trang cảm ơn</a>
          </div>
        </div>
      </div>
    `;
    document.body.appendChild(bd);

    const img = bd.querySelector('#pkdQrImg');
    const empty = bd.querySelector('#pkdQrEmpty');
    img.onload = () => { img.style.display = 'block'; empty.style.display = 'none'; };
    img.onerror = () => { img.style.display = 'none'; empty.style.display = 'flex'; };

    const close = () => bd.classList.remove('open');
    bd.addEventListener('click', (e) => { if (e.target === bd || e.target.closest('[data-close]')) close(); });
    bd.querySelector('#pkdCopy').onclick = async (e) => {
      if (!DONATE_CFG.account) return;
      try { await navigator.clipboard.writeText(DONATE_CFG.account); } catch {}
      const btn = e.currentTarget;
      const old = btn.innerHTML;
      btn.innerHTML = '<i class="fa-solid fa-check"></i> Đã chép!';
      setTimeout(() => { btn.innerHTML = old; }, 1300);
    };
    window.addEventListener('keydown', (e) => { if (e.key === 'Escape') close(); });
    modalEl = bd;
    return bd;
  }

  function open() { ensureModal().classList.add('open'); }

  function mountFab() {
    if (document.getElementById('pokeDonateFab')) return;
    ensureCss();
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.id = 'pokeDonateFab';
    btn.className = 'pkd-fab no-print';
    btn.title = 'Ủng hộ PokéLab Studio (QR)';
    btn.innerHTML = '<i class="fa-solid fa-qrcode"></i><span>ỦNG HỘ</span>';
    btn.onclick = open;
    document.body.appendChild(btn);
  }

  window.PokeDonate = { open, config: DONATE_CFG };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mountFab);
  else mountFab();
})();
