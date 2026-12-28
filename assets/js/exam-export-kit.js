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

  // ---------- Normalize Problem State (supports sol.subs + legacy sol.items) ----------
  function extractSolutionFromState(sol) {
    const sections = [];
    let firstCode = '';
    let firstLang = 'cpp';
    if (!sol || typeof sol !== 'object') return { sections, hasSolution: false, solutionText: '', solutionCode: '', solutionLang: 'cpp' };

    const list = Array.isArray(sol.subs) ? sol.subs : (Array.isArray(sol.items) ? sol.items : []);
    const textParts = [];
    list.forEach((u) => {
      const title = String(u.title || '').trim();
      const blocks = [];
      if (Array.isArray(u.blocks)) {
        u.blocks.forEach((b) => {
          const isCode = b.t === 'code' || b.type === 'code';
          if (isCode && b.code && String(b.code).trim()) {
            const lang = String(b.lang || 'cpp').toLowerCase();
            if (!firstCode) { firstCode = String(b.code); firstLang = lang; }
            blocks.push({ kind: 'code', lang, code: String(b.code), caption: String(b.caption || '') });
            textParts.push(`\`\`\`${lang}\n${b.code}\n\`\`\``);
          } else if (b.text && String(b.text).trim()) {
            blocks.push({ kind: 'text', text: String(b.text) });
            textParts.push(String(b.text));
          }
        });
      }
      if (title || blocks.length) {
        sections.push({ title: title || (u.kind === 'note' ? 'Nhận xét' : 'Ý tưởng'), kind: u.kind || '', blocks });
        if (title) textParts.unshift(`## ${title}`);
      }
    });

    // Legacy fallback fields
    if (!sections.length && (sol.idea || sol.code)) {
      const blocks = [];
      if (sol.idea) blocks.push({ kind: 'text', text: String(sol.idea) });
      if (sol.code) {
        firstCode = String(sol.code);
        firstLang = String(sol.lang || 'cpp').toLowerCase();
        blocks.push({ kind: 'code', lang: firstLang, code: firstCode, caption: '' });
      }
      sections.push({ title: 'Hướng dẫn giải', kind: '', blocks });
    }

    const mdLines = [];
    sections.forEach((s) => {
      mdLines.push(`### ${s.title}`);
      s.blocks.forEach((b) => {
        if (b.kind === 'code') mdLines.push(`\`\`\`${b.lang}\n${b.code}\n\`\`\``);
        else mdLines.push(b.text);
      });
      mdLines.push('');
    });

    return {
      sections,
      hasSolution: sections.length > 0,
      solutionText: mdLines.join('\n').trim(),
      solutionCode: firstCode,
      solutionLang: firstLang,
    };
  }

  function normalizeProblemFromState(st, fallbackName, idx) {
    const meta = (st && st.meta) || {};
    const body = (st && st.body) || {};
    const code = String(meta['f-code'] || `BAI${String((idx || 0) + 1).padStart(2, '0')}`).trim();
    const title = String(meta['f-title'] || fallbackName || code).trim();
    const subArr = (st && Array.isArray(st.sub)) ? st.sub : [];
    const ioArr = (st && Array.isArray(st.io)) ? st.io : [];
    const solInfo = extractSolutionFromState(st && st.sol);
    const legacySolText = String(body['f-sol-idea'] || '').trim();
    const legacySolCode = String(body['f-sol-code'] || '').trim();
    if (!solInfo.hasSolution && (legacySolText || legacySolCode)) {
      const blocks = [];
      if (legacySolText) blocks.push({ kind: 'text', text: legacySolText });
      if (legacySolCode) blocks.push({ kind: 'code', lang: String(body['f-sol-lang'] || 'cpp'), code: legacySolCode, caption: '' });
      solInfo.sections.push({ title: 'Hướng dẫn giải', kind: '', blocks });
      solInfo.hasSolution = true;
      solInfo.solutionCode = legacySolCode;
      solInfo.solutionLang = String(body['f-sol-lang'] || 'cpp');
      solInfo.solutionText = [legacySolText, legacySolCode ? `\`\`\`${solInfo.solutionLang}\n${legacySolCode}\n\`\`\`` : ''].filter(Boolean).join('\n\n');
    }
    const metaTags = (st && st.metaTags && typeof st.metaTags === 'object') ? st.metaTags : {};

    return {
      org: String(meta['f-org'] || '').trim(),
      orgSub: String(meta['f-org-sub'] || '').trim(),
      title,
      code,
      file: String(meta['f-file'] || `${code}.*`).trim(),
      timeLimit: String(meta['f-time'] || '1 giây / test').trim(),
      memLimit: String(meta['f-mem'] || '256 MB').trim(),
      desc: String(body['f-desc'] || ''),
      req: String(body['f-req'] || ''),
      inputSpec: String(body['f-input-req'] || ''),
      outputSpec: String(body['f-output-req'] || ''),
      constraints: String(body['f-gcons'] || ''),
      subtasks: subArr,
      subtasksText: subArr.map((s, i) => `${s.desc || `Subtask ${i + 1}`}: ${s.cond || ''}`).join('\n'),
      samples: ioArr.filter((t) => (t.input || '').trim() || (t.output || '').trim()),
      note: String(body['f-note'] || ''),
      tags: Array.isArray(metaTags.tags) ? metaTags.tags : [],
      difficulty: String(metaTags.difficulty || ''),
      algo: String(metaTags.algo || ''),
      solutionSections: solInfo.sections,
      hasSolution: solInfo.hasSolution,
      solutionText: solInfo.solutionText,
      solutionCode: solInfo.solutionCode,
      solutionLang: solInfo.solutionLang,
      rawState: st || null,
    };
  }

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
          const solCode = ctx.solutionCode || '';
          const solText = ctx.solutionText || '';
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
            tags: [], difficulty: '', algo: '',
            solutionSections: (solText || solCode) ? [{ title: 'Hướng dẫn giải', kind: '', blocks: [
              ...(solText ? [{ kind: 'text', text: solText }] : []),
              ...(solCode ? [{ kind: 'code', lang: ctx.solutionLang || 'cpp', code: solCode, caption: '' }] : []),
            ] }] : [],
            hasSolution: Boolean(solText || solCode),
            solutionText: solText,
            solutionCode: solCode,
            solutionLang: ctx.solutionLang || 'cpp',
            rawState: null,
          };
        }
      } catch {}
    }

    const p = normalizeProblemFromState(st, val('f-title'), 0);
    if (!p.org) p.org = val('f-org');
    if (!p.orgSub) p.orgSub = val('f-org-sub');
    if (!p.title) p.title = val('f-title') || p.code;
    return p;
  }

  function readExportScope(scope) {
    const bridge = window.__aiStudioBridge;
    const bundle = bridge && typeof bridge.getExportBundle === 'function' ? bridge.getExportBundle() : null;
    if (!bundle || !Array.isArray(bundle.folders) || !bundle.folders.length) {
      const single = readCurrentProblemFromPage();
      const singleJson = single.rawState ? {
        version: 2,
        folders: [{ name: single.title || single.code, color: '#2563EB', activeProblemIdx: 0, problems: [{ name: single.title, state: single.rawState }] }],
      } : null;
      return {
        scope: 'current',
        title: single.title || single.code,
        slug: safeSlug(single.code || single.title, 'DE_THI').toUpperCase(),
        examMeta: { examHeaderOrg: single.org, examHeaderOrgSub: single.orgSub, examHeaderName: single.title },
        problems: [single],
        importJson: singleJson,
        folderCount: 1,
      };
    }

    const activeF = bundle.folders[bundle.activeFolderIdx] || bundle.folders[0];
    if (scope === 'current') {
      const pr = (activeF.problems || [])[bundle.activeProblemIdx] || (activeF.problems || [])[0];
      const norm = pr && pr.state ? normalizeProblemFromState(pr.state, pr.name, bundle.activeProblemIdx) : readCurrentProblemFromPage();
      return {
        scope: 'current',
        title: norm.title || norm.code,
        slug: safeSlug(norm.code || norm.title, 'DE_THI').toUpperCase(),
        examMeta: activeF.examMeta || {},
        problems: [norm],
        importJson: {
          version: 2,
          folders: [{
            name: activeF.name || norm.title,
            color: activeF.color || '#2563EB',
            activeProblemIdx: 0,
            examMeta: activeF.examMeta || {},
            problems: pr ? [pr] : [],
          }],
        },
        folderCount: 1,
      };
    }

    if (scope === 'all') {
      const allProbs = [];
      bundle.folders.forEach((f) => {
        (f.problems || []).forEach((pr, pi) => {
          if (pr && pr.state) {
            const np = normalizeProblemFromState(pr.state, pr.name, allProbs.length);
            np._folderName = f.name || '';
            allProbs.push(np);
          }
        });
      });
      if (!allProbs.length) allProbs.push(readCurrentProblemFromPage());
      return {
        scope: 'all',
        title: (activeF.examMeta && activeF.examMeta.examHeaderName) || 'TẤT CẢ ĐỀ THI',
        slug: safeSlug(`BO_DE_${new Date().toISOString().slice(0, 10)}`, 'BO_DE').toUpperCase(),
        examMeta: activeF.examMeta || {},
        problems: allProbs,
        importJson: { version: 2, folders: bundle.folders },
        folderCount: bundle.folders.length,
      };
    }

    // Default: 'folder' (all problems inside the currently open folder)
    const fProbs = (activeF.problems || []).map((pr, pi) =>
      pr && pr.state ? normalizeProblemFromState(pr.state, pr.name, pi) : readCurrentProblemFromPage()
    );
    if (!fProbs.length) fProbs.push(readCurrentProblemFromPage());
    return {
      scope: 'folder',
      title: activeF.name || (activeF.examMeta && activeF.examMeta.examHeaderName) || fProbs[0].title,
      slug: safeSlug(activeF.name || fProbs[0].code, 'DE_THI').toUpperCase(),
      examMeta: activeF.examMeta || {},
      problems: fProbs,
      importJson: { version: 2, folders: [activeF] },
      folderCount: 1,
    };
  }

  // ---------- Helper: Render 1 Problem into OOXML paragraphs/tables ----------
  function buildDocxProblemParts(prob, opts) {
    const o = opts || {};
    const parts = [];
    const bodyOpts = { align: 'both', indent: 420, size: 23, color: DOCX_THEME.ink, line: 288, after: 75 };
    const bulletOpts = { align: 'both', left: 360, hanging: 180, size: 23, color: DOCX_THEME.ink, line: 276, after: 40 };
    const isMulti = Boolean(o.isMulti);
    const numPrefix = isMulti && o.index != null ? `Bài ${o.index + 1}. ` : '';

    // Masthead on single-problem document (multi-problem puts exam masthead on cover/summary page!)
    if (!isMulti && o.showMasthead !== false) {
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
    }

    // Problem Title + Accent Rule
    parts.push(docxPara(`${numPrefix}${prob.title || prob.code}`, {
      align: 'center', bold: true, size: isMulti ? 30 : 34, color: DOCX_THEME.navy,
      letterSpacing: 8, before: (!isMulti && (prob.org || prob.orgSub)) ? 40 : 10, after: 30, line: 270, keepNext: true,
    }));
    parts.push(docxPara(`MÃ BÀI: ${String(prob.code || 'PROB').toUpperCase()}`, {
      align: 'center', bold: true, size: 19, color: DOCX_THEME.accent,
      letterSpacing: 22, before: 0, after: 140, line: 230, keepNext: true,
      bottomBorder: { val: 'double', sz: 6, space: 6, color: DOCX_THEME.accent },
    }));

    // 1. Problem Info Table (5 columns totaling 9746 dxa, all headers centered H & V)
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

    if (prob.desc) parts.push(docxMultiParas(prob.desc, bodyOpts));
    if (prob.req) {
      parts.push(docxSectionHeading('Yêu cầu'));
      parts.push(docxMultiParas(prob.req, bodyOpts));
    }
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
    if (prob.outputSpec) {
      parts.push(docxSectionHeading(`Kết quả (tệp ${prob.code}.OUT)`));
      parts.push(docxMultiParas(prob.outputSpec, bodyOpts));
    }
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
        const inpXml = String(t.input || '').replace(/\r\n/g, '\n').split('\n').map((l) => docxPara(l, { font: 'Courier New', size: 20, color: DOCX_THEME.ink, after: 0, line: 240 })).join('');
        const outXml = String(t.output || '').replace(/\r\n/g, '\n').split('\n').map((l) => docxPara(l, { font: 'Courier New', size: 20, color: DOCX_THEME.ink, after: 0, line: 240 })).join('');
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

    // Optional Full Solution & Code section
    if (o.includeSolution && Array.isArray(prob.solutionSections) && prob.solutionSections.length) {
      parts.push(docxSectionHeading(`Lời giải & Code mẫu — ${prob.code}`, { color: '6D28D9', before: 185, after: 75 }));
      prob.solutionSections.forEach((sec) => {
        if (sec.title) {
          parts.push(docxPara(sec.title, {
            bold: true, size: 22, color: DOCX_THEME.navy, before: 90, after: 35, line: 250, keepNext: true,
          }));
        }
        (sec.blocks || []).forEach((b) => {
          if (b.kind === 'code') {
            if (b.caption) parts.push(docxPara(b.caption, { italic: true, size: 19, color: DOCX_THEME.muted, before: 40, after: 20, keepNext: true }));
            parts.push(docxCodeBlock(b.code));
          } else {
            parts.push(docxMultiParas(b.text, { align: 'both', size: 22, color: DOCX_THEME.ink, line: 276, after: 55, indent: 0 }));
          }
        });
      });
    }

    return parts;
  }

  function buildDocxExamHeader(em, list) {
    const org = String(em.examHeaderOrg || list[0]?.org || '').trim();
    const orgSub = String(em.examHeaderOrgSub || list[0]?.orgSub || '').trim();
    const examType = String(em.examHeaderType || 'ĐỀ THI CHÍNH THỨC').trim();
    const examName = String(em.examHeaderName || 'KỲ THI TIN HỌC POKÉLAB STUDIO').trim();
    const examNameSub = String(em.examHeaderNameSub || '').trim();
    const subj = String(em.examHeaderSubject || 'TIN HỌC').trim();
    const dur = String(em.examHeaderDuration || '').trim();
    const durNote = String(em.examHeaderDurationNote || 'không kể thời gian giao đề').trim();
    const dayLbl = String(em.examHeaderDayLabel || 'Ngày thi').trim();
    const day = String(em.examHeaderDay || '').trim();
    const pages = String(em.examHeaderPages || '').trim();

    const leftXml = [
      org ? docxPara(org.toUpperCase(), { align: 'center', bold: true, size: 20, color: DOCX_THEME.navy, after: 15, line: 230 }) : '',
      orgSub ? docxPara(orgSub, { align: 'center', size: 19, color: DOCX_THEME.ink, after: 25, line: 225 }) : '',
      examType ? docxPara(examType.toUpperCase(), {
        align: 'center', bold: true, size: 20, color: DOCX_THEME.navy, before: 20, after: 0, line: 230,
        bottomBorder: { val: 'single', sz: 8, space: 3, color: DOCX_THEME.navy },
      }) : '',
    ].filter(Boolean).join('');

    const rightXml = [
      docxPara(examName.toUpperCase(), { align: 'center', bold: true, size: 21, color: DOCX_THEME.navy, after: 10, line: 235 }),
      examNameSub ? docxPara(examNameSub.toUpperCase(), { align: 'center', bold: true, size: 20, color: DOCX_THEME.navy, after: 20, line: 230 }) : '',
      subj ? docxPara(`Môn: ${subj}`, { align: 'center', bold: true, size: 20, color: DOCX_THEME.ink, after: 10, line: 225 }) : '',
      dur ? docxPara(`Thời gian: ${dur} (${durNote})`, { align: 'center', italic: true, size: 19, color: DOCX_THEME.ink, after: 10, line: 225 }) : '',
      day ? docxPara(`${dayLbl}: ${day}`, { align: 'center', size: 19, color: DOCX_THEME.ink, after: 10, line: 225 }) : '',
      docxPara(`Đề thi gồm ${pages ? pages + ' trang, ' : ''}${String(list.length).padStart(2, '0')} bài`, {
        align: 'center', italic: true, size: 19, color: DOCX_THEME.muted, after: 0, line: 225,
      }),
    ].filter(Boolean).join('');

    const colW = [3800, 5946];
    return `<w:tbl><w:tblPr><w:tblW w:w="${DOCX_TEXT_W}" w:type="dxa"/><w:tblLayout w:type="fixed"/><w:tblBorders><w:top w:val="none" w:sz="0" w:color="FFFFFF"/><w:left w:val="none" w:sz="0" w:color="FFFFFF"/><w:bottom w:val="single" w:sz="10" w:space="0" w:color="${DOCX_THEME.navy}"/><w:right w:val="none" w:sz="0" w:color="FFFFFF"/><w:insideH w:val="none" w:sz="0" w:color="FFFFFF"/><w:insideV w:val="none" w:sz="0" w:color="FFFFFF"/></w:tblBorders></w:tblPr><w:tblGrid><w:gridCol w:w="${colW[0]}"/><w:gridCol w:w="${colW[1]}"/></w:tblGrid><w:tr><w:trPr><w:cantSplit/></w:trPr><w:tc><w:tcPr><w:tcW w:w="${colW[0]}" w:type="dxa"/><w:tcBorders><w:top w:val="none"/><w:left w:val="none"/><w:bottom w:val="none"/><w:right w:val="none"/></w:tcBorders><w:tcMar><w:top w:w="40" w:type="dxa"/><w:left w:w="40" w:type="dxa"/><w:bottom w:w="110" w:type="dxa"/><w:right w:w="120" w:type="dxa"/></w:tcMar><w:vAlign w:val="top"/></w:tcPr>${leftXml || docxPara('')}</w:tc><w:tc><w:tcPr><w:tcW w:w="${colW[1]}" w:type="dxa"/><w:tcBorders><w:top w:val="none"/><w:left w:val="none"/><w:bottom w:val="none"/><w:right w:val="none"/></w:tcBorders><w:tcMar><w:top w:w="40" w:type="dxa"/><w:left w:w="120" w:type="dxa"/><w:bottom w:w="110" w:type="dxa"/><w:right w:w="40" w:type="dxa"/></w:tcMar><w:vAlign w:val="top"/></w:tcPr>${rightXml || docxPara('')}</w:tc></w:tr></w:tbl>${docxPara('', { after: 110, line: 120 })}`;
  }

  function buildDocxStoryBlock(em) {
    const title = String(em.storyTitle || '').trim();
    const body = String(em.storyBody || '').trim();
    const note = String(em.storyNote || '').trim();
    if (!em.storyEnabled || (!title && !body)) return '';
    const out = [];
    if (title) {
      out.push(docxPara(title, {
        align: 'center', bold: true, size: 28, color: DOCX_THEME.navy,
        before: 140, after: 70, line: 280, keepNext: true,
        bottomBorder: { val: 'single', sz: 6, space: 4, color: DOCX_THEME.accentSoft },
      }));
    }
    if (body) {
      out.push(docxMultiParas(body, {
        align: 'both', size: 22, color: DOCX_THEME.ink, line: 285, after: 65, indent: 360,
        shade: DOCX_THEME.zebra, left: 200, right: 200,
      }));
    }
    if (note) {
      out.push(docxPara(note, {
        align: 'right', italic: true, size: 20, color: DOCX_THEME.muted,
        before: 35, after: 110, line: 240,
      }));
    }
    return out.join('');
  }

  // ---------- Build Genuine OOXML .docx Blob (1 OR Multiple Problems!) ----------
  function buildDocxBlob(problemsOrOne, opts) {
    const o = opts || {};
    const list = Array.isArray(problemsOrOne)
      ? problemsOrOne.filter(Boolean)
      : [problemsOrOne || readCurrentProblemFromPage()];
    const isMulti = list.length > 1;
    const pageBreakEach = o.pageBreakEach !== false;
    const solutionOnly = Boolean(o.solutionOnly);
    const em = o.examMeta || {};
    const parts = [];
    const pageBreakXml = '<w:p><w:r><w:br w:type="page"/></w:r></w:p>';

    if (solutionOnly) {
      const edTitle = isMulti
        ? String(o.docTitle || em.examHeaderName || 'ĐỀ THI TIN HỌC').trim()
        : `${String(list[0].code || 'PROB').toUpperCase()} — ${list[0].title || ''}`.replace(/\s+—\s+$/, '');
      parts.push(docxPara('LỜI GIẢI & CODE MẪU (EDITORIAL)', {
        align: 'center', bold: true, size: 22, color: '6D28D9',
        letterSpacing: 18, before: 0, after: 40, line: 240, keepNext: true,
      }));
      parts.push(docxPara(edTitle.toUpperCase(), {
        align: 'center', bold: true, size: 32, color: DOCX_THEME.navy,
        letterSpacing: 10, before: 0, after: 160, line: 280, keepNext: true,
        bottomBorder: { val: 'double', sz: 6, space: 6, color: '6D28D9' },
      }));
      let renderedAny = 0;
      list.forEach((prob, idx) => {
        const secs = Array.isArray(prob.solutionSections) ? prob.solutionSections : [];
        if (!secs.length) return;
        if (renderedAny > 0) parts.push(pageBreakEach ? pageBreakXml : docxPara('', { after: 180 }));
        renderedAny++;
        parts.push(docxSectionHeading(`${isMulti ? `Bài ${idx + 1}. ` : ''}${prob.title || prob.code} (${String(prob.code || 'PROB').toUpperCase()})`, { color: '6D28D9', before: 120, after: 75 }));
        secs.forEach((sec) => {
          if (sec.title) {
            parts.push(docxPara(sec.title, {
              bold: true, size: 22, color: DOCX_THEME.navy, before: 90, after: 35, line: 250, keepNext: true,
            }));
          }
          (sec.blocks || []).forEach((b) => {
            if (b.kind === 'code') {
              if (b.caption) parts.push(docxPara(b.caption, { italic: true, size: 19, color: DOCX_THEME.muted, before: 40, after: 20, keepNext: true }));
              parts.push(docxCodeBlock(b.code));
            } else {
              parts.push(docxMultiParas(b.text, { align: 'both', size: 22, color: DOCX_THEME.ink, line: 276, after: 55, indent: 0 }));
            }
          });
        });
      });
      parts.push(docxPara('—  HẾT LỜI GIẢI  —', {
        align: 'center', bold: true, size: 20, color: '6D28D9',
        letterSpacing: 18, before: 260, after: 0, line: 240, keepLines: true,
        topBorder: { val: 'single', sz: 4, space: 8, color: DOCX_THEME.rule },
      }));
    } else {
    // 1. Optional Cover Page (Trang bìa)
    const hasCover = Boolean(em.coverEnabled && (String(em.coverTitle || '').trim() || String(em.coverOrg || '').trim() || String(em.coverNotes || '').trim()));
    if (hasCover) {
      const cvOrg = String(em.coverOrg || em.examHeaderOrg || '').trim();
      const cvTitleLines = String(em.coverTitle || o.docTitle || 'ĐỀ THI TIN HỌC').split(/\n+/).map((l) => l.trim()).filter(Boolean);
      const cvSub = [em.examHeaderSubject ? `Môn: ${em.examHeaderSubject}` : '', em.examHeaderDay ? `Ngày thi: ${em.examHeaderDay}` : ''].filter(Boolean).join('  —  ');
      parts.push(docxPara('', { after: 600, line: 240 }));
      if (cvOrg) parts.push(docxPara(cvOrg.toUpperCase(), { align: 'center', bold: true, size: 24, color: DOCX_THEME.accent, letterSpacing: 16, after: 160 }));
      cvTitleLines.forEach((line) => {
        parts.push(docxPara(line.toUpperCase(), { align: 'center', bold: true, size: 42, color: DOCX_THEME.navy, letterSpacing: 14, before: 40, after: 45, line: 340 }));
      });
      if (cvSub) parts.push(docxPara(cvSub, { align: 'center', italic: true, size: 23, color: DOCX_THEME.muted, before: 60, after: 180 }));
      if (em.storyEnabled && em.storyPlacement === 'cover') parts.push(buildDocxStoryBlock(em));
      if (String(em.coverNotes || '').trim()) {
        if (em.coverNotesTitle) parts.push(docxSectionHeading(String(em.coverNotesTitle), { before: 180, after: 60 }));
        String(em.coverNotes).split(/\n+/).map((l) => l.trim()).filter(Boolean).forEach((l) => {
          parts.push(docxPara('• ' + l.replace(/^[-–—•*]\s+/, ''), { align: 'both', left: 420, hanging: 190, size: 22, color: DOCX_THEME.ink, line: 275, after: 40 }));
        });
      }
      if (String(em.coverCm || '').trim()) {
        parts.push(docxPara('', { after: 280 }));
        if (em.coverCmTitle) parts.push(docxPara(String(em.coverCmTitle), { align: 'center', bold: true, size: 22, color: DOCX_THEME.navy, after: 35 }));
        String(em.coverCm).split(/\n+/).map((l) => l.trim()).filter(Boolean).forEach((l) => {
          parts.push(docxPara(l, { align: 'center', italic: true, size: 21, color: DOCX_THEME.muted, after: 25 }));
        });
      }
      parts.push(pageBreakXml);
    }

    // 2. Optional Official 2-Column Exam Header (Đầu đề thi)
    if (em.examHeaderEnabled) {
      parts.push(buildDocxExamHeader(em, list));
    }

    // 3. Multi-problem Overview Table
    if (isMulti) {
      const org = String(em.examHeaderOrg || list[0].org || '').trim();
      const orgSub = String(em.examHeaderOrgSub || list[0].orgSub || '').trim();
      const examTitle = String(o.docTitle || em.examHeaderName || 'ĐỀ THI TIN HỌC').trim();
      if (!em.examHeaderEnabled && org) {
        parts.push(docxPara(org.toUpperCase(), {
          align: 'center', bold: true, size: 22, color: DOCX_THEME.accent,
          letterSpacing: 16, before: 0, after: orgSub ? 15 : 40, line: 240, keepNext: true,
        }));
      }
      if (!em.examHeaderEnabled && orgSub) {
        parts.push(docxPara(orgSub, {
          align: 'center', italic: true, size: 19, color: DOCX_THEME.muted,
          before: 0, after: 55, line: 230, keepNext: true,
        }));
      }
      if (!em.examHeaderEnabled) {
        parts.push(docxPara(examTitle.toUpperCase(), {
          align: 'center', bold: true, size: 34, color: DOCX_THEME.navy,
          letterSpacing: 12, before: 40, after: 45, line: 280, keepNext: true,
        }));
      }
      const subParts = [];
      if (em.examHeaderSubject) subParts.push(`Môn: ${em.examHeaderSubject}`);
      if (em.examHeaderDuration) subParts.push(`Thời gian: ${em.examHeaderDuration}`);
      if (em.examHeaderDay) subParts.push(`Ngày thi: ${em.examHeaderDay}`);
      if (o.includeSolution) subParts.push('KÈM LỜI GIẢI & CODE MẪU');
      if (subParts.length && !em.examHeaderEnabled) {
        parts.push(docxPara(subParts.join('  ·  '), {
          align: 'center', italic: true, bold: Boolean(o.includeSolution), size: 20, color: DOCX_THEME.accent,
          before: 0, after: 140, line: 240, keepNext: true,
          bottomBorder: { val: 'double', sz: 6, space: 6, color: DOCX_THEME.accent },
        }));
      }

      parts.push(docxSectionHeading('TỔNG QUAN ĐỀ THI', { before: 80, after: 65 }));
      const ovW = [850, 3400, 1950, 1800, 1746];
      const ovRows = [
        docxRow([
          docxHeaderCell('STT', { w: ovW[0] }),
          docxHeaderCell('Tên bài', { w: ovW[1] }),
          docxHeaderCell('Mã / Tệp', { w: ovW[2] }),
          docxHeaderCell('Thời gian', { w: ovW[3] }),
          docxHeaderCell('Bộ nhớ', { w: ovW[4] }),
        ], true),
      ];
      list.forEach((pr, idx) => {
        const fill = idx % 2 === 1 ? DOCX_THEME.zebra : '';
        ovRows.push(docxRow([
          docxCell(docxPara(`Bài ${idx + 1}`, { align: 'center', bold: true, size: 20, color: DOCX_THEME.navy, after: 0, line: 240 }), { w: ovW[0], fill, vAlign: 'center', padTop: 85, padBottom: 85 }),
          docxCell(docxPara(pr.title || pr.code, { bold: true, size: 20, color: DOCX_THEME.ink, after: 0, line: 240 }), { w: ovW[1], fill, vAlign: 'center', padTop: 85, padBottom: 85 }),
          docxCell(docxPara(`${pr.code}.INP / .OUT`, { align: 'center', font: 'Courier New', size: 19, color: DOCX_THEME.ink, after: 0, line: 240 }), { w: ovW[2], fill, vAlign: 'center', padTop: 85, padBottom: 85 }),
          docxCell(docxPara(pr.timeLimit || '1 giây', { align: 'center', size: 20, color: DOCX_THEME.ink, after: 0, line: 240 }), { w: ovW[3], fill, vAlign: 'center', padTop: 85, padBottom: 85 }),
          docxCell(docxPara(pr.memLimit || '256 MB', { align: 'center', size: 20, color: DOCX_THEME.ink, after: 0, line: 240 }), { w: ovW[4], fill, vAlign: 'center', padTop: 85, padBottom: 85 }),
        ], false));
      });
      parts.push(docxTable(ovRows, ovW));
      if (em.overviewNotes) {
        parts.push(docxSectionHeading('Lưu ý chung', { before: 140, after: 45 }));
        String(em.overviewNotes).split(/\n+/).map((l) => l.trim()).filter(Boolean).forEach((l) => {
          parts.push(docxPara('• ' + l.replace(/^[-•*]\s+/, ''), { align: 'both', left: 360, hanging: 180, size: 21, color: DOCX_THEME.muted, line: 265, after: 35 }));
        });
      }
      if (em.storyEnabled && !(hasCover && em.storyPlacement === 'cover')) {
        if (em.storySeparatePage) parts.push(pageBreakXml);
        parts.push(buildDocxStoryBlock(em));
      }
      parts.push(pageBreakXml);
    } else if (em.storyEnabled && !(hasCover && em.storyPlacement === 'cover')) {
      parts.push(buildDocxStoryBlock(em));
      if (em.storySeparatePage) parts.push(pageBreakXml);
    }

    list.forEach((prob, idx) => {
      if (idx > 0) {
        if (pageBreakEach) parts.push(pageBreakXml);
        else parts.push(docxPara('', { after: 180 }));
      }
      parts.push(...buildDocxProblemParts(prob, {
        isMulti,
        index: idx,
        includeSolution: Boolean(o.includeSolution),
        showMasthead: o.showMasthead !== false,
      }));
    });

    // Closing Divider
    parts.push(docxPara('—  HẾT  —', {
      align: 'center', bold: true, size: 21, color: DOCX_THEME.navy,
      letterSpacing: 20, before: 280, after: 0, line: 240, keepLines: true,
      topBorder: { val: 'single', sz: 4, space: 8, color: DOCX_THEME.rule },
    }));
    }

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

    const footerLabel = isMulti
      ? `${String(o.docTitle || em.examHeaderName || 'ĐỀ THI TIN HỌC')} (${list.length} bài)`
      : `${String(list[0].code || 'PROB').toUpperCase()}${list[0].title ? ' — ' + list[0].title : ''}`;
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

  function downloadDocx(probOrList, opts) {
    const list = Array.isArray(probOrList) ? probOrList : [probOrList || readCurrentProblemFromPage()];
    const blob = buildDocxBlob(list, opts);
    const base = list.length > 1
      ? safeSlug((opts && opts.filename) || (opts && opts.docTitle) || 'BO_DE_THI', 'BO_DE_THI')
      : safeSlug(list[0].code || list[0].title, 'DE_THI');
    const suffix = opts && opts.includeSolution ? '_VA_LOI_GIAI' : '';
    downloadBlob(blob, `${base}${suffix}.docx`);
    return true;
  }

  // ---------- Clean Statement Markdown (single or multi-problem) ----------
  function buildStatementMd(p, opts) {
    const includeSol = Boolean(opts && opts.includeSolution);
    const lines = [`# ${p.title || p.code}`, ''];
    lines.push(`- **Mã bài:** \`${p.code}\``);
    lines.push(`- **Tệp dữ liệu:** \`${p.code}.INP\` / \`${p.code}.OUT\``);
    lines.push(`- **Giới hạn thời gian:** ${p.timeLimit || '1 giây'}`);
    lines.push(`- **Giới hạn bộ nhớ:** ${p.memLimit || '256 MB'}`);
    if (p.difficulty) lines.push(`- **Độ khó:** ${p.difficulty}`);
    if (p.tags && p.tags.length) lines.push(`- **Tags:** ${p.tags.join(', ')}`);
    lines.push('');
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
    if (p.note) lines.push('## Ghi chú', p.note, '');
    if (includeSol && p.hasSolution && p.solutionText) {
      lines.push('## Lời giải & Code mẫu', p.solutionText, '');
    }
    return lines.join('\n');
  }

  // ---------- Printable Static HTML Editions (with Full KaTeX / LaTeX Support!) ----------
  function renderRichInlineHtml(raw) {
    const math = [];
    const stash = (html) => {
      const id = math.length;
      math.push(html);
      return `\u0000M${id}\u0000`;
    };
    let s = String(raw || '')
      .replace(/\r\n/g, '\n')
      .replace(/\[color=[^\]]+\]([\s\S]*?)\[\/color\]/gi, '$1')
      .replace(/\[size=[^\]]+\]([\s\S]*?)\[\/size\]/gi, '$1')
      .replace(/\[font=[^\]]+\]([\s\S]*?)\[\/font\]/gi, '$1')
      .replace(/==(?:[a-z#0-9]+:)?([\s\S]*?)==/gi, '$1')
      .replace(/\[u\]([\s\S]*?)\[\/u\]/gi, '<u>$1</u>')
      .replace(/\[s\]([\s\S]*?)\[\/s\]/gi, '<s>$1</s>')
      // Protect display & inline LaTeX BEFORE escaping/markdown so KaTeX parses intact!
      .replace(/\$\$[\s\S]+?\$\$/g, (m) => stash(escHtml(m)))
      .replace(/\$(?:\\\$|[^$\n])+\$/g, (m) => stash(escHtml(m)))
      .replace(/`([^`\n]+)`/g, (_, c) => stash(`<code class="inl-code">${escHtml(c)}</code>`));

    s = escHtml(s)
      .replace(/\*\*\*([^*\n]+)\*\*\*/g, '<b><i>$1</i></b>')
      .replace(/\*\*([^*\n]+)\*\*/g, '<b>$1</b>')
      .replace(/__([^_\n]+)__/g, '<i>$1</i>')
      .replace(/\n/g, '<br>');

    return s.replace(/\u0000M(\d+)\u0000/g, (_, i) => math[Number(i)]);
  }

  function renderRichHtmlForStatic(raw) {
    const src = String(raw || '').replace(/\r\n/g, '\n');
    if (!src.trim()) return '';
    const blocks = [];
    const stashBlock = (html) => {
      const id = blocks.length;
      blocks.push(html);
      return `\n\u0000B${id}\u0000\n`;
    };

    const body = src
      .replace(/\[code(?::[\w+#.]+)?\]\n?([\s\S]*?)\n?\[\/code\]/gi, (_, code) =>
        stashBlock(`<pre class="code-box">${escHtml(code)}</pre>`)
      )
      .replace(/\[table([^\]]*)\]([\s\S]*?)\[\/table\]/gi, (_, attrStr, tblBody) => {
        const rows = String(tblBody || '').split('\n').map((r) => r.trim()).filter(Boolean);
        if (!rows.length) return '';
        const attrs = {};
        ((attrStr || '').match(/(\w+)=(\S+)/g) || []).forEach((pair) => {
          const mm = pair.match(/(\w+)=(\S+)/);
          if (mm) attrs[mm[1]] = mm[2];
        });
        const mode = ['row', 'col', 'both', 'none'].includes(attrs.header) ? attrs.header : 'row';
        const useHR = mode === 'row' || mode === 'both';
        const useHC = mode === 'col' || mode === 'both';
        const parsed = rows.map((r) => r.split('|').map((c) => c.trim()));
        const thead = useHR ? `<thead><tr>${parsed[0].map((c) => `<th>${renderRichInlineHtml(c)}</th>`).join('')}</tr></thead>` : '';
        const bRows = (useHR ? parsed.slice(1) : parsed).map((r) =>
          `<tr>${r.map((c, i) => (useHC && i === 0 ? `<th>${renderRichInlineHtml(c)}</th>` : `<td>${renderRichInlineHtml(c)}</td>`)).join('')}</tr>`
        ).join('');
        return stashBlock(`<table>${thead}${bRows ? `<tbody>${bRows}</tbody>` : ''}</table>`);
      })
      .replace(/\[align=(left|center|right)\]([\s\S]*?)\[\/align\]/gi, (_, dir, inner) =>
        stashBlock(`<div style="text-align:${dir}">${renderRichHtmlForStatic(inner)}</div>`)
      )
      .replace(/\[img:[^\]]+\]/gi, () => stashBlock('<p class="ind"><i>[Hình minh họa]</i></p>'))
      .replace(/\[\/?(?:ul|ol|indent|hr)\]/gi, '');

    return body.split(/\n{2,}/).map((seg) => {
      const t = seg.trim();
      if (!t) return '';
      const bm = t.match(/^\u0000B(\d+)\u0000$/);
      if (bm) return blocks[Number(bm[1])];
      const rendered = renderRichInlineHtml(t).replace(/\u0000B(\d+)\u0000/g, (_, i) => blocks[Number(i)]);
      return `<p class="ind">${rendered}</p>`;
    }).join('');
  }

  function renderTextHtml(raw) {
    return renderRichInlineHtml(raw || '');
  }

  function renderBulletHtml(raw) {
    const src = String(raw || '').replace(/\r\n/g, '\n').trim();
    if (!src) return '';
    if (/\[(?:table|code|align)/i.test(src) || /\$\$[\s\S]+?\$\$/.test(src)) {
      return renderRichHtmlForStatic(src);
    }
    const items = src.split(/\n+/).map((l) => l.trim()).filter(Boolean);
    return `<ul>${items.map((l) => `<li>${renderRichInlineHtml(l.replace(/^[-•*]\s+/, ''))}</li>`).join('')}</ul>`;
  }

  function renderEditionHtml(problemsOrOne, opts) {
    const o = opts || {};
    const list = Array.isArray(problemsOrOne) ? problemsOrOne : [problemsOrOne];
    const isColor = o.theme !== 'plain';
    const includeSol = Boolean(o.includeSolution);
    const pageBreakEach = o.pageBreakEach !== false;
    const isMulti = list.length > 1;
    const em = o.examMeta || {};
    const docTitle = String(o.docTitle || em.examHeaderName || list[0].title || list[0].code || 'Đề thi Tin học');

    const overviewHtml = isMulti ? `
      <section class="ov-block${pageBreakEach ? ' page-break-after' : ''}">
        ${em.examHeaderOrg ? `<div class="org">${escHtml(em.examHeaderOrg)}</div>` : ''}
        ${em.examHeaderOrgSub ? `<div class="org-sub">${escHtml(em.examHeaderOrgSub)}</div>` : ''}
        <h1>${escHtml(docTitle.toUpperCase())}</h1>
        <div class="ov-sub">${[
          em.examHeaderSubject ? `Môn: ${escHtml(em.examHeaderSubject)}` : '',
          em.examHeaderDuration ? `Thời gian: ${escHtml(em.examHeaderDuration)}` : '',
          em.examHeaderDay ? `Ngày thi: ${escHtml(em.examHeaderDay)}` : '',
          includeSol ? '<b>KÈM FULL LỜI GIẢI</b>' : '',
        ].filter(Boolean).join(' &nbsp;·&nbsp; ')}</div>
        <table>
          <thead><tr><th>STT</th><th>Tên bài</th><th>Mã / Tệp</th><th>Thời gian</th><th>Bộ nhớ</th></tr></thead>
          <tbody>${list.map((pr, idx) => `<tr><td class="c"><b>Bài ${idx + 1}</b></td><td><b>${escHtml(pr.title || pr.code)}</b></td><td class="c mono">${escHtml(pr.code)}.INP / .OUT</td><td class="c">${escHtml(pr.timeLimit)}</td><td class="c">${escHtml(pr.memLimit)}</td></tr>`).join('')}</tbody>
        </table>
        ${em.overviewNotes ? `<h3>Lưu ý chung</h3>${renderBulletHtml(em.overviewNotes)}` : ''}
      </section>` : '';

    const probHtml = list.map((p, idx) => {
      const sRows = (p.samples || []).map((t) =>
        `<tr><td><pre>${escHtml(t.input || '')}</pre></td><td><pre>${escHtml(t.output || '')}</pre></td><td>${renderTextHtml(t.explain || '—')}</td></tr>`
      ).join('');
      const subRows = (p.subtasks || []).map((s, i) => {
        const desc = cleanMarkupForDocx(s.desc || `Subtask ${i + 1}`);
        const pts = s.pct != null ? `${s.pct}%` : (desc.match(/\d+\s*(?:%|điểm)/i)?.[0] || '—');
        return `<tr><td class="c"><b>Subtask ${i + 1}</b></td><td class="c"><b>${escHtml(pts)}</b></td><td>${renderTextHtml(s.cond || 'Không có ràng buộc thêm')}</td></tr>`;
      }).join('');
      const solHtml = includeSol && p.hasSolution && Array.isArray(p.solutionSections) && p.solutionSections.length
        ? `<div class="sol-box"><h3>Lời giải &amp; Code mẫu — ${escHtml(p.code)}</h3>${p.solutionSections.map((sec) =>
          `<div class="sol-sec">${sec.title ? `<h4>${escHtml(sec.title)}</h4>` : ''}${(sec.blocks || []).map((b) =>
            b.kind === 'code'
              ? `${b.caption ? `<div class="sol-cap">${escHtml(b.caption)}</div>` : ''}<pre class="code-box">${escHtml(b.code)}</pre>`
              : renderRichHtmlForStatic(b.text)
          ).join('')}</div>`
        ).join('')}</div>` : '';
      const cls = idx > 0 && pageBreakEach ? 'prob page-break' : 'prob';
      return `<article class="${cls}">
        ${!isMulti && p.org ? `<div class="org">${escHtml(p.org)}</div>` : ''}
        ${!isMulti && p.orgSub ? `<div class="org-sub">${escHtml(p.orgSub)}</div>` : ''}
        <h2>${isMulti ? `Bài ${idx + 1}. ` : ''}${escHtml(p.title || p.code)}</h2>
        <div class="code-pill">MÃ BÀI: ${escHtml(String(p.code).toUpperCase())}</div>
        <table><thead><tr><th>Chương trình</th><th>Dữ liệu vào</th><th>Kết quả</th><th>Thời gian</th><th>Bộ nhớ</th></tr></thead>
        <tbody><tr><td class="c mono"><b>${escHtml(p.file || p.code + '.*')}</b></td><td class="c mono"><b>${escHtml(p.code)}.INP</b></td><td class="c mono"><b>${escHtml(p.code)}.OUT</b></td><td class="c">${escHtml(p.timeLimit)}</td><td class="c">${escHtml(p.memLimit)}</td></tr></tbody></table>
        ${p.desc ? `<div class="stmt">${renderRichHtmlForStatic(p.desc)}</div>` : ''}
        ${p.req ? `<h3>Yêu cầu</h3>${renderRichHtmlForStatic(p.req)}` : ''}
        ${p.inputSpec ? `<h3>Dữ liệu (${escHtml(p.code)}.INP)</h3>${renderBulletHtml(p.inputSpec)}` : ''}
        ${p.outputSpec ? `<h3>Kết quả (${escHtml(p.code)}.OUT)</h3>${renderRichHtmlForStatic(p.outputSpec)}` : ''}
        ${p.constraints ? `<h3>Ràng buộc chung</h3>${renderBulletHtml(p.constraints)}` : ''}
        ${subRows ? `<h3>Subtask</h3><table><thead><tr><th>Subtask</th><th>Điểm / Tỉ lệ</th><th>Ràng buộc</th></tr></thead><tbody>${subRows}</tbody></table>` : ''}
        ${sRows ? `<h3>Ví dụ</h3><table><thead><tr><th class="mono">${escHtml(p.code)}.INP</th><th class="mono">${escHtml(p.code)}.OUT</th><th>Giải thích</th></tr></thead><tbody>${sRows}</tbody></table>` : ''}
        ${p.note ? `<div class="note-box"><b>Ghi chú:</b> ${renderTextHtml(p.note)}</div>` : ''}
        ${solHtml}
      </article>`;
    }).join('\n');

    const colorCss = `
      body{font-family:'Be Vietnam Pro','Times New Roman',sans-serif;color:#0F172A;background:#EEF4FC;padding:24px;margin:0;line-height:1.62}
      .sheet{max-width:820px;margin:0 auto;background:#fff;padding:34px 42px;border-radius:14px;box-shadow:0 18px 46px -22px rgba(15,42,102,.28)}
      .org{text-align:center;font-weight:800;color:#1E3A8A;font-size:13px;letter-spacing:.06em;text-transform:uppercase}
      .org-sub{text-align:center;font-style:italic;color:#475569;font-size:12px;margin-top:2px}
      h1{text-align:center;margin:8px 0 6px;font-size:24px;color:#0F2957}
      h2{text-align:center;margin:6px 0 4px;font-size:22px;color:#0F2957}
      .ov-sub{text-align:center;color:#1E3A8A;font-size:13px;padding-bottom:10px;border-bottom:3px double #1E3A8A;margin-bottom:16px}
      .code-pill{width:fit-content;margin:0 auto 14px;padding:3px 12px;border-radius:999px;background:#DBEAFE;color:#1E3A8A;font-weight:800;font-size:12px;letter-spacing:.08em}
      h3{color:#0F2957;font-size:15px;margin:16px 0 6px;border-bottom:2px solid #DBEAFE;padding-bottom:3px}
      h4{color:#1E3A8A;font-size:14px;margin:10px 0 4px}
      table{width:100%;border-collapse:collapse;margin:8px 0 12px}
      th,td{border:1px solid #94A3B8;padding:7px 9px;vertical-align:middle;font-size:13px}
      th{background:#E0EAFA;color:#0F2957;font-weight:800;text-align:center;border-bottom:2px solid #1E3A8A}
      tbody tr:nth-child(even) td{background:#F8FAFC}
      .inl-code{font-family:'JetBrains Mono','Courier New',monospace;font-size:.9em;background:#F1F5F9;color:#0F2957;padding:1px 5px;border-radius:4px}
      .note-box{margin-top:12px;padding:8px 12px;border-left:4px solid #3B82F6;background:#F8FAFC;color:#334155;font-size:13px}
      .sol-box{margin-top:18px;padding:12px 16px;border:1.5px solid #DDD6FE;border-left:5px solid #7C3AED;background:#FAF5FF;border-radius:10px}
      .sol-box h3{color:#5B21B6;border-bottom-color:#DDD6FE;margin-top:0}
      .sol-cap{font-size:12px;font-style:italic;color:#64748B;margin:6px 0 2px}
      .code-box{background:#0F172A;color:#E2E8F0;padding:10px 12px;border-radius:8px;overflow:auto;font-family:'JetBrains Mono','Courier New',monospace;font-size:12px;line-height:1.5;margin:6px 0}
      @media print{body{background:#fff;padding:0}.sheet{box-shadow:none;padding:0;border-radius:0;zoom:0.8}.code-box{background:#F8FAFC;color:#0F172A;border:1px solid #CBD5E1}}
    `;
    const plainCss = `
      body{font-family:'Times New Roman',serif;color:#000;background:#fff;padding:24px;margin:0;line-height:1.52}
      .sheet{max-width:790px;margin:0 auto;background:#fff;padding:10px 18px}
      .org{text-align:center;font-weight:700;font-size:13px;text-transform:uppercase}
      .org-sub{text-align:center;font-style:italic;font-size:12px}
      h1{text-align:center;margin:8px 0 6px;font-size:22px}
      h2{text-align:center;margin:6px 0 4px;font-size:20px}
      .ov-sub{text-align:center;font-style:italic;font-size:13px;padding-bottom:8px;border-bottom:2px double #000;margin-bottom:14px}
      .code-pill{text-align:center;font-weight:700;font-size:12px;margin-bottom:12px;letter-spacing:.06em}
      h3{font-size:14.5px;margin:14px 0 5px;text-decoration:underline}
      h4{font-size:13.5px;margin:8px 0 3px}
      table{width:100%;border-collapse:collapse;margin:8px 0 10px}
      th,td{border:1px solid #000;padding:6px 8px;vertical-align:middle;font-size:13px}
      th{background:#F1F5F9;text-align:center;font-weight:700}
      .inl-code{font-family:'Courier New',monospace;font-size:.92em}
      .note-box{margin-top:10px;padding:6px 10px;border-left:2px solid #000;font-style:italic;font-size:13px}
      .sol-box{margin-top:16px;padding-top:10px;border-top:1.5px dashed #000}
      .sol-cap{font-size:12px;font-style:italic;margin:6px 0 2px}
      .code-box{border:1px solid #000;padding:8px 10px;font-family:'Courier New',monospace;font-size:12px;white-space:pre-wrap;word-break:break-word;margin:6px 0}
      @media print{body{padding:0}.sheet{padding:0}}
    `;

    const katexHead = `
<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/katex@0.16.9/dist/katex.min.css">
<script defer src="https://cdn.jsdelivr.net/npm/katex@0.16.9/dist/katex.min.js"></script>
<script defer src="https://cdn.jsdelivr.net/npm/katex@0.16.9/dist/contrib/auto-render.min.js"></script>`;
    const fontHead = isColor
      ? `<link rel="preconnect" href="https://fonts.googleapis.com"><link href="https://fonts.googleapis.com/css2?family=Be+Vietnam+Pro:ital,wght@0,400;0,600;0,700;0,800;1,400&family=JetBrains+Mono:wght@500;600&display=swap" rel="stylesheet">`
      : '';
    const katexBoot = `<script>
document.addEventListener('DOMContentLoaded', function () {
  function runKatex() {
    if (typeof window.renderMathInElement === 'function') {
      window.renderMathInElement(document.body, {
        delimiters: [
          { left: '$$', right: '$$', display: true },
          { left: '$', right: '$', display: false },
          { left: '\\\\[', right: '\\\\]', display: true },
          { left: '\\\\(', right: '\\\\)', display: false }
        ],
        ignoredTags: ['script', 'noscript', 'style', 'textarea', 'pre', 'code'],
        throwOnError: false
      });
    } else {
      setTimeout(runKatex, 120);
    }
  }
  runKatex();
});
</script>`;

    const endBlockHtml = (() => {
      let ef = { showEndMark: true, endText: 'HẾT', showEndNote: true, endNote: '- Thí sinh không được sử dụng tài liệu.\n- Giám thị không giải thích gì thêm.', showQr: false, qrUrl: '', qrLabel: '', qrSize: 76 };
      try { ef = Object.assign(ef, JSON.parse(localStorage.getItem('printpdf_exam_footer_v1') || '{}') || {}); } catch {}
      const hasQr = Boolean(ef.showQr && String(ef.qrUrl || '').trim());
      if (!ef.showEndMark && !ef.showEndNote && !hasQr) return '';
      const sz = Math.min(120, Math.max(52, Number(ef.qrSize) || 76));
      const qrSrc = hasQr ? `https://api.qrserver.com/v1/create-qr-code/?size=240x240&margin=4&data=${encodeURIComponent(String(ef.qrUrl).trim())}` : '';
      return `<div class="ef-end-block">` +
        (ef.showEndMark ? `<div class="ef-end-line"><span class="ef-end-word">${escHtml(String(ef.endText || 'HẾT').trim() || 'HẾT')}</span></div>` : '') +
        (ef.showEndNote && ef.endNote ? `<div class="ef-end-note">${escHtml(String(ef.endNote).trim())}</div>` : '') +
        (hasQr ? `<div><div class="ef-qr-wrap" style="--ef-qr-sz:${sz}px"><img class="ef-qr-img" src="${escHtml(qrSrc)}" alt="QR" width="${sz}" height="${sz}">${ef.qrLabel ? `<span class="ef-qr-lbl">${escHtml(String(ef.qrLabel).trim())}</span>` : ''}</div></div>` : '') +
        `</div>`;
    })();

    return `<!doctype html><html lang="vi"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${escHtml(docTitle)}${includeSol ? ' — Đáp án' : ''}</title>${fontHead}${katexHead}
<style>
  @page{size:A4;margin:16mm}
  ${isColor ? colorCss : plainCss}
  .c{text-align:center}.mono{font-family:'Courier New',monospace}.ind{text-indent:1.5em;text-align:justify;margin:0 0 8px}
  pre{margin:0;font-family:'Courier New',monospace;white-space:pre-wrap;font-size:12.5px}
  ul{margin:4px 0 8px 1.4em;padding:0}li{margin-bottom:3px;font-size:13.5px}
  .katex-display{margin:.6em 0;overflow-x:auto;overflow-y:hidden}
  .katex-mathml{position:absolute!important;clip:rect(1px,1px,1px,1px)!important;padding:0!important;border:0!important;height:1px!important;width:1px!important;overflow:hidden!important}
  .ef-end-block{margin-top:26px;text-align:center;break-inside:avoid;page-break-inside:avoid}
  .ef-end-line{display:flex;align-items:center;justify-content:center;gap:12px;max-width:420px;margin:0 auto}
  .ef-end-line::before,.ef-end-line::after{content:"";flex:1;height:1.5px;background:linear-gradient(90deg,transparent,#94A3B8,#0F172A)}
  .ef-end-line::after{background:linear-gradient(90deg,#0F172A,#94A3B8,transparent)}
  .ef-end-word{font-weight:800;font-size:14px;letter-spacing:.2em;text-transform:uppercase}
  .ef-end-note{margin-top:8px;font-size:13px;font-style:italic;white-space:pre-line;color:#1E293B}
  .ef-qr-wrap{margin-top:12px;display:inline-flex;flex-direction:column;align-items:center;padding:6px;border:1px solid #CBD5E1;border-radius:8px;background:#fff}
  .ef-qr-img{display:block;width:var(--ef-qr-sz,76px);height:var(--ef-qr-sz,76px);background:#fff}
  .ef-qr-lbl{font-size:11px;font-weight:700;color:#334155;margin-top:4px}
  .page-break{page-break-before:always;break-before:page}
  .page-break-after{page-break-after:always;break-after:page}
  .no-p{max-width:820px;margin:0 auto 12px;text-align:right}
  .no-p button{padding:7px 16px;border-radius:999px;border:1px solid #1E3A8A;background:#1E3A8A;color:#fff;font-weight:700;cursor:pointer}
  @media print{.no-p{display:none!important}.katex-display{overflow:visible!important}}
</style></head><body>
<div class="no-p"><button onclick="window.print()">🖨 In / Lưu PDF (${isColor ? 'Bản màu' : 'Thuần đen trắng'}${includeSol ? ' + Lời giải' : ''})</button></div>
<div class="sheet">${overviewHtml}${probHtml}${endBlockHtml}</div>${katexBoot}</body></html>`;
  }

  function buildStatementHtml(p) {
    return renderEditionHtml([p], { theme: 'color', includeSolution: false, pageBreakEach: false });
  }

  function parseTimeSec(s) {
    const m = String(s || '').match(/([\d.]+)/);
    return m ? Math.max(0.5, Number(m[1])) : 1;
  }
  function parseMemMb(s) {
    const m = String(s || '').match(/(\d+)/);
    return m ? Math.max(16, Number(m[1])) : 256;
  }

  // ---------- Full Contest Package (.zip) — EVERYTHING Bundled! ----------
  function buildContestPackageFiles(opts) {
    const o = opts || {};
    const bundle = o.problem
      ? {
          scope: 'custom',
          slug: safeSlug(o.code || o.problem.code, 'PROB').toUpperCase(),
          title: o.problem.title || o.problem.code,
          examMeta: o.examMeta || {},
          problems: [Object.assign({}, readCurrentProblemFromPage(), o.problem)],
          importJson: null,
        }
      : readExportScope(o.scope || 'folder');

    const probs = bundle.problems.length ? bundle.problems : [readCurrentProblemFromPage()];
    const firstCode = safeSlug(o.code || (probs[0] && probs[0].code), 'PROB').toUpperCase();
    const pkgSlug = safeSlug(o.pkgName || (probs.length === 1 ? firstCode : bundle.slug), firstCode).toUpperCase();
    const filePrefix = probs.length === 1 ? firstCode : pkgSlug;
    const hasEditorial = probs.some((pr) => Array.isArray(pr.solutionSections) && pr.solutionSections.length > 0);
    const hasAnySol = hasEditorial || Boolean(o.solutionCode && o.solutionCode.trim());

    const incColor = o.includeColor !== false;
    const incPlain = o.includePlain !== false;
    const incSol = o.includeSolution !== false && hasEditorial;
    const incDocx = o.includeDocx !== false;
    const incJson = o.includeJson !== false;
    const incJudge = o.includeJudge !== false;
    const incSamples = o.includeSamples !== false;
    const incCode = o.includeCode !== false;
    const pageBreakEach = o.pageBreakEach !== false;

    const files = [];
    const docOptsBase = { examMeta: bundle.examMeta, docTitle: bundle.title, pageBreakEach };

    // 1. 01_De_Thi/ — EXACTLY 5 files (when editorial exists):
    //    [CODE]_color.pdf, [CODE]_raw.pdf, [CODE].docx, [CODE]_editorial.pdf, [CODE]_editorial.docx
    if (incDocx) {
      const docxMain = buildDocxBlob(probs, Object.assign({}, docOptsBase, { includeSolution: false }));
      files.push({ name: `${pkgSlug}/01_De_Thi/${filePrefix}.docx`, data: docxMain });
      if (incSol) {
        const docxEd = buildDocxBlob(probs, Object.assign({}, docOptsBase, { solutionOnly: true }));
        files.push({ name: `${pkgSlug}/01_De_Thi/${filePrefix}_editorial.docx`, data: docxEd });
      }
    }

    // 2. 02_Test_Va_Cham/ — Samples + Generated Tests + Judge Configs together!
    const useChk = Boolean(o.useChecker || (window.PokeChecker && window.PokeChecker.loadState().enabled));
    probs.forEach((p) => {
      const code = safeSlug(p.code, 'PROB').toUpperCase();
      const tl = o.timeLimit || parseTimeSec(p.timeLimit);
      const ml = o.memLimit || parseMemMb(p.memLimit);

      if (incJudge) {
        files.push({
          name: `${pkgSlug}/02_Test_Va_Cham/${code}/problem.yaml`,
          data: [
            `code: "${code}"`,
            `title: "${String(p.title || code).replace(/"/g, '\\"')}"`,
            `time_limit: ${tl}`,
            `memory_limit: ${ml}`,
            `input_file: "${code}.INP"`,
            `output_file: "${code}.OUT"`,
            `source: "PokéLab Studio"`,
            useChk ? `validation: custom\nchecker: "checker.cpp"` : '',
            p.subtasks && p.subtasks.length ? `subtasks:\n${p.subtasks.map((s, i) => `  - id: ${i + 1}\n    percent: ${s.pct || Math.round(100 / p.subtasks.length)}\n    note: "${String(s.cond || '').replace(/"/g, '\\"').replace(/\n/g, ' ')}"`).join('\n')}` : '',
          ].filter(Boolean).join('\n') + '\n',
        });
        files.push({
          name: `${pkgSlug}/02_Test_Va_Cham/${code}/config.ini`,
          data: `[Settings]\nTimeLimit=${tl}\nMemoryLimit=${ml}\nInputFile=${code}.INP\nOutputFile=${code}.OUT\nChecker=${useChk ? 'checker.exe' : 'ncmp'}\nUseStandardIO=0\n`,
        });
        files.push({
          name: `${pkgSlug}/02_Test_Va_Cham/${code}/domjudge.ini`,
          data: `probid=${code}\nname='${String(p.title || code).replace(/'/g, '')}'\ntimelimit=${tl}\nmemlimit=${ml}\n${useChk ? 'special_run=checker\n' : ''}`,
        });
      }

      if (incSamples) {
        (p.samples || []).forEach((t, i) => {
          const n = String(i + 1).padStart(2, '0');
          files.push({ name: `${pkgSlug}/02_Test_Va_Cham/samples/${code}/sample${n}.inp`, data: (t.input || '') + '\n' });
          files.push({ name: `${pkgSlug}/02_Test_Va_Cham/samples/${code}/sample${n}.out`, data: (t.output || '') + '\n' });
        });
      }

      // 3. 03_Code/ — Initial solution/gen code (auto-completed to all 3 langs cpp/py/js in downloadContestZip!)
      if (incCode) {
        if (probs.length === 1 && o.solutionCode && o.solutionCode.trim()) {
          const ext = o.solutionLang === 'py' ? 'py' : o.solutionLang === 'js' ? 'js' : 'cpp';
          files.push({ name: `${pkgSlug}/03_Code/${code}/solve.${ext}`, data: o.solutionCode });
        } else if (p.solutionCode && p.solutionCode.trim()) {
          const ext = p.solutionLang === 'py' ? 'py' : p.solutionLang === 'js' ? 'js' : p.solutionLang === 'pas' ? 'pas' : 'cpp';
          files.push({ name: `${pkgSlug}/03_Code/${code}/solve.${ext}`, data: p.solutionCode });
        }
        if (probs.length === 1 && o.genPy && o.genPy.trim()) {
          files.push({ name: `${pkgSlug}/03_Code/${code}/gen.py`, data: o.genPy });
        }
      }
    });

    if (incJudge) {
      files.push({
        name: `${pkgSlug}/02_Test_Va_Cham/polygon_checklist.txt`,
        data: [
          `CHECKLIST KIỂM TRA ĐỀ THI — ${pkgSlug}`,
          `Số bài: ${probs.length}`,
          ...probs.map((p, i) => `[ ] Bài ${i + 1} (${p.code}): ${p.title} | TL ${parseTimeSec(p.timeLimit)}s | ML ${parseMemMb(p.memLimit)}MB | ${p.samples.length} sample | ${p.subtasks.length} subtask | Lời giải: ${p.hasSolution ? 'CÓ' : 'CHƯA'}`),
          '',
          '[ ] Đã chạy Stress Test kiểm tra code chuẩn ↔ code trâu',
          '[ ] Đã kiểm tra output mẫu trong đề trùng khớp code giải',
          '[ ] Đã in thử bản PDF (thuần đen trắng & bản màu) kiểm tra công thức toán',
        ].join('\n') + '\n',
      });
    }

    if (Array.isArray(o.tests) && o.tests.length) {
      const code = safeSlug(o.code || probs[0].code, 'PROB').toUpperCase();
      o.tests.forEach((t, i) => {
        const idx = String(i + 1).padStart(3, '0');
        files.push({ name: `${pkgSlug}/02_Test_Va_Cham/tests/TEST${idx}/${code}.INP`, data: t.input || '' });
        if (t.output != null) files.push({ name: `${pkgSlug}/02_Test_Va_Cham/tests/TEST${idx}/${code}.OUT`, data: t.output });
      });
    }

    // Importable JSON (version 2) at package root — lets user re-import straight back into PokéLab Studio!
    // Keeps 01_De_Thi/ strictly to the 5 PDF/DOCX files.
    if (incJson && bundle.importJson) {
      files.push({
        name: `${pkgSlug}/${filePrefix}_import.json`,
        data: JSON.stringify(bundle.importJson, null, 2) + '\n',
      });
    }

    // Concise README guide matching exact 3-folder structure
    files.unshift({
      name: `${pkgSlug}/README.txt`,
      data: [
        `=== GÓI BÀI THI HOÀN CHỈNH: ${pkgSlug} ===`,
        `Xuất từ PokéLab Studio lúc: ${new Date().toLocaleString('vi-VN')}`,
        `Tổng số bài: ${probs.length}${hasAnySol ? ' (Có lời giải & code mẫu)' : ''}`,
        '',
        'Cấu trúc thư mục (3 phần gọn gàng + JSON nhập lại):',
        `- ${filePrefix}_import.json : File JSON chuẩn (v2) — dùng để nhập lại nguyên bộ đề vào web.`,
        '- 01_De_Thi/        : [CODE]_color.pdf, [CODE]_raw.pdf, [CODE].docx, và [CODE]_editorial.{pdf,docx} (nếu có lời giải).',
        '- 02_Test_Va_Cham/  : Test mẫu (samples/), test sinh (tests/), cấu hình Themis/CMS/DOMjudge & checklist.',
        '- 03_Code/          : Code sinh test (gen.py / gen.cpp / gen.js), code giải (solve.cpp / solve.py / solve.js) & checker (nếu bật).',
      ].join('\n') + '\n',
    });

    return { code: pkgSlug, filePrefix, probs, files, problemCount: probs.length, hasAnySol, hasEditorial };
  }

  // ---------- Lazy-load html2pdf.js & capture EXACT main-page print views as real PDFs ----------
  let html2pdfLoadPromise = null;
  function loadHtml2Pdf() {
    if (typeof window.html2pdf === 'function') return Promise.resolve(window.html2pdf);
    if (html2pdfLoadPromise) return html2pdfLoadPromise;
    html2pdfLoadPromise = new Promise((resolve, reject) => {
      const s = document.createElement('script');
      s.src = 'https://cdnjs.cloudflare.com/ajax/libs/html2pdf.js/0.10.2/html2pdf.bundle.min.js';
      s.crossOrigin = 'anonymous';
      s.onload = () => {
        if (typeof window.html2pdf === 'function') resolve(window.html2pdf);
        else reject(new Error('html2pdf không khởi tạo được'));
      };
      s.onerror = () => {
        html2pdfLoadPromise = null;
        reject(new Error('Không tải được thư viện tạo PDF (kiểm tra kết nối mạng).'));
      };
      document.head.appendChild(s);
    });
    return html2pdfLoadPromise;
  }

  async function captureMainPagePdfBytes(cfg) {
    const bridge = window.__aiStudioBridge;
    if (!bridge || typeof bridge.buildPrintContainer !== 'function') return null;
    const html2pdf = await loadHtml2Pdf();
    const res = await bridge.buildPrintContainer({
      mode: cfg.mode,
      includeSolutions: Boolean(cfg.includeSolutions),
      scope: cfg.scope || 'folder',
      pageBreakEach: cfg.pageBreakEach !== false,
    });
    if (!res || !res.container) return null;
    const container = res.container;

    // Build an isolated pure-white A4 capture node (794px = 210mm) so html2pdf NEVER inherits Dark Mode or cosmic stripes!
    const stage = document.createElement('div');
    stage.id = 'pkPdfCaptureStage';
    stage.style.cssText = 'width:794px;min-height:100px;margin:0;padding:0 28px;background:#ffffff;color:#000000;box-sizing:border-box;font-size:inherit;line-height:inherit;position:relative;';
    stage.innerHTML = container.innerHTML;
    // Strip any print-hidden remnants inside cloned DOM
    stage.querySelectorAll('.solution-hide-print, .no-print').forEach((el) => el.remove());

    await new Promise((r) => setTimeout(r, 80));
    try {
      const pdfBuf = await html2pdf()
        .set({
          margin: [8, 0, 8, 0],
          filename: cfg.filename || 'exam.pdf',
          image: { type: 'jpeg', quality: 0.95 },
          html2canvas: {
            scale: 1.75,
            useCORS: true,
            backgroundColor: '#ffffff',
            logging: false,
            x: 0,
            y: 0,
            scrollX: 0,
            scrollY: 0,
            width: 794,
            windowWidth: 794,
            onclone: (clonedDoc) => {
              clonedDoc.documentElement.setAttribute('data-theme', 'light');
              clonedDoc.documentElement.classList.remove('dark');
              const st = clonedDoc.createElement('style');
              st.textContent = `
                html, body {
                  background: #ffffff !important;
                  background-image: none !important;
                  color: #000000 !important;
                  margin: 0 !important;
                  padding: 0 !important;
                  width: 794px !important;
                  height: auto !important;
                  min-height: 0 !important;
                  overflow: visible !important;
                }
                body::before, body::after,
                .cfx-layer, .tg-amb, .pk-amb, .poke-ambient,
                #pokeCursor, #pkExportModal, #renderStatusBar, .no-print {
                  display: none !important;
                  opacity: 0 !important;
                }
                body > :not(.html2pdf__overlay):not(#pkPdfCaptureStage):not(style):not(link) {
                  display: none !important;
                }
                .html2pdf__overlay {
                  position: static !important;
                  inset: auto !important;
                  width: 794px !important;
                  height: auto !important;
                  overflow: visible !important;
                  background: #ffffff !important;
                  opacity: 1 !important;
                  z-index: 1 !important;
                }
                .html2pdf__container {
                  position: static !important;
                  width: 794px !important;
                  height: auto !important;
                  margin: 0 !important;
                  padding: 0 !important;
                  background: #ffffff !important;
                  transform: none !important;
                }
                #pkPdfCaptureStage,
                #pkPdfCaptureStage .print-multi-page,
                #pkPdfCaptureStage .print-sheet,
                #pkPdfCaptureStage .plain-doc {
                  display: block !important;
                  background: #ffffff !important;
                  background-image: none !important;
                  color: #000000 !important;
                  box-shadow: none !important;
                  border-color: #cbd5e1 !important;
                  max-width: 100% !important;
                  width: 100% !important;
                  margin: 0 !important;
                  zoom: 1 !important;
                  transform: none !important;
                }
                #pkPdfCaptureStage .print-sheet { padding: 8px 4px !important; border: 0 !important; border-radius: 0 !important; }
                #pkPdfCaptureStage .plain-doc { padding: 4px 4px !important; }
              `;
              clonedDoc.head.appendChild(st);
            },
          },
          jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' },
          pagebreak: { mode: ['css', 'legacy'] },
        })
        .from(stage)
        .outputPdf('arraybuffer');
      return new Uint8Array(pdfBuf);
    } finally {
      if (typeof bridge.clearPrintContainer === 'function') bridge.clearPrintContainer();
    }
  }

  // Fallback for pages without main-page #printAllContainer (e.g. Sinh Test Studio): render standalone KaTeX HTML via hidden iframe -> real PDF!
  async function captureHtmlEditionPdfBytes(htmlContent, filename) {
    const html2pdf = await loadHtml2Pdf();
    const iframe = document.createElement('iframe');
    iframe.setAttribute('aria-hidden', 'true');
    iframe.style.cssText = 'position:fixed;left:0;top:0;width:794px;height:1123px;border:0;z-index:-9999;pointer-events:none;background:#ffffff;opacity:0;';
    document.body.appendChild(iframe);
    try {
      const doc = iframe.contentDocument;
      doc.open();
      doc.write(htmlContent);
      doc.close();
      await new Promise((r) => setTimeout(r, 550));
      if (doc.fonts && doc.fonts.ready) {
        await Promise.race([doc.fonts.ready, new Promise((r) => setTimeout(r, 1500))]);
      }
      const target = doc.getElementById('printAllContainer') || doc.body;
      doc.documentElement.setAttribute('data-theme', 'light');
      doc.body.style.cssText = 'margin:0;padding:0;width:794px;box-sizing:border-box;background:#ffffff;color:#000000;';
      if (target !== doc.body) {
        target.style.cssText = 'display:block;max-width:794px;width:794px;margin:0;padding:0 28px;box-sizing:border-box;background:#ffffff;color:#000000;box-shadow:none;border-radius:0;';
      } else {
        target.style.padding = '0 28px';
      }
      const pdfBuf = await html2pdf()
        .set({
          margin: [8, 0, 8, 0],
          filename: filename || 'exam.pdf',
          image: { type: 'jpeg', quality: 0.94 },
          html2canvas: {
            scale: 1.6,
            useCORS: true,
            backgroundColor: '#ffffff',
            logging: false,
            x: 0,
            y: 0,
            scrollX: 0,
            scrollY: 0,
            width: 794,
            windowWidth: 794,
          },
          jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' },
          pagebreak: { mode: ['css', 'legacy'] },
        })
        .from(target)
        .outputPdf('arraybuffer');
      return new Uint8Array(pdfBuf);
    } finally {
      iframe.remove();
    }
  }

  // Convert nested Blobs (like .docx) into Uint8Array before building final outer ZIP
  async function resolveFilesForZip(files) {
    const out = [];
    for (const f of files) {
      if (typeof Blob !== 'undefined' && f.data instanceof Blob) {
        const ab = await f.data.arrayBuffer();
        out.push({ name: f.name, data: new Uint8Array(ab) });
      } else {
        out.push(f);
      }
    }
    return out;
  }

  // Try real Headless Chromium/Edge vector PDF endpoint first (100% identical to Chrome Ctrl+P!).
  async function tryServerRenderPdf(htmlContent, filename) {
    const apiBase = String(window.AI_STUDIO_API_BASE || window.__API_BASE__ || '').trim().replace(/\/+$/, '');
    const r = await fetch(`${apiBase}/api/render-pdf`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ html: htmlContent, filename: filename || 'exam.pdf' }),
    });
    if (!r.ok) {
      const errTxt = await r.text().catch(() => '');
      throw new Error(errTxt || `HTTP ${r.status}`);
    }
    const ab = await r.arrayBuffer();
    const bytes = new Uint8Array(ab);
    if (bytes.length < 500 || bytes[0] !== 0x25 || bytes[1] !== 0x50 || bytes[2] !== 0x44 || bytes[3] !== 0x46) {
      throw new Error('Server không trả về file PDF hợp lệ.');
    }
    return bytes;
  }

  // Compact floating progress pill for 1-click instant ZIP export (no checkbox modal!)
  let zipToastEl = null, zipToastTimer = null;
  function showZipToast(msg, state) {
    if (!zipToastEl || !zipToastEl.parentElement) {
      zipToastEl = document.createElement('div');
      zipToastEl.id = 'pkZipToast';
      zipToastEl.style.cssText = 'position:fixed;right:18px;bottom:18px;z-index:99999;display:inline-flex;align-items:center;gap:9px;padding:10px 15px;border-radius:12px;background:#0F172A;color:#F8FAFC;font-family:"Be Vietnam Pro",system-ui,sans-serif;font-size:12.5px;font-weight:700;box-shadow:0 16px 36px -12px rgba(15,23,42,.55);border:1.5px solid rgba(56,189,248,.45);max-width:92vw;';
      document.body.appendChild(zipToastEl);
    }
    clearTimeout(zipToastTimer);
    const ico = state === 'ok'
      ? '<i class="fa-solid fa-circle-check" style="color:#34D399"></i>'
      : state === 'err'
        ? '<i class="fa-solid fa-circle-exclamation" style="color:#F87171"></i>'
        : '<i class="fa-solid fa-spinner fa-spin" style="color:#38BDF8"></i>';
    zipToastEl.style.borderColor = state === 'ok' ? '#10B981' : state === 'err' ? '#EF4444' : 'rgba(56,189,248,.45)';
    zipToastEl.innerHTML = `${ico}<span>${escHtml(msg)}</span>`;
    if (state === 'ok' || state === 'err') {
      zipToastTimer = setTimeout(() => { if (zipToastEl) { zipToastEl.remove(); zipToastEl = null; } }, state === 'ok' ? 3600 : 6000);
    }
  }

  async function autoConvertMissingLang(apiBase, code, fromLang, toLangs, role) {
    if (!code || !String(code).trim() || !toLangs.length) return {};
    try {
      const r = await fetch(`${apiBase}/api/ai-convert-code`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code, fromLang, toLangs, role }),
      });
      const d = await r.json().catch(() => ({}));
      if (r.ok && d.ok && d.files) return d.files;
    } catch {}
    return {};
  }

  // Borrow the real main-page print engine via a hidden same-origin iframe when exporting from /sinhtest-studio!
  async function acquireExactPrintBridge(onProg) {
    if (window.__aiStudioBridge && typeof window.__aiStudioBridge.buildExactPrintHtml === 'function') {
      return { bridge: window.__aiStudioBridge, cleanup: () => {} };
    }
    if (typeof onProg === 'function') onProg('Đang nạp bộ CSS in chính từ trang soạn đề…');
    return new Promise((resolve) => {
      const iframe = document.createElement('iframe');
      iframe.setAttribute('aria-hidden', 'true');
      iframe.style.cssText = 'position:fixed;left:-9999px;top:-9999px;width:1280px;height:900px;opacity:0;pointer-events:none;border:0;visibility:hidden;';
      iframe.src = '/?pkg_helper=1';
      let done = false;
      const finish = (bridge) => {
        if (done) return;
        done = true;
        resolve({
          bridge,
          cleanup: () => { try { iframe.remove(); } catch {} },
        });
      };
      const timer = setTimeout(() => finish(null), 15000);
      const poll = () => {
        if (done) return;
        try {
          const br = iframe.contentWindow && iframe.contentWindow.__aiStudioBridge;
          if (br && typeof br.buildExactPrintHtml === 'function') {
            clearTimeout(timer);
            setTimeout(() => finish(br), 350);
            return;
          }
        } catch {}
        setTimeout(poll, 160);
      };
      iframe.addEventListener('load', poll);
      iframe.addEventListener('error', () => { clearTimeout(timer); finish(null); });
      document.body.appendChild(iframe);
      poll();
    });
  }

  async function downloadContestZip(opts) {
    const o = opts || {};
    const autoToast = Boolean(o.autoToast);
    const onProg = (msg) => {
      if (typeof o.onProgress === 'function') o.onProgress(msg);
      if (autoToast) showZipToast(msg, 'run');
    };
    const apiBase = String(window.AI_STUDIO_API_BASE || window.__API_BASE__ || '').trim().replace(/\/+$/, '');
    const { code, filePrefix, probs, files, problemCount, hasAnySol, hasEditorial } = buildContestPackageFiles(o);
    const incColor = o.includeColor !== false;
    const incPlain = o.includePlain !== false;
    const incSol = o.includeSolution !== false && hasEditorial;
    const scope = o.scope || 'folder';
    const pageBreakEach = o.pageBreakEach !== false;

    const pfx = filePrefix || code;
    const pdfJobs = [];
    if (incColor) pdfJobs.push({ mode: 'color', includeSolutions: false, solutionsOnly: false, pdfPath: `${code}/01_De_Thi/${pfx}_color.pdf`, label: `${pfx}_color.pdf` });
    if (incPlain) pdfJobs.push({ mode: 'plain', includeSolutions: false, solutionsOnly: false, pdfPath: `${code}/01_De_Thi/${pfx}_raw.pdf`, label: `${pfx}_raw.pdf` });
    if (incSol) pdfJobs.push({ mode: 'color', includeSolutions: true, solutionsOnly: true, pdfPath: `${code}/01_De_Thi/${pfx}_editorial.pdf`, label: `${pfx}_editorial.pdf` });

    const { bridge: exactBridge, cleanup: cleanupBridge } = await acquireExactPrintBridge(onProg);
    const pdfErrors = [];
    let pdfCount = 0;
    try {
      for (let i = 0; i < pdfJobs.length; i++) {
        const job = pdfJobs[i];
        onProg(`Tạo PDF ${i + 1}/${pdfJobs.length}: ${job.label}…`);
        let htmlToPrint = '';
        if (exactBridge) {
          try {
            htmlToPrint = await exactBridge.buildExactPrintHtml({
              mode: job.mode,
              includeSolutions: job.includeSolutions,
              solutionsOnly: job.solutionsOnly,
              scope,
              pageBreakEach,
              title: o.pkgName || code,
            }) || '';
          } catch {}
        }
        if (!htmlToPrint && !job.solutionsOnly) {
          htmlToPrint = renderEditionHtml(probs, {
            examMeta: o.examMeta || (readExportScope(scope).examMeta || {}),
            docTitle: o.pkgName || code,
            pageBreakEach,
            theme: job.mode,
            includeSolution: false,
          });
        }
        if (!htmlToPrint) {
          if (job.solutionsOnly) continue; // skip empty editorial PDF quietly
          pdfErrors.push(`${job.label}: không tạo được HTML in.`);
          continue;
        }

        let bytes = null;
        try {
          bytes = await tryServerRenderPdf(htmlToPrint, job.pdfPath.split('/').pop());
        } catch (srvErr) {
          try {
            bytes = await captureHtmlEditionPdfBytes(htmlToPrint, job.pdfPath.split('/').pop());
          } catch (cliErr) {
            pdfErrors.push(`${job.label}: server (${srvErr.message || srvErr}) / client (${cliErr.message || cliErr})`);
          }
        }

        if (bytes && bytes.length > 500) {
          files.push({ name: job.pdfPath, data: bytes });
          pdfCount++;
        } else if (!pdfErrors.some((e) => e.startsWith(job.label))) {
          pdfErrors.push(`${job.label}: dữ liệu PDF rỗng.`);
        }
      }
      // Ensure importable JSON is included even when exporting from /sinhtest-studio (borrowed iframe bridge!)
      if (o.includeJson !== false && !files.some((f) => f.name.endsWith('_import.json')) && exactBridge && typeof exactBridge.getExportBundle === 'function') {
        try {
          const brBundle = exactBridge.getExportBundle();
          if (brBundle && Array.isArray(brBundle.folders) && brBundle.folders.length) {
            const activeF = brBundle.folders[brBundle.activeFolderIdx] || brBundle.folders[0];
            let payload;
            if (scope === 'all') {
              payload = { version: 2, folders: brBundle.folders };
            } else if (scope === 'current') {
              const pr = (activeF.problems || [])[brBundle.activeProblemIdx] || (activeF.problems || [])[0];
              payload = { version: 2, folders: [{ name: activeF.name, color: activeF.color || '#2563EB', activeProblemIdx: 0, examMeta: activeF.examMeta || {}, problems: pr ? [pr] : [] }] };
            } else {
              payload = { version: 2, folders: [activeF] };
            }
            files.push({ name: `${code}/${pfx}_import.json`, data: JSON.stringify(payload, null, 2) + '\n' });
          }
        } catch {}
      }
    } finally {
      cleanupBridge();
    }
    if (pdfErrors.length) {
      files.push({
        name: `${code}/01_De_Thi/PDF_NOTE.txt`,
        data: `Một số file PDF không tạo tự động được:\n- ${pdfErrors.join('\n- ')}\n`,
      });
    }

    // 3. Ensure ALL 3 languages (gen.py/cpp/js + solve.cpp/py/js + checker) in 03_Code/<CODE>/!
    const existingNames = new Set(files.map((f) => f.name));
    const pushIfMissing = (path, content) => {
      if (!content || !String(content).trim() || existingNames.has(path)) return;
      existingNames.add(path);
      files.push({ name: path, data: String(content).endsWith('\n') ? String(content) : String(content) + '\n' });
    };

    if (Array.isArray(o.extraCodeFiles) && o.extraCodeFiles.length) {
      const targetCode = safeSlug(o.code || probs[0].code, 'PROB').toUpperCase();
      o.extraCodeFiles.forEach((ef) => {
        const baseName = String(ef.path || '').replace(/^source\//, '');
        if (baseName) pushIfMissing(`${code}/03_Code/${targetCode}/${baseName}`, ef.content);
      });
    }

    // Auto-fill missing solve.{cpp,py,js} & gen.{py,cpp,js} via AI for each problem that has at least 1 lang
    for (const prob of probs) {
      const pCode = safeSlug(prob.code, 'PROB').toUpperCase();
      const folder = `${code}/03_Code/${pCode}`;
      const solEntry = files.find((f) => new RegExp(`^${folder}/solve\\.(cpp|py|js)$`).test(f.name));
      if (solEntry && typeof solEntry.data === 'string') {
        const fromL = solEntry.name.endsWith('.py') ? 'py' : solEntry.name.endsWith('.js') ? 'js' : 'cpp';
        const miss = ['cpp', 'py', 'js'].filter((l) => !existingNames.has(`${folder}/solve.${l}`));
        if (miss.length) {
          onProg(`Dịch ${pCode}/solve.${fromL} → ${miss.map((m) => '.' + m).join(', ')}…`);
          const conv = await autoConvertMissingLang(apiBase, solEntry.data, fromL, miss, 'solve');
          miss.forEach((m) => pushIfMissing(`${folder}/solve.${m}`, conv[m]));
        }
      }
      const genEntry = files.find((f) => new RegExp(`^${folder}/gen\\.(py|cpp|js)$`).test(f.name));
      if (genEntry && typeof genEntry.data === 'string') {
        const fromL = genEntry.name.endsWith('.py') ? 'py' : genEntry.name.endsWith('.js') ? 'js' : 'cpp';
        const miss = ['py', 'cpp', 'js'].filter((l) => !existingNames.has(`${folder}/gen.${l}`));
        if (miss.length) {
          onProg(`Dịch ${pCode}/gen.${fromL} → ${miss.map((m) => '.' + m).join(', ')}…`);
          const conv = await autoConvertMissingLang(apiBase, genEntry.data, fromL, miss, 'gen');
          miss.forEach((m) => pushIfMissing(`${folder}/gen.${m}`, conv[m]));
        }
      }
    }

    // Checker files in 03_Code/<CODE>/checker.{cpp,py,js} (auto-AI if enabled & empty!)
    const useChecker = Boolean(o.useChecker || (window.PokeChecker && window.PokeChecker.loadState().enabled));
    if (useChecker && window.PokeChecker) {
      for (const prob of probs) {
        const pCode = safeSlug(prob.code, 'PROB').toUpperCase();
        if (existingNames.has(`${code}/03_Code/${pCode}/checker.cpp`)) continue;
        try {
          const chkRes = await window.PokeChecker.ensureCheckerFiles({
            apiBase,
            problemCode: pCode,
            problemCtx: {
              problemTitle: prob.title || '',
              code: pCode,
              statement: [prob.desc || '', prob.req || ''].filter(Boolean).join('\n\n'),
              inputSpec: prob.inputReq || '',
              outputSpec: prob.outputReq || '',
              constraints: prob.gcons || '',
              scoringNote: prob.note || '',
              samples: (prob.samples || []).map((s) => ({ input: s.input || '', output: s.output || '' })),
              solutionCode: prob.solutionCode || '',
            },
          }, onProg);
          ['cpp', 'py', 'js'].forEach((l) => pushIfMissing(`${code}/03_Code/${pCode}/checker.${l}`, chkRes.code[l]));
        } catch (err) {
          pushIfMissing(`${code}/03_Code/${pCode}/CHECKER_NOTE.txt`, `Chưa tự sinh được checker: ${err.message || err}\n`);
        }
      }
    }

    onProg('Đang nén gói .ZIP…');
    const resolved = await resolveFilesForZip(files);
    const blob = buildZipBlob(resolved);
    downloadBlob(blob, `${pfx}_FULL_PACKAGE.zip`);
    if (autoToast) {
      showZipToast(
        pdfErrors.length
          ? `Đã tải ${pfx}_FULL_PACKAGE.zip (${resolved.length} file, ${pdfCount} PDF · có lưu ý PDF_NOTE.txt)`
          : `Đã tải ${pfx}_FULL_PACKAGE.zip (${resolved.length} file · ${pdfCount} PDF)`,
        pdfErrors.length ? 'err' : 'ok',
      );
    }
    return { code: pfx, fileCount: resolved.length, problemCount, hasAnySol, pdfCount, pdfErrors };
  }

  // ---------- Sleek PokéLab Export Studio Modal (ZIP + Multi-Problem DOCX!) ----------
  function ensureModalCss() {
    if (document.getElementById('pkExportModalCss')) return;
    const s = document.createElement('style');
    s.id = 'pkExportModalCss';
    s.textContent = `
      .pke-bd{position:fixed;inset:0;z-index:99995;display:flex;align-items:center;justify-content:center;padding:1rem;background:rgba(8,15,34,.58);backdrop-filter:blur(8px);font-family:'Be Vietnam Pro',system-ui,sans-serif}
      .pke-card{width:min(540px,95vw);border-radius:18px;border:1.5px solid rgba(59,130,246,.32);background:#fff;color:#0F172A;box-shadow:0 28px 64px -18px rgba(15,23,42,.55);overflow:hidden}
      html[data-theme="dark"] .pke-card{background:#0D162E;border-color:rgba(56,189,248,.38);color:#E2E8F0}
      .pke-top{height:3.5px;background:linear-gradient(90deg,#2563EB,#38BDF8,#10B981,#FACC15)}
      .pke-head{display:flex;align-items:center;justify-content:space-between;padding:14px 18px 10px;border-bottom:1px dashed rgba(148,163,184,.3)}
      .pke-head h3{margin:0;font-family:'Baloo 2','Be Vietnam Pro',sans-serif;font-size:1.15rem;font-weight:800;display:flex;align-items:center;gap:8px}
      .pke-head h3 i{color:#2563EB}html[data-theme="dark"] .pke-head h3 i{color:#38BDF8}
      .pke-x{border:0;background:transparent;font-size:1.1rem;cursor:pointer;color:#64748B;width:30px;height:30px;border-radius:999px}
      .pke-x:hover{background:rgba(148,163,184,.18);color:#EF4444}
      .pke-body{padding:14px 18px;display:flex;flex-direction:column;gap:11px;max-height:72vh;overflow:auto}
      .pke-lbl{font-size:11px;font-weight:800;text-transform:uppercase;letter-spacing:.04em;color:#64748B;margin-bottom:4px}
      html[data-theme="dark"] .pke-lbl{color:#93A8C8}
      .pke-segs{display:grid;grid-template-columns:repeat(3,1fr);gap:6px}
      .pke-seg{padding:7px 8px;border-radius:10px;border:1.5px solid #CBD5E1;background:#F8FAFC;color:#334155;font-size:11.5px;font-weight:700;cursor:pointer;text-align:center}
      .pke-seg.on{border-color:#2563EB;background:#EFF6FF;color:#1D4ED8}
      html[data-theme="dark"] .pke-seg{background:#121E3E;border-color:rgba(96,165,250,.24);color:#CBD5E1}
      html[data-theme="dark"] .pke-seg.on{background:rgba(56,189,248,.18);border-color:#38BDF8;color:#7DD3FC}
      .pke-grid{display:grid;grid-template-columns:1fr 1fr;gap:6px 10px}
      .pke-chk{display:flex;align-items:center;gap:7px;font-size:12px;font-weight:600;cursor:pointer;padding:6px 8px;border-radius:9px;background:#F8FAFC;border:1px solid #E2E8F0}
      html[data-theme="dark"] .pke-chk{background:#121E3E;border-color:rgba(96,165,250,.18)}
      .pke-chk input{accent-color:#2563EB;width:15px;height:15px}
      .pke-in{width:100%;height:34px;border-radius:9px;border:1.5px solid #CBD5E1;padding:0 10px;font-family:'JetBrains Mono',monospace;font-size:12px;font-weight:700;box-sizing:border-box}
      html[data-theme="dark"] .pke-in{background:#0B142C;border-color:rgba(96,165,250,.26);color:#F1F5F9}
      .pke-foot{display:flex;align-items:center;justify-content:flex-end;gap:8px;padding:10px 18px 14px;border-top:1px dashed rgba(148,163,184,.3)}
      .pke-btn{padding:8px 14px;border-radius:10px;border:1.5px solid #CBD5E1;background:#fff;color:#1E293B;font-size:12.5px;font-weight:800;cursor:pointer;display:inline-flex;align-items:center;gap:6px}
      .pke-btn:hover{border-color:#2563EB;color:#1D4ED8}
      html[data-theme="dark"] .pke-btn{background:#162448;border-color:rgba(96,165,250,.28);color:#E2E8F0}
      .pke-btn.pri{background:linear-gradient(135deg,#2563EB,#0EA5E9);border-color:transparent;color:#fff}
      .pke-btn.pri:hover{filter:brightness(1.06);color:#fff}
      .pke-note{font-size:11px;color:#64748B;margin-right:auto}
      html[data-theme="dark"] .pke-note{color:#93A8C8}
    `;
    document.head.appendChild(s);
  }

  // Direct 1-click export (no checkbox modal!)
  function openPackageModal(mode) {
    if (mode === 'docx') {
      const info = readExportScope('folder');
      downloadDocx(info.problems, {
        docTitle: info.title,
        filename: info.problems.length === 1 ? info.problems[0].code : info.slug,
        examMeta: info.examMeta,
        includeSolution: info.problems.some((p) => p.hasSolution),
        pageBreakEach: true,
      });
      return;
    }
    downloadContestZip({ scope: 'folder', autoToast: true }).catch((err) => {
      showZipToast('Không tạo được gói .ZIP: ' + (err.message || err), 'err');
    });
  }

  window.__examExport = {
    buildZipBlob,
    downloadBlob,
    readCurrentProblemFromPage,
    readExportScope,
    buildDocxBlob,
    downloadDocx,
    buildStatementMd,
    renderEditionHtml,
    buildStatementHtml,
    buildContestPackageFiles,
    captureMainPagePdfBytes,
    downloadContestZip,
    openPackageModal,
  };
})();
