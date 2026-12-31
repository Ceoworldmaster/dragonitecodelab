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
    const docOptsBase = { examMeta: bundle.examMeta, docTitle: bundle.title, pageBreakEach, efCfg: o.efCfg, qrBytes: o.qrBytes };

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
    if ((state === 'ok' || state === 'err') && typeof window.showPokeToast === 'function') {
      clearTimeout(zipToastTimer);
      if (zipToastEl) { zipToastEl.remove(); zipToastEl = null; }
      window.showPokeToast(msg, { tone: state === 'ok' ? 'ok' : 'err', duration: state === 'ok' ? 4000 : 6000 });
      return;
    }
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
    const efCfgForDocx = readExamFooterConfig();
    const qrBytesForDocx = await fetchQrBytesForDocx(efCfgForDocx);
    const { code, filePrefix, probs, files, problemCount, hasAnySol, hasEditorial } = buildContestPackageFiles(
      Object.assign({}, o, { efCfg: efCfgForDocx, qrBytes: qrBytesForDocx })
    );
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

    onProg('Đang tạo README.txt & nén gói .ZIP…');
    // Build accurate README.txt reflecting the EXACT files actually present in this package!
    const preResolved = await resolveFilesForZip(files);
    const readmeIdx = preResolved.findIndex((f) => f.name === `${code}/README.txt`);
    if (readmeIdx >= 0) preResolved.splice(readmeIdx, 1);

    const names = preResolved.map((f) => f.name);
    const relOf = (n) => n.startsWith(`${code}/`) ? n.slice(code.length + 1) : n;
    const relNames = names.map(relOf);
    const deThiFiles = relNames.filter((r) => r.startsWith('01_De_Thi/'));
    const testFiles = relNames.filter((r) => r.startsWith('02_Test_Va_Cham/'));
    const codeFiles = relNames.filter((r) => r.startsWith('03_Code/'));
    const rootExtras = relNames.filter((r) => !r.includes('/') && r !== 'README.txt');
    const samplePairs = testFiles.filter((r) => /\/samples\/.+\.inp$/i.test(`/${r}`)).length;
    const genTestPairs = testFiles.filter((r) => /\/tests\/TEST\d+\/.+\.inp$/i.test(`/${r}`)).length;
    const hasChk = codeFiles.some((r) => /checker\.(cpp|py|js)$/i.test(r));
    const hasEd = deThiFiles.some((r) => /_editorial\.(pdf|docx)$/i.test(r));
    const hasJson = rootExtras.some((r) => r.endsWith('_import.json'));
    const totalSz = preResolved.reduce((acc, f) => acc + byteLenOf(f.data), 0);

    const readmeLines = [
      `╔══════════════════════════════════════════════════════════════╗`,
      `  POKÉLAB STUDIO — GÓI BÀI THI: ${code}`,
      `╚══════════════════════════════════════════════════════════════╝`,
      `Thời gian xuất : ${new Date().toLocaleString('vi-VN')}`,
      `Số bài toán    : ${probs.length} bài`,
      `Tổng số file   : ${preResolved.length + 1} file (~${fmtBytes(totalSz)})`,
      `Trạng thái     : ${pdfCount} PDF · ${deThiFiles.filter((r) => r.endsWith('.docx')).length} DOCX · ${hasEd ? 'Có lời giải' : 'Chưa có lời giải'} · ${hasJson ? 'Có JSON nhập lại' : 'Không kèm JSON'}`,
      '',
      '1. DANH SÁCH BÀI TOÁN',
      ...probs.map((p, i) => {
        const pc = safeSlug(p.code, `BAI${i + 1}`).toUpperCase();
        const tl = p.timeLimit || p.time || '1 giây / test';
        const ml = p.memLimit || p.mem || '256 MB';
        const fn = p.file || `${pc}.*`;
        return `   ${i + 1}. [${pc}] ${p.title || pc}  |  File: ${fn}  |  ${tl}  |  ${ml}`;
      }),
      '',
      '2. CẤU TRÚC THỰC TẾ TRONG GÓI ZIP',
    ];
    if (rootExtras.length) {
      rootExtras.forEach((r) => {
        const desc = r.endsWith('_import.json') ? '  (File JSON chuẩn v2 — nhập lại nguyên đề vào web)' : '';
        readmeLines.push(`   ├── ${r}${desc}`);
      });
    }
    readmeLines.push(`   ├── README.txt  (File hướng dẫn này)`);
    if (deThiFiles.length) {
      readmeLines.push(`   ├── 01_De_Thi/  (${deThiFiles.length} file đề in & Word)`);
      deThiFiles.forEach((r) => readmeLines.push(`   │     • ${r.slice('01_De_Thi/'.length)}`));
    }
    if (testFiles.length) {
      const cfgFiles = testFiles.filter((r) => /\.(yaml|yml|ini|txt)$/i.test(r));
      readmeLines.push(`   ├── 02_Test_Va_Cham/  (${samplePairs} test mẫu · ${genTestPairs} test sinh · ${cfgFiles.length} cấu hình/checklist)`);
      if (samplePairs) readmeLines.push(`   │     • samples/  (${samplePairs} cặp .inp/.out mẫu)`);
      if (genTestPairs) readmeLines.push(`   │     • tests/    (${genTestPairs} bộ test sinh tự động)`);
      cfgFiles.forEach((r) => readmeLines.push(`   │     • ${r.slice('02_Test_Va_Cham/'.length)}`));
    }
    if (codeFiles.length) {
      readmeLines.push(`   └── 03_Code/  (${codeFiles.length} file mã nguồn${hasChk ? ' · có Checker' : ''})`);
      codeFiles.forEach((r) => readmeLines.push(`         • ${r.slice('03_Code/'.length)}`));
    }
    if (pdfErrors.length) {
      readmeLines.push('', '3. LƯU Ý KHI XUẤT PDF', ...pdfErrors.map((e) => `   - ${e}`));
    }
    readmeLines.push(
      '',
      '────────────────────────────────────────────────────────────────',
      'Hướng dẫn nhập lại đề: mở https://pokelabstudio.vercel.app → Nhập .JSON → chọn file *_import.json.',
      'Chúc kỳ thi thành công tốt đẹp! · Created with love by Ceo_dragonite & Ceoworldmaster',
    );

    const readmeEntry = { name: `${code}/README.txt`, data: readmeLines.join('\n') + '\n' };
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
    if (parts.length <= 2) return 'Gốc gói (JSON & README)';
    const sub = parts[1];
    if (sub === '01_De_Thi') return '01_De_Thi (PDF & Word)';
    if (sub === '02_Test_Va_Cham') return '02_Test_Va_Cham (Test & Cấu hình)';
    if (sub === '03_Code') return '03_Code (Lời giải, Gen & Checker)';
    return sub;
  }
  function ensureZipPreviewCss() {
    if (document.getElementById('pkZipPrevCss')) return;
    const s = document.createElement('style');
    s.id = 'pkZipPrevCss';
    s.textContent = `
      @keyframes pkzpBeam{0%{background-position:0% 50%}100%{background-position:200% 50%}}
      @keyframes pkzpFloat{0%,100%{transform:translateY(0) rotate(0deg)}50%{transform:translateY(-6px) rotate(-2deg)}}
      @keyframes pkzpPulse{0%,100%{transform:scale(1);opacity:.55}50%{transform:scale(1.16);opacity:.15}}
      @keyframes pkzpScan{0%{transform:translateY(-100%)}100%{transform:translateY(320%)}}
      @keyframes pkzpIn{from{opacity:0;transform:scale(.94) translateY(14px)}to{opacity:1;transform:scale(1) translateY(0)}}
      @keyframes pkzpRowIn{from{opacity:0;transform:translateX(-8px)}to{opacity:1;transform:translateX(0)}}
      .pkzp-bd{position:fixed;inset:0;z-index:99998;display:flex;align-items:center;justify-content:center;padding:14px;background:radial-gradient(circle at 50% 20%,rgba(14,165,233,.18),rgba(3,7,18,.84) 70%);backdrop-filter:blur(10px);font-family:'Be Vietnam Pro',system-ui,sans-serif}
      .pkzp-shell{position:relative;width:min(1040px,96vw);height:min(740px,90vh);padding:2px;background:linear-gradient(120deg,#0EA5E9,#38BDF8,#A855F7,#F59E0B,#10B981,#0EA5E9);background-size:200% 200%;animation:pkzpBeam 5s linear infinite,pkzpIn .26s cubic-bezier(.18,.89,.32,1.15);clip-path:polygon(18px 0,100% 0,100% calc(100% - 18px),calc(100% - 18px) 100%,0 100%,0 18px);box-shadow:0 36px 90px -20px rgba(0,0,0,.78),0 0 42px -12px rgba(56,189,248,.65)}
      .pkzp-card{position:relative;width:100%;height:100%;display:flex;flex-direction:column;background:linear-gradient(160deg,#FFFFFF,#F1F5F9);color:#0F172A;clip-path:polygon(17px 0,100% 0,100% calc(100% - 17px),calc(100% - 17px) 100%,0 100%,0 17px);overflow:hidden}
      html[data-theme="dark"] .pkzp-card{background:linear-gradient(160deg,#0B142C 0%,#060C1D 60%,#0A1026 100%);color:#E2E8F0}
      .pkzp-corner{position:absolute;width:16px;height:16px;pointer-events:none;z-index:4;border:2.5px solid #38BDF8;filter:drop-shadow(0 0 6px rgba(56,189,248,.9))}
      .pkzp-corner.tr{top:6px;right:6px;border-left:0;border-bottom:0}
      .pkzp-corner.bl{bottom:6px;left:6px;border-right:0;border-top:0;border-color:#F59E0B;filter:drop-shadow(0 0 6px rgba(245,158,11,.9))}
      .pkzp-head{position:relative;display:flex;align-items:center;gap:12px;padding:12px 18px;border-bottom:1.5px solid rgba(56,189,248,.28);background:linear-gradient(90deg,rgba(14,165,233,.14),rgba(168,85,247,.06) 55%,rgba(245,158,11,.08));flex-wrap:wrap;overflow:hidden}
      .pkzp-head::after{content:"";position:absolute;inset:0;background:repeating-linear-gradient(90deg,transparent 0 28px,rgba(56,189,248,.05) 28px 29px);pointer-events:none}
      .pkzp-mascot-badge{position:relative;width:48px;height:48px;flex-shrink:0;display:grid;place-items:center;background:radial-gradient(circle,rgba(56,189,248,.34),rgba(15,23,42,.2));border:1.5px solid rgba(56,189,248,.7);clip-path:polygon(9px 0,100% 0,100% calc(100% - 9px),calc(100% - 9px) 100%,0 100%,0 9px);box-shadow:0 0 18px -4px rgba(56,189,248,.7);z-index:1}
      .pkzp-mascot-badge img{width:42px;height:42px;object-fit:contain;animation:pkzpFloat 3s ease-in-out infinite;filter:drop-shadow(0 4px 8px rgba(0,0,0,.45))}
      .pkzp-title-wrap{position:relative;z-index:1;margin-right:auto;min-width:0}
      .pkzp-kicker{font-family:'JetBrains Mono',monospace;font-size:9.5px;font-weight:800;letter-spacing:.14em;color:#0284C7;text-transform:uppercase}
      html[data-theme="dark"] .pkzp-kicker{color:#38BDF8}
      .pkzp-title{font-family:'Baloo 2','Be Vietnam Pro',sans-serif;font-size:1.12rem;font-weight:800;display:flex;align-items:center;gap:8px;flex-wrap:wrap;line-height:1.15}
      .pkzp-title code{font-family:'JetBrains Mono',monospace;font-size:.76rem;padding:2px 9px;background:rgba(14,165,233,.14);color:#0369A1;border:1px solid rgba(14,165,233,.35);clip-path:polygon(6px 0,100% 0,100% calc(100% - 6px),calc(100% - 6px) 100%,0 100%,0 6px)}
      html[data-theme="dark"] .pkzp-title code{background:rgba(56,189,248,.16);color:#7DD3FC;border-color:rgba(56,189,248,.48)}
      .pkzp-chip{position:relative;z-index:1;font-family:'JetBrains Mono',monospace;font-size:10.5px;font-weight:800;padding:4px 10px;background:rgba(15,23,42,.08);color:#1E293B;border:1px solid rgba(148,163,184,.36);clip-path:polygon(6px 0,100% 0,100% calc(100% - 6px),calc(100% - 6px) 100%,0 100%,0 6px);white-space:nowrap}
      html[data-theme="dark"] .pkzp-chip{color:#E0F2FE;background:rgba(56,189,248,.1);border-color:rgba(56,189,248,.35)}
      .pkzp-chip.warn{background:rgba(245,158,11,.2);color:#B45309;border-color:rgba(245,158,11,.6)}
      html[data-theme="dark"] .pkzp-chip.warn{color:#FCD34D}
      .pkzp-x{position:relative;z-index:1;border:1.5px solid rgba(148,163,184,.35);background:rgba(239,68,68,.08);width:32px;height:32px;cursor:pointer;color:#94A3B8;font-size:.95rem;font-weight:900;clip-path:polygon(6px 0,100% 0,100% calc(100% - 6px),calc(100% - 6px) 100%,0 100%,0 6px);transition:all .16s ease}
      .pkzp-x:hover{background:#EF4444;border-color:#EF4444;color:#fff;transform:rotate(90deg)}
      .pkzp-main{flex:1;min-height:0;display:grid;grid-template-columns:minmax(290px,400px) minmax(0,1fr)}
      @media(max-width:760px){.pkzp-main{grid-template-columns:1fr;grid-template-rows:46% 54%}}
      .pkzp-left{border-right:1.5px solid rgba(56,189,248,.2);display:flex;flex-direction:column;min-height:0;background:rgba(248,250,252,.8)}
      html[data-theme="dark"] .pkzp-left{background:rgba(5,10,24,.78)}
      .pkzp-tools{padding:9px 11px;display:flex;gap:6px;align-items:center;border-bottom:1px dashed rgba(56,189,248,.25)}
      .pkzp-search{flex:1;height:32px;border:1.5px solid rgba(148,163,184,.35);padding:0 10px;font-size:12px;background:#fff;color:#0F172A;outline:none;clip-path:polygon(6px 0,100% 0,100% calc(100% - 6px),calc(100% - 6px) 100%,0 100%,0 6px);transition:border-color .15s,box-shadow .15s}
      .pkzp-search:focus{border-color:#0EA5E9;box-shadow:0 0 0 2px rgba(14,165,233,.22)}
      html[data-theme="dark"] .pkzp-search{background:#0D1833;color:#E2E8F0;border-color:rgba(56,189,248,.3)}
      .pkzp-mini{border:1.5px solid rgba(56,189,248,.32);background:rgba(14,165,233,.06);color:inherit;padding:5px 9px;font-size:10.5px;font-weight:800;cursor:pointer;white-space:nowrap;flex-shrink:0;clip-path:polygon(5px 0,100% 0,100% calc(100% - 5px),calc(100% - 5px) 100%,0 100%,0 5px);transition:all .15s ease;text-transform:uppercase;letter-spacing:.03em}
      .pkzp-mini:hover{border-color:#38BDF8;background:rgba(56,189,248,.22);color:#0284C7;transform:translateY(-1px)}
      html[data-theme="dark"] .pkzp-mini:hover{color:#E0F2FE}
      .pkzp-tree{flex:1;overflow:auto;padding:7px 9px}
      .pkzp-grp-h{--gc:#0EA5E9;position:relative;display:flex;align-items:center;gap:7px;padding:7.5px 10px;margin-top:5px;font-family:'JetBrains Mono',monospace;font-size:11px;font-weight:800;color:var(--gc);cursor:pointer;user-select:none;background:linear-gradient(90deg,color-mix(in srgb,var(--gc) 16%,transparent),color-mix(in srgb,var(--gc) 4%,transparent));border:1px solid color-mix(in srgb,var(--gc) 28%,transparent);border-left:3.5px solid var(--gc);clip-path:polygon(0 0,100% 0,100% calc(100% - 7px),calc(100% - 7px) 100%,0 100%);transition:all .16s ease}
      html[data-theme="dark"] .pkzp-grp-h{color:color-mix(in srgb,var(--gc) 82%,#fff);background:linear-gradient(90deg,color-mix(in srgb,var(--gc) 22%,rgba(6,12,29,.88)),color-mix(in srgb,var(--gc) 6%,rgba(6,12,29,.88)));border-color:color-mix(in srgb,var(--gc) 36%,transparent);border-left-color:var(--gc);box-shadow:inset 3px 0 12px -4px var(--gc)}
      .pkzp-grp-h:hover{background:linear-gradient(90deg,color-mix(in srgb,var(--gc) 30%,transparent),color-mix(in srgb,var(--gc) 10%,transparent));transform:translateX(2px)}
      .pkzp-grp-h .grp-ic{font-size:11.5px;color:var(--gc);filter:drop-shadow(0 0 6px color-mix(in srgb,var(--gc) 65%,transparent))}
      .pkzp-grp-h span.cnt{margin-left:auto;font-weight:800;font-size:10px;padding:1.5px 6px;background:color-mix(in srgb,var(--gc) 18%,transparent);border:1px solid color-mix(in srgb,var(--gc) 34%,transparent);clip-path:polygon(4px 0,100% 0,100% calc(100% - 4px),calc(100% - 4px) 100%,0 100%,0 4px)}
      .pkzp-row{--gc:#38BDF8;display:flex;align-items:center;gap:7px;padding:6px 9px 6px 12px;margin:2px 0;cursor:pointer;font-size:11.6px;border-left:2px solid transparent;clip-path:polygon(0 0,100% 0,100% calc(100% - 5px),calc(100% - 5px) 100%,0 100%);transition:all .14s ease;animation:pkzpRowIn .18s ease}
      .pkzp-row:hover{background:color-mix(in srgb,var(--gc) 14%,transparent);border-left-color:var(--gc);transform:translateX(3px)}
      .pkzp-row.on{background:linear-gradient(90deg,color-mix(in srgb,var(--gc) 28%,transparent),color-mix(in srgb,var(--gc) 8%,transparent));border-left:3px solid var(--gc);box-shadow:inset 0 0 12px color-mix(in srgb,var(--gc) 20%,transparent)}
      .pkzp-row input{accent-color:#0EA5E9;width:14px;height:14px;flex-shrink:0;cursor:pointer}
      .pkzp-tag{font-family:'JetBrains Mono',monospace;font-size:9px;font-weight:800;color:#fff;padding:2px 6px;flex-shrink:0;min-width:36px;text-align:center;clip-path:polygon(4px 0,100% 0,100% calc(100% - 4px),calc(100% - 4px) 100%,0 100%,0 4px);box-shadow:0 0 8px -2px rgba(0,0,0,.4)}
      .pkzp-name{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-family:'JetBrains Mono',monospace;font-size:11px;font-weight:600}
      .pkzp-sz{font-family:'JetBrains Mono',monospace;font-size:10px;color:#64748B;flex-shrink:0;font-variant-numeric:tabular-nums;white-space:nowrap}
      html[data-theme="dark"] .pkzp-sz{color:#94A3B8}
      .pkzp-bd, .pkzp-bd *{box-sizing:border-box}
      .pkzp-right{display:flex;flex-direction:column;min-height:0;min-width:0;overflow:hidden;position:relative}
      .pkzp-phead{display:flex;align-items:center;gap:6px;padding:8px 14px;border-bottom:1px dashed rgba(56,189,248,.28);min-height:46px;flex-wrap:wrap;background:rgba(14,165,233,.05)}
      .pkzp-ppath{flex:1;min-width:120px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-family:'JetBrains Mono',monospace;font-size:11.5px;font-weight:800}
      .pkzp-pbody{position:relative;flex:1;min-height:0;overflow:auto;padding:12px;background:radial-gradient(circle at 80% 20%,rgba(56,189,248,.09),transparent 50%),#F8FAFC}
      html[data-theme="dark"] .pkzp-pbody{background:radial-gradient(circle at 80% 20%,rgba(56,189,248,.1),transparent 52%),radial-gradient(circle at 20% 80%,rgba(168,85,247,.08),transparent 45%),#040814}
      .pkzp-pre{margin:0;white-space:pre;word-break:normal;font-family:'JetBrains Mono',monospace;font-size:11.5px;line-height:1.62;color:#0F172A;background:rgba(255,255,255,.88);border:1px solid rgba(56,189,248,.24);clip-path:polygon(10px 0,100% 0,100% calc(100% - 10px),calc(100% - 10px) 100%,0 100%,0 10px);overflow:auto;display:grid;grid-template-columns:auto minmax(0,1fr)}
      html[data-theme="dark"] .pkzp-pre{color:#E2E8F0;background:rgba(8,15,34,.92);border-color:rgba(56,189,248,.28)}
      .pkzp-ln{user-select:none;-webkit-user-select:none;text-align:right;padding:12px 10px 12px 12px;color:#94A3B8;background:rgba(14,165,233,.06);border-right:1px solid rgba(56,189,248,.22);font-variant-numeric:tabular-nums;min-width:42px}
      html[data-theme="dark"] .pkzp-ln{color:#64748B;background:rgba(56,189,248,.07);border-right-color:rgba(56,189,248,.22)}
      .pkzp-code-src{padding:12px 14px;overflow-x:auto;min-width:0}
      /* Syntax highlighting tokens */
      .pkzp-pre .tk-cm{color:#64748B;font-style:italic}
      .pkzp-pre .tk-pp{color:#D97706;font-weight:700}
      .pkzp-pre .tk-kw{color:#9333EA;font-weight:700}
      .pkzp-pre .tk-ty{color:#0284C7;font-weight:700}
      .pkzp-pre .tk-st{color:#059669}
      .pkzp-pre .tk-nu{color:#EA580C;font-weight:600}
      .pkzp-pre .tk-fn{color:#2563EB;font-weight:600}
      html[data-theme="dark"] .pkzp-pre .tk-cm{color:#64748B}
      html[data-theme="dark"] .pkzp-pre .tk-pp{color:#FBBF24}
      html[data-theme="dark"] .pkzp-pre .tk-kw{color:#F472B6}
      html[data-theme="dark"] .pkzp-pre .tk-ty{color:#38BDF8}
      html[data-theme="dark"] .pkzp-pre .tk-st{color:#34D399}
      html[data-theme="dark"] .pkzp-pre .tk-nu{color:#FB923C}
      html[data-theme="dark"] .pkzp-pre .tk-fn{color:#93C5FD}
      /* Paired test card in tree & side-by-side preview */
      .pkzp-pair-card{--gc:#10B981;display:flex;align-items:center;gap:8px;padding:6.5px 9px 6.5px 11px;margin:3px 0;cursor:pointer;background:rgba(16,185,129,.06);border:1px solid rgba(16,185,129,.22);border-left:2.5px solid #10B981;clip-path:polygon(0 0,100% 0,100% calc(100% - 6px),calc(100% - 6px) 100%,0 100%);transition:all .14s ease;animation:pkzpRowIn .18s ease}
      .pkzp-pair-card:hover{background:rgba(16,185,129,.14);border-color:rgba(16,185,129,.55);transform:translateX(3px)}
      .pkzp-pair-card.on{background:linear-gradient(90deg,rgba(16,185,129,.28),rgba(56,189,248,.12));border-color:#10B981;border-left:3.5px solid #10B981;box-shadow:inset 0 0 14px rgba(16,185,129,.22)}
      .pkzp-pair-card input{accent-color:#10B981;width:14px;height:14px;flex-shrink:0;cursor:pointer}
      .pkzp-pair-info{flex:1;min-width:0;display:flex;flex-direction:column;gap:2px}
      .pkzp-pair-title{font-family:'JetBrains Mono',monospace;font-size:11.2px;font-weight:800;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
      .pkzp-pair-pills{display:flex;gap:5px;flex-wrap:wrap}
      .pkzp-io-pill{font-family:'JetBrains Mono',monospace;font-size:9.3px;font-weight:700;padding:1px 6px;clip-path:polygon(4px 0,100% 0,100% calc(100% - 4px),calc(100% - 4px) 100%,0 100%,0 4px)}
      .pkzp-io-pill.inp{background:rgba(139,92,246,.22);color:#6D28D9}
      .pkzp-io-pill.out{background:rgba(236,72,153,.2);color:#BE185D}
      html[data-theme="dark"] .pkzp-io-pill.inp{color:#DDD6FE;background:rgba(139,92,246,.3)}
      html[data-theme="dark"] .pkzp-io-pill.out{color:#FBCFE8;background:rgba(236,72,153,.28)}
      .pkzp-io-grid{display:grid;grid-template-columns:1fr 1fr;gap:12px;height:100%;min-height:260px}
      @media(max-width:760px){.pkzp-io-grid{grid-template-columns:1fr;height:auto}}
      .pkzp-io-pane{display:flex;flex-direction:column;min-height:0;min-width:0;border:1.5px solid rgba(139,92,246,.35);background:rgba(255,255,255,.85);clip-path:polygon(10px 0,100% 0,100% calc(100% - 10px),calc(100% - 10px) 100%,0 100%,0 10px);overflow:hidden}
      .pkzp-io-pane.out{border-color:rgba(236,72,153,.38)}
      html[data-theme="dark"] .pkzp-io-pane{background:rgba(8,15,34,.92)}
      .pkzp-io-head{display:flex;align-items:center;gap:6px;padding:7px 10px;border-bottom:1px dashed rgba(148,163,184,.28);background:rgba(139,92,246,.12);font-family:'JetBrains Mono',monospace;font-size:10.8px;font-weight:800}
      .pkzp-io-pane.out .pkzp-io-head{background:rgba(236,72,153,.12)}
      .pkzp-io-head span.lbl{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
      .pkzp-io-code{flex:1;min-height:0;overflow:auto;margin:0;padding:10px 12px;white-space:pre-wrap;word-break:break-word;font-family:'JetBrains Mono',monospace;font-size:11.6px;line-height:1.56;color:#0F172A}
      html[data-theme="dark"] .pkzp-io-code{color:#E0F2FE}
      .pkzp-bin{position:relative;height:100%;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;text-align:center;color:#475569;overflow:hidden}
      html[data-theme="dark"] .pkzp-bin{color:#CBD5E1}
      .pkzp-bin::before{content:"";position:absolute;left:0;right:0;height:60px;background:linear-gradient(180deg,transparent,rgba(56,189,248,.09),transparent);animation:pkzpScan 4.5s linear infinite;pointer-events:none}
      .pkzp-poke-stage{position:relative;width:136px;height:136px;display:grid;place-items:center}
      .pkzp-ring{position:absolute;inset:8px;border:1.5px dashed rgba(56,189,248,.55);border-radius:50%;animation:pkzpPulse 2.6s ease-in-out infinite}
      .pkzp-ring.r2{inset:0;border-color:rgba(245,158,11,.4);animation-delay:.9s}
      .pkzp-poke-art{width:104px;height:104px;object-fit:contain;filter:drop-shadow(0 10px 18px rgba(14,165,233,.45));animation:pkzpFloat 3.2s ease-in-out infinite;position:relative;z-index:2}
      .pkzp-pdf-frame{width:100%;height:100%;border:1.5px solid rgba(56,189,248,.35);background:#fff;clip-path:polygon(8px 0,100% 0,100% calc(100% - 8px),calc(100% - 8px) 100%,0 100%,0 8px)}
      .pkzp-foot{display:flex;align-items:center;gap:10px;padding:11px 18px;border-top:1.5px solid rgba(56,189,248,.28);background:linear-gradient(90deg,rgba(14,165,233,.06),rgba(16,185,129,.08));flex-wrap:wrap}
      .pkzp-sum{font-family:'JetBrains Mono',monospace;font-size:11.5px;font-weight:800;color:#475569;margin-right:auto}
      html[data-theme="dark"] .pkzp-sum{color:#7DD3FC}
      .pkzp-btn{position:relative;padding:9px 16px;border:1.5px solid rgba(56,189,248,.42);background:rgba(14,165,233,.08);color:inherit;font-size:12.5px;font-weight:800;cursor:pointer;display:inline-flex;align-items:center;gap:7px;clip-path:polygon(9px 0,100% 0,100% calc(100% - 9px),calc(100% - 9px) 100%,0 100%,0 9px);transition:all .16s ease;overflow:hidden;text-transform:uppercase;letter-spacing:.03em}
      .pkzp-btn:hover{border-color:#38BDF8;background:rgba(56,189,248,.2);transform:translateY(-1px)}
      .pkzp-btn.pri{background:linear-gradient(120deg,#0284C7,#0EA5E9,#2563EB,#0284C7);background-size:200% 200%;animation:pkzpBeam 4s linear infinite;border-color:transparent;color:#fff;box-shadow:0 0 22px -6px rgba(14,165,233,.85)}
      .pkzp-btn.pri:hover{filter:brightness(1.1);color:#fff;box-shadow:0 0 28px -4px rgba(56,189,248,.95)}
      .pkzp-btn.pri:disabled{opacity:.42;cursor:not-allowed;filter:none;animation:none}
    `;
    document.head.appendChild(s);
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
    const headPoke = pickRandomPoke();
    return new Promise((resolve) => {
      const items = resolvedFiles.map((f, idx) => ({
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
      let selectedRef = items.length ? { type: 'file', idx: 0 } : null;
      let query = '';
      let pdfInline = false;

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
        // Keep samples first, then generated tests, then config/checklist files
        return [...pairs, ...others];
      }

      const decodeText = (data) => {
        if (typeof data === 'string') return data;
        try { return new TextDecoder('utf-8').decode(data); } catch { return '[Không đọc được nội dung văn bản]'; }
      };

      const bd = document.createElement('div');
      bd.className = 'pkzp-bd';
      bd.innerHTML = `
        <div class="pkzp-shell">
          <div class="pkzp-card" role="dialog" aria-modal="true" aria-label="Xem trước gói ZIP">
            <span class="pkzp-corner tr"></span>
            <span class="pkzp-corner bl"></span>
            <div class="pkzp-head">
              <div class="pkzp-mascot-badge" id="pkzpHeadBadge" title="${escHtml(headPoke.label || headPoke.name)}">
                <img id="pkzpHeadImg" data-pk-rand-done="1" src="${headPoke.url}" alt="${escHtml(headPoke.name)}" onerror="this.src='assets/img/logomain.png'">
              </div>
              <div class="pkzp-title-wrap">
                <div class="pkzp-kicker">// POKÉLAB ARCHIVE INSPECTOR</div>
                <div class="pkzp-title">Xem trước gói ZIP <code>${escHtml(zipFilename)}</code></div>
              </div>
              <span class="pkzp-chip">${items.length} file</span>
              <span class="pkzp-chip">${fmtBytes(items.reduce((s, x) => s + x.size, 0))}</span>
              ${meta && meta.pdfCount ? `<span class="pkzp-chip">${meta.pdfCount} PDF</span>` : ''}
              ${meta && meta.hasWarnings ? '<span class="pkzp-chip warn">⚠ Có lưu ý</span>' : ''}
              <button type="button" class="pkzp-x" data-act="close" aria-label="Đóng">✕</button>
            </div>
            <div class="pkzp-main">
              <div class="pkzp-left">
                <div class="pkzp-tools">
                  <input type="search" class="pkzp-search" placeholder="Tìm file (vd: pdf, cpp, TEST01)..." data-el="q">
                  <button type="button" class="pkzp-mini" data-act="all">Tất cả</button>
                  <button type="button" class="pkzp-mini" data-act="none">Bỏ chọn</button>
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
              <button type="button" class="pkzp-btn pri" data-act="dl"><i class="fa-solid fa-download"></i><span data-el="dlTxt">Tải gói .ZIP</span></button>
            </div>
          </div>
        </div>
      `;

      const treeEl = bd.querySelector('[data-el="tree"]');
      const pheadEl = bd.querySelector('[data-el="phead"]');
      const pbodyEl = bd.querySelector('[data-el="pbody"]');
      const sumEl = bd.querySelector('[data-el="sum"]');
      const dlBtn = bd.querySelector('[data-act="dl"]');
      const dlTxt = bd.querySelector('[data-el="dlTxt"]');
      const qInp = bd.querySelector('[data-el="q"]');

      const cleanup = () => {
        objUrls.forEach((u) => { try { URL.revokeObjectURL(u); } catch {} });
        document.removeEventListener('keydown', onKey);
        bd.remove();
      };
      const done = (res) => { cleanup(); resolve(res); };
      const onKey = (e) => { if (e.key === 'Escape') done({ downloaded: false }); };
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
        const bytes = chosen.reduce((s, x) => s + x.size, 0);
        sumEl.textContent = `Đã chọn ${chosen.length}/${items.length} file · ~${fmtBytes(bytes)}`;
        dlTxt.textContent = `Tải gói .ZIP (${chosen.length} file)`;
        dlBtn.disabled = chosen.length === 0;
      }

      function renderPreviewPane() {
        if (selectedRef && selectedRef.type === 'pair') {
          const pair = selectedRef.pair;
          const totalSz = (pair.inp ? pair.inp.size : 0) + (pair.out ? pair.out.size : 0);
          pheadEl.innerHTML = `
            <span class="pkzp-tag" style="background:${pair.isSample ? '#0EA5E9' : '#10B981'}">${escHtml(pair.shortBadge)}</span>
            <span class="pkzp-ppath">${escHtml(pair.label)}</span>
            <span class="pkzp-sz">${fmtBytes(totalSz)}</span>
          `;
          const paneHtml = (kind, it) => {
            if (!it) {
              return `<div class="pkzp-io-pane ${kind}"><div class="pkzp-io-head"><span class="lbl">${kind === 'inp' ? 'INPUT (.INP)' : 'OUTPUT (.OUT)'}</span></div><pre class="pkzp-io-code" style="opacity:.5">(Không có file)</pre></div>`;
            }
            const full = decodeText(it.data);
            const shown = full.length > 40000 ? full.slice(0, 40000) + `\n… (đã cắt bớt — file gốc ${fmtBytes(it.size)})` : (full || '(File rỗng)');
            return `<div class="pkzp-io-pane ${kind}">
              <div class="pkzp-io-head">
                <span class="pkzp-tag" style="background:${kind === 'inp' ? '#8B5CF6' : '#EC4899'}">${kind.toUpperCase()}</span>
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
              try { await navigator.clipboard.writeText(decodeText(it.data)); cBtn.textContent = '✓'; setTimeout(() => { cBtn.textContent = 'Copy'; }, 1000); } catch {}
            };
            const dBtn = pbodyEl.querySelector(`[data-iop="${k}-dl"]`);
            if (dBtn) dBtn.onclick = () => downloadSingle(it);
          });
          return;
        }
        const it = selectedRef && selectedRef.type === 'file' ? items.find((x) => x.idx === selectedRef.idx) : null;
        if (!it) {
          pheadEl.innerHTML = '<span class="pkzp-ppath" style="opacity:.6">Chọn 1 file hoặc cặp test bên trái để xem nhanh</span>';
          pbodyEl.innerHTML = '<div class="pkzp-bin"><i class="fa-regular fa-folder-open" style="font-size:2rem;opacity:.5"></i><div>Bấm vào file bất kỳ trong cây thư mục</div></div>';
          return;
        }
        const isPdf = /\.pdf$/i.test(it.name);
        pheadEl.innerHTML = `
          <span class="pkzp-tag" style="background:${it.badge.clr}">${it.badge.lbl}</span>
          <span class="pkzp-ppath" title="${escHtml(it.rel)}">${escHtml(it.rel)}</span>
          <span class="pkzp-sz">${fmtBytes(it.size)}</span>
          ${isPdf ? `<button type="button" class="pkzp-mini" data-pa="pdf">${pdfInline ? 'Ẩn xem PDF' : 'Xem PDF'}</button>` : ''}
          ${!it.isBin ? '<button type="button" class="pkzp-mini" data-pa="copy">Copy</button>' : ''}
          <button type="button" class="pkzp-mini" data-pa="one">Tải riêng</button>
        `;
        const btnOne = pheadEl.querySelector('[data-pa="one"]');
        if (btnOne) btnOne.onclick = () => downloadSingle(it);
        const btnPdf = pheadEl.querySelector('[data-pa="pdf"]');
        if (btnPdf) btnPdf.onclick = () => { pdfInline = !pdfInline; renderPreviewPane(); };

        if (isPdf && pdfInline) {
          const url = URL.createObjectURL(it.data instanceof Blob ? it.data : new Blob([it.data], { type: 'application/pdf' }));
          objUrls.push(url);
          pbodyEl.innerHTML = `<iframe class="pkzp-pdf-frame" src="${url}" title="${escHtml(it.short)}"></iframe>`;
          return;
        }
        if (it.isBin) {
          const pk = pickRandomPoke(headPoke.id);
          pbodyEl.innerHTML = `<div class="pkzp-bin">
            <div class="pkzp-poke-stage">
              <span class="pkzp-ring" style="border-color:${pk.color}"></span>
              <span class="pkzp-ring r2" style="border-color:${pk.light || pk.color}"></span>
              <img class="pkzp-poke-art" data-pk-rand-done="1" src="${pk.url}" alt="${escHtml(pk.name)}" title="${escHtml(pk.label || pk.name)}" onerror="this.src='assets/img/logomain.png'">
            </div>
            <span class="pkzp-tag" style="background:${it.badge.clr};font-size:12px;padding:4px 12px">${it.badge.lbl}</span>
            <div style="font-family:'JetBrains Mono',monospace;font-weight:800;font-size:14px">${escHtml(it.short)}</div>
            <div class="pkzp-bin-meta" style="font-size:12px;opacity:.82">Dung lượng: <b>${fmtBytes(it.size)}</b> · <span class="pkzp-bin-pk">${escHtml(pk.label || `#${String(pk.id).padStart(3, '0')}`)}</span></div>
            <div style="display:flex;gap:10px;margin-top:4px;flex-wrap:wrap;justify-content:center">
              ${isPdf ? '<button type="button" class="pkzp-btn" data-bb="pdf"><i class="fa-regular fa-eye"></i>Xem trước PDF</button>' : ''}
              <button type="button" class="pkzp-btn pri" data-bb="one"><i class="fa-solid fa-download"></i>Tải riêng file này</button>
            </div>
          </div>`;
          const b1 = pbodyEl.querySelector('[data-bb="one"]');
          if (b1) b1.onclick = () => downloadSingle(it);
          const bp = pbodyEl.querySelector('[data-bb="pdf"]');
          if (bp) bp.onclick = () => { pdfInline = true; renderPreviewPane(); };
          // Dynamically harmonize radar rings & art shadow with this random #1..#1000 Pokémon
          const artImg = pbodyEl.querySelector('.pkzp-poke-art');
          const stageEl = pbodyEl.querySelector('.pkzp-poke-stage');
          const pkLblEl = pbodyEl.querySelector('.pkzp-bin-pk');
          if (window.PokeDexRand && artImg && stageEl) {
            window.PokeDexRand.bindImageWithColor(artImg, stageEl, pk, {
              vars: ['--pk-c'],
              onPalette: (pal) => {
                stageEl.querySelectorAll('.pkzp-ring').forEach((rg, idx) => {
                  rg.style.borderColor = idx === 0 ? pal.hex : pal.light;
                });
                artImg.style.filter = `drop-shadow(0 10px 20px ${pal.glow})`;
              },
              onName: (lbl) => { if (pkLblEl) pkLblEl.textContent = lbl; },
            });
          }
          return;
        }
        const text = decodeText(it.data);
        const MAX_SHOW = 80000;
        const truncated = text.length > MAX_SHOW;
        const shown = truncated ? text.slice(0, MAX_SHOW) : text;
        const lineCount = shown ? shown.split('\n').length : 1;
        const lineNums = Array.from({ length: lineCount }, (_, i) => i + 1).join('\n');
        pbodyEl.innerHTML = `<div class="pkzp-pre"><div class="pkzp-ln" aria-hidden="true"></div><div class="pkzp-code-src"></div></div>${truncated ? `<div style="margin-top:10px;font-size:11px;color:#F59E0B;font-weight:700">Chỉ hiển thị 80.000 ký tự đầu (${fmtBytes(it.size)}). Bấm "Tải riêng" để xem đủ.</div>` : ''}`;
        pbodyEl.querySelector('.pkzp-ln').textContent = lineNums;
        pbodyEl.querySelector('.pkzp-code-src').innerHTML = shown ? highlightZipCode(shown, it.short) : '(File rỗng)';
        const btnCopy = pheadEl.querySelector('[data-pa="copy"]');
        if (btnCopy) {
          btnCopy.onclick = async () => {
            try { await navigator.clipboard.writeText(text); btnCopy.textContent = 'Đã copy ✓'; setTimeout(() => { btnCopy.textContent = 'Copy'; }, 1200); } catch {}
          };
        }
      }

      function renderTree() {
        const ql = query.trim().toLowerCase();
        const filtered = ql ? items.filter((x) => x.rel.toLowerCase().includes(ql) || x.name.toLowerCase().includes(ql)) : items;
        const groups = new Map();
        filtered.forEach((it) => {
          if (!groups.has(it.group)) groups.set(it.group, []);
          groups.get(it.group).push(it);
        });
        treeEl.innerHTML = '';
        if (!filtered.length) {
          treeEl.innerHTML = '<div style="padding:18px;text-align:center;font-size:12px;opacity:.65">Không có file khớp bộ lọc.</div>';
          updateSummary();
          return;
        }
        const GROUP_STYLE = {
          'Gốc gói (JSON & README)': { color: '#F59E0B', icon: 'fa-solid fa-box-archive' },
          '01_De_Thi (PDF & Word)': { color: '#F43F5E', icon: 'fa-solid fa-file-pdf' },
          '02_Test_Va_Cham (Test & Cấu hình)': { color: '#10B981', icon: 'fa-solid fa-vials' },
          '03_Code (Lời giải, Gen & Checker)': { color: '#A855F7', icon: 'fa-solid fa-code' },
        };
        const FALLBACK_COLORS = ['#0EA5E9', '#10B981', '#F59E0B', '#A855F7', '#F43F5E', '#14B8A6'];
        let gIdx = 0;
        groups.forEach((list, grp) => {
          const st = GROUP_STYLE[grp] || { color: FALLBACK_COLORS[gIdx % FALLBACK_COLORS.length], icon: 'fa-solid fa-folder-open' };
          gIdx++;
          const isCol = !ql && collapsedGroups.has(grp);
          const gh = document.createElement('div');
          gh.className = 'pkzp-grp-h';
          gh.style.setProperty('--gc', st.color);
          const entries = buildGroupEntries(list);
          const pairCount = entries.filter((e) => e.type === 'pair').length;
          const cntLabel = pairCount > 0 ? `${pairCount} test · ${fmtBytes(list.reduce((s, x) => s + x.size, 0))}` : `${list.length} · ${fmtBytes(list.reduce((s, x) => s + x.size, 0))}`;
          gh.innerHTML = `<span>${isCol ? '▸' : '▾'}</span><i class="grp-ic ${st.icon}"></i><span>${escHtml(grp)}</span><span class="cnt">${cntLabel}</span>`;
          gh.onclick = () => {
            if (collapsedGroups.has(grp)) collapsedGroups.delete(grp);
            else collapsedGroups.add(grp);
            renderTree();
          };
          treeEl.appendChild(gh);
          if (isCol) return;
          entries.forEach((ent) => {
            if (ent.type === 'pair') {
              const bothOn = (!ent.inp || ent.inp.checked) && (!ent.out || ent.out.checked);
              const isSel = selectedRef && selectedRef.type === 'pair' && selectedRef.pair.key === ent.key;
              const card = document.createElement('div');
              card.className = `pkzp-pair-card${isSel ? ' on' : ''}`;
              card.innerHTML = `
                <input type="checkbox" ${bothOn ? 'checked' : ''}>
                <span class="pkzp-tag" style="background:${ent.isSample ? '#0EA5E9' : '#10B981'}">${escHtml(ent.shortBadge)}</span>
                <div class="pkzp-pair-info">
                  <div class="pkzp-pair-title">${escHtml(ent.label)}</div>
                  <div class="pkzp-pair-pills">
                    ${ent.inp ? `<span class="pkzp-io-pill inp">INP ${fmtBytes(ent.inp.size)}</span>` : ''}
                    ${ent.out ? `<span class="pkzp-io-pill out">OUT ${fmtBytes(ent.out.size)}</span>` : ''}
                  </div>
                </div>
              `;
              const chk = card.querySelector('input');
              chk.onclick = (e) => {
                e.stopPropagation();
                if (ent.inp) ent.inp.checked = chk.checked;
                if (ent.out) ent.out.checked = chk.checked;
                updateSummary();
              };
              card.onclick = () => {
                selectedRef = { type: 'pair', pair: ent };
                pdfInline = false;
                renderTree();
                renderPreviewPane();
              };
              treeEl.appendChild(card);
              return;
            }
            const it = ent.item;
            const isSel = selectedRef && selectedRef.type === 'file' && selectedRef.idx === it.idx;
            const row = document.createElement('div');
            row.className = `pkzp-row${isSel ? ' on' : ''}`;
            row.style.setProperty('--gc', st.color);
            const relDisplay = it.rel.split('/').slice(1).join('/') || it.short;
            row.innerHTML = `<input type="checkbox" ${it.checked ? 'checked' : ''}><span class="pkzp-tag" style="background:${it.badge.clr}">${it.badge.lbl}</span><span class="pkzp-name" title="${escHtml(it.rel)}">${escHtml(relDisplay)}</span><span class="pkzp-sz">${fmtBytes(it.size)}</span>`;
            const chk = row.querySelector('input');
            chk.onclick = (e) => { e.stopPropagation(); it.checked = chk.checked; updateSummary(); };
            row.onclick = () => {
              selectedRef = { type: 'file', idx: it.idx };
              pdfInline = false;
              renderTree();
              renderPreviewPane();
            };
            treeEl.appendChild(row);
          });
        });
        updateSummary();
      }

      bd.addEventListener('click', (e) => { if (e.target === bd) done({ downloaded: false }); });
      bd.querySelectorAll('[data-act="close"]').forEach((b) => { b.onclick = () => done({ downloaded: false }); });
      bd.querySelector('[data-act="all"]').onclick = () => { items.forEach((x) => { x.checked = true; }); renderTree(); };
      bd.querySelector('[data-act="none"]').onclick = () => { items.forEach((x) => { x.checked = false; }); renderTree(); };
      qInp.addEventListener('input', () => { query = qInp.value; renderTree(); });
      dlBtn.onclick = () => {
        const chosen = items.filter((x) => x.checked).map((x) => ({ name: x.name, data: x.data }));
        if (!chosen.length) return;
        const blob = buildZipBlob(chosen);
        downloadBlob(blob, zipFilename);
        done({ downloaded: true, fileCount: chosen.length });
      };

      document.body.appendChild(bd);
      // Dynamically tint ZIP modal header badge & border glow with its random #1..#1000 Pokémon!
      if (window.PokeDexRand) {
        const headImg = bd.querySelector('#pkzpHeadImg');
        const headBadge = bd.querySelector('#pkzpHeadBadge');
        const shellEl = bd.querySelector('.pkzp-shell');
        const headEl = bd.querySelector('.pkzp-head');
        if (headImg && headBadge) {
          window.PokeDexRand.bindImageWithColor(headImg, headBadge, headPoke, {
            vars: ['--pk-c'],
            onPalette: (pal) => {
              headBadge.style.borderColor = pal.hex;
              headBadge.style.boxShadow = `0 0 18px -3px ${pal.glow}`;
              headBadge.style.background = `radial-gradient(circle, ${pal.soft}, rgba(15,23,42,.28))`;
              if (headEl) headEl.style.background = `linear-gradient(90deg, ${pal.soft}, rgba(14,165,233,.06) 60%, rgba(245,158,11,.05))`;
              if (shellEl) shellEl.style.boxShadow = `0 36px 90px -20px rgba(0,0,0,.78), 0 0 46px -12px ${pal.glow}`;
            },
          });
        }
      }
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
  };
})();
