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
      .trim();
  }

  // ---------- Native Word OMML (Office Math Markup Language) Converter ----------
  const OMML_SYMS = {
    le: '≤', leq: '≤', ge: '≥', geq: '≥', ne: '≠', neq: '≠',
    approx: '≈', equiv: '≡', sim: '∼', simeq: '≃', cong: '≅', propto: '∝',
    cdot: '·', times: '×', div: '÷', pm: '±', mp: '∓', oplus: '⊕', otimes: '⊗',
    ldots: '…', cdots: '⋯', dots: '…', vdots: '⋮', ddots: '⋱',
    infty: '∞', partial: '∂', nabla: '∇',
    in: '∈', notin: '∉', ni: '∋', subseteq: '⊆', subset: '⊂', supseteq: '⊇', supset: '⊃',
    cup: '∪', cap: '∩', setminus: '∖', emptyset: '∅', varnothing: '∅',
    land: '∧', lor: '∨', lnot: '¬', neg: '¬',
    Leftrightarrow: '⇔', Rightarrow: '⇒', Leftarrow: '⇐', iff: '⟺', implies: '⟹',
    to: '→', rightarrow: '→', leftarrow: '←', leftrightarrow: '↔', mapsto: '↦',
    forall: '∀', exists: '∃', nexists: '∄',
    lfloor: '⌊', rfloor: '⌋', lceil: '⌈', rceil: '⌉', langle: '⟨', rangle: '⟩',
    mid: '∣', parallel: '∥', perp: '⊥', angle: '∠', degree: '°', prime: '′',
    alpha: 'α', beta: 'β', gamma: 'γ', delta: 'δ', epsilon: 'ε', varepsilon: 'ε',
    zeta: 'ζ', eta: 'η', theta: 'θ', vartheta: 'ϑ', iota: 'ι', kappa: 'κ',
    lambda: 'λ', mu: 'μ', nu: 'ν', xi: 'ξ', pi: 'π', rho: 'ρ',
    sigma: 'σ', tau: 'τ', upsilon: 'υ', phi: 'φ', varphi: 'φ', chi: 'χ', psi: 'ψ', omega: 'ω',
    Gamma: 'Γ', Delta: 'Δ', Theta: 'Θ', Lambda: 'Λ', Xi: 'Ξ', Pi: 'Π',
    Sigma: 'Σ', Upsilon: 'Υ', Phi: 'Φ', Psi: 'Ψ', Omega: 'Ω',
    quad: '  ', qquad: '    ',
  };
  const OMML_FUNCS = new Set(['min', 'max', 'lim', 'sup', 'inf', 'gcd', 'lcm', 'log', 'ln', 'lg', 'exp', 'sin', 'cos', 'tan', 'cot', 'sec', 'csc', 'mod', 'deg', 'dim', 'ker', 'det', 'arg', 'abs', 'sgn', 'floor', 'ceil']);
  const OMML_LIM_OPS = new Set(['min', 'max', 'lim', 'sup', 'inf', 'gcd', 'lcm']);
  const OMML_NARY = { sum: '∑', prod: '∏', coprod: '∐', int: '∫', iint: '∬', oint: '∮', bigcup: '⋃', bigcap: '⋂' };

  function ommlRun(text, opts) {
    const o = opts || {};
    if (text === '') return '';
    const rPr = o.nor
      ? '<m:rPr><m:nor/></m:rPr>'
      : (o.sty ? `<m:rPr><m:sty m:val="${o.sty}"/></m:rPr>` : '');
    const t = escXml(text);
    const sp = /^\s|\s$/.test(text) ? ' xml:space="preserve"' : '';
    return `<m:r>${rPr}<m:t${sp}>${t}</m:t></m:r>`;
  }

  function latexToOmmlBody(src) {
    const s = String(src || '');
    let pos = 0;
    const n = s.length;
    const skipWs = () => { while (pos < n && /\s/.test(s[pos])) pos++; };

    function readCmd() {
      pos++; // skip '\'
      if (pos >= n) return '';
      if (!/[A-Za-z]/.test(s[pos])) return s[pos++];
      let cmd = '';
      while (pos < n && /[A-Za-z]/.test(s[pos])) cmd += s[pos++];
      return cmd;
    }

    function readBracedRaw() {
      skipWs();
      if (s[pos] !== '{') return pos < n ? s[pos++] : '';
      pos++;
      let depth = 1, out = '';
      while (pos < n && depth > 0) {
        const ch = s[pos++];
        if (ch === '{') depth++;
        else if (ch === '}') { depth--; if (depth === 0) break; }
        out += ch;
      }
      return out;
    }

    function readOptRaw() {
      skipWs();
      if (s[pos] !== '[') return null;
      pos++;
      let out = '';
      while (pos < n && s[pos] !== ']') out += s[pos++];
      if (s[pos] === ']') pos++;
      return out;
    }

    function parseAtom() {
      skipWs();
      if (pos >= n) return '';
      const ch = s[pos];
      if (ch === '}') return '';
      if (ch === '{') {
        pos++;
        const inner = parseSeq('}');
        if (s[pos] === '}') pos++;
        return inner;
      }
      if (ch === '\\') {
        const cmd = readCmd();
        if (cmd === 'left') {
          skipWs();
          let beg = '';
          if (s[pos] === '\\') {
            const dcmd = readCmd();
            beg = dcmd === '.' ? '' : (OMML_SYMS[dcmd] || dcmd);
          } else if (pos < n) {
            beg = s[pos] === '.' ? '' : s[pos]; pos++;
          }
          const inner = parseDelimBody();
          skipWs();
          let end = '';
          if (s[pos] === '\\') {
            const dcmd = readCmd();
            end = dcmd === '.' ? '' : (OMML_SYMS[dcmd] || dcmd);
          } else if (pos < n) {
            end = s[pos] === '.' ? '' : s[pos]; pos++;
          }
          return `<m:d><m:dPr><m:begChr m:val="${escXml(beg)}"/><m:endChr m:val="${escXml(end)}"/></m:dPr><m:e>${inner}</m:e></m:d>`;
        }
        if (cmd === 'right') { pos -= (cmd.length + 1); return ''; }
        if (cmd === 'frac' || cmd === 'dfrac' || cmd === 'tfrac') {
          const num = parseAtom();
          const den = parseAtom();
          return `<m:f><m:num>${num || ommlRun('')}</m:num><m:den>${den || ommlRun('')}</m:den></m:f>`;
        }
        if (cmd === 'binom' || cmd === 'dbinom') {
          const top = parseAtom();
          const bot = parseAtom();
          return `<m:d><m:dPr><m:begChr m:val="("/><m:endChr m:val=")"/></m:dPr><m:e><m:f><m:fPr><m:type m:val="noBar"/></m:fPr><m:num>${top}</m:num><m:den>${bot}</m:den></m:f></m:e></m:d>`;
        }
        if (cmd === 'sqrt') {
          const deg = readOptRaw();
          const rad = parseAtom();
          if (deg != null && deg.trim()) {
            return `<m:rad><m:deg>${latexToOmmlBody(deg)}</m:deg><m:e>${rad}</m:e></m:rad>`;
          }
          return `<m:rad><m:radPr><m:degHide m:val="1"/></m:radPr><m:deg/><m:e>${rad}</m:e></m:rad>`;
        }
        if (cmd === 'overline' || cmd === 'bar') {
          return `<m:bar><m:barPr><m:pos m:val="top"/></m:barPr><m:e>${parseAtom()}</m:e></m:bar>`;
        }
        if (cmd === 'underline') {
          return `<m:bar><m:barPr><m:pos m:val="bot"/></m:barPr><m:e>${parseAtom()}</m:e></m:bar>`;
        }
        if (cmd === 'text' || cmd === 'textrm' || cmd === 'textup' || cmd === 'mathrm' || cmd === 'operatorname' || cmd === 'mathsf') {
          return ommlRun(readBracedRaw(), { nor: true });
        }
        if (cmd === 'mathbf' || cmd === 'textbf' || cmd === 'boldsymbol') {
          return ommlRun(readBracedRaw(), { sty: 'b' });
        }
        if (cmd === 'mathit' || cmd === 'textit') {
          return ommlRun(readBracedRaw(), { sty: 'i' });
        }
        if (cmd === 'mathbb') {
          return ommlRun(readBracedRaw(), { sty: 'p' });
        }
        if (cmd === 'pmod') {
          const inner = latexToOmmlBody(readBracedRaw());
          return ommlRun(' (mod ', { nor: true }) + inner + ommlRun(')', { nor: true });
        }
        if (cmd === 'bmod') {
          return ommlRun(' mod ', { nor: true });
        }
        if (cmd === 'not') {
          skipWs();
          if (s[pos] === '\\') {
            const nxt = readCmd();
            if (nxt === 'in') return ommlRun('∉');
            if (nxt === 'subset') return ommlRun('⊄');
            if (nxt === 'subseteq') return ommlRun('⊈');
            if (nxt === 'equiv') return ommlRun('≢');
          }
          return ommlRun('¬');
        }
        if (OMML_NARY[cmd]) {
          let sub = '', sup = '';
          for (let t = 0; t < 2; t++) {
            skipWs();
            if (s[pos] === '_') { pos++; sub = parseAtom(); }
            else if (s[pos] === '^') { pos++; sup = parseAtom(); }
            else break;
          }
          const e = parseWithScripts();
          return `<m:nary><m:naryPr><m:chr m:val="${OMML_NARY[cmd]}"/><m:limLoc m:val="undOvr"/>${sub ? '' : '<m:subHide m:val="1"/>'}${sup ? '' : '<m:supHide m:val="1"/>'}</m:naryPr><m:sub>${sub}</m:sub><m:sup>${sup}</m:sup><m:e>${e || ommlRun(' ')}</m:e></m:nary>`;
        }
        if (OMML_FUNCS.has(cmd)) {
          const fnRun = ommlRun(cmd, { nor: true });
          skipWs();
          if (OMML_LIM_OPS.has(cmd) && s[pos] === '_') {
            pos++;
            const lim = parseAtom();
            return `<m:limLow><m:e>${fnRun}</m:e><m:lim>${lim}</m:lim></m:limLow>`;
          }
          return fnRun;
        }
        if (cmd === ',' || cmd === ';' || cmd === '!' || cmd === ' ' || cmd === ':') {
          return cmd === '!' ? '' : ommlRun(' ');
        }
        if (cmd === '{' || cmd === '}' || cmd === '%' || cmd === '_' || cmd === '$' || cmd === '&' || cmd === '#') {
          return ommlRun(cmd);
        }
        if (OMML_SYMS[cmd]) return ommlRun(OMML_SYMS[cmd]);
        return ommlRun(cmd, { nor: cmd.length > 1 });
      }
      // Group consecutive digits as upright roman so "1" never looks like italic "l" in Cambria Math!
      if (/[0-9]/.test(ch)) {
        let num = '';
        while (pos < n && /[0-9]/.test(s[pos])) num += s[pos++];
        return ommlRun(num, { sty: 'p' });
      }
      pos++;
      if (ch === '-') return ommlRun('−', { sty: 'p' });
      if (/[+,;=()[\]|<>:.!?]/.test(ch)) return ommlRun(ch, { sty: 'p' });
      return ommlRun(ch);
    }

    function parseWithScripts() {
      const base = parseAtom();
      if (!base) return '';
      let sub = '', sup = '';
      for (let t = 0; t < 2; t++) {
        skipWs();
        if (s[pos] === '_') { pos++; sub = parseAtom(); }
        else if (s[pos] === '^') { pos++; sup = parseAtom(); }
        else break;
      }
      if (sub && sup) return `<m:sSubSup><m:e>${base}</m:e><m:sub>${sub}</m:sub><m:sup>${sup}</m:sup></m:sSubSup>`;
      if (sub) return `<m:sSub><m:e>${base}</m:e><m:sub>${sub}</m:sub></m:sSub>`;
      if (sup) return `<m:sSup><m:e>${base}</m:e><m:sup>${sup}</m:sup></m:sSup>`;
      return base;
    }

    function parseDelimBody() {
      let out = '';
      while (pos < n) {
        skipWs();
        if (pos >= n) break;
        if (s.slice(pos, pos + 6) === '\\right' && !/[A-Za-z]/.test(s[pos + 6] || '')) {
          pos += 6;
          break;
        }
        const piece = parseWithScripts();
        if (!piece) { pos++; continue; }
        out += piece;
      }
      return out;
    }

    function parseSeq(stopChar) {
      let out = '';
      while (pos < n) {
        skipWs();
        if (pos >= n) break;
        if (stopChar && s[pos] === stopChar) break;
        if (s.slice(pos, pos + 6) === '\\right' && !/[A-Za-z]/.test(s[pos + 6] || '')) break;
        const piece = parseWithScripts();
        if (!piece) { pos++; continue; }
        out += piece;
      }
      return out;
    }

    return parseSeq('');
  }

  function latexToOmmlInline(tex) {
    const body = latexToOmmlBody(tex);
    return body ? `<m:oMath>${body}</m:oMath>` : '';
  }

  function docxDisplayMathPara(tex, opts) {
    const o = opts || {};
    const body = latexToOmmlBody(tex);
    if (!body) return '';
    const before = o.before != null ? o.before : 80;
    const after = o.after != null ? o.after : 90;
    return `<w:p><w:pPr><w:spacing w:before="${before}" w:after="${after}" w:line="280" w:lineRule="auto"/><w:jc w:val="center"/></w:pPr><m:oMathPara><m:oMath>${body}</m:oMath></m:oMathPara></w:p>`;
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
    const mathRe = /(\$\$[\s\S]+?\$\$|\$[^$\n]+\$)/g;
    const fmtRe = /(\*\*\*[^*]+\*\*\*|\*\*[^*]+\*\*|__[^_]+__|`[^`\n]+`)/g;
    const pushRun = (txt, b, it, isCode) => {
      if (!txt) return;
      parts.push(`<w:r>${docxRunPr(opts, b, it, isCode)}<w:t xml:space="preserve">${escXml(txt)}</w:t></w:r>`);
    };
    const pushPlainFormatted = (seg) => {
      let last = 0, m;
      fmtRe.lastIndex = 0;
      while ((m = fmtRe.exec(seg)) !== null) {
        if (m.index > last) pushRun(seg.slice(last, m.index), false, false, false);
        const tok = m[0];
        if (tok.startsWith('***')) pushRun(tok.slice(3, -3), true, true, false);
        else if (tok.startsWith('**')) pushRun(tok.slice(2, -2), true, false, false);
        else if (tok.startsWith('__')) pushRun(tok.slice(2, -2), false, true, false);
        else if (tok.startsWith('`')) pushRun(tok.slice(1, -1), false, false, true);
        last = m.index + tok.length;
      }
      if (last < seg.length) pushRun(seg.slice(last), false, false, false);
    };
    const src = String(line == null ? '' : line);
    let lastM = 0, mm;
    while ((mm = mathRe.exec(src)) !== null) {
      if (mm.index > lastM) pushPlainFormatted(src.slice(lastM, mm.index));
      const tok = mm[0];
      const tex = tok.startsWith('$$') ? tok.slice(2, -2).trim() : tok.slice(1, -1).trim();
      const omml = latexToOmmlInline(tex);
      if (omml) parts.push(omml);
      else pushRun(docxMathToUnicode(tex), false, true, false);
      lastM = mm.index + tok.length;
    }
    if (lastM < src.length) pushPlainFormatted(src.slice(lastM));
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
      // Split standalone $$...$$ display equations into real centered <m:oMathPara> blocks!
      const dispRe = /(\$\$[\s\S]+?\$\$)/g;
      const segs = [];
      let dl = 0, dm;
      while ((dm = dispRe.exec(cleaned)) !== null) {
        if (dm.index > dl) segs.push({ kind: 'p', val: cleaned.slice(dl, dm.index) });
        segs.push({ kind: 'math', val: dm[0].slice(2, -2).trim() });
        dl = dm.index + dm[0].length;
      }
      if (dl < cleaned.length) segs.push({ kind: 'p', val: cleaned.slice(dl) });
      return segs.map((sg) => {
        if (sg.kind === 'math') return docxDisplayMathPara(sg.val);
        return sg.val.split(/\n+/).map((l) => {
          const s = l.trim();
          if (!s) return '';
          if (/^[-•*]\s+/.test(s)) {
            return docxPara('• ' + s.replace(/^[-•*]\s+/, ''), Object.assign({}, opts, { left: 360, hanging: 180, indent: 0, after: 40 }));
          }
          return docxPara(s, opts);
        }).join('');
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
      req: String(body['f-requirement'] || body['f-req'] || ''),
      inputSpec: String(body['f-input-req'] || ''),
      outputSpec: String(body['f-output-req'] || ''),
      constraints: String(body['f-gcons'] || ''),
      subtasks: subArr,
      subtasksText: subArr.map((s, i) => `${s.desc || `Subtask ${i + 1}`}: ${s.cond || ''}`).join('\n'),
      samples: ioArr.filter((t) => (t.input || '').trim() || (t.output || '').trim()),
      note: String((st && st.note && st.note['f-note']) || body['f-note'] || ''),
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
      const entries = [];
      bundle.folders.forEach((f, fi) => {
        (f.problems || []).forEach((pr, pi) => {
          if (pr && pr.state) {
            const np = normalizeProblemFromState(pr.state, pr.name, entries.length);
            np._folderName = f.name || '';
            entries.push({ fi, pi, rawCode: np.code, prob: np });
          }
        });
      });
      const allProbs = assignUniqueExportCodes(entries).map((e) => Object.assign({}, e.prob, { code: e.exportCode }));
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
    const fEntries = (activeF.problems || []).map((pr, pi) => {
      const np = pr && pr.state ? normalizeProblemFromState(pr.state, pr.name, pi) : readCurrentProblemFromPage();
      return { fi: bundle.activeFolderIdx || 0, pi, rawCode: np.code, prob: np };
    });
    const fProbs = assignUniqueExportCodes(fEntries).map((e) => Object.assign({}, e.prob, { code: e.exportCode }));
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

    // Closing block: — HẾT — + closing note + QR code (matches exam-footer.js config!)
    const efCfg = o.efCfg || readExamFooterConfig();
    const endWord = String(efCfg.endText || 'HẾT').trim() || 'HẾT';
    if (efCfg.showEndMark !== false) {
      parts.push(docxPara(`—  ${endWord}  —`, {
        align: 'center', bold: true, size: 21, color: DOCX_THEME.navy,
        letterSpacing: 20, before: 280, after: 40, line: 240, keepLines: true,
        topBorder: { val: 'single', sz: 4, space: 8, color: DOCX_THEME.rule },
      }));
    }
    if (efCfg.showEndNote !== false && String(efCfg.endNote || '').trim()) {
      String(efCfg.endNote).replace(/\r\n/g, '\n').split('\n').map((l) => l.trim()).filter(Boolean).forEach((ln) => {
        parts.push(docxPara(ln, {
          align: 'center', italic: true, size: 19, color: DOCX_THEME.muted,
          before: 0, after: 28, line: 230, keepLines: true,
        }));
      });
    }
    const qrBytes = (o.qrBytes instanceof Uint8Array && o.qrBytes.length > 200) ? o.qrBytes : null;
    if (qrBytes && efCfg.showQr) {
      const qrPx = Math.min(130, Math.max(58, Number(efCfg.qrSize) || 82));
      const emu = Math.round(qrPx * 9525); // 1px @ 96dpi = 9525 EMU
      parts.push(`<w:p>
      <w:pPr><w:spacing w:before="140" w:after="40" w:line="240" w:lineRule="auto"/><w:jc w:val="center"/></w:pPr>
      <w:r>
        <w:drawing>
          <wp:inline distT="0" distB="0" distL="0" distR="0">
            <wp:extent cx="${emu}" cy="${emu}"/>
            <wp:effectExtent l="0" t="0" r="0" b="0"/>
            <wp:docPr id="101" name="ExamQR" descr="Mã QR"/>
            <wp:cNvGraphicFramePr><a:graphicFrameLocks noChangeAspect="1"/></wp:cNvGraphicFramePr>
            <a:graphic>
              <a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture">
                <pic:pic>
                  <pic:nvPicPr>
                    <pic:cNvPr id="101" name="qr.png"/>
                    <pic:cNvPicPr/>
                  </pic:nvPicPr>
                  <pic:blipFill>
                    <a:blip r:embed="rId3"/>
                    <a:stretch><a:fillRect/></a:stretch>
                  </pic:blipFill>
                  <pic:spPr>
                    <a:xfrm><a:off x="0" y="0"/><a:ext cx="${emu}" cy="${emu}"/></a:xfrm>
                    <a:prstGeom prst="rect"><a:avLst/></a:prstGeom>
                  </pic:spPr>
                </pic:pic>
              </a:graphicData>
            </a:graphic>
          </wp:inline>
        </w:drawing>
      </w:r>
    </w:p>`);
      const qrLbl = String(efCfg.qrLabel || '').trim();
      if (qrLbl) {
        parts.push(docxPara(qrLbl, {
          align: 'center', bold: true, size: 18, color: DOCX_THEME.muted,
          before: 0, after: 40, line: 220, keepLines: true,
        }));
      }
    }
    }

    const hasQrMedia = !!(o.qrBytes instanceof Uint8Array && o.qrBytes.length > 200 && (o.efCfg || readExamFooterConfig()).showQr && !o.solutionOnly);
    const drawNs = hasQrMedia
      ? ' xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture"'
      : '';
    const documentXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:m="http://schemas.openxmlformats.org/officeDocument/2006/math" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"${drawNs}>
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
  <Default Extension="xml" ContentType="application/xml"/>${hasQrMedia ? '\n  <Default Extension="png" ContentType="image/png"/>' : ''}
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
  <Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/footer" Target="footer1.xml"/>${hasQrMedia ? '\n  <Relationship Id="rId3" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="media/qr.png"/>' : ''}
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

    const zipParts = [
      { name: '[Content_Types].xml', data: contentTypesXml },
      { name: '_rels/.rels', data: rootRelsXml },
      { name: 'word/document.xml', data: documentXml },
      { name: 'word/styles.xml', data: stylesXml },
      { name: 'word/footer1.xml', data: footerXml },
      { name: 'word/_rels/document.xml.rels', data: docRelsXml },
    ];
    if (hasQrMedia) {
      zipParts.push({ name: 'word/media/qr.png', data: o.qrBytes });
    }
    return buildZipBlob(zipParts);
  }

  function readExamFooterConfig() {
    let ef = {
      showEndMark: true,
      endText: 'HẾT',
      showEndNote: true,
      endNote: '- Thí sinh không được sử dụng tài liệu.\n- Giám thị không giải thích gì thêm.',
      showQr: false,
      qrUrl: 'https://pokelabstudio.vercel.app/pokelabstudiothanks',
      qrLabel: '',
      qrSize: 82,
    };
    try {
      const saved = JSON.parse(localStorage.getItem('printpdf_exam_footer_v1') || '{}') || {};
      ef = Object.assign(ef, saved);
    } catch {}
    return ef;
  }

  async function fetchQrBytesForDocx(efCfg) {
    const ef = efCfg || readExamFooterConfig();
    const url = String(ef.qrUrl || '').trim();
    if (!ef.showQr || !url) return null;
    try {
      if (window.PokeQR && typeof window.PokeQR.toPngBytes === 'function') {
        const composed = await window.PokeQR.toPngBytes(url, { pixelSize: 400, color: '0F172A', accent: false });
        if (composed && composed.length > 200) return composed;
      }
      const qrApi = `https://api.qrserver.com/v1/create-qr-code/?size=320x320&ecc=H&margin=2&color=0F172A&bgcolor=FFFFFF&data=${encodeURIComponent(url)}`;
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), 4500);
      const resp = await fetch(qrApi, { signal: ctrl.signal });
      clearTimeout(timer);
      if (!resp.ok) return null;
      const ab = await resp.arrayBuffer();
      const bytes = new Uint8Array(ab);
      if (bytes.length > 200 && bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4E && bytes[3] === 0x47) {
        return bytes;
      }
      return null;
    } catch {
      return null;
    }
  }

  async function downloadDocx(probOrList, opts) {
    const list = Array.isArray(probOrList) ? probOrList : [probOrList || readCurrentProblemFromPage()];
    const efCfg = readExamFooterConfig();
    const qrBytes = (opts && opts.solutionOnly) ? null : await fetchQrBytesForDocx(efCfg);
    const blob = buildDocxBlob(list, Object.assign({}, opts, { efCfg, qrBytes }));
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
      p{margin:0 0 8px}
      table{width:100%;border-collapse:collapse;margin:8px 0 12px;table-layout:auto}
      th,td{border:1px solid #94A3B8;padding:7px 9px;vertical-align:middle;font-size:13px}
      th{background:#E0EAFA;color:#0F2957;font-weight:800;text-align:center;border-bottom:2px solid #1E3A8A}
      tbody tr:nth-child(even) td{background:#F8FAFC}
      .inl-code{font-family:'JetBrains Mono','Courier New',monospace;font-size:.9em;background:#F1F5F9;color:#0F2957;padding:1px 5px;border-radius:4px}
      .note-box{margin-top:12px;padding:8px 12px;border-left:4px solid #3B82F6;background:#F8FAFC;color:#334155;font-size:13px;break-inside:avoid}
      .sol-box{margin-top:18px;padding:12px 16px;border:1.5px solid #DDD6FE;border-left:5px solid #7C3AED;background:#FAF5FF;border-radius:10px}
      .sol-box h3{color:#5B21B6;border-bottom-color:#DDD6FE;margin-top:0}
      .sol-sec{break-inside:avoid}
      .sol-cap{font-size:12px;font-style:italic;color:#64748B;margin:6px 0 2px}
      .code-box{background:#0F172A;color:#E2E8F0;padding:10px 12px;border-radius:8px;overflow:auto;font-family:'JetBrains Mono','Courier New',monospace;font-size:12px;line-height:1.5;margin:6px 0;white-space:pre-wrap;word-break:break-word;break-inside:avoid}
      @media print{body{background:#fff;padding:0}.sheet{max-width:none;width:100%;box-shadow:none;padding:0;border-radius:0;zoom:1}.code-box{background:#F8FAFC;color:#0F172A;border:1px solid #CBD5E1}}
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
      p{margin:0 0 8px}
      table{width:100%;border-collapse:collapse;margin:8px 0 10px;table-layout:auto}
      th,td{border:1px solid #000;padding:6px 8px;vertical-align:middle;font-size:13px}
      th{background:#F1F5F9;text-align:center;font-weight:700}
      .inl-code{font-family:'Courier New',monospace;font-size:.92em}
      .note-box{margin-top:10px;padding:6px 10px;border-left:2px solid #000;font-style:italic;font-size:13px;break-inside:avoid}
      .sol-box{margin-top:16px;padding-top:10px;border-top:1.5px dashed #000}
      .sol-sec{break-inside:avoid}
      .sol-cap{font-size:12px;font-style:italic;margin:6px 0 2px}
      .code-box{border:1px solid #000;padding:8px 10px;font-family:'Courier New',monospace;font-size:12px;white-space:pre-wrap;word-break:break-word;margin:6px 0;break-inside:avoid}
      @media print{body{padding:0}.sheet{max-width:none;width:100%;padding:0}}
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
      const sz = Math.min(128, Math.max(54, Number(ef.qrSize) || 78));
      const qrCard = (hasQr && window.PokeQR && typeof window.PokeQR.renderHtml === 'function')
        ? window.PokeQR.renderHtml(String(ef.qrUrl).trim(), { size: sz, variant: 'print', alt: 'QR' })
        : (hasQr ? `<img class="ef-qr-img" src="https://api.qrserver.com/v1/create-qr-code/?size=280x280&ecc=H&margin=2&color=0F172A&bgcolor=FFFFFF&data=${encodeURIComponent(String(ef.qrUrl).trim())}" alt="QR" width="${sz}" height="${sz}">` : '');
      return `<div class="ef-end-block">` +
        (ef.showEndMark ? `<div class="ef-end-line"><span class="ef-end-word">${escHtml(String(ef.endText || 'HẾT').trim() || 'HẾT')}</span></div>` : '') +
        (ef.showEndNote && ef.endNote ? `<div class="ef-end-note">${escHtml(String(ef.endNote).trim())}</div>` : '') +
        (hasQr ? `<div><div class="ef-qr-wrap" style="--ef-qr-sz:${sz}px">${qrCard}${ef.qrLabel ? `<span class="ef-qr-lbl">${escHtml(String(ef.qrLabel).trim())}</span>` : ''}</div></div>` : '') +
        `</div>`;
    })();

    return `<!doctype html><html lang="vi"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${escHtml(docTitle)}${includeSol ? ' — Đáp án' : ''}</title>${fontHead}${katexHead}
<style>
  @page{size:A4 portrait;margin:14mm 14mm 16mm}
  *,*::before,*::after{box-sizing:border-box;-webkit-print-color-adjust:exact!important;print-color-adjust:exact!important}
  ${isColor ? colorCss : plainCss}
  .c{text-align:center}.mono{font-family:'Courier New',monospace}.ind{text-indent:1.5em;text-align:justify;margin:0 0 8px}
  pre{margin:0;font-family:'Courier New',monospace;white-space:pre-wrap;word-break:break-word;font-size:12.5px}
  ul{margin:4px 0 8px 1.4em;padding:0}li{margin-bottom:3px;font-size:13.5px}
  thead{display:table-header-group}
  tr{break-inside:avoid;page-break-inside:avoid}
  h1,h2,h3,h4{break-after:avoid;page-break-after:avoid}
  img{max-width:100%;height:auto}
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
  .pk-qr-card{--qr-sz:78px;position:relative;display:inline-flex;align-items:center;justify-content:center;width:calc(var(--qr-sz) + 14px);height:calc(var(--qr-sz) + 14px);padding:7px;border-radius:10px;border:1.25px solid #334155;background:#fff!important;box-sizing:border-box;flex-shrink:0}
  .pk-qr-img{display:block;width:var(--qr-sz)!important;height:var(--qr-sz)!important;border-radius:4px;object-fit:contain;image-rendering:pixelated}
  .pk-qr-shield{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);width:calc(var(--qr-sz) * 0.27);height:calc(var(--qr-sz) * 0.27);min-width:18px;min-height:18px;max-width:44px;max-height:44px;border-radius:26%;background:#fff!important;border:1.4px solid #0F172A;padding:2px;box-sizing:border-box;display:flex;align-items:center;justify-content:center;pointer-events:none}
  .pk-qr-logo{display:block!important;width:100%!important;height:100%!important;object-fit:contain!important;border-radius:20%}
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

  function assignUniqueExportCodes(entries) {
    // Count how many distinct folders (or duplicate entries) share each raw problem code
    const codeFolders = new Map();
    const codeCounts = new Map();
    entries.forEach((e) => {
      const raw = safeSlug(e.rawCode || (e.prob && e.prob.code), `BAI${(e.pi || 0) + 1}`).toUpperCase();
      e._rawCode = raw;
      if (!codeFolders.has(raw)) codeFolders.set(raw, new Set());
      codeFolders.get(raw).add(e.fi);
      codeCounts.set(raw, (codeCounts.get(raw) || 0) + 1);
    });
    const used = new Set();
    return entries.map((e) => {
      const raw = e._rawCode;
      const collide = codeFolders.get(raw).size > 1 || codeCounts.get(raw) > 1;
      const fNum = String((e.fi || 0) + 1).padStart(2, '0');
      let exp = collide ? `${fNum}_${raw}` : raw;
      if (used.has(exp)) {
        exp = `${fNum}_${String((e.pi || 0) + 1).padStart(2, '0')}_${raw}`;
      }
      used.add(exp);
      return Object.assign({}, e, { exportCode: exp, collided: collide });
    });
  }

  function buildPackagePrefix(assigned) {
    if (!assigned || !assigned.length) return 'POKELAB_DE';
    const codes = assigned.map((e) => e.exportCode);
    if (codes.length === 1) return codes[0];
    if (codes.length <= 3) return codes.join('_');
    return `${codes.slice(0, 3).join('_')}_${codes.length}BAI`;
  }

  // ---------- Full Contest Package (.zip) — EVERYTHING Bundled! ----------
  function buildContestPackageFiles(opts) {
    const o = opts || {};
    const bundle = o.customBundle
      ? o.customBundle
      : o.problem
        ? {
            scope: 'custom',
            slug: safeSlug(o.code || o.problem.code, 'PROB').toUpperCase(),
            title: o.problem.title || o.problem.code,
            examMeta: o.examMeta || {},
            problems: [Object.assign({}, readCurrentProblemFromPage(), o.problem)],
            importJson: null,
          }
        : readExportScope(o.scope || 'folder');

    const rawProbs = bundle.problems.length ? bundle.problems : [readCurrentProblemFromPage()];
    // Guarantee every problem inside the ZIP gets a strictly unique folder code (no duplicate file paths ever)
    const seenPkgCodes = new Set();
    const probs = rawProbs.map((p, idx) => {
      const base = safeSlug(p && p.code, `BAI${idx + 1}`).toUpperCase();
      let uniq = base;
      let n = 2;
      while (seenPkgCodes.has(uniq)) {
        uniq = `${base}_${String(n++).padStart(2, '0')}`;
      }
      seenPkgCodes.add(uniq);
      return uniq === base && p && p.code === uniq ? p : Object.assign({}, p, { code: uniq });
    });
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
    const docOptsBase = { examMeta: bundle.examMeta, docTitle: bundle.title, pageBreakEach, efCfg: o.efCfg, qrBytes: o.qrBytes };
    const useChk = Boolean(o.useChecker || (window.PokeChecker && window.PokeChecker.loadState().enabled));

    // Global combined DOCX (only when multi-problem; single problem already gets its own inside [CODE]/01_De_Thi/)
    if (incDocx && probs.length > 1) {
      const docxMain = buildDocxBlob(probs, Object.assign({}, docOptsBase, { includeSolution: false }));
      files.push({ name: `${pkgSlug}/00_Tong_Hop/${filePrefix}.docx`, data: docxMain });
      if (incSol) {
        const docxEd = buildDocxBlob(probs, Object.assign({}, docOptsBase, { solutionOnly: true }));
        files.push({ name: `${pkgSlug}/00_Tong_Hop/${filePrefix}_editorial.docx`, data: docxEd });
      }
    }

    // Per-problem dedicated folder: [PKG_SLUG]/[CODE]/
    probs.forEach((p, idx) => {
      const code = safeSlug(p.code, `BAI${idx + 1}`).toUpperCase();
      const pRoot = `${pkgSlug}/${code}`;
      const tl = o.timeLimit || parseTimeSec(p.timeLimit);
      const ml = o.memLimit || parseMemMb(p.memLimit);
      const pHasEd = Array.isArray(p.solutionSections) && p.solutionSections.length > 0;

      // 1. Per-problem README.md
      files.push({
        name: `${pRoot}/README.md`,
        data: [
          `# \`${code}\` — ${p.title || code}`,
          '',
          `| Thông số | Giá trị |`,
          `| :--- | :--- |`,
          `| **Mã bài** | \`${code}\` |`,
          `| **Tệp dữ liệu** | \`${code}.INP\` / \`${code}.OUT\` |`,
          `| **Giới hạn thời gian** | ${tl}s |`,
          `| **Giới hạn bộ nhớ** | ${ml} MB |`,
          `| **Test mẫu** | ${(p.samples || []).length} cặp |`,
          `| **Subtask** | ${(p.subtasks || []).length} mức |`,
          `| **Lời giải** | ${pHasEd ? 'Có kèm lời giải' : 'Chưa có'} |`,
          '',
          '## Cấu trúc thư mục bài này',
          '',
          '```text',
          `${code}/`,
          '├── README.md',
          ...(incJson && p.rawState ? [`├── ${code}_import.json`] : []),
          ...(incDocx ? ['├── 01_De_Thi/  (PDF màu, PDF thuần, DOCX & editorial nếu có)'] : []),
          ...(incJudge || incSamples ? ['├── 02_Test_Va_Cham/'] : []),
          ...(incCode ? ['└── 03_Code/'] : []),
          '```',
        ].join('\n') + '\n',
      });

      // 2. Per-problem importable JSON (v2)
      if (incJson && p.rawState) {
        files.push({
          name: `${pRoot}/${code}_import.json`,
          data: JSON.stringify({
            version: 2,
            folders: [{
              name: p.title || code,
              color: '#1E3A8A',
              activeProblemIdx: 0,
              examMeta: bundle.examMeta || {},
              problems: [{ name: p.title || code, state: p.rawState }],
            }],
          }, null, 2) + '\n',
        });
      }

      // 3. Per-problem 01_De_Thi/ (DOCX)
      if (incDocx) {
        const pDocOpts = { examMeta: bundle.examMeta, docTitle: p.title || code, pageBreakEach: false, efCfg: o.efCfg, qrBytes: o.qrBytes };
        files.push({ name: `${pRoot}/01_De_Thi/${code}.docx`, data: buildDocxBlob([p], Object.assign({}, pDocOpts, { includeSolution: false })) });
        if (pHasEd && o.includeSolution !== false) {
          files.push({ name: `${pRoot}/01_De_Thi/${code}_editorial.docx`, data: buildDocxBlob([p], Object.assign({}, pDocOpts, { solutionOnly: true })) });
        }
      }

      // 4. Per-problem 02_Test_Va_Cham/ (Judge configs + Samples + Generated tests)
      if (incJudge) {
        files.push({
          name: `${pRoot}/02_Test_Va_Cham/problem.yaml`,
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
          name: `${pRoot}/02_Test_Va_Cham/config.ini`,
          data: `[Settings]\nTimeLimit=${tl}\nMemoryLimit=${ml}\nInputFile=${code}.INP\nOutputFile=${code}.OUT\nChecker=${useChk ? 'checker.exe' : 'ncmp'}\nUseStandardIO=0\n`,
        });
        files.push({
          name: `${pRoot}/02_Test_Va_Cham/domjudge.ini`,
          data: `probid=${code}\nname='${String(p.title || code).replace(/'/g, '')}'\ntimelimit=${tl}\nmemlimit=${ml}\n${useChk ? 'special_run=checker\n' : ''}`,
        });
      }

      if (incSamples) {
        (p.samples || []).forEach((t, i) => {
          const n = String(i + 1).padStart(2, '0');
          files.push({ name: `${pRoot}/02_Test_Va_Cham/samples/sample${n}.inp`, data: (t.input || '') + '\n' });
          files.push({ name: `${pRoot}/02_Test_Va_Cham/samples/sample${n}.out`, data: (t.output || '') + '\n' });
        });
      }

      if (probs.length === 1 && Array.isArray(o.tests) && o.tests.length) {
        o.tests.forEach((t, i) => {
          const idxStr = String(i + 1).padStart(3, '0');
          files.push({ name: `${pRoot}/02_Test_Va_Cham/tests/TEST${idxStr}/${code}.INP`, data: t.input || '' });
          if (t.output != null) files.push({ name: `${pRoot}/02_Test_Va_Cham/tests/TEST${idxStr}/${code}.OUT`, data: t.output });
        });
      }

      // 5. Per-problem 03_Code/
      if (incCode) {
        if (probs.length === 1 && o.solutionCode && o.solutionCode.trim()) {
          const ext = o.solutionLang === 'py' ? 'py' : o.solutionLang === 'js' ? 'js' : 'cpp';
          files.push({ name: `${pRoot}/03_Code/solve.${ext}`, data: o.solutionCode });
        } else if (p.solutionCode && p.solutionCode.trim()) {
          const ext = p.solutionLang === 'py' ? 'py' : p.solutionLang === 'js' ? 'js' : p.solutionLang === 'pas' ? 'pas' : 'cpp';
          files.push({ name: `${pRoot}/03_Code/solve.${ext}`, data: p.solutionCode });
        }
        if (probs.length === 1 && o.genPy && o.genPy.trim()) {
          files.push({ name: `${pRoot}/03_Code/gen.py`, data: o.genPy });
        }
      }
    });

    if (incJudge) {
      files.push({
        name: `${pkgSlug}/00_Tong_Hop/checklist.txt`,
        data: [
          `CHECKLIST KIỂM TRA GÓI ĐỀ THI — ${pkgSlug}`,
          `Số bài: ${probs.length}`,
          ...probs.map((p, i) => `[ ] Bài ${i + 1} (${p.code}): ${p.title} | TL ${parseTimeSec(p.timeLimit)}s | ML ${parseMemMb(p.memLimit)}MB | ${p.samples.length} sample | ${p.subtasks.length} subtask | Lời giải: ${p.hasSolution ? 'CÓ' : 'CHƯA'}`),
          '',
          '[ ] Đã chạy Stress Test kiểm tra code chuẩn ↔ code trâu',
          '[ ] Đã kiểm tra output mẫu trong đề trùng khớp code giải',
          '[ ] Đã in thử bản PDF (thuần đen trắng & bản màu) kiểm tra công thức toán',
        ].join('\n') + '\n',
      });
    }

    // Global Thank-You Letter (Markdown — renders beautifully inside Archive Inspector!)
    files.push({
      name: `${pkgSlug}/THANK_YOU.md`,
      data: [
        `# Lời cảm ơn từ PokéLab Studio`,
        '',
        `> Chân thành cảm ơn quý thầy cô, ban ra đề và các bạn học sinh đã tin tưởng sử dụng **[PokéLab Studio](https://pokelabstudio.vercel.app)** để biên soạn gói bài thi **\`${pkgSlug}\`**!`,
        '',
        '## Sứ mệnh của chúng tôi',
        '',
        'PokéLab Studio được xây dựng hoàn toàn miễn phí với mong muốn giúp cộng đồng Tin học & bồi dưỡng học sinh giỏi tiết kiệm thời gian **soạn đề, chuẩn hóa công thức LaTeX, sinh bộ test, đối chiếu Stress Test** và **đóng gói chuyên nghiệp** chỉ trong vài phút.',
        '',
        '## Đội ngũ phát triển',
        '',
        '| Thành viên | Vai trò |',
        '| :--- | :--- |',
        '| **Ceo_Dragonite** | Thiết kế hệ thống, kiến trúc & phát triển sản phẩm |',
        '| **Ceoworldmaster** | Ý tưởng, kiểm thử thuật toán & phát triển cộng đồng |',
        '',
        '## Đồng hành & Liên kết',
        '',
        '- Trang chủ soạn đề: [https://pokelabstudio.vercel.app](https://pokelabstudio.vercel.app)',
        '- Trang tri ân cộng đồng: [https://pokelabstudio.vercel.app/pokelabstudiothanks](https://pokelabstudio.vercel.app/pokelabstudiothanks)',
        '- Cẩm nang & hướng dẫn: [https://pokelabstudio.vercel.app/huong-dan](https://pokelabstudio.vercel.app/huong-dan)',
        '',
        '---',
        '',
        '*Chúc kỳ thi diễn ra thành công tốt đẹp và thật nhiều cảm hứng! — **PokéLab Studio Team***',
      ].join('\n') + '\n',
    });

    // Global importable JSON (version 2) at package root
    if (incJson && bundle.importJson) {
      files.push({
        name: `${pkgSlug}/${filePrefix}_import.json`,
        data: JSON.stringify(bundle.importJson, null, 2) + '\n',
      });
    }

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

  // Convert nested Blobs (like .docx) into Uint8Array & deduplicate paths before building final outer ZIP
  async function resolveFilesForZip(files) {
    const out = [];
    const seenIdx = new Map();
    for (const f of files) {
      if (!f || !f.name) continue;
      const cleanName = String(f.name).replace(/\\/g, '/').replace(/^\/+/, '');
      const key = cleanName.toLowerCase();
      let data = f.data;
      if (typeof Blob !== 'undefined' && data instanceof Blob) {
        const ab = await data.arrayBuffer();
        data = new Uint8Array(ab);
      }
      const entry = { name: cleanName, data };
      if (seenIdx.has(key)) {
        const prevIdx = seenIdx.get(key);
        // Keep the non-empty / latest version so ZIP never contains duplicate paths
        if (byteLenOf(data) > 0 || byteLenOf(out[prevIdx].data) === 0) {
          out[prevIdx] = entry;
        }
      } else {
        seenIdx.set(key, out.length);
        out.push(entry);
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

  // Compact corner progress card for background ZIP packaging (Light & Dark aware)
  let zipToastEl = null, zipToastTimer = null, zipLastPct = 0, zipLastPkg = '';
  function ensureZipToastCss() {
    if (document.getElementById('pkZipToastCss')) return;
    const s = document.createElement('style');
    s.id = 'pkZipToastCss';
    s.textContent = `
      @keyframes pkztIn{from{opacity:0;transform:translateY(10px) scale(.97)}to{opacity:1;transform:translateY(0) scale(1)}}
      #pkZipToast{position:fixed;right:18px;bottom:18px;z-index:99999;width:min(330px,calc(100vw - 28px));padding:11px 13px;border-radius:12px;background:#FFFFFF;color:#202631;border:1px solid #D1D5DB;box-shadow:0 18px 42px -14px rgba(15,23,42,.28),0 2px 6px rgba(15,23,42,.08);font-family:'Be Vietnam Pro',system-ui,sans-serif;animation:pkztIn .18s cubic-bezier(.23,1,.32,1);display:flex;flex-direction:column;gap:7px}
      html[data-theme="dark"] #pkZipToast{background:#0F172A;color:#F1F5F9;border-color:rgba(148,163,184,.3);box-shadow:0 22px 50px -14px rgba(0,0,0,.78)}
      #pkZipToast.is-ok{border-color:#10B981}
      #pkZipToast.is-err{border-color:#EF4444}
      .pkzt-top{display:flex;align-items:center;gap:8px}
      .pkzt-ico{width:22px;height:22px;border-radius:7px;display:grid;place-items:center;background:#EFF6FF;color:#1E3A8A;font-size:11.5px;flex-shrink:0}
      html[data-theme="dark"] .pkzt-ico{background:rgba(59,130,246,.18);color:#93C5FD}
      #pkZipToast.is-ok .pkzt-ico{background:#ECFDF5;color:#059669}
      #pkZipToast.is-err .pkzt-ico{background:#FEF2F2;color:#DC2626}
      .pkzt-head{flex:1;min-width:0}
      .pkzt-title{font-size:12px;font-weight:700;color:inherit;display:flex;align-items:center;justify-content:space-between;gap:6px;line-height:1.25}
      .pkzt-pct{font-family:'JetBrains Mono',monospace;font-size:11px;font-weight:700;color:#1E3A8A;font-variant-numeric:tabular-nums}
      html[data-theme="dark"] .pkzt-pct{color:#93C5FD}
      #pkZipToast.is-ok .pkzt-pct{color:#059669}
      #pkZipToast.is-err .pkzt-pct{color:#DC2626}
      .pkzt-msg{font-size:11.2px;color:#5B6472;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;margin-top:1px}
      html[data-theme="dark"] .pkzt-msg{color:#94A3B8}
      .pkzt-x{width:20px;height:20px;border:0;background:transparent;color:#6B7280;border-radius:5px;cursor:pointer;display:grid;place-items:center;font-size:11px;flex-shrink:0}
      .pkzt-x:hover{background:#F1F5F9;color:#0F172A}
      html[data-theme="dark"] .pkzt-x:hover{background:rgba(255,255,255,.08);color:#F8FAFC}
      .pkzt-track{height:5px;border-radius:99px;background:#E5E7EB;overflow:hidden}
      html[data-theme="dark"] .pkzt-track{background:rgba(148,163,184,.22)}
      .pkzt-fill{height:100%;border-radius:99px;background:linear-gradient(90deg,#1E3A8A,#2563EB);transition:width .24s cubic-bezier(.23,1,.32,1)}
      #pkZipToast.is-ok .pkzt-fill{background:#10B981}
      #pkZipToast.is-err .pkzt-fill{background:#EF4444}
    `;
    document.head.appendChild(s);
  }
  function inferZipPct(msg, state) {
    if (state === 'ok') return 100;
    const m = String(msg || '');
    const pdfM = m.match(/Tạo PDF\s+(\d+)\s*\/\s*(\d+)/i);
    if (pdfM) {
      const cur = Number(pdfM[1]) || 1;
      const tot = Math.max(1, Number(pdfM[2]) || 1);
      return Math.round(24 + ((cur - 0.35) / tot) * 50);
    }
    if (/QR|cấu hình/i.test(m)) return 10;
    if (/cấu trúc|DOCX|chuẩn bị/i.test(m)) return 18;
    if (/cầu nối|in chính xác|bridge/i.test(m)) return 22;
    if (/Dịch\s+/i.test(m)) return 80;
    if (/checker/i.test(m)) return 86;
    if (/README\.md|nén gói/i.test(m)) return 94;
    return Math.min(92, Math.max(zipLastPct + 4, 12));
  }
  function showZipToast(msg, state, meta) {
    ensureZipToastCss();
    if (meta && meta.pkgName) zipLastPkg = String(meta.pkgName);
    if (state === 'run') {
      const rawPct = meta && typeof meta.pct === 'number' ? meta.pct : inferZipPct(msg, state);
      zipLastPct = Math.max(meta && meta.reset ? 0 : zipLastPct, Math.min(98, Math.round(rawPct)));
    } else if (state === 'ok') {
      zipLastPct = 100;
    }
    if (!zipToastEl || !zipToastEl.parentElement) {
      zipToastEl = document.createElement('div');
      zipToastEl.id = 'pkZipToast';
      zipToastEl.setAttribute('role', 'status');
      zipToastEl.setAttribute('aria-live', 'polite');
      zipToastEl.innerHTML = `
        <div class="pkzt-top">
          <div class="pkzt-ico" data-el="ico"></div>
          <div class="pkzt-head">
            <div class="pkzt-title">
              <span data-el="title"></span>
              <span class="pkzt-pct" data-el="pct"></span>
            </div>
            <div class="pkzt-msg" data-el="msg"></div>
          </div>
          <button type="button" class="pkzt-x" data-el="x" title="Ẩn thông báo" aria-label="Ẩn">✕</button>
        </div>
        <div class="pkzt-track"><div class="pkzt-fill" data-el="fill"></div></div>
      `;
      zipToastEl.querySelector('[data-el="x"]').onclick = () => {
        clearTimeout(zipToastTimer);
        if (zipToastEl) { zipToastEl.remove(); zipToastEl = null; }
      };
      document.body.appendChild(zipToastEl);
    }
    clearTimeout(zipToastTimer);
    zipToastEl.classList.toggle('is-ok', state === 'ok');
    zipToastEl.classList.toggle('is-err', state === 'err');
    const ico = state === 'ok'
      ? '<i class="fa-solid fa-circle-check"></i>'
      : state === 'err'
        ? '<i class="fa-solid fa-circle-exclamation"></i>'
        : '<i class="fa-solid fa-spinner fa-spin"></i>';
    const titleTxt = state === 'ok'
      ? 'Đã xuất gói .ZIP'
      : state === 'err'
        ? 'Lỗi đóng gói .ZIP'
        : (zipLastPkg ? `Đang xuất ${zipLastPkg}` : 'Đang xuất gói .ZIP');
    zipToastEl.querySelector('[data-el="ico"]').innerHTML = ico;
    zipToastEl.querySelector('[data-el="title"]').textContent = titleTxt;
    zipToastEl.querySelector('[data-el="pct"]').textContent = state === 'err' ? '!' : `${zipLastPct}%`;
    zipToastEl.querySelector('[data-el="msg"]').textContent = msg;
    zipToastEl.querySelector('[data-el="msg"]').title = msg;
    zipToastEl.querySelector('[data-el="fill"]').style.width = `${state === 'err' ? 100 : zipLastPct}%`;
    if (state === 'ok' || state === 'err') {
      zipToastTimer = setTimeout(() => { if (zipToastEl) { zipToastEl.remove(); zipToastEl = null; } }, state === 'ok' ? 4200 : 6500);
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
    const onProg = (msg, pct, reset) => {
      if (typeof o.onProgress === 'function') o.onProgress(msg, pct);
      if (autoToast) showZipToast(msg, 'run', { pct, reset, pkgName: o.pkgName || o.code });
    };
    onProg('Đang tải QR & cấu hình tài liệu…', 8, true);
    const apiBase = String(window.AI_STUDIO_API_BASE || window.__API_BASE__ || '').trim().replace(/\/+$/, '');
    const efCfgForDocx = readExamFooterConfig();
    const qrBytesForDocx = await fetchQrBytesForDocx(efCfgForDocx);
    onProg('Đang đóng gói cấu trúc thư mục & DOCX…', 18);
    const { code, filePrefix, probs, files, problemCount, hasAnySol, hasEditorial } = buildContestPackageFiles(
      Object.assign({}, o, { efCfg: efCfgForDocx, qrBytes: qrBytesForDocx })
    );
    // Smart-pull generated test bundles from shared IndexedDB (`pokelab_test_cache`) created in /sinhtest-studio!
    if (window.PokeTestRelay && typeof window.PokeTestRelay.listLocalTestBundles === 'function') {
      const allBundles = await window.PokeTestRelay.listLocalTestBundles().catch(() => []);
      if (allBundles.length) {
        const byKey = new Map(allBundles.map((b) => [b.key, b]));
        const bindings = (o.customBundle && o.customBundle.testBindings) || {};
        const selectedRefs = (o.customBundle && Array.isArray(o.customBundle.selectedRefs)) ? o.customBundle.selectedRefs : null;
        const existingSet = new Set(files.map((f) => f.name));
        for (let pi = 0; pi < probs.length; pi++) {
          const pr = probs[pi];
          const pCode = safeSlug(pr.code, `BAI${pi + 1}`).toUpperCase();
          const hasTestsAlready = Array.from(existingSet).some((n) => n.startsWith(`${code}/${pCode}/02_Test_Va_Cham/tests/`));
          if (hasTestsAlready) continue;
          const ref = selectedRefs && selectedRefs[pi];
          const bindKey = ref ? `${ref.fi}:${ref.pi}` : '';
          let cached = null;
          if (bindKey && Object.prototype.hasOwnProperty.call(bindings, bindKey)) {
            const chosen = bindings[bindKey];
            cached = chosen === '__none__' ? null : (byKey.get(chosen) || null);
          } else if (typeof window.PokeTestRelay.findBestTestBundle === 'function') {
            const hit = window.PokeTestRelay.findBestTestBundle(allBundles, {
              fi: ref ? ref.fi : undefined,
              pi: ref ? ref.pi : undefined,
              folderName: pr._folderName || '',
              rawCode: String(pCode).replace(/^\d+_/, ''),
              code: pCode,
              title: pr.title || '',
            });
            cached = hit ? hit.bundle : null;
          }
          if (cached && Array.isArray(cached.tests) && cached.tests.length) {
            onProg(`Đang ghép ${cached.tests.length} test (${cached.problemCode}) → ${pCode}…`, 20);
            cached.tests.forEach((t, ti) => {
              const idxStr = String(ti + 1).padStart(3, '0');
              const inpPath = `${code}/${pCode}/02_Test_Va_Cham/tests/TEST${idxStr}/${pCode}.INP`;
              if (!existingSet.has(inpPath)) { existingSet.add(inpPath); files.push({ name: inpPath, data: t.input || '' }); }
              if (t.output != null) {
                const outPath = `${code}/${pCode}/02_Test_Va_Cham/tests/TEST${idxStr}/${pCode}.OUT`;
                if (!existingSet.has(outPath)) { existingSet.add(outPath); files.push({ name: outPath, data: t.output }); }
              }
            });
            if (cached.solutionCode && String(cached.solutionCode).trim()) {
              const ext = cached.solutionLang === 'py' ? 'py' : cached.solutionLang === 'js' ? 'js' : 'cpp';
              const sp = `${code}/${pCode}/03_Code/solve.${ext}`;
              if (!existingSet.has(sp)) { existingSet.add(sp); files.push({ name: sp, data: cached.solutionCode }); }
            }
            if (cached.genPy && String(cached.genPy).trim()) {
              const gp = `${code}/${pCode}/03_Code/gen.py`;
              if (!existingSet.has(gp)) { existingSet.add(gp); files.push({ name: gp, data: cached.genPy }); }
            }
            if (Array.isArray(cached.extraCodeFiles)) {
              cached.extraCodeFiles.forEach((ef) => {
                const bn = String(ef && ef.path || '').replace(/^source\//, '');
                if (!bn) return;
                const ep = `${code}/${pCode}/03_Code/${bn}`;
                if (!existingSet.has(ep) && ef.content) { existingSet.add(ep); files.push({ name: ep, data: ef.content }); }
              });
            }
          }
        }
      }
    }
    const incColor = o.includeColor !== false;
    const incPlain = o.includePlain !== false;
    const incSol = o.includeSolution !== false && hasEditorial;
    const scope = o.scope || 'folder';
    const pageBreakEach = o.pageBreakEach !== false;

    const pfx = filePrefix || code;
    const pdfFolder = probs.length > 1 ? `${code}/00_Tong_Hop` : `${code}/${safeSlug(probs[0].code, 'PROB').toUpperCase()}/01_De_Thi`;
    const customItems = (o.customBundle && Array.isArray(o.customBundle.selectedRefs) && o.customBundle.selectedRefs.length)
      ? o.customBundle.selectedRefs
      : null;

    const { bridge: exactBridge, cleanup: cleanupBridge } = await acquireExactPrintBridge(onProg);

    // Derive exact { fi, pi } references from the live bridge when not using Scope Picker's customRefs
    let allBridgeItems = customItems;
    if (!allBridgeItems && exactBridge && typeof exactBridge.getExportBundle === 'function') {
      try {
        const br = exactBridge.getExportBundle();
        if (br && Array.isArray(br.folders) && br.folders.length) {
          if (scope === 'current') {
            allBridgeItems = [{ fi: br.activeFolderIdx || 0, pi: br.activeProblemIdx || 0 }];
          } else if (scope === 'all') {
            allBridgeItems = [];
            br.folders.forEach((f, fi) => (f.problems || []).forEach((_, pi) => allBridgeItems.push({ fi, pi })));
          } else {
            const af = br.activeFolderIdx || 0;
            allBridgeItems = (br.folders[af]?.problems || []).map((_, pi) => ({ fi: af, pi }));
          }
        }
      } catch {}
    }

    const pdfJobs = [];
    // 1. Global combined PDFs (uses 100% REAL web Color & Plain CSS + Cover + Overview + Story!)
    if (incColor) pdfJobs.push({ mode: 'color', includeSolutions: false, solutionsOnly: false, targetProbs: null, exactItems: allBridgeItems, skipFront: false, pdfPath: `${pdfFolder}/${pfx}_color.pdf`, label: `${pfx}_color.pdf` });
    if (incPlain) pdfJobs.push({ mode: 'plain', includeSolutions: false, solutionsOnly: false, targetProbs: null, exactItems: allBridgeItems, skipFront: false, pdfPath: `${pdfFolder}/${pfx}_raw.pdf`, label: `${pfx}_raw.pdf` });
    if (incSol) pdfJobs.push({ mode: 'color', includeSolutions: true, solutionsOnly: true, targetProbs: null, exactItems: allBridgeItems, skipFront: true, pdfPath: `${pdfFolder}/${pfx}_editorial.pdf`, label: `${pfx}_editorial.pdf` });

    // 2. Per-problem individual PDFs inside EVERY problem's own [CODE]/01_De_Thi/ folder when multi-problem
    if (probs.length > 1 && o.includePerProblemPdf !== false) {
      probs.forEach((pr, pi) => {
        const pCode = safeSlug(pr.code, `BAI${pi + 1}`).toUpperCase();
        const pDir = `${code}/${pCode}/01_De_Thi`;
        const pHasEd = Array.isArray(pr.solutionSections) && pr.solutionSections.length > 0;
        const singleRef = (allBridgeItems && allBridgeItems[pi]) ? [allBridgeItems[pi]] : null;
        if (incColor) pdfJobs.push({ mode: 'color', includeSolutions: false, solutionsOnly: false, targetProbs: [pr], exactItems: singleRef, skipFront: true, title: pr.title || pCode, pdfPath: `${pDir}/${pCode}_color.pdf`, label: `${pCode}/${pCode}_color.pdf` });
        if (incPlain) pdfJobs.push({ mode: 'plain', includeSolutions: false, solutionsOnly: false, targetProbs: [pr], exactItems: singleRef, skipFront: true, title: pr.title || pCode, pdfPath: `${pDir}/${pCode}_raw.pdf`, label: `${pCode}/${pCode}_raw.pdf` });
        if (o.includeSolution !== false && pHasEd) {
          pdfJobs.push({ mode: 'color', includeSolutions: true, solutionsOnly: true, targetProbs: [pr], exactItems: singleRef, skipFront: true, title: pr.title || pCode, pdfPath: `${pDir}/${pCode}_editorial.pdf`, label: `${pCode}/${pCode}_editorial.pdf` });
        }
      });
    }

    const pdfErrors = [];
    let pdfCount = 0;
    try {
      const baseExamMeta = o.examMeta || (o.customBundle ? o.customBundle.examMeta : (readExportScope(scope).examMeta || {}));
      for (let i = 0; i < pdfJobs.length; i++) {
        const job = pdfJobs[i];
        onProg(`Tạo PDF ${i + 1}/${pdfJobs.length}: ${job.label}…`);
        let htmlToPrint = '';
        if (exactBridge && (!job.targetProbs || (job.exactItems && job.exactItems.length))) {
          try {
            htmlToPrint = await exactBridge.buildExactPrintHtml({
              mode: job.mode,
              includeSolutions: job.includeSolutions,
              solutionsOnly: job.solutionsOnly,
              scope,
              items: job.exactItems && job.exactItems.length ? job.exactItems : undefined,
              skipFront: Boolean(job.skipFront),
              pageBreakEach: job.targetProbs ? false : pageBreakEach,
              title: job.title || o.pkgName || code,
            }) || '';
          } catch {}
        }
        if (!htmlToPrint) {
          const runProbs = job.targetProbs || probs;
          const runHasEd = runProbs.some((pr) => Array.isArray(pr.solutionSections) && pr.solutionSections.length > 0);
          if (!job.solutionsOnly || runHasEd) {
            htmlToPrint = renderEditionHtml(runProbs, {
              examMeta: baseExamMeta,
              docTitle: job.title || o.pkgName || code,
              pageBreakEach: job.targetProbs ? false : pageBreakEach,
              theme: job.mode,
              includeSolution: Boolean(job.includeSolutions || job.solutionsOnly),
            });
          }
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
        name: `${pdfFolder}/PDF_NOTE.txt`,
        data: `Một số file PDF không tạo tự động được:\n- ${pdfErrors.join('\n- ')}\n`,
      });
    }

    // 3. Ensure ALL 3 languages (gen.py/cpp/js + solve.cpp/py/js + checker) in <CODE>/03_Code/!
    const existingNames = new Set(files.map((f) => f.name));
    const pushIfMissing = (path, content) => {
      if (!content || !String(content).trim() || existingNames.has(path)) return;
      existingNames.add(path);
      files.push({ name: path, data: String(content).endsWith('\n') ? String(content) : String(content) + '\n' });
    };

    if (Array.isArray(o.extraCodeFiles) && o.extraCodeFiles.length) {
      const targetCode = safeSlug(probs[0].code, 'PROB').toUpperCase();
      o.extraCodeFiles.forEach((ef) => {
        const baseName = String(ef.path || '').replace(/^source\//, '');
        if (baseName) pushIfMissing(`${code}/${targetCode}/03_Code/${baseName}`, ef.content);
      });
    }

    // Auto-fill missing solve.{cpp,py,js} & gen.{py,cpp,js} via AI inside each problem's own 03_Code/ folder
    for (const prob of probs) {
      const pCode = safeSlug(prob.code, 'PROB').toUpperCase();
      const folder = `${code}/${pCode}/03_Code`;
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

    // Checker files in [CODE]/03_Code/checker.{cpp,py,js}
    const useChecker = Boolean(o.useChecker || (window.PokeChecker && window.PokeChecker.loadState().enabled));
    if (useChecker && window.PokeChecker) {
      for (const prob of probs) {
        const pCode = safeSlug(prob.code, 'PROB').toUpperCase();
        if (existingNames.has(`${code}/${pCode}/03_Code/checker.cpp`)) continue;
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
          ['cpp', 'py', 'js'].forEach((l) => pushIfMissing(`${code}/${pCode}/03_Code/checker.${l}`, chkRes.code[l]));
        } catch (err) {
          pushIfMissing(`${code}/${pCode}/03_Code/CHECKER_NOTE.txt`, `Chưa tự sinh được checker: ${err.message || err}\n`);
        }
      }
    }

    onProg('Đang tạo README.md & nén gói .ZIP…', 94);
    // Build accurate Markdown README.md reflecting the EXACT files actually present in this package!
    const preResolved = await resolveFilesForZip(files);
    const readmeLow = `${code}/readme.md`.toLowerCase();
    const readmeTxtLow = `${code}/readme.txt`.toLowerCase();
    const readmeIdx = preResolved.findIndex((f) => {
      const nl = String(f.name || '').toLowerCase();
      return nl === readmeLow || nl === readmeTxtLow;
    });
    if (readmeIdx >= 0) preResolved.splice(readmeIdx, 1);

    const names = preResolved.map((f) => f.name);
    const relOf = (n) => n.startsWith(`${code}/`) ? n.slice(code.length + 1) : n;
    const relNames = names.map(relOf);
    const rootExtras = relNames.filter((r) => !r.includes('/') && !/^readme\.(md|txt)$/i.test(r));
    const tongHopFiles = relNames.filter((r) => r.startsWith('00_Tong_Hop/'));
    const topFolders = Array.from(new Set(
      relNames
        .filter((r) => r.includes('/'))
        .map((r) => r.split('/')[0])
        .filter((f) => f !== '00_Tong_Hop'),
    ));
    const hasChkAny = relNames.some((r) => /\/03_Code\/checker\.(cpp|py|js)$/i.test(`/${r}`));
    const hasEd = relNames.some((r) => /_editorial\.(pdf|docx)$/i.test(r));
    const hasJson = rootExtras.some((r) => r.endsWith('_import.json'));
    const hasThankYou = rootExtras.some((r) => /^thank_you\.md$/i.test(r));
    const docxCount = relNames.filter((r) => r.endsWith('.docx')).length;
    const totalSamples = relNames.filter((r) => /\/samples\/.+\.inp$/i.test(`/${r}`)).length;
    const totalGenTests = relNames.filter((r) => /\/tests\/TEST\d+\/.+\.inp$/i.test(`/${r}`)).length;
    const totalSz = preResolved.reduce((acc, f) => acc + byteLenOf(f.data), 0);

    const treeLines = [];
    treeLines.push(`├── README.md  # Tài liệu hướng dẫn cấu trúc gói (toàn cục)`);
    rootExtras.forEach((r) => {
      let desc = '';
      if (/^thank_you\.md$/i.test(r)) desc = '  # Thư cảm ơn từ PokéLab Studio';
      else if (r.endsWith('_import.json')) desc = '  # File JSON chuẩn v2 toàn cục — nhập lại toàn bộ đề vào web';
      treeLines.push(`├── ${r}${desc}`);
    });
    if (tongHopFiles.length) {
      treeLines.push(`├── 00_Tong_Hop/  (${tongHopFiles.length} file tổng hợp cả đề)`);
      tongHopFiles.forEach((r, idx) => {
        const prefix = idx === tongHopFiles.length - 1 && !topFolders.length ? '    └── ' : '│   ├── ';
        treeLines.push(`${prefix}${r.slice('00_Tong_Hop/'.length)}`);
      });
    }
    topFolders.forEach((fld, fIdx) => {
      const isLastFld = fIdx === topFolders.length - 1;
      const br = isLastFld ? '└──' : '├──';
      const pipe = isLastFld ? '    ' : '│   ';
      const inFld = relNames.filter((r) => r.startsWith(`${fld}/`)).map((r) => r.slice(fld.length + 1));
      const fRoots = inFld.filter((r) => !r.includes('/'));
      const fDeThi = inFld.filter((r) => r.startsWith('01_De_Thi/'));
      const fTest = inFld.filter((r) => r.startsWith('02_Test_Va_Cham/'));
      const fCode = inFld.filter((r) => r.startsWith('03_Code/'));
      const fSamples = fTest.filter((r) => /\/samples\/.+\.inp$/i.test(`/${r}`)).length;
      const fGen = fTest.filter((r) => /\/tests\/TEST\d+\/.+\.inp$/i.test(`/${r}`)).length;
      const fHasChk = fCode.some((r) => /checker\.(cpp|py|js)$/i.test(r));
      const sections = [];
      if (fDeThi.length) sections.push('deThi');
      if (fTest.length) sections.push('test');
      if (fCode.length) sections.push('code');

      treeLines.push(`${br} ${fld}/  (Thư mục riêng · ${inFld.length} file)`);
      fRoots.forEach((r, idx) => {
        const last = idx === fRoots.length - 1 && !sections.length;
        let desc = '';
        if (/^readme\.md$/i.test(r)) desc = '  # Hướng dẫn & metadata riêng của bài';
        else if (r.endsWith('_import.json')) desc = '  # JSON riêng — nhập lẻ bài này vào web';
        treeLines.push(`${pipe}${last ? '└──' : '├──'} ${r}${desc}`);
      });
      if (fDeThi.length) {
        const last = sections[sections.length - 1] === 'deThi';
        const sp = last ? '    ' : '│   ';
        treeLines.push(`${pipe}${last ? '└──' : '├──'} 01_De_Thi/  (${fDeThi.length} file PDF / DOCX)`);
        fDeThi.forEach((r, i) => treeLines.push(`${pipe}${sp}${i === fDeThi.length - 1 ? '└──' : '├──'} ${r.slice('01_De_Thi/'.length)}`));
      }
      if (fTest.length) {
        const last = sections[sections.length - 1] === 'test';
        const sp = last ? '    ' : '│   ';
        const cfgs = fTest.filter((r) => !/\/(samples|tests)\//i.test(`/${r}`) && /\.(yaml|yml|ini|txt)$/i.test(r));
        treeLines.push(`${pipe}${last ? '└──' : '├──'} 02_Test_Va_Cham/  (${fSamples} test mẫu · ${fGen} test sinh)`);
        const tItems = [];
        if (fSamples) tItems.push(`samples/  (${fSamples} cặp .inp/.out mẫu)`);
        if (fGen) tItems.push(`tests/    (${fGen} bộ test sinh tự động)`);
        cfgs.forEach((r) => tItems.push(r.slice('02_Test_Va_Cham/'.length)));
        tItems.forEach((label, i) => treeLines.push(`${pipe}${sp}${i === tItems.length - 1 ? '└──' : '├──'} ${label}`));
      }
      if (fCode.length) {
        treeLines.push(`${pipe}└── 03_Code/  (${fCode.length} file mã nguồn${fHasChk ? ' · có Checker' : ''})`);
        fCode.forEach((r, i) => treeLines.push(`${pipe}    ${i === fCode.length - 1 ? '└──' : '├──'} ${r.slice('03_Code/'.length)}`));
      }
    });

    const mdLines = [
      `# Gói bài thi: \`${code}\``,
      '',
      `> Xuất từ **[PokéLab Studio](https://pokelabstudio.vercel.app)** lúc **${new Date().toLocaleString('vi-VN')}**`,
      '',
      '| Thông số | Giá trị |',
      '| :--- | :--- |',
      `| **Số bài toán** | ${probs.length} bài (mỗi bài 1 thư mục riêng) |`,
      `| **Tổng số file** | ${preResolved.length + 1} file (~${fmtBytes(totalSz)}) |`,
      `| **Tài liệu in** | ${pdfCount} PDF · ${docxCount} DOCX |`,
      `| **Bộ test & Chấm** | ${totalSamples} test mẫu · ${totalGenTests} test sinh${hasChkAny ? ' · có Checker' : ''} |`,
      `| **Toàn cục** | ${hasEd ? 'Có lời giải' : 'Chưa có lời giải'} · ${hasJson ? 'Có JSON toàn cục' : 'Không kèm JSON'}${hasThankYou ? ' · Có THANK_YOU.md' : ''} |`,
      '',
      '## 1. Danh sách bài toán',
      '',
      '| # | Thư mục / Mã bài | Tên bài | Tệp chương trình | Thời gian | Bộ nhớ |',
      '| :---: | :---: | :--- | :---: | :---: | :---: |',
      ...probs.map((p, i) => {
        const pc = safeSlug(p.code, `BAI${i + 1}`).toUpperCase();
        const tl = p.timeLimit || p.time || '1 giây / test';
        const ml = p.memLimit || p.mem || '256 MB';
        const fn = p.file || `${pc}.*`;
        return `| ${i + 1} | \`${pc}/\` | **${p.title || pc}** | \`${fn}\` | ${tl} | ${ml} |`;
      }),
      '',
      '## 2. Cấu trúc thư mục thực tế',
      '',
      '```text',
      `${code}/`,
      ...treeLines,
      '```',
    ];
    if (pdfErrors.length) {
      mdLines.push('', '## 3. Lưu ý khi xuất PDF', '', ...pdfErrors.map((e) => `- ${e}`));
    }
    mdLines.push(
      '',
      '---',
      '',
      '### Hướng dẫn nhập lại đề vào PokéLab Studio',
      '',
      '1. Mở [https://pokelabstudio.vercel.app](https://pokelabstudio.vercel.app).',
      '2. Chọn **Nhập đề → Chọn nhanh file .json…** (hoặc kéo thả).',
      `3. Chọn \`${pfx}_import.json\` ở thư mục gốc để nhập **toàn bộ đề**, hoặc chọn \`[MÃ_BÀI]/[MÃ_BÀI]_import.json\` để nhập **lẻ từng bài**.`,
      '',
      '> Xem thêm `THANK_YOU.md` ở thư mục gốc · Created with love by **Ceo_dragonite & Ceoworldmaster**',
    );

    const readmeEntry = { name: `${code}/README.md`, data: mdLines.join('\n') + '\n' };
    const resolved = [readmeEntry, ...preResolved];
    const zipFilename = `${pfx}_FULL_PACKAGE.zip`;
    if (opts && opts.skipPreview) {
      const blob = buildZipBlob(resolved);
      downloadBlob(blob, zipFilename);
      if (autoToast) {
        showZipToast(
          pdfErrors.length
            ? `Đã tải ${zipFilename} (${resolved.length} file, ${pdfCount} PDF · có lưu ý PDF_NOTE.txt)`
            : `Đã tải ${zipFilename} (${resolved.length} file · ${pdfCount} PDF)`,
          pdfErrors.length ? 'err' : 'ok',
        );
      }
      return { code: pfx, fileCount: resolved.length, problemCount, hasAnySol, pdfCount, pdfErrors };
    }

    if (zipToastEl) { clearTimeout(zipToastTimer); zipToastEl.remove(); zipToastEl = null; }
    const previewOutcome = await showZipPreviewModal(resolved, zipFilename, {
      pdfCount,
      problemCount,
      hasWarnings: pdfErrors.length > 0 || resolved.some((f) => /_NOTE\.txt$/i.test(f.name)),
    });
    if (!previewOutcome || !previewOutcome.downloaded) {
      return { code: pfx, fileCount: resolved.length, problemCount, hasAnySol, pdfCount, pdfErrors, cancelled: true };
    }
    if (autoToast) {
      showZipToast(
        pdfErrors.length
          ? `Đã tải ${zipFilename} (${previewOutcome.fileCount} file, ${pdfCount} PDF · có lưu ý PDF_NOTE.txt)`
          : `Đã tải ${zipFilename} (${previewOutcome.fileCount} file · ${pdfCount} PDF)`,
        pdfErrors.length ? 'err' : 'ok',
      );
    }
    return { code: pfx, fileCount: previewOutcome.fileCount, problemCount, hasAnySol, pdfCount, pdfErrors };
  }

  // ---------- Interactive ZIP Preview Modal before download ----------
  function fmtBytes(n) {
    const b = Number(n) || 0;
    if (b < 1024) return `${b} B`;
    if (b < 1024 * 1024) return `${(b / 1024).toFixed(1)} KB`;
    return `${(b / (1024 * 1024)).toFixed(2)} MB`;
  }
  function byteLenOf(data) {
    if (typeof data === 'string') return new TextEncoder().encode(data).length;
    if (data && typeof data.byteLength === 'number') return data.byteLength;
    if (data && typeof data.size === 'number') return data.size;
    return 0;
  }
  function isBinaryFile(name) {
    return /\.(pdf|docx|xlsx|zip|png|jpe?g|webp|gif|woff2?|ttf|otf)$/i.test(name);
  }
  function fileKindBadge(name) {
    const ext = (String(name).split('.').pop() || '').toLowerCase();
    if (ext === 'pdf') return { lbl: 'PDF', clr: '#EF4444' };
    if (ext === 'docx') return { lbl: 'DOCX', clr: '#2563EB' };
    if (ext === 'json') return { lbl: 'JSON', clr: '#F59E0B' };
    if (ext === 'cpp' || ext === 'cc') return { lbl: 'C++', clr: '#0EA5E9' };
    if (ext === 'py') return { lbl: 'PY', clr: '#10B981' };
    if (ext === 'js') return { lbl: 'JS', clr: '#EAB308' };
    if (ext === 'inp' || ext === 'in') return { lbl: 'INP', clr: '#8B5CF6' };
    if (ext === 'out' || ext === 'ans') return { lbl: 'OUT', clr: '#EC4899' };
    if (ext === 'yaml' || ext === 'yml' || ext === 'ini') return { lbl: ext.toUpperCase(), clr: '#14B8A6' };
    return { lbl: (ext || 'FILE').toUpperCase().slice(0, 4), clr: '#64748B' };
  }
  function groupOfZipPath(fullName) {
    const parts = String(fullName).split('/');
    if (parts.length <= 2) return 'Gốc gói (Global)';
    const sub = parts[1];
    if (sub === '00_Tong_Hop') return '00_Tong_Hop (Đề gộp PDF/DOCX)';
    if (sub === '01_De_Thi') return '01_De_Thi (PDF & Word)';
    if (sub === '02_Test_Va_Cham') return '02_Test_Va_Cham (Test & Cấu hình)';
    if (sub === '03_Code') return '03_Code (Lời giải, Gen & Checker)';
    return `Bài · ${sub}`;
  }

  // Lazy-load pdf.js (3.11.174) for sleek Chrome-free PDF canvas preview inside Archive Inspector!
  let pdfJsLoadPromise = null;
  function loadPdfJs() {
    if (window.pdfjsLib) return Promise.resolve(window.pdfjsLib);
    if (pdfJsLoadPromise) return pdfJsLoadPromise;
    pdfJsLoadPromise = new Promise((resolve, reject) => {
      const s = document.createElement('script');
      s.src = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js';
      s.crossOrigin = 'anonymous';
      s.onload = () => {
        if (window.pdfjsLib) {
          window.pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
          resolve(window.pdfjsLib);
        } else {
          reject(new Error('pdf.js chưa sẵn sàng'));
        }
      };
      s.onerror = () => {
        pdfJsLoadPromise = null;
        reject(new Error('Không tải được pdf.js'));
      };
      document.head.appendChild(s);
    });
    return pdfJsLoadPromise;
  }

  async function renderSleekPdfInto(hostEl, data, fileName, onDownload, objUrls) {
    hostEl.innerHTML = `
      <div class="pkzp-pdfv">
        <div class="pkzp-pdfbar">
          <div class="pkzp-pdfl">
            <button type="button" class="pkzp-mini" data-pv="prev" title="Trang trước"><i class="fa-solid fa-chevron-left"></i></button>
            <span class="pkzp-pdf-pg" data-el="pg">Đang mở…</span>
            <button type="button" class="pkzp-mini" data-pv="next" title="Trang sau"><i class="fa-solid fa-chevron-right"></i></button>
          </div>
          <div class="pkzp-pdfc">
            <button type="button" class="pkzp-mini" data-pv="zout" title="Thu nhỏ"><i class="fa-solid fa-minus"></i></button>
            <span class="pkzp-pdf-zm" data-el="zm">75%</span>
            <button type="button" class="pkzp-mini" data-pv="zin" title="Phóng to"><i class="fa-solid fa-plus"></i></button>
            <button type="button" class="pkzp-mini" data-pv="fit" title="Vừa khung">Vừa khung</button>
          </div>
          <div class="pkzp-pdfr">
            <button type="button" class="pkzp-mini on" data-pv="dl"><i class="fa-solid fa-download"></i> Tải PDF</button>
          </div>
        </div>
        <div class="pkzp-pdf-stage" data-el="stage">
          <div class="pkzp-pdf-msg">Đang tải trang PDF…</div>
        </div>
      </div>`;
    const stage = hostEl.querySelector('[data-el="stage"]');
    const pgEl = hostEl.querySelector('[data-el="pg"]');
    const zmEl = hostEl.querySelector('[data-el="zm"]');
    hostEl.querySelector('[data-pv="dl"]').onclick = () => onDownload && onDownload();

    let zoom = 0.75;
    let curPage = 1;
    let numPages = 1;
    let pdfDoc = null;
    let renderToken = 0;

    const getBytes = async () => {
      if (data instanceof Uint8Array) return data.slice();
      if (data instanceof ArrayBuffer) return new Uint8Array(data.slice(0));
      if (typeof Blob !== 'undefined' && data instanceof Blob) return new Uint8Array(await data.arrayBuffer());
      return new Uint8Array();
    };

    const renderAllPages = async () => {
      if (!pdfDoc) return;
      const myTok = ++renderToken;
      zmEl.textContent = `${Math.round(zoom * 100)}%`;
      pgEl.textContent = `Trang ${curPage} / ${numPages}`;
      stage.innerHTML = '';
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      for (let p = 1; p <= numPages; p++) {
        if (myTok !== renderToken) return;
        const page = await pdfDoc.getPage(p);
        const vp = page.getViewport({ scale: zoom * 1.333 });
        const card = document.createElement('div');
        card.className = 'pkzp-pdf-page';
        card.dataset.p = String(p);
        const cv = document.createElement('canvas');
        cv.width = Math.round(vp.width * dpr);
        cv.height = Math.round(vp.height * dpr);
        cv.style.width = `${Math.round(vp.width)}px`;
        cv.style.height = `${Math.round(vp.height)}px`;
        const ctx = cv.getContext('2d');
        ctx.scale(dpr, dpr);
        card.appendChild(cv);
        const tag = document.createElement('span');
        tag.className = 'pkzp-pdf-pnum';
        tag.textContent = `${p} / ${numPages}`;
        card.appendChild(tag);
        stage.appendChild(card);
        await page.render({ canvasContext: ctx, viewport: vp }).promise;
      }
    };

    const scrollToPage = (p) => {
      curPage = Math.max(1, Math.min(numPages, p));
      pgEl.textContent = `Trang ${curPage} / ${numPages}`;
      const el = stage.querySelector(`[data-p="${curPage}"]`);
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    };

    hostEl.querySelector('[data-pv="prev"]').onclick = () => scrollToPage(curPage - 1);
    hostEl.querySelector('[data-pv="next"]').onclick = () => scrollToPage(curPage + 1);
    hostEl.querySelector('[data-pv="zout"]').onclick = () => { zoom = Math.max(0.45, zoom - 0.15); renderAllPages(); };
    hostEl.querySelector('[data-pv="zin"]').onclick = () => { zoom = Math.min(2.0, zoom + 0.15); renderAllPages(); };
    hostEl.querySelector('[data-pv="fit"]').onclick = async () => {
      if (!pdfDoc) return;
      const p1 = await pdfDoc.getPage(1);
      const base = p1.getViewport({ scale: 1.333 }).width;
      const avail = stage.clientWidth - 48;
      if (avail > 80 && base > 0) zoom = Math.max(0.45, Math.min(1.5, avail / base));
      renderAllPages();
    };
    stage.addEventListener('scroll', () => {
      const cards = Array.from(stage.querySelectorAll('.pkzp-pdf-page'));
      const mid = stage.scrollTop + 120;
      let hit = 1;
      cards.forEach((c) => { if (c.offsetTop <= mid) hit = Number(c.dataset.p) || hit; });
      if (hit !== curPage) {
        curPage = hit;
        pgEl.textContent = `Trang ${curPage} / ${numPages}`;
      }
    }, { passive: true });

    try {
      const pdfjsLib = await loadPdfJs();
      const bytes = await getBytes();
      pdfDoc = await pdfjsLib.getDocument({ data: bytes }).promise;
      numPages = pdfDoc.numPages || 1;
      curPage = 1;
      await renderAllPages();
    } catch {
      // Graceful offline fallback without Chrome toolbar clutter
      const url = URL.createObjectURL(data instanceof Blob ? data : new Blob([data], { type: 'application/pdf' }));
      if (Array.isArray(objUrls)) objUrls.push(url);
      pgEl.textContent = fileName;
      stage.innerHTML = `<iframe class="pkzp-pdf-frame" src="${url}#toolbar=0&navpanes=0&view=FitH" title="${escHtml(fileName)}"></iframe>`;
    }
  }
  function ensureZipPreviewCss() {
    const old = document.getElementById('pkZipPrevCss');
    if (old) old.remove();
    const s = document.createElement('style');
    s.id = 'pkZipPrevCss';
    s.textContent = `
      @keyframes pkzpIn{from{opacity:0;transform:scale(.985) translateY(6px)}to{opacity:1;transform:scale(1) translateY(0)}}
      .pkzp-bd{position:fixed;inset:0;z-index:99998;display:flex;align-items:center;justify-content:center;padding:18px;background:rgba(15,23,42,.56);backdrop-filter:blur(6px);-webkit-backdrop-filter:blur(6px);font-family:'Be Vietnam Pro',system-ui,sans-serif}
      .pkzp-bd.is-full{padding:0}
      .pkzp-bd,.pkzp-bd *{box-sizing:border-box}
      .pkzp-shell{position:relative;width:min(1260px,96vw);height:min(820px,92vh);animation:pkzpIn .18s cubic-bezier(.23,1,.32,1);transition:width .18s ease,height .18s ease,border-radius .18s ease}
      .pkzp-bd.is-full .pkzp-shell{width:100vw;height:100vh}
      .pkzp-card{position:relative;width:100%;height:100%;display:flex;flex-direction:column;background:#FFFFFF;color:#202631;border:1px solid #D1D5DB;border-radius:12px;overflow:hidden;box-shadow:0 28px 80px -20px rgba(15,23,42,.42)}
      .pkzp-bd.is-full .pkzp-card{border-radius:0;border:0}
      html[data-theme="dark"] .pkzp-card{background:#0F172A;color:#E2E8F0;border-color:rgba(148,163,184,.28);box-shadow:0 32px 90px -18px rgba(0,0,0,.85)}

      /* Clean 3-Zone Header */
      .pkzp-head{display:grid;grid-template-columns:auto minmax(0,1fr) auto;align-items:center;gap:14px;padding:10px 14px;background:#FFFFFF;border-bottom:1px solid #E5E7EB;flex-shrink:0}
      html[data-theme="dark"] .pkzp-head{background:#111827;border-bottom-color:rgba(148,163,184,.22)}
      .pkzp-head-l{display:flex;align-items:center;gap:9px;min-width:0}
      .pkzp-logo{width:28px;height:28px;border-radius:7px;object-fit:contain;border:1px solid #E5E7EB;background:#F8F9FB;padding:2px;flex-shrink:0}
      html[data-theme="dark"] .pkzp-logo{border-color:rgba(148,163,184,.28);background:#1E293B}
      .pkzp-kicker{font-size:11.5px;font-weight:700;color:#202631;white-space:nowrap;line-height:1.15}
      html[data-theme="dark"] .pkzp-kicker{color:#F1F5F9}
      .pkzp-subbrand{font-size:10.5px;color:#6B7280;white-space:nowrap}
      .pkzp-head-c{display:flex;align-items:center;justify-content:center;gap:6px;min-width:0}
      .pkzp-zipwrap{display:inline-flex;align-items:center;gap:6px;max-width:100%;padding:3px 9px;border-radius:7px;border:1px solid #E5E7EB;background:#F8F9FB;transition:border-color .14s,background .14s,box-shadow .14s}
      .pkzp-zipwrap:hover{border-color:#CBD5E1;background:#FFFFFF}
      .pkzp-zipwrap:focus-within{border-color:#1E3A8A;background:#FFFFFF;box-shadow:0 0 0 2.5px rgba(30,58,138,.12)}
      .pkzp-zipname-inp{font-family:'JetBrains Mono',monospace;font-size:12.2px;font-weight:700;color:#1E3A8A;background:transparent;border:0;outline:0;min-width:140px;width:240px;max-width:34vw;text-align:center;padding:0}
      .pkzp-zip-edit-ic{color:#94A3B8;font-size:10.5px;pointer-events:none;flex-shrink:0}
      html[data-theme="dark"] .pkzp-zipwrap{background:#0B1120;border-color:rgba(148,163,184,.28)}
      html[data-theme="dark"] .pkzp-zipwrap:focus-within{border-color:#38BDF8;box-shadow:0 0 0 2.5px rgba(56,189,248,.18)}
      html[data-theme="dark"] .pkzp-zipname-inp{color:#7DD3FC}
      .pkzp-head-r{display:flex;align-items:center;gap:6px;flex-shrink:0}
      .pkzp-chip{font-family:'JetBrains Mono',monospace;font-size:10.5px;font-weight:600;padding:3px 8px;border-radius:6px;background:#F5F6F8;color:#475569;border:1px solid #E5E7EB;white-space:nowrap;font-variant-numeric:tabular-nums}
      html[data-theme="dark"] .pkzp-chip{background:#1E293B;color:#CBD5E1;border-color:rgba(148,163,184,.25)}
      .pkzp-chip.val-ok{background:#F0FDF4;border-color:#BBF7D0;color:#166534;cursor:pointer}
      .pkzp-chip.val-warn{background:#FFF7ED;border-color:#FDBA74;color:#9A3412;cursor:pointer}
      html[data-theme="dark"] .pkzp-chip.val-ok{background:rgba(16,185,129,.16);border-color:rgba(52,211,153,.4);color:#6EE7B7}
      html[data-theme="dark"] .pkzp-chip.val-warn{background:rgba(234,88,12,.18);border-color:rgba(251,146,60,.45);color:#FDBA74}
      .pkzp-iconbtn{width:29px;height:29px;border-radius:7px;border:1px solid transparent;background:transparent;color:#475569;cursor:pointer;display:inline-grid;place-items:center;font-size:12.5px;transition:background .12s,color .12s}
      .pkzp-iconbtn:hover{background:#F1F5F9;color:#1E3A8A}
      .pkzp-iconbtn.x:hover{background:#FEE2E2;color:#DC2626}
      html[data-theme="dark"] .pkzp-iconbtn{color:#94A3B8}
      html[data-theme="dark"] .pkzp-iconbtn:hover{background:#1E293B;color:#F8FAFC}
      @media(max-width:780px){.pkzp-head{grid-template-columns:1fr auto}.pkzp-head-c{display:none}}

      /* Two-column Workbench Body (slightly wider sidebar for deep nested tree indentation) */
      .pkzp-main{flex:1;min-height:0;display:grid;grid-template-columns:minmax(310px,380px) minmax(0,1fr)}
      @media(max-width:760px){.pkzp-main{grid-template-columns:1fr;grid-template-rows:44% 56%}}

      /* Left File Explorer Sidebar */
      .pkzp-left{border-right:1px solid #E5E7EB;display:flex;flex-direction:column;min-height:0;background:#FFFFFF}
      html[data-theme="dark"] .pkzp-left{background:#0F172A;border-right-color:rgba(148,163,184,.2)}
      .pkzp-tools{padding:8px 10px;display:flex;flex-direction:column;gap:6px;border-bottom:1px solid #E5E7EB;background:#F8F9FB}
      html[data-theme="dark"] .pkzp-tools{background:#111827;border-bottom-color:rgba(148,163,184,.2)}
      .pkzp-search-row{display:flex;gap:5px;align-items:center}
      .pkzp-search{flex:1;height:30px;border:1px solid #D1D5DB;border-radius:7px;padding:0 9px;font-size:11.8px;background:#FFFFFF;color:#202631;outline:none;min-width:0}
      .pkzp-search:focus{border-color:#1E3A8A;box-shadow:0 0 0 2.5px rgba(30,58,138,.12)}
      html[data-theme="dark"] .pkzp-search{background:#0B1120;color:#E2E8F0;border-color:rgba(148,163,184,.3)}
      .pkzp-act-row{display:flex;align-items:center;gap:5px;flex-wrap:wrap}
      .pkzp-mini{border:1px solid #D1D5DB;background:#FFFFFF;color:#374151;border-radius:6px;padding:3px 7px;font-size:10.5px;font-weight:600;cursor:pointer;white-space:nowrap;flex-shrink:0;transition:background .12s,border-color .12s,color .12s}
      .pkzp-mini:hover{border-color:#1E3A8A;color:#1E3A8A;background:#EFF4FC}
      .pkzp-mini.on{background:#1E3A8A;border-color:#1E3A8A;color:#FFFFFF}
      html[data-theme="dark"] .pkzp-mini{background:#1E293B;border-color:rgba(148,163,184,.28);color:#CBD5E1}
      html[data-theme="dark"] .pkzp-mini:hover{border-color:#38BDF8;color:#7DD3FC}
      html[data-theme="dark"] .pkzp-mini.on{background:#2563EB;border-color:#3B82F6;color:#FFFFFF}

      .pkzp-tree{flex:1;overflow:auto;padding:6px 4px 14px}
      /* VS Code Explorer-style recursive directory tree with straight vertical indent guide lines */
      .pkzp-dir{position:relative}
      .pkzp-dir-h{display:flex;align-items:center;gap:5px;min-height:27px;padding:2px 8px 2px 5px;margin:0 2px;border-radius:5px;font-size:11.6px;font-weight:600;color:#202631;cursor:pointer;user-select:none;transition:background .1s}
      .pkzp-dir-h:hover{background:#EEF1F6}
      .pkzp-dir-h.is-root{min-height:30px;font-weight:700;color:#0F172A;background:#F6F8FC;border:1px solid #E5E9F0;margin:0 4px 4px;padding:3px 8px 3px 6px}
      .pkzp-dir-h.is-root:hover{background:#EEF2F9}
      .pkzp-dir-h.is-prob{min-height:29px;margin:4px 2px 2px;padding:3px 8px 3px 6px;border-radius:6px;border-left:3px solid var(--dc,#1E3A8A);background:color-mix(in srgb,var(--dc,#1E3A8A) 9%,#FFFFFF);border-top:1px solid color-mix(in srgb,var(--dc,#1E3A8A) 16%,transparent);border-bottom:1px solid color-mix(in srgb,var(--dc,#1E3A8A) 12%,transparent);font-weight:700}
      .pkzp-dir-h.is-prob:hover{background:color-mix(in srgb,var(--dc,#1E3A8A) 14%,#FFFFFF)}
      .pkzp-dir-h.is-prob .pkzp-dname{color:color-mix(in srgb,var(--dc,#1E3A8A) 80%,#0F172A);font-weight:700}
      .pkzp-dir-h.is-prob .pkzp-dcnt{background:color-mix(in srgb,var(--dc,#1E3A8A) 12%,#FFFFFF);color:var(--dc,#1E3A8A)}
      html[data-theme="dark"] .pkzp-dir-h{color:#E2E8F0}
      html[data-theme="dark"] .pkzp-dir-h:hover{background:#162036}
      html[data-theme="dark"] .pkzp-dir-h.is-root{color:#F8FAFC;background:#111B2E;border-color:rgba(148,163,184,.2)}
      html[data-theme="dark"] .pkzp-dir-h.is-root:hover{background:#172540}
      html[data-theme="dark"] .pkzp-dir-h.is-prob{background:color-mix(in srgb,var(--dc,#38BDF8) 18%,#0F172A);border-top-color:color-mix(in srgb,var(--dc,#38BDF8) 26%,transparent);border-bottom-color:color-mix(in srgb,var(--dc,#38BDF8) 20%,transparent)}
      html[data-theme="dark"] .pkzp-dir-h.is-prob:hover{background:color-mix(in srgb,var(--dc,#38BDF8) 24%,#0F172A)}
      html[data-theme="dark"] .pkzp-dir-h.is-prob .pkzp-dname{color:#F8FAFC}
      html[data-theme="dark"] .pkzp-dir-h.is-prob .pkzp-dcnt{background:rgba(15,23,42,.65);color:#E2E8F0}
      .pkzp-dir-h input{accent-color:#1E3A8A;width:12.5px;height:12.5px;flex-shrink:0;cursor:pointer;margin:0 1px 0 0}
      .pkzp-chev{width:12px;height:12px;display:inline-flex;align-items:center;justify-content:center;font-size:9px;color:#64748B;flex-shrink:0;transition:transform .14s ease}
      .pkzp-chev.is-open{transform:rotate(90deg)}
      html[data-theme="dark"] .pkzp-chev{color:#94A3B8}
      .pkzp-fic{font-size:12.5px;color:var(--dc,#1E3A8A);width:14px;text-align:center;flex-shrink:0}
      .pkzp-dname{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-family:'JetBrains Mono',monospace;font-size:11.3px;font-weight:600;letter-spacing:-.01em}
      .pkzp-dir-h.is-root .pkzp-dname{font-family:'Be Vietnam Pro',system-ui,sans-serif;font-size:11.8px;font-weight:700}
      .pkzp-dcnt{margin-left:auto;font-family:'JetBrains Mono',monospace;font-size:10px;font-weight:600;color:#64748B;background:#F1F5F9;padding:0.5px 5.5px;border-radius:99px;font-variant-numeric:tabular-nums;flex-shrink:0}
      html[data-theme="dark"] .pkzp-dcnt{color:#94A3B8;background:#1E293B}
      /* Distinct deeper indentation + crisp tree guide lines & horizontal branch ticks */
      .pkzp-kids{position:relative;margin-left:15px;padding-left:18px;border-left:1.5px solid #B6C2D4;transition:border-color .12s ease}
      .pkzp-dir:hover > .pkzp-kids{border-left-color:#1E3A8A}
      html[data-theme="dark"] .pkzp-kids{border-left-color:rgba(148,163,184,.34)}
      html[data-theme="dark"] .pkzp-dir:hover > .pkzp-kids{border-left-color:rgba(96,165,250,.72)}
      .pkzp-kids.is-root-kids{margin-left:14px;padding-left:18px;border-left-color:#94A3B8}
      .pkzp-kids > .pkzp-dir > .pkzp-dir-h,
      .pkzp-kids > .pkzp-row,
      .pkzp-kids > .pkzp-pair-card{position:relative}
      .pkzp-kids > .pkzp-dir > .pkzp-dir-h::before,
      .pkzp-kids > .pkzp-row::before,
      .pkzp-kids > .pkzp-pair-card::before{content:"";position:absolute;left:-18px;top:50%;width:13px;height:1.5px;background:#CBD5E1;pointer-events:none}
      html[data-theme="dark"] .pkzp-kids > .pkzp-dir > .pkzp-dir-h::before,
      html[data-theme="dark"] .pkzp-kids > .pkzp-row::before,
      html[data-theme="dark"] .pkzp-kids > .pkzp-pair-card::before{background:rgba(148,163,184,.3)}
      .pkzp-dir-h.is-prob[data-dir="00_tong_hop"],
      .pkzp-dir-h[data-dir="01_de_thi"]{--dc:#111827}
      .pkzp-dir-h.is-prob[data-dir="00_tong_hop"]{border-left-color:#111827;background:#F3F4F6;border-top-color:#E5E7EB;border-bottom-color:#E5E7EB}
      .pkzp-dir-h.is-prob[data-dir="00_tong_hop"]:hover{background:#E5E7EB}
      html[data-theme="dark"] .pkzp-dir-h.is-prob[data-dir="00_tong_hop"],
      html[data-theme="dark"] .pkzp-dir-h[data-dir="01_de_thi"]{--dc:#E2E8F0}
      html[data-theme="dark"] .pkzp-dir-h.is-prob[data-dir="00_tong_hop"]{border-left-color:#E2E8F0;background:rgba(226,232,240,.1);border-top-color:rgba(226,232,240,.22);border-bottom-color:rgba(226,232,240,.16)}
      html[data-theme="dark"] .pkzp-dir-h.is-prob[data-dir="00_tong_hop"]:hover{background:rgba(226,232,240,.16)}

      /* Distinct VIEWING (.on) vs UNCHECKED (.is-off) file states */
      .pkzp-row{display:flex;align-items:center;gap:5.5px;min-height:26px;padding:2px 8px 2px 6px;margin:1px 2px;border-radius:5px;cursor:pointer;font-size:11.2px;border-left:2px solid transparent;transition:background .1s}
      .pkzp-row:hover{background:#EEF1F6}
      .pkzp-row.on{background:#E8F0FE;border-left-color:#1E3A8A}
      .pkzp-row.is-off .pkzp-name,.pkzp-row.is-off .pkzp-tag,.pkzp-row.is-off .pkzp-sz{opacity:.42;text-decoration:line-through}
      html[data-theme="dark"] .pkzp-row:hover{background:#162036}
      html[data-theme="dark"] .pkzp-row.on{background:rgba(56,189,248,.16);border-left-color:#38BDF8}
      .pkzp-row input{accent-color:#1E3A8A;width:12.5px;height:12.5px;flex-shrink:0;cursor:pointer;margin:0}
      /* Compact subtle format badge */
      .pkzp-tag{font-family:'JetBrains Mono',monospace;font-size:8.6px;font-weight:700;padding:1px 4px;border-radius:4px;flex-shrink:0;min-width:29px;text-align:center;background:#F1F5F9;color:#475569;border:1px solid #E2E8F0}
      html[data-theme="dark"] .pkzp-tag{background:#1E293B;color:#CBD5E1;border-color:rgba(148,163,184,.25)}
      .pkzp-name{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-family:'JetBrains Mono',monospace;font-size:11px;font-weight:500;color:#202631}
      .pkzp-row.on .pkzp-name{font-weight:700;color:#1E3A8A}
      html[data-theme="dark"] .pkzp-name{color:#CBD5E1}
      html[data-theme="dark"] .pkzp-row.on .pkzp-name{color:#F8FAFC}
      .pkzp-sz{font-family:'JetBrains Mono',monospace;font-size:10px;color:#6B7280;flex-shrink:0;font-variant-numeric:tabular-nums;white-space:nowrap;text-align:right}
      html[data-theme="dark"] .pkzp-sz{color:#94A3B8}

      /* Compact test pair row inside samples/ or tests/ */
      .pkzp-pair-card{display:flex;align-items:center;gap:5.5px;min-height:26px;padding:2px 8px 2px 6px;margin:1px 2px;border-radius:5px;cursor:pointer;border-left:2px solid transparent;transition:background .1s}
      .pkzp-pair-card:hover{background:#EEF1F6}
      .pkzp-pair-card.on{background:#E8F0FE;border-left-color:#1E3A8A}
      .pkzp-pair-card.is-off .pkzp-pair-title{opacity:.42;text-decoration:line-through}
      html[data-theme="dark"] .pkzp-pair-card:hover{background:#162036}
      html[data-theme="dark"] .pkzp-pair-card.on{background:rgba(56,189,248,.16);border-left-color:#38BDF8}
      .pkzp-pair-card input{accent-color:#1E3A8A;width:12.5px;height:12.5px;flex-shrink:0;cursor:pointer;margin:0}
      .pkzp-pair-info{flex:1;min-width:0;display:flex;align-items:center;gap:5px}
      .pkzp-pair-title{font-family:'JetBrains Mono',monospace;font-size:11px;font-weight:600;color:#202631;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;flex:1;min-width:0}
      .pkzp-pair-card.on .pkzp-pair-title{color:#1E3A8A;font-weight:700}
      html[data-theme="dark"] .pkzp-pair-title{color:#CBD5E1}
      html[data-theme="dark"] .pkzp-pair-card.on .pkzp-pair-title{color:#F8FAFC}
      .pkzp-pair-pills{display:flex;gap:3px;flex-shrink:0}
      .pkzp-io-pill{font-family:'JetBrains Mono',monospace;font-size:8.6px;font-weight:600;padding:1px 4px;border-radius:3px;background:#F1F5F9;color:#475569;border:1px solid #E2E8F0}
      html[data-theme="dark"] .pkzp-io-pill{background:#1E293B;color:#94A3B8;border-color:rgba(148,163,184,.25)}

      /* Right Document / Code Viewer */
      .pkzp-right{display:flex;flex-direction:column;min-height:0;min-width:0;overflow:hidden;background:#F5F6F8}
      html[data-theme="dark"] .pkzp-right{background:#0B1120}
      .pkzp-phead{display:flex;align-items:center;gap:7px;padding:7px 14px;border-bottom:1px solid #E5E7EB;background:#FFFFFF;min-height:42px;flex-wrap:wrap}
      html[data-theme="dark"] .pkzp-phead{background:#111827;border-bottom-color:rgba(148,163,184,.2)}
      .pkzp-ppath{flex:1;min-width:120px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-family:'JetBrains Mono',monospace;font-size:11.5px;font-weight:700;color:#202631}
      html[data-theme="dark"] .pkzp-ppath{color:#F1F5F9}
      .pkzp-meta-pill{font-family:'JetBrains Mono',monospace;font-size:10px;color:#64748B;white-space:nowrap}
      html[data-theme="dark"] .pkzp-meta-pill{color:#94A3B8}
      .pkzp-seg{display:inline-flex;padding:2px;border-radius:6px;background:#F1F5F9;border:1px solid #E2E8F0;gap:2px}
      html[data-theme="dark"] .pkzp-seg{background:#0B1120;border-color:rgba(148,163,184,.25)}
      .pkzp-seg button{border:0;background:transparent;color:#475569;font-size:10.5px;font-weight:600;padding:2.5px 8px;border-radius:4px;cursor:pointer}
      .pkzp-seg button.on{background:#FFFFFF;color:#1E3A8A;box-shadow:0 1px 2px rgba(15,23,42,.08)}
      html[data-theme="dark"] .pkzp-seg button{color:#94A3B8}
      html[data-theme="dark"] .pkzp-seg button.on{background:#1E293B;color:#7DD3FC}
      .pkzp-insearch{width:140px;height:26px;border:1px solid #D1D5DB;border-radius:6px;padding:0 7px;font-size:11px;background:#FFFFFF;color:#202631;outline:none}
      .pkzp-insearch:focus{border-color:#1E3A8A}
      html[data-theme="dark"] .pkzp-insearch{background:#0B1120;border-color:rgba(148,163,184,.3);color:#F1F5F9}

      .pkzp-pbody{position:relative;flex:1;min-height:0;overflow:auto;padding:14px}
      .pkzp-pre{margin:0;white-space:pre;word-break:normal;font-family:'JetBrains Mono',monospace;font-size:11.6px;line-height:1.62;color:#202631;background:#FFFFFF;border:1px solid #E5E7EB;border-radius:8px;overflow:auto;display:grid;grid-template-columns:auto minmax(0,1fr)}
      html[data-theme="dark"] .pkzp-pre{color:#E2E8F0;background:#070C18;border-color:rgba(148,163,184,.22)}
      .pkzp-ln{user-select:none;-webkit-user-select:none;text-align:right;padding:12px 10px 12px 12px;color:#9CA3AF;background:#F8F9FB;border-right:1px solid #E5E7EB;font-variant-numeric:tabular-nums;min-width:42px}
      html[data-theme="dark"] .pkzp-ln{color:#475569;background:#0B1120;border-right-color:rgba(148,163,184,.18)}
      .pkzp-code-src{padding:12px 14px;overflow-x:auto;min-width:0}
      /* Syntax highlighting */
      .pkzp-pre .tk-cm{color:#64748B;font-style:italic}
      .pkzp-pre .tk-pp{color:#B45309;font-weight:600}
      .pkzp-pre .tk-kw{color:#7C3AED;font-weight:600}
      .pkzp-pre .tk-ty{color:#1E3A8A;font-weight:600}
      .pkzp-pre .tk-st{color:#047857}
      .pkzp-pre .tk-nu{color:#C2410C}
      .pkzp-pre .tk-fn{color:#2563EB}
      html[data-theme="dark"] .pkzp-pre .tk-pp{color:#FBBF24}
      html[data-theme="dark"] .pkzp-pre .tk-kw{color:#C084FC}
      html[data-theme="dark"] .pkzp-pre .tk-ty{color:#38BDF8}
      html[data-theme="dark"] .pkzp-pre .tk-st{color:#4ADE80}
      html[data-theme="dark"] .pkzp-pre .tk-nu{color:#FB923C}
      html[data-theme="dark"] .pkzp-pre .tk-fn{color:#60A5FA}
      .pkzp-hit{background:#FEF08A;color:#0F172A;border-radius:2px;padding:0 1px}

      /* Rendered Markdown Preview */
      .pkzp-md{background:#FFFFFF;border:1px solid #E5E7EB;border-radius:8px;padding:24px 28px;color:#202631;font-size:13.6px;line-height:1.68;max-width:860px;margin:0 auto}
      html[data-theme="dark"] .pkzp-md{background:#0F172A;border-color:rgba(148,163,184,.22);color:#E2E8F0}
      .pkzp-md h1{font-size:1.45em;font-weight:800;margin:0 0 .6em;padding-bottom:.3em;border-bottom:1px solid #E5E7EB;color:#0F172A}
      .pkzp-md h2{font-size:1.18em;font-weight:700;margin:1.25em 0 .45em;color:#1E3A8A}
      .pkzp-md h3{font-size:1.02em;font-weight:700;margin:1em 0 .35em;color:#334155}
      html[data-theme="dark"] .pkzp-md h1{color:#F8FAFC;border-bottom-color:rgba(148,163,184,.2)}
      html[data-theme="dark"] .pkzp-md h2{color:#7DD3FC}
      html[data-theme="dark"] .pkzp-md h3{color:#CBD5E1}
      .pkzp-md p{margin:.45em 0 .75em}
      .pkzp-md ul,.pkzp-md ol{margin:.4em 0 .85em;padding-left:1.5em}
      .pkzp-md li{margin:.25em 0}
      .pkzp-md code{font-family:'JetBrains Mono',monospace;font-size:.86em;background:#F1F5F9;padding:1.5px 5px;border-radius:4px;color:#1E3A8A}
      html[data-theme="dark"] .pkzp-md code{background:#1E293B;color:#7DD3FC}
      .pkzp-md pre{margin:.7em 0 1em;padding:12px 14px;border-radius:7px;background:#F8F9FB;border:1px solid #E5E7EB;overflow-x:auto;font-family:'JetBrains Mono',monospace;font-size:11.6px;line-height:1.55}
      html[data-theme="dark"] .pkzp-md pre{background:#070C18;border-color:rgba(148,163,184,.22)}
      .pkzp-md pre code{background:none;padding:0;color:inherit}
      .pkzp-md blockquote{margin:.6em 0;padding:6px 12px;border-left:3px solid #1E3A8A;background:#F8F9FB;color:#475569;border-radius:0 5px 5px 0}
      html[data-theme="dark"] .pkzp-md blockquote{background:#111827;color:#94A3B8;border-left-color:#38BDF8}
      .pkzp-md table{width:100%;border-collapse:collapse;margin:.8em 0;font-size:12.6px}
      .pkzp-md th,.pkzp-md td{border:1px solid #D1D5DB;padding:6px 10px;text-align:left}
      .pkzp-md th{background:#F5F6F8;font-weight:700}
      html[data-theme="dark"] .pkzp-md th{background:#1E293B;border-color:rgba(148,163,184,.28)}
      html[data-theme="dark"] .pkzp-md td{border-color:rgba(148,163,184,.22)}
      .pkzp-md a{color:#1E3A8A;text-decoration:underline}
      html[data-theme="dark"] .pkzp-md a{color:#7DD3FC}

      /* Side-by-side Test Pair Viewer */
      .pkzp-io-grid{display:grid;grid-template-columns:1fr 1fr;gap:12px;height:100%;min-height:260px}
      @media(max-width:760px){.pkzp-io-grid{grid-template-columns:1fr;height:auto}}
      .pkzp-io-pane{display:flex;flex-direction:column;min-height:0;min-width:0;border:1px solid #E5E7EB;border-radius:8px;background:#FFFFFF;overflow:hidden}
      html[data-theme="dark"] .pkzp-io-pane{background:#070C18;border-color:rgba(148,163,184,.22)}
      .pkzp-io-head{display:flex;align-items:center;gap:6px;padding:7px 10px;border-bottom:1px solid #E5E7EB;background:#F8F9FB;font-family:'JetBrains Mono',monospace;font-size:10.8px;font-weight:700}
      html[data-theme="dark"] .pkzp-io-head{background:#111827;border-bottom-color:rgba(148,163,184,.2)}
      .pkzp-io-head span.lbl{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
      .pkzp-io-code{flex:1;min-height:0;overflow:auto;margin:0;padding:10px 12px;white-space:pre-wrap;word-break:break-word;font-family:'JetBrains Mono',monospace;font-size:11.6px;line-height:1.58;color:#202631}
      html[data-theme="dark"] .pkzp-io-code{color:#E2E8F0}

      /* Validation Report Panel */
      .pkzp-val-card{background:#FFFFFF;border:1px solid #E5E7EB;border-radius:8px;padding:18px 20px;max-width:760px;margin:0 auto;display:flex;flex-direction:column;gap:10px}
      html[data-theme="dark"] .pkzp-val-card{background:#0F172A;border-color:rgba(148,163,184,.22)}
      .pkzp-val-h{font-size:14px;font-weight:700;margin:0;display:flex;align-items:center;gap:8px}
      .pkzp-val-row{display:flex;align-items:center;gap:9px;padding:8px 10px;border-radius:7px;font-size:12px;border:1px solid #E5E7EB;background:#F8F9FB}
      .pkzp-val-row.ok{border-color:#BBF7D0;background:#F0FDF4;color:#166534}
      .pkzp-val-row.warn{border-color:#FDBA74;background:#FFF7ED;color:#9A3412}
      html[data-theme="dark"] .pkzp-val-row{background:#111827;border-color:rgba(148,163,184,.2)}
      html[data-theme="dark"] .pkzp-val-row.ok{background:rgba(16,185,129,.12);border-color:rgba(52,211,153,.35);color:#6EE7B7}
      html[data-theme="dark"] .pkzp-val-row.warn{background:rgba(234,88,12,.14);border-color:rgba(251,146,60,.4);color:#FDBA74}
      .pkzp-val-jump{margin-left:auto;border:1px solid currentColor;background:transparent;color:inherit;border-radius:5px;padding:2px 7px;font-size:10.5px;font-weight:600;cursor:pointer}

      /* Binary / PDF View */
      .pkzp-bin{height:100%;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;text-align:center;color:#475569;padding:24px}
      html[data-theme="dark"] .pkzp-bin{color:#CBD5E1}
      /* Sleek PokéLab Custom PDF Viewer (replaces ugly dark Chrome toolbar!) */
      .pkzp-pdfv{display:flex;flex-direction:column;height:100%;min-height:360px;border:1px solid #D1D5DB;border-radius:9px;overflow:hidden;background:#E2E5EA}
      html[data-theme="dark"] .pkzp-pdfv{background:#080E1C;border-color:rgba(148,163,184,.25)}
      .pkzp-pdfbar{flex:0 0 auto;height:40px;display:flex;align-items:center;justify-content:space-between;gap:8px;padding:0 10px;background:#F6F7F9;border-bottom:1px solid #DCDFE4}
      html[data-theme="dark"] .pkzp-pdfbar{background:#111827;border-bottom-color:rgba(148,163,184,.2)}
      .pkzp-pdfl,.pkzp-pdfc,.pkzp-pdfr{display:flex;align-items:center;gap:5px}
      .pkzp-pdf-pg,.pkzp-pdf-zm{font-family:'JetBrains Mono',monospace;font-size:10.8px;font-weight:700;color:#202631;min-width:52px;text-align:center;font-variant-numeric:tabular-nums}
      html[data-theme="dark"] .pkzp-pdf-pg,html[data-theme="dark"] .pkzp-pdf-zm{color:#E2E8F0}
      .pkzp-pdf-stage{position:relative;flex:1 1 0%;min-height:0;overflow:auto;padding:20px 18px 36px;display:flex;flex-direction:column;align-items:center;gap:18px;background:#E2E5EA}
      html[data-theme="dark"] .pkzp-pdf-stage{background:#080E1C}
      .pkzp-pdf-page{position:relative;background:#FFFFFF;border-radius:2px;box-shadow:0 1px 2px rgba(15,23,42,.08),0 10px 28px -8px rgba(15,23,42,.22);overflow:hidden;flex-shrink:0}
      .pkzp-pdf-page canvas{display:block}
      .pkzp-pdf-pnum{position:absolute;right:8px;bottom:6px;font-family:'JetBrains Mono',monospace;font-size:9.5px;font-weight:700;padding:1.5px 6px;border-radius:4px;background:rgba(15,23,42,.68);color:#FFFFFF;pointer-events:none}
      .pkzp-pdf-msg{padding:36px;font-size:12.5px;color:#5B6472;font-weight:600}
      html[data-theme="dark"] .pkzp-pdf-msg{color:#94A3B8}
      .pkzp-pdf-frame{width:100%;height:100%;min-height:460px;border:0;background:#FFFFFF}

      /* Executive Footer Bar */
      .pkzp-foot{display:flex;align-items:center;gap:8px;padding:9px 14px;border-top:1px solid #E5E7EB;background:#FFFFFF;flex-wrap:wrap;flex-shrink:0}
      html[data-theme="dark"] .pkzp-foot{background:#111827;border-top-color:rgba(148,163,184,.22)}
      .pkzp-sum{font-family:'JetBrains Mono',monospace;font-size:11.2px;font-weight:600;color:#475569;margin-right:auto;display:flex;align-items:center;gap:8px;flex-wrap:wrap;font-variant-numeric:tabular-nums}
      html[data-theme="dark"] .pkzp-sum{color:#CBD5E1}
      .pkzp-btn{padding:7px 13px;border-radius:7px;border:1px solid #D1D5DB;background:#FFFFFF;color:#202631;font-size:12px;font-weight:600;cursor:pointer;display:inline-flex;align-items:center;gap:6px;transition:background .12s,border-color .12s}
      .pkzp-btn:hover{background:#F5F6F8;border-color:#9CA3AF}
      html[data-theme="dark"] .pkzp-btn{background:#1E293B;border-color:rgba(148,163,184,.3);color:#E2E8F0}
      .pkzp-btn.pri{background:#1E3A8A;border-color:#172554;color:#FFFFFF;font-weight:700}
      .pkzp-btn.pri:hover{background:#172554;color:#FFFFFF}
      .pkzp-btn.pri:disabled{opacity:.45;cursor:not-allowed}
      html[data-theme="dark"] .pkzp-btn.pri{background:#2563EB;border-color:#3B82F6}
    `;
    document.head.appendChild(s);
  }

  // Lightweight zero-dependency Markdown renderer for README.md / *.md inside Archive Inspector
  function renderSimpleMarkdown(mdText) {
    const escM = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    const inline = (s) => escM(s)
      .replace(/`([^`]+)`/g, '<code>$1</code>')
      .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
      .replace(/\*([^*]+)\*/g, '<em>$1</em>')
      .replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g, '<a href="$2" target="_blank" rel="noopener noreferrer">$1</a>');
    const lines = String(mdText || '').replace(/\r\n/g, '\n').split('\n');
    const out = [];
    let i = 0;
    while (i < lines.length) {
      const ln = lines[i];
      if (/^```/.test(ln)) {
        const buf = []; i++;
        while (i < lines.length && !/^```/.test(lines[i])) { buf.push(escM(lines[i])); i++; }
        out.push(`<pre><code>${buf.join('\n')}</code></pre>`);
        i++; continue;
      }
      if (/^\|.+\|\s*$/.test(ln) && i + 1 < lines.length && /^\|[\s:|-]+\|\s*$/.test(lines[i + 1])) {
        const parseRow = (r) => r.trim().replace(/^\||\|$/g, '').split('|').map((c) => c.trim());
        const ths = parseRow(ln).map((c) => `<th>${inline(c)}</th>`).join('');
        i += 2;
        const trs = [];
        while (i < lines.length && /^\|.+\|\s*$/.test(lines[i])) {
          trs.push('<tr>' + parseRow(lines[i]).map((c) => `<td>${inline(c)}</td>`).join('') + '</tr>');
          i++;
        }
        out.push(`<table><thead><tr>${ths}</tr></thead><tbody>${trs.join('')}</tbody></table>`);
        continue;
      }
      const hm = ln.match(/^(#{1,3})\s+(.+)$/);
      if (hm) { out.push(`<h${hm[1].length}>${inline(hm[2])}</h${hm[1].length}>`); i++; continue; }
      if (/^[-*_]{3,}\s*$/.test(ln)) { out.push('<hr style="border:0;border-top:1px solid #E5E7EB;margin:1em 0">'); i++; continue; }
      if (/^>\s?/.test(ln)) {
        const buf = [];
        while (i < lines.length && /^>\s?/.test(lines[i])) { buf.push(inline(lines[i].replace(/^>\s?/, ''))); i++; }
        out.push(`<blockquote>${buf.join('<br>')}</blockquote>`); continue;
      }
      if (/^[-*+]\s+/.test(ln)) {
        const lis = [];
        while (i < lines.length && /^[-*+]\s+/.test(lines[i])) { lis.push(`<li>${inline(lines[i].replace(/^[-*+]\s+/, ''))}</li>`); i++; }
        out.push(`<ul>${lis.join('')}</ul>`); continue;
      }
      if (/^\d+\.\s+/.test(ln)) {
        const lis = [];
        while (i < lines.length && /^\d+\.\s+/.test(lines[i])) { lis.push(`<li>${inline(lines[i].replace(/^\d+\.\s+/, ''))}</li>`); i++; }
        out.push(`<ol>${lis.join('')}</ol>`); continue;
      }
      if (!ln.trim()) { i++; continue; }
      const pbuf = [];
      while (i < lines.length && lines[i].trim() && !/^(#{1,3}\s|```|>|[-*+]\s|\d+\.\s|\|)/.test(lines[i])) {
        pbuf.push(inline(lines[i])); i++;
      }
      out.push(`<p>${pbuf.join('<br>')}</p>`);
    }
    return out.join('\n');
  }

  // Real Archive Integrity Validator
  function validateArchiveItems(items, decodeText) {
    const issues = [];
    const seen = new Map();
    const pairs = new Map();
    items.forEach((it) => {
      const k = it.name.toLowerCase();
      if (seen.has(k)) issues.push({ level: 'warn', msg: `Trùng đường dẫn file: ${it.rel}`, idx: it.idx });
      else seen.set(k, true);
      if (it.size === 0) issues.push({ level: 'warn', msg: `File rỗng (0 B): ${it.rel}`, idx: it.idx });
      if (/\.json$/i.test(it.short)) {
        try { JSON.parse(decodeText(it.data)); }
        catch (err) { issues.push({ level: 'warn', msg: `JSON không hợp lệ (${it.short}): ${err.message}`, idx: it.idx }); }
      }
      const p = parseTestPairKey(it.rel);
      if (p) {
        if (!pairs.has(p.key)) pairs.set(p.key, { label: p.label, inp: null, out: null });
        pairs.get(p.key)[p.role] = it;
      }
    });
    pairs.forEach((pr) => {
      if (pr.inp && !pr.out) issues.push({ level: 'warn', msg: `Thiếu file Output cho test: ${pr.label}`, idx: pr.inp.idx });
      if (!pr.inp && pr.out) issues.push({ level: 'warn', msg: `Thiếu file Input cho test: ${pr.label}`, idx: pr.out.idx });
    });
    if (!items.some((it) => /readme/i.test(it.short))) {
      issues.push({ level: 'warn', msg: 'Không tìm thấy file README.md hướng dẫn cấu trúc gói.' });
    }
    if (!issues.length) {
      issues.push({ level: 'ok', msg: `Cấu trúc hợp lệ — không phát hiện file trùng, rỗng, JSON lỗi hay test thiếu cặp.` });
    }
    return issues;
  }

  // Lightweight multi-language syntax highlighter for ZIP preview modal
  function highlightZipCode(rawText, fileName) {
    const ext = (String(fileName).split('.').pop() || '').toLowerCase();
    const escT = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    if (ext === 'json') {
      return escT(rawText).replace(
        /("(?:\\.|[^"\\])*")(\s*:)?|\b(true|false|null)\b|-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?/g,
        (m, str, colon, bool) => {
          if (str) return colon ? `<span class="tk-ty">${str}</span>${colon}` : `<span class="tk-st">${str}</span>`;
          if (bool) return `<span class="tk-kw">${bool}</span>`;
          return `<span class="tk-nu">${m}</span>`;
        },
      );
    }
    if (ext === 'yaml' || ext === 'yml' || ext === 'ini') {
      return rawText.split('\n').map((line) => {
        const safe = escT(line);
        if (/^\s*[#;]/.test(line)) return `<span class="tk-cm">${safe}</span>`;
        if (/^\s*\[[^\]]+\]\s*$/.test(line)) return `<span class="tk-pp">${safe}</span>`;
        const m = safe.match(/^(\s*[A-Za-z0-9_.-]+)(\s*[:=]\s*)(.*)$/);
        if (m) return `<span class="tk-ty">${m[1]}</span>${m[2]}<span class="tk-st">${m[3]}</span>`;
        return safe;
      }).join('\n');
    }
    const isCpp = /^(cpp|cc|cxx|c|h|hpp)$/.test(ext);
    const isPy = ext === 'py';
    const isJs = /^(js|mjs|ts|tsx)$/.test(ext);
    if (!isCpp && !isPy && !isJs) return escT(rawText);

    const KW = isCpp
      ? new Set(['if','else','for','while','do','switch','case','break','continue','return','using','namespace','struct','class','public','private','const','auto','static','inline','template','typename','true','false','nullptr','new','delete','sizeof','try','catch','throw'])
      : isPy
        ? new Set(['if','elif','else','for','while','break','continue','return','def','class','import','from','as','try','except','finally','with','pass','lambda','yield','in','is','not','and','or','True','False','None','global','nonlocal','assert','raise'])
        : new Set(['const','let','var','function','return','if','else','for','while','do','switch','case','break','continue','class','new','this','try','catch','finally','throw','async','await','import','export','from','of','in','typeof','instanceof','true','false','null','undefined']);
    const TY = isCpp
      ? new Set(['int','long','double','float','bool','char','string','void','vector','pair','map','unordered_map','set','unordered_set','queue','stack','deque','priority_queue','array','size_t','uint64_t','int64_t','std','cin','cout','endl','mt19937_64','uniform_int_distribution','uniform_real_distribution'])
      : isPy
        ? new Set(['int','float','str','bool','list','dict','set','tuple','range','len','print','input','open','map','sum','min','max','sorted','abs','enumerate','zip','sys','math','random','os','json'])
        : new Set(['Math','Array','Object','String','Number','BigInt','Map','Set','JSON','Promise','console','process','Date','RegExp','Error']);

    const tokenRe = isPy
      ? /(#[^\n]*|"""[\s\S]*?"""|'''[\s\S]*?'''|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|@\w+|\b\d+(?:\.\d+)?\b|\b[A-Za-z_]\w*\b(?=\s*\()|\b[A-Za-z_]\w*\b)/g
      : /(\/\/[^\n]*|\/\*[\s\S]*?\*\/|^\s*#[^\n]*|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|`(?:\\.|[^`\\])*`|\b\d+(?:\.\d+)?(?:LL|ULL|UL|L|f)?\b|\b[A-Za-z_]\w*\b(?=\s*\()|\b[A-Za-z_]\w*\b)/gm;

    let out = '';
    let last = 0;
    let m;
    while ((m = tokenRe.exec(rawText)) !== null) {
      if (m.index > last) out += escT(rawText.slice(last, m.index));
      const tok = m[0];
      const safe = escT(tok);
      if ((isPy && tok.startsWith('#')) || (!isPy && (tok.startsWith('//') || tok.startsWith('/*')))) {
        out += `<span class="tk-cm">${safe}</span>`;
      } else if ((isCpp && /^\s*#/.test(tok)) || (isPy && tok.startsWith('@'))) {
        out += `<span class="tk-pp">${safe}</span>`;
      } else if (tok.startsWith('"') || tok.startsWith("'") || tok.startsWith('`')) {
        out += `<span class="tk-st">${safe}</span>`;
      } else if (/^\d/.test(tok)) {
        out += `<span class="tk-nu">${safe}</span>`;
      } else if (KW.has(tok)) {
        out += `<span class="tk-kw">${safe}</span>`;
      } else if (TY.has(tok)) {
        out += `<span class="tk-ty">${safe}</span>`;
      } else if (rawText[m.index + tok.length] === '(' || /^\s*\(/.test(rawText.slice(m.index + tok.length, m.index + tok.length + 4))) {
        out += `<span class="tk-fn">${safe}</span>`;
      } else {
        out += safe;
      }
      last = tokenRe.lastIndex;
    }
    if (last < rawText.length) out += escT(rawText.slice(last));
    return out;
  }

  // Group matching .inp/.in with .out/.ans files into logical test pair entries
  function parseTestPairKey(relPath) {
    const p = String(relPath || '').replace(/\\/g, '/');
    const m = p.match(/^(.+)\.(inp|in|out|ans)$/i);
    if (!m) return null;
    const ext = m[2].toLowerCase();
    const role = (ext === 'inp' || ext === 'in') ? 'inp' : 'out';
    const stem = m[1];
    // Extract readable label like "TEST 008" or "SAMPLE 01"
    const testDir = stem.match(/(?:^|\/)(test\s*\d+)\/([^/]+)$/i);
    const sampleFile = stem.match(/(?:^|\/)(sample\s*\d+)$/i);
    let label = stem.split('/').pop();
    let shortBadge = 'TST';
    let sortNum = 999999;
    if (testDir) {
      const tName = testDir[1].toUpperCase();
      const numM = tName.match(/\d+/);
      sortNum = numM ? parseInt(numM[0], 10) : 99999;
      label = `${tName.replace(/(\D+)(\d+)/, '$1 $2')} · ${testDir[2]}`;
      shortBadge = numM ? `T${numM[0].padStart(2, '0')}` : 'TST';
    } else if (sampleFile) {
      const sName = sampleFile[1].toUpperCase();
      const numM = sName.match(/\d+/);
      sortNum = numM ? parseInt(numM[0], 10) : 0;
      label = sName.replace(/(\D+)(\d+)/, '$1 $2');
      shortBadge = numM ? `S${numM[0].padStart(2, '0')}` : 'SMP';
    } else {
      const numM = label.match(/\d+/);
      if (numM) sortNum = parseInt(numM[0], 10);
    }
    return { key: stem.toLowerCase(), role, label, shortBadge, sortNum, isSample: /sample/i.test(stem) };
  }

  function pickRandomPoke(excludeId) {
    if (window.PokeDexRand && typeof window.PokeDexRand.pick === 'function') {
      return window.PokeDexRand.pick(excludeId);
    }
    const id = Math.floor(Math.random() * 1000) + 1;
    const code = `#${String(id).padStart(3, '0')}`;
    return {
      id,
      code,
      name: `Pokémon ${code}`,
      label: `${code} POKÉMON`,
      url: `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/${id}.png`,
      color: '#0EA5E9',
      glow: 'rgba(14,165,233,0.52)',
      soft: 'rgba(14,165,233,0.18)',
    };
  }

  function showZipPreviewModal(resolvedFiles, zipFilename, meta) {
    ensureZipPreviewCss();
    return new Promise((resolve) => {
      // Final safety net: guarantee unique normalized paths in Archive Inspector
      const uniqueFiles = [];
      const seenModalPaths = new Map();
      (resolvedFiles || []).forEach((f) => {
        if (!f || !f.name) return;
        const cleanName = String(f.name).replace(/\\/g, '/').replace(/^\/+/, '');
        const key = cleanName.toLowerCase();
        const entry = { name: cleanName, data: f.data };
        if (seenModalPaths.has(key)) {
          const prev = seenModalPaths.get(key);
          if (byteLenOf(entry.data) > 0 || byteLenOf(uniqueFiles[prev].data) === 0) uniqueFiles[prev] = entry;
        } else {
          seenModalPaths.set(key, uniqueFiles.length);
          uniqueFiles.push(entry);
        }
      });
      const items = uniqueFiles.map((f, idx) => ({
        idx,
        name: f.name,
        rel: f.name.includes('/') ? f.name.split('/').slice(1).join('/') : f.name,
        short: f.name.split('/').pop(),
        group: groupOfZipPath(f.name),
        data: f.data,
        size: byteLenOf(f.data),
        checked: true,
        badge: fileKindBadge(f.name),
        isBin: isBinaryFile(f.name),
      }));
      const collapsedGroups = new Set();
      const objUrls = [];
      const decodeText = (data) => {
        if (typeof data === 'string') return data;
        try { return new TextDecoder('utf-8').decode(data); } catch { return '[Không đọc được nội dung văn bản]'; }
      };
      const valIssues = validateArchiveItems(items, decodeText);
      const warnCount = valIssues.filter((v) => v.level === 'warn').length;

      let selectedRef = items.length ? { type: 'file', idx: 0 } : null;
      let query = '';
      let searchContent = false;
      let mdView = 'preview'; // 'preview' | 'source'
      let inFileQuery = '';
      let isFull = true;

      // Prefer README.md as initial opened file so users immediately see a crisp Preview document!
      const readmeIdx = items.findIndex((x) => /^readme\.md$/i.test(x.short));
      if (readmeIdx >= 0) selectedRef = { type: 'file', idx: readmeIdx };

      // Build paired view entries per group for .inp/.out test files
      function buildGroupEntries(list) {
        const pairMap = new Map();
        const others = [];
        list.forEach((it) => {
          const info = parseTestPairKey(it.rel);
          if (!info) {
            others.push({ type: 'file', item: it, sortNum: 0 });
            return;
          }
          if (!pairMap.has(info.key)) {
            pairMap.set(info.key, {
              type: 'pair',
              key: info.key,
              label: info.label,
              shortBadge: info.shortBadge,
              sortNum: info.sortNum,
              isSample: info.isSample,
              inp: null,
              out: null,
            });
          }
          pairMap.get(info.key)[info.role] = it;
        });
        const pairs = Array.from(pairMap.values()).sort((a, b) => {
          if (a.isSample !== b.isSample) return a.isSample ? -1 : 1;
          if (a.sortNum !== b.sortNum) return a.sortNum - b.sortNum;
          return a.label.localeCompare(b.label);
        });
        return [...pairs, ...others];
      }

      const totalAllBytes = items.reduce((s, x) => s + x.size, 0);
      const bd = document.createElement('div');
      bd.className = 'pkzp-bd is-full';
      bd.innerHTML = `
        <div class="pkzp-shell">
          <div class="pkzp-card" role="dialog" aria-modal="true" aria-label="Archive Inspector">
            <div class="pkzp-head">
              <div class="pkzp-head-l">
                <img class="pkzp-logo" src="assets/img/logomain.png" alt="PokéLab">
                <div>
                  <div class="pkzp-kicker">Archive Inspector</div>
                  <div class="pkzp-subbrand">PokéLab Studio</div>
                </div>
              </div>
              <div class="pkzp-head-c">
                <div class="pkzp-zipwrap" title="Bấm vào để đổi tên file .ZIP trước khi tải">
                  <i class="fa-solid fa-file-zipper" style="color:#64748B;font-size:12px;flex-shrink:0"></i>
                  <input type="text" class="pkzp-zipname-inp" data-el="zipname" value="${escHtml(zipFilename)}" spellcheck="false" aria-label="Tên file ZIP">
                  <i class="fa-solid fa-pen pkzp-zip-edit-ic" aria-hidden="true"></i>
                </div>
              </div>
              <div class="pkzp-head-r">
                <span class="pkzp-chip">${items.length} file</span>
                <span class="pkzp-chip">${fmtBytes(totalAllBytes)}</span>
                ${meta && meta.pdfCount ? `<span class="pkzp-chip">${meta.pdfCount} PDF</span>` : ''}
                <button type="button" class="pkzp-chip ${warnCount ? 'val-warn' : 'val-ok'}" data-act="validate" title="Xem báo cáo kiểm tra cấu trúc gói ZIP">
                  ${warnCount ? `⚠ ${warnCount} lưu ý` : '✓ Hợp lệ'}
                </button>
                <button type="button" class="pkzp-iconbtn" data-act="full" title="Thu về cửa sổ"><i class="fa-solid fa-compress"></i></button>
                <button type="button" class="pkzp-iconbtn x" data-act="close" aria-label="Đóng" title="Đóng (Esc)"><i class="fa-solid fa-xmark"></i></button>
              </div>
            </div>
            <div class="pkzp-main">
              <div class="pkzp-left">
                <div class="pkzp-tools">
                  <div class="pkzp-search-row">
                    <input type="search" class="pkzp-search" placeholder="Tìm file, đuôi, thư mục..." data-el="q">
                    <button type="button" class="pkzp-mini" data-act="scon" title="Tìm cả bên trong nội dung file văn bản">Nội dung</button>
                  </div>
                  <div class="pkzp-act-row">
                    <button type="button" class="pkzp-mini" data-act="all">Chọn hết</button>
                    <button type="button" class="pkzp-mini" data-act="none">Bỏ chọn</button>
                    <button type="button" class="pkzp-mini" data-act="expall" title="Mở rộng tất cả thư mục"><i class="fa-solid fa-angles-down"></i></button>
                    <button type="button" class="pkzp-mini" data-act="colall" title="Thu gọn các thư mục con"><i class="fa-solid fa-angles-up"></i></button>
                    <button type="button" class="pkzp-mini" data-act="validate">Kiểm tra</button>
                  </div>
                </div>
                <div class="pkzp-tree" data-el="tree"></div>
              </div>
              <div class="pkzp-right">
                <div class="pkzp-phead" data-el="phead"></div>
                <div class="pkzp-pbody" data-el="pbody"></div>
              </div>
            </div>
            <div class="pkzp-foot">
              <span class="pkzp-sum" data-el="sum"></span>
              <button type="button" class="pkzp-btn" data-act="close">Đóng</button>
              <button type="button" class="pkzp-btn hidden" data-act="dlall"><i class="fa-solid fa-box-archive"></i>Tải toàn bộ (${items.length})</button>
              <button type="button" class="pkzp-btn pri" data-act="dl"><i class="fa-solid fa-download"></i><span data-el="dlTxt">Tải đã chọn</span></button>
            </div>
          </div>
        </div>
      `;

      const treeEl = bd.querySelector('[data-el="tree"]');
      const pheadEl = bd.querySelector('[data-el="phead"]');
      const pbodyEl = bd.querySelector('[data-el="pbody"]');
      const sumEl = bd.querySelector('[data-el="sum"]');
      const dlBtn = bd.querySelector('[data-act="dl"]');
      const dlAllBtn = bd.querySelector('[data-act="dlall"]');
      const dlTxt = bd.querySelector('[data-el="dlTxt"]');
      const qInp = bd.querySelector('[data-el="q"]');
      const zipNameInp = bd.querySelector('[data-el="zipname"]');
      const fullBtn = bd.querySelector('[data-act="full"]');
      const sconBtn = bd.querySelector('[data-act="scon"]');

      const getFinalZipName = () => {
        const raw = (zipNameInp ? zipNameInp.value : zipFilename) || zipFilename || 'pokelab_package.zip';
        let clean = String(raw).trim().replace(/[\\/:*?"<>|]+/g, '_').replace(/\s+/g, '_');
        if (!clean) clean = 'pokelab_package.zip';
        if (!/\.zip$/i.test(clean)) clean += '.zip';
        return clean;
      };
      if (zipNameInp) {
        zipNameInp.addEventListener('blur', () => { zipNameInp.value = getFinalZipName(); });
        zipNameInp.addEventListener('keydown', (e) => {
          if (e.key === 'Enter') { e.preventDefault(); zipNameInp.blur(); }
        });
      }

      const cleanup = () => {
        objUrls.forEach((u) => { try { URL.revokeObjectURL(u); } catch {} });
        document.removeEventListener('keydown', onKey);
        bd.remove();
      };
      const done = (res) => { cleanup(); resolve(res); };
      const onKey = (e) => {
        if (e.key === 'Escape') done({ downloaded: false });
        else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'f') {
          const inp = pheadEl.querySelector('.pkzp-insearch');
          if (inp) { e.preventDefault(); inp.focus(); inp.select(); }
        }
      };
      document.addEventListener('keydown', onKey);

      function downloadSingle(it) {
        const mime = /\.pdf$/i.test(it.name) ? 'application/pdf'
          : /\.docx$/i.test(it.name) ? 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
          : 'application/octet-stream';
        const blob = it.data instanceof Blob ? it.data : new Blob([it.data], { type: mime });
        downloadBlob(blob, it.short);
      }

      function updateSummary() {
        const chosen = items.filter((x) => x.checked);
        const unchecked = items.length - chosen.length;
        const bytes = chosen.reduce((s, x) => s + x.size, 0);
        const statusStr = warnCount ? `Kiểm tra: ${warnCount} lưu ý` : 'Kiểm tra: Hợp lệ';
        sumEl.innerHTML = `<span>Đã chọn <b>${chosen.length}/${items.length}</b> file · ${fmtBytes(bytes)}</span>${unchecked ? `<span style="opacity:.7">(${unchecked} bỏ chọn)</span>` : ''}<span style="opacity:.6">· ${statusStr}</span>`;
        dlTxt.textContent = unchecked ? `Tải đã chọn (${chosen.length})` : `Tải gói .ZIP (${chosen.length})`;
        dlBtn.disabled = chosen.length === 0;
        dlAllBtn.classList.toggle('hidden', unchecked === 0);
      }

      function applyInFileHighlight(htmlStr, q) {
        const needle = (q || '').trim();
        if (needle.length < 2) return htmlStr;
        const re = new RegExp(`(${needle.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})`, 'gi');
        // Replace text outside HTML tags cleanly
        return htmlStr.replace(/(>[^<]+<)/g, (seg) => seg.replace(re, '<mark class="pkzp-hit">$1</mark>'));
      }

      function renderValidationPanel() {
        pheadEl.innerHTML = `
          <span class="pkzp-tag">CHECK</span>
          <span class="pkzp-ppath">Báo cáo kiểm tra cấu trúc ZIP</span>
          <span class="pkzp-meta-pill">${warnCount ? `${warnCount} cảnh báo` : '0 cảnh báo'}</span>
        `;
        pbodyEl.innerHTML = `
          <div class="pkzp-val-card">
            <h4 class="pkzp-val-h">${warnCount ? `<i class="fa-solid fa-triangle-exclamation" style="color:#EA580C"></i> Phát hiện ${warnCount} điểm cần lưu ý` : '<i class="fa-solid fa-circle-check" style="color:#16A34A"></i> Gói ZIP đạt kiểm tra toàn vẹn'}</h4>
            ${valIssues.map((v) => `
              <div class="pkzp-val-row ${v.level}">
                <i class="fa-solid ${v.level === 'ok' ? 'fa-circle-check' : 'fa-circle-exclamation'}"></i>
                <span>${escHtml(v.msg)}</span>
                ${v.idx != null ? `<button type="button" class="pkzp-val-jump" data-vjump="${v.idx}">Mở file</button>` : ''}
              </div>
            `).join('')}
          </div>
        `;
        pbodyEl.querySelectorAll('[data-vjump]').forEach((b) => {
          b.onclick = () => {
            selectedRef = { type: 'file', idx: Number(b.dataset.vjump) };
            inFileQuery = '';
            renderTree();
            renderPreviewPane();
          };
        });
      }

      function renderPreviewPane() {
        if (selectedRef && selectedRef.type === 'validate') {
          renderValidationPanel();
          return;
        }
        if (selectedRef && selectedRef.type === 'pair') {
          const pair = selectedRef.pair;
          const totalSz = (pair.inp ? pair.inp.size : 0) + (pair.out ? pair.out.size : 0);
          pheadEl.innerHTML = `
            <span class="pkzp-tag">${escHtml(pair.shortBadge)}</span>
            <span class="pkzp-ppath">${escHtml(pair.label)}</span>
            <span class="pkzp-meta-pill">UTF-8 · ${fmtBytes(totalSz)}</span>
          `;
          const paneHtml = (kind, it) => {
            if (!it) {
              return `<div class="pkzp-io-pane ${kind}"><div class="pkzp-io-head"><span class="lbl">${kind === 'inp' ? 'INPUT (.INP)' : 'OUTPUT (.OUT)'}</span></div><pre class="pkzp-io-code" style="opacity:.5">(Không có file)</pre></div>`;
            }
            const full = decodeText(it.data);
            const shown = full.length > 40000 ? full.slice(0, 40000) + `\n… (đã cắt bớt — file gốc ${fmtBytes(it.size)})` : (full || '(File rỗng)');
            return `<div class="pkzp-io-pane ${kind}">
              <div class="pkzp-io-head">
                <span class="pkzp-tag">${kind.toUpperCase()}</span>
                <span class="lbl" title="${escHtml(it.rel)}">${escHtml(it.short)}</span>
                <span class="pkzp-sz">${fmtBytes(it.size)}</span>
                <button type="button" class="pkzp-mini" data-iop="${kind}-copy">Copy</button>
                <button type="button" class="pkzp-mini" data-iop="${kind}-dl">Tải</button>
              </div>
              <pre class="pkzp-io-code">${escHtml(shown)}</pre>
            </div>`;
          };
          pbodyEl.innerHTML = `<div class="pkzp-io-grid">${paneHtml('inp', pair.inp)}${paneHtml('out', pair.out)}</div>`;
          [['inp', pair.inp], ['out', pair.out]].forEach(([k, it]) => {
            if (!it) return;
            const cBtn = pbodyEl.querySelector(`[data-iop="${k}-copy"]`);
            if (cBtn) cBtn.onclick = async () => {
              try { await navigator.clipboard.writeText(decodeText(it.data)); cBtn.textContent = 'Đã copy'; setTimeout(() => { cBtn.textContent = 'Copy'; }, 1000); } catch {}
            };
            const dBtn = pbodyEl.querySelector(`[data-iop="${k}-dl"]`);
            if (dBtn) dBtn.onclick = () => downloadSingle(it);
          });
          return;
        }
        const it = selectedRef && selectedRef.type === 'file' ? items.find((x) => x.idx === selectedRef.idx) : null;
        if (!it) {
          pheadEl.innerHTML = '<span class="pkzp-ppath" style="opacity:.6">Chọn 1 file bên trái để xem nội dung</span>';
          pbodyEl.innerHTML = '<div class="pkzp-bin"><i class="fa-regular fa-folder-open" style="font-size:2rem;opacity:.45"></i><div>Chọn file trong danh sách để xem trực tiếp</div></div>';
          return;
        }
        const isPdf = /\.pdf$/i.test(it.name);
        const isMd = /\.(md|markdown)$/i.test(it.name);
        const text = !it.isBin ? decodeText(it.data) : '';
        const lineCount = text ? text.split('\n').length : 0;

        pheadEl.innerHTML = `
          <span class="pkzp-tag">${it.badge.lbl}</span>
          <span class="pkzp-ppath" title="${escHtml(it.rel)}">${escHtml(it.rel)}</span>
          <span class="pkzp-meta-pill">${it.isBin ? 'Binary' : `UTF-8 · ${lineCount} dòng`} · ${fmtBytes(it.size)}</span>
          ${isMd ? `<div class="pkzp-seg"><button type="button" data-mdv="preview" class="${mdView === 'preview' ? 'on' : ''}">Preview</button><button type="button" data-mdv="source" class="${mdView === 'source' ? 'on' : ''}">Source</button></div>` : ''}
          ${!it.isBin ? `<input type="search" class="pkzp-insearch" placeholder="Tìm trong file…" value="${escHtml(inFileQuery)}">` : ''}
          ${!it.isBin ? '<button type="button" class="pkzp-mini" data-pa="copy">Copy</button>' : ''}
          <button type="button" class="pkzp-mini" data-pa="one">Tải riêng</button>
        `;
        const btnOne = pheadEl.querySelector('[data-pa="one"]');
        if (btnOne) btnOne.onclick = () => downloadSingle(it);
        pheadEl.querySelectorAll('[data-mdv]').forEach((b) => {
          b.onclick = () => { mdView = b.dataset.mdv; renderPreviewPane(); };
        });
        const inInp = pheadEl.querySelector('.pkzp-insearch');
        if (inInp) {
          inInp.addEventListener('input', () => {
            inFileQuery = inInp.value;
            renderFileBodyOnly();
          });
        }
        const btnCopy = pheadEl.querySelector('[data-pa="copy"]');
        if (btnCopy) {
          btnCopy.onclick = async () => {
            try { await navigator.clipboard.writeText(text); btnCopy.textContent = 'Đã copy ✓'; setTimeout(() => { btnCopy.textContent = 'Copy'; }, 1200); } catch {}
          };
        }

        function renderFileBodyOnly() {
          // Sleek custom pdf.js canvas PDF viewer (no ugly dark Chrome PDF bar!)
          if (isPdf) {
            renderSleekPdfInto(pbodyEl, it.data, it.short, () => downloadSingle(it), objUrls);
            return;
          }
          if (it.isBin) {
            pbodyEl.innerHTML = `<div class="pkzp-bin">
              <i class="fa-regular fa-file-word" style="font-size:2.4rem;color:#1E3A8A;opacity:.8"></i>
              <div style="font-family:'JetBrains Mono',monospace;font-weight:700;font-size:13.5px">${escHtml(it.short)}</div>
              <div style="font-size:12px;color:#64748B">Tệp nhị phân (${it.badge.lbl}) · ${fmtBytes(it.size)} · Tải riêng để mở bằng phần mềm chuyên dụng</div>
              <button type="button" class="pkzp-btn pri" data-bb="one"><i class="fa-solid fa-download"></i>Tải riêng file này</button>
            </div>`;
            const b1 = pbodyEl.querySelector('[data-bb="one"]');
            if (b1) b1.onclick = () => downloadSingle(it);
            return;
          }
          const MAX_SHOW = 80000;
          const truncated = text.length > MAX_SHOW;
          const shown = truncated ? text.slice(0, MAX_SHOW) : text;
          if (isMd && mdView === 'preview') {
            let html = `<div class="pkzp-md">${renderSimpleMarkdown(shown)}</div>`;
            if (inFileQuery.trim().length >= 2) html = applyInFileHighlight(html, inFileQuery);
            pbodyEl.innerHTML = html;
            return;
          }
          const linesCnt = shown ? shown.split('\n').length : 1;
          const lineNums = Array.from({ length: linesCnt }, (_, i) => i + 1).join('\n');
          let codeHtml = shown ? highlightZipCode(shown, it.short) : '(File rỗng)';
          if (inFileQuery.trim().length >= 2) codeHtml = applyInFileHighlight(`<span>${codeHtml}</span>`, inFileQuery);
          pbodyEl.innerHTML = `<div class="pkzp-pre"><div class="pkzp-ln" aria-hidden="true"></div><div class="pkzp-code-src"></div></div>${truncated ? `<div style="margin-top:10px;font-size:11px;color:#B45309;font-weight:600">Chỉ hiển thị 80.000 ký tự đầu (${fmtBytes(it.size)}). Bấm "Tải riêng" để xem đủ.</div>` : ''}`;
          pbodyEl.querySelector('.pkzp-ln').textContent = lineNums;
          pbodyEl.querySelector('.pkzp-code-src').innerHTML = codeHtml;
        }
        renderFileBodyOnly();
      }

      const rootFolderName = (items[0] && items[0].name.includes('/'))
        ? items[0].name.split('/')[0]
        : String(zipFilename || 'PACKAGE').replace(/\.zip$/i, '');

      function dirStyleFor(name, depth, isOpen) {
        const low = String(name || '').toLowerCase();
        if (depth === 0) return { color: '#1E3A8A', icon: 'fa-solid fa-box-archive' };
        if (low === '00_tong_hop') return { color: '#111827', icon: isOpen ? 'fa-solid fa-folder-open' : 'fa-solid fa-folder' };
        if (low === '01_de_thi') return { color: '#111827', icon: isOpen ? 'fa-solid fa-file-pdf' : 'fa-regular fa-folder' };
        if (low === '02_test_va_cham') return { color: '#047857', icon: isOpen ? 'fa-solid fa-flask-vial' : 'fa-solid fa-vials' };
        if (low === '03_code') return { color: '#4F46E5', icon: isOpen ? 'fa-solid fa-code' : 'fa-solid fa-laptop-code' };
        if (low === 'samples') return { color: '#0284C7', icon: isOpen ? 'fa-solid fa-folder-open' : 'fa-solid fa-folder' };
        if (low === 'tests') return { color: '#0D9488', icon: isOpen ? 'fa-solid fa-folder-open' : 'fa-solid fa-folder' };
        if (/^test\d+/i.test(low)) return { color: '#64748B', icon: isOpen ? 'fa-solid fa-folder-open' : 'fa-regular fa-folder' };
        return { color: '#D97706', icon: isOpen ? 'fa-solid fa-folder-open' : 'fa-solid fa-folder' };
      }

      function buildDirTree(list) {
        const root = { name: rootFolderName, path: '', depth: 0, dirs: new Map(), files: [] };
        list.forEach((it) => {
          const parts = String(it.rel || it.short).replace(/\\/g, '/').split('/').filter(Boolean);
          let cur = root;
          for (let i = 0; i < parts.length - 1; i++) {
            const seg = parts[i];
            const nextPath = cur.path ? `${cur.path}/${seg}` : seg;
            if (!cur.dirs.has(seg)) {
              cur.dirs.set(seg, { name: seg, path: nextPath, depth: cur.depth + 1, dirs: new Map(), files: [] });
            }
            cur = cur.dirs.get(seg);
          }
          cur.files.push(it);
        });
        return root;
      }

      function collectDirItems(node, out = []) {
        node.files.forEach((f) => out.push(f));
        node.dirs.forEach((d) => collectDirItems(d, out));
        return out;
      }

      function collectAllDirPaths(node, out = []) {
        if (node.path) out.push(node.path);
        node.dirs.forEach((d) => collectAllDirPaths(d, out));
        return out;
      }

      // Auto-collapse very large tests/ folders on initial open so the tree stays scannable
      {
        const initTree = buildDirTree(items);
        const autoWalk = (node) => {
          if (node.name.toLowerCase() === 'tests' && collectDirItems(node).length > 16) {
            collapsedGroups.add(node.path);
          }
          node.dirs.forEach(autoWalk);
        };
        autoWalk(initTree);
      }

      function sortDirNames(names) {
        const rank = (n) => {
          const l = n.toLowerCase();
          if (l === '00_tong_hop') return 0;
          if (l === '01_de_thi') return 1;
          if (l === '02_test_va_cham') return 2;
          if (l === '03_code') return 3;
          if (l === 'samples') return 4;
          if (l === 'tests') return 5;
          return 10;
        };
        return [...names].sort((a, b) => {
          const ra = rank(a), rb = rank(b);
          if (ra !== rb) return ra - rb;
          return a.localeCompare(b, undefined, { numeric: true, sensitivity: 'base' });
        });
      }

      function sortFilesNaturally(list) {
        const fRank = (f) => {
          const l = f.short.toLowerCase();
          if (l === 'readme.md' || l === 'readme.txt') return 0;
          if (l === 'thank_you.md') return 1;
          if (l.endsWith('_import.json')) return 2;
          return 10;
        };
        return [...list].sort((a, b) => {
          const ra = fRank(a), rb = fRank(b);
          if (ra !== rb) return ra - rb;
          return a.short.localeCompare(b.short, undefined, { numeric: true, sensitivity: 'base' });
        });
      }

      const PROB_BAND_COLORS = ['#1D4ED8', '#047857', '#B45309', '#6D28D9', '#0F766E', '#334155'];
      const probColorMap = new Map();
      function getProbBandColor(name) {
        if (String(name || '').toLowerCase() === '00_tong_hop') return '#111827';
        if (!probColorMap.has(name)) {
          probColorMap.set(name, PROB_BAND_COLORS[probColorMap.size % PROB_BAND_COLORS.length]);
        }
        return probColorMap.get(name);
      }

      function renderDirNode(node, parentEl, ql) {
        const allDesc = collectDirItems(node);
        const selCount = allDesc.filter((x) => x.checked).length;
        const isRoot = node.depth === 0;
        const isProbBand = node.depth === 1;
        const isCol = !ql && !isRoot && collapsedGroups.has(node.path);
        const st = dirStyleFor(node.name, node.depth, !isCol);
        const bandColor = isProbBand ? getProbBandColor(node.name) : st.color;

        const wrap = document.createElement('div');
        wrap.className = 'pkzp-dir';

        const hdr = document.createElement('div');
        hdr.className = `pkzp-dir-h${isRoot ? ' is-root' : ''}${isProbBand ? ' is-prob' : ''}`;
        hdr.dataset.dir = String(node.name || '').toLowerCase();
        hdr.style.setProperty('--dc', bandColor);
        hdr.title = node.path ? `${rootFolderName}/${node.path}/` : `${rootFolderName}/`;

        const chevHtml = isRoot
          ? `<span class="pkzp-chev is-open"><i class="fa-solid fa-chevron-right"></i></span>`
          : `<span class="pkzp-chev${!isCol ? ' is-open' : ''}"><i class="fa-solid fa-chevron-right"></i></span>`;
        hdr.innerHTML = `${chevHtml}<input type="checkbox" title="Chọn/bỏ cả thư mục này"><i class="pkzp-fic ${st.icon}"></i><span class="pkzp-dname">${escHtml(isRoot ? `${node.name}/` : node.name)}</span><span class="pkzp-dcnt">${allDesc.length}</span>`;

        const dChk = hdr.querySelector('input');
        dChk.checked = selCount === allDesc.length && allDesc.length > 0;
        dChk.indeterminate = selCount > 0 && selCount < allDesc.length;
        dChk.onclick = (e) => {
          e.stopPropagation();
          const next = dChk.checked;
          allDesc.forEach((x) => { x.checked = next; });
          renderTree();
        };

        hdr.onclick = () => {
          if (isRoot) return;
          if (collapsedGroups.has(node.path)) collapsedGroups.delete(node.path);
          else collapsedGroups.add(node.path);
          renderTree();
        };
        wrap.appendChild(hdr);

        if (!isCol) {
          const kids = document.createElement('div');
          kids.className = `pkzp-kids${isRoot ? ' is-root-kids' : ''}`;

          // 1. Subfolders first (VS Code Explorer order)
          const subNames = sortDirNames(Array.from(node.dirs.keys()));
          subNames.forEach((sn) => renderDirNode(node.dirs.get(sn), kids, ql));

          // 2. Direct files inside this folder (paired .inp/.out tests grouped cleanly)
          const entries = buildGroupEntries(sortFilesNaturally(node.files));
          entries.forEach((ent) => {
            if (ent.type === 'pair') {
              const bothOn = (!ent.inp || ent.inp.checked) && (!ent.out || ent.out.checked);
              const isSel = selectedRef && selectedRef.type === 'pair' && selectedRef.pair.key === ent.key;
              const card = document.createElement('div');
              card.className = `pkzp-pair-card${isSel ? ' on' : ''}${!bothOn ? ' is-off' : ''}`;
              card.innerHTML = `
                <input type="checkbox" ${bothOn ? 'checked' : ''} title="Chọn tải cặp test này">
                <span class="pkzp-tag">${escHtml(ent.shortBadge)}</span>
                <div class="pkzp-pair-info">
                  <div class="pkzp-pair-title" title="${escHtml(ent.label)}">${escHtml(ent.label)}</div>
                  <div class="pkzp-pair-pills">
                    ${ent.inp ? `<span class="pkzp-io-pill">I ${fmtBytes(ent.inp.size)}</span>` : ''}
                    ${ent.out ? `<span class="pkzp-io-pill">O ${fmtBytes(ent.out.size)}</span>` : ''}
                  </div>
                </div>
              `;
              const chk = card.querySelector('input');
              chk.onclick = (e) => {
                e.stopPropagation();
                if (ent.inp) ent.inp.checked = chk.checked;
                if (ent.out) ent.out.checked = chk.checked;
                renderTree();
              };
              card.onclick = () => {
                selectedRef = { type: 'pair', pair: ent };
                inFileQuery = '';
                renderTree();
                renderPreviewPane();
              };
              kids.appendChild(card);
              return;
            }
            const it = ent.item;
            const isSel = selectedRef && selectedRef.type === 'file' && selectedRef.idx === it.idx;
            const row = document.createElement('div');
            row.className = `pkzp-row${isSel ? ' on' : ''}${!it.checked ? ' is-off' : ''}`;
            row.innerHTML = `<input type="checkbox" ${it.checked ? 'checked' : ''} title="Chọn tải file này"><span class="pkzp-tag">${it.badge.lbl}</span><span class="pkzp-name" title="${escHtml(it.rel)}">${escHtml(it.short)}</span><span class="pkzp-sz">${fmtBytes(it.size)}</span>`;
            const chk = row.querySelector('input');
            chk.onclick = (e) => {
              e.stopPropagation();
              it.checked = chk.checked;
              renderTree();
            };
            row.onclick = () => {
              selectedRef = { type: 'file', idx: it.idx };
              inFileQuery = '';
              renderTree();
              renderPreviewPane();
            };
            kids.appendChild(row);
          });

          wrap.appendChild(kids);
        }

        parentEl.appendChild(wrap);
      }

      function renderTree() {
        const ql = query.trim().toLowerCase();
        const filtered = ql
          ? items.filter((x) => {
            if (x.rel.toLowerCase().includes(ql) || x.name.toLowerCase().includes(ql)) return true;
            if (searchContent && !x.isBin && x.size < 200000) {
              return decodeText(x.data).toLowerCase().includes(ql);
            }
            return false;
          })
          : items;
        treeEl.innerHTML = '';
        if (!filtered.length) {
          treeEl.innerHTML = '<div style="padding:18px;text-align:center;font-size:12px;color:#6B7280">Không có file khớp bộ lọc.</div>';
          updateSummary();
          return;
        }
        const rootNode = buildDirTree(filtered);
        renderDirNode(rootNode, treeEl, ql);
        updateSummary();
      }

      bd.addEventListener('click', (e) => { if (e.target === bd) done({ downloaded: false }); });
      bd.querySelectorAll('[data-act="close"]').forEach((b) => { b.onclick = () => done({ downloaded: false }); });
      bd.querySelector('[data-act="all"]').onclick = () => { items.forEach((x) => { x.checked = true; }); renderTree(); };
      bd.querySelector('[data-act="none"]').onclick = () => { items.forEach((x) => { x.checked = false; }); renderTree(); };
      bd.querySelector('[data-act="expall"]').onclick = () => { collapsedGroups.clear(); renderTree(); };
      bd.querySelector('[data-act="colall"]').onclick = () => {
        const rootNode = buildDirTree(items);
        collapsedGroups.clear();
        collectAllDirPaths(rootNode).forEach((p) => { if (p.includes('/')) collapsedGroups.add(p); });
        renderTree();
      };
      bd.querySelectorAll('[data-act="validate"]').forEach((b) => {
        b.onclick = () => { selectedRef = { type: 'validate' }; renderTree(); renderPreviewPane(); };
      });
      fullBtn.onclick = () => {
        isFull = !isFull;
        bd.classList.toggle('is-full', isFull);
        fullBtn.innerHTML = isFull ? '<i class="fa-solid fa-compress"></i>' : '<i class="fa-solid fa-expand"></i>';
        fullBtn.title = isFull ? 'Thu về cửa sổ' : 'Mở rộng toàn màn hình';
      };
      sconBtn.onclick = () => {
        searchContent = !searchContent;
        sconBtn.classList.toggle('on', searchContent);
        renderTree();
      };
      qInp.addEventListener('input', () => { query = qInp.value; renderTree(); });
      dlBtn.onclick = () => {
        const chosen = items.filter((x) => x.checked).map((x) => ({ name: x.name, data: x.data }));
        if (!chosen.length) return;
        downloadBlob(buildZipBlob(chosen), getFinalZipName());
        done({ downloaded: true, fileCount: chosen.length });
      };
      dlAllBtn.onclick = () => {
        const all = items.map((x) => ({ name: x.name, data: x.data }));
        downloadBlob(buildZipBlob(all), getFinalZipName());
        done({ downloaded: true, fileCount: all.length });
      };

      document.body.appendChild(bd);
      renderTree();
      renderPreviewPane();
    });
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

  // Multi-folder / multi-problem ZIP Scope Picker Modal with unique [FolderIdx]_[Code] naming!
  function ensureZipScopeCss() {
    if (document.getElementById('pkZipScopeCss')) return;
    const s = document.createElement('style');
    s.id = 'pkZipScopeCss';
    s.textContent = `
      .pkzs-bd{position:fixed;inset:0;z-index:99996;display:flex;align-items:center;justify-content:center;padding:16px;background:rgba(15,23,42,.54);backdrop-filter:blur(6px);font-family:'Be Vietnam Pro',system-ui,sans-serif}
      .pkzs-bd,.pkzs-bd *{box-sizing:border-box}
      .pkzs-card{width:min(680px,95vw);max-height:min(760px,90vh);display:flex;flex-direction:column;background:#FFFFFF;color:#202631;border:1px solid #D1D5DB;border-radius:12px;overflow:hidden;box-shadow:0 28px 72px -18px rgba(15,23,42,.38)}
      html[data-theme="dark"] .pkzs-card{background:#0F172A;color:#E2E8F0;border-color:rgba(148,163,184,.28)}
      .pkzs-head{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:13px 16px;border-bottom:1px solid #E5E7EB}
      html[data-theme="dark"] .pkzs-head{background:#111827;border-bottom-color:rgba(148,163,184,.2)}
      .pkzs-head h3{margin:0;font-size:15px;font-weight:700;display:flex;align-items:center;gap:8px}
      .pkzs-head h3 i{color:#1E3A8A}html[data-theme="dark"] .pkzs-head h3 i{color:#7DD3FC}
      .pkzs-sub{font-size:11.5px;color:#5B6472;margin-top:2px}html[data-theme="dark"] .pkzs-sub{color:#94A3B8}
      .pkzs-x{width:30px;height:30px;border-radius:7px;border:0;background:transparent;color:#64748B;cursor:pointer;font-size:14px}
      .pkzs-x:hover{background:#FEE2E2;color:#DC2626}
      .pkzs-bar{padding:10px 16px;background:#F8F9FB;border-bottom:1px solid #E5E7EB;display:flex;flex-direction:column;gap:8px}
      html[data-theme="dark"] .pkzs-bar{background:#111827;border-bottom-color:rgba(148,163,184,.18)}
      .pkzs-chips{display:flex;flex-wrap:wrap;gap:6px}
      .pkzs-chip{border:1px solid #D1D5DB;background:#FFFFFF;color:#374151;border-radius:7px;padding:4px 10px;font-size:11.5px;font-weight:600;cursor:pointer;transition:all .12s}
      .pkzs-chip:hover{border-color:#1E3A8A;color:#1E3A8A;background:#EFF4FC}
      .pkzs-chip.on{background:#1E3A8A;border-color:#1E3A8A;color:#FFFFFF}
      html[data-theme="dark"] .pkzs-chip{background:#1E293B;border-color:rgba(148,163,184,.28);color:#CBD5E1}
      html[data-theme="dark"] .pkzs-chip.on{background:#2563EB;border-color:#3B82F6;color:#FFFFFF}
      .pkzs-search{width:100%;height:32px;border:1px solid #D1D5DB;border-radius:7px;padding:0 10px;font-size:12px;background:#FFFFFF;color:#202631;outline:none}
      .pkzs-search:focus{border-color:#1E3A8A;box-shadow:0 0 0 2.5px rgba(30,58,138,.12)}
      html[data-theme="dark"] .pkzs-search{background:#0B1120;border-color:rgba(148,163,184,.3);color:#F1F5F9}
      .pkzs-list{flex:1;min-height:180px;overflow:auto;padding:8px 14px}
      .pkzs-fgrp{border:1px solid #E5E7EB;border-radius:9px;margin-bottom:8px;overflow:hidden;background:#FFFFFF}
      html[data-theme="dark"] .pkzs-fgrp{border-color:rgba(148,163,184,.2);background:#0F172A}
      .pkzs-fhead{display:flex;align-items:center;gap:8px;padding:8px 11px;background:#F8F9FB;border-bottom:1px solid #E5E7EB;cursor:pointer;user-select:none}
      .pkzs-fhead.col{border-bottom:0}
      html[data-theme="dark"] .pkzs-fhead{background:#162036;border-bottom-color:rgba(148,163,184,.18)}
      .pkzs-fhead input,.pkzs-prow input{accent-color:#1E3A8A;width:14px;height:14px;margin:0;cursor:pointer;flex-shrink:0}
      .pkzs-fnum{font-family:'JetBrains Mono',monospace;font-size:10px;font-weight:700;padding:1.5px 6px;border-radius:5px;background:#EFF4FC;color:#1E3A8A;border:1px solid rgba(30,58,138,.18)}
      html[data-theme="dark"] .pkzs-fnum{background:rgba(56,189,248,.16);color:#7DD3FC;border-color:rgba(56,189,248,.3)}
      .pkzs-fname{font-size:12.5px;font-weight:700;flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
      .pkzs-fcnt{font-family:'JetBrains Mono',monospace;font-size:10.5px;color:#6B7280}
      .pkzs-prow{display:flex;align-items:center;gap:9px;padding:7px 12px 7px 26px;border-top:1px solid #F1F5F9;cursor:pointer;font-size:12.2px}
      .pkzs-prow:first-child{border-top:0}
      .pkzs-prow:hover{background:#F5F6F8}
      html[data-theme="dark"] .pkzs-prow{border-top-color:rgba(148,163,184,.1)}
      html[data-theme="dark"] .pkzs-prow:hover{background:#162036}
      .pkzs-code{font-family:'JetBrains Mono',monospace;font-size:10.5px;font-weight:700;padding:2px 6px;border-radius:5px;background:#F1F5F9;color:#334155;border:1px solid #E2E8F0;white-space:nowrap;flex-shrink:0}
      .pkzs-code.dup{background:#FFF7ED;color:#9A3412;border-color:#FDBA74}
      html[data-theme="dark"] .pkzs-code{background:#1E293B;color:#CBD5E1;border-color:rgba(148,163,184,.25)}
      html[data-theme="dark"] .pkzs-code.dup{background:rgba(234,88,12,.18);color:#FDBA74;border-color:rgba(251,146,60,.4)}
      .pkzs-ptitle{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-weight:500}
      .pkzs-out{padding:10px 16px;border-top:1px solid #E5E7EB;background:#F8F9FB;display:flex;flex-direction:column;gap:5px}
      html[data-theme="dark"] .pkzs-out{background:#111827;border-top-color:rgba(148,163,184,.2)}
      .pkzs-out label{font-size:11px;font-weight:600;color:#5B6472;display:flex;align-items:center;justify-content:space-between;gap:8px}
      html[data-theme="dark"] .pkzs-out label{color:#94A3B8}
      .pkzs-out input{width:100%;height:32px;border:1px solid #D1D5DB;border-radius:7px;padding:0 10px;font-family:'JetBrains Mono',monospace;font-size:12px;font-weight:700;color:#1E3A8A;background:#FFFFFF;outline:none}
      .pkzs-out input:focus{border-color:#1E3A8A}
      html[data-theme="dark"] .pkzs-out input{background:#0B1120;border-color:rgba(148,163,184,.3);color:#7DD3FC}
      .pkzs-foot{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:11px 16px;border-top:1px solid #E5E7EB;background:#FFFFFF}
      html[data-theme="dark"] .pkzs-foot{background:#111827;border-top-color:rgba(148,163,184,.2)}
      .pkzs-sum{font-size:12px;color:#475569;font-weight:600}
      html[data-theme="dark"] .pkzs-sum{color:#CBD5E1}
      .pkzs-btn{padding:7px 14px;border-radius:7px;border:1px solid #D1D5DB;background:#FFFFFF;color:#202631;font-size:12px;font-weight:600;cursor:pointer}
      .pkzs-btn:hover{background:#F5F6F8}
      .pkzs-btn.pri{background:#1E3A8A;border-color:#172554;color:#FFFFFF;font-weight:700}
      .pkzs-btn.pri:hover{background:#172554}
      .pkzs-btn.pri:disabled{opacity:.45;cursor:not-allowed}
      html[data-theme="dark"] .pkzs-btn{background:#1E293B;border-color:rgba(148,163,184,.3);color:#E2E8F0}
      html[data-theme="dark"] .pkzs-btn.pri{background:#2563EB;border-color:#3B82F6;color:#FFFFFF}
    `;
    document.head.appendChild(s);
  }

  function openZipScopePicker() {
    const bridge = window.__aiStudioBridge;
    const rawBundle = bridge && typeof bridge.getExportBundle === 'function' ? bridge.getExportBundle() : null;
    if (!rawBundle || !Array.isArray(rawBundle.folders) || !rawBundle.folders.length) {
      downloadContestZip({ scope: 'folder', autoToast: true }).catch((err) => {
        showZipToast('Không tạo được gói .ZIP: ' + (err.message || err), 'err');
      });
      return;
    }

    ensureZipScopeCss();
    const activeFi = rawBundle.activeFolderIdx || 0;
    const activePi = rawBundle.activeProblemIdx || 0;
    const allItems = [];
    rawBundle.folders.forEach((f, fi) => {
      (f.problems || []).forEach((pr, pi) => {
        const meta = (pr && pr.state && pr.state.meta) || {};
        const norm = pr && pr.state ? normalizeProblemFromState(pr.state, pr.name, allItems.length) : readCurrentProblemFromPage();
        allItems.push({
          key: `${fi}:${pi}`,
          fi,
          pi,
          folderName: f.name || `Thư mục ${fi + 1}`,
          folderMeta: f.examMeta || {},
          rawProb: pr,
          prob: norm,
          rawCode: safeSlug(meta['f-code'] || norm.code, `BAI${pi + 1}`).toUpperCase(),
          title: meta['f-title'] || norm.title || pr.name || `Bài ${pi + 1}`,
          checked: fi === activeFi,
        });
      });
    });

    const collapsed = new Set();
    let q = '';
    let userEditedPrefix = false;

    const bd = document.createElement('div');
    bd.className = 'pkzs-bd';
    bd.innerHTML = `
      <div class="pkzs-card" role="dialog" aria-modal="true" aria-label="Chọn bài xuất gói ZIP">
        <div class="pkzs-head">
          <div>
            <h3><i class="fa-solid fa-boxes-stacked"></i> Chọn bài xuất gói .ZIP</h3>
            <div class="pkzs-sub">Chọn từ thư mục hiện tại, thư mục khác hoặc tích chọn lẻ từng bài. Trùng mã giữa các thư mục sẽ tự thêm <code>[STT]_[Mã bài]</code>.</div>
          </div>
          <button type="button" class="pkzs-x" data-act="close" aria-label="Đóng">✕</button>
        </div>
        <div class="pkzs-bar">
          <div class="pkzs-chips">
            <button type="button" class="pkzs-chip on" data-sc="folder">Thư mục hiện tại</button>
            <button type="button" class="pkzs-chip" data-sc="all">Tất cả thư mục</button>
            <button type="button" class="pkzs-chip" data-sc="current">Chỉ bài đang mở</button>
            <button type="button" class="pkzs-chip" data-sc="none">Bỏ chọn hết</button>
          </div>
          <input type="search" class="pkzs-search" data-el="q" placeholder="Tìm theo mã bài, tên bài, tên thư mục…">
        </div>
        <div class="pkzs-list" data-el="list"></div>
        <div class="pkzs-out">
          <label>
            <span>Tên gói (luôn kèm mã bài — tự đổi sang <code>01_MÃ</code> khi trùng)</span>
            <span data-el="dupHint" style="color:#B45309"></span>
          </label>
          <input type="text" data-el="prefix" spellcheck="false">
        </div>
        <div class="pkzs-foot">
          <span class="pkzs-sum" data-el="sum"></span>
          <div style="display:flex;gap:8px">
            <button type="button" class="pkzs-btn" data-act="close">Hủy</button>
            <button type="button" class="pkzs-btn pri" data-act="go"><i class="fa-solid fa-eye"></i> <span data-el="goTxt">Tạo &amp; Xem trước .ZIP</span></button>
          </div>
        </div>
      </div>
    `;

    const listEl = bd.querySelector('[data-el="list"]');
    const qInp = bd.querySelector('[data-el="q"]');
    const pfxInp = bd.querySelector('[data-el="prefix"]');
    const dupHint = bd.querySelector('[data-el="dupHint"]');
    const sumEl = bd.querySelector('[data-el="sum"]');
    const goBtn = bd.querySelector('[data-act="go"]');
    const goTxt = bd.querySelector('[data-el="goTxt"]');

    const close = () => { document.removeEventListener('keydown', onKey); bd.remove(); };
    const onKey = (e) => { if (e.key === 'Escape') close(); };
    document.addEventListener('keydown', onKey);

    const getAssigned = () => assignUniqueExportCodes(allItems.filter((x) => x.checked));

    const refreshSummary = () => {
      const assigned = getAssigned();
      const folderSet = new Set(assigned.map((a) => a.fi));
      const dupCnt = assigned.filter((a) => a.collided).length;
      sumEl.textContent = `Đã chọn ${assigned.length} bài từ ${folderSet.size} thư mục`;
      dupHint.textContent = dupCnt ? `Phát hiện ${dupCnt} bài trùng mã — đã tự gắn tiền tố thư mục!` : '';
      goBtn.disabled = assigned.length === 0;
      goTxt.textContent = `Tạo & Xem trước .ZIP (${assigned.length} bài)`;
      if (!userEditedPrefix) {
        pfxInp.value = assigned.length ? buildPackagePrefix(assigned) : '';
      }
      return assigned;
    };

    let cachedBundles = [];
    const testBindings = {};
    const render = () => {
      const assignedMap = new Map(getAssigned().map((a) => [a.key, a]));
      const ql = q.trim().toLowerCase();
      listEl.innerHTML = '';
      rawBundle.folders.forEach((f, fi) => {
        const fItems = allItems.filter((x) => x.fi === fi && (!ql || `${x.folderName} ${x.rawCode} ${x.title}`.toLowerCase().includes(ql)));
        if (!fItems.length) return;
        const allFItems = allItems.filter((x) => x.fi === fi);
        const selCnt = allFItems.filter((x) => x.checked).length;
        const isCol = !ql && collapsed.has(fi);
        const fNum = String(fi + 1).padStart(2, '0');
        const grp = document.createElement('div');
        grp.className = 'pkzs-fgrp';
        grp.innerHTML = `
          <div class="pkzs-fhead${isCol ? ' col' : ''}">
            <span style="width:12px;display:inline-block">${isCol ? '▸' : '▾'}</span>
            <input type="checkbox" ${selCnt === allFItems.length && selCnt > 0 ? 'checked' : ''} data-fchk="${fi}">
            <span class="pkzs-fnum">#${fNum}</span>
            <span class="pkzs-fname">${escHtml(f.name || `Thư mục ${fi + 1}`)}${fi === activeFi ? ' <small style="color:#1E3A8A;font-weight:600">(đang mở)</small>' : ''}</span>
            <span class="pkzs-fcnt">${selCnt}/${allFItems.length} bài</span>
          </div>
          ${isCol ? '' : fItems.map((it) => {
            const asg = assignedMap.get(it.key);
            const showCode = asg ? asg.exportCode : it.rawCode;
            const isDup = !!(asg && asg.collided);
            let testCtrl = '';
            if (cachedBundles.length) {
              if (!Object.prototype.hasOwnProperty.call(testBindings, it.key)) {
                const hit = (window.PokeTestRelay && typeof window.PokeTestRelay.findBestTestBundle === 'function')
                  ? window.PokeTestRelay.findBestTestBundle(cachedBundles, {
                    fi: it.fi, pi: it.pi, folderName: it.folderName, rawCode: it.rawCode, code: showCode, title: it.title,
                  })
                  : null;
                testBindings[it.key] = hit ? hit.bundle.key : '__none__';
              }
              const curVal = testBindings[it.key];
              const isMatched = curVal && curVal !== '__none__';
              const optsHtml = `<option value="__none__"${!isMatched ? ' selected' : ''}>Không kèm test</option>` +
                cachedBundles.map((b) => {
                  const tag = `${b.problemCode}${b.folderName ? ` · ${b.folderName}` : ''} (${b.testCount || 0} test${b.cloudMode === 'supabase' ? ' · Cloud' : ''})`;
                  return `<option value="${escHtml(b.key)}"${curVal === b.key ? ' selected' : ''}>${escHtml(tag)}</option>`;
                }).join('');
              testCtrl = `<select class="pkzs-test-sel${isMatched ? ' on' : ''}" data-tsel="${it.key}" title="Chọn bộ test ghép vào thư mục ${escHtml(showCode)}" style="font-family:'JetBrains Mono',monospace;font-size:11px;font-weight:600;padding:2px 6px;border-radius:6px;max-width:210px;border:1px solid ${isMatched ? '#A7F3D0' : '#D1D5DB'};background:${isMatched ? '#ECFDF5' : '#FFFFFF'};color:${isMatched ? '#047857' : '#64748B'};cursor:pointer;flex-shrink:0">${optsHtml}</select>`;
            }
            return `<label class="pkzs-prow">
              <input type="checkbox" ${it.checked ? 'checked' : ''} data-pchk="${it.key}">
              <span class="pkzs-code${isDup ? ' dup' : ''}" title="${isDup ? 'Trùng mã với thư mục khác — tự thêm số thứ tự thư mục' : 'Mã bài xuất file'}">${escHtml(showCode)}</span>
              <span class="pkzs-ptitle">${escHtml(it.title)}</span>
              ${testCtrl}
            </label>`;
          }).join('')}
        `;
        const fChk = grp.querySelector(`[data-fchk="${fi}"]`);
        fChk.indeterminate = selCnt > 0 && selCnt < allFItems.length;
        fChk.onclick = (e) => {
          e.stopPropagation();
          allFItems.forEach((x) => { x.checked = fChk.checked; });
          render();
        };
        grp.querySelector('.pkzs-fhead').onclick = (e) => {
          if (e.target === fChk) return;
          if (collapsed.has(fi)) collapsed.delete(fi);
          else collapsed.add(fi);
          render();
        };
        grp.querySelectorAll('[data-pchk]').forEach((chk) => {
          chk.onchange = () => {
            const found = allItems.find((x) => x.key === chk.dataset.pchk);
            if (found) found.checked = chk.checked;
            render();
          };
        });
        grp.querySelectorAll('[data-tsel]').forEach((sel) => {
          sel.onclick = (e) => e.stopPropagation();
          sel.onchange = (e) => {
            e.stopPropagation();
            testBindings[sel.dataset.tsel] = sel.value;
            render();
          };
        });
        listEl.appendChild(grp);
      });
      refreshSummary();
    };

    bd.addEventListener('click', (e) => { if (e.target === bd) close(); });
    bd.querySelectorAll('[data-act="close"]').forEach((b) => { b.onclick = close; });
    bd.querySelectorAll('[data-sc]').forEach((btn) => {
      btn.onclick = () => {
        bd.querySelectorAll('[data-sc]').forEach((b) => b.classList.toggle('on', b === btn));
        const sc = btn.dataset.sc;
        userEditedPrefix = false;
        allItems.forEach((x) => {
          x.checked = sc === 'all' ? true
            : sc === 'folder' ? x.fi === activeFi
            : sc === 'current' ? (x.fi === activeFi && x.pi === activePi)
            : false;
        });
        render();
      };
    });
    qInp.addEventListener('input', () => { q = qInp.value; render(); });
    pfxInp.addEventListener('input', () => { userEditedPrefix = true; });
    goBtn.onclick = () => {
      const assigned = getAssigned();
      if (!assigned.length) return;
      const defaultPfx = buildPackagePrefix(assigned);
      let pkgName = safeSlug(pfxInp.value || defaultPfx, defaultPfx).toUpperCase();
      // Always guarantee at least the primary problem code is present in the ZIP filename!
      const mustCode = assigned[0].exportCode;
      if (!pkgName.includes(mustCode) && !assigned.some((a) => pkgName.includes(a.exportCode))) {
        pkgName = `${pkgName}_${defaultPfx}`;
      }
      // Build exact problems array with assigned unique exportCodes
      const pickedProbs = assigned.map((a) => Object.assign({}, a.prob, { code: a.exportCode }));
      // Build clean importable JSON preserving exact selected folders & problems
      const groupedFolders = new Map();
      assigned.forEach((a) => {
        if (!groupedFolders.has(a.fi)) {
          const origF = rawBundle.folders[a.fi];
          groupedFolders.set(a.fi, {
            name: origF.name || a.folderName,
            color: origF.color || '#2563EB',
            activeProblemIdx: 0,
            examMeta: origF.examMeta || {},
            problems: [],
          });
        }
        if (a.rawProb) groupedFolders.get(a.fi).problems.push(a.rawProb);
      });
      const firstFMeta = rawBundle.folders[assigned[0].fi]?.examMeta || {};
      const customBundle = {
        scope: 'custom',
        slug: pkgName,
        title: pickedProbs.length === 1 ? (pickedProbs[0].title || pkgName) : pkgName,
        examMeta: firstFMeta,
        problems: pickedProbs,
        selectedRefs: assigned.map((a) => ({ fi: a.fi, pi: a.pi })),
        testBindings: Object.assign({}, testBindings),
        importJson: { version: 2, folders: Array.from(groupedFolders.values()) },
      };
      close();
      showZipToast(`Đang chuẩn bị gói ${pkgName} (${pickedProbs.length} bài)…`, 'run', { pct: 5, reset: true, pkgName });
      downloadContestZip({
        customBundle,
        pkgName,
        code: pickedProbs.length === 1 ? pickedProbs[0].code : pkgName,
        examMeta: firstFMeta,
        autoToast: true,
      }).catch((err) => {
        showZipToast('Không tạo được gói .ZIP: ' + (err.message || err), 'err');
      });
    };

    document.body.appendChild(bd);
    render();
    // Hydrate smart test bundle selector from shared IndexedDB (`pokelab_test_cache`)
    if (window.PokeTestRelay && typeof window.PokeTestRelay.listLocalTestBundles === 'function') {
      window.PokeTestRelay.listLocalTestBundles().then((rows) => {
        cachedBundles = (rows || []).filter((r) => r && Array.isArray(r.tests) && r.tests.length);
        if (cachedBundles.length && bd.parentElement) render();
      }).catch(() => {});
    }
  }

  // Open multi-folder Scope Picker for ZIP; keep 1-click direct export for DOCX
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
    openZipScopePicker();
  }

  // Pure-JS ZIP reader (supports STORE=0 & DEFLATE=8 via DecompressionStream) so server ZIPs can preview in modal!
  async function unpackZipBlobForPreview(blob) {
    const ab = await blob.arrayBuffer();
    const u8 = new Uint8Array(ab);
    const dv = new DataView(ab);
    let eocd = -1;
    const minPos = Math.max(0, u8.length - 65558);
    for (let i = u8.length - 22; i >= minPos; i--) {
      if (dv.getUint32(i, true) === 0x06054b50) { eocd = i; break; }
    }
    if (eocd < 0) throw new Error('Không đọc được cấu trúc ZIP.');
    const count = dv.getUint16(eocd + 10, true);
    let off = dv.getUint32(eocd + 16, true);
    const td = new TextDecoder('utf-8');
    const out = [];
    for (let i = 0; i < count; i++) {
      if (off + 46 > u8.length || dv.getUint32(off, true) !== 0x02014b50) break;
      const method = dv.getUint16(off + 10, true);
      const compSize = dv.getUint32(off + 20, true);
      const nameLen = dv.getUint16(off + 28, true);
      const extraLen = dv.getUint16(off + 30, true);
      const commentLen = dv.getUint16(off + 32, true);
      const lfhOff = dv.getUint32(off + 42, true);
      const name = td.decode(u8.subarray(off + 46, off + 46 + nameLen));
      off += 46 + nameLen + extraLen + commentLen;
      if (!name || name.endsWith('/')) continue;
      if (lfhOff + 30 > u8.length || dv.getUint32(lfhOff, true) !== 0x04034b50) continue;
      const lfhNameLen = dv.getUint16(lfhOff + 26, true);
      const lfhExtraLen = dv.getUint16(lfhOff + 28, true);
      const dataStart = lfhOff + 30 + lfhNameLen + lfhExtraLen;
      const compSlice = u8.subarray(dataStart, dataStart + compSize);
      let rawBytes;
      if (method === 0) {
        rawBytes = compSlice.slice();
      } else if (method === 8 && typeof DecompressionStream !== 'undefined') {
        const ds = new DecompressionStream('deflate-raw');
        const stream = new Blob([compSlice]).stream().pipeThrough(ds);
        rawBytes = new Uint8Array(await new Response(stream).arrayBuffer());
      } else {
        throw new Error(`Không hỗ trợ nén ZIP method ${method}`);
      }
      out.push({ name, data: rawBytes });
    }
    return out;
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
    showZipPreviewModal,
    unpackZipBlobForPreview,
    openPackageModal,
    openZipScopePicker,
  };
})();
