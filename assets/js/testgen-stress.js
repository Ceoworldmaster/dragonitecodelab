/* =====================================================================
 * PokéLab Stress Test, Verify Samples & Full Contest Package (.zip)
 * Pairs with assets/css/testgen-stress.css & assets/js/exam-export-kit.js
 * ===================================================================== */
(function () {
  'use strict';

  const esc = (s) => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const getBridge = () => window.__tgBridge || null;

  const BRUTE_TPL = {
    js: `function solve(input) {\n  // Code trâu (duyệt trực tiếp để đối chiếu)\n  const tokens = input.trim().split(/\\s+/).map(Number);\n  return String(tokens[0] || 0);\n}\n`,
    py: `# Code trâu (duyệt trực tiếp để đối chiếu)\nimport sys\ndata = sys.stdin.read().split()\nprint(data[0] if data else 0)\n`,
    cpp: `#include <bits/stdc++.h>\nusing namespace std;\n\nint main() {\n    ios::sync_with_stdio(false);\n    cin.tie(nullptr);\n    // Code trâu (duyệt trực tiếp để đối chiếu)\n    return 0;\n}\n`,
  };

  // Accurate OI Verdict Classifier: TLE / MLE / RTE / CE
  function classifyVerdict(errMsg) {
    const m = String(errMsg || '').toLowerCase();
    if (/(tle|time\s*limit|timed\s*out|quá thời gian|timeout|aborterror|hết giờ)/.test(m)) return 'tle';
    if (/(mle|memory\s*limit|out\s*of\s*memory|bad_alloc|memoryerror|vượt bộ nhớ|heap\s*out|sigkill|exit\s*code\s*137|code\s*137|allocation\s*failed)/.test(m)) return 'mle';
    if (/(lỗi biên dịch|compile\s*error|compilation|syntaxerror|biên dịch\s*solve|biên dịch\s*gen)/.test(m)) return 'ce';
    return 'rte';
  }
  const VERDICT_LABEL = { ac: 'AC', wa: 'WA', tle: 'TLE', mle: 'MLE', rte: 'RTE', ce: 'CE', er: 'ERR' };
  const isErrVerdict = (s) => s === 'tle' || s === 'mle' || s === 'rte' || s === 'ce' || s === 'er';

  function normOut(s, ignoreWs) {
    const t = String(s == null ? '' : s).replace(/\r\n/g, '\n').replace(/\r/g, '\n');
    if (!ignoreWs) return t.trimEnd();
    return t.split('\n').map((l) => l.trim().replace(/\s+/g, ' ')).filter((l, i, a) => l !== '' || i < a.length - 1).join('\n').trim();
  }

  function renderDiffHtml(expected, actual, inp) {
    const aLines = String(expected == null ? '' : expected).replace(/\r\n/g, '\n').split('\n');
    const bLines = String(actual == null ? '' : actual).replace(/\r\n/g, '\n').split('\n');
    const maxLen = Math.max(aLines.length, bLines.length);
    const left = [], right = [];
    for (let i = 0; i < Math.min(maxLen, 120); i++) {
      const la = aLines[i] ?? '';
      const lb = bLines[i] ?? '';
      const same = la.trimEnd() === lb.trimEnd();
      left.push(`<div class="tgs-diff-line ${same ? '' : 'good'}">${esc(la || ' ')}</div>`);
      right.push(`<div class="tgs-diff-line ${same ? '' : 'bad'}">${esc(lb || ' ')}</div>`);
    }
    return `
      <div class="tgs-diff-cols">
        <div class="tgs-diff-col"><b>Input (.INP)</b><div class="tgs-diff-line">${esc(String(inp || '').slice(0, 3000))}</div></div>
        <div class="tgs-diff-col"><b>Code chuẩn (SOL)</b>${left.join('')}</div>
        <div class="tgs-diff-col"><b>Code trâu (BRUTE)</b>${right.join('')}</div>
      </div>`;
  }

  // Run arbitrary code on exact input list (JS Worker OR backend /api/sinhtest/add with hard TLE abort)
  async function runCodeOnInputs(lang, code, inputs, tlSec, onProg) {
    const b = getBridge();
    if (!b) throw new Error('Bridge chưa sẵn sàng.');
    const limitSec = Math.max(0.5, Number(tlSec) || 5);
    if (lang === 'js') {
      const outs = await b.runJs(code, inputs, limitSec);
      if (onProg) onProg(inputs.length, inputs.length);
      return outs;
    }
    const apiBase = b.getApiBase();
    const sid = `${b.getSid()}-s${Date.now()}-${Math.floor(Math.random() * 999)}`;
    const job = `chk-${Date.now()}-${Math.floor(Math.random() * 99)}`;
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
    const arrLiteral = JSON.stringify(inputs);
    const pyGen = `import sys, json\n_ITEMS = json.loads(${JSON.stringify(arrLiteral)})\n_idx = int(sys.argv[1]) - 1 if len(sys.argv) > 1 else 0\n_idx = max(0, min(len(_ITEMS) - 1, _idx))\nsys.stdout.write(_ITEMS[_idx])\n`;
    const hardCtrl = new AbortController();
    // Hard cutoff: allow small compile grace (4s for C++ / 2s for Py) + tlSec * inputs.length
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
        code: 'CHK',
        n: String(inputs.length),
        tl: String(Math.max(1, Math.min(20, Math.ceil(limitSec)))),
        gen: pyGen,
        gen_lang: 'py',
        solve: code,
        solve_lang: lang,
        job,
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

  // ---------- Modal 1: Stress Test ----------
  let stressBd = null;
  let stressStop = false;

  function ensureStressModal() {
    if (stressBd) return stressBd;
    stressBd = document.createElement('div');
    stressBd.id = 'tgsStressBd';
    stressBd.className = 'tgs-bd hidden';
    stressBd.innerHTML = `
      <div class="tgs-modal" role="dialog" aria-modal="true" aria-label="Stress Test đối chiếu code">
        <div class="tgs-head">
          <div class="tgs-head-l">
            <span class="tgs-ico amber"><i class="fa-solid fa-scale-balanced"></i></span>
            <div>
              <h3>Stress Test — Code chuẩn ↔ Code trâu</h3>
              <small>Chạy song song 2 bài giải trên bộ test vừa sinh · dừng ngay khi phát hiện test lệch .OUT</small>
            </div>
          </div>
          <button type="button" class="tgs-close" id="tgsStressClose" title="Đóng (Esc)">✕</button>
        </div>
        <div class="tgs-body">
          <div class="tgs-bar">
            <label>Số vòng test: <input type="number" id="tgsRounds" min="1" max="200" value="25" style="width:68px"></label>
            <label><input type="checkbox" id="tgsStopWa" checked> Dừng ngay khi lệch</label>
            <label><input type="checkbox" id="tgsIgnoreWs" checked> Bỏ qua khoảng trắng thừa</label>
            <div style="margin-left:auto;display:flex;gap:8px">
              <button type="button" class="tgs-btn danger hidden" id="tgsStressStop"><i class="fa-solid fa-stop"></i> Dừng</button>
              <button type="button" class="tgs-btn pri" id="tgsStressRun"><i class="fa-solid fa-play"></i> Chạy đối chiếu</button>
            </div>
          </div>
          <div class="tgs-grid2">
            <div class="tgs-ed-box">
              <div class="tgs-ed-head">
                <span><i class="fa-solid fa-check-double" style="color:#34D399"></i> Code chuẩn (Solution)</span>
                <select id="tgsSolLang"><option value="js">JS (Offline)</option><option value="cpp">C++ (g++)</option><option value="py">Python 3</option></select>
              </div>
              <textarea id="tgsSolCode" class="tgs-ta" spellcheck="false" data-gramm="false"></textarea>
            </div>
            <div class="tgs-ed-box">
              <div class="tgs-ed-head">
                <span><i class="fa-solid fa-hammer" style="color:#FBBF24"></i> Code trâu (Brute Force)</span>
                <select id="tgsBruteLang"><option value="js">JS (Offline)</option><option value="cpp">C++ (g++)</option><option value="py">Python 3</option></select>
              </div>
              <textarea id="tgsBruteCode" class="tgs-ta" spellcheck="false" data-gramm="false"></textarea>
            </div>
          </div>
          <div class="tgs-prog"><div class="tgs-prog-fill" id="tgsProgFill"></div></div>
          <div class="tgs-status" id="tgsStressStatus">Sẵn sàng — bấm <b>Chạy đối chiếu</b> để tìm test sai (WA).</div>
          <div class="tgs-diff-wrap hidden" id="tgsDiffWrap">
            <div class="tgs-diff-head">
              <span id="tgsDiffTitle">Lệch kết quả tại Test #1</span>
              <button type="button" class="tgs-btn" id="tgsCopyWaInp" style="height:24px;font-size:.7rem;padding:0 10px"><i class="fa-regular fa-copy"></i> Copy .INP</button>
            </div>
            <div id="tgsDiffBody"></div>
          </div>
        </div>
        <div class="tgs-foot">
          <button type="button" class="tgs-btn" id="tgsStressClose2">Đóng</button>
        </div>
      </div>`;
    document.body.appendChild(stressBd);

    let lastWaInp = '';
    const close = () => { stressStop = true; stressBd.classList.add('hidden'); };
    stressBd.querySelector('#tgsStressClose').onclick = close;
    stressBd.querySelector('#tgsStressClose2').onclick = close;
    stressBd.addEventListener('click', (e) => { if (e.target === stressBd) close(); });

    const bruteLangSel = stressBd.querySelector('#tgsBruteLang');
    bruteLangSel.addEventListener('change', () => {
      const ta = stressBd.querySelector('#tgsBruteCode');
      if (!ta.dataset.dirty) ta.value = BRUTE_TPL[bruteLangSel.value] || BRUTE_TPL.js;
    });
    stressBd.querySelector('#tgsBruteCode').addEventListener('input', (e) => { e.target.dataset.dirty = '1'; });
    stressBd.querySelector('#tgsCopyWaInp').onclick = async () => {
      try { await navigator.clipboard.writeText(lastWaInp); } catch {}
    };
    stressBd.querySelector('#tgsStressStop').onclick = () => { stressStop = true; };

    stressBd.querySelector('#tgsStressRun').onclick = async () => {
      const b = getBridge();
      if (!b) return;
      const rounds = Math.max(1, Math.min(200, Number(stressBd.querySelector('#tgsRounds').value) || 25));
      const stopOnWa = stressBd.querySelector('#tgsStopWa').checked;
      const ignoreWs = stressBd.querySelector('#tgsIgnoreWs').checked;
      const solLang = stressBd.querySelector('#tgsSolLang').value;
      const bruteLang = stressBd.querySelector('#tgsBruteLang').value;
      const solCode = stressBd.querySelector('#tgsSolCode').value;
      const bruteCode = stressBd.querySelector('#tgsBruteCode').value;
      const st = b.getState();

      const runBtn = stressBd.querySelector('#tgsStressRun');
      const stopBtn = stressBd.querySelector('#tgsStressStop');
      const statusEl = stressBd.querySelector('#tgsStressStatus');
      const fillEl = stressBd.querySelector('#tgsProgFill');
      const diffWrap = stressBd.querySelector('#tgsDiffWrap');
      const diffBody = stressBd.querySelector('#tgsDiffBody');
      const diffTitle = stressBd.querySelector('#tgsDiffTitle');

      diffWrap.classList.add('hidden');
      stressStop = false;
      runBtn.disabled = true;
      stopBtn.classList.remove('hidden');

      let passed = 0, failed = 0;
      const tl = st.timeLimit || 8;
      try {
        const inputs = [];
        for (let i = 1; i <= rounds; i++) inputs.push(b.generateInput(i));

        if ((solLang !== 'js' || bruteLang !== 'js') && !st.serverOnline) {
          throw new Error('C++ / Python cần máy chủ biên dịch đang Online. Hãy chuyển sang JS (Offline) hoặc khởi động server.');
        }

        const chunk = (solLang === 'js' && bruteLang === 'js') ? 1 : rounds;
        if (chunk === 1) {
          for (let i = 0; i < inputs.length; i++) {
            if (stressStop) break;
            fillEl.style.width = `${Math.round(((i + 1) / rounds) * 100)}%`;
            statusEl.className = 'tgs-status warn';
            statusEl.textContent = `Đang chấm test #${i + 1}/${rounds}… (OK: ${passed}, Lệch: ${failed})`;
            const [[outA], [outB]] = await Promise.all([
              runCodeOnInputs(solLang, solCode, [inputs[i]], tl),
              runCodeOnInputs(bruteLang, bruteCode, [inputs[i]], tl),
            ]);
            if (normOut(outA, ignoreWs) === normOut(outB, ignoreWs)) {
              passed++;
            } else {
              failed++;
              lastWaInp = inputs[i];
              diffTitle.textContent = `Lệch kết quả (WA) tại Test #${i + 1}`;
              diffBody.innerHTML = renderDiffHtml(outA, outB, inputs[i]);
              diffWrap.classList.remove('hidden');
              if (stopOnWa) break;
            }
          }
        } else {
          statusEl.className = 'tgs-status warn';
          statusEl.textContent = `Đang biên dịch & chấm song song ${rounds} test trên máy chủ…`;
          fillEl.style.width = '40%';
          const [outsA, outsB] = await Promise.all([
            runCodeOnInputs(solLang, solCode, inputs, tl),
            runCodeOnInputs(bruteLang, bruteCode, inputs, tl),
          ]);
          fillEl.style.width = '100%';
          for (let i = 0; i < inputs.length; i++) {
            if (normOut(outsA[i], ignoreWs) === normOut(outsB[i], ignoreWs)) passed++;
            else {
              failed++;
              if (diffWrap.classList.contains('hidden')) {
                lastWaInp = inputs[i];
                diffTitle.textContent = `Lệch kết quả (WA) tại Test #${i + 1}`;
                diffBody.innerHTML = renderDiffHtml(outsA[i], outsB[i], inputs[i]);
                diffWrap.classList.remove('hidden');
              }
              if (stopOnWa) break;
            }
          }
        }

        if (stressStop) {
          statusEl.className = 'tgs-status warn';
          statusEl.textContent = `Đã dừng · OK: ${passed}, Lệch: ${failed}.`;
        } else if (failed === 0) {
          statusEl.className = 'tgs-status ok';
          statusEl.innerHTML = `<i class="fa-solid fa-circle-check"></i> Khớp hoàn toàn! ${passed}/${rounds} test AC.`;
        } else {
          statusEl.className = 'tgs-status wa';
          statusEl.innerHTML = `<i class="fa-solid fa-triangle-exclamation"></i> Phát hiện ${failed} test lệch! (AC: ${passed}) — xem diff chi tiết phía dưới.`;
        }
      } catch (err) {
        statusEl.className = 'tgs-status wa';
        statusEl.textContent = `⚠ ${err.message || err}`;
      } finally {
        runBtn.disabled = false;
        stopBtn.classList.add('hidden');
      }
    };

    return stressBd;
  }

  function openStress() {
    const b = getBridge();
    const bd = ensureStressModal();
    if (b) {
      const st = b.getState();
      const lang = (st.solMode === 'cpp' || st.solMode === 'py' || st.solMode === 'js') ? st.solMode : 'js';
      bd.querySelector('#tgsSolLang').value = lang;
      bd.querySelector('#tgsSolCode').value = st.solCode || BRUTE_TPL[lang];
      const bruteTa = bd.querySelector('#tgsBruteCode');
      if (!bruteTa.dataset.dirty) {
        bd.querySelector('#tgsBruteLang').value = lang;
        bruteTa.value = BRUTE_TPL[lang];
      }
    }
    bd.classList.remove('hidden');
  }

  // ---------- Modal 2: Verify Samples ----------
  let verifyBd = null;
  let samplesData = [];

  function loadSamplesFromContext() {
    try {
      const ctx = JSON.parse(localStorage.getItem('pokelab_testgen_context_v1') || 'null');
      if (ctx) {
        if (Array.isArray(ctx.samples) && ctx.samples.length) {
          return ctx.samples.map((t) => ({ input: t.input || '', expected: t.output || '', status: '', actual: '', ms: 0 }));
        }
        if (ctx.sampleInput || ctx.sampleOutput) {
          return [{ input: ctx.sampleInput || '', expected: ctx.sampleOutput || '', status: '', actual: '', ms: 0 }];
        }
      }
    } catch {}
    return [{ input: '', expected: '', status: '', actual: '', ms: 0 }];
  }

  function renderSampleRows() {
    const list = verifyBd.querySelector('#tgsSampList');
    list.innerHTML = samplesData.map((s, i) => `
      <div class="tgs-samp ${s.status === 'pass' ? 'pass' : s.status === 'fail' ? 'fail' : ''}" data-si="${i}">
        <div class="tgs-samp-top">
          <span><i class="fa-solid fa-flask"></i> Test mẫu #${i + 1}</span>
          <span style="display:inline-flex;align-items:center;gap:6px">
            ${s.status === 'pass' ? `<span class="tgs-pill pass">✓ PASS (${s.ms}ms)</span>` : s.status === 'fail' ? `<span class="tgs-pill fail">✗ FAIL (${s.ms}ms)</span>` : '<span class="tgs-pill">Chưa chạy</span>'}
            ${samplesData.length > 1 ? `<button type="button" class="tgs-close" data-sdel="${i}" style="width:22px;height:22px;font-size:.7rem" title="Xoá">×</button>` : ''}
          </span>
        </div>
        <div class="tgs-samp-grid">
          <label>Input (.INP)<textarea data-sinp="${i}" spellcheck="false" data-gramm="false">${esc(s.input)}</textarea></label>
          <label>Output kỳ vọng (trong đề)<textarea data-sexp="${i}" spellcheck="false" data-gramm="false">${esc(s.expected)}</textarea></label>
          <label>Output thực tế (từ code)<pre>${esc(s.actual || '—')}</pre></label>
        </div>
      </div>`).join('');

    list.querySelectorAll('[data-sinp]').forEach((el) => {
      el.addEventListener('input', () => { samplesData[Number(el.dataset.sinp)].input = el.value; });
    });
    list.querySelectorAll('[data-sexp]').forEach((el) => {
      el.addEventListener('input', () => { samplesData[Number(el.dataset.sexp)].expected = el.value; });
    });
    list.querySelectorAll('[data-sdel]').forEach((el) => {
      el.onclick = () => { samplesData.splice(Number(el.dataset.sdel), 1); renderSampleRows(); };
    });
  }

  function ensureVerifyModal() {
    if (verifyBd) return verifyBd;
    verifyBd = document.createElement('div');
    verifyBd.id = 'tgsVerifyBd';
    verifyBd.className = 'tgs-bd hidden';
    verifyBd.innerHTML = `
      <div class="tgs-modal sm" role="dialog" aria-modal="true" aria-label="Kiểm tra test mẫu">
        <div class="tgs-head">
          <div class="tgs-head-l">
            <span class="tgs-ico emerald"><i class="fa-solid fa-clipboard-check"></i></span>
            <div>
              <h3>Tự kiểm tra test mẫu (Verify Samples)</h3>
              <small>Chạy code bài giải hiện tại qua từng ví dụ #test1, #test2… để tránh in đề sai output</small>
            </div>
          </div>
          <button type="button" class="tgs-close" id="tgsVerClose" title="Đóng (Esc)">✕</button>
        </div>
        <div class="tgs-body">
          <div class="tgs-bar">
            <label><input type="checkbox" id="tgsVerIgnoreWs" checked> Bỏ qua khoảng trắng thừa</label>
            <button type="button" class="tgs-btn" id="tgsAddSamp"><i class="fa-solid fa-plus"></i> Thêm mẫu</button>
            <button type="button" class="tgs-btn" id="tgsReloadSamp"><i class="fa-solid fa-rotate"></i> Nạp lại từ đề</button>
            <button type="button" class="tgs-btn emerald" id="tgsVerRun" style="margin-left:auto"><i class="fa-solid fa-play"></i> Kiểm tra ngay</button>
          </div>
          <div class="tgs-status" id="tgsVerStatus">Đang dùng code bài giải ở cột <b>Bài giải</b>. Bấm <b>Kiểm tra ngay</b>!</div>
          <div class="tgs-samp-list" id="tgsSampList"></div>
        </div>
        <div class="tgs-foot">
          <button type="button" class="tgs-btn" id="tgsVerClose2">Đóng</button>
        </div>
      </div>`;
    document.body.appendChild(verifyBd);

    const close = () => verifyBd.classList.add('hidden');
    verifyBd.querySelector('#tgsVerClose').onclick = close;
    verifyBd.querySelector('#tgsVerClose2').onclick = close;
    verifyBd.addEventListener('click', (e) => { if (e.target === verifyBd) close(); });
    verifyBd.querySelector('#tgsAddSamp').onclick = () => { samplesData.push({ input: '', expected: '', status: '', actual: '', ms: 0 }); renderSampleRows(); };
    verifyBd.querySelector('#tgsReloadSamp').onclick = () => { samplesData = loadSamplesFromContext(); renderSampleRows(); };

    verifyBd.querySelector('#tgsVerRun').onclick = async () => {
      const b = getBridge();
      if (!b) return;
      const st = b.getState();
      const lang = (st.solMode === 'cpp' || st.solMode === 'py' || st.solMode === 'js') ? st.solMode : 'js';
      const statusEl = verifyBd.querySelector('#tgsVerStatus');
      const ignoreWs = verifyBd.querySelector('#tgsVerIgnoreWs').checked;
      const runBtn = verifyBd.querySelector('#tgsVerRun');

      if (!st.solCode || !st.solCode.trim()) {
        statusEl.className = 'tgs-status wa';
        statusEl.textContent = 'Chưa có code bài giải ở cột 3 (Bài giải).';
        return;
      }
      if (lang !== 'js' && !st.serverOnline) {
        statusEl.className = 'tgs-status wa';
        statusEl.textContent = 'C++ / Python cần máy chủ biên dịch Online (hoặc chuyển tab Bài giải sang JS Offline).';
        return;
      }

      runBtn.disabled = true;
      statusEl.className = 'tgs-status warn';
      statusEl.textContent = `Đang chạy ${samplesData.length} test mẫu bằng ${lang.toUpperCase()}…`;
      try {
        const t0 = performance.now();
        const inputs = samplesData.map((s) => s.input || '');
        const outs = await runCodeOnInputs(lang, st.solCode, inputs, st.timeLimit || 8);
        const avgMs = Math.max(1, Math.round((performance.now() - t0) / Math.max(1, samplesData.length)));
        let okCount = 0;
        samplesData.forEach((s, i) => {
          s.actual = outs[i] ?? '';
          s.ms = avgMs;
          const ok = normOut(s.actual, ignoreWs) === normOut(s.expected, ignoreWs);
          s.status = ok ? 'pass' : 'fail';
          if (ok) okCount++;
        });
        renderSampleRows();
        statusEl.className = okCount === samplesData.length ? 'tgs-status ok' : 'tgs-status wa';
        statusEl.innerHTML = okCount === samplesData.length
          ? `<i class="fa-solid fa-circle-check"></i> Hoàn hảo! ${okCount}/${samplesData.length} test mẫu khớp 100%!`
          : `<i class="fa-solid fa-triangle-exclamation"></i> Khớp ${okCount}/${samplesData.length} test mẫu — hãy kiểm tra lại các test màu đỏ!`;
      } catch (err) {
        statusEl.className = 'tgs-status wa';
        statusEl.textContent = `⚠ ${err.message || err}`;
      } finally {
        runBtn.disabled = false;
      }
    };

    return verifyBd;
  }

  function openVerify() {
    const bd = ensureVerifyModal();
    samplesData = loadSamplesFromContext();
    renderSampleRows();
    bd.classList.remove('hidden');
  }

  // Read exact problem identity (folderIdx + problemIdx + exportKey) passed from `/`
  function getSourceProblemIdentity(rawCode) {
    const qs = new URLSearchParams(window.location.search);
    let ctx = null;
    try { ctx = JSON.parse(localStorage.getItem('pokelab_testgen_context_v1') || 'null'); } catch {}
    const cleanCode = String(rawCode || (ctx && ctx.code) || 'PROB').trim().replace(/[^A-Za-z0-9_-]/g, '').toUpperCase() || 'PROB';
    const hasQs = qs.has('fi') || qs.has('pi');
    const fi = hasQs ? Number(qs.get('fi')) : (ctx && typeof ctx.folderIdx === 'number' ? ctx.folderIdx : null);
    const pi = hasQs ? Number(qs.get('pi')) : (ctx && typeof ctx.problemIdx === 'number' ? ctx.problemIdx : null);
    const folderName = (ctx && ctx.folderName) ? String(ctx.folderName) : '';
    const title = (ctx && ctx.title) ? String(ctx.title) : '';
    const sameCtxCode = !ctx || !ctx.code || String(ctx.code).replace(/[^A-Za-z0-9_-]/g, '').toUpperCase() === cleanCode;
    const exportKey = (fi !== null && pi !== null && sameCtxCode)
      ? `F${fi}:P${pi}:${cleanCode}`
      : cleanCode;
    return {
      problemCode: cleanCode,
      folderIdx: (fi !== null && sameCtxCode) ? fi : null,
      problemIdx: (pi !== null && sameCtxCode) ? pi : null,
      folderName: sameCtxCode ? folderName : '',
      title: sameCtxCode ? title : '',
      exportKey,
    };
  }

  // Save generated tests into shared IndexedDB (`pokelab_test_cache`) keyed smartly by folder+problem+code!
  async function cacheGeneratedTestsLocally(st, tests, extraCodeFiles, extraMeta) {
    if (!window.PokeTestRelay || typeof window.PokeTestRelay.saveLocalTestBundle !== 'function') return null;
    const idn = getSourceProblemIdentity(st.code);
    let sizeBytes = 0;
    tests.forEach((t) => { sizeBytes += (t.input ? t.input.length : 0) + (t.output ? t.output.length : 0); });
    return window.PokeTestRelay.saveLocalTestBundle(Object.assign({
      key: idn.exportKey,
      exportKey: idn.exportKey,
      problemCode: idn.problemCode,
      folderIdx: idn.folderIdx,
      problemIdx: idn.problemIdx,
      folderName: idn.folderName,
      title: idn.title,
      testCount: tests.length,
      sizeBytes,
      tests,
      solutionCode: st.solCode || '',
      solutionLang: st.solMode || 'cpp',
      genPy: st.genPy || '',
      extraCodeFiles: Array.isArray(extraCodeFiles) ? extraCodeFiles : [],
    }, extraMeta || {})).catch(() => null);
  }

  function formatQuotaBytes(n) {
    if (!Number.isFinite(n) || n <= 0) return '0 KB';
    if (n >= 1024 * 1024 * 1024) return `${(n / (1024 * 1024 * 1024)).toFixed(2)} GB`;
    if (n >= 1024 * 1024) return `${(n / (1024 * 1024)).toFixed(1)} MB`;
    return `${Math.max(1, Math.round(n / 1024))} KB`;
  }

  // Sleek TTL & Cloud Quota picker modal before uploading generated tests
  function handleSaveTestsToCloud() {
    const b = getBridge();
    const kit = window.__examExport;
    const relay = window.PokeTestRelay;
    if (!b || !kit || !relay) { alert('Chưa nạp xong mô-đun đồng bộ Cloud/IndexedDB.'); return; }

    const st = b.getState();
    const rawCode = String(st.code || 'PROB').trim().replace(/[^A-Za-z0-9_-]/g, '').toUpperCase() || 'PROB';
    const count = Math.max(1, Math.min(200, st.count || 20));
    const apiBase = String(window.AI_STUDIO_API_BASE || window.__API_BASE__ || '').trim().replace(/\/+$/, '');
    const qs = new URLSearchParams(window.location.search);
    const shSes = window.__activeShareSession || null;
    const shareId = (qs.get('share') || (shSes && shSes.shareId) || '').trim();
    const ownerToken = (qs.get('owner') || (shSes && shSes.ownerToken) || '').trim();
    const isReadOnlyCollab = Boolean(shareId && !ownerToken && shSes && !shSes.isOwner && !shSes.allowEdit);
    const canSetTtl = !shareId || Boolean(ownerToken);

    let bd = document.getElementById('tgsCloudModalBd');
    if (bd) bd.remove();
    bd = document.createElement('div');
    bd.id = 'tgsCloudModalBd';
    bd.className = 'tgs-cloud-bd';

    let chosenTtl = 30; // Smart resource-saving default
    const ttlOptions = [
      { v: 10, label: '10 phút' },
      { v: 30, label: '30 phút' },
      { v: 60, label: '1 giờ' },
      { v: 120, label: '2 giờ' },
      { v: 360, label: '6 giờ' },
      { v: 1440, label: '24 giờ' },
    ];

    const filesList = [];
    if (st.solCode && st.solCode.trim()) filesList.push(`solve.${st.solMode === 'py' ? 'py' : st.solMode === 'js' ? 'js' : 'cpp'}`);
    if (st.genPy && st.genPy.trim()) filesList.push('gen.py');

    bd.innerHTML = `
      <div class="tgs-cloud-card" role="dialog" aria-modal="true" aria-label="Lưu bộ test lên Cloud">
        <div class="tgs-cloud-head">
          <div class="tgs-cloud-title">
            <span class="tgs-cloud-title-ico"><i class="fa-solid fa-cloud-arrow-up"></i></span>
            <span>${shareId ? 'Ghi đè bộ test trên Cloud' : 'Lưu bộ test lên Cloud'}</span>
          </div>
          <button type="button" class="tgs-cloud-x" id="tgsCloudClose" aria-label="Đóng"><i class="fa-solid fa-xmark"></i></button>
        </div>
        <div class="tgs-cloud-body">
          <div class="tgs-cloud-meta">
            <div style="display:flex;align-items:center;gap:.45rem;min-width:0">
              <span class="tgs-cloud-badge">${esc(rawCode)}</span>
              <b>${count} test</b>
              ${filesList.length ? `<span style="opacity:.78">${esc(filesList.join(' · '))}</span>` : ''}
            </div>
            ${shareId ? `<span style="font-family:'JetBrains Mono',monospace;font-size:.69rem;opacity:.85">Link: ${esc(shareId)}</span>` : ''}
          </div>

          <div class="tgs-cloud-quota" id="tgsCloudQuota">
            <div style="display:flex;justify-content:space-between;gap:.4rem">
              <span><i class="fa-solid fa-database"></i> Đang kiểm tra dung lượng Supabase…</span>
              <span id="tgsCloudQuotaVal">—</span>
            </div>
            <div class="tgs-cloud-qbar"><div class="tgs-cloud-qfill" id="tgsCloudQuotaFill" style="width:0%"></div></div>
          </div>

          <div>
            <div class="tgs-cloud-label">
              <span>Thời gian tự động xóa trên Cloud</span>
              <span id="tgsCloudTtlHint" style="font-weight:600;opacity:.8">${canSetTtl ? 'Khuyên dùng 10–30 phút' : 'Theo thời hạn của chủ đề'}</span>
            </div>
            <div class="tgs-cloud-ttls">
              ${ttlOptions.map((o) => `<button type="button" class="tgs-cloud-ttl${o.v === chosenTtl ? ' on' : ''}" data-ttl="${o.v}"${canSetTtl ? '' : ' disabled'}>${o.label}</button>`).join('')}
            </div>
          </div>

          <div class="tgs-cloud-note">
            <i class="fa-solid fa-shield-halved"></i>
            <span>${isReadOnlyCollab
              ? 'Liên kết này chỉ cho phép xem — bộ test sẽ chỉ lưu cục bộ trên máy của bạn.'
              : 'Hết thời gian đã chọn, server tự động xóa sạch file test trên Supabase (kể cả khi server khởi động lại) để tiết kiệm dung lượng.'}</span>
          </div>
        </div>
        <div class="tgs-cloud-foot">
          <button type="button" class="tgs-cloud-btn" id="tgsCloudCancel">Hủy</button>
          <button type="button" class="tgs-cloud-btn primary" id="tgsCloudConfirm">
            <i class="fa-solid ${isReadOnlyCollab ? 'fa-hard-drive' : 'fa-cloud-arrow-up'}"></i>
            ${isReadOnlyCollab ? 'Lưu vào máy' : (shareId ? 'Ghi đè lên Cloud' : 'Lưu lên Cloud')}
          </button>
        </div>
      </div>
    `;
    document.body.appendChild(bd);

    const close = () => bd.remove();
    bd.querySelector('#tgsCloudClose').onclick = close;
    bd.querySelector('#tgsCloudCancel').onclick = close;
    bd.addEventListener('click', (e) => { if (e.target === bd) close(); });

    bd.querySelectorAll('.tgs-cloud-ttl').forEach((chip) => {
      chip.onclick = () => {
        if (chip.disabled) return;
        chosenTtl = Number(chip.dataset.ttl) || 30;
        bd.querySelectorAll('.tgs-cloud-ttl').forEach((c) => c.classList.toggle('on', c === chip));
        const hint = bd.querySelector('#tgsCloudTtlHint');
        if (hint) {
          const delAt = new Date(Date.now() + chosenTtl * 60_000).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });
          hint.textContent = `Tự xóa lúc ${delAt}`;
        }
      };
    });

    const delInit = new Date(Date.now() + chosenTtl * 60_000).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });
    if (canSetTtl) {
      const hEl = bd.querySelector('#tgsCloudTtlHint');
      if (hEl) hEl.textContent = `Tự xóa lúc ${delInit}`;
    }

    // Load live Supabase quota bar cleanly
    fetch(`${apiBase}/api/storage/status`, { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : null))
      .then((q) => {
        const qBox = bd.querySelector('#tgsCloudQuota');
        const qVal = bd.querySelector('#tgsCloudQuotaVal');
        const qFill = bd.querySelector('#tgsCloudQuotaFill');
        if (!qBox || !qVal || !qFill) return;
        const lbl = qBox.querySelector('span');
        if (!q || !q.configured) {
          if (lbl) lbl.innerHTML = '<i class="fa-solid fa-tower-broadcast"></i> Cloud chưa cấu hình — sẽ dùng P2P / máy cục bộ';
          qVal.textContent = 'P2P';
          return;
        }
        const used = Number(q.usedBytes) || 0;
        const max = Math.max(1, Number(q.maxBytes) || 900_000_000);
        const pct = Math.min(100, Math.max(used > 0 ? 2 : 0, Math.round((used / max) * 100)));
        if (lbl) lbl.innerHTML = `<i class="fa-solid fa-database"></i> Supabase Storage (${esc(q.bucket || 'pokelab-temp')})`;
        qVal.textContent = `${formatQuotaBytes(used)} / ${formatQuotaBytes(max)} (${pct}%)`;
        qFill.style.width = `${pct}%`;
        if (pct >= 85) qFill.style.background = '#EF4444';
        else if (pct >= 65) qFill.style.background = '#F59E0B';
      })
      .catch(() => {
        const qBox = bd.querySelector('#tgsCloudQuota');
        if (qBox) qBox.style.display = 'none';
      });

    bd.querySelector('#tgsCloudConfirm').onclick = () => {
      close();
      executeSaveTestsToCloud(chosenTtl);
    };
  }

  // Generate tests -> cache in IndexedDB -> upload to Supabase (auto fallback Google Drive -> P2P!)
  async function executeSaveTestsToCloud(ttlMinutes) {
    const b = getBridge();
    const kit = window.__examExport;
    const relay = window.PokeTestRelay;
    if (!b || !kit || !relay) { alert('Chưa nạp xong mô-đun đồng bộ Cloud/IndexedDB.'); return; }
    const btn = document.getElementById('tgCloudSaveBtn');
    const oldHtml = btn ? btn.innerHTML : '';
    const safeTtl = [10, 30, 60, 120, 360, 1440].includes(Number(ttlMinutes)) ? Number(ttlMinutes) : 30;
    const notify = (msg, tone) => {
      if (typeof window.showPokeToast === 'function') window.showPokeToast(msg, { tone: tone || 'info', duration: 5000 });
      else if (typeof b.showToast === 'function') b.showToast(msg);
    };
    if (btn) { btn.disabled = true; btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i><span>Đang sinh…</span>'; }
    try {
      const st = b.getState();
      const rawCode = String(st.code || 'PROB').trim().replace(/[^A-Za-z0-9_-]/g, '').toUpperCase() || 'PROB';
      const count = Math.max(1, Math.min(200, st.count || 20));
      const inputs = [];
      for (let i = 1; i <= count; i++) {
        inputs.push(b.generateInput(i));
        // Yield a frame periodically so large test sets never freeze the tab
        if (i % 5 === 0) {
          if (btn) btn.innerHTML = `<i class="fa-solid fa-spinner fa-spin"></i><span>Sinh ${i}/${count}</span>`;
          await new Promise((r) => setTimeout(r, 0));
        }
      }
      if (btn) btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i><span>Chạy mẫu…</span>';
      await new Promise((r) => setTimeout(r, 0));
      let outputs = null;
      if (st.solMode === 'js' && st.solCode.trim()) {
        outputs = await b.runJs(st.solCode, inputs, st.timeLimit || 10);
      } else if ((st.solMode === 'cpp' || st.solMode === 'py') && st.serverOnline && st.solCode.trim()) {
        outputs = await runCodeOnInputs(st.solMode, st.solCode, inputs, st.timeLimit || 10);
      }
      const tests = inputs.map((inp, i) => ({ input: inp, output: outputs ? outputs[i] : null }));
      let extraCodeFiles = [];
      if (typeof window.__tgCollectSourceFiles === 'function') {
        try { extraCodeFiles = await window.__tgCollectSourceFiles(); } catch {}
      }

      const idn = getSourceProblemIdentity(rawCode);
      const whereTxt = idn.folderName ? `[${idn.folderName}] ${rawCode}` : rawCode;

      // 1. Pack tests into a single .zip Blob (yield first so UI updates cleanly)
      if (btn) btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i><span>Nén ZIP…</span>';
      await new Promise((r) => setTimeout(r, 0));
      const zipEntries = [];
      tests.forEach((t, i) => {
        const idxStr = String(i + 1).padStart(3, '0');
        zipEntries.push({ name: `${rawCode}/tests/TEST${idxStr}/${rawCode}.INP`, data: t.input || '' });
        if (t.output != null) zipEntries.push({ name: `${rawCode}/tests/TEST${idxStr}/${rawCode}.OUT`, data: t.output });
      });
      if (st.solCode && st.solCode.trim()) {
        const ext = st.solMode === 'py' ? 'py' : st.solMode === 'js' ? 'js' : 'cpp';
        zipEntries.push({ name: `${rawCode}/solve.${ext}`, data: st.solCode });
      }
      if (st.genPy && st.genPy.trim()) zipEntries.push({ name: `${rawCode}/gen.py`, data: st.genPy });
      extraCodeFiles.forEach((ef) => {
        if (ef && ef.path && ef.content) zipEntries.push({ name: `${rawCode}/${String(ef.path).replace(/^source\//, '')}`, data: ef.content });
      });
      const blob = kit.buildZipBlob(zipEntries);
      const filename = `${rawCode}_tests_${tests.length}.zip`;

      // 2. Create or reuse a temporary Share Link with the user's chosen TTL so Supabase auto-deletes accurately!
      const apiBase = String(window.AI_STUDIO_API_BASE || window.__API_BASE__ || '').trim().replace(/\/+$/, '');
      const qs = new URLSearchParams(window.location.search);
      const shSes = window.__activeShareSession || null;
      let shareId = (qs.get('share') || (shSes && shSes.shareId) || '').trim();
      let ownerToken = (qs.get('owner') || (shSes && shSes.ownerToken) || '').trim();
      let expiresAt = (shSes && shSes.expiresAt) || (Date.now() + safeTtl * 60_000);
      const reusedShare = Boolean(shareId);

      // Update TTL on existing share if owner explicitly picked a new duration
      if (shareId && ownerToken) {
        try {
          const ur = await fetch(`${apiBase}/api/share/${encodeURIComponent(shareId)}/update`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ ownerToken, ttlMinutes: safeTtl }),
          });
          const ud = await ur.json().catch(() => null);
          if (ur.ok && ud && ud.expiresAt) expiresAt = Number(ud.expiresAt);
        } catch {}
      }

      // Only create a brand-new Share Link when NOT already editing an existing shared exam (allowEdit overwrites in place!)
      if (!shareId) {
        if (btn) btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i><span>Tạo link…</span>';
        const shRes = await fetch(`${apiBase}/api/share`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            title: `Test ${rawCode} (${tests.length} test)`,
            ttlMinutes: safeTtl,
            allowEdit: false,
            frontendOrigin: window.location.origin + '/',
            folderData: { version: 2, testOnly: true, problemCode: rawCode, testCount: tests.length, folders: [] },
          }),
        });
        const sh = await shRes.json().catch(() => null);
        if (shRes.ok && sh && sh.ok) {
          shareId = sh.id;
          expiresAt = sh.expiresAt || expiresAt;
          try { ownerToken = new URL(sh.ownerUrl).searchParams.get('owner') || ''; } catch {}
        }
      }

      // Lock cloud overwrite when user is viewing a read-only shared link
      if (shareId && !ownerToken && shSes && !shSes.isOwner && !shSes.allowEdit) {
        notify('Link chia sẻ này chỉ cho phép xem — đã lưu bộ test vào máy của bạn (không ghi đè Cloud).', 'warn');
        await cacheGeneratedTestsLocally(st, tests, extraCodeFiles, {
          shareId: '',
          cloudMode: 'local',
          expiresAt: Date.now() + 24 * 3600_000,
          sizeBytes: blob.size,
        });
        if (btn) btn.innerHTML = '<i class="fa-solid fa-lock"></i><span>Chỉ xem</span>';
        setTimeout(() => { if (btn) { btn.innerHTML = oldHtml; btn.disabled = false; } }, 2000);
        return;
      }

      // 3. Upload via hybrid relay reusing the shared canonical bundleId (in-place overwrite, 0 duplicate copies!)
      const existingLocal = await relay.loadLocalTestBundle(idn.exportKey).catch(() => null);
      const sharedBundleId = (shSes && shSes.testBundle && shSes.testBundle.bundleId)
        || (existingLocal && existingLocal.cloudBundleId)
        || (typeof relay.getOrCreateBundleId === 'function' ? relay.getOrCreateBundleId(rawCode) : '');
      let cloudRes = null;
      if (shareId) {
        cloudRes = await relay.sendTestBundle({
          shareId,
          ownerToken,
          problemCode: rawCode,
          bundleId: sharedBundleId,
          forceUpload: true,
          blob,
          filename,
          expiresAt,
          onProgress: (_msg, pct) => {
            if (btn) btn.innerHTML = `<i class="fa-solid fa-cloud-arrow-up"></i><span>${typeof pct === 'number' ? `Tải ${pct}%` : 'Đang tải…'}</span>`;
          },
        });
      }

      // 4. Save ONCE into shared IndexedDB (keeping cloudBundleId so future Share links reuse it!)
      await cacheGeneratedTestsLocally(st, tests, extraCodeFiles, {
        shareId: shareId || '',
        cloudBundleId: (cloudRes && cloudRes.bundleId) || sharedBundleId || '',
        cloudMode: cloudRes ? cloudRes.mode : 'local',
        expiresAt: (cloudRes && cloudRes.expiresAt) || expiresAt,
        sizeBytes: blob.size,
      });

      // Single crisp completion toast
      const kbTxt = blob.size >= 1024 * 1024 ? `${(blob.size / (1024 * 1024)).toFixed(2)} MB` : `${Math.max(1, Math.round(blob.size / 1024))} KB`;
      const finalExp = (cloudRes && cloudRes.expiresAt) || expiresAt;
      const expTxt = new Date(finalExp).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });
      if (cloudRes && cloudRes.mode === 'supabase') {
        notify(`${reusedShare ? 'Đã ghi đè' : 'Đã lưu'} ${tests.length} test (${kbTxt}) lên Supabase · Link: ${shareId} (tự xóa lúc ${expTxt}).`, 'ok');
      } else if (cloudRes && cloudRes.mode === 'gdrive') {
        notify(`${reusedShare ? 'Đã ghi đè' : 'Đã lưu'} ${tests.length} test (${kbTxt}) lên Google Drive · Link: ${shareId} (tự xóa lúc ${expTxt}).`, 'ok');
      } else if (cloudRes && cloudRes.mode === 'p2p') {
        notify(`Đã lưu ${tests.length} test vào máy & mở P2P trực tiếp · Peer: ${cloudRes.peerId}`, 'warn');
      } else {
        notify(`Đã lưu ${tests.length} test (${kbTxt}) cho ${whereTxt} vào bộ nhớ máy — trang chính sẽ tự ghép khi xuất .ZIP.`, 'ok');
      }

      if (btn) btn.innerHTML = '<i class="fa-solid fa-check"></i><span>Đã lưu!</span>';
      setTimeout(() => { if (btn) { btn.innerHTML = oldHtml; btn.disabled = false; } }, 1800);
    } catch (err) {
      notify(`Lưu Cloud tạm chưa thành công (${err.message || err}) — đã lưu sẵn vào máy cho trang chính.`, 'warn');
      if (btn) { btn.innerHTML = oldHtml; btn.disabled = false; }
    }
  }

  // ---------- Action 3: Full Contest Package (.zip) ----------
  async function handleExportContestPkg() {
    const b = getBridge();
    const kit = window.__examExport;
    if (!b || !kit) { alert('Chưa nạp xong mô-đun xuất gói bài thi.'); return; }
    const btn = document.getElementById('tgPkgBtn');
    const oldHtml = btn ? btn.innerHTML : '';
    if (btn) { btn.disabled = true; btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i>'; }
    try {
      const st = b.getState();
      const count = Math.max(1, Math.min(200, st.count || 20));
      const inputs = [];
      for (let i = 1; i <= count; i++) inputs.push(b.generateInput(i));
      let outputs = null;
      if (st.solMode === 'js' && st.solCode.trim()) {
        outputs = await b.runJs(st.solCode, inputs, st.timeLimit || 10);
      } else if ((st.solMode === 'cpp' || st.solMode === 'py') && st.serverOnline && st.solCode.trim()) {
        outputs = await runCodeOnInputs(st.solMode, st.solCode, inputs, st.timeLimit || 10);
      }
      const tests = inputs.map((inp, i) => ({ input: inp, output: outputs ? outputs[i] : null }));
      let extraCodeFiles = [];
      if (typeof window.__tgCollectSourceFiles === 'function') {
        try { extraCodeFiles = await window.__tgCollectSourceFiles(); } catch {}
      }
      // Also cache locally in shared IndexedDB so main page `/` can reuse these tests offline
      cacheGeneratedTestsLocally(st, tests, extraCodeFiles);
      const res = await kit.downloadContestZip({
        code: st.code,
        timeLimit: st.timeLimit,
        solutionCode: st.solCode,
        solutionLang: st.solMode,
        genPy: st.genPy,
        tests,
        extraCodeFiles,
        autoToast: true,
      });
      if (res && res.cancelled) {
        if (btn) { btn.innerHTML = oldHtml; btn.disabled = false; }
        return;
      }
      if (btn) btn.innerHTML = '<i class="fa-solid fa-check"></i>';
      if (typeof b.showToast === 'function') b.showToast(`Đã tải gói ${res.code}_FULL_PACKAGE.zip (${res.fileCount} file · ${res.pdfCount || 0} PDF)!`);
      setTimeout(() => { if (btn) { btn.innerHTML = oldHtml; btn.disabled = false; } }, 1200);
    } catch (err) {
      alert(`Lỗi xuất gói bài thi: ${err.message || err}`);
      if (btn) { btn.innerHTML = oldHtml; btn.disabled = false; }
    }
  }

  // Compact Light/Dark syntax highlighter for embedded Stress pane
  const _KW_JS = new Set(['const', 'let', 'var', 'function', 'return', 'for', 'while', 'if', 'else', 'of', 'in', 'new', 'true', 'false', 'null', 'typeof', 'break', 'continue', 'try', 'catch', 'throw']);
  const _KW_CPP = new Set(['using', 'namespace', 'std', 'return', 'for', 'while', 'if', 'else', 'do', 'break', 'continue', 'struct', 'class', 'const', 'auto', 'true', 'false', 'nullptr', 'sizeof', 'switch', 'case']);
  const _TY_CPP = new Set(['int', 'long', 'double', 'float', 'bool', 'char', 'string', 'void', 'vector', 'pair', 'map', 'set', 'queue', 'stack', 'deque', 'unordered_map', 'size_t']);
  const _KW_PY = new Set(['import', 'from', 'as', 'def', 'return', 'for', 'while', 'if', 'elif', 'else', 'in', 'not', 'and', 'or', 'True', 'False', 'None', 'break', 'continue', 'pass', 'with', 'try', 'except', 'lambda', 'class']);

  function highlightEmbCode(src, lang) {
    const code = String(src == null ? '' : src);
    const isPy = lang === 'py', isCpp = lang === 'cpp';
    const kw = isPy ? _KW_PY : isCpp ? _KW_CPP : _KW_JS;
    return code.split('\n').map((line) => {
      if (isCpp && /^\s*#/.test(line)) return `<span class="tk-pre">${esc(line)}</span>`;
      let i = 0, out = '';
      while (i < line.length) {
        const ch = line[i];
        if ((isPy && ch === '#') || (!isPy && ch === '/' && line[i + 1] === '/')) {
          out += `<span class="tk-com">${esc(line.slice(i))}</span>`; break;
        }
        if (ch === '"' || ch === "'" || (!isCpp && ch === '`')) {
          let j = i + 1;
          while (j < line.length) { if (line[j] === '\\') { j += 2; continue; } if (line[j] === ch) { j++; break; } j++; }
          out += `<span class="tk-str">${esc(line.slice(i, j))}</span>`; i = j; continue;
        }
        if (/[0-9]/.test(ch) && (i === 0 || !/[A-Za-z0-9_]/.test(line[i - 1]))) {
          let j = i + 1; while (j < line.length && /[0-9.xXa-fA-FeE_]/.test(line[j])) j++;
          out += `<span class="tk-num">${esc(line.slice(i, j))}</span>`; i = j; continue;
        }
        if (/[A-Za-z_]/.test(ch)) {
          let j = i + 1; while (j < line.length && /[A-Za-z0-9_]/.test(line[j])) j++;
          const w = line.slice(i, j);
          if (kw.has(w)) out += `<span class="tk-kw">${esc(w)}</span>`;
          else if (isCpp && _TY_CPP.has(w)) out += `<span class="tk-type">${esc(w)}</span>`;
          else if (line[j] === '(') out += `<span class="tk-fn">${esc(w)}</span>`;
          else out += esc(w);
          i = j; continue;
        }
        out += esc(ch); i++;
      }
      return out;
    }).join('\n') + (code.endsWith('\n') ? ' ' : '');
  }

  function initEmbeddedPane() {
    const solTab = document.getElementById('tgCol3SolTab');
    const stTab = document.getElementById('tgCol3StressTab');
    const solPane = document.getElementById('tgCol3SolPane');
    const stPane = document.getElementById('tgCol3StressPane');
    const badge = document.getElementById('tgCol3StressBadge');
    if (!solTab || !stTab || !solPane || !stPane) return;

    const EMB_DRAFT_KEY = 'pokelab_testgen_emb_stress_v1';
    const normPvHead = document.getElementById('tgNormalPvHead');
    const stPvHead = document.getElementById('tgStressPvHead');
    const normPvCard = document.getElementById('tgNormalPreviewCard');
    const stPvCard = document.getElementById('tgStressPreviewCard');

    const showPane = (which) => {
      const isStress = which === 'stress';
      solTab.classList.toggle('on', !isStress);
      stTab.classList.toggle('on', isStress);
      solTab.setAttribute('aria-selected', String(!isStress));
      stTab.setAttribute('aria-selected', String(isStress));
      solPane.classList.toggle('hidden', isStress);
      stPane.classList.toggle('hidden', !isStress);
      // Swap RIGHT column cleanly: hide normal 20-test preview, show dedicated Stress Test Preview!
      if (normPvHead) normPvHead.classList.toggle('hidden', isStress);
      if (normPvCard) normPvCard.classList.toggle('hidden', isStress);
      if (stPvHead) stPvHead.classList.toggle('hidden', !isStress);
      if (stPvCard) stPvCard.classList.toggle('hidden', !isStress);
    };
    solTab.addEventListener('click', () => showPane('sol'));
    stTab.addEventListener('click', () => showPane('stress'));
    const backGenBtn = document.getElementById('tgSpBackToGen');
    if (backGenBtn) backGenBtn.addEventListener('click', () => showPane('sol'));
    window.__tgStressShowPane = showPane;

    // Universal pointer-capture inner splitters (horizontal & vertical)
    function attachFlexSplit(handleEl, targetEl, axis, minPx, maxPx, dir) {
      if (!handleEl || !targetEl) return;
      const defaultBasis = targetEl.style.flexBasis || '';
      handleEl.addEventListener('dblclick', () => {
        targetEl.style.flex = defaultBasis ? `0 0 ${defaultBasis}` : '';
      });
      handleEl.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        handleEl.setPointerCapture(e.pointerId);
        handleEl.classList.add('dragging');
        const startPos = axis === 'x' ? e.clientX : e.clientY;
        const rect = targetEl.getBoundingClientRect();
        const startSize = axis === 'x' ? rect.width : rect.height;
        const onMove = (ev) => {
          const d = ((axis === 'x' ? ev.clientX : ev.clientY) - startPos) * (dir || 1);
          const next = Math.max(minPx, Math.min(maxPx, startSize + d));
          targetEl.style.flex = `0 0 ${Math.round(next)}px`;
        };
        const onUp = () => {
          handleEl.classList.remove('dragging');
          handleEl.removeEventListener('pointermove', onMove);
          handleEl.removeEventListener('pointerup', onUp);
        };
        handleEl.addEventListener('pointermove', onMove);
        handleEl.addEventListener('pointerup', onUp);
      });
    }
    attachFlexSplit(document.getElementById('tgEmbSplitH'), document.getElementById('tgEmbBottom'), 'y', 58, 340, -1);
    attachFlexSplit(document.getElementById('tgSpSplitV'), document.getElementById('tgSpList'), 'x', 72, 260, 1);
    attachFlexSplit(document.getElementById('tgSpSplitH'), document.getElementById('tgSpInpBox'), 'y', 64, 420, 1);

    let embLang = 'js';
    let embCodes = { ...BRUTE_TPL };
    try {
      const saved = JSON.parse(localStorage.getItem(EMB_DRAFT_KEY) || 'null');
      if (saved && saved.codes) embCodes = { ...BRUTE_TPL, ...saved.codes };
      if (saved && saved.lang) embLang = saved.lang;
    } catch {}

    let embStop = false;
    let embResults = [];
    let embSel = -1;
    const bruTa = document.getElementById('tgEmbBruCode');
    const gutEl = document.getElementById('tgEmbGutter');
    const hlEl = document.getElementById('tgEmbHl');
    const langBtns = Array.from(document.querySelectorAll('#tgEmbLangRow [data-emb-lang]'));

    const syncEmbEditor = () => {
      const txt = bruTa.value || '';
      const lines = txt.split('\n').length;
      if (gutEl) gutEl.textContent = Array.from({ length: lines }, (_, i) => i + 1).join('\n');
      if (hlEl) {
        hlEl.innerHTML = highlightEmbCode(txt, embLang);
        hlEl.scrollTop = bruTa.scrollTop;
        hlEl.scrollLeft = bruTa.scrollLeft;
      }
    };
    const saveEmbDraft = () => {
      embCodes[embLang] = bruTa.value;
      try { localStorage.setItem(EMB_DRAFT_KEY, JSON.stringify({ lang: embLang, codes: embCodes })); } catch {}
    };

    bruTa.value = embCodes[embLang] || BRUTE_TPL.js;
    langBtns.forEach((b) => b.classList.toggle('on', b.dataset.embLang === embLang));
    syncEmbEditor();

    langBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        embCodes[embLang] = bruTa.value;
        embLang = btn.dataset.embLang;
        langBtns.forEach((x) => x.classList.toggle('on', x === btn));
        bruTa.value = embCodes[embLang] || BRUTE_TPL[embLang] || '';
        syncEmbEditor();
        saveEmbDraft();
      });
    });
    bruTa.addEventListener('input', () => { syncEmbEditor(); saveEmbDraft(); });
    bruTa.addEventListener('scroll', () => {
      if (gutEl) gutEl.scrollTop = bruTa.scrollTop;
      if (hlEl) { hlEl.scrollTop = bruTa.scrollTop; hlEl.scrollLeft = bruTa.scrollLeft; }
    });
    bruTa.addEventListener('keydown', (e) => {
      if (e.key === 'Tab') {
        e.preventDefault();
        const s = bruTa.selectionStart, end = bruTa.selectionEnd;
        bruTa.value = bruTa.value.slice(0, s) + '    ' + bruTa.value.slice(end);
        bruTa.selectionStart = bruTa.selectionEnd = s + 4;
        syncEmbEditor(); saveEmbDraft();
      }
    });

    // Wrap, Upload & Copy
    const wrapBtn = document.getElementById('tgEmbWrapBtn');
    if (wrapBtn) {
      wrapBtn.onclick = () => {
        const on = bruTa.classList.toggle('wrap');
        if (hlEl) hlEl.classList.toggle('wrap', on);
        wrapBtn.classList.toggle('on', on);
      };
    }
    const upBtn = document.getElementById('tgEmbUploadBtn');
    const upInp = document.getElementById('tgEmbBruFile');
    if (upBtn && upInp) {
      upBtn.onclick = () => upInp.click();
      upInp.onchange = async (e) => {
        const f = e.target.files && e.target.files[0];
        if (!f) return;
        const low = f.name.toLowerCase();
        const det = (low.endsWith('.cpp') || low.endsWith('.cc') || low.endsWith('.cxx')) ? 'cpp' : low.endsWith('.py') ? 'py' : low.endsWith('.js') ? 'js' : null;
        if (det) {
          embLang = det;
          langBtns.forEach((x) => x.classList.toggle('on', x.dataset.embLang === det));
        }
        bruTa.value = await f.text();
        syncEmbEditor(); saveEmbDraft();
      };
    }
    const cpCodeBtn = document.getElementById('tgEmbCopyCodeBtn');
    if (cpCodeBtn) cpCodeBtn.onclick = () => navigator.clipboard?.writeText(bruTa.value).catch(() => {});

    const runBtn = document.getElementById('tgEmbRunBtn');
    const stopBtn = document.getElementById('tgEmbStopBtn');
    const fill = document.getElementById('tgEmbProgFill');
    const statusEl = document.getElementById('tgEmbStatus');
    const pillsEl = document.getElementById('tgEmbPills'); // removed from Col 2 (kept null-safe)
    window.__tgStressMap = window.__tgStressMap || {};

    function buildLineDiffHtml(leftRaw, rightRaw, leftLbl, rightLbl) {
      const aL = String(leftRaw ?? '').replace(/\r\n/g, '\n').split('\n');
      const bL = String(rightRaw ?? '').replace(/\r\n/g, '\n').split('\n');
      const maxL = Math.max(aL.length, bL.length);
      const sH = [], bH = [];
      for (let k = 0; k < Math.min(maxL, 120); k++) {
        const la = aL[k] ?? '', lb = bL[k] ?? '';
        const same = la.trimEnd() === lb.trimEnd();
        sH.push(`<div class="tg-pv-dl ${same ? '' : 'good'}">${esc(la || ' ')}</div>`);
        bH.push(`<div class="tg-pv-dl ${same ? '' : 'bad'}">${esc(lb || ' ')}</div>`);
      }
      return `<div class="tg-pv-stress-grid">
        <div class="tg-pv-stress-col"><span class="lbl sol">${leftLbl}</span>${sH.join('')}</div>
        <div class="tg-pv-stress-col"><span class="lbl bru">${rightLbl}</span>${bH.join('')}</div>
      </div>`;
    }

    // ---------- Dedicated Full-Height Stress Test Preview (independent N tests!) ----------
    let spFilter = 'all';
    let spWrap = true;
    const spList = document.getElementById('tgSpList');
    const spHeadCount = document.getElementById('tgSpHeadCount');
    const spCntAll = document.getElementById('tgSpCntAll');
    const spCntAc = document.getElementById('tgSpCntAc');
    const spCntWa = document.getElementById('tgSpCntWa');
    const spCntTle = document.getElementById('tgSpCntTle');
    const spCntMle = document.getElementById('tgSpCntMle');
    const spCntRte = document.getElementById('tgSpCntRte');
    const spCntCe = document.getElementById('tgSpCntCe');
    const spVTitle = document.getElementById('tgSpVTitle');
    const spInpBody = document.getElementById('tgSpInpBody');
    const spInpTag = document.getElementById('tgSpInpTag');
    const spOutTag = document.getElementById('tgSpOutTag');
    const spSolLines = document.getElementById('tgSpSolLines');
    const spBruLines = document.getElementById('tgSpBruLines');
    const spCopyInp = document.getElementById('tgSpCopyInp');
    const spWrapBtn = document.getElementById('tgSpWrapBtn');
    const spFoot = document.getElementById('tgSpFoot');

    const flashBtn = (btn, html) => {
      if (!btn) return;
      const old = btn.innerHTML;
      btn.innerHTML = html;
      setTimeout(() => { btn.innerHTML = old; }, 1200);
    };

    const updateSpStats = () => {
      const c = { ac: 0, wa: 0, tle: 0, mle: 0, rte: 0, ce: 0 };
      embResults.forEach((x) => { if (c[x.status] !== undefined) c[x.status]++; });
      if (spHeadCount) spHeadCount.textContent = String(embResults.length);
      if (spCntAll) spCntAll.textContent = String(embResults.length);
      if (spCntAc) spCntAc.textContent = String(c.ac);
      if (spCntWa) spCntWa.textContent = String(c.wa);
      if (spCntTle) spCntTle.textContent = String(c.tle);
      if (spCntMle) spCntMle.textContent = String(c.mle);
      if (spCntRte) spCntRte.textContent = String(c.rte);
      if (spCntCe) spCntCe.textContent = String(c.ce);
      if (spFoot) spFoot.textContent = embResults.length
        ? `${embResults.length} test · AC ${c.ac} · WA ${c.wa} · TLE ${c.tle} · MLE ${c.mle} · RTE ${c.rte} · CE ${c.ce}`
        : 'Chế độ Preview Stress Test — độc lập với số test sinh.';
    };

    const renderSpViewer = (r) => {
      if (!spVTitle) return;
      if (!r) {
        spVTitle.className = 'tg-sp-vtitle';
        spVTitle.textContent = 'Chưa chọn test';
        if (spInpBody) spInpBody.textContent = 'Bấm Chạy ở cột Stress Test để bắt đầu so sánh từng test.';
        if (spInpTag) { spInpTag.className = 'tg-sp-tag'; spInpTag.textContent = '—'; }
        if (spOutTag) { spOutTag.className = 'tg-sp-tag'; spOutTag.textContent = '—'; }
        if (spSolLines) spSolLines.textContent = '—';
        if (spBruLines) spBruLines.textContent = '—';
        if (spCopyInp) spCopyInp.disabled = true;
        return;
      }
      if (spCopyInp) spCopyInp.disabled = false;
      const vTxt = r.status === 'ac' ? 'AC ✓' : r.status === 'wa' ? 'WA ✗' : (VERDICT_LABEL[r.status] || 'ERR') + ' !';
      spVTitle.className = `tg-sp-vtitle ${r.status}`;
      spVTitle.textContent = `Test #${String(r.idx).padStart(2, '0')} · ${vTxt}`;
      const sameInp = !r.stdInput || String(r.stdInput).trim() === String(r.input || '').trim();
      if (spInpTag) {
        spInpTag.className = `tg-sp-tag ${sameInp ? 'ok' : 'diff'}`;
        spInpTag.textContent = sameInp ? '✓ Khớp Input chuẩn' : '≠ Khác Input chuẩn';
      }
      if (spInpBody) {
        spInpBody.className = `tg-sp-inp-body${spWrap ? ' wrap' : ''}`;
        spInpBody.textContent = String(r.input || '').slice(0, 12000) || '(trống)';
      }
      if (spOutTag) {
        spOutTag.className = `tg-sp-tag ${r.status === 'ac' ? 'ok' : isErrVerdict(r.status) ? r.status : 'diff'}`;
        const scorePart = typeof r.score === 'number' && r.score > 0 && r.score < 1 ? ` ${(r.score * 100).toFixed(0)}%` : '';
        const msgPart = r.chkMsg && r.chkMsg !== 'AC' && r.chkMsg !== 'WA' ? ` · ${String(r.chkMsg).slice(0, 48)}` : '';
        spOutTag.textContent = (r.status === 'ac' ? '✓ Khớp' : r.status === 'wa' ? '✗ Lệch' : (VERDICT_LABEL[r.status] || 'ERR')) + scorePart + msgPart;
      }
      if (r.err) {
        if (spSolLines) spSolLines.innerHTML = `<div class="tg-pv-dl bad">${esc(r.err)}</div>`;
        if (spBruLines) spBruLines.innerHTML = `<div class="tg-pv-dl bad">${esc(r.err)}</div>`;
      } else {
        const aL = String(r.solOut ?? '').replace(/\r\n/g, '\n').split('\n');
        const bL = String(r.bruOut ?? '').replace(/\r\n/g, '\n').split('\n');
        const maxL = Math.max(aL.length, bL.length);
        const sH = [], bH = [];
        for (let k = 0; k < Math.min(maxL, 140); k++) {
          const la = aL[k] ?? '', lb = bL[k] ?? '';
          const same = la.trimEnd() === lb.trimEnd();
          sH.push(`<div class="tg-pv-dl ${same ? '' : 'good'}">${esc(la || ' ')}</div>`);
          bH.push(`<div class="tg-pv-dl ${same ? '' : 'bad'}">${esc(lb || ' ')}</div>`);
        }
        if (spSolLines) { spSolLines.className = `tg-sp-dlines${spWrap ? ' wrap' : ''}`; spSolLines.innerHTML = sH.join(''); }
        if (spBruLines) { spBruLines.className = `tg-sp-dlines${spWrap ? ' wrap' : ''}`; spBruLines.innerHTML = bH.join(''); }
      }
    };

    const renderSpList = () => {
      updateSpStats();
      if (!spList) return;
      const shown = spFilter === 'all' ? embResults : embResults.filter((x) => x.status === spFilter);
      if (!shown.length) {
        spList.innerHTML = `<div class="tg-sp-empty">${embResults.length ? 'Không có test ở bộ lọc này.' : 'Chưa có test stress.'}</div>`;
        return;
      }
      spList.innerHTML = shown.map((r) => {
        const i = embResults.indexOf(r);
        const mk = r.status === 'ac' ? '✓' : r.status === 'wa' ? '✗' : (VERDICT_LABEL[r.status] || '!');
        return `<button type="button" class="tg-sp-row ${r.status} ${i === embSel ? 'on' : ''}" data-spi="${i}"><span>#${String(r.idx).padStart(2, '0')}</span><span class="mk">${mk}</span></button>`;
      }).join('');
      spList.querySelectorAll('[data-spi]').forEach((btn) => {
        btn.onclick = () => renderEmbResult(Number(btn.dataset.spi));
      });
    };

    document.querySelectorAll('#tgSpFilters [data-spf]').forEach((btn) => {
      btn.onclick = () => {
        spFilter = btn.dataset.spf;
        document.querySelectorAll('#tgSpFilters [data-spf]').forEach((b) => b.classList.toggle('on', b === btn));
        renderSpList();
      };
    });
    if (document.getElementById('tgSpFirst')) {
      document.getElementById('tgSpFirst').onclick = () => { if (embResults.length) renderEmbResult(0); };
    }
    if (document.getElementById('tgSpLast')) {
      document.getElementById('tgSpLast').onclick = () => { if (embResults.length) renderEmbResult(embResults.length - 1); };
    }
    if (document.getElementById('tgSpFirstWa')) {
      document.getElementById('tgSpFirstWa').onclick = () => {
        const wi = embResults.findIndex((x) => x.status !== 'ac');
        if (wi >= 0) renderEmbResult(wi);
      };
    }
    if (spWrapBtn) {
      spWrapBtn.onclick = () => {
        spWrap = !spWrap;
        spWrapBtn.classList.toggle('on', spWrap);
        renderSpViewer(embResults[embSel] || null);
      };
    }
    if (spCopyInp) {
      spCopyInp.onclick = async () => {
        const r = embResults[embSel];
        if (!r) return;
        try { await navigator.clipboard.writeText(r.input || ''); flashBtn(spCopyInp, '<i class="fa-solid fa-check"></i> Đã copy'); } catch {}
      };
    }

    // Legacy hook kept for normal preview compatibility
    window.__tgRenderPvStress = () => {};

    const renderEmbResult = (i) => {
      embSel = i;
      const r = embResults[i];
      if (!r) return;
      if (pillsEl) pillsEl.querySelectorAll('.tg-emb-pill').forEach((p) => p.classList.toggle('sel', Number(p.dataset.i) === i));
      renderSpList();
      renderSpViewer(r);
      const row = spList && spList.querySelector(`[data-spi="${i}"]`);
      if (row && typeof row.scrollIntoView === 'function') row.scrollIntoView({ block: 'nearest' });
    };

    const renderEmbPills = () => {
      if (pillsEl) {
        pillsEl.classList.toggle('hidden', !embResults.length);
        pillsEl.innerHTML = embResults.map((r, i) =>
          `<button type="button" class="tg-emb-pill ${r.status} ${i === embSel ? 'sel' : ''}" data-i="${i}">#${String(r.idx).padStart(2, '0')} ${r.status === 'ac' ? '✓' : r.status === 'wa' ? '✗' : (VERDICT_LABEL[r.status] || '!')}</button>`
        ).join('');
        pillsEl.querySelectorAll('.tg-emb-pill').forEach((p) => { p.onclick = () => renderEmbResult(Number(p.dataset.i)); });
      }
      renderSpList();
    };

    stopBtn.onclick = () => { embStop = true; };

    runBtn.onclick = async () => {
      const b = getBridge();
      if (!b) return;
      saveEmbDraft();
      const st = b.getState();
      const solLang = (st.solMode === 'cpp' || st.solMode === 'py' || st.solMode === 'js') ? st.solMode : 'js';
      const rounds = Math.max(1, Math.min(200, Number(document.getElementById('tgEmbRounds').value) || 20));
      const stopWa = document.getElementById('tgEmbStopWa').checked;
      const ignWs = document.getElementById('tgEmbIgnWs').checked;
      const genSrc = (document.getElementById('tgEmbGenSrc') || {}).value || 'blocks';

      if ((solLang !== 'js' || embLang !== 'js' || (genSrc === 'codegen' && st.genLang !== 'js')) && !st.serverOnline) {
        statusEl.className = 'tg-emb-status wa';
        statusEl.textContent = 'C++ / Python cần máy chủ Online (chuyển sang JS Offline để chạy ngay).';
        return;
      }

      embStop = false;
      embResults = [];
      embSel = -1;
      window.__tgStressMap = {};
      if (typeof b.refreshPreview === 'function') b.refreshPreview();
      runBtn.disabled = true;
      stopBtn.style.display = 'inline-flex';
      // Immediately clear previous status/badge
      fill.style.width = '0%';
      fill.classList.add('running');
      if (pillsEl) { pillsEl.innerHTML = ''; pillsEl.classList.add('hidden'); }
      renderSpList();
      renderSpViewer(null);
      badge.classList.add('hidden');
      badge.classList.remove('wa');
      const embStart = Date.now();
      const embElapsed = () => ((Date.now() - embStart) / 1000).toFixed(1) + 's';
      statusEl.className = 'tg-emb-status';
      statusEl.textContent = 'Đang khởi tạo…';
      let ac = 0, wa = 0;
      const apiBase = b.getApiBase();

      try {
        const pushRes = (rec) => {
          embResults.push(rec);
          window.__tgStressMap[rec.idx] = rec;
        };

        const genSrvWave = async (startNum, sz) => {
          const out = [];
          const apiBase = b.getApiBase();
          const sid = `${b.getSid()}-eg${Date.now()}-${Math.floor(Math.random() * 999)}`;
          const job = `eg-${Date.now()}-${Math.floor(Math.random() * 99)}`;
          const post = async (action, body) => {
            const r = await fetch(`${apiBase}/api/sinhtest/${action}`, {
              method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Session': sid }, body: JSON.stringify(body || {}),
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
          let polling = true;
          const pollLoop = (async () => {
            while (polling) {
              await new Promise((res) => setTimeout(res, 1200));
              if (!polling) break;
              try {
                const pr = await (await post('progress', { job })).json();
                if (polling && pr && pr.total) {
                  const pct = Math.round(((startNum - 1) + (pr.done / pr.total) * sz * 0.3) / Math.max(1, rounds) * 95);
                  fill.style.width = `${pct}%`;
                  statusEl.textContent = `Sinh #${startNum}..#${startNum + sz - 1} (${pr.done}/${pr.total} ${String(st.genLang || 'py').toUpperCase()}) · ${embElapsed()}`;
                }
              } catch (pe) {
                if (pe && (pe.status === 429 || /RATE_LIMITED/i.test(pe.apiCode || ''))) break;
              }
            }
          })();
          try {
            statusEl.textContent = `Đang sinh #${startNum}..#${startNum + sz - 1} (${String(st.genLang || 'py').toUpperCase()})…`;
            await post('clear', {}).catch(() => {});
            await post('add', { code: 'EG', n: String(sz), tl: String(Math.max(1, Math.min(20, Math.ceil(st.timeLimit || 5)))), gen: st.genPy, gen_lang: st.genLang, solve: 'import sys\nsys.stdin.read()\nprint("0")\n', solve_lang: 'py', job });
            polling = false;
            for (let k = 0; k < sz; k++) {
              const vw = await (await post('view', { k })).json();
              out.push(vw.inp != null ? String(vw.inp) : '');
            }
            return out;
          } finally { polling = false; pollLoop.catch(() => {}); post('reset', {}).catch(() => {}); }
        };

        const genStdOne = (idxOneBased) => {
          try { return b.generateInput(idxOneBased); } catch { return ''; }
        };
        const useSrvGen = genSrc === 'codegen' && st.genLang && (st.genLang === 'py' || st.genLang === 'cpp');
        const bothJs = solLang === 'js' && embLang === 'js';

        if (bothJs && !useSrvGen) {
          // TRUE 1-by-1 streaming: generate 1 test -> run SOL & BRUTE -> check -> stop immediately if WA/Stop!
          for (let i = 1; i <= rounds; i++) {
            if (embStop) break;
            const pct = Math.round(((i - 1) / rounds) * 98);
            fill.style.width = `${pct}%`;
            statusEl.className = 'tg-emb-status';
            statusEl.textContent = `Sinh & chấm #${i}/${rounds} (${pct}% · ${embElapsed()}) — AC ${ac}, WA ${wa}`;
            const inp = genStdOne(i);
            const [resA, resB] = await Promise.allSettled([
              runCodeOnInputs('js', st.solCode, [inp], st.timeLimit || 8),
              runCodeOnInputs('js', bruTa.value, [inp], st.timeLimit || 8),
            ]);
            if (resA.status === 'rejected' || resB.status === 'rejected') {
              const who = resA.status === 'rejected' ? 'SOL' : 'BRUTE';
              const msg = (resA.status === 'rejected' ? resA.reason : resB.reason)?.message || 'Runtime error';
              const v = classifyVerdict(msg);
              pushRes({ idx: i, status: v, stdInput: inp, input: inp, solOut: '', bruOut: '', err: `${who}: ${msg}` });
              renderEmbPills();
              if (typeof b.refreshPreview === 'function') b.refreshPreview();
              renderEmbResult(embResults.length - 1);
              badge.classList.remove('hidden'); badge.classList.add('wa'); badge.textContent = VERDICT_LABEL[v];
              statusEl.className = `tg-emb-status ${v}`;
              statusEl.textContent = `${who} gặp lỗi ${VERDICT_LABEL[v]} ở Test #${i} (${embElapsed()})!`;
              if (stopWa) break;
              continue;
            }
            const outA = resA.value[0], outB = resB.value[0];
            let chk = { ok: normOut(outA, ignWs) === normOut(outB, ignWs), score: 0, msg: '' };
            if (window.PokeChecker) {
              const cs = window.PokeChecker.loadState();
              const cm = cs.enabled ? cs.mode : (ignWs ? 'ws' : 'strict');
              [chk] = await window.PokeChecker.compareBatch({ mode: cm, lang: cs.lang, tl: st.timeLimit || 8 }, [{ inp, out: outB, ans: outA }], apiBase, 'tg-chk');
            }
            const ok = Boolean(chk && chk.ok);
            if (ok) ac++; else wa++;
            pushRes({ idx: i, status: ok ? 'ac' : 'wa', stdInput: inp, input: inp, solOut: outA, bruOut: outB, chkMsg: chk.msg || '', score: chk.score });
            renderEmbPills();
            if (typeof b.refreshPreview === 'function') b.refreshPreview();
            if (!ok) {
              renderEmbResult(embResults.length - 1);
              if (stopWa) { fill.style.width = '100%'; break; }
            }
          }
          if (!wa && embResults.length) { fill.style.width = '100%'; if (embSel < 0) renderEmbResult(0); }
        } else {
          // Streaming wave-by-wave (generate ONLY current wave -> check -> free RAM -> stop early on WA/Stop!)
          // Progressive [1, 4, 5, 10...] when stopWa is ON; capped at 10 when OFF so RAM stays tiny!
          const waveSizes = stopWa ? [1, 4, 5, 10] : [10];
          let cursor = 0, wIdx = 0;
          while (cursor < rounds && !embStop) {
            const sz = Math.min(waveSizes[Math.min(wIdx, waveSizes.length - 1)], rounds - cursor);
            wIdx++;
            const startNum = cursor + 1;
            const stdSlice = [];
            for (let j = 0; j < sz; j++) stdSlice.push(genStdOne(startNum + j));
            const slice = useSrvGen ? await genSrvWave(startNum, sz) : stdSlice;
            if (embStop) break;

            if (bothJs) {
              let stopNow = false;
              for (let j = 0; j < slice.length; j++) {
                if (embStop) { stopNow = true; break; }
                const gi = startNum + j;
                const inp = slice[j];
                const pct = Math.round((gi / rounds) * 100);
                fill.style.width = `${pct}%`;
                statusEl.textContent = `Chấm #${gi}/${rounds} (${pct}% · ${embElapsed()}) — AC ${ac}, WA ${wa}`;
                const [resA, resB] = await Promise.allSettled([
                  runCodeOnInputs('js', st.solCode, [inp], st.timeLimit || 8),
                  runCodeOnInputs('js', bruTa.value, [inp], st.timeLimit || 8),
                ]);
                if (resA.status === 'rejected' || resB.status === 'rejected') {
                  const who = resA.status === 'rejected' ? 'SOL' : 'BRUTE';
                  const msg = (resA.status === 'rejected' ? resA.reason : resB.reason)?.message || 'Runtime error';
                  const v = classifyVerdict(msg);
                  pushRes({ idx: gi, status: v, stdInput: stdSlice[j], input: inp, solOut: '', bruOut: '', err: `${who}: ${msg}` });
                  renderEmbPills();
                  if (typeof b.refreshPreview === 'function') b.refreshPreview();
                  renderEmbResult(embResults.length - 1);
                  if (stopWa) { stopNow = true; break; }
                  continue;
                }
                const outA = resA.value[0], outB = resB.value[0];
                let chk = { ok: normOut(outA, ignWs) === normOut(outB, ignWs), score: 0, msg: '' };
                if (window.PokeChecker) {
                  const cs = window.PokeChecker.loadState();
                  const cm = cs.enabled ? cs.mode : (ignWs ? 'ws' : 'strict');
                  [chk] = await window.PokeChecker.compareBatch({ mode: cm, lang: cs.lang, tl: st.timeLimit || 8 }, [{ inp, out: outB, ans: outA }], apiBase, 'tg-chk');
                }
                const ok = Boolean(chk && chk.ok);
                if (ok) ac++; else wa++;
                pushRes({ idx: gi, status: ok ? 'ac' : 'wa', stdInput: stdSlice[j], input: inp, solOut: outA, bruOut: outB, chkMsg: chk.msg || '', score: chk.score });
                renderEmbPills();
                if (typeof b.refreshPreview === 'function') b.refreshPreview();
                if (!ok) {
                  embSel = embResults.length - 1;
                  renderEmbResult(embSel);
                  if (stopWa) { fill.style.width = '100%'; stopNow = true; break; }
                }
              }
              if (stopNow) break;
            } else {
              let doneA = 0, doneB = 0;
              const paintWave = () => {
                const frac = (cursor + (doneA + doneB) / 2) / Math.max(1, rounds);
                const pct = Math.round(frac * 96);
                fill.style.width = `${pct}%`;
                statusEl.textContent = `Đang kiểm #${startNum}..#${cursor + sz}/${rounds} (${pct}% · ${embElapsed()})`;
              };
              paintWave();
              const [resA, resB] = await Promise.allSettled([
                runCodeOnInputs(solLang, st.solCode, slice, st.timeLimit || 8, (d) => { doneA = d; paintWave(); }),
                runCodeOnInputs(embLang, bruTa.value, slice, st.timeLimit || 8, (d) => { doneB = d; paintWave(); }),
              ]);
              if (resA.status === 'rejected' || resB.status === 'rejected') {
                const who = resA.status === 'rejected' ? 'SOL' : 'BRUTE';
                const msg = (resA.status === 'rejected' ? resA.reason : resB.reason)?.message || 'Runtime error';
                const v = classifyVerdict(msg);
                pushRes({ idx: startNum, status: v, stdInput: stdSlice[0] || '', input: slice[0] || '', solOut: '', bruOut: '', err: `${who}: ${msg}` });
                renderEmbPills();
                if (typeof b.refreshPreview === 'function') b.refreshPreview();
                renderEmbResult(embResults.length - 1);
                badge.classList.remove('hidden'); badge.classList.add('wa'); badge.textContent = VERDICT_LABEL[v] || v.toUpperCase();
                statusEl.className = `tg-emb-status ${v}`;
                statusEl.textContent = `${who} gặp lỗi ${VERDICT_LABEL[v] || v.toUpperCase()} ở đợt #${startNum}..#${cursor + sz} (${embElapsed()})!`;
                if (stopWa || v === 'ce') break;
                cursor += slice.length;
                continue;
              }
              const outsA = resA.value, outsB = resB.value;
              let chkList = null;
              if (window.PokeChecker) {
                const cs = window.PokeChecker.loadState();
                const cm = cs.enabled ? cs.mode : (ignWs ? 'ws' : 'strict');
                chkList = await window.PokeChecker.compareBatch(
                  { mode: cm, lang: cs.lang, tl: st.timeLimit || 8 },
                  slice.map((inp, j) => ({ inp, out: outsB[j], ans: outsA[j] })),
                  apiBase,
                  'tg-chk',
                );
              }
              let hitWa = false;
              for (let j = 0; j < slice.length; j++) {
                const gi = startNum + j;
                const chk = (chkList && chkList[j]) ? chkList[j] : { ok: normOut(outsA[j], ignWs) === normOut(outsB[j], ignWs), msg: '', score: 0 };
                const ok = Boolean(chk && chk.ok);
                if (ok) ac++; else wa++;
                pushRes({ idx: gi, status: ok ? 'ac' : 'wa', stdInput: stdSlice[j], input: slice[j], solOut: outsA[j], bruOut: outsB[j], chkMsg: chk.msg || '', score: chk.score });
                if (!ok && embSel < 0) embSel = embResults.length - 1;
                if (!ok && stopWa) {
                  embSel = embResults.length - 1;
                  hitWa = true;
                  break;
                }
              }
              renderEmbPills();
              if (typeof b.refreshPreview === 'function') b.refreshPreview();
              if (hitWa) {
                fill.style.width = '100%';
                renderEmbResult(embSel);
                break;
              }
            }
            cursor += sz;
          }
          if (embResults.length) {
            if (embSel >= 0) renderEmbResult(embSel);
            else renderEmbResult(0);
          }
          if (!wa && !embStop) fill.style.width = '100%';
        }

        badge.classList.remove('hidden', 'wa');
        if (wa === 0 && !embStop) {
          badge.textContent = `AC ${ac}`;
          statusEl.className = 'tg-emb-status ok';
          statusEl.textContent = `✓ Khớp ${ac}/${rounds} test (${embElapsed()})!`;
          if (embSel < 0 && embResults.length) renderEmbResult(0);
        } else if (wa > 0) {
          badge.classList.add('wa');
          badge.textContent = `WA ${wa}`;
          statusEl.className = 'tg-emb-status wa';
          statusEl.textContent = `✗ Lệch ${wa} test (AC ${ac} · ${embElapsed()}) — xem Preview!`;
        } else {
          statusEl.className = 'tg-emb-status';
          statusEl.textContent = `Đã dừng · AC ${ac}, WA ${wa}`;
        }
      } catch (err) {
        const parsed = window.parseApiError ? window.parseApiError(err.message || String(err), err.status) : { message: err.message || String(err), code: err.apiCode || '' };
        const msg = parsed.message;
        const errCode = err.apiCode || parsed.code || '';
        const v = classifyVerdict(msg);
        const failIdx = Math.min(rounds, embResults.length + 1);
        embResults.push({ idx: failIdx, status: v, stdInput: '', input: '', solOut: '', bruOut: '', err: msg });
        window.__tgStressMap[failIdx] = embResults[embResults.length - 1];
        renderEmbPills();
        renderEmbResult(embResults.length - 1);
        badge.classList.remove('hidden'); badge.classList.add('wa'); badge.textContent = VERDICT_LABEL[v];
        statusEl.className = `tg-emb-status ${v}`;
        statusEl.textContent = `${VERDICT_LABEL[v]}: ${msg.slice(0, 90)}`;
        if (window.showPokeAlert) {
          window.showPokeAlert(msg, { code: errCode, raw: err.raw || msg });
        }
      } finally {
        fill.classList.remove('running');
        runBtn.disabled = false;
        stopBtn.style.display = 'none';
      }
    };
  }

  function init() {
    initEmbeddedPane();
    const sBtn = document.getElementById('tgStressBtn');
    const vBtn = document.getElementById('tgVerifyBtn');
    const pBtn = document.getElementById('tgPkgBtn');
    const cBtn = document.getElementById('tgCloudSaveBtn');
    if (sBtn) {
      sBtn.addEventListener('click', () => {
        if (window.__tgStressShowPane) window.__tgStressShowPane('stress');
        else openStress();
      });
    }
    if (vBtn) vBtn.addEventListener('click', openVerify);
    if (pBtn) pBtn.addEventListener('click', handleExportContestPkg);
    if (cBtn) cBtn.addEventListener('click', handleSaveTestsToCloud);

    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        if (stressBd && !stressBd.classList.contains('hidden')) { stressStop = true; stressBd.classList.add('hidden'); }
        if (verifyBd && !verifyBd.classList.contains('hidden')) verifyBd.classList.add('hidden');
      }
    });

    if (new URLSearchParams(window.location.search).get('verify') === '1') {
      setTimeout(openVerify, 600);
    }
  }

  window.__tgStress = { openStress, openVerify, exportPackage: handleExportContestPkg };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
