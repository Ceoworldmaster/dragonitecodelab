/* =========================================================================
 * PokéLab Studio — Unified Checker Engine (Built-in + Custom + AI Generator)
 * Shared across: index.html, sinh-test-trinh-duyet.html, stress-test.html
 * Exposes: window.PokeChecker
 * ========================================================================= */
(function () {
  'use strict';

  const STORE_KEY = 'pokelab_checker_v1';

  const MODE_LABELS = {
    ws: 'Bỏ khoảng trắng thừa',
    strict: 'Chính xác tuyệt đối',
    float6: 'Số thực (sai số 1e-6)',
    float9: 'Số thực (sai số 1e-9)',
    nocase: 'Không phân biệt hoa/thường',
    unordered: 'Không xét thứ tự dòng/token',
    custom: 'Custom Checker (code riêng)',
  };

  const DEFAULT_JS_CHK = `function check(inp, out, ans) {
  const a = String(out || '').trim().split(/\\s+/).filter(Boolean);
  const b = String(ans || '').trim().split(/\\s+/).filter(Boolean);
  if (a.length !== b.length) return { ok: false, score: 0, msg: 'Số lượng token khác nhau (' + a.length + ' vs ' + b.length + ')' };
  for (let i = 0; i < a.length; i++) {
    if (a[i] !== b[i]) return { ok: false, score: 0, msg: 'Lệch tại token #' + (i + 1) + ': ' + a[i] + ' vs ' + b[i] };
  }
  return { ok: true, score: 1, msg: 'AC' };
}`;

  const DEFAULT_PY_CHK = `import sys
def read_toks(path):
    with open(path, 'r', encoding='utf-8', errors='replace') as f:
        return f.read().split()

if len(sys.argv) < 4:
    print("Thiếu tham số inp out ans", file=sys.stderr)
    sys.exit(1)
out_t = read_toks(sys.argv[2])
ans_t = read_toks(sys.argv[3])
if out_t != ans_t:
    print(f"WA: {len(out_t)} token vs {len(ans_t)} token", file=sys.stderr)
    sys.exit(1)
`;

  const DEFAULT_CPP_CHK = `#include <bits/stdc++.h>
using namespace std;

int main(int argc, char** argv) {
    if (argc < 4) { cerr << "Thieu tham so inp out ans\\n"; return 1; }
    ifstream fout(argv[2]), fans(argv[3]);
    string a, b;
    long long pos = 0;
    while (fans >> b) {
        pos++;
        if (!(fout >> a)) { cerr << "Thieu output tai token #" << pos << "\\n"; return 1; }
        if (a != b) { cerr << "Lech tai token #" << pos << ": " << a << " vs " << b << "\\n"; return 1; }
    }
    if (fout >> a) { cerr << "Du thua output\\n"; return 1; }
    return 0;
}
`;

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, (c) => (
      { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]
    ));
  }

  function normBase(s) {
    return String(s == null ? '' : s).replace(/\r\n/g, '\n').replace(/\r/g, '\n');
  }

  function apiBaseOf(explicit) {
    if (explicit !== undefined && explicit !== null && String(explicit).trim() !== '') return String(explicit).trim().replace(/\/+$/, '');
    return String(window.AI_STUDIO_API_BASE || window.__API_BASE__ || '').trim().replace(/\/+$/, '');
  }

  function loadState() {
    try {
      const d = JSON.parse(localStorage.getItem(STORE_KEY) || '{}');
      return {
        enabled: Boolean(d.enabled),
        mode: MODE_LABELS[d.mode] ? d.mode : 'ws',
        lang: ['js', 'py', 'cpp'].includes(d.lang) ? d.lang : 'cpp',
        code: {
          cpp: typeof d?.code?.cpp === 'string' ? d.code.cpp : '',
          py: typeof d?.code?.py === 'string' ? d.code.py : '',
          js: typeof d?.code?.js === 'string' ? d.code.js : '',
        },
        note: typeof d.note === 'string' ? d.note : '',
        summary: typeof d.summary === 'string' ? d.summary : '',
      };
    } catch {
      return { enabled: false, mode: 'ws', lang: 'cpp', code: { cpp: '', py: '', js: '' }, note: '', summary: '' };
    }
  }

  function saveState(next) {
    const st = Object.assign(loadState(), next || {});
    try { localStorage.setItem(STORE_KEY, JSON.stringify(st)); } catch {}
    window.dispatchEvent(new CustomEvent('poke-checker-change', { detail: st }));
    return st;
  }

  // ---------- Fast Built-in Comparison Modes ----------
  function compareSync(mode, solOut, bruOut) {
    const m = MODE_LABELS[mode] ? mode : 'ws';
    const aRaw = normBase(bruOut); // contestant / brute
    const bRaw = normBase(solOut); // answer / reference

    if (m === 'strict') {
      const ok = aRaw.trimEnd() === bRaw.trimEnd();
      return { ok, score: ok ? 1 : 0, msg: ok ? 'AC' : 'Khác biệt ký tự/khoảng trắng' };
    }
    if (m === 'ws') {
      const norm = (s) => s.split('\n').map((l) => l.trim().replace(/\s+/g, ' ')).filter((l, i, arr) => l !== '' || i < arr.length - 1).join('\n').trim();
      const ok = norm(aRaw) === norm(bRaw);
      return { ok, score: ok ? 1 : 0, msg: ok ? 'AC' : 'Lệch kết quả' };
    }
    if (m === 'nocase') {
      const tA = aRaw.trim().split(/\s+/).filter(Boolean).map((x) => x.toLowerCase());
      const tB = bRaw.trim().split(/\s+/).filter(Boolean).map((x) => x.toLowerCase());
      const ok = tA.length === tB.length && tA.every((x, i) => x === tB[i]);
      return { ok, score: ok ? 1 : 0, msg: ok ? 'AC' : 'Lệch token (đã bỏ qua hoa/thường)' };
    }
    if (m === 'unordered') {
      const tA = aRaw.trim().split(/\s+/).filter(Boolean).sort();
      const tB = bRaw.trim().split(/\s+/).filter(Boolean).sort();
      const ok = tA.length === tB.length && tA.every((x, i) => x === tB[i]);
      return { ok, score: ok ? 1 : 0, msg: ok ? 'AC' : `Khác tập token (${tA.length} vs ${tB.length})` };
    }
    if (m === 'float6' || m === 'float9') {
      const eps = m === 'float9' ? 1e-9 : 1e-6;
      const tA = aRaw.trim().split(/\s+/).filter(Boolean);
      const tB = bRaw.trim().split(/\s+/).filter(Boolean);
      if (tA.length !== tB.length) {
        return { ok: false, score: 0, msg: `Số token khác nhau (${tA.length} vs ${tB.length})` };
      }
      for (let i = 0; i < tA.length; i++) {
        const na = Number(tA[i]), nb = Number(tB[i]);
        if (Number.isFinite(na) && Number.isFinite(nb)) {
          const diff = Math.abs(na - nb);
          const tol = eps * Math.max(1, Math.abs(nb));
          if (diff > tol) {
            return { ok: false, score: 0, msg: `Sai số vượt ${eps} tại token #${i + 1}: ${tA[i]} vs ${tB[i]} (Δ=${diff.toExponential(2)})` };
          }
        } else if (tA[i] !== tB[i]) {
          return { ok: false, score: 0, msg: `Lệch token #${i + 1}: ${tA[i]} vs ${tB[i]}` };
        }
      }
      return { ok: true, score: 1, msg: `AC (eps=${eps})` };
    }
    // Fallback for custom when called synchronously
    const ok = aRaw.trim() === bRaw.trim();
    return { ok, score: ok ? 1 : 0, msg: ok ? 'AC' : 'Lệch' };
  }

  // ---------- JS Custom Checker Worker ----------
  function runJsCheckerBatch(code, cases, tlSec = 5) {
    const src = `self.onmessage=function(e){try{const fn=new Function(e.data.code+'\\nreturn typeof check==="function"?check:null;')();if(!fn){self.postMessage({ok:false,error:'Cần hàm check(inp, out, ans)'});return;}const res=[];for(let i=0;i<e.data.cases.length;i++){const c=e.data.cases[i];const r=fn(c.inp,c.out,c.ans);if(typeof r==='boolean'){res.push({ok:r,score:r?1:0,msg:r?'AC':'WA'});}else if(r&&typeof r==='object'){const ok=Boolean(r.ok);res.push({ok,score:typeof r.score==='number'?r.score:(ok?1:0),msg:String(r.msg||(ok?'AC':'WA'))});}else{const ok=Boolean(r);res.push({ok,score:ok?1:0,msg:ok?'AC':'WA'});}}self.postMessage({ok:true,results:res});}catch(err){self.postMessage({ok:false,error:err.message||String(err)});}};`;
    const url = URL.createObjectURL(new Blob([src], { type: 'application/javascript' }));
    return new Promise((resolve, reject) => {
      const w = new Worker(url);
      const t = setTimeout(() => { w.terminate(); URL.revokeObjectURL(url); reject(new Error(`Checker JS TLE (${tlSec}s)`)); }, Math.max(1500, tlSec * 1000));
      w.onmessage = (ev) => {
        clearTimeout(t); w.terminate(); URL.revokeObjectURL(url);
        if (ev.data && ev.data.ok) resolve(ev.data.results);
        else reject(new Error((ev.data && ev.data.error) || 'Lỗi chạy checker JS'));
      };
      w.onerror = (err) => {
        clearTimeout(t); w.terminate(); URL.revokeObjectURL(url);
        reject(new Error(err.message || 'Checker Worker error'));
      };
      w.postMessage({ code, cases });
    });
  }

  // ---------- Unified Batch Compare (Built-in / JS Checker / Server C++/Python Checker) ----------
  async function compareBatch(cfg, cases, apiBase, sid) {
    const mode = (cfg && cfg.mode) || loadState().mode || 'ws';
    if (!Array.isArray(cases) || !cases.length) return [];
    if (mode !== 'custom') {
      return cases.map((c) => compareSync(mode, c.ans, c.out));
    }
    const st = loadState();
    const lang = (cfg && cfg.lang) || st.lang || 'js';
    const code = (cfg && cfg.code) || (st.code && st.code[lang]) || '';
    if (!String(code).trim()) {
      throw new Error('Đã chọn Custom Checker nhưng chưa có mã nguồn. Bấm nút "Checker" để dán hoặc dùng AI sinh!');
    }
    if (lang === 'js') {
      return runJsCheckerBatch(code, cases, (cfg && cfg.tl) || 5);
    }
    const r = await fetch(`${apiBaseOf(apiBase)}/api/sinhtest/check`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(sid ? { 'X-Session': sid } : {}),
      },
      body: JSON.stringify({
        checker_code: code,
        checker_lang: lang,
        cases: cases.map((c) => ({ inp: c.inp || '', out: c.out || '', ans: c.ans || '' })),
        tl: (cfg && cfg.tl) || 5,
      }),
    });
    if (!r.ok) {
      const txt = await r.text().catch(() => '');
      throw new Error(txt || `Lỗi chạy checker máy chủ (HTTP ${r.status})`);
    }
    const data = await r.json();
    if (!data || !data.ok) throw new Error((data && data.error) || 'Checker trả về lỗi.');
    return data.results || [];
  }

  // ---------- Read Active Problem Context from Main Editor / localStorage ----------
  function readProblemContext(codeHint) {
    let st = null;
    try {
      if (window.__aiStudioBridge && typeof window.__aiStudioBridge.getCurrentState === 'function') {
        st = window.__aiStudioBridge.getCurrentState();
      }
    } catch {}
    if (!st) {
      try {
        for (let i = 0; i < localStorage.length; i++) {
          const k = localStorage.key(i);
          if (k && /exambuilder|printpdf_exam/i.test(k)) {
            const parsed = JSON.parse(localStorage.getItem(k) || 'null');
            const cand = parsed && parsed.folders && parsed.folders[parsed.activeFolderIdx || 0];
            const prob = cand && cand.problems && cand.problems[cand.activeProblemIdx || 0];
            if (prob && prob.state) { st = prob.state; break; }
            if (parsed && parsed.meta && parsed.body) { st = parsed; break; }
          }
        }
      } catch {}
    }
    const meta = (st && st.meta) || {};
    const body = (st && st.body) || {};
    const io = (st && Array.isArray(st.io) ? st.io : []).map((t) => ({ input: t.input || '', output: t.output || '' }));
    let scoringText = '';
    if (st && st.scoring && st.scoring.enabled) {
      const rows = Array.isArray(st.scoring.rows) ? st.scoring.rows : [];
      scoringText = [st.scoring.note || '', ...rows.map((r) => Array.isArray(r) ? r.join(' | ') : '')].filter(Boolean).join('\n');
    }
    return {
      problemTitle: meta['f-title'] || '',
      code: codeHint || meta['f-code'] || '',
      statement: [body['f-desc'] || '', body['f-req'] || ''].filter(Boolean).join('\n\n'),
      inputSpec: body['f-input-req'] || '',
      outputSpec: body['f-output-req'] || '',
      constraints: body['f-gcons'] || '',
      scoringNote: scoringText || body['f-note'] || '',
      samples: io,
    };
  }

  // ---------- Call Backend AI Checker Generator ----------
  async function aiGenerateChecker(opts, apiBase) {
    const ctx = Object.assign(readProblemContext(opts && opts.code), opts || {});
    const r = await fetch(`${apiBaseOf(apiBase)}/api/ai-checker`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(ctx),
    });
    const d = await r.json().catch(() => ({}));
    if (!r.ok || !d.ok) throw new Error(d.error || `Không sinh được Checker (HTTP ${r.status})`);
    return {
      summary: d.summary || 'Đã sinh bộ Checker theo đề bài.',
      cpp: d.cpp || '',
      py: d.py || '',
      js: d.js || '',
      model: d.model || '',
    };
  }

  // ---------- Ensure Full Checker Trio for ZIP Export (Auto-AI if enabled & empty!) ----------
  async function ensureCheckerFiles(opts, onProgress) {
    const o = opts || {};
    const st = loadState();
    const prog = typeof onProgress === 'function' ? onProgress : () => {};
    const code = {
      cpp: String((o.code && o.code.cpp) || st.code.cpp || '').trim(),
      py: String((o.code && o.code.py) || st.code.py || '').trim(),
      js: String((o.code && o.code.js) || st.code.js || '').trim(),
    };
    const base = apiBaseOf(o.apiBase);
    const hasAny = Boolean(code.cpp || code.py || code.js);

    if (!hasAny) {
      if (!navigator.onLine) {
        throw new Error('Đang Offline nên không thể gọi AI tự sinh Checker. Hãy dán mã Checker JS cục bộ hoặc tắt Custom Checker.');
      }
      prog(`Đang dùng AI sinh Checker cho ${o.problemCode || 'bài thi'}…`);
      const gen = await aiGenerateChecker(o.problemCtx || {}, base);
      code.cpp = gen.cpp || '';
      code.py = gen.py || '';
      code.js = gen.js || '';
      saveState({ enabled: true, mode: 'custom', code, summary: gen.summary || st.summary });
      return { code, summary: gen.summary || '', generated: true };
    }

    const primary = code[st.lang] ? st.lang : (code.cpp ? 'cpp' : code.py ? 'py' : 'js');
    const missing = ['cpp', 'py', 'js'].filter((l) => !code[l]);
    if (missing.length && navigator.onLine) {
      prog(`Đang chuyển checker.${primary} → ${missing.map((m) => '.' + m).join(', ')}…`);
      try {
        const r = await fetch(`${base}/api/ai-convert-code`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ code: code[primary], fromLang: primary, toLangs: missing, role: 'checker' }),
        });
        const d = await r.json().catch(() => ({}));
        if (r.ok && d.ok && d.files) {
          missing.forEach((m) => { if (d.files[m] && d.files[m].trim()) code[m] = d.files[m].trim(); });
        }
      } catch {}
    }
    return { code, summary: st.summary || '', generated: false };
  }

  // ---------- Sleek Light/Dark PokéLab Checker Studio Modal ----------
  function ensureCss() {
    if (document.getElementById('pokeCheckerModalCss')) return;
    const s = document.createElement('style');
    s.id = 'pokeCheckerModalCss';
    s.textContent = `
      .pkc-bd{position:fixed;inset:0;z-index:99996;display:flex;align-items:center;justify-content:center;padding:1rem;background:rgba(8,15,34,.58);backdrop-filter:blur(8px);font-family:'Be Vietnam Pro',system-ui,sans-serif}
      .pkc-card{width:min(760px,96vw);max-height:90vh;display:flex;flex-direction:column;border-radius:18px;border:1.5px solid rgba(59,130,246,.34);background:#fff;color:#0F172A;box-shadow:0 28px 64px -18px rgba(15,23,42,.55);overflow:hidden}
      html[data-theme="dark"] .pkc-card{background:#0D162E;border-color:rgba(56,189,248,.4);color:#E2E8F0}
      .pkc-top{height:3.5px;background:linear-gradient(90deg,#10B981,#0EA5E9,#6366F1,#FACC15)}
      .pkc-head{display:flex;align-items:center;justify-content:space-between;padding:12px 16px;border-bottom:1px dashed rgba(148,163,184,.3)}
      .pkc-head h3{margin:0;font-family:'Baloo 2','Be Vietnam Pro',sans-serif;font-size:1.12rem;font-weight:800;display:flex;align-items:center;gap:8px}
      .pkc-head h3 i{color:#10B981}
      .pkc-x{border:0;background:transparent;font-size:1.05rem;cursor:pointer;color:#64748B;width:30px;height:30px;border-radius:999px}
      .pkc-x:hover{background:rgba(148,163,184,.18);color:#EF4444}
      .pkc-body{padding:12px 16px;display:flex;flex-direction:column;gap:10px;overflow:auto}
      .pkc-row{display:flex;flex-wrap:wrap;align-items:center;gap:8px}
      .pkc-chk{display:inline-flex;align-items:center;gap:7px;font-size:12.5px;font-weight:800;padding:6px 11px;border-radius:10px;border:1.5px solid #CBD5E1;background:#F8FAFC;cursor:pointer}
      html[data-theme="dark"] .pkc-chk{background:#121E3E;border-color:rgba(96,165,250,.28)}
      .pkc-chk input{accent-color:#10B981;width:15px;height:15px}
      .pkc-sel{height:33px;border-radius:9px;border:1.5px solid #CBD5E1;padding:0 10px;font-size:12px;font-weight:700;background:#fff;color:#0F172A}
      html[data-theme="dark"] .pkc-sel{background:#0B142C;border-color:rgba(96,165,250,.28);color:#F1F5F9}
      .pkc-tabs{display:inline-flex;gap:4px;background:#F1F5F9;padding:3px;border-radius:9px}
      html[data-theme="dark"] .pkc-tabs{background:#0B142C}
      .pkc-tab{border:0;background:transparent;padding:4px 11px;border-radius:7px;font-size:11.5px;font-weight:800;cursor:pointer;color:#475569}
      .pkc-tab.on{background:#fff;color:#1D4ED8;box-shadow:0 1px 4px rgba(15,23,42,.12)}
      html[data-theme="dark"] .pkc-tab{color:#94A3B8}
      html[data-theme="dark"] .pkc-tab.on{background:#1B2C58;color:#7DD3FC}
      .pkc-ta{width:100%;box-sizing:border-box;border-radius:10px;border:1.5px solid #CBD5E1;padding:9px 11px;font-family:'JetBrains Mono',monospace;font-size:11.5px;line-height:1.45;resize:vertical;background:#F8FAFC;color:#0F172A}
      html[data-theme="dark"] .pkc-ta{background:#091124;border-color:rgba(96,165,250,.24);color:#E2E8F0}
      .pkc-note{font-size:11px;color:#64748B;line-height:1.4}
      html[data-theme="dark"] .pkc-note{color:#93A8C8}
      .pkc-status{font-size:11.5px;font-weight:700;padding:6px 10px;border-radius:8px;background:#EFF6FF;color:#1D4ED8}
      .pkc-status.err{background:#FEF2F2;color:#DC2626}
      .pkc-status.ok{background:#ECFDF5;color:#047857}
      html[data-theme="dark"] .pkc-status{background:rgba(56,189,248,.14);color:#7DD3FC}
      html[data-theme="dark"] .pkc-status.err{background:rgba(239,68,68,.16);color:#FCA5A5}
      html[data-theme="dark"] .pkc-status.ok{background:rgba(16,185,129,.16);color:#6EE7B7}
      .pkc-foot{display:flex;align-items:center;justify-content:flex-end;gap:8px;padding:10px 16px 14px;border-top:1px dashed rgba(148,163,184,.3)}
      .pkc-btn{padding:7px 13px;border-radius:10px;border:1.5px solid #CBD5E1;background:#fff;color:#1E293B;font-size:12px;font-weight:800;cursor:pointer;display:inline-flex;align-items:center;gap:6px}
      html[data-theme="dark"] .pkc-btn{background:#162448;border-color:rgba(96,165,250,.28);color:#E2E8F0}
      .pkc-btn.ai{background:linear-gradient(135deg,#6366F1,#0EA5E9);border-color:transparent;color:#fff}
      .pkc-btn.pri{background:linear-gradient(135deg,#10B981,#059669);border-color:transparent;color:#fff}
      .pkc-btn:disabled{opacity:.55;cursor:not-allowed}
    `;
    document.head.appendChild(s);
  }

  function openCheckerModal(opts) {
    ensureCss();
    const old = document.getElementById('pokeCheckerModal');
    if (old) old.remove();
    const o = opts || {};
    const st = loadState();
    const codeBuf = { cpp: st.code.cpp || '', py: st.code.py || '', js: st.code.js || '' };
    let curLang = st.lang || 'cpp';
    const ctx = Object.assign(readProblemContext(o.code), o.problemCtx || {});

    const bd = document.createElement('div');
    bd.id = 'pokeCheckerModal';
    bd.className = 'pkc-bd';
    bd.innerHTML = `
      <div class="pkc-card">
        <div class="pkc-top"></div>
        <div class="pkc-head">
          <h3><i class="fa-solid fa-scale-balanced"></i> Cấu hình Checker (Chấm linh hoạt / Custom)</h3>
          <button type="button" class="pkc-x" data-close>✕</button>
        </div>
        <div class="pkc-body">
          <div class="pkc-row">
            <label class="pkc-chk"><input type="checkbox" id="pkcEnabled" ${st.enabled ? 'checked' : ''}> Bài này dùng Checker</label>
            <select id="pkcMode" class="pkc-sel">
              ${Object.entries(MODE_LABELS).map(([k, v]) => `<option value="${k}" ${st.mode === k ? 'selected' : ''}>${v}</option>`).join('')}
            </select>
            <span style="flex:1"></span>
            <input type="file" id="pkcFile" accept=".cpp,.cc,.py,.js,.txt" style="display:none">
            <button type="button" class="pkc-btn" id="pkcUpload"><i class="fa-solid fa-upload"></i> Tải file</button>
            <button type="button" class="pkc-btn ai" id="pkcAiBtn"><i class="fa-solid fa-wand-magic-sparkles"></i> AI sinh Checker</button>
          </div>
          <div class="pkc-note" id="pkcCtxInfo">
            ${ctx.statement || ctx.outputSpec ? `Đã lấy ngữ cảnh đề: <b>${esc(ctx.problemTitle || ctx.code || 'Bài đang mở')}</b> (${ctx.samples.length} sample).` : 'Chưa tìm thấy đề đang mở — bạn có thể mô tả nhanh yêu cầu output / quy tắc chấm ở ô bên dưới để AI sinh Checker.'}
          </div>
          <textarea id="pkcPromptNote" class="pkc-ta" rows="2" placeholder="Ghi chú thêm cho AI (tuỳ chọn): vd 'Chấp nhận mọi hoán vị có tổng kề là số nguyên tố' hoặc 'Sai số số thực <= 1e-6'">${esc(st.note || '')}</textarea>
          <div class="pkc-row" style="justify-content:space-between">
            <div class="pkc-tabs">
              <button type="button" class="pkc-tab ${curLang === 'cpp' ? 'on' : ''}" data-l="cpp">checker.cpp</button>
              <button type="button" class="pkc-tab ${curLang === 'py' ? 'on' : ''}" data-l="py">checker.py</button>
              <button type="button" class="pkc-tab ${curLang === 'js' ? 'on' : ''}" data-l="js">checker.js</button>
            </div>
            <button type="button" class="pkc-btn" id="pkcTplBtn" style="padding:4px 10px;font-size:11px">Chèn mẫu token</button>
          </div>
          <textarea id="pkcCode" class="pkc-ta" rows="11" spellcheck="false" placeholder="Mã nguồn checker (C++/Python nhận argv[1]=inp, argv[2]=out, argv[3]=ans; JS định nghĩa hàm check(inp, out, ans))..."></textarea>
          <div class="pkc-status ${st.summary ? 'ok' : ''}" id="pkcStatus">${esc(st.summary || 'Mẹo: Khi tích "Bài này dùng Checker" mà để trống code, xuất .ZIP sẽ tự gọi AI sinh checker theo đề bài.')}</div>
        </div>
        <div class="pkc-foot">
          <button type="button" class="pkc-btn" data-close>Đóng</button>
          <button type="button" class="pkc-btn pri" id="pkcSave"><i class="fa-solid fa-check"></i> Lưu cấu hình</button>
        </div>
      </div>
    `;
    document.body.appendChild(bd);

    const codeTa = bd.querySelector('#pkcCode');
    const statusEl = bd.querySelector('#pkcStatus');
    codeTa.value = codeBuf[curLang];
    codeTa.addEventListener('input', () => { codeBuf[curLang] = codeTa.value; });

    const setStatus = (txt, cls) => {
      statusEl.className = `pkc-status${cls ? ' ' + cls : ''}`;
      statusEl.textContent = txt;
    };

    bd.querySelectorAll('.pkc-tab').forEach((btn) => {
      btn.onclick = () => {
        codeBuf[curLang] = codeTa.value;
        curLang = btn.dataset.l;
        bd.querySelectorAll('.pkc-tab').forEach((b) => b.classList.toggle('on', b === btn));
        codeTa.value = codeBuf[curLang];
      };
    });

    bd.querySelector('#pkcTplBtn').onclick = () => {
      codeBuf[curLang] = curLang === 'cpp' ? DEFAULT_CPP_CHK : curLang === 'py' ? DEFAULT_PY_CHK : DEFAULT_JS_CHK;
      codeTa.value = codeBuf[curLang];
      bd.querySelector('#pkcEnabled').checked = true;
      bd.querySelector('#pkcMode').value = 'custom';
      setStatus(`Đã chèn mẫu checker.${curLang} cơ bản.`, 'ok');
    };

    bd.querySelector('#pkcUpload').onclick = () => bd.querySelector('#pkcFile').click();
    bd.querySelector('#pkcFile').onchange = async (e) => {
      const f = e.target.files && e.target.files[0];
      if (!f) return;
      const ext = (f.name.split('.').pop() || '').toLowerCase();
      const targetLang = ext === 'py' ? 'py' : ext === 'js' ? 'js' : 'cpp';
      const txt = await f.text();
      codeBuf[targetLang] = txt;
      curLang = targetLang;
      bd.querySelectorAll('.pkc-tab').forEach((b) => b.classList.toggle('on', b.dataset.l === curLang));
      codeTa.value = txt;
      bd.querySelector('#pkcEnabled').checked = true;
      bd.querySelector('#pkcMode').value = 'custom';
      setStatus(`Đã nạp file ${f.name} vào checker.${targetLang}.`, 'ok');
      e.target.value = '';
    };

    bd.querySelector('#pkcAiBtn').onclick = async () => {
      const btn = bd.querySelector('#pkcAiBtn');
      const note = bd.querySelector('#pkcPromptNote').value.trim();
      btn.disabled = true;
      btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Đang sinh…';
      setStatus('Đang gọi AI viết bộ checker.cpp / checker.py / checker.js theo đề bài…');
      try {
        const res = await aiGenerateChecker(Object.assign({}, ctx, {
          scoringNote: [ctx.scoringNote, note].filter(Boolean).join('\n'),
          solutionCode: (o.solutionCode || '').trim() || undefined,
        }), o.apiBase);
        if (res.cpp) codeBuf.cpp = res.cpp;
        if (res.py) codeBuf.py = res.py;
        if (res.js) codeBuf.js = res.js;
        codeTa.value = codeBuf[curLang];
        bd.querySelector('#pkcEnabled').checked = true;
        bd.querySelector('#pkcMode').value = 'custom';
        setStatus(`✓ ${res.summary}`, 'ok');
      } catch (err) {
        setStatus(`✗ ${err.message || err}`, 'err');
      } finally {
        btn.disabled = false;
        btn.innerHTML = '<i class="fa-solid fa-wand-magic-sparkles"></i> AI sinh Checker';
      }
    };

    const close = () => bd.remove();
    bd.addEventListener('click', (e) => { if (e.target === bd || e.target.closest('[data-close]')) close(); });
    bd.querySelector('#pkcSave').onclick = () => {
      codeBuf[curLang] = codeTa.value;
      const saved = saveState({
        enabled: bd.querySelector('#pkcEnabled').checked,
        mode: bd.querySelector('#pkcMode').value,
        lang: curLang,
        code: codeBuf,
        note: bd.querySelector('#pkcPromptNote').value.trim(),
        summary: statusEl.classList.contains('ok') ? statusEl.textContent : st.summary,
      });
      if (typeof o.onSave === 'function') o.onSave(saved);
      close();
    };
  }

  window.PokeChecker = {
    MODE_LABELS,
    DEFAULT_CPP_CHK,
    DEFAULT_PY_CHK,
    DEFAULT_JS_CHK,
    loadState,
    saveState,
    compareSync,
    compareBatch,
    readProblemContext,
    aiGenerateChecker,
    ensureCheckerFiles,
    openCheckerModal,
  };
})();
