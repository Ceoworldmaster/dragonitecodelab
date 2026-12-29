/* =====================================================================
 * PokéLab Stress Arena (/stress-test) — 4-Column Light/Dark IDE Engine
 *   • Real-time syntax highlighter (JS / C++ / Python) following theme
 *   • Synced scroll + line-number gutter + Wrap toggle + Tab indent
 *   • Supports JS (Offline Worker), C++ (g++) & Python 3 via /api/sinhtest/*
 * ===================================================================== */
(function () {
  'use strict';

  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const apiBase = String(window.AI_STUDIO_API_BASE || '').trim().replace(/\/+$/, '');
  const DRAFT_KEY = 'pokelab_stress_draft_v1';
  const THEME_KEY = 'printpdf_ui_theme_v1';

  const GEN_TPLS = {
    js: {
      array: `// Trả về 1 file .INP cho test thứ testIdx (1..N)\nconst n = rng(3, Math.min(20, 4 + testIdx * 2));\nconst a = randArr(n, -10, 20);\nreturn n + '\\n' + a.join(' ') + '\\n';\n`,
      pair: `const n = rng(2, Math.min(30, 3 + testIdx * 2));\nconst k = rng(1, n);\nconst a = randArr(n, 0, 50);\nreturn n + ' ' + k + '\\n' + a.join(' ') + '\\n';\n`,
      multi: `const t = rng(1, 5);\nlet out = t + '\\n';\nfor (let i = 0; i < t; i++) {\n  const n = rng(2, 10);\n  out += n + '\\n' + randArr(n, 1, 20).join(' ') + '\\n';\n}\nreturn out;\n`,
      string: `const n = rng(3, 18);\nreturn n + '\\n' + randStr(n, 'abcd') + '\\n';\n`,
      graph: `const n = rng(3, 8);\nconst m = rng(n - 1, Math.min(15, n * (n - 1) / 2));\nconst edges = randGraph(n, m);\nreturn n + ' ' + edges.length + '\\n' + edges.map(e => e.join(' ')).join('\\n') + '\\n';\n`,
      tree: `const n = rng(3, 12);\nconst edges = randTree(n);\nreturn n + '\\n' + edges.map(e => e.join(' ')).join('\\n') + '\\n';\n`,
    },
    py: {
      array: `import sys, random\nidx = int(sys.argv[1]) if len(sys.argv) > 1 else 1\nrandom.seed(2026 + idx * 997)\nn = random.randint(3, min(20, 4 + idx * 2))\na = [random.randint(-10, 20) for _ in range(n)]\nprint(n)\nprint(*a)\n`,
      pair: `import sys, random\nidx = int(sys.argv[1]) if len(sys.argv) > 1 else 1\nrandom.seed(2026 + idx * 997)\nn = random.randint(2, 20)\nk = random.randint(1, n)\na = [random.randint(0, 50) for _ in range(n)]\nprint(n, k)\nprint(*a)\n`,
      multi: `import sys, random\nidx = int(sys.argv[1]) if len(sys.argv) > 1 else 1\nrandom.seed(2026 + idx * 997)\nt = random.randint(1, 5)\nprint(t)\nfor _ in range(t):\n    n = random.randint(2, 10)\n    print(n)\n    print(*[random.randint(1, 20) for _ in range(n)])\n`,
      string: `import sys, random\nidx = int(sys.argv[1]) if len(sys.argv) > 1 else 1\nrandom.seed(2026 + idx * 997)\nn = random.randint(3, 18)\nprint(n)\nprint(''.join(random.choice('abcd') for _ in range(n)))\n`,
      graph: `import sys, random\nidx = int(sys.argv[1]) if len(sys.argv) > 1 else 1\nrandom.seed(2026 + idx * 997)\nn = random.randint(3, 8)\nm = random.randint(n - 1, min(15, n * (n - 1) // 2))\nedges = set()\nwhile len(edges) < m:\n    u, v = random.randint(1, n), random.randint(1, n)\n    if u != v:\n        edges.add((min(u, v), max(u, v)))\nprint(n, len(edges))\nfor u, v in edges:\n    print(u, v)\n`,
      tree: `import sys, random\nidx = int(sys.argv[1]) if len(sys.argv) > 1 else 1\nrandom.seed(2026 + idx * 997)\nn = random.randint(3, 12)\nprint(n)\nfor i in range(2, n + 1):\n    print(random.randint(1, i - 1), i)\n`,
    },
    cpp: {
      array: `#include <bits/stdc++.h>\nusing namespace std;\n\nint main(int argc, char** argv) {\n    long long idx = argc > 1 ? stoll(argv[1]) : 1;\n    mt19937_64 rng(2026 + idx * 997);\n    auto rnd = [&](long long l, long long r) {\n        return uniform_int_distribution<long long>(l, r)(rng);\n    };\n    int n = rnd(3, min(20LL, 4 + idx * 2));\n    cout << n << "\\n";\n    for (int i = 0; i < n; i++) {\n        cout << rnd(-10, 20) << (i + 1 == n ? '\\n' : ' ');\n    }\n    return 0;\n}\n`,
      pair: `#include <bits/stdc++.h>\nusing namespace std;\n\nint main(int argc, char** argv) {\n    long long idx = argc > 1 ? stoll(argv[1]) : 1;\n    mt19937_64 rng(2026 + idx * 997);\n    auto rnd = [&](long long l, long long r) {\n        return uniform_int_distribution<long long>(l, r)(rng);\n    };\n    int n = rnd(2, 20), k = rnd(1, n);\n    cout << n << " " << k << "\\n";\n    for (int i = 0; i < n; i++) cout << rnd(0, 50) << (i + 1 == n ? '\\n' : ' ');\n    return 0;\n}\n`,
      multi: `#include <bits/stdc++.h>\nusing namespace std;\n\nint main(int argc, char** argv) {\n    long long idx = argc > 1 ? stoll(argv[1]) : 1;\n    mt19937_64 rng(2026 + idx * 997);\n    auto rnd = [&](long long l, long long r) {\n        return uniform_int_distribution<long long>(l, r)(rng);\n    };\n    int t = rnd(1, 5);\n    cout << t << "\\n";\n    while (t--) {\n        int n = rnd(2, 10);\n        cout << n << "\\n";\n        for (int i = 0; i < n; i++) cout << rnd(1, 20) << (i + 1 == n ? '\\n' : ' ');\n    }\n    return 0;\n}\n`,
      string: `#include <bits/stdc++.h>\nusing namespace std;\n\nint main(int argc, char** argv) {\n    long long idx = argc > 1 ? stoll(argv[1]) : 1;\n    mt19937_64 rng(2026 + idx * 997);\n    auto rnd = [&](long long l, long long r) {\n        return uniform_int_distribution<long long>(l, r)(rng);\n    };\n    int n = rnd(3, 18);\n    string cs = "abcd";\n    cout << n << "\\n";\n    for (int i = 0; i < n; i++) cout << cs[rnd(0, cs.size() - 1)];\n    cout << "\\n";\n    return 0;\n}\n`,
      graph: `#include <bits/stdc++.h>\nusing namespace std;\n\nint main(int argc, char** argv) {\n    long long idx = argc > 1 ? stoll(argv[1]) : 1;\n    mt19937_64 rng(2026 + idx * 997);\n    auto rnd = [&](long long l, long long r) {\n        return uniform_int_distribution<long long>(l, r)(rng);\n    };\n    int n = rnd(3, 8);\n    int m = rnd(n - 1, min(15, n * (n - 1) / 2));\n    set<pair<int,int>> e;\n    while ((int)e.size() < m) {\n        int u = rnd(1, n), v = rnd(1, n);\n        if (u != v) e.insert({min(u, v), max(u, v)});\n    }\n    cout << n << " " << e.size() << "\\n";\n    for (auto [u, v] : e) cout << u << " " << v << "\\n";\n    return 0;\n}\n`,
      tree: `#include <bits/stdc++.h>\nusing namespace std;\n\nint main(int argc, char** argv) {\n    long long idx = argc > 1 ? stoll(argv[1]) : 1;\n    mt19937_64 rng(2026 + idx * 997);\n    auto rnd = [&](long long l, long long r) {\n        return uniform_int_distribution<long long>(l, r)(rng);\n    };\n    int n = rnd(3, 12);\n    cout << n << "\\n";\n    for (int i = 2; i <= n; i++) cout << rnd(1, i - 1) << " " << i << "\\n";\n    return 0;\n}\n`,
    },
  };

  const SOL_TPLS = {
    js: `function solve(input) {\n  // Thuật toán tối ưu cần kiểm chứng\n  const tok = input.trim().split(/\\s+/).map(Number);\n  const n = tok[0] || 0;\n  const arr = tok.slice(1, 1 + n);\n  return String(arr.reduce((a, b) => a + b, 0));\n}\n`,
    py: `import sys\ntok = list(map(int, sys.stdin.read().split()))\nn = tok[0] if tok else 0\nprint(sum(tok[1:1+n]))\n`,
    cpp: `#include <bits/stdc++.h>\nusing namespace std;\n\nint main() {\n    ios::sync_with_stdio(false);\n    cin.tie(nullptr);\n    int n;\n    if (!(cin >> n)) return 0;\n    long long s = 0, x;\n    for (int i = 0; i < n && cin >> x; i++) s += x;\n    cout << s << "\\n";\n    return 0;\n}\n`,
  };

  const BRU_TPLS = {
    js: `function solve(input) {\n  // Code trâu (duyệt trực tiếp để kiểm chứng)\n  const tok = input.trim().split(/\\s+/).map(Number);\n  const n = tok[0] || 0;\n  let s = 0;\n  for (let i = 1; i <= n; i++) s += tok[i] || 0;\n  return String(s);\n}\n`,
    py: `import sys\ntok = list(map(int, sys.stdin.read().split()))\nn = tok[0] if tok else 0\ns = 0\nfor i in range(1, n + 1):\n    s += tok[i]\nprint(s)\n`,
    cpp: `#include <bits/stdc++.h>\nusing namespace std;\n\nint main() {\n    ios::sync_with_stdio(false);\n    cin.tie(nullptr);\n    int n;\n    if (!(cin >> n)) return 0;\n    vector<long long> a(n);\n    for (int i = 0; i < n; i++) cin >> a[i];\n    long long s = 0;\n    for (auto x : a) s += x;\n    cout << s << "\\n";\n    return 0;\n}\n`,
  };

  // ---------- Fast Zero-Dependency Syntax Highlighter ----------
  const KW_JS = new Set(['const', 'let', 'var', 'function', 'return', 'for', 'while', 'if', 'else', 'of', 'in', 'new', 'true', 'false', 'null', 'typeof', 'break', 'continue', 'try', 'catch', 'throw']);
  const KW_CPP = new Set(['using', 'namespace', 'std', 'return', 'for', 'while', 'if', 'else', 'do', 'break', 'continue', 'struct', 'class', 'const', 'auto', 'true', 'false', 'nullptr', 'sizeof', 'switch', 'case']);
  const TY_CPP = new Set(['int', 'long', 'double', 'float', 'bool', 'char', 'string', 'void', 'vector', 'pair', 'map', 'set', 'queue', 'stack', 'deque', 'unordered_map', 'unordered_set', 'priority_queue', 'size_t']);
  const KW_PY = new Set(['import', 'from', 'as', 'def', 'return', 'for', 'while', 'if', 'elif', 'else', 'in', 'not', 'and', 'or', 'True', 'False', 'None', 'break', 'continue', 'pass', 'with', 'try', 'except', 'lambda', 'class']);

  function highlightCode(src, lang) {
    const code = String(src == null ? '' : src);
    const out = [];
    const lines = code.split('\n');
    const isPy = lang === 'py';
    const isCpp = lang === 'cpp';
    const kw = isPy ? KW_PY : isCpp ? KW_CPP : KW_JS;

    for (let li = 0; li < lines.length; li++) {
      const line = lines[li];
      if (isCpp && /^\s*#/.test(line)) {
        out.push(`<span class="tk-pre">${esc(line)}</span>`);
        continue;
      }
      let i = 0;
      let res = '';
      while (i < line.length) {
        const ch = line[i];
        // Line comments
        if ((isPy && ch === '#') || (!isPy && ch === '/' && line[i + 1] === '/')) {
          res += `<span class="tk-com">${esc(line.slice(i))}</span>`;
          break;
        }
        // Strings
        if (ch === '"' || ch === "'" || (!isCpp && ch === '`')) {
          let j = i + 1;
          while (j < line.length) {
            if (line[j] === '\\') { j += 2; continue; }
            if (line[j] === ch) { j++; break; }
            j++;
          }
          res += `<span class="tk-str">${esc(line.slice(i, j))}</span>`;
          i = j;
          continue;
        }
        // Numbers
        if (/[0-9]/.test(ch) && (i === 0 || !/[A-Za-z0-9_]/.test(line[i - 1]))) {
          let j = i + 1;
          while (j < line.length && /[0-9.xXa-fA-FeE_]/.test(line[j])) j++;
          res += `<span class="tk-num">${esc(line.slice(i, j))}</span>`;
          i = j;
          continue;
        }
        // Identifiers / keywords / functions / types
        if (/[A-Za-z_]/.test(ch)) {
          let j = i + 1;
          while (j < line.length && /[A-Za-z0-9_]/.test(line[j])) j++;
          const word = line.slice(i, j);
          if (kw.has(word)) res += `<span class="tk-kw">${esc(word)}</span>`;
          else if (isCpp && TY_CPP.has(word)) res += `<span class="tk-type">${esc(word)}</span>`;
          else if (line[j] === '(') res += `<span class="tk-fn">${esc(word)}</span>`;
          else res += esc(word);
          i = j;
          continue;
        }
        res += esc(ch);
        i++;
      }
      out.push(res);
    }
    return out.join('\n') + (code.endsWith('\n') ? ' ' : '');
  }

  const state = {
    genLang: 'js',
    solLang: 'js',
    bruLang: 'js',
    genCode: { js: GEN_TPLS.js.array, py: GEN_TPLS.py.array, cpp: GEN_TPLS.cpp.array },
    solCode: { ...SOL_TPLS },
    bruCode: { ...BRU_TPLS },
    serverOnline: false,
    running: false,
    stopReq: false,
    results: [],
    selIdx: -1,
    filter: 'all',
  };

  function syncGenHint() {
    const h = $('stGenHint'), f = $('stGenFoot');
    if (state.genLang === 'js') {
      if (h) h.textContent = 'JS · trả về chuỗi .INP';
      if (f) f.innerHTML = '<code>rng</code> · <code>randArr</code> · <code>randPerm</code> · <code>randStr</code> · <code>randTree</code> · <code>randGraph</code>';
    } else if (state.genLang === 'py') {
      if (h) h.textContent = 'Python 3 · in .INP ra stdout';
      if (f) f.innerHTML = 'Nhận chỉ số test qua <code>sys.argv[1]</code> (chạy trên server).';
    } else {
      if (h) h.textContent = 'C++ (g++) · in .INP ra stdout';
      if (f) f.innerHTML = 'Nhận chỉ số test qua <code>argv[1]</code> (biên dịch g++ trên server).';
    }
  }

  // ---------- Seeded RNG helpers exposed inside JS generator ----------
  function makeGenHelpers(seedVal) {
    let s = (Number(seedVal) || 1) >>> 0;
    const rnd = () => {
      s = (s + 0x6D2B79F5) >>> 0;
      let t = Math.imul(s ^ (s >>> 15), 1 | s);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
    const rng = (l, r) => l + Math.floor(rnd() * (Math.max(l, r) - l + 1));
    const randArr = (n, l, r) => Array.from({ length: Math.max(0, n) }, () => rng(l, r));
    const randPerm = (n) => {
      const a = Array.from({ length: n }, (_, i) => i + 1);
      for (let i = n - 1; i > 0; i--) { const j = rng(0, i); [a[i], a[j]] = [a[j], a[i]]; }
      return a;
    };
    const randStr = (n, cs) => {
      const alpha = cs || 'abcdefghijklmnopqrstuvwxyz';
      return Array.from({ length: Math.max(0, n) }, () => alpha[rng(0, alpha.length - 1)]).join('');
    };
    const randTree = (n) => {
      const edges = [];
      for (let i = 2; i <= n; i++) edges.push([rng(1, i - 1), i]);
      return edges;
    };
    const randGraph = (n, m) => {
      const edges = [];
      const seen = new Set();
      const maxE = Math.min(m, n * (n - 1) / 2);
      let tries = 0;
      while (edges.length < maxE && tries < maxE * 10 + 40) {
        tries++;
        const u = rng(1, n), v = rng(1, n);
        if (u === v) continue;
        const k = u < v ? `${u}-${v}` : `${v}-${u}`;
        if (seen.has(k)) continue;
        seen.add(k);
        edges.push([u, v]);
      }
      return edges;
    };
    return { rng, randArr, randPerm, randStr, randTree, randGraph };
  }

  function runGen(genCode, seed, testIdx) {
    const h = makeGenHelpers(seed + testIdx * 9973);
    const argv = ['gen.js', String(testIdx), '1', String(seed)];
    const argc = argv.length;
    const fn = new Function('testIdx', 'rng', 'randArr', 'randPerm', 'randStr', 'randTree', 'randGraph', 'totalTests', 'argc', 'argv', 'seed', 'rand', 'randint', genCode);
    const out = fn(testIdx, h.rng, h.randArr, h.randPerm, h.randStr, h.randTree, h.randGraph, 1, argc, argv, seed, h.rng, h.rng);
    return String(out == null ? '' : out);
  }

  // ---------- JS Worker & Server Runners ----------
  function runJsWorker(code, inputs, tlSec) {
    const src = `self.onmessage=function(e){try{const f=new Function(e.data.code+'\\nreturn typeof solve==="function"?solve:null;')();if(!f){self.postMessage({ok:false,error:'Cần hàm solve(input)'});return;}const o=[];for(let i=0;i<e.data.inputs.length;i++){o.push(String(f(e.data.inputs[i])??'').trimEnd()+'\\n');}self.postMessage({ok:true,outputs:o});}catch(err){self.postMessage({ok:false,error:err.message||String(err)});}};`;
    const url = URL.createObjectURL(new Blob([src], { type: 'application/javascript' }));
    return new Promise((resolve, reject) => {
      const w = new Worker(url);
      const timer = setTimeout(() => { w.terminate(); URL.revokeObjectURL(url); reject(new Error(`TLE (${tlSec}s)`)); }, Math.max(1200, tlSec * 1000));
      w.onmessage = (ev) => {
        clearTimeout(timer); w.terminate(); URL.revokeObjectURL(url);
        if (ev.data.ok) resolve(ev.data.outputs);
        else reject(new Error(ev.data.error));
      };
      w.onerror = (err) => { clearTimeout(timer); w.terminate(); URL.revokeObjectURL(url); reject(new Error(err.message || 'Worker error')); };
      w.postMessage({ code, inputs });
    });
  }

  // Accurate OI Verdict Classifier: TLE / MLE / RTE / CE
  function classifyVerdict(errMsg) {
    const m = String(errMsg || '').toLowerCase();
    if (/(tle|time\s*limit|timed\s*out|quá thời gian|timeout|aborterror|hết giờ)/.test(m)) return 'tle';
    if (/(mle|memory\s*limit|out\s*of\s*memory|bad_alloc|memoryerror|vượt bộ nhớ|heap\s*out|sigkill|exit\s*code\s*137|code\s*137|allocation\s*failed)/.test(m)) return 'mle';
    if (/(lỗi biên dịch|compile\s*error|compilation|syntaxerror|biên dịch\s*solve|biên dịch\s*gen)/.test(m)) return 'ce';
    return 'rte';
  }
  const VERDICT_LABEL = { ac: 'AC', wa: 'WA', tle: 'TLE', mle: 'MLE', rte: 'RTE', ce: 'CE', er: 'ERR' };

  async function runServerCode(lang, code, inputs, tlSec, tag, onProg) {
    const limitSec = Math.max(0.5, Number(tlSec) || 5);
    const sid = `st-${tag}-${Date.now()}-${Math.floor(Math.random() * 999)}`;
    const job = `st-${tag}-${Date.now()}`;
    const post = async (action, body, abortCtrl) => {
      const r = await fetch(`${apiBase}/api/sinhtest/${action}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-Session': sid },
        body: JSON.stringify(body || {}),
        signal: abortCtrl ? abortCtrl.signal : undefined,
      });
      if (!r.ok) {
        const rawTxt = await r.text().catch(() => '');
        const pe = window.parseApiError ? window.parseApiError(rawTxt, r.status) : { message: rawTxt || `HTTP ${r.status}`, code: '' };
        const e = new Error(pe.message);
        e.apiCode = pe.code;
        e.status = r.status;
        e.raw = rawTxt;
        throw e;
      }
      return r;
    };
    const pyGen = `import sys, json\n_X = json.loads(${JSON.stringify(JSON.stringify(inputs))})\n_i = max(0, min(len(_X) - 1, (int(sys.argv[1]) - 1) if len(sys.argv) > 1 else 0))\nsys.stdout.write(_X[_i])\n`;
    const hardCtrl = new AbortController();
    const graceMs = lang === 'cpp' ? 4500 : 2000;
    const hardMs = Math.max(2000, graceMs + Math.ceil(limitSec * 1000 * Math.max(1, inputs.length)));
    const hardTimer = setTimeout(() => hardCtrl.abort(), hardMs);
    let polling = true;
    const pollLoop = (async () => {
      while (polling) {
        await new Promise((res) => setTimeout(res, 1200));
        if (!polling) break;
        try {
          const pr = await (await post('progress', { job })).json();
          if (polling && pr && pr.total && onProg) onProg(pr.done || 0, pr.total);
        } catch (pe) {
          if (pe && (pe.status === 429 || /RATE_LIMITED/i.test(pe.apiCode || ''))) break;
        }
      }
    })();
    try {
      await post('clear', {}).catch(() => {});
      await post('add', {
        code: 'ST', n: String(inputs.length), tl: String(Math.max(1, Math.min(20, Math.ceil(limitSec)))),
        gen: pyGen, gen_lang: 'py', solve: code, solve_lang: lang, job,
      }, hardCtrl);
      clearTimeout(hardTimer);
      polling = false;
      const outs = [];
      for (let k = 0; k < inputs.length; k++) {
        const vw = await (await post('view', { k })).json();
        outs.push(vw.out != null ? String(vw.out) : '');
      }
      if (onProg) onProg(inputs.length, inputs.length);
      return outs;
    } catch (err) {
      if (err && err.name === 'AbortError') {
        throw new Error(`TLE (quá thời gian giới hạn ${limitSec}s — đã tự ngắt)`);
      }
      throw err;
    } finally {
      clearTimeout(hardTimer);
      polling = false;
      pollLoop.catch(() => {});
      post('reset', {}).catch(() => {});
    }
  }

  async function generateInputsOnServer(lang, genCode, count, tlSec, onProg) {
    if (!state.serverOnline) throw new Error('Bộ sinh C++ / Python cần máy chủ biên dịch Online. Hãy chọn JS (Offline) hoặc bật server.');
    const sid = `st-gen-${Date.now()}-${Math.floor(Math.random() * 999)}`;
    const job = `gen-${Date.now()}`;
    const post = async (action, body) => {
      const r = await fetch(`${apiBase}/api/sinhtest/${action}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-Session': sid },
        body: JSON.stringify(body || {}),
      });
      if (!r.ok) {
        const rawTxt = await r.text().catch(() => '');
        const pe = window.parseApiError ? window.parseApiError(rawTxt, r.status) : { message: rawTxt || `HTTP ${r.status}`, code: '' };
        const e = new Error(pe.message);
        e.apiCode = pe.code;
        e.status = r.status;
        e.raw = rawTxt;
        throw e;
      }
      return r;
    };
    const noopSolve = 'import sys\nsys.stdin.read()\nprint("0")\n';
    let polling = true;
    const pollLoop = (async () => {
      while (polling) {
        await new Promise((res) => setTimeout(res, 1200));
        if (!polling) break;
        try {
          const pr = await (await post('progress', { job })).json();
          if (polling && pr && pr.total && onProg) onProg(pr.done || 0, pr.total);
        } catch (pe) {
          if (pe && (pe.status === 429 || /RATE_LIMITED/i.test(pe.apiCode || ''))) break;
        }
      }
    })();
    try {
      await post('clear', {}).catch(() => {});
      await post('add', {
        code: 'GEN', n: String(count), tl: String(Math.max(1, Math.min(20, Math.ceil(tlSec)))),
        gen: genCode, gen_lang: lang, solve: noopSolve, solve_lang: 'py', job,
      });
      polling = false;
      const ins = [];
      for (let k = 0; k < count; k++) {
        const vw = await (await post('view', { k })).json();
        ins.push(vw.inp != null ? String(vw.inp) : '');
      }
      if (onProg) onProg(count, count);
      return ins;
    } finally {
      polling = false;
      pollLoop.catch(() => {});
      post('reset', {}).catch(() => {});
    }
  }

  async function runCode(lang, code, inputs, tlSec, tag, onProg) {
    if (lang === 'js') return runJsWorker(code, inputs, tlSec);
    if (!state.serverOnline) throw new Error('C++ / Python cần máy chủ biên dịch Online. Hãy chọn JS (Offline) hoặc bật server.');
    return runServerCode(lang, code, inputs, tlSec, tag, onProg);
  }

  // ---------- Editor Sync: Gutter + Syntax Highlight + Scroll ----------
  function syncEditor(taId, gutId, hlId, getLang) {
    const ta = $(taId), gut = $(gutId), hl = $(hlId);
    if (!ta) return;
    const text = ta.value || '';
    const n = text.split('\n').length;
    if (gut) gut.textContent = Array.from({ length: n }, (_, i) => i + 1).join('\n');
    if (hl) {
      hl.innerHTML = highlightCode(text, typeof getLang === 'function' ? getLang() : 'js');
      hl.scrollTop = ta.scrollTop;
      hl.scrollLeft = ta.scrollLeft;
    }
  }

  function bindEditor(taId, gutId, hlId, getLang, onInput) {
    const ta = $(taId), gut = $(gutId), hl = $(hlId);
    const upd = () => { syncEditor(taId, gutId, hlId, getLang); if (onInput) onInput(ta.value); };
    ta.addEventListener('input', upd);
    ta.addEventListener('scroll', () => {
      if (gut) gut.scrollTop = ta.scrollTop;
      if (hl) { hl.scrollTop = ta.scrollTop; hl.scrollLeft = ta.scrollLeft; }
    });
    ta.addEventListener('keydown', (e) => {
      if (e.key === 'Tab') {
        e.preventDefault();
        const s = ta.selectionStart, end = ta.selectionEnd;
        ta.value = ta.value.slice(0, s) + '    ' + ta.value.slice(end);
        ta.selectionStart = ta.selectionEnd = s + 4;
        upd();
      }
    });
    syncEditor(taId, gutId, hlId, getLang);
  }

  function normOut(s, strict) {
    const t = String(s == null ? '' : s).replace(/\r\n/g, '\n').replace(/\r/g, '\n');
    if (strict) return t.trimEnd();
    return t.split('\n').map((l) => l.trim().replace(/\s+/g, ' ')).filter((l, i, a) => l !== '' || i < a.length - 1).join('\n').trim();
  }

  function saveDraft() {
    try {
      state.genCode[state.genLang] = $('stGenCode').value;
      state.solCode[state.solLang] = $('stSolCode').value;
      state.bruCode[state.bruLang] = $('stBruCode').value;
      localStorage.setItem(DRAFT_KEY, JSON.stringify({
        genLang: state.genLang,
        genCode: state.genCode,
        solLang: state.solLang,
        bruLang: state.bruLang,
        solCode: state.solCode,
        bruCode: state.bruCode,
        rounds: $('stRounds').value,
        seed: $('stSeed').value,
        tl: $('stTl').value,
      }));
    } catch {}
  }

  function loadDraft() {
    try {
      const d = JSON.parse(localStorage.getItem(DRAFT_KEY) || 'null');
      if (d) {
        if (d.genCode && typeof d.genCode === 'object') state.genCode = { js: GEN_TPLS.js.array, py: GEN_TPLS.py.array, cpp: GEN_TPLS.cpp.array, ...d.genCode };
        else if (typeof d.gen === 'string') state.genCode.js = d.gen;
        if (d.genLang) state.genLang = d.genLang;
        if (d.solCode) state.solCode = { ...SOL_TPLS, ...d.solCode };
        if (d.bruCode) state.bruCode = { ...BRU_TPLS, ...d.bruCode };
        if (d.solLang) state.solLang = d.solLang;
        if (d.bruLang) state.bruLang = d.bruLang;
        if (d.rounds) $('stRounds').value = d.rounds;
        if (d.seed) $('stSeed').value = d.seed;
        if (d.tl) $('stTl').value = d.tl;
        return;
      }
    } catch {}
  }

  function pullFromTestgenDraft() {
    try {
      const raw = localStorage.getItem('pokelab_testgen_draft_v2');
      if (!raw) return false;
      const d = JSON.parse(raw);
      if (d && d.cgJsCode && d.cgJsCode.trim()) state.genCode.js = d.cgJsCode;
      if (d && d.cgPyCode && d.cgPyCode.trim()) state.genCode.py = d.cgPyCode;
      if (d && d.cgCppCode && d.cgCppCode.trim()) state.genCode.cpp = d.cgCppCode;
      if (d && d.solJsCode) state.solCode.js = d.solJsCode;
      if (d && d.solPyCode) state.solCode.py = d.solPyCode;
      if (d && d.solCppCode) state.solCode.cpp = d.solCppCode;
      $('stGenCode').value = state.genCode[state.genLang] || '';
      $('stSolCode').value = state.solCode[state.solLang] || '';
      syncEditor('stGenCode', 'stGenGutter', 'stGenHl', () => state.genLang);
      syncEditor('stSolCode', 'stSolGutter', 'stSolHl', () => state.solLang);
      $('stSbSummary').textContent = 'Đã nạp JS / Py / C++ từ bản nháp Sinh test!';
      return true;
    } catch { return false; }
  }

  // ---------- Render Result Pills & Stacked Diff inside Col 4 ----------
  function renderResultAt(i) {
    state.selIdx = i;
    const strip = $('stPillStrip');
    strip.querySelectorAll('.st-tpill').forEach((p) => p.classList.toggle('sel', Number(p.dataset.i) === i));
    const r = state.results[i];
    if (!r) return;
    $('stCopyInpBtn').disabled = false;
    $('stDlInpBtn').disabled = false;
    const scoreTxt = typeof r.score === 'number' && r.score > 0 && r.score < 1 ? ` · ${(r.score * 100).toFixed(0)}%` : '';
    const msgTxt = r.chkMsg && r.chkMsg !== 'AC' && r.chkMsg !== 'WA' ? ` — ${r.chkMsg.slice(0, 72)}` : '';
    $('stResTitle').textContent = `Test #${r.idx} · ${r.status.toUpperCase()}${scoreTxt}${msgTxt}`;
    $('stDiffInp').textContent = String(r.input || '').slice(0, 6000) || '(trống)';

    const aLines = String(r.solOut ?? '').replace(/\r\n/g, '\n').split('\n');
    const bLines = String(r.bruOut ?? '').replace(/\r\n/g, '\n').split('\n');
    const maxL = Math.max(aLines.length, bLines.length);
    const solHtml = [], bruHtml = [];
    for (let k = 0; k < Math.min(maxL, 140); k++) {
      const la = aLines[k] ?? '', lb = bLines[k] ?? '';
      const same = la.trimEnd() === lb.trimEnd();
      solHtml.push(`<div class="st-dl ${same ? '' : 'good'}">${esc(la || ' ')}</div>`);
      bruHtml.push(`<div class="st-dl ${same ? '' : 'bad'}">${esc(lb || ' ')}</div>`);
    }
    $('stDiffSol').innerHTML = r.err ? `<div class="st-dl bad">${esc(r.err)}</div>` : solHtml.join('');
    $('stDiffBru').innerHTML = r.err ? `<div class="st-dl bad">${esc(r.err)}</div>` : bruHtml.join('');
  }

  function syncVerdictCounts() {
    const c = { ac: 0, wa: 0, tle: 0, mle: 0, rte: 0, ce: 0 };
    state.results.forEach((r) => { if (c[r.status] !== undefined) c[r.status]++; });
    if ($('stCntAll')) $('stCntAll').textContent = `ALL ${state.results.length}`;
    if ($('stCntAc')) $('stCntAc').textContent = `AC ${c.ac}`;
    if ($('stCntWa')) $('stCntWa').textContent = `WA ${c.wa}`;
    if ($('stCntTle')) $('stCntTle').textContent = `TLE ${c.tle}`;
    if ($('stCntMle')) $('stCntMle').textContent = `MLE ${c.mle}`;
    if ($('stCntRte')) $('stCntRte').textContent = `RTE ${c.rte}`;
    if ($('stCntCe')) $('stCntCe').textContent = `CE ${c.ce}`;
  }

  function renderPills() {
    syncVerdictCounts();
    const strip = $('stPillStrip');
    const shown = state.filter === 'all' ? state.results : state.results.filter((r) => r.status === state.filter);
    if (!shown.length) {
      strip.innerHTML = `<span class="st-empty-hint">${state.results.length ? 'Không có test ở bộ lọc này.' : 'Chưa có test nào.'}</span>`;
      return;
    }
    strip.innerHTML = shown.map((r) => {
      const i = state.results.indexOf(r);
      return `<button type="button" class="st-tpill ${r.status} ${i === state.selIdx ? 'sel' : ''}" data-i="${i}">#${String(r.idx).padStart(2, '0')} ${r.status === 'ac' ? '✓' : r.status === 'wa' ? '✗' : (VERDICT_LABEL[r.status] || '!')}</button>`;
    }).join('');
    strip.querySelectorAll('.st-tpill').forEach((b) => { b.onclick = () => renderResultAt(Number(b.dataset.i)); });
  }

  // ---------- Main Stress Test Runner ----------
  async function runStress() {
    if (state.running) return;
    saveDraft();
    state.running = true;
    state.stopReq = false;
    state.results = [];
    state.selIdx = -1;

    const rounds = Math.max(1, Math.min(200, Number($('stRounds').value) || 30));
    const seed = Number($('stSeed').value) || 2026;
    const tl = Math.max(0.5, Math.min(20, Number($('stTl').value) || 5));
    const cmpMode = $('stCmpMode').value || 'ws';
    const strict = cmpMode === 'strict';
    const stopWa = $('stStopWa').checked;
    const checkCases = async (cases) => {
      if (window.PokeChecker) {
        const stChk = window.PokeChecker.loadState();
        return window.PokeChecker.compareBatch({ mode: cmpMode, lang: stChk.lang, tl }, cases, apiBase, 'st-chk');
      }
      return cases.map((c) => {
        const ok = normOut(c.ans, strict) === normOut(c.out, strict);
        return { ok, score: ok ? 1 : 0, msg: ok ? 'AC' : 'WA' };
      });
    };
    const genCode = $('stGenCode').value;
    const solCode = $('stSolCode').value;
    const bruCode = $('stBruCode').value;

    $('stRunBtn').disabled = true;
    $('stStopBtn').classList.remove('hidden');
    // Immediately clear all previous content in Column 4
    $('stResTitle').textContent = 'Đang chạy…';
    $('stVerdict').className = 'st-verdict run';
    $('stVerdict').textContent = 'Đang chạy…';
    syncVerdictCounts();
    $('stProgPct').textContent = '0%';
    $('stProgFill').style.width = '0%';
    $('stProgText').textContent = 'Đang khởi tạo…';
    $('stPillStrip').innerHTML = '<span class="st-empty-hint">Đang chạy Stress Test mới…</span>';
    $('stDiffInp').textContent = '—';
    $('stDiffSol').innerHTML = '<div class="st-dl-empty">—</div>';
    $('stDiffBru').innerHTML = '<div class="st-dl-empty">—</div>';
    $('stCopyInpBtn').disabled = true;
    $('stDlInpBtn').disabled = true;
    $('stProgFill').classList.add('running');
    const startedAt = Date.now();
    let ac = 0, wa = 0, er = 0;
    let lastPct = 0, lastMsg = 'Đang khởi tạo…';
    const elapsed = () => ((Date.now() - startedAt) / 1000).toFixed(1) + 's';

    const updateProgPct = (pct, msg) => {
      const clamped = Math.max(0, Math.min(100, Math.round(pct)));
      lastPct = clamped;
      if (msg) lastMsg = msg;
      $('stProgPct').textContent = `${clamped}% · ${elapsed()}`;
      $('stProgFill').style.width = `${clamped}%`;
      $('stProgText').textContent = lastMsg;
      syncVerdictCounts();
    };
    const updateProg = (done, msg) => updateProgPct((done / rounds) * 100, msg);
    const clock = setInterval(() => {
      if (!state.running) return;
      $('stProgPct').textContent = `${lastPct}% · ${elapsed()}`;
    }, 300);

    try {
      const bothJs = state.solLang === 'js' && state.bruLang === 'js';
      const genIsJs = state.genLang === 'js';

      // Helper: generate ONLY a small slice [start..start+sz-1] on demand -> minimal RAM & instant early-stop!
      const genWave = async (startOneBased, sz) => {
        if (genIsJs) {
          const arr = [];
          for (let j = 0; j < sz; j++) arr.push(runGen(genCode, seed, startOneBased + j));
          return arr;
        }
        return generateInputsOnServer(state.genLang, genCode, sz, tl, (d, t) => {
          const pct = ((startOneBased - 1) + (d / Math.max(1, t)) * sz * 0.35) / Math.max(1, rounds) * 95;
          updateProgPct(pct, `Sinh #${startOneBased}..#${startOneBased + sz - 1} (${d}/${t} ${state.genLang.toUpperCase()})…`);
        });
      };

      if (bothJs && genIsJs) {
        // Pure JS: TRUE 1-by-1 stream (generate 1 -> run SOL & BRUTE -> check -> stop immediately if WA/Stop!)
        for (let i = 1; i <= rounds; i++) {
          if (state.stopReq) break;
          updateProgPct(((i - 1) / rounds) * 98, `Sinh & chấm test #${i}/${rounds}…`);
          const inp = runGen(genCode, seed, i);
          try {
            const [resA, resB] = await Promise.allSettled([
              runCode('js', solCode, [inp], tl, 'sol'),
              runCode('js', bruCode, [inp], tl, 'bru'),
            ]);
            if (resA.status === 'rejected' || resB.status === 'rejected') {
              const who = resA.status === 'rejected' ? 'SOL' : 'BRUTE';
              const msg = (resA.status === 'rejected' ? resA.reason : resB.reason)?.message || 'Runtime error';
              const v = classifyVerdict(msg);
              er++;
              state.results.push({ idx: i, status: v, input: inp, solOut: '', bruOut: '', err: `${who}: ${msg}` });
              renderPills(); renderResultAt(state.results.length - 1);
              updateProgPct((i / rounds) * 100, `${who}: ${VERDICT_LABEL[v]} tại Test #${i}`);
              if (stopWa) break;
              continue;
            }
            const outA = resA.value[0], outB = resB.value[0];
            const [chk] = await checkCases([{ inp, out: outB, ans: outA }]);
            const ok = Boolean(chk && chk.ok);
            const cMsg = chk && chk.msg ? String(chk.msg) : '';
            if (ok) ac++; else wa++;
            state.results.push({ idx: i, status: ok ? 'ac' : 'wa', input: inp, solOut: outA, bruOut: outB, chkMsg: cMsg, score: chk ? chk.score : (ok ? 1 : 0) });
            renderPills();
            if (!ok) {
              renderResultAt(state.results.length - 1);
              if (stopWa) {
                updateProgPct(100, `Đã dừng sớm tại Test #${i} (WA)${cMsg ? ' · ' + cMsg.slice(0, 60) : ''}`);
                break;
              }
            }
          } catch (err) {
            er++;
            state.results.push({ idx: i, status: 'er', input: inp, solOut: '', bruOut: '', err: err.message || String(err) });
            renderPills(); renderResultAt(state.results.length - 1);
            if (stopWa) break;
          }
          updateProgPct((i / rounds) * 100, `Hoàn tất ${i}/${rounds} test (AC ${ac}, WA ${wa})`);
        }
        if (!wa && !er && state.results.length && state.selIdx < 0) renderResultAt(0);
      } else {
        // Streaming wave-by-wave (generate wave -> check wave -> free RAM -> stop early on WA/Stop!)
        // When stopWa is ON: progressive [1, 4, 5, 10...] so Test #1 catches bugs immediately with just 1 test in RAM!
        // When stopWa is OFF: capped waves of 10 so server RAM stays low & UI updates live!
        const waveSizes = stopWa ? [1, 4, 5, 10] : [10];
        let cursor = 0, wIdx = 0;
        while (cursor < rounds && !state.stopReq) {
          const sz = Math.min(waveSizes[Math.min(wIdx, waveSizes.length - 1)], rounds - cursor);
          wIdx++;
          const startNum = cursor + 1;
          updateProgPct((cursor / rounds) * 95, `Sinh test #${startNum}..#${cursor + sz}/${rounds}…`);
          const slice = await genWave(startNum, sz);
          if (state.stopReq) break;

          if (bothJs) {
            // Check 1-by-1 inside the fetched wave so we stop immediately on WA
            let stopNow = false;
            for (let j = 0; j < slice.length; j++) {
              if (state.stopReq) { stopNow = true; break; }
              const gi = cursor + j + 1;
              const inp = slice[j];
              const [resA, resB] = await Promise.allSettled([
                runCode('js', solCode, [inp], tl, 'sol'),
                runCode('js', bruCode, [inp], tl, 'bru'),
              ]);
              if (resA.status === 'rejected' || resB.status === 'rejected') {
                const who = resA.status === 'rejected' ? 'SOL' : 'BRUTE';
                const msg = (resA.status === 'rejected' ? resA.reason : resB.reason)?.message || 'Runtime error';
                const v = classifyVerdict(msg);
                er++;
                state.results.push({ idx: gi, status: v, input: inp, solOut: '', bruOut: '', err: `${who}: ${msg}` });
                renderPills(); renderResultAt(state.results.length - 1);
                if (stopWa) { stopNow = true; break; }
                continue;
              }
              const outA = resA.value[0], outB = resB.value[0];
              const [chk] = await checkCases([{ inp, out: outB, ans: outA }]);
              const ok = Boolean(chk && chk.ok);
              const cMsg = chk && chk.msg ? String(chk.msg) : '';
              if (ok) ac++; else wa++;
              state.results.push({ idx: gi, status: ok ? 'ac' : 'wa', input: inp, solOut: outA, bruOut: outB, chkMsg: cMsg, score: chk ? chk.score : (ok ? 1 : 0) });
              renderPills();
              if (!ok) {
                state.selIdx = state.results.length - 1;
                renderResultAt(state.selIdx);
                if (stopWa) {
                  updateProgPct(100, `Đã dừng sớm tại Test #${gi} (WA)${cMsg ? ' · ' + cMsg.slice(0, 60) : ''}`);
                  stopNow = true;
                  break;
                }
              }
            }
            if (stopNow) break;
          } else {
            let doneA = 0, doneB = 0;
            const paintWave = () => {
              const frac = (cursor + (doneA + doneB) / 2) / Math.max(1, rounds);
              updateProgPct(frac * 96, `Kiểm #${startNum}..#${cursor + sz}/${rounds} (AC ${ac}, WA ${wa})`);
            };
            paintWave();
            const [resA, resB] = await Promise.allSettled([
              runCode(state.solLang, solCode, slice, tl, 'sol', (d) => { doneA = d; paintWave(); }),
              runCode(state.bruLang, bruCode, slice, tl, 'bru', (d) => { doneB = d; paintWave(); }),
            ]);
            if (resA.status === 'rejected' || resB.status === 'rejected') {
              const who = resA.status === 'rejected' ? 'SOL' : 'BRUTE';
              const msg = (resA.status === 'rejected' ? resA.reason : resB.reason)?.message || 'Runtime error';
              const v = classifyVerdict(msg);
              er++;
              state.results.push({ idx: startNum, status: v, input: slice[0] || '', solOut: '', bruOut: '', err: `${who}: ${msg}` });
              renderPills();
              renderResultAt(state.results.length - 1);
              updateProgPct(((cursor + sz) / Math.max(1, rounds)) * 100, `${who}: ${VERDICT_LABEL[v] || v.toUpperCase()} ở đợt #${startNum}..#${cursor + sz}`);
              if (stopWa || v === 'ce') break;
              cursor += slice.length;
              continue;
            }
            const outsA = resA.value, outsB = resB.value;
            const chkRes = await checkCases(slice.map((inp, j) => ({ inp, out: outsB[j], ans: outsA[j] })));
            let hitWa = false;
            for (let j = 0; j < slice.length; j++) {
              const gi = cursor + j;
              const chk = chkRes[j] || { ok: false, msg: '' };
              const ok = Boolean(chk.ok);
              if (ok) ac++; else wa++;
              state.results.push({ idx: gi + 1, status: ok ? 'ac' : 'wa', input: slice[j], solOut: outsA[j], bruOut: outsB[j], chkMsg: chk.msg || '', score: chk.score });
              if (!ok && state.selIdx < 0) state.selIdx = state.results.length - 1;
              if (!ok && stopWa) {
                state.selIdx = state.results.length - 1;
                hitWa = true;
                break;
              }
            }
            renderPills();
            if (hitWa) {
              renderResultAt(state.selIdx);
              updateProgPct(100, `Đã dừng sớm tại Test #${state.results[state.selIdx].idx} (WA)`);
              break;
            }
          }
          cursor += sz;
          updateProgPct((cursor / rounds) * 100, `Đã kiểm ${cursor}/${rounds} test (AC ${ac}, WA ${wa})`);
        }
        if (state.results.length) {
          if (state.selIdx >= 0) renderResultAt(state.selIdx);
          else renderResultAt(0);
        }
        if (!wa && !er && !state.stopReq && state.results.length) {
          updateProgPct(100, `Hoàn tất ${state.results.length}/${rounds} test`);
        }
      }

      if (wa === 0 && er === 0 && !state.stopReq) {
        $('stVerdict').className = 'st-verdict ok';
        $('stVerdict').textContent = `✓ AC ${ac}/${rounds}`;
        if (state.selIdx < 0 && state.results.length) renderResultAt(0);
      } else if (wa > 0) {
        $('stVerdict').className = 'st-verdict wa';
        $('stVerdict').textContent = `✗ WA (${wa})`;
      } else if (er > 0) {
        $('stVerdict').className = 'st-verdict wa';
        $('stVerdict').textContent = `! ERR (${er})`;
      } else {
        $('stVerdict').className = 'st-verdict';
        $('stVerdict').textContent = 'Đã dừng';
      }
    } catch (err) {
      er++;
      const parsed = window.parseApiError ? window.parseApiError(err.message || String(err), err.status) : { message: err.message || String(err), code: err.apiCode || '' };
      const msg = parsed.message;
      const errCode = err.apiCode || parsed.code || '';
      const v = classifyVerdict(msg);
      const vLbl = VERDICT_LABEL[v] || 'ERR';
      $('stResTitle').textContent = `${vLbl} — Dừng`;
      $('stVerdict').className = 'st-verdict wa';
      $('stVerdict').textContent = `${vLbl} !`;
      $('stProgText').textContent = `⚠ ${vLbl}: ${msg}`;
      state.results.push({ idx: state.results.length + 1, status: v, input: '', solOut: '', bruOut: '', err: msg });
      renderPills();
      renderResultAt(state.results.length - 1);
      if (window.showPokeAlert) {
        window.showPokeAlert(msg, { code: errCode, raw: err.raw || msg });
      }
    } finally {
      clearInterval(clock);
      $('stProgFill').classList.remove('running');
      state.running = false;
      $('stRunBtn').disabled = false;
      $('stStopBtn').classList.add('hidden');
    }
  }

  function applyServerHealth(st) {
    const pill = $('stSrvPill'), txt = $('stSrvTxt');
    state.serverOnline = Boolean(st && st.ready);
    if (pill && txt) {
      pill.className = state.serverOnline ? 'st-srv-pill ok' : 'st-srv-pill err';
      txt.textContent = state.serverOnline ? (st.cppSupported ? 'g++ Sẵn sàng' : 'Python Sẵn sàng') : 'Offline · JS';
    }
  }

  async function checkServer() {
    if (!navigator.onLine) {
      applyServerHealth(null);
      return;
    }
    try {
      if (window.__renderStatus && typeof window.__renderStatus.getHealth === 'function') {
        const h = await window.__renderStatus.getHealth(false);
        if (h && h.sinhtest) { applyServerHealth(h.sinhtest); return; }
        if (h === null) { applyServerHealth(null); return; }
      }
      const d = await (await fetch(`${apiBase}/api/sinhtest/status`, { cache: 'no-store' })).json();
      applyServerHealth(d && d.ok ? d : null);
    } catch {
      applyServerHealth(null);
    }
  }

  window.addEventListener('offline', () => applyServerHealth(null));
  window.addEventListener('online', () => checkServer());

  window.addEventListener('render-status-update', (e) => {
    const st = e.detail && e.detail.data && e.detail.data.sinhtest;
    if (st) applyServerHealth(st);
    else if (e.detail && e.detail.ok === false) applyServerHealth(null);
  });

  function init() {
    loadDraft();

    // Theme & Cursor
    const syncThemeIcon = () => {
      const dark = document.documentElement.dataset.theme === 'dark';
      $('stThemeBtn').innerHTML = dark ? '<i class="fa-solid fa-sun"></i>' : '<i class="fa-solid fa-moon"></i>';
    };
    syncThemeIcon();
    $('stThemeBtn').onclick = () => {
      const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
      document.documentElement.dataset.theme = next;
      try { localStorage.setItem(THEME_KEY, next); } catch {}
      syncThemeIcon();
    };
    $('stCursorBtn').onclick = () => { if (window.__pokeCursor) window.__pokeCursor.toggle(); };

    // Editors with syntax highlighting
    $('stGenCode').value = state.genCode[state.genLang] || '';
    $('stSolCode').value = state.solCode[state.solLang] || '';
    $('stBruCode').value = state.bruCode[state.bruLang] || '';
    syncGenHint();
    bindEditor('stGenCode', 'stGenGutter', 'stGenHl', () => state.genLang, saveDraft);
    bindEditor('stSolCode', 'stSolGutter', 'stSolHl', () => state.solLang, saveDraft);
    bindEditor('stBruCode', 'stBruGutter', 'stBruHl', () => state.bruLang, saveDraft);

    // Language switchers (gen, sol, bru)
    document.querySelectorAll('.st-subbar[data-for]').forEach((row) => {
      const who = row.dataset.for;
      const key = who === 'gen' ? 'genLang' : who === 'sol' ? 'solLang' : 'bruLang';
      const store = who === 'gen' ? state.genCode : who === 'sol' ? state.solCode : state.bruCode;
      const taId = who === 'gen' ? 'stGenCode' : who === 'sol' ? 'stSolCode' : 'stBruCode';
      const gutId = who === 'gen' ? 'stGenGutter' : who === 'sol' ? 'stSolGutter' : 'stBruGutter';
      const hlId = who === 'gen' ? 'stGenHl' : who === 'sol' ? 'stSolHl' : 'stBruHl';
      const syncBtns = () => row.querySelectorAll('.st-lang').forEach((b) => b.classList.toggle('on', b.dataset.lang === state[key]));
      syncBtns();
      row.querySelectorAll('.st-lang').forEach((b) => {
        b.onclick = () => {
          store[state[key]] = $(taId).value;
          state[key] = b.dataset.lang;
          $(taId).value = store[state[key]] || '';
          syncEditor(taId, gutId, hlId, () => state[key]);
          if (who === 'gen') syncGenHint();
          syncBtns();
          saveDraft();
        };
      });
    });

    // Presets (adapted to current genLang: JS / Python / C++)
    document.querySelectorAll('[data-gen-tpl]').forEach((b) => {
      b.onclick = () => {
        const pack = GEN_TPLS[state.genLang] || GEN_TPLS.js;
        $('stGenCode').value = pack[b.dataset.genTpl] || pack.array;
        state.genCode[state.genLang] = $('stGenCode').value;
        syncEditor('stGenCode', 'stGenGutter', 'stGenHl', () => state.genLang);
        saveDraft();
      };
    });

    // Wrap toggles (sync BOTH textarea & highlight overlay!)
    [
      ['stGenWrapBtn', 'stGenCode', 'stGenHl'],
      ['stSolWrapBtn', 'stSolCode', 'stSolHl'],
      ['stBruWrapBtn', 'stBruCode', 'stBruHl'],
    ].forEach(([bi, ti, hi]) => {
      $(bi).onclick = () => {
        const on = $(ti).classList.toggle('wrap');
        $(hi).classList.toggle('wrap', on);
        $(bi).classList.toggle('on', on);
      };
      // Match initial wrap state on highlight layer
      $(hi).classList.toggle('wrap', $(ti).classList.contains('wrap'));
    });

    // Uploads & Copy (auto-detect language from file extension!)
    const detectLang = (name) => {
      const low = String(name || '').toLowerCase();
      if (low.endsWith('.cpp') || low.endsWith('.cc') || low.endsWith('.cxx') || low.endsWith('.c')) return 'cpp';
      if (low.endsWith('.py')) return 'py';
      if (low.endsWith('.js')) return 'js';
      return null;
    };
    const wireUpload = (btnId, inpId, who, taId, gutId, hlId) => {
      const key = who === 'gen' ? 'genLang' : who === 'sol' ? 'solLang' : 'bruLang';
      const store = who === 'gen' ? state.genCode : who === 'sol' ? state.solCode : state.bruCode;
      $(btnId).onclick = () => $(inpId).click();
      $(inpId).onchange = async (e) => {
        const f = e.target.files && e.target.files[0];
        if (!f) return;
        const lang = detectLang(f.name);
        if (lang) {
          state[key] = lang;
          const row = document.querySelector(`.st-subbar[data-for="${who}"]`);
          if (row) row.querySelectorAll('.st-lang').forEach((b) => b.classList.toggle('on', b.dataset.lang === lang));
          if (who === 'gen') syncGenHint();
        }
        const txt = await f.text();
        store[state[key]] = txt;
        $(taId).value = txt;
        syncEditor(taId, gutId, hlId, () => state[key]);
        saveDraft();
      };
    };
    wireUpload('stGenUpload', 'stGenFile', 'gen', 'stGenCode', 'stGenGutter', 'stGenHl');
    wireUpload('stSolUpload', 'stSolFile', 'sol', 'stSolCode', 'stSolGutter', 'stSolHl');
    wireUpload('stBruUpload', 'stBruFile', 'bru', 'stBruCode', 'stBruGutter', 'stBruHl');
    $('stSolCopy').onclick = () => navigator.clipboard?.writeText($('stSolCode').value).catch(() => {});
    $('stBruCopy').onclick = () => navigator.clipboard?.writeText($('stBruCode').value).catch(() => {});
    $('stRandSeed').onclick = () => { $('stSeed').value = Math.floor(1 + Math.random() * 999999); saveDraft(); };
    $('stPullTestgen').onclick = () => { pullFromTestgenDraft(); };
    $('stGenPreviewBtn').onclick = async () => {
      try {
        $('stResTitle').textContent = 'Đang sinh Test #1…';
        let inp = '';
        if (state.genLang === 'js') {
          inp = runGen($('stGenCode').value, Number($('stSeed').value) || 2026, 1);
        } else {
          const [one] = await generateInputsOnServer(state.genLang, $('stGenCode').value, 1, Number($('stTl').value) || 5);
          inp = one || '';
        }
        $('stDiffInp').textContent = inp || '(trống)';
        $('stResTitle').textContent = `Xem thử Input #1 (${state.genLang.toUpperCase()})`;
      } catch (err) {
        $('stDiffInp').textContent = `⚠ Lỗi bộ sinh: ${err.message || err}`;
        $('stResTitle').textContent = 'Lỗi bộ sinh';
      }
    };
    $('stCopyInpBtn').onclick = () => {
      const r = state.results[state.selIdx];
      if (r) navigator.clipboard?.writeText(r.input || '').catch(() => {});
    };
    $('stDlInpBtn').onclick = () => {
      const r = state.results[state.selIdx];
      if (!r) return;
      const u = URL.createObjectURL(new Blob([r.input || ''], { type: 'text/plain;charset=utf-8' }));
      const a = document.createElement('a'); a.href = u; a.download = `wa_test_${r.idx}.inp`;
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(u), 1200);
    };

    // Verdict Filter Pills inside Col 4
    document.querySelectorAll('#stStatsFilters [data-stf]').forEach((btn) => {
      btn.onclick = () => {
        state.filter = btn.dataset.stf;
        document.querySelectorAll('#stStatsFilters [data-stf]').forEach((b) => b.classList.toggle('on', b === btn));
        renderPills();
      };
    });

    $('stRunBtn').onclick = runStress;
    $('stStopBtn').onclick = () => { state.stopReq = true; };

    window.addEventListener('keydown', (e) => {
      if (e.ctrlKey && e.key === 'Enter') { e.preventDefault(); runStress(); }
      else if (e.key === 'Escape' && state.running) { state.stopReq = true; }
      else if (e.key === 'ArrowDown' && state.results.length && document.activeElement.tagName !== 'TEXTAREA') {
        e.preventDefault();
        renderResultAt(Math.min(state.results.length - 1, state.selIdx + 1));
      } else if (e.key === 'ArrowUp' && state.results.length && document.activeElement.tagName !== 'TEXTAREA') {
        e.preventDefault();
        renderResultAt(Math.max(0, state.selIdx - 1));
      }
    });

    // ---------- Resizable Splitters (ALL 4 columns + Input/Diff inside Col 4) ----------
    const COLS_KEY = 'pokelab_stress_cols_v1';
    const grid = document.querySelector('.st-grid4');
    const cols = grid ? Array.from(grid.querySelectorAll(':scope > .st-col')) : [];
    const applyStCols = (arr) => {
      if (!grid) return;
      if (!arr || arr.length !== 4) {
        ['--st-c1', '--st-c2', '--st-c3', '--st-c4'].forEach((k) => grid.style.removeProperty(k));
        return;
      }
      const tot = Math.max(1, arr.reduce((a, b) => a + b, 0));
      arr.forEach((w, i) => grid.style.setProperty(`--st-c${i + 1}`, `minmax(150px, ${((w / tot) * 4).toFixed(4)}fr)`));
    };
    try {
      const saved = JSON.parse(localStorage.getItem(COLS_KEY) || 'null');
      if (Array.isArray(saved) && saved.length === 4) applyStCols(saved);
    } catch {}

    [['stSplit1', 0, 1], ['stSplit2', 1, 2], ['stSplit3', 2, 3]].forEach(([id, li, ri]) => {
      const h = $(id);
      if (!h || cols.length !== 4) return;
      h.addEventListener('dblclick', () => {
        applyStCols(null);
        try { localStorage.removeItem(COLS_KEY); } catch {}
      });
      h.addEventListener('pointerdown', (e) => {
        if (window.innerWidth <= 1200) return;
        e.preventDefault();
        h.setPointerCapture(e.pointerId);
        h.classList.add('dragging');
        document.body.classList.add('st-resizing');
        const startX = e.clientX;
        const widths = cols.map((c) => c.getBoundingClientRect().width);
        const minW = 150;
        const onMove = (ev) => {
          const dx = ev.clientX - startX;
          const next = widths.slice();
          const sum = widths[li] + widths[ri];
          next[li] = Math.max(minW, Math.min(sum - minW, widths[li] + dx));
          next[ri] = Math.max(minW, sum - next[li]);
          applyStCols(next);
        };
        const onUp = () => {
          h.classList.remove('dragging');
          document.body.classList.remove('st-resizing');
          h.removeEventListener('pointermove', onMove);
          h.removeEventListener('pointerup', onUp);
          try { localStorage.setItem(COLS_KEY, JSON.stringify(cols.map((c) => Math.round(c.getBoundingClientRect().width)))); } catch {}
        };
        h.addEventListener('pointermove', onMove);
        h.addEventListener('pointerup', onUp);
      });
    });

    const diffSplitH = $('stDiffSplitH');
    const diffInpPane = $('stDiffInpPane');
    if (diffSplitH && diffInpPane) {
      diffSplitH.addEventListener('dblclick', () => { diffInpPane.style.flex = ''; });
      diffSplitH.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        diffSplitH.setPointerCapture(e.pointerId);
        diffSplitH.classList.add('dragging');
        document.body.classList.add('st-resizing-y');
        const startY = e.clientY;
        const startH = diffInpPane.getBoundingClientRect().height;
        const onMove = (ev) => {
          const h = Math.max(58, Math.min(360, startH + (ev.clientY - startY)));
          diffInpPane.style.flex = `0 0 ${Math.round(h)}px`;
        };
        const onUp = () => {
          diffSplitH.classList.remove('dragging');
          document.body.classList.remove('st-resizing-y');
          diffSplitH.removeEventListener('pointermove', onMove);
          diffSplitH.removeEventListener('pointerup', onUp);
        };
        diffSplitH.addEventListener('pointermove', onMove);
        diffSplitH.addEventListener('pointerup', onUp);
      });
    }

    // Checker modal & synced compare selector
    const syncCmpFromChecker = () => {
      if (!window.PokeChecker) return;
      const st = window.PokeChecker.loadState();
      if ($('stCmpMode') && st.mode) $('stCmpMode').value = st.mode;
      const cb = $('stCheckerBtn');
      if (cb) {
        cb.classList.toggle('on', Boolean(st.enabled || st.mode === 'custom'));
        cb.style.color = st.enabled ? '#10B981' : '';
      }
    };
    syncCmpFromChecker();
    if ($('stCmpMode')) {
      $('stCmpMode').addEventListener('change', () => {
        if (!window.PokeChecker) return;
        const m = $('stCmpMode').value;
        window.PokeChecker.saveState({ mode: m, enabled: m === 'custom' ? true : window.PokeChecker.loadState().enabled });
        if (m === 'custom') {
          const st = window.PokeChecker.loadState();
          if (!st.code.cpp && !st.code.py && !st.code.js) {
            window.PokeChecker.openCheckerModal({ apiBase, solutionCode: $('stSolCode').value, onSave: syncCmpFromChecker });
          }
        }
        syncCmpFromChecker();
      });
    }
    if ($('stCheckerBtn')) {
      $('stCheckerBtn').onclick = () => {
        if (!window.PokeChecker) return;
        window.PokeChecker.openCheckerModal({ apiBase, solutionCode: $('stSolCode').value, onSave: syncCmpFromChecker });
      };
    }

    checkServer();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
