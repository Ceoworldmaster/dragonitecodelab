/* =====================================================================
 * PokéLab Exam Export Kit (Zero-Dependency Client-Side)
 *   • Valid OOXML Word (.docx) generator — opens cleanly in MS Word,
 *     LibreOffice Writer & Google Docs with full Vietnamese Unicode.
 *   • Full Contest Package (.zip) — bundles statement.html (A4 print),
 *     statement.md (OJ), problem.yaml, config.ini (Themis), samples/,
 *     solution.<ext>, gen.py and tests/.
 * ===================================================================== */
(function () {
  'use strict';

  const enc = new TextEncoder();

  // ---------- Pure-JS PKZIP (STORE method, zero dependencies) ----------
  let CRC_TBL = null;
  function crc32(bytes) {
    if (!CRC_TBL) {
      CRC_TBL = new Uint32Array(256);
      for (let n = 0; n < 256; n++) {
        let c = n;
        for (let k = 0; k < 8; k++) c = (c & 1) ? (0xEDB88320 ^ (c >>> 1)) : (c >>> 1);
        CRC_TBL[n] = c >>> 0;
      }
    }
    let c = -1;
    for (let i = 0; i < bytes.length; i++) c = CRC_TBL[(c ^ bytes[i]) & 255] ^ (c >>> 8);
    return (c ^ -1) >>> 0;
  }

  function toBytes(v) {
    if (v instanceof Uint8Array) return v;
    return enc.encode(String(v == null ? '' : v));
  }

  function buildZipBlob(files) {
    const parts = [];
    const central = [];
    let offset = 0;
    const d = new Date();
    const tm = (d.getHours() << 11) | (d.getMinutes() << 5) | (d.getSeconds() >> 1);
    const dt = ((d.getFullYear() - 1980) << 9) | ((d.getMonth() + 1) << 5) | d.getDate();

    files.forEach((f) => {
      const nameBytes = enc.encode(String(f.name || 'file.txt').replace(/^\/+/, ''));
      const data = toBytes(f.data);
      const crc = crc32(data);
      const sz = data.length;

      const lh = new DataView(new ArrayBuffer(30));
      lh.setUint32(0, 0x04034b50, true);
      lh.setUint16(4, 20, true);
      lh.setUint16(6, 0x0800, true);
      lh.setUint16(8, 0, true);
      lh.setUint16(10, tm, true);
      lh.setUint16(12, dt, true);
      lh.setUint32(14, crc, true);
      lh.setUint32(18, sz, true);
      lh.setUint32(22, sz, true);
      lh.setUint16(26, nameBytes.length, true);
      lh.setUint16(28, 0, true);
      parts.push(new Uint8Array(lh.buffer), nameBytes, data);

      const ch = new DataView(new ArrayBuffer(46));
      ch.setUint32(0, 0x02014b50, true);
      ch.setUint16(4, 20, true);
      ch.setUint16(6, 20, true);
      ch.setUint16(8, 0x0800, true);
      ch.setUint16(10, 0, true);
      ch.setUint16(12, tm, true);
      ch.setUint16(14, dt, true);
      ch.setUint32(16, crc, true);
      ch.setUint32(20, sz, true);
      ch.setUint32(24, sz, true);
      ch.setUint16(28, nameBytes.length, true);
      ch.setUint32(42, offset, true);
      central.push(new Uint8Array(ch.buffer), nameBytes);
      offset += 30 + nameBytes.length + sz;
    });

    let cSize = 0;
    central.forEach((x) => { cSize += x.length; });
    const eocd = new DataView(new ArrayBuffer(22));
    eocd.setUint32(0, 0x06054b50, true);
    eocd.setUint16(8, files.length, true);
    eocd.setUint16(10, files.length, true);
    eocd.setUint32(12, cSize, true);
    eocd.setUint32(16, offset, true);
    return new Blob(parts.concat(central, [new Uint8Array(eocd.buffer)]), { type: 'application/zip' });
  }

  function downloadBlob(blob, filename) {
    const u = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = u;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(u), 2000);
  }

  function escXml(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&apos;');
  }

  function escHtml(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function safeSlug(s, fallback) {
    const out = String(s || '')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/đ/g, 'd').replace(/Đ/g, 'D')
      .replace(/[^A-Za-z0-9_-]+/g, '_')
      .replace(/^_+|_+$/g, '');
    return out || fallback || 'DE_THI';
  }

  // ---------- Math & Inline Markup Cleanup for Word (.docx) ----------
  const DOCX_TEXT_W = 9746; // A4 (11906) - left (1080) - right (1080) ~ 172mm
  const DOCX_THEME = {
    navy: '0F2957',      // Deep royal navy — titles, headings, header ink
    accent: '1E3A8A',    // Royal blue — structural rules, org, key labels
    accentSoft: '3B82F6',// Soft blue — note left bar
    headFill: 'E0EAFA',  // Soft refined blue — toner-friendly, B/W crisp
    zebra: 'F8FAFC',     // Subtle alternating row tint
    codeFill: 'F1F5F9',  // Subtle inline code & code block fill
    border: '94A3B8',    // Inner gridlines
    rule: 'CBD5E1',      // Hairline dividers
    ink: '111827',       // Crisp body text
    muted: '475569',     // Subtitles, footer, notes
  };

  const SUP_MAP = { '0': '⁰', '1': '¹', '2': '²', '3': '³', '4': '⁴', '5': '⁵', '6': '⁶', '7': '⁷', '8': '⁸', '9': '⁹', '+': '⁺', '-': '⁻', '=': '⁼', '(': '⁽', ')': '⁾', 'n': 'ⁿ', 'i': 'ⁱ', 'k': 'ᵏ', 'j': 'ʲ', 'm': 'ᵐ', 'x': 'ˣ' };
  const SUB_MAP = { '0': '₀', '1': '₁', '2': '₂', '3': '₃', '4': '₄', '5': '₅', '6': '₆', '7': '₇', '8': '₈', '9': '₉', '+': '₊', '-': '₋', '=': '₌', '(': '₍', ')': '₎', 'a': 'ₐ', 'e': 'ₑ', 'i': 'ᵢ', 'j': 'ⱼ', 'k': 'ₖ', 'l': 'ₗ', 'm': 'ₘ', 'n': 'ₙ', 'o': 'ₒ', 'p': 'ₚ', 'r': 'ᵣ', 's': 'ₛ', 't': 'ₜ', 'u': 'ᵤ', 'v': 'ᵥ', 'x': 'ₓ' };

  function toScript(str, map) {
    let out = '';
    for (let i = 0; i < str.length; i++) out += map[str[i]] || str[i];
    return out;
  }

  function docxMathToUnicode(raw) {
    let s = String(raw || '').trim();
    s = s
      .replace(/\\(?:left|right|big|Big|bigg|Bigg)\b/g, '')
      .replace(/\\text\{([^}]*)\}/g, '$1')
      .replace(/\\mathrm\{([^}]*)\}/g, '$1')
      .replace(/\\mathbf\{([^}]*)\}/g, '$1')
      .replace(/\\mathit\{([^}]*)\}/g, '$1')
      .replace(/\\frac\{([^{}]*)\}\{([^{}]*)\}/g, '($1/$2)')
      .replace(/\\sqrt\{([^{}]*)\}/g, '√($1)')
      .replace(/\\binom\{([^{}]*)\}\{([^{}]*)\}/g, 'C($1, $2)')
      .replace(/\\leq?\b/g, '≤').replace(/\\geq?\b/g, '≥')
      .replace(/\\neq?\b/g, '≠').replace(/\\approx\b/g, '≈').replace(/\\equiv\b/g, '≡')
      .replace(/\\cdot\b/g, '·').replace(/\\times\b/g, '×').replace(/\\div\b/g, '÷')
      .replace(/\\pm\b/g, '±').replace(/\\mp\b/g, '∓')
      .replace(/\\(?:ldots|cdots|dots)\b/g, '…')
      .replace(/\\infty\b/g, '∞')
      .replace(/\\notin\b/g, '∉').replace(/\\in\b/g, '∈')
      .replace(/\\subseteq\b/g, '⊆').replace(/\\subset\b/g, '⊂')
      .replace(/\\cup\b/g, '∪').replace(/\\cap\b/g, '∩')
      .replace(/\\emptyset\b/g, '∅')
      .replace(/\\Leftrightarrow\b/g, '⇔').replace(/\\Rightarrow\b/g, '⇒').replace(/\\Leftarrow\b/g, '⇐')
      .replace(/\\(?:to|rightarrow)\b/g, '→').replace(/\\leftarrow\b/g, '←')
      .replace(/\\forall\b/g, '∀').replace(/\\exists\b/g, '∃')
      .replace(/\\sum\b/g, '∑').replace(/\\prod\b/g, '∏')
      .replace(/\\lfloor\b/g, '⌊').replace(/\\rfloor\b/g, '⌋')
      .replace(/\\lceil\b/g, '⌈').replace(/\\rceil\b/g, '⌉')
      .replace(/\\bmod\b/g, ' mod ').replace(/\\pmod\{([^}]*)\}/g, ' (mod $1)')
      .replace(/\\(min|max|gcd|lcm|log|ln|sin|cos|tan|abs)\b/g, '$1')
      .replace(/\\([{}%_])/g, '$1')
      .replace(/\\[,;! ]/g, ' ')
      .replace(/\\quad\b/g, '  ')
      .replace(/\^\{([0-9+\-=()nijkxm]+)\}/g, (_, g) => toScript(g, SUP_MAP))
      .replace(/\^([0-9nijkmx])/g, (_, g) => SUP_MAP[g] || ('^' + g))
      .replace(/_\{([0-9+\-=()aeijklmnoprstuvx]+)\}/g, (_, g) => toScript(g, SUB_MAP))
      .replace(/_([0-9aeijklmnoprstuvx])/g, (_, g) => SUB_MAP[g] || ('_' + g))
      .replace(/[{}]/g, '')
      .replace(/\\/g, '')
      .replace(/\s{2,}/g, ' ')
      .trim();
    return s;
  }

  function cleanMarkupForDocx(raw) {
    return String(raw || '')
      .replace(/\r\n/g, '\n')
      .replace(/\[img:[^\]]+\]/gi, '[Hình minh họa]')
      .replace(/\[\/?(?:ul|ol|align[^\]]*|indent|hr)\]/gi, '')
      .replace(/\[color=[^\]]+\]([\s\S]*?)\[\/color\]/gi, '$1')
      .replace(/\[size=[^\]]+\]([\s\S]*?)\[\/size\]/gi, '$1')
      .replace(/\[font=[^\]]+\]([\s\S]*?)\[\/font\]/gi, '$1')
      .replace(/==(?:[a-z#0-9]+:)?([\s\S]*?)==/gi, '$1')
      .replace(/\[u\]([\s\S]*?)\[\/u\]/gi, '$1')
      .replace(/\[s\]([\s\S]*?)\[\/s\]/gi, '$1')
      .replace(/\$\$([\s\S]*?)\$\$/g, (_, m) => docxMathToUnicode(m))
      .replace(/\$([^$\n]+)\$/g, (_, m) => docxMathToUnicode(m))
      .trim();
  }

  // Strict OOXML CT_RPr order: rFonts, b, i, color, spacing, sz, szCs, shd
  function docxRunPr(opts, b, it, isCode) {
    const o = opts || {};
    const font = isCode ? 'Courier New' : (o.font || 'Times New Roman');
    const size = isCode ? Math.max(18, (o.size || 23) - 2) : (o.size || 23);
    const bold = (b || o.bold) ? '<w:b/>' : '';
    const italic = (it || o.italic) ? '<w:i/>' : '';
    const color = isCode ? `<w:color w:val="${DOCX_THEME.navy}"/>` : (o.color ? `<w:color w:val="${o.color}"/>` : '');
    const track = o.letterSpacing ? `<w:spacing w:val="${o.letterSpacing}"/>` : '';
    const shd = isCode ? `<w:shd w:val="clear" w:color="auto" w:fill="${DOCX_THEME.codeFill}"/>` : '';
    return `<w:rPr><w:rFonts w:ascii="${font}" w:hAnsi="${font}" w:cs="${font}"/>${bold}${italic}${color}${track}<w:sz w:val="${size}"/><w:szCs w:val="${size}"/>${shd}</w:rPr>`;
  }

  function docxRunsFromText(line, opts) {
    const parts = [];
    const re = /(\*\*\*[^*]+\*\*\*|\*\*[^*]+\*\*|__[^_]+__|`[^`\n]+`)/g;
    let last = 0, m;
    const pushRun = (txt, b, it, isCode) => {
      if (!txt) return;
      parts.push(`<w:r>${docxRunPr(opts, b, it, isCode)}<w:t xml:space="preserve">${escXml(txt)}</w:t></w:r>`);
    };
    const src = String(line == null ? '' : line);
    while ((m = re.exec(src)) !== null) {
      if (m.index > last) pushRun(src.slice(last, m.index), false, false, false);
      const tok = m[0];
      if (tok.startsWith('***')) pushRun(tok.slice(3, -3), true, true, false);
      else if (tok.startsWith('**')) pushRun(tok.slice(2, -2), true, false, false);
      else if (tok.startsWith('__')) pushRun(tok.slice(2, -2), false, true, false);
      else if (tok.startsWith('`')) pushRun(tok.slice(1, -1), false, false, true);
      last = m.index + tok.length;
    }
    if (last < src.length) pushRun(src.slice(last), false, false, false);
    if (!parts.length) pushRun('', false, false, false);
    return parts.join('');
  }

  function docxBorderSide(tag, spec) {
    if (!spec) return '';
    return `<w:${tag} w:val="${spec.val || 'single'}" w:sz="${spec.sz || 4}" w:space="${spec.space != null ? spec.space : 4}" w:color="${spec.color || DOCX_THEME.rule}"/>`;
  }

  // Strict OOXML CT_PPr order: keepNext, keepLines, pBdr, shd, spacing, ind, jc
  function docxPara(text, opts) {
    const o = opts || {};
    const keepNext = o.keepNext ? '<w:keepNext/>' : '';
    const keepLines = o.keepLines ? '<w:keepLines/>' : '';
    const bTop = docxBorderSide('top', o.topBorder);
    const bBot = docxBorderSide('bottom', o.bottomBorder);
    const bLeft = docxBorderSide('left', o.leftBorder);
    const bRight = docxBorderSide('right', o.rightBorder);
    const pBdr = (bTop || bBot || bLeft || bRight) ? `<w:pBdr>${bTop}${bLeft}${bBot}${bRight}</w:pBdr>` : '';
    const shd = o.shade ? `<w:shd w:val="clear" w:color="auto" w:fill="${o.shade}"/>` : '';
    const before = o.before != null ? o.before : 0;
    const after = o.after != null ? o.after : 75;
    const spacing = `<w:spacing w:before="${before}" w:after="${after}" w:line="${o.line || 288}" w:lineRule="auto"/>`;
    let ind = '';
    if (o.left != null) {
      const attrs = [`w:left="${o.left}"`];
      if (o.right != null) attrs.push(`w:right="${o.right}"`);
      if (o.hanging != null) attrs.push(`w:hanging="${o.hanging}"`);
      ind = `<w:ind ${attrs.join(' ')}/>`;
    } else if (o.indent) {
      ind = `<w:ind w:firstLine="${o.indent}"/>`;
    } else if (o.right != null) {
      ind = `<w:ind w:right="${o.right}"/>`;
    }
    const jc = `<w:jc w:val="${o.align || 'left'}"/>`;
    return `<w:p><w:pPr>${keepNext}${keepLines}${pBdr}${shd}${spacing}${ind}${jc}</w:pPr>${docxRunsFromText(text, o)}</w:p>`;
  }

  function docxSectionHeading(title, opts) {
    const o = opts || {};
    return docxPara(title, {
      bold: true,
      size: o.size || 24,
      color: o.color || DOCX_THEME.navy,
      before: o.before != null ? o.before : 165,
      after: o.after != null ? o.after : 65,
      line: 260,
      keepNext: true,
      bottomBorder: { val: 'single', sz: 6, space: 2, color: DOCX_THEME.rule },
    });
  }

  // Strict OOXML CT_TcPr order: tcW, tcBorders, shd, tcMar, vAlign
  function docxCell(contentXml, opts) {
    const o = opts || {};
    const width = o.w ? `<w:tcW w:w="${o.w}" w:type="dxa"/>` : '';
    const cbTop = docxBorderSide('top', o.bTop ? Object.assign({ space: 0 }, o.bTop) : null);
    const cbLeft = docxBorderSide('left', o.bLeft ? Object.assign({ space: 0 }, o.bLeft) : null);
    const cbBot = docxBorderSide('bottom', o.bBottom ? Object.assign({ space: 0 }, o.bBottom) : null);
    const cbRight = docxBorderSide('right', o.bRight ? Object.assign({ space: 0 }, o.bRight) : null);
    const tcBorders = (cbTop || cbLeft || cbBot || cbRight) ? `<w:tcBorders>${cbTop}${cbLeft}${cbBot}${cbRight}</w:tcBorders>` : '';
    const shd = o.fill ? `<w:shd w:val="clear" w:color="auto" w:fill="${o.fill}"/>` : '';
    const pt = o.padTop != null ? o.padTop : 90;
    const pb = o.padBottom != null ? o.padBottom : 90;
    const pl = o.padLeft != null ? o.padLeft : 125;
    const pr = o.padRight != null ? o.padRight : 125;
    const tcMar = `<w:tcMar><w:top w:w="${pt}" w:type="dxa"/><w:left w:w="${pl}" w:type="dxa"/><w:bottom w:w="${pb}" w:type="dxa"/><w:right w:w="${pr}" w:type="dxa"/></w:tcMar>`;
    const vAlign = `<w:vAlign w:val="${o.vAlign || 'top'}"/>`;
    return `<w:tc><w:tcPr>${width}${tcBorders}${shd}${tcMar}${vAlign}</w:tcPr>${contentXml}</w:tc>`;
  }

  // Every table header cell is ALWAYS centered horizontally AND vertically
  function docxHeaderCell(text, opts) {
    const o = opts || {};
    const para = docxPara(text, {
      align: 'center',
      bold: true,
      font: o.font || 'Times New Roman',
      size: o.size || 20,
      color: o.color || DOCX_THEME.navy,
      after: 0,
      line: 240,
    });
    return docxCell(para, {
      w: o.w,
      fill: o.fill || DOCX_THEME.headFill,
      vAlign: 'center',
      padTop: o.padTop != null ? o.padTop : 110,
      padBottom: o.padBottom != null ? o.padBottom : 110,
      padLeft: o.padLeft != null ? o.padLeft : 110,
      padRight: o.padRight != null ? o.padRight : 110,
      bBottom: { val: 'single', sz: 10, color: DOCX_THEME.accent },
    });
  }

  // Strict OOXML CT_TrPrBase order: cantSplit, tblHeader
  function docxRow(cellsXml, isHeader) {
    const trPr = isHeader
      ? '<w:trPr><w:cantSplit/><w:tblHeader/></w:trPr>'
      : '<w:trPr><w:cantSplit/></w:trPr>';
    return `<w:tr>${trPr}${cellsXml.join('')}</w:tr>`;
  }

  // Strict OOXML CT_TblPr order: tblW, jc, tblBorders, tblLayout, tblCellMar
  function docxTable(rowsXml, colWidths, opts) {
    const o = opts || {};
    const widths = Array.isArray(colWidths) && colWidths.length ? colWidths : [DOCX_TEXT_W];
    const totalW = widths.reduce((a, b) => a + b, 0);
    const outerColor = o.outerColor || DOCX_THEME.accent;
    const innerColor = o.innerColor || DOCX_THEME.border;
    const borders = `<w:tblBorders>
      <w:top w:val="single" w:sz="8" w:space="0" w:color="${outerColor}"/>
      <w:left w:val="single" w:sz="6" w:space="0" w:color="${outerColor}"/>
      <w:bottom w:val="single" w:sz="8" w:space="0" w:color="${outerColor}"/>
      <w:right w:val="single" w:sz="6" w:space="0" w:color="${outerColor}"/>
      <w:insideH w:val="single" w:sz="4" w:space="0" w:color="${innerColor}"/>
      <w:insideV w:val="single" w:sz="4" w:space="0" w:color="${innerColor}"/>
    </w:tblBorders>`;
    const tblGrid = `<w:tblGrid>${widths.map((w) => `<w:gridCol w:w="${w}"/>`).join('')}</w:tblGrid>`;
    return `<w:tbl><w:tblPr><w:tblW w:w="${totalW}" w:type="dxa"/><w:jc w:val="center"/>${borders}<w:tblLayout w:type="fixed"/></w:tblPr>${tblGrid}${rowsXml.join('')}</w:tbl>`;
  }

  function docxCodeBlock(body) {
    const lines = String(body || '').replace(/\r\n/g, '\n').replace(/^\n+|\n+$/g, '').split('\n');
    if (!lines.length) return '';
    return lines.map((line, i) => docxPara(line, {
      font: 'Courier New',
      size: 19,
      color: DOCX_THEME.ink,
      shade: DOCX_THEME.codeFill,
      left: 220,
      right: 120,
      line: 240,
      before: i === 0 ? 60 : 0,
      after: i === lines.length - 1 ? 80 : 0,
      keepLines: true,
      leftBorder: { val: 'single', sz: 12, space: 8, color: DOCX_THEME.accent },
    })).join('');
  }

  function parseCustomTableToDocx(attrStr, body) {
    const rows = String(body || '').replace(/\r\n/g, '\n').split('\n').map((r) => r.trim()).filter(Boolean);
    if (!rows.length) return '';
    const cellRows = rows.map((r) => r.split('|').map((c) => cleanMarkupForDocx(c.trim())));
    const colCount = cellRows.reduce((m, r) => Math.max(m, r.length), 1);
    const attrs = {};
    ((attrStr || '').match(/(\w+)=(\S+)/g) || []).forEach((pair) => {
      const mm = pair.match(/(\w+)=(\S+)/);
      if (mm) attrs[mm[1]] = mm[2];
    });
    const headerMode = ['row', 'col', 'both', 'none'].includes(attrs.header) ? attrs.header : 'row';
    const ALIGN_MAP = { l: 'left', c: 'center', r: 'right', left: 'left', center: 'center', right: 'right' };
    const aligns = attrs.align ? attrs.align.split(',').map((a) => ALIGN_MAP[a] || 'left') : [];
    const useHeadRow = headerMode === 'row' || headerMode === 'both';
    const useHeadCol = headerMode === 'col' || headerMode === 'both';

    // Proportional column widths based on max text length, summing exactly to DOCX_TEXT_W
    const weights = new Array(colCount).fill(8);
    cellRows.forEach((r) => {
      for (let i = 0; i < colCount; i++) {
        weights[i] = Math.max(weights[i], Math.min(48, String(r[i] || '').length + 4));
      }
    });
    const wSum = weights.reduce((a, b) => a + b, 0) || 1;
    const colWidths = weights.map((w) => Math.max(900, Math.round((w / wSum) * DOCX_TEXT_W)));
    const diff = DOCX_TEXT_W - colWidths.reduce((a, b) => a + b, 0);
    colWidths[colWidths.length - 1] += diff;

    const xmlRows = [];
    let bodyRows = cellRows;
    if (useHeadRow) {
      const hCells = [];
      for (let i = 0; i < colCount; i++) {
        hCells.push(docxHeaderCell(cellRows[0][i] || '', { w: colWidths[i] }));
      }
      xmlRows.push(docxRow(hCells, true));
      bodyRows = cellRows.slice(1);
    }
    bodyRows.forEach((r, ri) => {
      const rowFill = ri % 2 === 1 ? DOCX_THEME.zebra : '';
      const cells = [];
      for (let i = 0; i < colCount; i++) {
        const val = r[i] || '';
        if (useHeadCol && i === 0) {
          cells.push(docxHeaderCell(val, { w: colWidths[i] }));
        } else {
          cells.push(docxCell(
            docxPara(val, { align: aligns[i] || 'left', size: 20, color: DOCX_THEME.ink, after: 0, line: 250 }),
            { w: colWidths[i], fill: rowFill, vAlign: 'center', padTop: 80, padBottom: 80 }
          ));
        }
      }
      xmlRows.push(docxRow(cells, false));
    });
    return docxTable(xmlRows, colWidths) + docxPara('', { after: 60, line: 120 });
  }

  function docxMultiParas(raw, opts) {
    const src = String(raw || '').replace(/\r\n/g, '\n');
    if (!src.trim()) return '';
    // Split out [table]...[/table] and [code]...[/code] blocks first so tables render as real Word tables
    const tokenRe = /(\[table([^\]]*)\]([\s\S]*?)\[\/table\]|\[code(?::[\w+#.]+)?\]\n?([\s\S]*?)\n?\[\/code\]|\[align=(left|center|right)\]([\s\S]*?)\[\/align\])/gi;
    const chunks = [];
    let last = 0, m;
    while ((m = tokenRe.exec(src)) !== null) {
      if (m.index > last) chunks.push({ kind: 'text', text: src.slice(last, m.index) });
      if (m[0].toLowerCase().startsWith('[table')) {
        chunks.push({ kind: 'table', attr: m[2], body: m[3] });
      } else if (m[0].toLowerCase().startsWith('[code')) {
        chunks.push({ kind: 'code', body: m[4] });
      } else {
        chunks.push({ kind: 'align', align: m[5].toLowerCase(), body: m[6] });
      }
      last = m.index + m[0].length;
    }
    if (last < src.length) chunks.push({ kind: 'text', text: src.slice(last) });

    return chunks.map((ch) => {
      if (ch.kind === 'table') return parseCustomTableToDocx(ch.attr, ch.body);
      if (ch.kind === 'code') return docxCodeBlock(ch.body);
      if (ch.kind === 'align') return docxMultiParas(ch.body, Object.assign({}, opts, { align: ch.align, indent: 0 }));
      const cleaned = cleanMarkupForDocx(ch.text);
      if (!cleaned) return '';
      return cleaned.split(/\n+/).map((l) => {
        const s = l.trim();
        if (!s) return '';
        if (/^[-•*]\s+/.test(s)) {
          return docxPara('• ' + s.replace(/^[-•*]\s+/, ''), Object.assign({}, opts, { left: 360, hanging: 180, indent: 0, after: 40 }));
        }
        return docxPara(s, opts);
      }).join('');
    }).join('');
  }

  // ---------- Normalize Exam Problem State from DOM / Bridge / Context ----------
  function readCurrentProblemFromPage() {
    const val = (id) => {
      const el = document.getElementById(id);
      return el ? String(el.value || '').trim() : '';
    };
    let st = null;
    try {
      st = window.__aiStudioBridge && typeof window.__aiStudioBridge.getCurrentState === 'function'
        ? window.__aiStudioBridge.getCurrentState()
        : null;
    } catch {}
    if (!st) {
      try {
        const ctx = JSON.parse(localStorage.getItem('pokelab_testgen_context_v1') || 'null');
        if (ctx) {
          return {
            org: ctx.org || '',
            orgSub: ctx.orgSub || '',
            title: ctx.title || ctx.code || 'Bài toán',
            code: ctx.code || 'PROB',
            file: ctx.file || `${ctx.code || 'PROB'}.*`,
            timeLimit: ctx.timeLimit || '1 giây / test',
            memLimit: ctx.memLimit || '256 MB',
            desc: ctx.desc || '',
            req: ctx.req || '',
            inputSpec: ctx.inputSpec || '',
            outputSpec: ctx.outputSpec || '',
            constraints: ctx.constraints || '',
            subtasks: Array.isArray(ctx.subtaskList) ? ctx.subtaskList : [],
            subtasksText: ctx.subtasks || '',
            samples: Array.isArray(ctx.samples) && ctx.samples.length
              ? ctx.samples
              : (ctx.sampleInput || ctx.sampleOutput ? [{ input: ctx.sampleInput || '', output: ctx.sampleOutput || '', explain: '' }] : []),
            note: ctx.note || '',
            solutionText: ctx.solutionText || '',
            solutionCode: ctx.solutionCode || '',
          };
        }
      } catch {}
    }

    const meta = (st && st.meta) || {};
    const body = (st && st.body) || {};
    const code = meta['f-code'] || val('f-code') || 'PROB';
    const subArr = (st && Array.isArray(st.sub)) ? st.sub : [];
    const ioArr = (st && Array.isArray(st.io)) ? st.io : [];
    const sol = st && st.sol ? st.sol : null;
    let solutionText = '';
    let solutionCode = '';
    if (sol && Array.isArray(sol.items)) {
      const txts = [];
      sol.items.forEach((it) => {
        if (it.title) txts.push(`## ${it.title}`);
        if (Array.isArray(it.blocks)) {
          it.blocks.forEach((b) => {
            if (b.type === 'code' && b.code) {
              if (!solutionCode) solutionCode = b.code;
              txts.push('```\n' + b.code + '\n```');
            } else if (b.text) txts.push(b.text);
          });
        }
      });
      solutionText = txts.join('\n\n');
    }

    return {
      org: meta['f-org'] || val('f-org'),
      orgSub: meta['f-org-sub'] || val('f-org-sub'),
      title: meta['f-title'] || val('f-title') || code,
      code,
      file: meta['f-file'] || val('f-file') || `${code}.*`,
      timeLimit: meta['f-time'] || val('f-time') || '1 giây / test',
      memLimit: meta['f-mem'] || val('f-mem') || '256 MB',
      desc: body['f-desc'] || val('f-desc'),
      req: body['f-req'] || val('f-req'),
      inputSpec: body['f-input-req'] || val('f-input-req'),
      outputSpec: body['f-output-req'] || val('f-output-req'),
      constraints: body['f-gcons'] || val('f-gcons'),
      subtasks: subArr,
      subtasksText: subArr.map((s, i) => `${s.desc || `Subtask ${i + 1}`}: ${s.cond || ''}`).join('\n'),
      samples: ioArr.filter((t) => (t.input || '').trim() || (t.output || '').trim()),
      note: body['f-note'] || val('f-note'),
      solutionText,
      solutionCode,
    };
  }

  // ---------- Build Genuine OOXML .docx Blob ----------
  function buildDocxBlob(p) {
    const prob = p || readCurrentProblemFromPage();
    const parts = [];
    const bodyOpts = { align: 'both', indent: 420, size: 23, color: DOCX_THEME.ink, line: 288, after: 75 };
    const bulletOpts = { align: 'both', left: 360, hanging: 180, size: 23, color: DOCX_THEME.ink, line: 276, after: 40 };

    // Masthead / Exam Header
    if (prob.org) {
      parts.push(docxPara(prob.org.toUpperCase(), {
        align: 'center', bold: true, size: 21, color: DOCX_THEME.accent,
        letterSpacing: 16, before: 0, after: prob.orgSub ? 15 : 55, line: 240, keepNext: true,
      }));
    }
    if (prob.orgSub) {
      parts.push(docxPara(prob.orgSub, {
        align: 'center', italic: true, size: 19, color: DOCX_THEME.muted,
        before: 0, after: 60, line: 230, keepNext: true,
      }));
    }

    // Problem Title + Accent Rule
    parts.push(docxPara(prob.title || prob.code, {
      align: 'center', bold: true, size: 34, color: DOCX_THEME.navy,
      letterSpacing: 10, before: (prob.org || prob.orgSub) ? 40 : 10, after: 35, line: 270, keepNext: true,
    }));
    parts.push(docxPara(`MÃ BÀI: ${String(prob.code || 'PROB').toUpperCase()}`, {
      align: 'center', bold: true, size: 19, color: DOCX_THEME.accent,
      letterSpacing: 24, before: 0, after: 150, line: 230, keepNext: true,
      bottomBorder: { val: 'double', sz: 6, space: 6, color: DOCX_THEME.accent },
    }));

    // 1. Problem Info Table (5 columns totaling 9746 dxa)
    const metaW = [1950, 1950, 1950, 1948, 1948];
    const metaRows = [
      docxRow([
        docxHeaderCell('Tên chương trình', { w: metaW[0] }),
        docxHeaderCell('Dữ liệu vào', { w: metaW[1] }),
        docxHeaderCell('Kết quả', { w: metaW[2] }),
        docxHeaderCell('Thời gian', { w: metaW[3] }),
        docxHeaderCell('Bộ nhớ', { w: metaW[4] }),
      ], true),
      docxRow([
        docxCell(docxPara(prob.file || `${prob.code}.*`, { align: 'center', bold: true, font: 'Courier New', size: 20, color: DOCX_THEME.ink, after: 0, line: 240 }), { w: metaW[0], fill: DOCX_THEME.zebra, vAlign: 'center', padTop: 95, padBottom: 95 }),
        docxCell(docxPara(`${prob.code}.INP`, { align: 'center', bold: true, font: 'Courier New', size: 20, color: DOCX_THEME.ink, after: 0, line: 240 }), { w: metaW[1], fill: DOCX_THEME.zebra, vAlign: 'center', padTop: 95, padBottom: 95 }),
        docxCell(docxPara(`${prob.code}.OUT`, { align: 'center', bold: true, font: 'Courier New', size: 20, color: DOCX_THEME.ink, after: 0, line: 240 }), { w: metaW[2], fill: DOCX_THEME.zebra, vAlign: 'center', padTop: 95, padBottom: 95 }),
        docxCell(docxPara(prob.timeLimit || '1 giây', { align: 'center', size: 20, color: DOCX_THEME.ink, after: 0, line: 240 }), { w: metaW[3], fill: DOCX_THEME.zebra, vAlign: 'center', padTop: 95, padBottom: 95 }),
        docxCell(docxPara(prob.memLimit || '256 MB', { align: 'center', size: 20, color: DOCX_THEME.ink, after: 0, line: 240 }), { w: metaW[4], fill: DOCX_THEME.zebra, vAlign: 'center', padTop: 95, padBottom: 95 }),
      ], false),
    ];
    parts.push(docxTable(metaRows, metaW));
    parts.push(docxPara('', { after: 80, line: 120 }));

    // Problem Description
    if (prob.desc) {
      parts.push(docxMultiParas(prob.desc, bodyOpts));
    }

    // Requirement
    if (prob.req) {
      parts.push(docxSectionHeading('Yêu cầu'));
      parts.push(docxMultiParas(prob.req, bodyOpts));
    }

    // Input Specification
    if (prob.inputSpec) {
      parts.push(docxSectionHeading(`Dữ liệu (tệp ${prob.code}.INP)`));
      if (/\[(?:table|code|align)/i.test(prob.inputSpec)) {
        parts.push(docxMultiParas(prob.inputSpec, bulletOpts));
      } else {
        cleanMarkupForDocx(prob.inputSpec).split(/\n+/).map((l) => l.trim()).filter(Boolean).forEach((l) => {
          parts.push(docxPara('• ' + l.replace(/^[-•*]\s+/, ''), bulletOpts));
        });
      }
    }

    // Output Specification
    if (prob.outputSpec) {
      parts.push(docxSectionHeading(`Kết quả (tệp ${prob.code}.OUT)`));
      parts.push(docxMultiParas(prob.outputSpec, bodyOpts));
    }

    // General Constraints
    if (prob.constraints) {
      parts.push(docxSectionHeading('Ràng buộc chung'));
      if (/\[(?:table|code|align)/i.test(prob.constraints)) {
        parts.push(docxMultiParas(prob.constraints, bulletOpts));
      } else {
        cleanMarkupForDocx(prob.constraints).split(/\n+/).map((l) => l.trim()).filter(Boolean).forEach((l) => {
          parts.push(docxPara('• ' + l.replace(/^[-•*]\s+/, ''), bulletOpts));
        });
      }
    }

    // 2. Subtask Table (3 columns totaling 9746 dxa, all headers centered H & V)
    if (Array.isArray(prob.subtasks) && prob.subtasks.length) {
      parts.push(docxSectionHeading('Subtask'));
      const subW = [1650, 1700, 6396];
      const sRows = [
        docxRow([
          docxHeaderCell('Subtask', { w: subW[0] }),
          docxHeaderCell('Điểm / Tỉ lệ', { w: subW[1] }),
          docxHeaderCell('Ràng buộc', { w: subW[2] }),
        ], true),
      ];
      prob.subtasks.forEach((s, i) => {
        const desc = cleanMarkupForDocx(s.desc || `Subtask ${i + 1}`);
        const pts = s.pct != null ? `${s.pct}%` : (desc.match(/\d+\s*(?:%|điểm)/i)?.[0] || '');
        const cond = cleanMarkupForDocx(s.cond || 'Không có ràng buộc gì thêm');
        const fill = i % 2 === 1 ? DOCX_THEME.zebra : '';
        sRows.push(docxRow([
          docxCell(docxPara(`Subtask ${i + 1}`, { align: 'center', bold: true, size: 20, color: DOCX_THEME.navy, after: 0, line: 240 }), { w: subW[0], fill, vAlign: 'center', padTop: 85, padBottom: 85 }),
          docxCell(docxPara(pts || '—', { align: 'center', bold: true, size: 20, color: DOCX_THEME.accent, after: 0, line: 240 }), { w: subW[1], fill, vAlign: 'center', padTop: 85, padBottom: 85 }),
          docxCell(docxPara(cond, { size: 21, color: DOCX_THEME.ink, after: 0, line: 255 }), { w: subW[2], fill, vAlign: 'center', padTop: 85, padBottom: 85 }),
        ], false));
      });
      parts.push(docxTable(sRows, subW));
    }

    // 3. Sample Ví dụ Table (3 columns totaling 9746 dxa, ALL 3 headers centered H & V)
    if (Array.isArray(prob.samples) && prob.samples.length) {
      parts.push(docxSectionHeading('Ví dụ'));
      const exW = [2950, 2550, 4246];
      const eRows = [
        docxRow([
          docxHeaderCell(`${prob.code}.INP`, { w: exW[0], font: 'Courier New' }),
          docxHeaderCell(`${prob.code}.OUT`, { w: exW[1], font: 'Courier New' }),
          docxHeaderCell('Giải thích', { w: exW[2] }),
        ], true),
      ];
      prob.samples.forEach((t, i) => {
        const fill = i % 2 === 1 ? DOCX_THEME.zebra : '';
        const inpLines = String(t.input || '').replace(/\r\n/g, '\n').split('\n');
        const outLines = String(t.output || '').replace(/\r\n/g, '\n').split('\n');
        const inpXml = inpLines.map((l) => docxPara(l, { font: 'Courier New', size: 20, color: DOCX_THEME.ink, after: 0, line: 240 })).join('');
        const outXml = outLines.map((l) => docxPara(l, { font: 'Courier New', size: 20, color: DOCX_THEME.ink, after: 0, line: 240 })).join('');
        const expXml = docxMultiParas(t.explain || '', { size: 20, color: DOCX_THEME.ink, after: 25, line: 260, indent: 0 })
          || docxPara('—', { align: 'center', color: DOCX_THEME.border, size: 20, after: 0, line: 240 });
        eRows.push(docxRow([
          docxCell(inpXml, { w: exW[0], fill, vAlign: 'top', padTop: 95, padBottom: 95, padLeft: 130, padRight: 120 }),
          docxCell(outXml, { w: exW[1], fill, vAlign: 'top', padTop: 95, padBottom: 95, padLeft: 130, padRight: 120 }),
          docxCell(expXml, { w: exW[2], fill, vAlign: 'top', padTop: 95, padBottom: 95, padLeft: 130, padRight: 130 }),
        ], false));
      });
      parts.push(docxTable(eRows, exW));
    }

    // Note callout box
    if (prob.note) {
      parts.push(docxPara('Ghi chú:', {
        bold: true, italic: true, size: 21, color: DOCX_THEME.navy,
        before: 130, after: 0, line: 250, keepNext: true,
        shade: DOCX_THEME.zebra, left: 160, right: 120,
        leftBorder: { val: 'single', sz: 12, space: 8, color: DOCX_THEME.accentSoft },
      }));
      parts.push(docxMultiParas(prob.note, {
        italic: true, size: 21, color: DOCX_THEME.muted,
        line: 265, after: 40, shade: DOCX_THEME.zebra, left: 160, right: 120, indent: 0,
        leftBorder: { val: 'single', sz: 12, space: 8, color: DOCX_THEME.accentSoft },
      }));
    }

    // Closing Divider
    parts.push(docxPara('—  HẾT  —', {
      align: 'center', bold: true, size: 21, color: DOCX_THEME.navy,
      letterSpacing: 20, before: 280, after: 0, line: 240, keepLines: true,
      topBorder: { val: 'single', sz: 4, space: 8, color: DOCX_THEME.rule },
    }));

    const documentXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
  <w:body>
    ${parts.join('\n    ')}
    <w:sectPr>
      <w:footerReference w:type="default" r:id="rId2"/>
      <w:pgSz w:w="11906" w:h="16838"/>
      <w:pgMar w:top="960" w:right="1080" w:bottom="960" w:left="1080" w:header="520" w:footer="520" w:gutter="0"/>
    </w:sectPr>
  </w:body>
</w:document>`;

    const footerLabel = `${String(prob.code || 'PROB').toUpperCase()}${prob.title ? ' — ' + prob.title : ''}`;
    const footerXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:ftr xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
  <w:p>
    <w:pPr>
      <w:pBdr><w:top w:val="single" w:sz="4" w:space="4" w:color="${DOCX_THEME.rule}"/></w:pBdr>
      <w:tabs><w:tab w:val="right" w:pos="${DOCX_TEXT_W}"/></w:tabs>
      <w:spacing w:before="40" w:after="0" w:line="220" w:lineRule="auto"/>
    </w:pPr>
    <w:r><w:rPr><w:rFonts w:ascii="Times New Roman" w:hAnsi="Times New Roman" w:cs="Times New Roman"/><w:i/><w:color w:val="${DOCX_THEME.muted}"/><w:sz w:val="18"/><w:szCs w:val="18"/></w:rPr><w:t xml:space="preserve">${escXml(footerLabel)}</w:t></w:r>
    <w:r><w:tab/></w:r>
    <w:r><w:rPr><w:rFonts w:ascii="Times New Roman" w:hAnsi="Times New Roman" w:cs="Times New Roman"/><w:color w:val="${DOCX_THEME.muted}"/><w:sz w:val="18"/><w:szCs w:val="18"/></w:rPr><w:t xml:space="preserve">Trang </w:t></w:r>
    <w:fldSimple w:instr=" PAGE "><w:r><w:rPr><w:rFonts w:ascii="Times New Roman" w:hAnsi="Times New Roman" w:cs="Times New Roman"/><w:b/><w:color w:val="${DOCX_THEME.navy}"/><w:sz w:val="18"/><w:szCs w:val="18"/></w:rPr><w:t>1</w:t></w:r></w:fldSimple>
    <w:r><w:rPr><w:rFonts w:ascii="Times New Roman" w:hAnsi="Times New Roman" w:cs="Times New Roman"/><w:color w:val="${DOCX_THEME.muted}"/><w:sz w:val="18"/><w:szCs w:val="18"/></w:rPr><w:t xml:space="preserve"> / </w:t></w:r>
    <w:fldSimple w:instr=" NUMPAGES "><w:r><w:rPr><w:rFonts w:ascii="Times New Roman" w:hAnsi="Times New Roman" w:cs="Times New Roman"/><w:b/><w:color w:val="${DOCX_THEME.navy}"/><w:sz w:val="18"/><w:szCs w:val="18"/></w:rPr><w:t>1</w:t></w:r></w:fldSimple>
  </w:p>
</w:ftr>`;

    const contentTypesXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>
  <Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/>
  <Override PartName="/word/footer1.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.footer+xml"/>
</Types>`;

    const rootRelsXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/>
</Relationships>`;

    const docRelsXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>
  <Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/footer" Target="footer1.xml"/>
</Relationships>`;

    const stylesXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:styles xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
  <w:docDefaults>
    <w:rPrDefault>
      <w:rPr>
        <w:rFonts w:ascii="Times New Roman" w:hAnsi="Times New Roman" w:cs="Times New Roman"/>
        <w:color w:val="${DOCX_THEME.ink}"/>
        <w:sz w:val="23"/>
        <w:szCs w:val="23"/>
        <w:lang w:val="vi-VN"/>
      </w:rPr>
    </w:rPrDefault>
    <w:pPrDefault>
      <w:pPr><w:spacing w:after="75" w:line="288" w:lineRule="auto"/></w:pPr>
    </w:pPrDefault>
  </w:docDefaults>
  <w:style w:type="paragraph" w:default="1" w:styleId="Normal">
    <w:name w:val="Normal"/>
    <w:qFormat/>
  </w:style>
</w:styles>`;

    return buildZipBlob([
      { name: '[Content_Types].xml', data: contentTypesXml },
      { name: '_rels/.rels', data: rootRelsXml },
      { name: 'word/document.xml', data: documentXml },
      { name: 'word/styles.xml', data: stylesXml },
      { name: 'word/footer1.xml', data: footerXml },
      { name: 'word/_rels/document.xml.rels', data: docRelsXml },
    ]);
  }

  function downloadDocx(prob) {
    const p = prob || readCurrentProblemFromPage();
    const blob = buildDocxBlob(p);
    downloadBlob(blob, `${safeSlug(p.code || p.title, 'DE_THI')}.docx`);
    return true;
  }

  // ---------- Build Clean Statement Markdown & Printable HTML ----------
  function buildStatementMd(p) {
    const lines = [`# ${p.title || p.code}`, ''];
    lines.push(`- **Mã bài:** \`${p.code}\``);
    lines.push(`- **Tệp dữ liệu:** \`${p.code}.INP\` / \`${p.code}.OUT\``);
    lines.push(`- **Giới hạn thời gian:** ${p.timeLimit || '1 giây'}`);
    lines.push(`- **Giới hạn bộ nhớ:** ${p.memLimit || '256 MB'}`, '');
    if (p.desc) lines.push(p.desc, '');
    if (p.req) lines.push('## Yêu cầu', p.req, '');
    if (p.inputSpec) lines.push('## Dữ liệu vào', p.inputSpec, '');
    if (p.outputSpec) lines.push('## Kết quả', p.outputSpec, '');
    if (p.constraints) lines.push('## Ràng buộc chung', p.constraints, '');
    if (p.subtasks && p.subtasks.length) {
      lines.push('## Subtask');
      p.subtasks.forEach((s, i) => lines.push(`- **Subtask ${i + 1}** (${s.pct != null ? s.pct + '%' : s.desc || ''}): ${s.cond || 'Không có ràng buộc thêm'}`));
      lines.push('');
    }
    if (p.samples && p.samples.length) {
      lines.push('## Ví dụ');
      p.samples.forEach((t, i) => {
        lines.push(`### Ví dụ ${i + 1}`);
        lines.push('**Input:**', '```', (t.input || '').trim(), '```');
        lines.push('**Output:**', '```', (t.output || '').trim(), '```');
        if (t.explain) lines.push(`*Giải thích:* ${t.explain}`);
        lines.push('');
      });
    }
    return lines.join('\n');
  }

  function buildStatementHtml(p) {
    const rows = (p.samples || []).map((t) =>
      `<tr><td><pre>${escHtml(t.input || '')}</pre></td><td><pre>${escHtml(t.output || '')}</pre></td><td>${escHtml(t.explain || '')}</td></tr>`
    ).join('');
    return `<!doctype html><html lang="vi"><head><meta charset="utf-8"><title>${escHtml(p.title || p.code)}</title>
<style>
  @page{size:A4;margin:18mm}
  body{font-family:'Times New Roman',serif;color:#000;background:#fff;line-height:1.5;max-width:780px;margin:0 auto;padding:24px}
  h1{text-align:center;margin:6px 0 12px;font-size:22px}
  .org{text-align:center;font-weight:700;color:#111;font-size:13px}
  table{width:100%;border-collapse:collapse;margin:10px 0}
  th,td{border:1px solid #222;padding:6px 8px;vertical-align:top;font-size:13px}
  th{background:#f1f5f9}
  pre{margin:0;font-family:'Courier New',monospace;white-space:pre-wrap;font-size:12.5px}
  .end{text-align:center;font-weight:700;margin-top:26px}
  @media print{body{padding:0}.no-p{display:none}}
</style></head><body>
<div class="no-p" style="margin-bottom:14px;text-align:right"><button onclick="window.print()" style="padding:6px 14px;cursor:pointer">🖨 In / Lưu PDF</button></div>
${p.org ? `<div class="org">${escHtml(p.org)}</div>` : ''}
<h1>${escHtml(p.title || p.code)}</h1>
<table><tr><th>Chương trình</th><th>Dữ liệu vào</th><th>Kết quả</th><th>Thời gian</th><th>Bộ nhớ</th></tr>
<tr><td style="text-align:center">${escHtml(p.file || p.code + '.*')}</td><td style="text-align:center">${escHtml(p.code)}.INP</td><td style="text-align:center">${escHtml(p.code)}.OUT</td><td style="text-align:center">${escHtml(p.timeLimit)}</td><td style="text-align:center">${escHtml(p.memLimit)}</td></tr></table>
${p.desc ? `<p style="text-indent:1.5em">${escHtml(p.desc).replace(/\n/g, '<br>')}</p>` : ''}
${p.req ? `<p><b>Yêu cầu:</b> ${escHtml(p.req).replace(/\n/g, '<br>')}</p>` : ''}
${p.inputSpec ? `<p><b>Dữ liệu vào (${escHtml(p.code)}.INP):</b></p><ul>${p.inputSpec.split(/\n+/).filter(Boolean).map((l) => `<li>${escHtml(l.replace(/^[-•*]\s+/, ''))}</li>`).join('')}</ul>` : ''}
${p.outputSpec ? `<p><b>Kết quả (${escHtml(p.code)}.OUT):</b> ${escHtml(p.outputSpec).replace(/\n/g, '<br>')}</p>` : ''}
${p.constraints ? `<p><b>Ràng buộc chung:</b></p><ul>${p.constraints.split(/\n+/).filter(Boolean).map((l) => `<li>${escHtml(l.replace(/^[-•*]\s+/, ''))}</li>`).join('')}</ul>` : ''}
${rows ? `<h3>Ví dụ</h3><table><tr><th>${escHtml(p.code)}.INP</th><th>${escHtml(p.code)}.OUT</th><th>Giải thích</th></tr>${rows}</table>` : ''}
<div class="end">— HẾT —</div></body></html>`;
  }

  function parseTimeSec(s) {
    const m = String(s || '').match(/([\d.]+)/);
    return m ? Math.max(0.5, Number(m[1])) : 1;
  }
  function parseMemMb(s) {
    const m = String(s || '').match(/(\d+)/);
    return m ? Math.max(16, Number(m[1])) : 256;
  }

  // ---------- Full Contest Package (.zip) ----------
  function buildContestPackageFiles(opts) {
    const o = opts || {};
    const p = Object.assign({}, readCurrentProblemFromPage(), o.problem || {});
    const code = safeSlug(o.code || p.code, 'PROB').toUpperCase();
    p.code = code;
    const tl = o.timeLimit || parseTimeSec(p.timeLimit);
    const ml = o.memLimit || parseMemMb(p.memLimit);

    const files = [
      { name: `${code}/statement.html`, data: buildStatementHtml(p) },
      { name: `${code}/statement.md`, data: buildStatementMd(p) },
      { name: `${code}/problem.yaml`, data: [
        `code: "${code}"`,
        `title: "${String(p.title || code).replace(/"/g, '\\"')}"`,
        `time_limit: ${tl}`,
        `memory_limit: ${ml}`,
        `input_file: "${code}.INP"`,
        `output_file: "${code}.OUT"`,
        `source: "PokéLab Studio"`,
        p.subtasks && p.subtasks.length ? `subtasks:\n${p.subtasks.map((s, i) => `  - id: ${i + 1}\n    percent: ${s.pct || Math.round(100 / p.subtasks.length)}\n    note: "${String(s.cond || '').replace(/"/g, '\\"').replace(/\n/g, ' ')}"`).join('\n')}` : '',
      ].filter(Boolean).join('\n') + '\n' },
      { name: `${code}/config.ini`, data: `[Settings]\nTimeLimit=${tl}\nMemoryLimit=${ml}\nInputFile=${code}.INP\nOutputFile=${code}.OUT\nChecker=ncmp\nUseStandardIO=0\n` },
      { name: `${code}/README.txt`, data: `Gói bài thi ${code} — xuất từ PokéLab Studio\n- statement.html: Mở bằng trình duyệt rồi Ctrl+P để lưu PDF A4.\n- statement.md: Dán trực tiếp lên VNOJ / DMOJ / Codeforces.\n- problem.yaml: Metadata cho CMS / Polygon / DOMjudge.\n- config.ini: Cấu hình cho Themis.\n- tests/: Bộ test .INP / .OUT (nếu xuất từ Sinh Test Studio).\n` },
    ];

    if (o.solutionCode && o.solutionCode.trim()) {
      const ext = o.solutionLang === 'py' ? 'py' : o.solutionLang === 'js' ? 'js' : 'cpp';
      files.push({ name: `${code}/solution.${ext}`, data: o.solutionCode });
    } else if (p.solutionCode) {
      files.push({ name: `${code}/solution.cpp`, data: p.solutionCode });
    }

    if (o.genPy && o.genPy.trim()) {
      files.push({ name: `${code}/gen.py`, data: o.genPy });
    }

    (p.samples || []).forEach((t, i) => {
      const n = String(i + 1).padStart(2, '0');
      files.push({ name: `${code}/samples/sample${n}.inp`, data: (t.input || '') + '\n' });
      files.push({ name: `${code}/samples/sample${n}.out`, data: (t.output || '') + '\n' });
    });

    if (Array.isArray(o.tests) && o.tests.length) {
      o.tests.forEach((t, i) => {
        const idx = String(i + 1).padStart(3, '0');
        files.push({ name: `${code}/tests/TEST${idx}/${code}.INP`, data: t.input || '' });
        if (t.output != null) {
          files.push({ name: `${code}/tests/TEST${idx}/${code}.OUT`, data: t.output });
        }
      });
    }

    return { code, files };
  }

  function downloadContestZip(opts) {
    const { code, files } = buildContestPackageFiles(opts);
    const blob = buildZipBlob(files);
    downloadBlob(blob, `${code}_CONTEST_PACKAGE.zip`);
    return { code, fileCount: files.length };
  }

  window.__examExport = {
    buildZipBlob,
    downloadBlob,
    readCurrentProblemFromPage,
    buildDocxBlob,
    downloadDocx,
    buildStatementMd,
    buildStatementHtml,
    buildContestPackageFiles,
    downloadContestZip,
  };
})();
