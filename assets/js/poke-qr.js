/* =====================================================================
 * PokéLab Studio — Premium Logo-Centered QR Code Renderer
 * - Uses EC Level H (30% error correction) so centered logomain.png
 *   stays 100% scannable on iPhone/Android/Zalo/Chrome scanners.
 * - Clean HTML/CSS layered card for instant screen + vector PDF print.
 * - High-DPI Canvas PNG compositor for Word (.docx) & PNG download.
 * ===================================================================== */
(function initPokeQr() {
  if (window.PokeQR) return;

  const LOGO_SRC = 'assets/img/logomain.png';

  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function buildQrUrl(raw, opts) {
    const clean = String(raw || '').trim();
    if (!clean) return '';
    const o = opts || {};
    const sz = Math.max(140, Math.min(600, Number(o.pixelSize) || 320));
    const fg = String(o.color || '0F172A').replace(/^#/, '');
    const bg = String(o.bg || 'FFFFFF').replace(/^#/, '');
    const margin = o.margin !== undefined ? Number(o.margin) : 2;
    return `https://api.qrserver.com/v1/create-qr-code/?size=${sz}x${sz}&ecc=H&margin=${margin}&color=${fg}&bgcolor=${bg}&format=png&data=${encodeURIComponent(clean)}`;
  }

  function ensureCss() {
    if (document.getElementById('pkQrCss')) return;
    const st = document.createElement('style');
    st.id = 'pkQrCss';
    st.textContent = `
      .pk-qr-card{
        --qr-sz:84px;
        position:relative;display:inline-flex;align-items:center;justify-content:center;
        width:calc(var(--qr-sz) + 14px);height:calc(var(--qr-sz) + 14px);
        padding:7px;border-radius:12px;background:#FFFFFF!important;
        border:1.5px solid #CBD5E1;box-sizing:border-box;
        box-shadow:0 6px 18px -10px rgba(15,23,42,.35);
        flex-shrink:0;
      }
      .pk-qr-card.variant-accent{
        border-color:#0EA5E9;
        background:linear-gradient(135deg,#FFFFFF,#F0F9FF)!important;
        box-shadow:0 10px 26px -12px rgba(14,165,233,.48);
      }
      .pk-qr-card.variant-print{
        border:1.25px solid #334155;border-radius:10px;box-shadow:none;
        background:#FFFFFF!important;
      }
      .pk-qr-card::before,
      .pk-qr-card::after{
        content:"";position:absolute;width:10px;height:10px;pointer-events:none;
        border:2px solid #0EA5E9;opacity:.85;
      }
      .pk-qr-card::before{top:-1.5px;left:-1.5px;border-right:0;border-bottom:0;border-radius:10px 0 0 0}
      .pk-qr-card::after{bottom:-1.5px;right:-1.5px;border-left:0;border-top:0;border-radius:0 0 10px 0}
      .pk-qr-card.variant-print::before,
      .pk-qr-card.variant-print::after{border-color:#0F172A;width:8px;height:8px}
      .pk-qr-img{
        display:block;width:var(--qr-sz)!important;height:var(--qr-sz)!important;
        border-radius:4px;object-fit:contain;image-rendering:pixelated;
      }
      .pk-qr-shield{
        position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);
        width:calc(var(--qr-sz) * 0.27);height:calc(var(--qr-sz) * 0.27);
        min-width:18px;min-height:18px;max-width:44px;max-height:44px;
        border-radius:26%;background:#FFFFFF!important;
        border:1.8px solid #0EA5E9;padding:2px;box-sizing:border-box;
        display:flex;align-items:center;justify-content:center;
        box-shadow:0 2px 6px rgba(15,23,42,.22);
        pointer-events:none;
      }
      .pk-qr-card.variant-print .pk-qr-shield{border-color:#0F172A;border-width:1.4px;box-shadow:none}
      .pk-qr-logo{
        display:block!important;width:100%!important;height:100%!important;
        object-fit:contain!important;border-radius:20%;
      }
      @media print{
        .pk-qr-card{
          box-shadow:none!important;
          -webkit-print-color-adjust:exact;print-color-adjust:exact;
        }
        .pk-qr-shield{box-shadow:none!important;-webkit-print-color-adjust:exact;print-color-adjust:exact}
      }
    `;
    document.head.appendChild(st);
  }

  function renderHtml(data, opts) {
    ensureCss();
    const o = opts || {};
    const sz = Math.max(52, Math.min(240, Number(o.size) || 80));
    const variant = o.variant === 'accent' ? 'variant-accent' : 'variant-print';
    const src = buildQrUrl(data, {
      pixelSize: Math.max(240, sz * 3),
      color: o.color || (o.variant === 'accent' ? '0C4A6E' : '0F172A'),
      bg: 'FFFFFF',
      margin: o.margin !== undefined ? o.margin : 2,
    });
    if (!src) return '';
    const alt = esc(o.alt || 'QR Code PokéLab Studio');
    return (
      `<span class="pk-qr-card ${variant}" style="--qr-sz:${sz}px">` +
        `<img class="pk-qr-img ef-qr-img" src="${esc(src)}" alt="${alt}" width="${sz}" height="${sz}" crossorigin="anonymous">` +
        `<span class="pk-qr-shield" aria-hidden="true"><img class="pk-qr-logo" src="${esc(LOGO_SRC)}" alt=""></span>` +
      `</span>`
    );
  }

  function loadImg(url, crossOrigin) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      if (crossOrigin) img.crossOrigin = 'anonymous';
      img.onload = () => resolve(img);
      img.onerror = () => reject(new Error('Không tải được ảnh: ' + url));
      img.src = url;
    });
  }

  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  }

  // Returns Uint8Array PNG with crisp border, corner brackets, and centered logomain.png!
  async function toPngBytes(data, opts) {
    const o = opts || {};
    const size = Math.max(240, Math.min(800, Number(o.pixelSize) || 400));
    const pad = Math.round(size * 0.06);
    const total = size + pad * 2;
    const qrSrc = buildQrUrl(data, {
      pixelSize: size,
      color: o.color || '0F172A',
      bg: 'FFFFFF',
      margin: 2,
    });

    // Try canvas composite with centered logo first
    try {
      const qrImg = await loadImg(qrSrc, true);
      const canvas = document.createElement('canvas');
      canvas.width = total;
      canvas.height = total;
      const ctx = canvas.getContext('2d');

      // White rounded frame
      ctx.fillStyle = '#FFFFFF';
      roundRect(ctx, 0, 0, total, total, Math.round(total * 0.06));
      ctx.fill();

      // Subtle border
      ctx.strokeStyle = o.accent ? '#0EA5E9' : '#1E293B';
      ctx.lineWidth = Math.max(2, Math.round(total * 0.008));
      roundRect(ctx, ctx.lineWidth / 2, ctx.lineWidth / 2, total - ctx.lineWidth, total - ctx.lineWidth, Math.round(total * 0.055));
      ctx.stroke();

      // Draw QR code
      ctx.drawImage(qrImg, pad, pad, size, size);

      // Draw centered logomain.png shield (24% of QR width — safe inside EC Level H 30%!)
      try {
        const logoImg = await loadImg(LOGO_SRC, false);
        const sSize = Math.round(size * 0.25);
        const sx = Math.round((total - sSize) / 2);
        const sy = Math.round((total - sSize) / 2);
        const sr = Math.round(sSize * 0.24);
        ctx.fillStyle = '#FFFFFF';
        roundRect(ctx, sx, sy, sSize, sSize, sr);
        ctx.fill();
        ctx.strokeStyle = o.accent ? '#0EA5E9' : '#0F172A';
        ctx.lineWidth = Math.max(2, Math.round(sSize * 0.045));
        roundRect(ctx, sx, sy, sSize, sSize, sr);
        ctx.stroke();
        const inner = Math.round(sSize * 0.1);
        ctx.drawImage(logoImg, sx + inner, sy + inner, sSize - inner * 2, sSize - inner * 2);
      } catch (_) {
        // Logo load failed (ignore — still return crisp QR)
      }

      const blob = await new Promise((res) => canvas.toBlob(res, 'image/png'));
      if (blob) return new Uint8Array(await blob.arrayBuffer());
    } catch (_) {
      // Fallback: raw EC-H PNG fetch without canvas composite
    }

    const r = await fetch(qrSrc);
    if (!r.ok) return null;
    return new Uint8Array(await r.arrayBuffer());
  }

  async function downloadPng(data, filename, opts) {
    const bytes = await toPngBytes(data, Object.assign({ pixelSize: 520, accent: true }, opts || {}));
    if (!bytes) throw new Error('Không tạo được ảnh QR (kiểm tra kết nối mạng).');
    const url = URL.createObjectURL(new Blob([bytes], { type: 'image/png' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = filename || 'pokelab-qr.png';
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
  }

  ensureCss();
  window.PokeQR = {
    LOGO_SRC,
    buildQrUrl,
    renderHtml,
    toPngBytes,
    downloadPng,
    ensureCss,
  };
})();
