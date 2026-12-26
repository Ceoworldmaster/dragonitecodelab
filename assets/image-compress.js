/* =====================================================================
 * Automatic WebP Image Compression for localStorage / Share Link Safety
 * - Transparently compresses large PNG/JPEG/BMP/WebP images passed into
 *   FileReader.readAsDataURL() (used by paste, drag-drop, file pickers
 *   for problem diagrams, logos, stamps, watermarks, and covers).
 * - Max dimension: 1200px · Format: image/webp · Quality: 0.80
 * - Skips GIF (keeps animation), SVG, and tiny images (< 45 KB).
 * - Only replaces when the compressed WebP is genuinely smaller!
 * - Shows a crisp Font Awesome toast with exact size savings.
 * - Exposes window.__compressImageFile(file, opts).
 * ===================================================================== */
(function () {
  'use strict';

  const MAX_DIM = 1200;
  const QUALITY = 0.80;
  const MIN_BYTES = 45 * 1024;
  const ELIGIBLE_TYPES = new Set(['image/png', 'image/jpeg', 'image/jpg', 'image/bmp', 'image/webp']);

  function fmtSize(bytes) {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  }

  let toastTimer = null;
  function showCompressToast(beforeBytes, afterBytes, width, height) {
    if (typeof document === 'undefined' || !document.body) return;
    let el = document.getElementById('imgCompToast');
    if (!el) {
      el = document.createElement('div');
      el.id = 'imgCompToast';
      el.className = 'no-print';
      el.style.cssText = [
        'position:fixed',
        'right:20px',
        'top:72px',
        'z-index:9600',
        'display:inline-flex',
        'align-items:center',
        'gap:.48rem',
        'padding:.48rem .78rem',
        'border-radius:10px',
        'background:#0F172A',
        'color:#F8FAFC',
        'border:1px solid rgba(52,211,153,.55)',
        'box-shadow:0 14px 32px -12px rgba(2,6,23,.68)',
        'font-size:.74rem',
        'font-weight:700',
        'pointer-events:none',
        'transition:opacity .22s ease,transform .22s ease',
      ].join(';');
      document.body.appendChild(el);
    }
    const pct = Math.max(1, Math.round((1 - afterBytes / beforeBytes) * 100));
    el.innerHTML =
      `<i class="fa-solid fa-compress" style="color:#34D399"></i>` +
      `<span>Đã nén WebP (${width}×${height}): ` +
      `<span style="color:#94A3B8">${fmtSize(beforeBytes)}</span> → ` +
      `<span style="color:#34D399">${fmtSize(afterBytes)}</span> ` +
      `<span style="color:#FBBF24">(-${pct}%)</span></span>`;
    el.style.opacity = '1';
    el.style.transform = 'translateY(0)';
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      if (!el) return;
      el.style.opacity = '0';
      el.style.transform = 'translateY(-6px)';
    }, 3200);
  }

  function compressImageBlob(blob, opts) {
    const maxDim = (opts && opts.maxDim) || MAX_DIM;
    const quality = (opts && opts.quality) || QUALITY;

    return new Promise((resolve) => {
      if (!blob || !blob.type || !ELIGIBLE_TYPES.has(blob.type.toLowerCase()) || blob.size < MIN_BYTES) {
        resolve({ blob, compressed: false });
        return;
      }
      const objUrl = URL.createObjectURL(blob);
      const img = new Image();
      img.onload = () => {
        try {
          let w = img.naturalWidth || img.width;
          let h = img.naturalHeight || img.height;
          if (!w || !h) {
            URL.revokeObjectURL(objUrl);
            resolve({ blob, compressed: false });
            return;
          }
          if (w > maxDim || h > maxDim) {
            const scale = maxDim / Math.max(w, h);
            w = Math.max(1, Math.round(w * scale));
            h = Math.max(1, Math.round(h * scale));
          }
          const canvas = document.createElement('canvas');
          canvas.width = w;
          canvas.height = h;
          const ctx = canvas.getContext('2d');
          if (!ctx) {
            URL.revokeObjectURL(objUrl);
            resolve({ blob, compressed: false });
            return;
          }
          ctx.drawImage(img, 0, 0, w, h);
          canvas.toBlob(
            (outBlob) => {
              URL.revokeObjectURL(objUrl);
              if (outBlob && outBlob.size > 0 && outBlob.size < blob.size * 0.94) {
                resolve({ blob: outBlob, compressed: true, before: blob.size, after: outBlob.size, w, h });
              } else {
                resolve({ blob, compressed: false });
              }
            },
            'image/webp',
            quality,
          );
        } catch {
          URL.revokeObjectURL(objUrl);
          resolve({ blob, compressed: false });
        }
      };
      img.onerror = () => {
        URL.revokeObjectURL(objUrl);
        resolve({ blob, compressed: false });
      };
      img.src = objUrl;
    });
  }

  // Expose helper API
  window.__compressImageFile = (file, opts) => compressImageBlob(file, opts);

  // Transparently intercept FileReader.prototype.readAsDataURL for large images
  if (typeof FileReader !== 'undefined' && FileReader.prototype && !FileReader.prototype.__webpHooked) {
    const origReadAsDataURL = FileReader.prototype.readAsDataURL;
    FileReader.prototype.__webpHooked = true;
    FileReader.prototype.readAsDataURL = function (blob) {
      const reader = this;
      if (
        !window.__skipImageCompress &&
        blob instanceof Blob &&
        ELIGIBLE_TYPES.has((blob.type || '').toLowerCase()) &&
        blob.size >= MIN_BYTES
      ) {
        compressImageBlob(blob).then((res) => {
          if (res.compressed) {
            showCompressToast(res.before, res.after, res.w, res.h);
          }
          try {
            origReadAsDataURL.call(reader, res.blob);
          } catch {
            origReadAsDataURL.call(reader, blob);
          }
        });
        return;
      }
      return origReadAsDataURL.call(reader, blob);
    };
  }
})();
