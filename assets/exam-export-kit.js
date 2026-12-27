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

  // ---------- Clean inline markup for plain Word text ----------
  function cleanMarkupForDocx(raw) {
    return String(raw || '')
      .replace(/\r\n/g, '\n')
      .replace(/\[\/?(?:ul|ol|align[^\]]*|indent|hr)\]/gi, '')
      .replace(/\[color=[^\]]+\]([\s\S]*?)\[\/color\]/gi, '$1')
      .replace(/\[size=[^\]]+\]([\s\S]*?)\[\/size\]/gi, '$1')
      .replace(/\[font=[^\]]+\]([\s\S]*?)\[\/font\]/gi, '$1')
      .replace(/==(?:[a-z#0-9]+:)?([\s\S]*?)==/gi, '$1')
      .replace(/\[u\]([\s\S]*?)\[\/u\]/gi, '$1')
      .replace(/\[s\]([\s\S]*?)\[\/s\]/gi, '$1')
      .replace(/\$\$([\s\S]*?)\$\$/g, (_, m) => m.trim())
      .replace(/\\le\b/g, '≤').replace(/\\leq\b/g, '≤')
      .replace(/\\ge\b/g, '≥').replace(/\\geq\b/g, '≥')
      .replace(/\\ne\b/g, '≠').replace(/\\neq\b/g, '≠')
      .replace(/\\cdot\b/g, '·').replace(/\\times\b/g, '×')
      .replace(/\\dots\b/g, '…').replace(/\\ldots\b/g, '…')
      .replace(/\\infty\b/g, '∞').replace(/\\in\b/g, '∈')
      .replace(/\\to\b/g, '→').replace(/\\rightarrow\b/g, '→')
      .replace(/\$([^$]+)\$/g, (_, m) => m.replace(/\\/g, '').trim())
      .trim();
  }

  function docxRunsFromText(line, opts) {
    const o = opts || {};
    const size = o.size || 24; // 12pt (half-points)
    const font = o.font || 'Times New Roman';
    const color = o.color ? `<w:color w:val="${o.color}"/>` : '';
    const baseBold = o.bold ? '<w:b/>' : '';
    const baseItalic = o.italic ? '<w:i/>' : '';

    const parts = [];
    const re = /(\*\*[^*]+\*\*|__[^_]+__)/g;
    let last = 0, m;
    const pushRun = (txt, b, it) => {
      if (!txt) return;
      const rPr = `<w:rPr><w:rFonts w:ascii="${font}" w:hAnsi="${font}" w:cs="${font}"/><w:sz w:val="${size}"/><w:szCs w:val="${size}"/>${color}${b ? '<w:b/>' : baseBold}${it ? '<w:i/>' : baseItalic}</w:rPr>`;
      parts.push(`<w:r>${rPr}<w:t xml:space="preserve">${escXml(txt)}</w:t></w:r>`);
    };
    while ((m = re.exec(line)) !== null) {
      if (m.index > last) pushRun(line.slice(last, m.index), false, false);
      const tok = m[0];
      if (tok.startsWith('**')) pushRun(tok.slice(2, -2), true, false);
      else if (tok.startsWith('__')) pushRun(tok.slice(2, -2), false, true);
      last = m.index + tok.length;
    }
    if (last < line.length) pushRun(line.slice(last), false, false);
    if (!parts.length) pushRun('', false, false);
    return parts.join('');
  }

  function docxPara(text, opts) {
    const o = opts || {};
    const align = o.align ? `<w:jc w:val="${o.align}"/>` : '<w:jc w:val="left"/>';
    const before = o.before != null ? o.before : 0;
    const after = o.after != null ? o.after : 80;
    const firstLine = o.indent ? `<w:ind w:firstLine="${o.indent}"/>` : '';
    const leftInd = o.left ? `<w:ind w:left="${o.left}"${o.hanging ? ` w:hanging="${o.hanging}"` : ''}/>` : firstLine;
    const lineRule = `<w:spacing w:before="${before}" w:after="${after}" w:line="${o.line || 276}" w:lineRule="auto"/>`;
    return `<w:p><w:pPr>${align}${lineRule}${leftInd}</w:pPr>${docxRunsFromText(text, o)}</w:p>`;
  }

  function docxMultiParas(raw, opts) {
    const cleaned = cleanMarkupForDocx(raw);
    if (!cleaned) return '';
    return cleaned.split(/\n+/).map((l) => {
      const s = l.trim();
      if (!s) return '';
      if (/^[-•*]\s+/.test(s)) {
        return docxPara('• ' + s.replace(/^[-•*]\s+/, ''), Object.assign({}, opts, { left: 360, hanging: 180, indent: 0, after: 40 }));
      }
      return docxPara(s, opts);
    }).join('');
  }

  function docxCell(contentXml, opts) {
    const o = opts || {};
    const shd = o.fill ? `<w:shd w:val="clear" w:color="auto" w:fill="${o.fill}"/>` : '';
    const vAlign = `<w:vAlign w:val="${o.vAlign || 'top'}"/>`;
    const width = o.w ? `<w:tcW w:w="${o.w}" w:type="dxa"/>` : '';
    return `<w:tc><w:tcPr>${width}${shd}${vAlign}<w:tcMar><w:top w:w="70" w:type="dxa"/><w:left w:w="100" w:type="dxa"/><w:bottom w:w="70" w:type="dxa"/><w:right w:w="100" w:type="dxa"/></w:tcMar></w:tcPr>${contentXml}</w:tc>`;
  }

  function docxTable(rowsXml) {
    const borders = `<w:tblBorders>
      <w:top w:val="single" w:sz="6" w:space="0" w:color="334155"/>
      <w:left w:val="single" w:sz="6" w:space="0" w:color="334155"/>
      <w:bottom w:val="single" w:sz="6" w:space="0" w:color="334155"/>
      <w:right w:val="single" w:sz="6" w:space="0" w:color="334155"/>
      <w:insideH w:val="single" w:sz="4" w:space="0" w:color="64748B"/>
      <w:insideV w:val="single" w:sz="4" w:space="0" w:color="64748B"/>
    </w:tblBorders>`;
    return `<w:tbl><w:tblPr><w:tblW w:w="9638" w:type="dxa"/>${borders}<w:tblLayout w:type="fixed"/></w:tblPr>${rowsXml.join('')}</w:tbl>`;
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

    if (prob.org) parts.push(docxPara(prob.org.toUpperCase(), { align: 'center', bold: true, size: 22, color: '1E3A8A', after: 20 }));
    if (prob.orgSub) parts.push(docxPara(prob.orgSub, { align: 'center', italic: true, size: 20, color: '475569', after: 120 }));
    parts.push(docxPara(prob.title || prob.code, { align: 'center', bold: true, size: 32, color: '0F172A', before: 60, after: 140 }));

    // Problem Info Table (5 columns totaling 9638 dxa ~ 170mm A4 text width)
    const metaRows = [
      `<w:tr>${[
        docxCell(docxPara('Tên chương trình', { align: 'center', bold: true, size: 20, after: 0 }), { w: 1928, fill: 'E2E8F0' }),
        docxCell(docxPara('Dữ liệu vào', { align: 'center', bold: true, size: 20, after: 0 }), { w: 1928, fill: 'E2E8F0' }),
        docxCell(docxPara('Kết quả', { align: 'center', bold: true, size: 20, after: 0 }), { w: 1928, fill: 'E2E8F0' }),
        docxCell(docxPara('Thời gian', { align: 'center', bold: true, size: 20, after: 0 }), { w: 1927, fill: 'E2E8F0' }),
        docxCell(docxPara('Bộ nhớ', { align: 'center', bold: true, size: 20, after: 0 }), { w: 1927, fill: 'E2E8F0' }),
      ].join('')}</w:tr>`,
      `<w:tr>${[
        docxCell(docxPara(prob.file || `${prob.code}.*`, { align: 'center', font: 'Courier New', size: 20, after: 0 }), { w: 1928 }),
        docxCell(docxPara(`${prob.code}.INP`, { align: 'center', font: 'Courier New', size: 20, after: 0 }), { w: 1928 }),
        docxCell(docxPara(`${prob.code}.OUT`, { align: 'center', font: 'Courier New', size: 20, after: 0 }), { w: 1928 }),
        docxCell(docxPara(prob.timeLimit || '1 giây', { align: 'center', size: 20, after: 0 }), { w: 1927 }),
        docxCell(docxPara(prob.memLimit || '256 MB', { align: 'center', size: 20, after: 0 }), { w: 1927 }),
      ].join('')}</w:tr>`,
    ];
    parts.push(docxTable(metaRows));
    parts.push(docxPara('', { after: 80 }));

    if (prob.desc) {
      parts.push(docxMultiParas(prob.desc, { align: 'both', indent: 420, size: 24, after: 80 }));
    }
    if (prob.req) {
      parts.push(docxPara('Yêu cầu:', { bold: true, size: 24, before: 80, after: 40 }));
      parts.push(docxMultiParas(prob.req, { align: 'both', indent: 420, size: 24, after: 80 }));
    }
    if (prob.inputSpec) {
      parts.push(docxPara(`Dữ liệu (vào từ tệp ${prob.code}.INP):`, { bold: true, size: 24, before: 80, after: 40 }));
      const inLines = cleanMarkupForDocx(prob.inputSpec).split(/\n+/).map((l) => l.trim()).filter(Boolean);
      inLines.forEach((l) => {
        parts.push(docxPara('• ' + l.replace(/^[-•*]\s+/, ''), { left: 360, hanging: 180, size: 24, after: 35 }));
      });
    }
    if (prob.outputSpec) {
      parts.push(docxPara(`Kết quả (ghi ra tệp ${prob.code}.OUT):`, { bold: true, size: 24, before: 80, after: 40 }));
      parts.push(docxMultiParas(prob.outputSpec, { align: 'both', indent: 420, size: 24, after: 80 }));
    }
    if (prob.constraints) {
      parts.push(docxPara('Ràng buộc chung:', { bold: true, size: 24, before: 80, after: 40 }));
      cleanMarkupForDocx(prob.constraints).split(/\n+/).map((l) => l.trim()).filter(Boolean).forEach((l) => {
        parts.push(docxPara('• ' + l.replace(/^[-•*]\s+/, ''), { left: 360, hanging: 180, size: 24, after: 35 }));
      });
    }
    if (Array.isArray(prob.subtasks) && prob.subtasks.length) {
      parts.push(docxPara('Subtask:', { bold: true, size: 24, before: 80, after: 50 }));
      const sRows = [
        `<w:tr>${[
          docxCell(docxPara('Subtask', { align: 'center', bold: true, size: 20, after: 0 }), { w: 1800, fill: 'E2E8F0' }),
          docxCell(docxPara('Điểm / Tỉ lệ', { align: 'center', bold: true, size: 20, after: 0 }), { w: 1800, fill: 'E2E8F0' }),
          docxCell(docxPara('Ràng buộc', { align: 'center', bold: true, size: 20, after: 0 }), { w: 6038, fill: 'E2E8F0' }),
        ].join('')}</w:tr>`,
      ];
      prob.subtasks.forEach((s, i) => {
        const desc = cleanMarkupForDocx(s.desc || `Subtask ${i + 1}`);
        const pts = s.pct != null ? `${s.pct}%` : (desc.match(/\d+\s*(?:%|điểm)/i)?.[0] || '');
        const cond = cleanMarkupForDocx(s.cond || 'Không có ràng buộc gì thêm');
        sRows.push(`<w:tr>${[
          docxCell(docxPara(`Subtask ${i + 1}`, { align: 'center', size: 20, after: 0 }), { w: 1800 }),
          docxCell(docxPara(pts || '—', { align: 'center', bold: true, size: 20, after: 0 }), { w: 1800 }),
          docxCell(docxPara(cond, { size: 20, after: 0 }), { w: 6038 }),
        ].join('')}</w:tr>`);
      });
      parts.push(docxTable(sRows));
    }
    if (Array.isArray(prob.samples) && prob.samples.length) {
      parts.push(docxPara('Ví dụ:', { bold: true, size: 24, before: 120, after: 50 }));
      const eRows = [
        `<w:tr>${[
          docxCell(docxPara(`${prob.code}.INP`, { bold: true, font: 'Courier New', size: 20, after: 0 }), { w: 3000, fill: 'E2E8F0' }),
          docxCell(docxPara(`${prob.code}.OUT`, { bold: true, font: 'Courier New', size: 20, after: 0 }), { w: 2600, fill: 'E2E8F0' }),
          docxCell(docxPara('Giải thích', { bold: true, size: 20, after: 0 }), { w: 4038, fill: 'E2E8F0' }),
        ].join('')}</w:tr>`,
      ];
      prob.samples.forEach((t) => {
        const inpXml = String(t.input || '').replace(/\r\n/g, '\n').split('\n').map((l) => docxPara(l, { font: 'Courier New', size: 20, after: 0, line: 240 })).join('');
        const outXml = String(t.output || '').replace(/\r\n/g, '\n').split('\n').map((l) => docxPara(l, { font: 'Courier New', size: 20, after: 0, line: 240 })).join('');
        const expXml = docxMultiParas(t.explain || '', { size: 20, after: 20, line: 240 }) || docxPara('', { size: 20, after: 0 });
        eRows.push(`<w:tr>${[
          docxCell(inpXml, { w: 3000 }),
          docxCell(outXml, { w: 2600 }),
          docxCell(expXml, { w: 4038 }),
        ].join('')}</w:tr>`);
      });
      parts.push(docxTable(eRows));
    }
    if (prob.note) {
      parts.push(docxPara('Ghi chú:', { bold: true, italic: true, size: 22, before: 100, after: 30 }));
      parts.push(docxMultiParas(prob.note, { italic: true, size: 22, after: 60 }));
    }
    parts.push(docxPara('— HẾT —', { align: 'center', bold: true, size: 22, before: 240, after: 0 }));

    const documentXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
  <w:body>
    ${parts.join('\n    ')}
    <w:sectPr>
      <w:pgSz w:w="11906" w:h="16838"/>
      <w:pgMar w:top="1134" w:right="1134" w:bottom="1134" w:left="1134" w:header="708" w:footer="708" w:gutter="0"/>
    </w:sectPr>
  </w:body>
</w:document>`;

    const contentTypesXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>
  <Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/>
</Types>`;

    const rootRelsXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/>
</Relationships>`;

    const docRelsXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>
</Relationships>`;

    const stylesXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:styles xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
  <w:docDefaults>
    <w:rPrDefault><w:rPr><w:rFonts w:ascii="Times New Roman" w:hAnsi="Times New Roman" w:cs="Times New Roman"/><w:sz w:val="24"/><w:szCs w:val="24"/></w:rPr></w:rPrDefault>
  </w:docDefaults>
</w:styles>`;

    return buildZipBlob([
      { name: '[Content_Types].xml', data: contentTypesXml },
      { name: '_rels/.rels', data: rootRelsXml },
      { name: 'word/document.xml', data: documentXml },
      { name: 'word/styles.xml', data: stylesXml },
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
