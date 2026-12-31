/* =====================================================================
 * PokéLab Studio — Auto-Translate Engine (VI <-> EN) for Exam Print Modes
 * - Preserves 100% of LaTeX ($...$, $$...$$), [code:...], [img:...], `code`.
 * - Multi-tier: localStorage Cache -> /api/ai-translate (Gemini) ->
 *   Google Translate GTX (no key!) -> graceful offline glossary fallback.
 * - Non-destructive: NEVER modifies the user's original editor fields!
 * ===================================================================== */
(function initExamTranslate() {
  if (window.PokeTranslate) return;

  const CACHE_KEY = 'pokelab_tr_cache_v1';
  const MAX_CACHE = 240;

  function fnv(s) {
    let h = 2166136261;
    const str = String(s || '');
    for (let i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return (h >>> 0).toString(36);
  }

  function loadCache() {
    try { return JSON.parse(localStorage.getItem(CACHE_KEY) || '{}') || {}; } catch { return {}; }
  }
  function saveCache(obj) {
    try {
      const keys = Object.keys(obj);
      if (keys.length > MAX_CACHE) {
        keys.slice(0, keys.length - MAX_CACHE).forEach((k) => delete obj[k]);
      }
      localStorage.setItem(CACHE_KEY, JSON.stringify(obj));
    } catch { /* ignore quota */ }
  }

  // Tokenize LaTeX, code blocks, inline code & image tags so translation NEVER corrupts formulas!
  function protect(input) {
    const tokens = [];
    const stash = (m) => {
      const idx = tokens.length;
      tokens.push(m);
      return `⟦PKT${idx}⟧`;
    };
    let s = String(input == null ? '' : input);
    // Code blocks [code:lang]...[/code]
    s = s.replace(/\[code(?::[^\]]*)?\][\s\S]*?\[\/code\]/gi, stash);
    // Display math $$...$$
    s = s.replace(/\$\$[\s\S]*?\$\$/g, stash);
    // Inline math $...$
    s = s.replace(/\$(?:\\.|[^$\\\n])+\$/g, stash);
    // Image tags & markdown images
    s = s.replace(/!\[[^\]]*\]\([^)]+\)/g, stash);
    s = s.replace(/\[img[^\]]*\]/gi, stash);
    // Inline code `...`
    s = s.replace(/`[^`\n]+`/g, stash);
    // Keep file names like PKL01.INP / POKELAB.OUT intact
    s = s.replace(/\b[A-Za-z0-9_-]+\.(?:INP|OUT|TXT|CPP|PY|JS)\b/g, stash);
    return { text: s, tokens };
  }

  function restore(input, tokens) {
    let s = String(input == null ? '' : input);
    for (let i = 0; i < tokens.length; i++) {
      // Use replacer function so `$$`, `$&`, `$1` inside LaTeX are NEVER interpreted as regex tokens!
      const re = new RegExp(`⟦\\s*PKT\\s*${i}\\s*⟧`, 'gi');
      const tok = tokens[i];
      s = s.replace(re, () => tok);
    }
    return s;
  }

  // Lightweight OI offline fallback glossary
  const GLOSS_VI_EN = [
    [/\bcho\s+một\s+số\s+nguyên\b/gi, 'Given an integer'],
    [/\bdòng\s+đầu\s+tiên\s+chứa\b/gi, 'The first line contains'],
    [/\bdòng\s+thứ\s+hai\s+chứa\b/gi, 'The second line contains'],
    [/\bdòng\s+cuối\s+cùng\b/gi, 'The last line'],
    [/\bhãy\s+tìm\b/gi, 'Find'],
    [/\bhãy\s+tính\b/gi, 'Calculate'],
    [/\bin\s+ra\s+một\s+số\s+nguyên\s+duy\s+nhất\b/gi, 'Output a single integer'],
    [/\bkhông\s+có\s+ràng\s+buộc\s+gì\s+thêm\b/gi, 'No additional constraints'],
    [/\bgiới\s+hạn\s+thời\s+gian\b/gi, 'time limit'],
    [/\bgiới\s+hạn\s+bộ\s+nhớ\b/gi, 'memory limit'],
    [/\bgiây\s*\/\s*test\b/gi, 'sec / test'],
    [/\bđiểm\b/gi, 'points'],
    [/\bbài\s+(\d+)\b/gi, 'Problem $1'],
  ];

  async function gtxTranslateOne(text, targetLang) {
    const sl = targetLang === 'en' ? 'vi' : 'en';
    const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=${sl}&tl=${targetLang}&dt=t&q=${encodeURIComponent(text)}`;
    const ctrl = new AbortController();
    const to = setTimeout(() => ctrl.abort(), 6500);
    try {
      const r = await fetch(url, { signal: ctrl.signal });
      clearTimeout(to);
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      const d = await r.json();
      if (!Array.isArray(d) || !Array.isArray(d[0])) throw new Error('Invalid GTX response');
      return d[0].map((seg) => (seg && seg[0]) || '').join('');
    } catch (e) {
      clearTimeout(to);
      throw e;
    }
  }

  // Exact official Vietnamese OI/MOET exam headers (checked BEFORE AI/Google Translate so no "National Exception" blunders!)
  const EXACT_VI_EN = {
    'bộ giáo dục và đào tạo': 'Ministry of Education and Training',
    'sở giáo dục và đào tạo': 'Department of Education and Training',
    'đề thi chính thức': 'Official Examination',
    'đề thi thử': 'Mock Examination',
    'kỳ thi chọn học sinh giỏi quốc gia': 'National Contest for Gifted Students',
    'kỳ thi chọn học sinh giỏi quốc gia trung học phổ thông': 'National High School Contest for Gifted Students',
    'kỳ thi chọn học sinh giỏi tỉnh': 'Provincial Contest for Gifted Students',
    'kỳ thi tuyển sinh lớp 10 chuyên tin': 'Entrance Examination for Specialized Informatics',
    'tin học': 'Informatics',
    'không kể thời gian giao đề': 'excluding time for paper distribution',
    'ngày thi thứ nhất': 'Day 1',
    'ngày thi thứ hai': 'Day 2',
    'ngày thi thứ ba': 'Day 3',
    'ngày thi thứ tư': 'Day 4',
    'tổng quan đề thi': 'Exam Overview',
    'bảng chấm điểm': 'Scoring',
    'ràng buộc chung': 'General Constraints',
  };

  function matchExactHeader(raw, tgt) {
    if (tgt !== 'en') return null;
    const t = String(raw || '').trim();
    if (!t) return null;
    const low = t.toLowerCase();
    const isUpper = t === t.toUpperCase() && t !== t.toLowerCase();
    if (Object.prototype.hasOwnProperty.call(EXACT_VI_EN, low)) {
      return isUpper ? EXACT_VI_EN[low].toUpperCase() : EXACT_VI_EN[low];
    }
    const mYear = t.match(/^TRUNG HỌC PHỔ THÔNG\s*NĂM HỌC\s*(.+)$/i);
    if (mYear) {
      const v = `High School — Academic Year ${mYear[1].trim()}`;
      return isUpper ? v.toUpperCase() : v;
    }
    const mFull = t.match(/^KỲ THI CHỌN HỌC SINH GIỎI QUỐC GIA\s+TRUNG HỌC PHỔ THÔNG\s*NĂM HỌC\s*(.+)$/i);
    if (mFull) {
      const v = `National High School Contest for Gifted Students — Academic Year ${mFull[1].trim()}`;
      return isUpper ? v.toUpperCase() : v;
    }
    const mDur = t.match(/^(\d+(?:[.,]\d+)?)\s*phút$/i);
    if (mDur) return `${mDur[1]} minutes`;
    return null;
  }

  async function translateBatch(fields, targetLang, opts) {
    const o = opts || {};
    const tgt = targetLang === 'vi' ? 'vi' : 'en';
    const cache = loadCache();
    const result = {};
    const pending = {};
    const tokenMap = {};

    for (const [k, rawVal] of Object.entries(fields || {})) {
      const raw = String(rawVal == null ? '' : rawVal);
      if (!raw.trim()) { result[k] = raw; continue; }
      const exactHit = matchExactHeader(raw, tgt);
      if (exactHit !== null) {
        result[k] = exactHit;
        continue;
      }
      const cKey = `${tgt}:${fnv(raw)}`;
      if (!o.force && cache[cKey]) {
        result[k] = cache[cKey];
      } else {
        const p = protect(raw);
        pending[k] = p.text;
        tokenMap[k] = { raw, tokens: p.tokens, cKey };
      }
    }

    const keys = Object.keys(pending);
    if (!keys.length) return { translations: result, engine: 'cache' };

    const apiBase = String(window.AI_STUDIO_API_BASE || '').trim().replace(/\/+$/, '');
    const online = navigator.onLine !== false && window.__pokeNetOnline !== false;

    // Tier 1: Gemini AI backend (/api/ai-translate) — best OI/CP quality!
    if (online) {
      try {
        const ctrl = new AbortController();
        const to = setTimeout(() => ctrl.abort(), 14000);
        const r = await fetch(`${apiBase}/api/ai-translate`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ texts: pending, targetLang: tgt }),
          signal: ctrl.signal,
        });
        clearTimeout(to);
        const d = await r.json().catch(() => null);
        if (r.ok && d && d.ok && d.translations) {
          keys.forEach((k) => {
            const restored = restore(d.translations[k] || pending[k], tokenMap[k].tokens);
            result[k] = restored;
            cache[tokenMap[k].cKey] = restored;
          });
          saveCache(cache);
          return { translations: result, engine: 'gemini' };
        }
      } catch (_) { /* Fall through to Tier 2 */ }

      // Tier 2: Google Translate GTX (free, zero key, works straight from Vercel!)
      let gtxOk = 0;
      await Promise.all(keys.map(async (k) => {
        try {
          const rawTr = await gtxTranslateOne(pending[k], tgt);
          const restored = restore(rawTr, tokenMap[k].tokens);
          result[k] = restored;
          cache[tokenMap[k].cKey] = restored;
          gtxOk++;
        } catch (_) {
          result[k] = tokenMap[k].raw;
        }
      }));
      if (gtxOk > 0) {
        saveCache(cache);
        return { translations: result, engine: 'google' };
      }
    }

    // Tier 3: Offline minimal OI glossary fallback (never crashes!)
    keys.forEach((k) => {
      let s = pending[k];
      if (tgt === 'en') {
        for (const [re, rep] of GLOSS_VI_EN) s = s.replace(re, rep);
      }
      result[k] = restore(s, tokenMap[k].tokens);
    });
    return { translations: result, engine: 'offline' };
  }

  // Extract translatable fields from a problem state object
  function extractFields(st) {
    if (!st) return {};
    const f = {};
    const add = (k, v) => { if (v && String(v).trim()) f[k] = String(v); };
    add('title', st.meta && st.meta['f-title']);
    add('time', st.meta && st.meta['f-time']);
    add('desc', st.body && st.body['f-desc']);
    add('req', st.body && st.body['f-requirement']);
    add('inReq', st.body && st.body['f-input-req']);
    add('outReq', st.body && st.body['f-output-req']);
    add('gcons', st.body && st.body['f-gcons']);
    add('note', st.note && st.note['f-note']);
    (st.sub || []).forEach((s, i) => {
      add(`sub_${i}`, s && s.desc);
    });
    (st.io || []).forEach((t, i) => {
      add(`io_exp_${i}`, t && t.explain);
    });
    if (st.score) {
      add('sc_title', st.score.title);
      add('sc_intro', st.score.intro);
      add('sc_outro', st.score.outro);
    }
    return f;
  }

  function applyFields(st, tr) {
    if (!st || !tr) return st;
    const out = JSON.parse(JSON.stringify(st));
    out.meta = out.meta || {};
    out.body = out.body || {};
    out.note = out.note || {};
    if (tr.title !== undefined) out.meta['f-title'] = tr.title;
    if (tr.time !== undefined) out.meta['f-time'] = tr.time;
    if (tr.desc !== undefined) out.body['f-desc'] = tr.desc;
    if (tr.req !== undefined) out.body['f-requirement'] = tr.req;
    if (tr.inReq !== undefined) out.body['f-input-req'] = tr.inReq;
    if (tr.outReq !== undefined) out.body['f-output-req'] = tr.outReq;
    if (tr.gcons !== undefined) out.body['f-gcons'] = tr.gcons;
    if (tr.note !== undefined) out.note['f-note'] = tr.note;
    if (Array.isArray(out.sub)) {
      out.sub.forEach((s, i) => { if (tr[`sub_${i}`] !== undefined) s.desc = tr[`sub_${i}`]; });
    }
    if (Array.isArray(out.io)) {
      out.io.forEach((t, i) => { if (tr[`io_exp_${i}`] !== undefined) t.explain = tr[`io_exp_${i}`]; });
    }
    if (out.score) {
      if (tr.sc_title !== undefined) out.score.title = tr.sc_title;
      if (tr.sc_intro !== undefined) out.score.intro = tr.sc_intro;
      if (tr.sc_outro !== undefined) out.score.outro = tr.sc_outro;
    }
    return out;
  }

  window.PokeTranslate = {
    fnv,
    protect,
    restore,
    translateBatch,
    extractFields,
    applyFields,
  };
})();
