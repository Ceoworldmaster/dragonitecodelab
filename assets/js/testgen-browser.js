/* =====================================================================
 * PokéLab Test Studio v3 — Compact Angular × 12 Blocks × Progressive Scaling
 * - Clean 1-line collapsible block rows with [⌄] expand & [↵] same-line
 * - TRUE drag-and-drop INTO `Lặp T lần` with L-branch connectors
 * - 12 CP block types: int, float, array, perm, string (palin/brackets),
 *   matrix, pairs (l r), queries (type 1/2), points (x y), tree (binary),
 *   graph (DAG), loop (Lặp T lần)
 * - Progressive scaling across tests (#1 small -> #N max limit)
 * - 3-Tab IDE line-numbered Preview (Test đầu / Test giữa / Test lớn nhất)
 * - Full real server-side C++/Python integration + JS offline Web Worker
 * - Pure-JS zero-dependency ZIP writer (STORE + CRC32)
 * ===================================================================== */
(function () {
  'use strict';

  const $ = (id) => document.getElementById(id);
  const esc = (s) =>
    String(s == null ? '' : s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');

  const apiBase = String(window.AI_STUDIO_API_BASE || '').trim().replace(/\/+$/, '');
  const SID = `bg_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;

  const BLOCK_META = {
    int:     { label: 'Số nguyên',  color: '#2563EB', icon: '<i class="fa-solid fa-hashtag"></i>' },
    float:   { label: 'Số thực',    color: '#0284C7', icon: '0.1' },
    array:   { label: 'Mảng',       color: '#7C3AED', icon: '[ ]' },
    perm:    { label: 'Hoán vị',    color: '#4F46E5', icon: '<i class="fa-solid fa-right-left"></i>' },
    string:  { label: 'Chuỗi',      color: '#D97706', icon: 'Aa' },
    matrix:  { label: 'Ma trận',    color: '#059669', icon: '<i class="fa-solid fa-table-cells"></i>' },
    pairs:   { label: 'Cặp (l, r)', color: '#0891B2', icon: 'l r' },
    queries: { label: 'Truy vấn q', color: '#9333EA', icon: 'Q' },
    points:  { label: 'Điểm 2D',    color: '#0D9488', icon: 'x,y' },
    tree:    { label: 'Cây',        color: '#16A34A', icon: '<i class="fa-solid fa-diagram-project"></i>' },
    graph:   { label: 'Đồ thị',     color: '#E11D48', icon: '<i class="fa-solid fa-circle-nodes"></i>' },
    loop:    { label: 'Lặp T lần',  color: '#EA580C', icon: '<i class="fa-solid fa-repeat"></i>' },
  };

  let uidCounter = 1;
  function makeBlock(type) {
    const id = `b${uidCounter++}`;
    switch (type) {
      case 'int':     return { id, type, name: 'n', min: 1, max: 1000, scale: true, sameLine: false, open: false };
      case 'float':   return { id, type, name: 'x', min: 0, max: 100, decimals: 2, sameLine: false, open: false };
      case 'array':   return { id, type, lenExpr: 'n', min: 1, max: 1000, mode: 'random', perLine: false, open: false };
      case 'perm':    return { id, type, lenExpr: 'n', oneIndexed: true, perLine: false, open: false };
      case 'string':  return { id, type, lenExpr: 'n', charset: 'lower', style: 'random', customChars: 'abc', open: false };
      case 'matrix':  return { id, type, rowsExpr: 'n', colsExpr: 'm', kind: 'int', min: 0, max: 9, chars: '.#', open: false };
      case 'pairs':   return { id, type, countExpr: 'q', lo: 1, hiExpr: 'n', ordered: true, allowEq: true, open: false };
      case 'queries': return { id, type, countExpr: 'q', nExpr: 'n', valMax: 1000, kind: 'range_upd', open: false };
      case 'points':  return { id, type, countExpr: 'n', min: -100, max: 100, unique: true, open: false };
      case 'tree':    return { id, type, nExpr: 'n', weighted: false, wMin: 1, wMax: 10, style: 'random', oneIndexed: true, open: false };
      case 'graph':   return { id, type, nExpr: 'n', mExpr: 'm', directed: false, dag: false, weighted: false, wMin: 1, wMax: 10, connected: true, oneIndexed: true, open: false };
      case 'loop':
        return {
          id, type, name: 't', loopMode: 'range', countExpr: '', printCount: true, min: 1, max: 5, scale: true, open: false,
          children: [
            { id: `b${uidCounter++}`, type: 'int', name: 'n', min: 3, max: 20, scale: true, sameLine: false, open: false },
            { id: `b${uidCounter++}`, type: 'array', lenExpr: 'n', min: 1, max: 100, mode: 'random', perLine: false, open: false },
          ],
        };
      default:
        return { id, type: 'int', name: 'n', min: 1, max: 100, scale: true, sameLine: false, open: false };
    }
  }

  const TEMPLATES = {
    array: () => [
      { id: `b${uidCounter++}`, type: 'int', name: 'n', min: 5, max: 50, scale: true, sameLine: false, open: false },
      { id: `b${uidCounter++}`, type: 'array', lenExpr: 'n', min: 1, max: 1000, mode: 'random', perLine: false, open: false },
    ],
    multi: () => [makeBlock('loop')],
    graph: () => [
      { id: `b${uidCounter++}`, type: 'int', name: 'n', min: 4, max: 12, scale: true, sameLine: true, open: false },
      { id: `b${uidCounter++}`, type: 'int', name: 'm', min: 4, max: 20, scale: true, sameLine: false, open: false },
      { id: `b${uidCounter++}`, type: 'graph', nExpr: 'n', mExpr: 'm', directed: false, dag: false, weighted: false, wMin: 1, wMax: 10, connected: true, oneIndexed: true, open: false },
    ],
    tree: () => [
      { id: `b${uidCounter++}`, type: 'int', name: 'n', min: 5, max: 15, scale: true, sameLine: false, open: false },
      { id: `b${uidCounter++}`, type: 'tree', nExpr: 'n', weighted: false, wMin: 1, wMax: 10, style: 'random', oneIndexed: true, open: false },
    ],
    segtree: () => [
      { id: `b${uidCounter++}`, type: 'int', name: 'n', min: 5, max: 15, scale: true, sameLine: true, open: false },
      { id: `b${uidCounter++}`, type: 'int', name: 'q', min: 3, max: 10, scale: true, sameLine: false, open: false },
      { id: `b${uidCounter++}`, type: 'array', lenExpr: 'n', min: 1, max: 100, mode: 'random', perLine: false, open: false },
      { id: `b${uidCounter++}`, type: 'queries', countExpr: 'q', nExpr: 'n', valMax: 100, kind: 'range_upd', open: false },
    ],
    geom: () => [
      { id: `b${uidCounter++}`, type: 'int', name: 'n', min: 4, max: 12, scale: true, sameLine: false, open: false },
      { id: `b${uidCounter++}`, type: 'points', countExpr: 'n', min: -50, max: 50, unique: true, open: false },
    ],
  };

  const DEFAULT_JS_GEN = `const ratio = testIdx / Math.max(1, totalTests);
const n = Math.max(2, Math.round(5 + ratio * 15));
const a = randArr(n, 1, 100);
return n + "\\n" + a.join(" ");`;

  const DEFAULT_JS_SOL = `function solve(input) {
  const nums = input.trim().split(/\\s+/).map(Number);
  if (!nums.length || Number.isNaN(nums[0])) return "";
  const n = nums[0];
  let s = 0;
  for (let i = 1; i <= n && i < nums.length; i++) s += nums[i];
  return String(s);
}`;

  const DEFAULT_CPP_SOL = `#include <bits/stdc++.h>
using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    long long n;
    if (!(cin >> n)) return 0;
    long long s = 0, x;
    for (long long i = 0; i < n && cin >> x; i++) s += x;
    cout << s << "\\n";
    return 0;
}`;

  const DEFAULT_PY_SOL = `import sys
d = list(map(int, sys.stdin.read().split()))
if not d: raise SystemExit
print(sum(d[1:1 + d[0]]))`;

  const state = {
    mode: 'blocks',
    cgLang: 'js',
    cgJsCode: DEFAULT_JS_GEN,
    cgPyCode: '',
    cgPyCustom: false,
    cgCppCode: '',
    cgCppCustom: false,
    solMode: 'cpp',
    solJsCode: DEFAULT_JS_SOL,
    solCppCode: DEFAULT_CPP_SOL,
    solPyCode: DEFAULT_PY_SOL,
    solFileName: 'solution.cpp',
    zipCfg: { inp_tpl: '{MABAI}/TEST{i}/{MABAI}.inp', out_tpl: '{MABAI}/TEST{i}/{MABAI}.out', pad: '3' },
    serverOnline: false,
    cppSupported: false,
    blocks: [],
    useSubtasks: false,
    subtasks: [], // [{ id, pct, blocks, cgJsCode }]
    activeSubIdx: 0,
    pvSlot: 'first',
    pvIdx: 1,
    subFilter: -1, // -1 = all, 0.. = subtask index
    cacheTests: [], // [{ inp, out, subIdx }]
    building: false,
  };

  // ---------- Crisp Toast Feedback ----------
  let toastTimer = null;
  function showToast(msg, isErr) {
    if (typeof window.showPokeToast === 'function') {
      window.showPokeToast(msg, { tone: isErr ? 'err' : 'ok', duration: 2800 });
      return;
    }
    let el = document.getElementById('tgToast');
    if (el) el.remove();
    el = document.createElement('div');
    el.id = 'tgToast';
    el.className = `tg-toast${isErr ? ' err' : ''}`;
    el.innerHTML = `<i class="fa-solid ${isErr ? 'fa-circle-exclamation' : 'fa-circle-check'}"></i><span>${esc(msg)}</span>`;
    document.body.appendChild(el);
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { if (el && el.parentElement) el.remove(); }, 2400);
  }

  // ---------- Pokémon Diagnostic Alert Popup (replaces ugly browser alert!) ----------
  function formatLogHtml(raw) {
    // Strip ugly Windows/Linux temp paths like C:\Users\...\tmpXXXXXX\
    const cleaned = String(raw || '')
      .replace(/[A-Za-z]:\\[^\s:']*?\\tmp[a-zA-Z0-9_-]+\\/g, '')
      .replace(/\/tmp\/tmp[a-zA-Z0-9_-]+\//g, '');
    return cleaned.split('\n').map((line) => {
      const safe = esc(line);
      if (/\berror\b|Traceback|SyntaxError|NameError|TypeError|IndentationError|MLE|TLE/i.test(line)) {
        return `<span class="plg-err">${safe}</span>`;
      }
      if (/\bwarning\b/i.test(line)) {
        return `<span class="plg-warn">${safe}</span>`;
      }
      if (/^\s*\d*\s*\|\s*[\^~]+/.test(line)) {
        return `<span class="plg-caret">${safe}</span>`;
      }
      if (/(solve|gen)\.(cpp|py|js):\d+(:\d+)?/.test(line)) {
        return `<span class="plg-loc">${safe}</span>`;
      }
      return `<span class="plg-line">${safe}</span>`;
    }).join('\n');
  }

  function showPokeAlert(rawMsg, opts) {
    if (window.showPokeAlert && window.showPokeAlert !== showPokeAlert) {
      window.showPokeAlert(rawMsg, opts);
      return;
    }
    const existing = document.getElementById('tgPokeAlert');
    if (existing) existing.remove();
    const msg = String(rawMsg || 'Đã xảy ra lỗi không xác định.');
    const isCompile = /biên dịch|compile|error:|solve\.cpp|gen\.cpp|traceback|syntaxerror/i.test(msg);
    const title = (opts && opts.title) || (isCompile ? 'Lỗi biên dịch code!' : 'Oops! Có trục trặc rồi');
    const sub = (opts && opts.sub) || (isCompile ? 'Psyduck đang kiểm tra log giúp bạn — sửa rồi thử chạy lại nhé' : 'PokéLab Engine gặp sự cố trong lúc xử lý');
    const spriteId = (opts && opts.spriteId) || (isCompile ? 54 : 479); // 54 = Psyduck, 479 = Rotom

    const bd = document.createElement('div');
    bd.id = 'tgPokeAlert';
    bd.className = 'tg-palert-bd';
    bd.setAttribute('role', 'alertdialog');
    bd.setAttribute('aria-modal', 'true');
    bd.innerHTML = `
      <div class="tg-palert-card">
        <div class="tg-palert-head">
          <div class="tg-palert-mascot">
            <img src="https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/${spriteId}.png" alt="Pokémon" onerror="this.style.display='none'">
          </div>
          <div class="tg-palert-htxt">
            <div class="tg-palert-badge"><span class="tg-palert-dot"></span><span>${isCompile ? 'COMPILER LOG' : 'THÔNG BÁO'}</span></div>
            <h3>${esc(title)}</h3>
            <p>${esc(sub)}</p>
          </div>
          <button type="button" class="tg-palert-x" data-close aria-label="Đóng"><i class="fa-solid fa-xmark"></i></button>
        </div>
        <div class="tg-palert-body">
          <div class="tg-palert-console-bar">
            <span class="tg-pc-dots"><i></i><i></i><i></i></span>
            <span class="tg-pc-name"><i class="fa-solid fa-terminal"></i> output.log</span>
            <button type="button" class="tg-pc-copy" id="tgAlertCopy"><i class="fa-regular fa-copy"></i> Copy log</button>
          </div>
          <pre class="tg-palert-log">${formatLogHtml(msg)}</pre>
        </div>
        <div class="tg-palert-foot">
          <span class="tg-palert-tip"><i class="fa-regular fa-lightbulb"></i> Mẹo: kiểm tra dấu <code>&lt;&lt;</code> / <code>&gt;&gt;</code>, dấu <code>;</code> hoặc tên biến</span>
          <button type="button" class="tg-palert-ok" data-close><i class="fa-solid fa-check"></i> Đã hiểu</button>
        </div>
      </div>
    `;
    document.body.appendChild(bd);

    const close = () => {
      bd.classList.add('closing');
      window.removeEventListener('keydown', onKey);
      setTimeout(() => bd.remove(), 180);
    };
    const onKey = (e) => {
      if (e.key === 'Escape' || e.key === 'Enter') { e.preventDefault(); close(); }
    };
    window.addEventListener('keydown', onKey);
    bd.addEventListener('click', (e) => { if (e.target === bd || e.target.closest('[data-close]')) close(); });
    const cp = bd.querySelector('#tgAlertCopy');
    if (cp) {
      cp.onclick = async () => {
        try {
          await navigator.clipboard.writeText(msg);
          cp.innerHTML = '<i class="fa-solid fa-check"></i> Đã copy';
          setTimeout(() => { cp.innerHTML = '<i class="fa-regular fa-copy"></i> Copy log'; }, 1600);
        } catch {}
      };
    }
    requestAnimationFrame(() => bd.classList.add('open'));
  }

  // ---------- Auto-Save Draft & Undo/Redo Stack ----------
  const DRAFT_KEY = 'pokelab_testgen_draft_v3';
  const undoStack = [];
  const redoStack = [];
  let skipHistory = false;
  let saveTimer = null;

  const ZIP_PRESETS = {
    sinhtest: { inp_tpl: '{MABAI}/TEST{i}/{MABAI}.inp', out_tpl: '{MABAI}/TEST{i}/{MABAI}.out', pad: '3' },
    themis: { inp_tpl: 'Test{i}/{MABAI}.INP', out_tpl: 'Test{i}/{MABAI}.OUT', pad: '2' },
    sub: { inp_tpl: 'Sub{sub}/Test{j}/{MABAI}.INP', out_tpl: 'Sub{sub}/Test{j}/{MABAI}.OUT', pad: '2' },
    flat: { inp_tpl: '{i}.inp', out_tpl: '{i}.out', pad: '2' },
  };

  function formatZipPath(tpl, code, idxStr, subStr, jStr) {
    return String(tpl || '')
      .replace(/\{MABAI\}/g, String(code || 'TASK').toUpperCase())
      .replace(/\{mabai\}/g, String(code || 'task').toLowerCase())
      .replace(/\{i\}/g, idxStr)
      .replace(/\{sub\}/g, subStr)
      .replace(/\{j\}/g, jStr);
  }

  function getZipPadWidth(pad, total) {
    if (pad === 'auto') return String(Math.max(1, total)).length;
    const n = parseInt(pad, 10);
    return Number.isFinite(n) && n > 0 ? n : 0;
  }

  function activeZipConfig() {
    const mode = ($('tgZipLayout') || {}).value || 'sinhtest';
    if (ZIP_PRESETS[mode]) return ZIP_PRESETS[mode];
    return state.zipCfg || ZIP_PRESETS.sinhtest;
  }

  function snapshotData() {
    syncBlocksToActiveSub();
    return JSON.stringify({
      code: ($('tgCode') || {}).value || 'APLUSB',
      count: Number(($('tgCount') || {}).value) || 20,
      seed: Number(($('tgSeed') || {}).value) || 1000,
      tl: Number(($('tgTimeLimit') || {}).value) || 10,
      layout: ($('tgZipLayout') || {}).value || 'sinhtest',
      zipCfg: state.zipCfg,
      mode: state.mode,
      cgLang: state.cgLang,
      cgJsCode: state.cgJsCode,
      cgPyCode: state.cgPyCode,
      cgPyCustom: state.cgPyCustom,
      cgCppCode: state.cgCppCode,
      cgCppCustom: state.cgCppCustom,
      solMode: state.solMode,
      solJsCode: state.solJsCode,
      solCppCode: state.solCppCode,
      solPyCode: state.solPyCode,
      solFileName: state.solFileName,
      useSubtasks: state.useSubtasks,
      subtasks: state.subtasks,
      activeSubIdx: state.activeSubIdx,
      blocks: state.blocks,
    });
  }

  function applySnapshot(raw) {
    let d;
    try { d = typeof raw === 'string' ? JSON.parse(raw) : raw; } catch { return false; }
    if (!d || typeof d !== 'object') return false;
    skipHistory = true;
    try {
      if ($('tgCode') && d.code) $('tgCode').value = d.code;
      if ($('tgCount') && d.count) $('tgCount').value = d.count;
      if ($('tgSeed') && d.seed !== undefined) $('tgSeed').value = d.seed;
      if ($('tgTimeLimit') && d.tl) $('tgTimeLimit').value = d.tl;
      if ($('tgZipLayout') && d.layout) $('tgZipLayout').value = d.layout;
      if (d.zipCfg && typeof d.zipCfg === 'object') state.zipCfg = Object.assign({}, ZIP_PRESETS.sinhtest, d.zipCfg);
      if (d.mode) state.mode = d.mode;
      if (d.cgLang) state.cgLang = d.cgLang;
      if (d.cgJsCode !== undefined) state.cgJsCode = d.cgJsCode;
      if (d.cgPyCode !== undefined) state.cgPyCode = d.cgPyCode;
      if (d.cgPyCustom !== undefined) state.cgPyCustom = Boolean(d.cgPyCustom);
      if (d.cgCppCode !== undefined) state.cgCppCode = d.cgCppCode;
      if (d.cgCppCustom !== undefined) state.cgCppCustom = Boolean(d.cgCppCustom);
      if (d.solMode) state.solMode = d.solMode;
      if (d.solJsCode !== undefined) state.solJsCode = d.solJsCode;
      if (d.solCppCode !== undefined) state.solCppCode = d.solCppCode;
      if (d.solPyCode !== undefined) state.solPyCode = d.solPyCode;
      if (d.solFileName) state.solFileName = d.solFileName;
      state.useSubtasks = Boolean(d.useSubtasks);
      state.subtasks = Array.isArray(d.subtasks) ? d.subtasks : [];
      state.activeSubIdx = Math.min(Math.max(0, Number(d.activeSubIdx) || 0), Math.max(0, state.subtasks.length - 1));
      state.blocks = Array.isArray(d.blocks) ? d.blocks : [];
      if (state.useSubtasks && state.subtasks[state.activeSubIdx]) loadActiveSubIntoCanvas();
      syncSolUI();
      syncModeUI();
      renderSubtaskBar();
      renderBlocks();
      return true;
    } finally {
      skipHistory = false;
    }
  }

  function updateUndoButtons() {
    const ub = $('tgUndoBtn'), rb = $('tgRedoBtn');
    if (ub) ub.disabled = undoStack.length === 0;
    if (rb) rb.disabled = redoStack.length === 0;
  }

  function pushHistory() {
    if (skipHistory) return;
    const snap = snapshotData();
    if (undoStack.length && undoStack[undoStack.length - 1] === snap) return;
    undoStack.push(snap);
    if (undoStack.length > 35) undoStack.shift();
    redoStack.length = 0;
    updateUndoButtons();
    scheduleDraftSave();
  }

  function scheduleDraftSave() {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(() => {
      try {
        localStorage.setItem(DRAFT_KEY, snapshotData());
        const dot = $('tgSaveDot');
        if (dot) { dot.style.opacity = '1'; }
      } catch {}
    }, 320);
  }

  function curSub() {
    return state.useSubtasks && state.subtasks[state.activeSubIdx] ? state.subtasks[state.activeSubIdx] : null;
  }

  function syncBlocksToActiveSub() {
    const s = curSub();
    if (s) {
      s.blocks = state.blocks;
      s.cgJsCode = state.cgJsCode;
      s.cgPyCode = state.cgPyCode;
      s.cgPyCustom = state.cgPyCustom;
      s.cgCppCode = state.cgCppCode;
      s.cgCppCustom = state.cgCppCustom;
    }
  }

  function loadActiveSubIntoCanvas() {
    const s = curSub();
    if (s) {
      state.blocks = s.blocks;
      state.cgJsCode = s.cgJsCode || DEFAULT_JS_GEN;
      state.cgPyCode = s.cgPyCode || '';
      state.cgPyCustom = Boolean(s.cgPyCustom);
      state.cgCppCode = s.cgCppCode || '';
      state.cgCppCustom = Boolean(s.cgCppCustom);
    }
  }

  function getTestAllocation(total) {
    if (!state.useSubtasks || !state.subtasks.length) {
      return Array.from({ length: total }, (_, i) => ({ testIdx: i + 1, subIdx: -1, localIdx: i + 1, localTotal: total }));
    }
    const sumPct = state.subtasks.reduce((a, s) => a + Math.max(0, Number(s.pct) || 0), 0) || 1;
    const rawCounts = state.subtasks.map((s) => Math.max(0, Math.round((total * (Number(s.pct) || 0)) / sumPct)));
    let diff = total - rawCounts.reduce((a, c) => a + c, 0);
    for (let i = rawCounts.length - 1; diff !== 0; i = (i - 1 + rawCounts.length) % rawCounts.length) {
      if (diff > 0) { rawCounts[i]++; diff--; }
      else if (rawCounts[i] > 1) { rawCounts[i]--; diff++; }
    }
    const map = [];
    let tid = 1;
    rawCounts.forEach((cnt, si) => {
      for (let k = 1; k <= cnt; k++) {
        map.push({ testIdx: tid++, subIdx: si, localIdx: k, localTotal: cnt });
      }
    });
    return map;
  }

  const fmtNum = (n) => {
    const v = Number(n);
    if (!isFinite(v)) return String(n);
    if (Math.abs(v) >= 1e5 && v % 1000 === 0) return v.toExponential(0).replace('+', '');
    return String(v);
  };

  const EXPR_DEFAULTS = {
    array:   { lenExpr:   { varName: 'n', lo: 4, hi: 10 } },
    perm:    { lenExpr:   { varName: 'n', lo: 4, hi: 10 } },
    string:  { lenExpr:   { varName: 'n', lo: 5, hi: 14 } },
    matrix:  { rowsExpr:  { varName: 'n', lo: 2, hi: 5 }, colsExpr: { varName: 'm', lo: 2, hi: 6 } },
    pairs:   { countExpr: { varName: 'q', lo: 3, hi: 8 }, hiExpr:   { varName: 'n', lo: 4, hi: 13 } },
    queries: { countExpr: { varName: 'q', lo: 3, hi: 8 }, nExpr:    { varName: 'n', lo: 5, hi: 12 } },
    points:  { countExpr: { varName: 'n', lo: 3, hi: 8 } },
    tree:    { nExpr:     { varName: 'n', lo: 4, hi: 9 } },
    graph:   { nExpr:     { varName: 'n', lo: 4, hi: 8 }, mExpr:    { varName: 'm', lo: 4, hi: 12 } },
    loop:    { countExpr: { varName: 'k', lo: 2, hi: 6 } },
  };

  function isLoopVarMode(b) {
    if (!b || b.type !== 'loop') return false;
    if (b.loopMode === 'var') return true;
    if (b.loopMode === 'range') return false;
    return Boolean(b.countExpr && String(b.countExpr).trim());
  }

  function loopShouldPrint(b) {
    if (typeof b.printCount === 'boolean') return b.printCount;
    return !isLoopVarMode(b);
  }

  function getExprRange(b, k) {
    const def = (EXPR_DEFAULTS[b.type] && EXPR_DEFAULTS[b.type][k]) || { lo: 3, hi: 10 };
    let defLo = def.lo, defHi = def.hi;
    if (b.type === 'pairs' && k === 'hiExpr') {
      const base = Number(b.lo) || 1;
      defLo = base + 3;
      defHi = base + 12;
    }
    const raw = String(b[k] == null ? '' : b[k]).trim();
    const rm = raw.match(/^(\d+)\s*(?:\.\.|~)\s*(\d+)$/) || raw.match(/^rand\(\s*(\d+)\s*,\s*(\d+)\s*\)$/i);
    if (rm) return [Math.min(+rm[1], +rm[2]), Math.max(+rm[1], +rm[2])];
    const hasLo = b[k + 'Lo'] !== undefined && b[k + 'Lo'] !== '' && Number.isFinite(Number(b[k + 'Lo']));
    const hasHi = b[k + 'Hi'] !== undefined && b[k + 'Hi'] !== '' && Number.isFinite(Number(b[k + 'Hi']));
    const loVal = hasLo ? Math.max(0, Math.floor(Number(b[k + 'Lo']))) : defLo;
    const hiVal = hasHi ? Math.max(loVal, Math.floor(Number(b[k + 'Hi']))) : Math.max(loVal, defHi);
    return [loVal, hiVal];
  }

  function hasCustomExprRange(b, k) {
    const hasLo = b[k + 'Lo'] !== undefined && b[k + 'Lo'] !== '' && Number.isFinite(Number(b[k + 'Lo']));
    const hasHi = b[k + 'Hi'] !== undefined && b[k + 'Hi'] !== '' && Number.isFinite(Number(b[k + 'Hi']));
    return hasLo || hasHi;
  }

  function isExprRandom(expr) {
    const s = String(expr == null ? '' : expr).trim();
    if (!s || s.toLowerCase() === 'auto' || s === '?') return true;
    return /^(\d+)\s*(?:\.\.|~)\s*(\d+)$/.test(s) || /^rand\(\s*(\d+)\s*,\s*(\d+)\s*\)$/i.test(s);
  }

  function isExprMissingVar(expr, definedSet) {
    const s = String(expr == null ? '' : expr).trim();
    if (!s || isExprRandom(s) || /^-?\d+$/.test(s)) return false;
    const vm = s.match(/^([a-zA-Z_]\w*)/);
    return Boolean(vm && definedSet && !definedSet.has(vm[1]));
  }

  function formatExprHint(expr, definedSet, autoRange) {
    const s = String(expr == null ? '' : expr).trim();
    const rangeTxt = Array.isArray(autoRange) ? `[${autoRange[0]}..${autoRange[1]}]` : 'auto';
    if (!s || s.toLowerCase() === 'auto' || s === '?') return `auto ${rangeTxt}`;
    const rm = s.match(/^(\d+)\s*(?:\.\.|~)\s*(\d+)$/) || s.match(/^rand\(\s*(\d+)\s*,\s*(\d+)\s*\)$/i);
    if (rm) return `rand(${Math.min(+rm[1], +rm[2])}..${Math.max(+rm[1], +rm[2])})`;
    if (/^-?\d+$/.test(s)) return s;
    const vm = s.match(/^([a-zA-Z_]\w*)/);
    if (vm && definedSet && !definedSet.has(vm[1])) return `${s}→auto ${rangeTxt}`;
    return s;
  }

  function blockSummary(b, definedSet) {
    const ds = definedSet || null;
    const lo = Number(b.lo) || 1;
    switch (b.type) {
      case 'int':     return `[${fmtNum(b.min)} … ${fmtNum(b.max)}]${b.scale ? ' · tăng dần theo test' : ''}`;
      case 'float':   return `[${b.min} … ${b.max}] · ${b.decimals} chữ số TP`;
      case 'array':   return `${formatExprHint(b.lenExpr, ds, getExprRange(b, 'lenExpr'))} số · [${fmtNum(b.min)}…${fmtNum(b.max)}] · ${b.mode}${b.perLine ? ' · 1/dòng' : ''}`;
      case 'perm':    return `hoán vị ${formatExprHint(b.lenExpr, ds, getExprRange(b, 'lenExpr'))} PT (${b.oneIndexed ? '1..n' : '0..n-1'})`;
      case 'string':  return `dài ${formatExprHint(b.lenExpr, ds, getExprRange(b, 'lenExpr'))} · ${b.style === 'palin' ? 'đối xứng' : b.style === 'parens' ? 'ngoặc đúng' : b.charset}`;
      case 'matrix':  return `${formatExprHint(b.rowsExpr, ds, getExprRange(b, 'rowsExpr'))} × ${formatExprHint(b.colsExpr, ds, getExprRange(b, 'colsExpr'))} · ${b.kind === 'char' ? b.chars : `[${b.min}…${b.max}]`}`;
      case 'pairs':   return `${formatExprHint(b.countExpr, ds, getExprRange(b, 'countExpr'))} cặp [${lo}…${formatExprHint(b.hiExpr, ds, getExprRange(b, 'hiExpr'))}]${b.ordered ? ' · l ≤ r' : ''}`;
      case 'queries': return `${formatExprHint(b.countExpr, ds, getExprRange(b, 'countExpr'))} Q (n=${formatExprHint(b.nExpr, ds, getExprRange(b, 'nExpr'))}) · ${b.kind === 'range_upd' ? '1 l r / 2 p v' : '1 x / 2 l r'}`;
      case 'points':  return `${formatExprHint(b.countExpr, ds, getExprRange(b, 'countExpr'))} điểm [${b.min}…${b.max}]${b.unique ? ' · phân biệt' : ''}`;
      case 'tree':    return `${formatExprHint(b.nExpr, ds, getExprRange(b, 'nExpr'))}-1 cạnh · ${b.style}${b.weighted ? ` · W[${b.wMin}..${b.wMax}]` : ''}`;
      case 'graph':   return `${formatExprHint(b.nExpr, ds, getExprRange(b, 'nExpr'))} đỉnh, ${formatExprHint(b.mExpr, ds, getExprRange(b, 'mExpr'))} cạnh${b.dag ? ' · DAG' : b.directed ? ' · có hướng' : ''}${b.connected ? ' · LT' : ''}`;
      case 'loop':
        if (isLoopVarMode(b)) {
          return `Lặp ${formatExprHint(b.countExpr, ds, getExprRange(b, 'countExpr'))} lần${loopShouldPrint(b) ? ' · in số lần' : ' · không in lại'}`;
        }
        return `T [${fmtNum(b.min)} … ${fmtNum(b.max)}]${b.scale ? ' · tăng dần' : ''}${loopShouldPrint(b) ? '' : ' · ẩn T'}`;
      default:        return '';
    }
  }

  function definedVarsBefore(rootList, targetPath) {
    const vars = new Set();
    let found = false;
    const walk = (list, prefix) => {
      for (let i = 0; i < list.length && !found; i++) {
        const curPath = prefix ? `${prefix}.${i}` : String(i);
        if (curPath === targetPath) { found = true; return; }
        const b = list[i];
        if ((b.type === 'int' || b.type === 'float' || (b.type === 'loop' && !isLoopVarMode(b))) && b.name && b.name.trim()) {
          vars.add(b.name.trim());
        }
        if (b.type === 'loop' && Array.isArray(b.children) && targetPath.startsWith(curPath + '.')) {
          walk(b.children, curPath);
          return;
        }
      }
    };
    walk(rootList, '');
    return vars;
  }

  // ---------- Seeded PRNG & Progressive Scaling ----------
  function makeRng(seed) {
    let a = (Number(seed) | 0) || 1;
    const next = () => {
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
    const int = (lo, hi) => {
      const mn = Math.min(Math.ceil(Number(lo) || 0), Math.floor(Number(hi) || 0));
      const mx = Math.max(Math.ceil(Number(lo) || 0), Math.floor(Number(hi) || 0));
      return mn + Math.floor(next() * (mx - mn + 1));
    };
    const flt = (lo, hi, dec = 2) => {
      const mn = Math.min(Number(lo) || 0, Number(hi) || 0);
      const mx = Math.max(Number(lo) || 0, Number(hi) || 0);
      return (mn + next() * (mx - mn)).toFixed(Math.max(0, Math.min(8, Number(dec) || 2)));
    };
    const shuffle = (arr) => {
      const out = arr.slice();
      for (let i = out.length - 1; i > 0; i--) {
        const j = Math.floor(next() * (i + 1));
        [out[i], out[j]] = [out[j], out[i]];
      }
      return out;
    };
    return { next, int, flt, shuffle };
  }

  function scaledMax(lo, hi, scale, testIdx, totalTests) {
    if (!scale || totalTests <= 1) return hi;
    const mn = Number(lo) || 0;
    const mx = Number(hi) || 0;
    if (mx <= mn) return mx;
    if (testIdx >= totalTests) return mx;
    const t = Math.pow(testIdx / totalTests, 1.35);
    return Math.min(mx, Math.max(mn, Math.round(mn + (mx - mn) * t)));
  }

  function resolveVal(expr, vars, fallback, rng, autoRange) {
    const s = String(expr == null ? '' : expr).trim();
    const pickAuto = () => {
      if (rng && Array.isArray(autoRange)) return rng.int(autoRange[0], autoRange[1]);
      if (rng) return rng.int(Math.max(1, fallback - 2), fallback + 4);
      return fallback;
    };
    if (!s || s.toLowerCase() === 'auto' || s === '?') return pickAuto();
    // Random range syntax: "3..10" or "3~10" or "rand(3,10)"
    const rm = s.match(/^(\d+)\s*(?:\.\.|~)\s*(\d+)$/) || s.match(/^rand\(\s*(\d+)\s*,\s*(\d+)\s*\)$/i);
    if (rm) {
      const lo = parseInt(rm[1], 10);
      const hi = parseInt(rm[2], 10);
      return rng ? rng.int(lo, hi) : lo;
    }
    if (/^-?\d+$/.test(s)) return parseInt(s, 10);
    if (Object.prototype.hasOwnProperty.call(vars, s)) return vars[s];
    const m = s.match(/^([a-zA-Z_]\w*)\s*([+-])\s*(\d+)$/);
    if (m && Object.prototype.hasOwnProperty.call(vars, m[1])) {
      return m[2] === '+' ? vars[m[1]] + parseInt(m[3], 10) : vars[m[1]] - parseInt(m[3], 10);
    }
    const mv = s.match(/^([a-zA-Z_]\w*)\s*([+-])\s*([a-zA-Z_]\w*)$/);
    if (mv && Object.prototype.hasOwnProperty.call(vars, mv[1]) && Object.prototype.hasOwnProperty.call(vars, mv[3])) {
      return mv[2] === '+' ? vars[mv[1]] + vars[mv[3]] : vars[mv[1]] - vars[mv[3]];
    }
    const mm = s.match(/^(\d+)\s*\*\s*([a-zA-Z_]\w*)$/) || s.match(/^([a-zA-Z_]\w*)\s*\*\s*(\d+)$/);
    if (mm) {
      const k1 = /^\d+$/.test(mm[1]) ? mm[2] : mm[1];
      const f1 = /^\d+$/.test(mm[1]) ? parseInt(mm[1], 10) : parseInt(mm[2], 10);
      if (Object.prototype.hasOwnProperty.call(vars, k1)) return f1 * vars[k1];
    }
    // Variable not found earlier -> automatically generate a sensible random size!
    return pickAuto();
  }

  function hasUndefinedIdentifier(s, definedSet) {
    const allowed = new Set(['random', 'randint', 'rnd', 'rng', 'max', 'min', 'abs', 'int', 'Math', 'floor', 'trunc']);
    const ids = s.match(/[a-zA-Z_]\w*/g) || [];
    return ids.some((id) => !allowed.has(id) && (!definedSet || !definedSet.has(id)));
  }

  function pyExprFor(expr, definedSet, autoLo, autoHi) {
    const s = String(expr == null ? '' : expr).trim();
    if (!s || s.toLowerCase() === 'auto' || s === '?') return `random.randint(${autoLo}, ${autoHi})`;
    const rm = s.match(/^(\d+)\s*(?:\.\.|~)\s*(\d+)$/) || s.match(/^rand\(\s*(\d+)\s*,\s*(\d+)\s*\)$/i);
    if (rm) return `random.randint(${Math.min(+rm[1], +rm[2])}, ${Math.max(+rm[1], +rm[2])})`;
    if (/^-?\d+$/.test(s)) return s;
    if (hasUndefinedIdentifier(s, definedSet)) return `random.randint(${autoLo}, ${autoHi})`;
    return s;
  }

  function getCharset(preset, custom) {
    switch (preset) {
      case 'upper': return 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
      case 'alpha': return 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ';
      case 'digits': return '0123456789';
      case 'binary': return '01';
      case 'custom': return (custom && String(custom)) || 'abc';
      default: return 'abcdefghijklmnopqrstuvwxyz';
    }
  }

  function genTreeEdges(n, style, weighted, wMin, wMax, oneIndexed, rng) {
    const off = oneIndexed ? 1 : 0;
    const edges = [];
    for (let v = 2; v <= n; v++) {
      let u = 1;
      if (style === 'line') u = v - 1;
      else if (style === 'star') u = 1;
      else if (style === 'binary') u = Math.floor(v / 2);
      else u = rng.int(1, v - 1);
      const row = [u - 1 + off, v - 1 + off];
      if (weighted) row.push(rng.int(wMin, wMax));
      edges.push(row.join(' '));
    }
    return rng.shuffle(edges);
  }

  function genGraphEdges(n, m, directed, dag, weighted, wMin, wMax, connected, oneIndexed, rng) {
    if (n <= 1) return [];
    const maxEdges = directed || dag ? (dag ? Math.floor((n * (n - 1)) / 2) : n * (n - 1)) : Math.floor((n * (n - 1)) / 2);
    const target = Math.max(0, Math.min(m, maxEdges));
    const off = oneIndexed ? 1 : 0;
    const perm = rng.shuffle(Array.from({ length: n }, (_, i) => i + 1));
    const seen = new Set();
    const out = [];
    const addEdge = (u, v) => {
      if (u === v) return false;
      const key = directed || dag ? `${u}>${v}` : u < v ? `${u}-${v}` : `${v}-${u}`;
      if (seen.has(key)) return false;
      seen.add(key);
      const row = [u - 1 + off, v - 1 + off];
      if (weighted) row.push(rng.int(wMin, wMax));
      out.push(row.join(' '));
      return true;
    };
    if (connected) {
      for (let i = 1; i < n && out.length < target; i++) {
        addEdge(perm[rng.int(0, i - 1)], perm[i]);
      }
    }
    let guard = 0;
    while (out.length < target && guard < target * 20 + 250) {
      guard++;
      if (dag) {
        const i = rng.int(0, n - 2);
        const j = rng.int(i + 1, n - 1);
        addEdge(perm[i], perm[j]);
      } else {
        addEdge(rng.int(1, n), rng.int(1, n));
      }
    }
    return rng.shuffle(out);
  }

  function runBlocks(blocks, rng, vars, testIdx, totalTests) {
    const lines = [];
    let inline = [];
    const flush = () => { if (inline.length) { lines.push(inline.join(' ')); inline = []; } };

    for (const b of blocks) {
      if (b.type === 'int') {
        const hi = scaledMax(b.min, b.max, b.scale, testIdx, totalTests);
        const v = testIdx === totalTests && b.scale ? hi : rng.int(b.min, hi);
        if (b.name && b.name.trim()) vars[b.name.trim()] = v;
        inline.push(String(v));
        if (!b.sameLine) flush();
      } else if (b.type === 'float') {
        const v = rng.flt(b.min, b.max, b.decimals);
        if (b.name && b.name.trim()) vars[b.name.trim()] = parseFloat(v);
        inline.push(v);
        if (!b.sameLine) flush();
      } else if (b.type === 'array') {
        flush();
        const len = Math.max(0, Math.min(200000, resolveVal(b.lenExpr, vars, 6, rng, getExprRange(b, 'lenExpr'))));
        let arr = [];
        if (b.mode === 'perm') arr = rng.shuffle(Array.from({ length: len }, (_, i) => i + 1));
        else if (b.mode === 'unique') {
          const span = Math.max(1, Math.floor(b.max) - Math.ceil(b.min) + 1);
          const pick = Math.min(len, span);
          const set = new Set();
          while (set.size < pick) set.add(rng.int(b.min, b.max));
          arr = Array.from(set);
        } else if (b.mode === 'few') {
          const vals = [rng.int(b.min, b.max), rng.int(b.min, b.max), rng.int(b.min, b.max)];
          arr = Array.from({ length: len }, () => vals[rng.int(0, vals.length - 1)]);
        } else {
          arr = Array.from({ length: len }, () => rng.int(b.min, b.max));
          if (b.mode === 'asc') arr.sort((a, c) => a - c);
          else if (b.mode === 'desc') arr.sort((a, c) => c - a);
        }
        if (b.perLine) arr.forEach((x) => lines.push(String(x)));
        else lines.push(arr.join(' '));
      } else if (b.type === 'perm') {
        flush();
        const len = Math.max(0, Math.min(200000, resolveVal(b.lenExpr, vars, 6, rng, getExprRange(b, 'lenExpr'))));
        const off = b.oneIndexed ? 1 : 0;
        const arr = rng.shuffle(Array.from({ length: len }, (_, i) => i + off));
        if (b.perLine) arr.forEach((x) => lines.push(String(x)));
        else lines.push(arr.join(' '));
      } else if (b.type === 'string') {
        flush();
        const len = Math.max(0, Math.min(200000, resolveVal(b.lenExpr, vars, 8, rng, getExprRange(b, 'lenExpr'))));
        const cs = getCharset(b.charset, b.customChars);
        if (b.style === 'palin') {
          const half = Array.from({ length: Math.ceil(len / 2) }, () => cs[rng.int(0, cs.length - 1)]);
          const rev = half.slice(0, Math.floor(len / 2)).reverse();
          lines.push(half.concat(rev).join(''));
        } else if (b.style === 'parens') {
          const pairs = Math.max(1, Math.floor(len / 2));
          let open = 0, close = 0, s = '';
          while (open < pairs || close < pairs) {
            if (open === pairs) { s += ')'; close++; }
            else if (open === close) { s += '('; open++; }
            else if (rng.next() < 0.5) { s += '('; open++; }
            else { s += ')'; close++; }
          }
          lines.push(s);
        } else {
          let s = '';
          for (let i = 0; i < len; i++) s += cs[rng.int(0, cs.length - 1)];
          lines.push(s);
        }
      } else if (b.type === 'matrix') {
        flush();
        const r = Math.max(1, Math.min(400, resolveVal(b.rowsExpr, vars, 3, rng, getExprRange(b, 'rowsExpr'))));
        const c = Math.max(1, Math.min(400, resolveVal(b.colsExpr, vars, 4, rng, getExprRange(b, 'colsExpr'))));
        if (b.kind === 'char') {
          const cs = (b.chars && String(b.chars)) || '.#';
          for (let i = 0; i < r; i++) {
            let row = '';
            for (let j = 0; j < c; j++) row += cs[rng.int(0, cs.length - 1)];
            lines.push(row);
          }
        } else {
          for (let i = 0; i < r; i++) lines.push(Array.from({ length: c }, () => rng.int(b.min, b.max)).join(' '));
        }
      } else if (b.type === 'pairs') {
        flush();
        const cnt = Math.max(0, Math.min(200000, resolveVal(b.countExpr, vars, 4, rng, getExprRange(b, 'countExpr'))));
        const lo = Number(b.lo) || 1;
        const hi = Math.max(lo, resolveVal(b.hiExpr, vars, 10, rng, getExprRange(b, 'hiExpr')));
        for (let i = 0; i < cnt; i++) {
          let l = rng.int(lo, hi);
          let r = rng.int(lo, hi);
          if (b.ordered && l > r) [l, r] = [r, l];
          if (!b.allowEq && l === r && hi > lo) r = l < hi ? l + 1 : l - 1;
          lines.push(`${l} ${r}`);
        }
      } else if (b.type === 'queries') {
        flush();
        const cnt = Math.max(0, Math.min(200000, resolveVal(b.countExpr, vars, 5, rng, getExprRange(b, 'countExpr'))));
        const n = Math.max(1, resolveVal(b.nExpr, vars, 10, rng, getExprRange(b, 'nExpr')));
        const vm = Number(b.valMax) || 100;
        for (let i = 0; i < cnt; i++) {
          const t = rng.int(1, 2);
          if (b.kind === 'range_upd') {
            if (t === 1) {
              let l = rng.int(1, n), r = rng.int(1, n);
              if (l > r) [l, r] = [r, l];
              lines.push(`1 ${l} ${r}`);
            } else {
              lines.push(`2 ${rng.int(1, n)} ${rng.int(1, vm)}`);
            }
          } else {
            if (t === 1) lines.push(`1 ${rng.int(1, n)}`);
            else {
              let l = rng.int(1, n), r = rng.int(1, n);
              if (l > r) [l, r] = [r, l];
              lines.push(`2 ${l} ${r}`);
            }
          }
        }
      } else if (b.type === 'points') {
        flush();
        const cnt = Math.max(0, Math.min(100000, resolveVal(b.countExpr, vars, 5, rng, getExprRange(b, 'countExpr'))));
        const seen = new Set();
        let guard = 0;
        while (seen.size < cnt && guard < cnt * 15 + 100) {
          guard++;
          const x = rng.int(b.min, b.max);
          const y = rng.int(b.min, b.max);
          const k = `${x},${y}`;
          if (b.unique && seen.has(k)) continue;
          seen.add(k);
          lines.push(`${x} ${y}`);
        }
      } else if (b.type === 'tree') {
        flush();
        const n = Math.max(1, Math.min(100000, resolveVal(b.nExpr, vars, 5, rng, getExprRange(b, 'nExpr'))));
        genTreeEdges(n, b.style, b.weighted, b.wMin, b.wMax, b.oneIndexed, rng).forEach((e) => lines.push(e));
      } else if (b.type === 'graph') {
        flush();
        const n = Math.max(1, Math.min(50000, resolveVal(b.nExpr, vars, 5, rng, getExprRange(b, 'nExpr'))));
        const maxE = Math.max(n - 1, Math.floor((n * (n - 1)) / 2));
        const mRange = hasCustomExprRange(b, 'mExpr') ? getExprRange(b, 'mExpr') : [Math.max(1, n - 1), Math.min(maxE, n + 4)];
        const m = Math.max(0, Math.min(200000, resolveVal(b.mExpr, vars, Math.min(maxE, n + 2), rng, mRange)));
        genGraphEdges(n, m, b.directed, b.dag, b.weighted, b.wMin, b.wMax, b.connected, b.oneIndexed, rng).forEach((e) => lines.push(e));
      } else if (b.type === 'loop') {
        flush();
        const varMode = isLoopVarMode(b);
        const shouldPrint = loopShouldPrint(b);
        let t;
        if (varMode) {
          t = Math.max(0, Math.min(2000, Math.trunc(Number(resolveVal(b.countExpr, vars, 3, rng, getExprRange(b, 'countExpr'))) || 0)));
        } else {
          const hi = scaledMax(b.min, b.max, b.scale, testIdx, totalTests);
          t = Math.max(1, Math.min(2000, Math.trunc(testIdx === totalTests && b.scale ? hi : rng.int(b.min, hi))));
          if (b.name && b.name.trim()) vars[b.name.trim()] = t;
        }
        if (shouldPrint) lines.push(String(t));
        for (let k = 0; k < t; k++) {
          const subOut = runBlocks(b.children || [], rng, Object.assign({}, vars), testIdx, totalTests);
          if (subOut) lines.push(subOut);
        }
      }
    }
    flush();
    return lines.join('\n');
  }

  function runJsCodeGen(code, testIdx, totalTests, seed) {
    const r = makeRng(seed + testIdx * 7919);
    const rngFn = (l, h) => r.int(l, h);
    const argv = ['gen.js', String(testIdx), String(totalTests), String(seed)];
    const argc = argv.length;
    const fn = new Function('testIdx', 'totalTests', 'rng', 'rngFloat', 'randArr', 'randPerm', 'randStr', 'randTree', 'randGraph', 'argc', 'argv', 'seed', 'rand', 'randint', code);
    const res = fn(
      testIdx, totalTests,
      rngFn,
      (l, h, d) => r.flt(l, h, d),
      (n, l, h) => Array.from({ length: Math.max(0, n) }, () => r.int(l, h)),
      (n) => r.shuffle(Array.from({ length: Math.max(0, n) }, (_, i) => i + 1)),
      (n, cs = 'abcdefghijklmnopqrstuvwxyz') => Array.from({ length: Math.max(0, n) }, () => cs[r.int(0, cs.length - 1)]).join(''),
      (n) => genTreeEdges(n, 'random', false, 1, 1, true, r).join('\n'),
      (n, m, conn = true) => genGraphEdges(n, m, false, false, false, 1, 1, conn, true, r).join('\n'),
      argc, argv, seed, rngFn, rngFn,
    );
    return String(res == null ? '' : res).trimEnd() + '\n';
  }

  function generateSingleInput(testIdx) {
    const seed = Number($('tgSeed').value) || 1000;
    const total = Math.max(1, Math.min(200, Number($('tgCount').value) || 20));
    const alloc = getTestAllocation(total)[testIdx - 1] || { testIdx, subIdx: -1, localIdx: testIdx, localTotal: total };
    const srcBlocks = alloc.subIdx >= 0 && state.subtasks[alloc.subIdx] ? state.subtasks[alloc.subIdx].blocks : state.blocks;
    const subJs = alloc.subIdx >= 0 && state.subtasks[alloc.subIdx] ? state.subtasks[alloc.subIdx].cgJsCode : undefined;
    const srcJs = subJs !== undefined ? subJs : state.cgJsCode;
    if (state.mode === 'codegen' && state.cgLang === 'js') return runJsCodeGen(srcJs, alloc.localIdx, alloc.localTotal, seed + testIdx * 31);
    if (!srcBlocks.length) return '';
    return runBlocks(srcBlocks, makeRng(seed + testIdx * 7919), {}, alloc.localIdx, alloc.localTotal).trimEnd() + '\n';
  }

  // ---------- Auto-Generated gen.py & gen.cpp ----------
  function buildPyFromBlocks(blocks, indent = '', defined = new Set()) {
    const out = [];
    let inline = [];
    const flush = () => { if (inline.length) { out.push(`${indent}print(${inline.join(', ')})`); inline = []; } };
    for (const b of blocks) {
      if (b.type === 'int') {
        const nm = (b.name || '_v').replace(/[^a-zA-Z0-9_]/g, '') || '_v';
        defined.add(nm);
        out.push(`${indent}${nm} = random.randint(${b.min}, ${b.max})`);
        inline.push(nm);
        if (!b.sameLine) flush();
      } else if (b.type === 'float') {
        const nm = (b.name || '_x').replace(/[^a-zA-Z0-9_]/g, '') || '_x';
        defined.add(nm);
        out.push(`${indent}${nm} = f"{random.uniform(${b.min}, ${b.max}):.${Math.max(0, Number(b.decimals) || 2)}f}"`);
        inline.push(nm);
        if (!b.sameLine) flush();
      } else if (b.type === 'array') {
        flush();
        const [aLo, aHi] = getExprRange(b, 'lenExpr');
        const len = pyExprFor(b.lenExpr, defined, aLo, aHi);
        if (b.mode === 'perm') out.push(`${indent}_n = ${len}; _a = list(range(1, _n + 1)); random.shuffle(_a)`);
        else if (b.mode === 'unique') out.push(`${indent}_n = ${len}; _a = random.sample(range(${b.min}, ${b.max} + 1), min(_n, max(1, ${b.max} - ${b.min} + 1)))`);
        else {
          out.push(`${indent}_a = [random.randint(${b.min}, ${b.max}) for _ in range(max(0, ${len}))]`);
          if (b.mode === 'asc') out.push(`${indent}_a.sort()`);
          else if (b.mode === 'desc') out.push(`${indent}_a.sort(reverse=True)`);
        }
        out.push(b.perLine ? `${indent}for _x in _a: print(_x)` : `${indent}print(*_a)`);
      } else if (b.type === 'perm') {
        flush();
        const off = b.oneIndexed ? 1 : 0;
        const [pLo, pHi] = getExprRange(b, 'lenExpr');
        const len = pyExprFor(b.lenExpr, defined, pLo, pHi);
        out.push(`${indent}_a = list(range(${off}, (${len}) + ${off})); random.shuffle(_a)`);
        out.push(b.perLine ? `${indent}for _x in _a: print(_x)` : `${indent}print(*_a)`);
      } else if (b.type === 'string') {
        flush();
        const cs = getCharset(b.charset, b.customChars);
        const [sLo, sHi] = getExprRange(b, 'lenExpr');
        const len = pyExprFor(b.lenExpr, defined, sLo, sHi);
        if (b.style === 'palin') {
          out.push(`${indent}_l = max(1, ${len}); _h = [random.choice(${JSON.stringify(cs)}) for _ in range((_l + 1) // 2)]`);
          out.push(`${indent}print("".join(_h + _h[:_l // 2][::-1]))`);
        } else {
          out.push(`${indent}print("".join(random.choice(${JSON.stringify(cs)}) for _ in range(max(0, ${len}))))`);
        }
      } else if (b.type === 'matrix') {
        flush();
        const [rLo, rHi] = getExprRange(b, 'rowsExpr');
        const [cLo, cHi] = getExprRange(b, 'colsExpr');
        const rE = pyExprFor(b.rowsExpr, defined, rLo, rHi);
        const cE = pyExprFor(b.colsExpr, defined, cLo, cHi);
        out.push(`${indent}_rr, _cc = max(1, ${rE}), max(1, ${cE})`);
        if (b.kind === 'char') out.push(`${indent}for _ in range(_rr): print("".join(random.choice(${JSON.stringify(b.chars || '.#')}) for _ in range(_cc)))`);
        else out.push(`${indent}for _ in range(_rr): print(*[random.randint(${b.min}, ${b.max}) for _ in range(_cc)])`);
      } else if (b.type === 'pairs') {
        flush();
        const [pcLo, pcHi] = getExprRange(b, 'countExpr');
        const [phLo, phHi] = getExprRange(b, 'hiExpr');
        const cntE = pyExprFor(b.countExpr, defined, pcLo, pcHi);
        const hiE = pyExprFor(b.hiExpr, defined, phLo, phHi);
        out.push(`${indent}_hi = max(${b.lo}, ${hiE})`);
        out.push(`${indent}for _ in range(max(0, ${cntE})):`);
        out.push(`${indent}    _l, _r = random.randint(${b.lo}, _hi), random.randint(${b.lo}, _hi)`);
        if (b.ordered) out.push(`${indent}    if _l > _r: _l, _r = _r, _l`);
        out.push(`${indent}    print(_l, _r)`);
      } else if (b.type === 'queries') {
        flush();
        const [qcLo, qcHi] = getExprRange(b, 'countExpr');
        const [qnLo, qnHi] = getExprRange(b, 'nExpr');
        const cntE = pyExprFor(b.countExpr, defined, qcLo, qcHi);
        const nE = pyExprFor(b.nExpr, defined, qnLo, qnHi);
        out.push(`${indent}_qn = max(1, ${nE})`);
        out.push(`${indent}for _ in range(max(0, ${cntE})):`);
        out.push(`${indent}    _qt = random.randint(1, 2)`);
        if (b.kind === 'range_upd') {
          out.push(`${indent}    if _qt == 1: _l, _r = sorted((random.randint(1, _qn), random.randint(1, _qn))); print(1, _l, _r)`);
          out.push(`${indent}    else: print(2, random.randint(1, _qn), random.randint(1, ${b.valMax}))`);
        } else {
          out.push(`${indent}    if _qt == 1: print(1, random.randint(1, _qn))`);
          out.push(`${indent}    else: _l, _r = sorted((random.randint(1, _qn), random.randint(1, _qn))); print(2, _l, _r)`);
        }
      } else if (b.type === 'points') {
        flush();
        const [ptLo, ptHi] = getExprRange(b, 'countExpr');
        const cntE = pyExprFor(b.countExpr, defined, ptLo, ptHi);
        out.push(`${indent}_pcnt = ${cntE}; _pts = set()`);
        out.push(`${indent}while len(_pts) < _pcnt: _pts.add((random.randint(${b.min}, ${b.max}), random.randint(${b.min}, ${b.max})))`);
        out.push(`${indent}for _x, _y in _pts: print(_x, _y)`);
      } else if (b.type === 'tree') {
        flush();
        const off = b.oneIndexed ? 0 : 1;
        const [tLo, tHi] = getExprRange(b, 'nExpr');
        const nE = pyExprFor(b.nExpr, defined, tLo, tHi);
        out.push(`${indent}_tn = max(1, ${nE})`);
        out.push(`${indent}_e = [(random.randint(1, _v - 1) - ${off}, _v - ${off}${b.weighted ? `, random.randint(${b.wMin}, ${b.wMax})` : ''}) for _v in range(2, _tn + 1)]`);
        out.push(`${indent}random.shuffle(_e)`);
        out.push(`${indent}for _x in _e: print(*_x)`);
      } else if (b.type === 'graph') {
        flush();
        const off = b.oneIndexed ? 0 : 1;
        const [gnLo, gnHi] = getExprRange(b, 'nExpr');
        const [gmLo, gmHi] = getExprRange(b, 'mExpr');
        const nE = pyExprFor(b.nExpr, defined, gnLo, gnHi);
        const mE = pyExprFor(b.mExpr, defined, gmLo, gmHi);
        out.push(`${indent}_gn = max(2, ${nE})`);
        out.push(`${indent}_p = list(range(1, _gn + 1)); random.shuffle(_p)`);
        out.push(`${indent}_seen, _e = set(), []`);
        out.push(`${indent}_tgt = min(${mE}, _gn * (_gn - 1) // ${b.directed && !b.dag ? 1 : 2})`);
        out.push(`${indent}while len(_e) < _tgt:`);
        if (b.dag) out.push(`${indent}    _i, _j = sorted(random.sample(range(_gn), 2)); _u, _v = _p[_i], _p[_j]`);
        else out.push(`${indent}    _u, _v = random.randint(1, _gn), random.randint(1, _gn)`);
        out.push(`${indent}    if _u == _v: continue`);
        out.push(`${indent}    _k = (_u, _v) if ${b.directed || b.dag ? 'True' : 'False'} else (min(_u, _v), max(_u, _v))`);
        out.push(`${indent}    if _k in _seen: continue`);
        out.push(`${indent}    _seen.add(_k); _e.append((_u - ${off}, _v - ${off}${b.weighted ? `, random.randint(${b.wMin}, ${b.wMax})` : ''}))`);
        out.push(`${indent}random.shuffle(_e)`);
        out.push(`${indent}for _x in _e: print(*_x)`);
      } else if (b.type === 'loop') {
        flush();
        const shouldPrint = loopShouldPrint(b);
        if (isLoopVarMode(b)) {
          const [lcLo, lcHi] = getExprRange(b, 'countExpr');
          const cntE = pyExprFor(b.countExpr, defined, lcLo, lcHi);
          out.push(`${indent}_lc = max(0, int(${cntE}))`);
          if (shouldPrint) out.push(`${indent}print(_lc)`);
          out.push(`${indent}for _case in range(_lc):`);
          out.push(buildPyFromBlocks(b.children || [], indent + '    ', new Set(defined)) || `${indent}    pass`);
        } else {
          const nm = (b.name || 't').replace(/[^a-zA-Z0-9_]/g, '') || 't';
          defined.add(nm);
          out.push(`${indent}${nm} = random.randint(${b.min}, ${b.max})`);
          if (shouldPrint) out.push(`${indent}print(${nm})`);
          out.push(`${indent}for _case in range(${nm}):`);
          out.push(buildPyFromBlocks(b.children || [], indent + '    ', new Set(defined)) || `${indent}    pass`);
        }
      }
    }
    flush();
    return out.join('\n');
  }

  function exportGenPy(blocksOverride) {
    const target = Array.isArray(blocksOverride) ? blocksOverride : state.blocks;
    return `import random, sys\nif len(sys.argv) > 1: random.seed(int(sys.argv[1]))\n\n${buildPyFromBlocks(target) || '# Thêm khối input!'}\n`;
  }

  function exportGenCpp(blocksOverride) {
    const target = Array.isArray(blocksOverride) ? blocksOverride : state.blocks;
    const seed = Number(($('tgSeed') || {}).value) || 1000;
    const body = buildCppFromBlocks(target, '    ', new Set());
    return `#include <bits/stdc++.h>
using namespace std;

mt19937_64 rng(${seed});
long long rnd(long long l, long long r) {
    if (l > r) swap(l, r);
    return uniform_int_distribution<long long>(l, r)(rng);
}
double rndf(double l, double r) {
    if (l > r) swap(l, r);
    return uniform_real_distribution<double>(l, r)(rng);
}

int main(int argc, char** argv) {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    if (argc > 1) rng.seed(stoull(argv[1]));
${body || '    // Thêm khối input!'}
    return 0;
}\n`;
  }

  function langExprFor(expr, definedSet, autoLo, autoHi, fnName) {
    const s = String(expr == null ? '' : expr).trim();
    if (!s || s.toLowerCase() === 'auto' || s === '?') return `${fnName}(${autoLo}, ${autoHi})`;
    const rm = s.match(/^(\d+)\s*(?:\.\.|~)\s*(\d+)$/) || s.match(/^rand\(\s*(\d+)\s*,\s*(\d+)\s*\)$/i);
    if (rm) return `${fnName}(${Math.min(+rm[1], +rm[2])}, ${Math.max(+rm[1], +rm[2])})`;
    if (/^-?\d+$/.test(s)) return s;
    if (hasUndefinedIdentifier(s, definedSet)) return `${fnName}(${autoLo}, ${autoHi})`;
    return s;
  }

  function buildCppFromBlocks(blocks, indent = '    ', defined = new Set()) {
    const out = [];
    let inline = [];
    const flush = () => {
      if (inline.length) {
        out.push(`${indent}cout << ${inline.join(' << " " << ')} << "\\n";`);
        inline = [];
      }
    };
    const rndE = (b, k) => {
      const [lo, hi] = getExprRange(b, k);
      return langExprFor(b[k], defined, lo, hi, 'rnd');
    };
    for (const b of blocks || []) {
      if (b.type === 'int') {
        const nm = (b.name || '_v').replace(/[^a-zA-Z0-9_]/g, '') || '_v';
        defined.add(nm);
        out.push(`${indent}long long ${nm} = rnd(${b.min}, ${b.max});`);
        inline.push(nm);
        if (!b.sameLine) flush();
      } else if (b.type === 'float') {
        const nm = (b.name || '_x').replace(/[^a-zA-Z0-9_]/g, '') || '_x';
        const dec = Math.max(0, Number(b.decimals) || 2);
        defined.add(nm);
        out.push(`${indent}double ${nm} = rndf(${b.min}, ${b.max});`);
        inline.push(`fixed << setprecision(${dec}) << ${nm}`);
        if (!b.sameLine) flush();
      } else if (b.type === 'array') {
        flush();
        const len = rndE(b, 'lenExpr');
        out.push(`${indent}{ long long _n = max(0LL, (long long)(${len})); vector<long long> _a;`);
        if (b.mode === 'perm') {
          out.push(`${indent}  _a.resize(_n); iota(_a.begin(), _a.end(), 1); shuffle(_a.begin(), _a.end(), rng);`);
        } else if (b.mode === 'unique') {
          out.push(`${indent}  set<long long> _s; long long _cap = min(_n, max(1LL, (long long)(${b.max}) - (long long)(${b.min}) + 1));`);
          out.push(`${indent}  while ((long long)_s.size() < _cap) _s.insert(rnd(${b.min}, ${b.max}));`);
          out.push(`${indent}  _a.assign(_s.begin(), _s.end()); shuffle(_a.begin(), _a.end(), rng);`);
        } else {
          out.push(`${indent}  _a.reserve(_n); for (long long _i = 0; _i < _n; _i++) _a.push_back(rnd(${b.min}, ${b.max}));`);
          if (b.mode === 'asc') out.push(`${indent}  sort(_a.begin(), _a.end());`);
          else if (b.mode === 'desc') out.push(`${indent}  sort(_a.rbegin(), _a.rend());`);
        }
        if (b.perLine) out.push(`${indent}  for (long long _x : _a) cout << _x << "\\n"; }`);
        else out.push(`${indent}  for (size_t _i = 0; _i < _a.size(); _i++) cout << _a[_i] << (_i + 1 == _a.size() ? "\\n" : " "); if (_a.empty()) cout << "\\n"; }`);
      } else if (b.type === 'perm') {
        flush();
        const off = b.oneIndexed ? 1 : 0;
        const len = rndE(b, 'lenExpr');
        out.push(`${indent}{ long long _n = max(0LL, (long long)(${len})); vector<long long> _a(_n); iota(_a.begin(), _a.end(), ${off}); shuffle(_a.begin(), _a.end(), rng);`);
        if (b.perLine) out.push(`${indent}  for (long long _x : _a) cout << _x << "\\n"; }`);
        else out.push(`${indent}  for (size_t _i = 0; _i < _a.size(); _i++) cout << _a[_i] << (_i + 1 == _a.size() ? "\\n" : " "); if (_a.empty()) cout << "\\n"; }`);
      } else if (b.type === 'string') {
        flush();
        const cs = JSON.stringify(getCharset(b.charset, b.customChars));
        const len = rndE(b, 'lenExpr');
        out.push(`${indent}{ string _cs = ${cs}; long long _l = max(0LL, (long long)(${len})); string _s(_l, ' ');`);
        if (b.style === 'palin') {
          out.push(`${indent}  for (long long _i = 0; _i < (_l + 1) / 2; _i++) { char _c = _cs[rnd(0, (long long)_cs.size() - 1)]; _s[_i] = _s[_l - 1 - _i] = _c; }`);
        } else {
          out.push(`${indent}  for (long long _i = 0; _i < _l; _i++) _s[_i] = _cs[rnd(0, (long long)_cs.size() - 1)];`);
        }
        out.push(`${indent}  cout << _s << "\\n"; }`);
      } else if (b.type === 'matrix') {
        flush();
        const rE = rndE(b, 'rowsExpr'), cE = rndE(b, 'colsExpr');
        out.push(`${indent}{ long long _rr = max(1LL, (long long)(${rE})), _cc = max(1LL, (long long)(${cE}));`);
        if (b.kind === 'char') {
          out.push(`${indent}  string _cs = ${JSON.stringify(b.chars || '.#')};`);
          out.push(`${indent}  for (long long _i = 0; _i < _rr; _i++) { for (long long _j = 0; _j < _cc; _j++) cout << _cs[rnd(0, (long long)_cs.size() - 1)]; cout << "\\n"; } }`);
        } else {
          out.push(`${indent}  for (long long _i = 0; _i < _rr; _i++) { for (long long _j = 0; _j < _cc; _j++) cout << rnd(${b.min}, ${b.max}) << (_j + 1 == _cc ? "\\n" : " "); } }`);
        }
      } else if (b.type === 'pairs') {
        flush();
        const cntE = rndE(b, 'countExpr'), hiE = rndE(b, 'hiExpr');
        out.push(`${indent}{ long long _cnt = max(0LL, (long long)(${cntE})), _hi = max((long long)(${b.lo}), (long long)(${hiE}));`);
        out.push(`${indent}  for (long long _i = 0; _i < _cnt; _i++) { long long _l = rnd(${b.lo}, _hi), _r = rnd(${b.lo}, _hi); ${b.ordered ? 'if (_l > _r) swap(_l, _r); ' : ''}cout << _l << " " << _r << "\\n"; } }`);
      } else if (b.type === 'queries') {
        flush();
        const cntE = rndE(b, 'countExpr'), nE = rndE(b, 'nExpr');
        out.push(`${indent}{ long long _cnt = max(0LL, (long long)(${cntE})), _qn = max(1LL, (long long)(${nE}));`);
        out.push(`${indent}  for (long long _i = 0; _i < _cnt; _i++) { int _qt = rnd(1, 2);`);
        if (b.kind === 'range_upd') {
          out.push(`${indent}    if (_qt == 1) { long long _l = rnd(1, _qn), _r = rnd(1, _qn); if (_l > _r) swap(_l, _r); cout << "1 " << _l << " " << _r << "\\n"; }`);
          out.push(`${indent}    else cout << "2 " << rnd(1, _qn) << " " << rnd(1, ${b.valMax}) << "\\n"; } }`);
        } else {
          out.push(`${indent}    if (_qt == 1) cout << "1 " << rnd(1, _qn) << "\\n";`);
          out.push(`${indent}    else { long long _l = rnd(1, _qn), _r = rnd(1, _qn); if (_l > _r) swap(_l, _r); cout << "2 " << _l << " " << _r << "\\n"; } } }`);
        }
      } else if (b.type === 'points') {
        flush();
        const cntE = rndE(b, 'countExpr');
        out.push(`${indent}{ long long _cnt = max(0LL, (long long)(${cntE})); set<pair<long long,long long>> _ps;`);
        out.push(`${indent}  while ((long long)_ps.size() < _cnt) _ps.insert({rnd(${b.min}, ${b.max}), rnd(${b.min}, ${b.max})});`);
        out.push(`${indent}  for (auto& _p : _ps) cout << _p.first << " " << _p.second << "\\n"; }`);
      } else if (b.type === 'tree') {
        flush();
        const off = b.oneIndexed ? 0 : 1;
        const nE = rndE(b, 'nExpr');
        out.push(`${indent}{ long long _tn = max(1LL, (long long)(${nE})); vector<tuple<long long,long long${b.weighted ? ',long long' : ''}>> _e;`);
        out.push(`${indent}  for (long long _v = 2; _v <= _tn; _v++) _e.emplace_back(rnd(1, _v - 1) - ${off}, _v - ${off}${b.weighted ? `, rnd(${b.wMin}, ${b.wMax})` : ''});`);
        out.push(`${indent}  shuffle(_e.begin(), _e.end(), rng);`);
        out.push(`${indent}  for (auto& _x : _e) cout << get<0>(_x) << " " << get<1>(_x)${b.weighted ? ' << " " << get<2>(_x)' : ''} << "\\n"; }`);
      } else if (b.type === 'graph') {
        flush();
        const off = b.oneIndexed ? 0 : 1;
        const nE = rndE(b, 'nExpr'), mE = rndE(b, 'mExpr');
        out.push(`${indent}{ long long _gn = max(2LL, (long long)(${nE})), _tgt = min((long long)(${mE}), _gn * (_gn - 1) / ${b.directed && !b.dag ? 1 : 2});`);
        out.push(`${indent}  vector<long long> _p(_gn); iota(_p.begin(), _p.end(), 1); shuffle(_p.begin(), _p.end(), rng);`);
        out.push(`${indent}  set<pair<long long,long long>> _seen; vector<tuple<long long,long long${b.weighted ? ',long long' : ''}>> _e;`);
        out.push(`${indent}  while ((long long)_e.size() < _tgt) {`);
        if (b.dag) out.push(`${indent}    long long _i = rnd(0, _gn - 1), _j = rnd(0, _gn - 1); if (_i == _j) continue; if (_i > _j) swap(_i, _j); long long _u = _p[_i], _v = _p[_j];`);
        else out.push(`${indent}    long long _u = rnd(1, _gn), _v = rnd(1, _gn); if (_u == _v) continue;`);
        out.push(`${indent}    pair<long long,long long> _k = ${b.directed || b.dag ? '{_u, _v}' : '{min(_u, _v), max(_u, _v)}'}; if (_seen.count(_k)) continue;`);
        out.push(`${indent}    _seen.insert(_k); _e.emplace_back(_u - ${off}, _v - ${off}${b.weighted ? `, rnd(${b.wMin}, ${b.wMax})` : ''}); }`);
        out.push(`${indent}  shuffle(_e.begin(), _e.end(), rng);`);
        out.push(`${indent}  for (auto& _x : _e) cout << get<0>(_x) << " " << get<1>(_x)${b.weighted ? ' << " " << get<2>(_x)' : ''} << "\\n"; }`);
      } else if (b.type === 'loop') {
        flush();
        const shouldPrint = loopShouldPrint(b);
        if (isLoopVarMode(b)) {
          const cntE = rndE(b, 'countExpr');
          out.push(`${indent}{ long long _lc = max(0LL, (long long)(${cntE}));`);
          if (shouldPrint) out.push(`${indent}  cout << _lc << "\\n";`);
          out.push(`${indent}  for (long long _case = 0; _case < _lc; _case++) {`);
          out.push(buildCppFromBlocks(b.children || [], indent + '    ', new Set(defined)));
          out.push(`${indent}  } }`);
        } else {
          const nm = (b.name || 't').replace(/[^a-zA-Z0-9_]/g, '') || 't';
          defined.add(nm);
          out.push(`${indent}long long ${nm} = rnd(${b.min}, ${b.max});`);
          if (shouldPrint) out.push(`${indent}cout << ${nm} << "\\n";`);
          out.push(`${indent}for (long long _case = 0; _case < ${nm}; _case++) {`);
          out.push(buildCppFromBlocks(b.children || [], indent + '    ', new Set(defined)));
          out.push(`${indent}}`);
        }
      }
    }
    flush();
    return out.join('\n');
  }

  function buildJsFromBlocks(blocks, indent = '', defined = new Set()) {
    const out = [];
    let inline = [];
    const flush = () => {
      if (inline.length) {
        out.push(`${indent}_out.push([${inline.join(', ')}].join(" "));`);
        inline = [];
      }
    };
    const rndE = (b, k) => {
      const [lo, hi] = getExprRange(b, k);
      return langExprFor(b[k], defined, lo, hi, 'rng');
    };
    for (const b of blocks || []) {
      if (b.type === 'int') {
        const nm = (b.name || '_v').replace(/[^a-zA-Z0-9_]/g, '') || '_v';
        defined.add(nm);
        out.push(`${indent}const ${nm} = rng(${b.min}, ${b.max});`);
        inline.push(nm);
        if (!b.sameLine) flush();
      } else if (b.type === 'float') {
        const nm = (b.name || '_x').replace(/[^a-zA-Z0-9_]/g, '') || '_x';
        const dec = Math.max(0, Number(b.decimals) || 2);
        defined.add(nm);
        out.push(`${indent}const ${nm} = rngFloat(${b.min}, ${b.max}, ${dec});`);
        inline.push(nm);
        if (!b.sameLine) flush();
      } else if (b.type === 'array') {
        flush();
        const len = rndE(b, 'lenExpr');
        if (b.mode === 'perm') out.push(`${indent}{ const _a = randPerm(Math.max(0, ${len}));`);
        else {
          out.push(`${indent}{ const _a = randArr(Math.max(0, ${len}), ${b.min}, ${b.max});`);
          if (b.mode === 'asc') out.push(`${indent}  _a.sort((x, y) => x - y);`);
          else if (b.mode === 'desc') out.push(`${indent}  _a.sort((x, y) => y - x);`);
        }
        out.push(b.perLine ? `${indent}  _a.forEach((x) => _out.push(String(x))); }` : `${indent}  _out.push(_a.join(" ")); }`);
      } else if (b.type === 'perm') {
        flush();
        const off = b.oneIndexed ? 1 : 0;
        const len = rndE(b, 'lenExpr');
        out.push(`${indent}{ const _a = randPerm(Math.max(0, ${len})).map((x) => x - 1 + ${off});`);
        out.push(b.perLine ? `${indent}  _a.forEach((x) => _out.push(String(x))); }` : `${indent}  _out.push(_a.join(" ")); }`);
      } else if (b.type === 'string') {
        flush();
        const cs = JSON.stringify(getCharset(b.charset, b.customChars));
        const len = rndE(b, 'lenExpr');
        if (b.style === 'palin') {
          out.push(`${indent}{ const _l = Math.max(1, ${len}), _h = randStr(Math.ceil(_l / 2), ${cs}); _out.push(_h + _h.slice(0, Math.floor(_l / 2)).split("").reverse().join("")); }`);
        } else {
          out.push(`${indent}_out.push(randStr(Math.max(0, ${len}), ${cs}));`);
        }
      } else if (b.type === 'matrix') {
        flush();
        const rE = rndE(b, 'rowsExpr'), cE = rndE(b, 'colsExpr');
        out.push(`${indent}{ const _rr = Math.max(1, ${rE}), _cc = Math.max(1, ${cE});`);
        if (b.kind === 'char') out.push(`${indent}  for (let _i = 0; _i < _rr; _i++) _out.push(randStr(_cc, ${JSON.stringify(b.chars || '.#')})); }`);
        else out.push(`${indent}  for (let _i = 0; _i < _rr; _i++) _out.push(randArr(_cc, ${b.min}, ${b.max}).join(" ")); }`);
      } else if (b.type === 'pairs') {
        flush();
        const cntE = rndE(b, 'countExpr'), hiE = rndE(b, 'hiExpr');
        out.push(`${indent}{ const _cnt = Math.max(0, ${cntE}), _hi = Math.max(${b.lo}, ${hiE});`);
        out.push(`${indent}  for (let _i = 0; _i < _cnt; _i++) { let _l = rng(${b.lo}, _hi), _r = rng(${b.lo}, _hi); ${b.ordered ? 'if (_l > _r) [_l, _r] = [_r, _l]; ' : ''}_out.push(_l + " " + _r); } }`);
      } else if (b.type === 'queries') {
        flush();
        const cntE = rndE(b, 'countExpr'), nE = rndE(b, 'nExpr');
        out.push(`${indent}{ const _cnt = Math.max(0, ${cntE}), _qn = Math.max(1, ${nE});`);
        out.push(`${indent}  for (let _i = 0; _i < _cnt; _i++) { const _qt = rng(1, 2);`);
        if (b.kind === 'range_upd') {
          out.push(`${indent}    if (_qt === 1) { let _l = rng(1, _qn), _r = rng(1, _qn); if (_l > _r) [_l, _r] = [_r, _l]; _out.push("1 " + _l + " " + _r); }`);
          out.push(`${indent}    else _out.push("2 " + rng(1, _qn) + " " + rng(1, ${b.valMax})); } }`);
        } else {
          out.push(`${indent}    if (_qt === 1) _out.push("1 " + rng(1, _qn));`);
          out.push(`${indent}    else { let _l = rng(1, _qn), _r = rng(1, _qn); if (_l > _r) [_l, _r] = [_r, _l]; _out.push("2 " + _l + " " + _r); } } }`);
        }
      } else if (b.type === 'points') {
        flush();
        const cntE = rndE(b, 'countExpr');
        out.push(`${indent}{ const _cnt = Math.max(0, ${cntE}), _s = new Set(); while (_s.size < _cnt) _s.add(rng(${b.min}, ${b.max}) + " " + rng(${b.min}, ${b.max})); _s.forEach((p) => _out.push(p)); }`);
      } else if (b.type === 'tree') {
        flush();
        const nE = rndE(b, 'nExpr');
        out.push(`${indent}_out.push(...randTree(Math.max(1, ${nE})).map(([u, v]) => ${b.oneIndexed ? 'u + " " + v' : '(u - 1) + " " + (v - 1)'}${b.weighted ? ` + " " + rng(${b.wMin}, ${b.wMax})` : ''}));`);
      } else if (b.type === 'graph') {
        flush();
        const nE = rndE(b, 'nExpr'), mE = rndE(b, 'mExpr');
        out.push(`${indent}_out.push(...randGraph(Math.max(2, ${nE}), Math.max(0, ${mE}), true).map(([u, v]) => ${b.oneIndexed ? 'u + " " + v' : '(u - 1) + " " + (v - 1)'}${b.weighted ? ` + " " + rng(${b.wMin}, ${b.wMax})` : ''}));`);
      } else if (b.type === 'loop') {
        flush();
        const shouldPrint = loopShouldPrint(b);
        if (isLoopVarMode(b)) {
          const cntE = rndE(b, 'countExpr');
          out.push(`${indent}{ const _lc = Math.max(0, Math.trunc(${cntE}));`);
          if (shouldPrint) out.push(`${indent}  _out.push(String(_lc));`);
          out.push(`${indent}  for (let _case = 0; _case < _lc; _case++) {`);
          out.push(buildJsFromBlocks(b.children || [], indent + '    ', new Set(defined)));
          out.push(`${indent}  } }`);
        } else {
          const nm = (b.name || 't').replace(/[^a-zA-Z0-9_]/g, '') || 't';
          defined.add(nm);
          out.push(`${indent}const ${nm} = rng(${b.min}, ${b.max});`);
          if (shouldPrint) out.push(`${indent}_out.push(String(${nm}));`);
          out.push(`${indent}for (let _case = 0; _case < ${nm}; _case++) {`);
          out.push(buildJsFromBlocks(b.children || [], indent + '  ', new Set(defined)));
          out.push(`${indent}}`);
        }
      }
    }
    flush();
    return out.join('\n');
  }

  function exportGenJs(blocksOverride) {
    const target = Array.isArray(blocksOverride) ? blocksOverride : state.blocks;
    const body = buildJsFromBlocks(target, '  ', new Set());
    return `// Generator JS (chạy trực tiếp trong Sinh Test Studio)\nconst _out = [];\n${body || '  // Thêm khối input!'}\nreturn _out.join("\\n");\n`;
  }

  // ---------- Auto-convert & Collect Full Source Bundle (gen.py/cpp/js + solve.cpp/py/js) ----------
  const normCodeEq = (a, b) => String(a || '').replace(/\s+/g, ' ').trim() === String(b || '').replace(/\s+/g, ' ').trim();

  async function requestAiConvert(code, fromLang, toLangs, role) {
    const r = await fetch(`${apiBase}/api/ai-convert-code`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ code, fromLang, toLangs, role }),
    });
    const d = await r.json().catch(() => ({}));
    if (!r.ok || !d.ok) throw new Error(d.error || `HTTP ${r.status}`);
    return d.files || {};
  }

  async function fillThreeLangs({ existing, primaryLang, role, label, setP, notes }) {
    const allLangs = ['py', 'cpp', 'js'];
    const result = {};
    allLangs.forEach((l) => {
      if (existing[l] && String(existing[l]).trim()) result[l] = String(existing[l]);
    });
    const missing = allLangs.filter((l) => !result[l]);
    if (missing.length && result[primaryLang]) {
      if (!navigator.onLine) {
        notes.push(`${label} (${missing.map((m) => '.' + m).join(', ')}): đang Offline nên bỏ qua tự chuyển đổi AI (vẫn đóng gói đầy đủ file hiện có & bộ test!).`);
        return result;
      }
      setP(87, `Đang tự chuyển ${label}.${primaryLang} → ${missing.map((m) => `.${m}`).join(', ')}…`);
      try {
        const converted = await requestAiConvert(result[primaryLang], primaryLang, missing, role);
        missing.forEach((m) => {
          if (converted[m] && converted[m].trim()) result[m] = converted[m];
          else notes.push(`${label}.${m}: AI chưa trả về mã nguồn hợp lệ.`);
        });
      } catch (err) {
        notes.push(`${label} (${missing.map((m) => '.' + m).join(', ')}): không tự động chuyển đổi được (${err.message || err}).`);
      }
    }
    return result;
  }

  async function collectSourceFilesForZip(setP) {
    const extra = [];
    const notes = [];
    const ensureTrailing = (s) => (String(s || '').endsWith('\n') ? String(s) : String(s || '') + '\n');

    // 1. Generator files (source/gen.py, gen.cpp, gen.js + subtask subfolders if multi-subtask)
    const buildGenSet = async (subObj, prefix, label) => {
      const blocks = subObj ? subObj.blocks || [] : state.blocks || [];
      const customPy = subObj ? (subObj.cgPyCustom && subObj.cgPyCode) : (state.cgPyCustom && state.cgPyCode);
      const customCpp = subObj ? (subObj.cgCppCustom && subObj.cgCppCode) : (state.cgCppCustom && state.cgCppCode);
      const jsText = subObj ? subObj.cgJsCode : state.cgJsCode;
      const customJs = Boolean(jsText && jsText.trim() && !normCodeEq(jsText, DEFAULT_JS_GEN));

      let genFiles = {};
      if (state.mode !== 'codegen' || (!customPy && !customCpp && !customJs)) {
        // Pure blocks mode: generate all 3 deterministically offline (100% consistent!)
        genFiles = {
          py: exportGenPy(blocks),
          cpp: exportGenCpp(blocks),
          js: exportGenJs(blocks),
        };
      } else {
        const existing = {
          py: customPy ? (subObj ? subObj.cgPyCode : state.cgPyCode) : '',
          cpp: customCpp ? (subObj ? subObj.cgCppCode : state.cgCppCode) : '',
          js: customJs ? jsText : '',
        };
        const primary = existing[state.cgLang] ? state.cgLang : (existing.py ? 'py' : existing.cpp ? 'cpp' : 'js');
        genFiles = await fillThreeLangs({ existing, primaryLang: primary, role: 'gen', label, setP, notes });
      }
      ['py', 'cpp', 'js'].forEach((l) => {
        if (genFiles[l] && genFiles[l].trim()) {
          extra.push({ path: `${prefix}gen.${l}`, content: ensureTrailing(genFiles[l]) });
        }
      });
    };

    if (state.useSubtasks && state.subtasks.length > 1) {
      syncBlocksToActiveSub();
      await buildGenSet(state.subtasks[0], 'source/', 'gen');
      for (let i = 0; i < state.subtasks.length; i++) {
        await buildGenSet(state.subtasks[i], `source/sub${i + 1}/`, `sub${i + 1}/gen`);
      }
    } else {
      await buildGenSet(null, 'source/', 'gen');
    }

    // 2. Solution files (source/solve.cpp, solve.py, solve.js)
    const solRaw = {
      cpp: String(state.solCppCode || '').trim(),
      py: String(state.solPyCode || '').trim(),
      js: String(state.solJsCode || '').trim(),
    };
    const isSolCustom = {
      cpp: Boolean(solRaw.cpp) && !normCodeEq(solRaw.cpp, DEFAULT_CPP_SOL),
      py: Boolean(solRaw.py) && !normCodeEq(solRaw.py, DEFAULT_PY_SOL),
      js: Boolean(solRaw.js) && !normCodeEq(solRaw.js, DEFAULT_JS_SOL),
    };
    const anySolCustom = isSolCustom.cpp || isSolCustom.py || isSolCustom.js;
    const includeSol = state.solMode !== 'none' || anySolCustom;

    if (includeSol) {
      let solFiles = {};
      if (!anySolCustom) {
        // All untouched default sum-of-array templates are already exact equivalents
        solFiles = { cpp: solRaw.cpp, py: solRaw.py, js: solRaw.js };
      } else {
        const primary = isSolCustom[state.solMode]
          ? state.solMode
          : (isSolCustom.cpp ? 'cpp' : isSolCustom.py ? 'py' : 'js');
        const existing = {
          cpp: isSolCustom.cpp ? solRaw.cpp : '',
          py: isSolCustom.py ? solRaw.py : '',
          js: isSolCustom.js ? solRaw.js : '',
        };
        solFiles = await fillThreeLangs({ existing, primaryLang: primary, role: 'solve', label: 'solve', setP, notes });
      }
      ['cpp', 'py', 'js'].forEach((l) => {
        if (solFiles[l] && solFiles[l].trim()) {
          extra.push({ path: `source/solve.${l}`, content: ensureTrailing(solFiles[l]) });
        }
      });
    }

    // 3. Checker files (source/checker.cpp, checker.py, checker.js) — auto-AI if enabled & empty!
    if (window.PokeChecker) {
      const chkState = window.PokeChecker.loadState();
      if (chkState.enabled) {
        try {
          const chkRes = await window.PokeChecker.ensureCheckerFiles({
            apiBase,
            problemCode: ($('tgCode') || {}).value || 'PROB',
            problemCtx: { solutionCode: solRaw[state.solMode] || solRaw.cpp || solRaw.py || solRaw.js || '' },
          }, (msg) => setP(89, msg));
          ['cpp', 'py', 'js'].forEach((l) => {
            if (chkRes.code[l] && chkRes.code[l].trim()) {
              extra.push({ path: `source/checker.${l}`, content: ensureTrailing(chkRes.code[l]) });
            }
          });
        } catch (err) {
          notes.push(`checker: không tự sinh được (${err.message || err}).`);
        }
      }
    }

    if (notes.length) {
      extra.push({
        path: 'source/CONVERT_NOTE.txt',
        content: [
          'LƯU Ý CHUYỂN ĐỔI MÃ NGUỒN TỰ ĐỘNG:',
          ...notes.map((n) => `- ${n}`),
          '',
          'Mẹo: Khi máy chủ có cấu hình GEMINI_API_KEY và đang Online, PokéLab Studio sẽ tự động dịch đủ bộ .cpp / .py / .js.',
        ].join('\n') + '\n',
      });
    }
    return extra;
  }
  window.__tgCollectSourceFiles = (onProg) => collectSourceFilesForZip(typeof onProg === 'function' ? (_p, t) => onProg(t) : () => {});

  // ---------- Test Engine API ----------
  async function stPost(action, body) {
    const r = await fetch(`${apiBase}/api/sinhtest/${action}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Session': SID },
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
  }

  function applyServerHealth(st) {
    const pill = $('tgSrvPill'), txt = $('tgSrvTxt');
    state.serverOnline = Boolean(st && st.ready);
    state.cppSupported = Boolean(st && st.cppSupported);
    if (pill && txt) {
      pill.className = state.serverOnline ? 'tg-srv-pill ok' : 'tg-srv-pill err';
      txt.textContent = state.serverOnline ? (state.cppSupported ? 'g++ Sẵn sàng' : 'Python Sẵn sàng') : 'Offline · JS/INP';
    }
  }

  async function checkServerStatus() {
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
  window.addEventListener('online', () => checkServerStatus());

  window.addEventListener('render-status-update', (e) => {
    const st = e.detail && e.detail.data && e.detail.data.sinhtest;
    if (st) applyServerHealth(st);
    else if (e.detail && e.detail.ok === false) applyServerHealth(null);
  });

  // ---------- JS Worker & Pure-JS ZIP ----------
  function runJsSolution(code, inputs, timeLimitSec, onProgress) {
    const src = `self.onmessage=function(e){try{const f=new Function(e.data.code+'\\nreturn typeof solve==="function"?solve:null;')();if(!f){self.postMessage({ok:false,error:'Cần hàm solve(input)'});return;}const o=[];for(let i=0;i<e.data.inputs.length;i++){o.push(String(f(e.data.inputs[i])??'').trimEnd()+'\\n');self.postMessage({type:'prog',done:i+1,total:e.data.inputs.length});}self.postMessage({ok:true,outputs:o});}catch(err){self.postMessage({ok:false,error:err.message||String(err)});}};`;
    const url = URL.createObjectURL(new Blob([src], { type: 'application/javascript' }));
    return new Promise((resolve, reject) => {
      const w = new Worker(url);
      let t = null;
      const done = () => { clearTimeout(t); w.terminate(); URL.revokeObjectURL(url); };
      const arm = () => { clearTimeout(t); t = setTimeout(() => { done(); reject(new Error(`TLE (${timeLimitSec}s)`)); }, Math.max(1000, timeLimitSec * 1000)); };
      w.onmessage = (ev) => {
        if (ev.data.type === 'prog') { arm(); if (onProgress) onProgress(ev.data.done, ev.data.total); }
        else if (ev.data.ok) { done(); resolve(ev.data.outputs); }
        else { done(); reject(new Error(ev.data.error)); }
      };
      w.onerror = (err) => { done(); reject(new Error(err.message || 'Worker error')); };
      arm();
      w.postMessage({ code, inputs });
    });
  }

  const CRC_T = (() => { const t = new Uint32Array(256); for (let i = 0; i < 256; i++) { let c = i; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[i] = c >>> 0; } return t; })();
  const crc32 = (b) => { let c = 0xffffffff; for (let i = 0; i < b.length; i++) c = CRC_T[(c ^ b[i]) & 0xff] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
  function buildZipBlob(files) {
    const enc = new TextEncoder(), parts = [], cd = []; let off = 0;
    for (const f of files) {
      const nm = enc.encode(f.path), d = typeof f.content === 'string' ? enc.encode(f.content) : f.content, crc = crc32(d);
      const l = new DataView(new ArrayBuffer(30));
      l.setUint32(0, 0x04034b50, true); l.setUint16(4, 20, true); l.setUint16(6, 0x0800, true);
      l.setUint32(14, crc, true); l.setUint32(18, d.length, true); l.setUint32(22, d.length, true); l.setUint16(26, nm.length, true);
      parts.push(new Uint8Array(l.buffer), nm, d);
      const c = new DataView(new ArrayBuffer(46));
      c.setUint32(0, 0x02014b50, true); c.setUint16(4, 20, true); c.setUint16(6, 20, true); c.setUint16(8, 0x0800, true);
      c.setUint32(16, crc, true); c.setUint32(20, d.length, true); c.setUint32(24, d.length, true); c.setUint16(28, nm.length, true); c.setUint32(42, off, true);
      cd.push(new Uint8Array(c.buffer), nm);
      off += 30 + nm.length + d.length;
    }
    const sz = cd.reduce((s, a) => s + a.length, 0), e = new DataView(new ArrayBuffer(22));
    e.setUint32(0, 0x06054b50, true); e.setUint16(8, files.length, true); e.setUint16(10, files.length, true); e.setUint32(12, sz, true); e.setUint32(16, off, true);
    return new Blob([...parts, ...cd, new Uint8Array(e.buffer)], { type: 'application/zip' });
  }

  // ---------- Tree Helpers ----------
  function getRef(path) {
    const p = path.split('.').map(Number);
    if (p.length === 1) return { list: state.blocks, idx: p[0] };
    let list = state.blocks;
    for (let i = 0; i < p.length - 1; i++) {
      const node = list[p[i]];
      if (!node || !Array.isArray(node.children)) return { list: [], idx: -1 };
      list = node.children;
    }
    return { list, idx: p[p.length - 1] };
  }
  const isDescOrSelf = (src, dst) => dst === src || dst.startsWith(src + '.');
  function moveBlockTo(srcPath, targetList, targetIdx) {
    const src = getRef(srcPath);
    if (!src.list || src.idx < 0) return;
    const item = src.list[src.idx];
    src.list.splice(src.idx, 1);
    targetList.splice(src.list === targetList && src.idx < targetIdx ? Math.max(0, targetIdx - 1) : targetIdx, 0, item);
  }
  function countBlocks(list) {
    return list.reduce((s, b) => s + 1 + (b.type === 'loop' && b.children ? countBlocks(b.children) : 0), 0);
  }
  function collectVars(list, out = []) {
    for (const b of list) {
      if ((b.type === 'int' || b.type === 'float' || (b.type === 'loop' && !isLoopVarMode(b))) && b.name && !out.includes(b.name.trim())) out.push(b.name.trim());
      if (b.type === 'loop' && b.children) collectVars(b.children, out);
    }
    return out;
  }

  // ---------- Compact 1-Line Collapsible Block Renderer ----------
  function renderDrawer(b, path, definedSet) {
    const inp = (k, lbl, w = 64, t = 'text', ph = '', tip = '') => `<label class="tg-bf"${tip ? ` title="${esc(tip)}"` : ''}><span>${lbl}</span><input type="${t}" style="width:${w}px" data-path="${path}" data-k="${k}" value="${esc(b[k])}"${ph ? ` placeholder="${esc(ph)}"` : ''}${tip ? ` title="${esc(tip)}"` : ''}></label>`;
    const EXPR_TIP = 'Nhập tên biến (n, n-1), số cố định (10), khoảng (3..10), hoặc bấm nút xúc xắc để bật ngẫu nhiên [từ..đến].';
    const exprInp = (k, lbl, w = 54) => {
      const isRand = isExprRandom(b[k]);
      const isMiss = isExprMissingVar(b[k], definedSet);
      const [rLo, rHi] = getExprRange(b, k);
      const showRng = isRand || isMiss;
      const rngBox = showRng
        ? `<div class="tg-expr-rng${isMiss ? ' fallback' : ''}" title="${isMiss ? `Chưa có biến '${esc(b[k])}' phía trên — sẽ sinh ngẫu nhiên trong khoảng này` : 'Khoảng ngẫu nhiên từ … đến …'}">
             <span>${isMiss ? 'auto' : 'từ'}</span>
             <input type="number" min="0" data-path="${path}" data-rng-k="${k}" data-rng-side="lo" value="${rLo}" aria-label="${lbl} từ">
             <span>đến</span>
             <input type="number" min="0" data-path="${path}" data-rng-k="${k}" data-rng-side="hi" value="${rHi}" aria-label="${lbl} đến">
           </div>`
        : '';
      return `<div class="tg-expr-grp">
        <label class="tg-bf" title="${esc(EXPR_TIP)}"><span>${lbl}</span>
          <div class="tg-expr-box">
            ${isRand ? '' : `<input type="text" style="width:${w}px" data-path="${path}" data-k="${k}" value="${esc(b[k])}" placeholder="n / 10" title="${esc(EXPR_TIP)}">`}
            <button type="button" class="tg-dice-btn ${isRand ? 'on' : ''}" data-dice-path="${path}" data-dice-k="${k}" title="${isRand ? 'Chuyển sang dùng biến / số cố định' : 'Chuyển sang ngẫu nhiên từ … đến …'}"><i class="fa-solid fa-dice"></i></button>
          </div>
        </label>
        ${rngBox}
      </div>`;
    };
    const chk = (k, lbl) => `<label class="tg-bf-chk"><input type="checkbox" data-path="${path}" data-k="${k}" ${b[k] ? 'checked' : ''}><span>${lbl}</span></label>`;
    const sel = (k, lbl, opts) => `<label class="tg-bf"><span>${lbl}</span><select data-path="${path}" data-k="${k}">${opts.map(([v, x]) => `<option value="${v}" ${b[k] === v ? 'selected' : ''}>${x}</option>`).join('')}</select></label>`;

    switch (b.type) {
      case 'int':     return inp('min', 'Min', 74, 'number') + inp('max', 'Max', 74, 'number') + chk('scale', 'Tăng dần theo test');
      case 'float':   return inp('min', 'Min', 66, 'number') + inp('max', 'Max', 66, 'number') + inp('decimals', 'TP', 50, 'number');
      case 'array':   return exprInp('lenExpr', 'Số PT', 54) + inp('min', 'Min', 64, 'number') + inp('max', 'Max', 64, 'number') + sel('mode', 'Kiểu', [['random', 'Ngẫu nhiên'], ['unique', 'Phân biệt'], ['asc', 'Tăng'], ['desc', 'Giảm'], ['few', 'Ít giá trị'], ['perm', 'Hoán vị']]) + chk('perLine', '1 số/dòng');
      case 'perm':    return exprInp('lenExpr', 'Số PT', 54) + chk('oneIndexed', '1..n') + chk('perLine', '1 số/dòng');
      case 'string':  return exprInp('lenExpr', 'Độ dài', 54) + sel('charset', 'Bộ ký tự', [['lower', 'a-z'], ['upper', 'A-Z'], ['alpha', 'a-zA-Z'], ['digits', '0-9'], ['binary', '01'], ['custom', 'Tự nhập']]) + sel('style', 'Dạng', [['random', 'Ngẫu nhiên'], ['palin', 'Đối xứng'], ['parens', 'Ngoặc đúng']]) + (b.charset === 'custom' ? inp('customChars', 'Ký tự', 84) : '');
      case 'matrix':  return exprInp('rowsExpr', 'Dòng', 48) + exprInp('colsExpr', 'Cột', 48) + sel('kind', 'Loại', [['int', 'Số nguyên'], ['char', 'Ký tự']]) + (b.kind === 'char' ? inp('chars', 'Ký tự', 74) : inp('min', 'Min', 58, 'number') + inp('max', 'Max', 58, 'number'));
      case 'pairs':   return exprInp('countExpr', 'Số cặp', 48) + inp('lo', 'Min', 54, 'number') + exprInp('hiExpr', 'Max', 48) + chk('ordered', 'l ≤ r') + chk('allowEq', 'Cho l=r');
      case 'queries': return exprInp('countExpr', 'Số Q', 48) + exprInp('nExpr', 'Biến n', 48) + inp('valMax', 'Val max', 64, 'number') + sel('kind', 'Loại Q', [['range_upd', '1 l r / 2 p v'], ['point_rng', '1 x / 2 l r']]);
      case 'points':  return exprInp('countExpr', 'Số điểm', 48) + inp('min', 'Min', 58, 'number') + inp('max', 'Max', 58, 'number') + chk('unique', 'Phân biệt');
      case 'tree':    return exprInp('nExpr', 'Đỉnh', 48) + sel('style', 'Dạng', [['random', 'Ngẫu nhiên'], ['line', 'Đường'], ['star', 'Sao'], ['binary', 'Nhị phân']]) + chk('oneIndexed', '1..n') + chk('weighted', 'Trọng số') + (b.weighted ? inp('wMin', 'W min', 54, 'number') + inp('wMax', 'W max', 54, 'number') : '');
      case 'graph':   return exprInp('nExpr', 'Đỉnh', 48) + exprInp('mExpr', 'Cạnh', 48) + chk('connected', 'Liên thông') + chk('directed', 'Có hướng') + chk('dag', 'DAG') + chk('oneIndexed', '1..n') + chk('weighted', 'Trọng số') + (b.weighted ? inp('wMin', 'W min', 52, 'number') + inp('wMax', 'W max', 52, 'number') : '');
      case 'loop': {
        const curMode = isLoopVarMode(b) ? 'var' : 'range';
        const modeSel = `<label class="tg-bf"><span>Kiểu lặp</span><select data-path="${path}" data-k="loopMode"><option value="range" ${curMode === 'range' ? 'selected' : ''}>Tự sinh T</option><option value="var" ${curMode === 'var' ? 'selected' : ''}>Theo biến / SL</option></select></label>`;
        const prChk = `<label class="tg-bf-chk" title="In số lần lặp ở dòng đầu trước vòng lặp"><input type="checkbox" data-path="${path}" data-k="printCount" ${loopShouldPrint(b) ? 'checked' : ''}><span>${curMode === 'var' ? 'In số lần' : 'In T ở đầu'}</span></label>`;
        if (curMode === 'var') {
          const warnUnprinted = !loopShouldPrint(b) && (isExprMissingVar(b.countExpr, definedSet) || isExprRandom(b.countExpr));
          const warnHtml = warnUnprinted
            ? `<div style="width:100%;font-size:.62rem;color:#D97706;font-weight:700;margin-top:.18rem"><i class="fa-solid fa-triangle-exclamation"></i> Số lần lặp chưa gắn biến phía trên — nếu cần in số lần ở dòng đầu, hãy tích <b>In số lần</b>!</div>`
            : '';
          return modeSel + exprInp('countExpr', 'Số lần', 58) + prChk + warnHtml;
        }
        return modeSel + inp('min', 'T min', 56, 'number') + inp('max', 'T max', 56, 'number') + chk('scale', 'Tăng dần theo test') + prChk;
      }
      default:        return '';
    }
  }

  function renderBlockCard(b, path, seqNum, isNested) {
    const meta = BLOCK_META[b.type] || BLOCK_META.int;
    const isVarLoop = b.type === 'loop' && isLoopVarMode(b);
    const hasVar = b.type === 'int' || b.type === 'float' || (b.type === 'loop' && !isVarLoop);
    const hasInlineToggle = b.type === 'int' || b.type === 'float';
    const kids = b.type === 'loop' ? b.children || [] : [];

    const defBefore = definedVarsBefore(state.blocks, path);
    const labelTxt = isVarLoop ? 'Lặp theo biến' : meta.label;
    const row = `
      <div class="tg-blk" style="--pc:${meta.color}" draggable="true" data-path="${path}">
        <div class="tg-blk-row">
          <i class="fa-solid fa-grip-vertical tg-grip"></i>
          <span class="tg-idx">${seqNum}</span>
          <span class="tg-blk-badge">${meta.icon}</span>
          ${hasVar ? `<input type="text" class="tg-var-inline" data-path="${path}" data-k="name" value="${esc(b.name)}" title="Tên biến">` : ''}
          <div class="tg-blk-summary">
            <span class="tg-blk-name">${labelTxt}</span>
            <span class="tg-blk-meta">${esc(blockSummary(b, defBefore))}</span>
            ${b.type === 'loop' ? `<span class="tg-blk-subline">${isVarLoop ? `Mỗi lượt lặp gồm ${kids.length} khối bên dưới` : `Mỗi test con gồm ${kids.length} khối bên dưới`}</span>` : ''}
          </div>
          <div class="tg-blk-ops">
            ${isNested ? `<button type="button" class="tg-blk-op" data-act="out" data-path="${path}" title="Đưa ra ngoài khối T"><i class="fa-solid fa-arrow-up-right-from-square"></i></button>` : ''}
            <button type="button" class="tg-blk-op ${b.open ? 'on' : ''}" data-act="toggle" data-path="${path}" title="${b.open ? 'Thu gọn' : 'Mở chi tiết'}"><i class="fa-solid fa-chevron-${b.open ? 'up' : 'down'}"></i></button>
            ${hasInlineToggle ? `<button type="button" class="tg-blk-op ${b.sameLine ? 'on' : ''}" data-act="inline" data-path="${path}" title="${b.sameLine ? 'Đang ghép cùng dòng với khối sau' : 'Đang xuống dòng sau khối này'}"><i class="fa-solid ${b.sameLine ? 'fa-arrow-right' : 'fa-turn-down'}"></i></button>` : ''}
            <button type="button" class="tg-blk-op del" data-act="del" data-path="${path}" title="Xoá"><i class="fa-regular fa-trash-can"></i></button>
          </div>
        </div>
        ${b.open ? `<div class="tg-blk-body">${renderDrawer(b, path, defBefore)}</div>` : ''}
      </div>
    `;

    if (b.type !== 'loop') return row;
    let kSeq = 1;
    const kidsHtml = kids.map((c, ci) => renderBlockCard(c, `${path}.${ci}`, kSeq++, true)).join('');
    return `
      <div class="tg-loop-wrap">
        ${row}
        <div class="tg-loop-kids" data-loop-drop="${path}">
          ${kidsHtml || '<div class="tg-loop-drop-hint"><i class="fa-solid fa-arrow-down-to-bracket"></i> Kéo thả khối vào trong khối T này</div>'}
          <div class="tg-loop-add">
            ${['int', 'array', 'perm', 'string', 'pairs', 'queries', 'tree', 'graph'].map((t) => `<button type="button" data-loop-add="${t}" data-parent="${path}">+ ${BLOCK_META[t].label}</button>`).join('')}
          </div>
        </div>
      </div>
    `;
  }

  const NOOP_PY_SOLVE = 'import sys\nsys.stdin.read()\n';

  function hasCustomServerGenFor(subObj) {
    if (state.mode !== 'codegen') return false;
    if (state.cgLang === 'py') {
      return Boolean(subObj ? (subObj.cgPyCustom && subObj.cgPyCode && subObj.cgPyCode.trim()) : (state.cgPyCustom && state.cgPyCode && state.cgPyCode.trim()));
    }
    if (state.cgLang === 'cpp') {
      return Boolean(subObj ? (subObj.cgCppCustom && subObj.cgCppCode && subObj.cgCppCode.trim()) : (state.cgCppCustom && state.cgCppCode && state.cgCppCode.trim()));
    }
    return false;
  }

  function isUsingCustomServerGen() {
    if (state.mode !== 'codegen' || (state.cgLang !== 'py' && state.cgLang !== 'cpp')) return false;
    if (state.useSubtasks && state.subtasks.length) {
      return state.subtasks.some((s) => hasCustomServerGenFor(s));
    }
    return hasCustomServerGenFor(null);
  }

  function getGenPayload(subObj) {
    const blocks = subObj ? subObj.blocks : undefined;
    if (state.mode === 'codegen') {
      if (state.cgLang === 'py') {
        const custom = subObj ? (subObj.cgPyCustom && subObj.cgPyCode) : (state.cgPyCustom && state.cgPyCode);
        return { gen: custom ? (subObj ? subObj.cgPyCode : state.cgPyCode) : exportGenPy(blocks), gen_lang: 'py' };
      }
      if (state.cgLang === 'cpp') {
        const custom = subObj ? (subObj.cgCppCustom && subObj.cgCppCode) : (state.cgCppCustom && state.cgCppCode);
        return { gen: custom ? (subObj ? subObj.cgCppCode : state.cgCppCode) : exportGenCpp(blocks), gen_lang: 'cpp' };
      }
      if (state.cgLang === 'js') {
        const subJs = subObj && subObj.cgJsCode !== undefined ? subObj.cgJsCode : state.cgJsCode;
        return { gen: subJs || '', gen_lang: 'js' };
      }
    }
    return { gen: exportGenPy(blocks), gen_lang: 'py' };
  }

  async function runServerBatchForCodeGen(code, count, tl, solve, solveLang, jobPrefix, onProgress) {
    await stPost('clear', {}).catch(() => {});
    const job = `${jobPrefix}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    let polling = Boolean(onProgress);
    const poll = polling
      ? (async () => {
          while (polling) {
            await new Promise((r) => setTimeout(r, 1200));
            if (!polling) break;
            try {
              const pr = await (await stPost('progress', { job })).json();
              if (polling && pr && pr.total) onProgress(pr.done, pr.total);
            } catch (pe) {
              if (pe && (pe.status === 429 || /RATE_LIMITED/i.test(pe.apiCode || ''))) break;
            }
          }
        })()
      : Promise.resolve();
    try {
      const payload = { code, n: String(count), tl: String(tl), solve, solve_lang: solveLang, job };
      if (state.useSubtasks && state.subtasks.length) {
        payload.subtasks = state.subtasks.map((s) => {
          const gp = getGenPayload(s);
          return { gen: gp.gen, gen_lang: gp.gen_lang, pct: Number(s.pct) || 1 };
        });
        payload.gen = payload.subtasks[0].gen;
        payload.gen_lang = payload.subtasks[0].gen_lang;
      } else {
        const gp = getGenPayload(null);
        payload.gen = gp.gen;
        payload.gen_lang = gp.gen_lang;
      }
      await stPost('add', payload);
    } finally {
      polling = false;
      await poll.catch(() => {});
    }
    const list = [];
    for (let k = 0; k < count; k++) {
      const vw = await (await stPost('view', { k })).json();
      list.push({ inp: vw.inp || '', out: vw.out || '' });
    }
    return list;
  }

  function hasValidCodeGenInput() {
    if (state.mode !== 'codegen') return false;
    if (state.cgLang === 'js') return state.cgJsCode.trim().length > 0;
    if (state.cgLang === 'py') return (state.cgPyCustom ? state.cgPyCode.trim().length > 0 : state.blocks.length > 0);
    if (state.cgLang === 'cpp') return (state.cgCppCustom ? state.cgCppCode.trim().length > 0 : state.blocks.length > 0);
    return false;
  }

  function updateReadiness() {
    const btn = $('tgBuildBtn'), hint = $('tgBuildHint');
    const hasInput = hasValidCodeGenInput() || state.blocks.length > 0;
    const n = Math.max(1, Math.min(200, Number($('tgCount').value) || 20));
    if (!hasInput) { btn.disabled = true; hint.className = 'tg-build-hint'; hint.textContent = 'Còn thiếu: thêm ít nhất 1 khối input'; }
    else if (state.building) { btn.disabled = true; hint.className = 'tg-build-hint'; hint.textContent = 'Đang xử lý…'; }
    else { btn.disabled = false; hint.className = 'tg-build-hint ok'; hint.textContent = state.solMode === 'none' ? `Sẵn sàng tạo ${n} file .INP` : `Sẵn sàng tạo ${n} test (${state.solMode.toUpperCase()})`; }
    const sb = $('tgSbSummary');
    if (sb) {
      sb.textContent = `${countBlocks(state.blocks)} khối · ${state.useSubtasks ? `${state.subtasks.length} subtask` : '1 bộ chung'} · ${n} test (${state.solMode.toUpperCase()})`;
    }
  }

  function renderSubtaskBar(skipPctInp) {
    const bar = $('tgSubBar');
    $('tgSingleModeBtn').classList.toggle('on', !state.useSubtasks);
    $('tgMultiModeBtn').classList.toggle('on', state.useSubtasks);
    bar.classList.toggle('hidden', !state.useSubtasks);
    $('tgCanvasCap').textContent = state.useSubtasks
      ? `SUBTASK ${state.activeSubIdx + 1} (${(state.subtasks[state.activeSubIdx] || {}).pct || 0}%) · FILE .INP`
      : 'KHUNG INPUT · FILE .INP';
    if (!state.useSubtasks) return;

    const tabs = $('tgSubTabs');
    tabs.innerHTML = state.subtasks
      .map(
        (s, i) => `
      <span class="tg-sub-tab ${i === state.activeSubIdx ? 'on' : ''}" data-si="${i}">
        Sub ${i + 1} (${s.pct}%)
        ${state.subtasks.length > 1 ? `<span class="x" data-sdel="${i}" title="Xoá subtask">×</span>` : ''}
      </span>`,
      )
      .join('');
    tabs.querySelectorAll('[data-si]').forEach((el) => {
      el.onclick = (e) => {
        if (e.target.dataset.sdel !== undefined) return;
        syncBlocksToActiveSub();
        state.activeSubIdx = Number(el.dataset.si);
        loadActiveSubIntoCanvas();
        renderSubtaskBar();
        renderBlocks();
      };
    });
    tabs.querySelectorAll('[data-sdel]').forEach((el) => {
      el.onclick = (e) => {
        e.stopPropagation();
        const idx = Number(el.dataset.sdel);
        if (state.subtasks.length <= 1) return;
        state.subtasks.splice(idx, 1);
        state.activeSubIdx = Math.min(state.activeSubIdx, state.subtasks.length - 1);
        loadActiveSubIntoCanvas();
        renderSubtaskBar();
        renderBlocks();
      };
    });

    const cur = curSub();
    const pctInp = $('tgSubPctInp');
    if (cur && pctInp && !skipPctInp && document.activeElement !== pctInp) {
      pctInp.value = cur.pct;
    }
    const sum = state.subtasks.reduce((a, s) => a + (Number(s.pct) || 0), 0);
    const sumEl = $('tgSubSum');
    sumEl.textContent = `Tổng: ${sum}%`;
    sumEl.className = `tg-sub-sum ${sum === 100 ? 'ok' : 'warn'}`;
    const balBtn = $('tgSubBalanceBtn');
    if (balBtn) balBtn.classList.toggle('hidden', sum === 100);
  }

  function renderTestList() {
    const n = Math.max(1, Math.min(200, Number($('tgCount').value) || 20));
    const alloc = getTestAllocation(n);
    const sfEl = $('tgSubFilter');
    if (sfEl) {
      if (state.useSubtasks && state.subtasks.length > 1) {
        sfEl.classList.remove('hidden');
        sfEl.innerHTML =
          `<button type="button" class="tg-sf-chip ${state.subFilter === -1 ? 'on' : ''}" data-sf="-1">Tất cả (${n})</button>` +
          state.subtasks.map((_, i) => `<button type="button" class="tg-sf-chip ${state.subFilter === i ? 'on' : ''}" data-sf="${i}">S${i + 1}</button>`).join('');
        sfEl.querySelectorAll('[data-sf]').forEach((b) => {
          b.onclick = () => { state.subFilter = Number(b.dataset.sf); renderTestList(); };
        });
      } else {
        state.subFilter = -1;
        sfEl.classList.add('hidden');
      }
    }

    const listEl = $('tgTestList');
    if (!listEl) return;
    const SUB_COLORS = ['#2563EB', '#7C3AED', '#059669', '#D97706', '#E11D48', '#0891B2'];
    const shown = state.subFilter >= 0 ? alloc.filter((a) => a.subIdx === state.subFilter) : alloc;
    listEl.innerHTML = shown
      .map((a) => {
        const hasOut = Boolean(state.cacheTests[a.testIdx - 1] && state.cacheTests[a.testIdx - 1].out !== undefined);
        const subCol = a.subIdx >= 0 ? SUB_COLORS[a.subIdx % SUB_COLORS.length] : '';
        const stInfo = window.__tgStressMap && window.__tgStressMap[a.testIdx];
        const stCls = stInfo ? ` st-${stInfo.status}` : '';
        const stMark = stInfo
          ? (stInfo.status === 'ac' ? '<span class="sbadge st-ac" title="Stress: AC (Khớp)">✓</span>' : stInfo.status === 'wa' ? '<span class="sbadge st-wa" title="Stress: WA (Lệch)">✗</span>' : '<span class="sbadge st-er" title="Stress: ERR">!</span>')
          : '';
        const badge = stMark || (a.subIdx >= 0
          ? `<span class="sbadge" style="--sc:${subCol}">S${a.subIdx + 1}</span>`
          : (hasOut ? '<span class="sbadge ok">✓</span>' : ''));
        return `
      <button type="button" class="tg-titem ${state.pvIdx === a.testIdx ? 'on' : ''} ${hasOut ? 'has-out' : ''}${stCls}" data-ti="${a.testIdx}">
        <span class="t-num"><span class="t-dot" ${subCol && state.pvIdx !== a.testIdx ? `style="background:${subCol}"` : ''}></span>#${String(a.testIdx).padStart(2, '0')}</span>
        ${badge}
      </button>`;
      })
      .join('');
    listEl.querySelectorAll('[data-ti]').forEach((btn) => {
      btn.onclick = () => {
        state.pvIdx = Number(btn.dataset.ti);
        const mid = Math.max(1, Math.ceil(n / 2));
        state.pvSlot = state.pvIdx === 1 ? 'first' : state.pvIdx === mid ? 'mid' : state.pvIdx === n ? 'last' : '';
        renderPreview();
      };
    });
  }

  function renderPreview() {
    const n = Math.max(1, Math.min(200, Number($('tgCount').value) || 20));
    const mid = Math.max(1, Math.ceil(n / 2));
    if (state.pvSlot === 'first') state.pvIdx = 1;
    else if (state.pvSlot === 'mid') state.pvIdx = mid;
    else if (state.pvSlot === 'last') state.pvIdx = n;
    state.pvIdx = Math.max(1, Math.min(n, state.pvIdx || 1));

    $('tgPvMidNum').textContent = `#${mid}`;
    $('tgPvLastNum').textContent = `#${n}`;
    const alloc = getTestAllocation(n)[state.pvIdx - 1];
    $('tgPvFoot').textContent = state.useSubtasks
      ? `Chế độ Subtask (${state.subtasks.length} subtask) · Test #${state.pvIdx} thuộc Sub ${alloc ? alloc.subIdx + 1 : 1}.`
      : `Độ lớn tăng dần qua ${n} test · test #${n} đạt giới hạn tối đa.`;

    const idx = state.pvIdx;
    $('tgPvFileName').textContent = `TEST${String(idx).padStart(3, '0')}.INP${alloc && alloc.subIdx >= 0 ? ` · S${alloc.subIdx + 1}` : ''}`;
    document.querySelectorAll('[data-pv-slot]').forEach((b) => b.classList.toggle('on', b.dataset.pvSlot === state.pvSlot));
    renderTestList();

    const box = $('tgPvCode');
    const cached = state.cacheTests[idx - 1];
    const isCustomServerGen = isUsingCustomServerGen();
    const hasInput = cached || hasValidCodeGenInput() || state.blocks.length > 0 || (state.useSubtasks && state.subtasks.some((s) => s.blocks.length > 0));
    if (!hasInput) {
      box.className = 'tg-pv-code empty';
      box.textContent = 'Thêm khối hoặc nhập code sinh test để xem mẫu.';
      $('tgPvStats').textContent = '0 dòng · 0 B';
      $('tgPvOutWrap').classList.add('hidden');
      return;
    }
    if (!cached && isCustomServerGen) {
      box.className = 'tg-pv-code empty';
      box.textContent = `Đang dùng code ${state.cgLang === 'py' ? 'gen.py' : 'gen.cpp'} tự chỉnh — bấm "Sinh xem hết" hoặc ".OUT" để chạy trên máy chủ.`;
      $('tgPvStats').textContent = `${state.cgLang.toUpperCase()} custom`;
      $('tgPvOutWrap').classList.add('hidden');
      return;
    }

    try {
      const MAX_PREVIEW_BYTES = 20000;
      const enc = new TextEncoder();
      const dec = new TextDecoder('utf-8', { fatal: false });
      const truncateLikeSinhtest = (str) => {
        const buf = enc.encode(String(str || ''));
        if (buf.length <= MAX_PREVIEW_BYTES) return { text: String(str || ''), totalBytes: buf.length, truncated: false };
        return { text: dec.decode(buf.slice(0, MAX_PREVIEW_BYTES)), totalBytes: buf.length, truncated: true };
      };

      const txt = cached && cached.inp !== undefined ? cached.inp : generateSingleInput(idx);
      const tIn = truncateLikeSinhtest(txt);
      const allLines = txt.replace(/\n$/, '').split('\n');
      const shownLines = tIn.text.replace(/\n$/, '').split('\n');
      $('tgPvStats').textContent = `${allLines.length} dòng · ${tIn.totalBytes < 1024 ? tIn.totalBytes + ' B' : (tIn.totalBytes / 1024).toFixed(1) + ' KB'}`;
      box.className = `tg-pv-code${localStorage.getItem('pokelab_testgen_wrap_v1') !== '0' ? ' wrap' : ''}`;
      box.innerHTML =
        shownLines.map((l, i) => `<div class="tg-pv-line"><span class="tg-ln">${i + 1}</span><span class="tg-lt">${esc(l)}</span></div>`).join('') +
        (tIn.truncated ? `<div class="tg-pv-trunc">… (tổng ${tIn.totalBytes.toLocaleString('vi-VN')} byte)</div>` : '');
      box.dataset.raw = txt;

      if (cached && cached.out !== undefined) {
        const tOut = truncateLikeSinhtest(cached.out || '');
        $('tgPvOutWrap').classList.remove('hidden');
        const outEl = $('tgPvOut');
        outEl.className = `tg-pv-out${localStorage.getItem('pokelab_testgen_wrap_v1') !== '0' ? ' wrap' : ''}`;
        outEl.textContent = (tOut.text || '(trống)') + (tOut.truncated ? `\n… (tổng ${tOut.totalBytes.toLocaleString('vi-VN')} byte)` : '');
      } else {
        $('tgPvOutWrap').classList.add('hidden');
      }
    } catch (err) {
      box.className = 'tg-pv-code empty';
      box.textContent = `⚠ ${err.message || err}`;
    }
    if (typeof window.__tgRenderPvStress === 'function') {
      window.__tgRenderPvStress(idx);
    }
  }

  function renderBlocks() {
    const box = $('tgBlocks');
    let seq = 1;
    box.innerHTML = state.blocks.map((b, i) => renderBlockCard(b, String(i), seq++, false)).join('');
    $('tgEmpty').classList.toggle('hidden', state.blocks.length > 0);
    $('tgBlockCount').textContent = `${countBlocks(state.blocks)} khối`;
    const vars = collectVars(state.blocks);
    $('tgVarHints').innerHTML = vars.length ? `<span>Biến:</span>${vars.map((v) => `<span class="tg-var-chip">${esc(v)}</span>`).join('')}` : '';

    // Bind dice toggle (switch between variable/fixed and random [lo..hi])
    box.querySelectorAll('[data-dice-k]').forEach((btn) => {
      btn.onclick = (e) => {
        e.stopPropagation();
        const { list, idx } = getRef(btn.dataset.dicePath);
        const blk = list[idx];
        if (!blk) return;
        const k = btn.dataset.diceK;
        if (isExprRandom(blk[k])) {
          if (blk.type === 'loop' && k === 'countExpr') {
            const prevVars = Array.from(definedVarsBefore(state.blocks, btn.dataset.dicePath));
            blk[k] = prevVars.length ? prevVars[prevVars.length - 1] : 'k';
          } else {
            const def = (EXPR_DEFAULTS[blk.type] && EXPR_DEFAULTS[blk.type][k]) || { varName: 'n' };
            blk[k] = def.varName || 'n';
          }
        } else {
          const [lo, hi] = getExprRange(blk, k);
          blk[k + 'Lo'] = lo;
          blk[k + 'Hi'] = hi;
          blk[k] = `${lo}..${hi}`;
        }
        renderBlocks();
      };
    });

    // Bind explicit random range [từ .. đến] inputs
    box.querySelectorAll('[data-rng-k]').forEach((el) => {
      const { list, idx } = getRef(el.dataset.path);
      const blk = list[idx];
      if (!blk) return;
      const k = el.dataset.rngK;
      const side = el.dataset.rngSide;
      el.addEventListener('input', () => {
        const raw = el.value.trim();
        if (raw === '') return;
        const val = Math.max(0, Math.floor(Number(raw) || 0));
        blk[k + (side === 'lo' ? 'Lo' : 'Hi')] = val;
        if (isExprRandom(blk[k])) {
          const [curLo, curHi] = getExprRange(Object.assign({}, blk, { [k]: 'auto' }), k);
          blk[k] = `${Math.min(curLo, curHi)}..${Math.max(curLo, curHi)}`;
        }
        const card = el.closest('.tg-blk');
        const sumEl = card && card.querySelector('.tg-blk-meta');
        if (sumEl) sumEl.textContent = blockSummary(blk, definedVarsBefore(state.blocks, el.dataset.path));
        renderPreview();
        scheduleDraftSave();
      });
      el.addEventListener('change', () => {
        const rawLo = Math.max(0, Math.floor(Number(blk[k + 'Lo'] ?? getExprRange(blk, k)[0]) || 0));
        const rawHi = Math.max(0, Math.floor(Number(blk[k + 'Hi'] ?? getExprRange(blk, k)[1]) || 0));
        const lo = Math.min(rawLo, rawHi);
        const hi = Math.max(rawLo, rawHi);
        blk[k + 'Lo'] = lo;
        blk[k + 'Hi'] = hi;
        if (isExprRandom(blk[k])) blk[k] = `${lo}..${hi}`;
        const grp = el.closest('.tg-expr-rng');
        if (grp) {
          const loEl = grp.querySelector('[data-rng-side="lo"]');
          const hiEl = grp.querySelector('[data-rng-side="hi"]');
          if (loEl) loEl.value = lo;
          if (hiEl) hiEl.value = hi;
        }
        const card = el.closest('.tg-blk');
        const sumEl = card && card.querySelector('.tg-blk-meta');
        if (sumEl) sumEl.textContent = blockSummary(blk, definedVarsBefore(state.blocks, el.dataset.path));
        renderPreview();
        scheduleDraftSave();
      });
    });

    // Bind inline inputs
    const EXPR_KEYS = new Set(['lenExpr', 'rowsExpr', 'colsExpr', 'countExpr', 'hiExpr', 'nExpr', 'mExpr']);
    box.querySelectorAll('[data-k]').forEach((el) => {
      const { list, idx } = getRef(el.dataset.path);
      const blk = list[idx];
      if (!blk) return;
      const k = el.dataset.k;
      const ev = el.type === 'checkbox' || el.tagName === 'SELECT' ? 'change' : 'input';
      el.addEventListener(ev, () => {
        blk[k] = el.type === 'checkbox' ? el.checked : el.type === 'number' ? Number(el.value) : el.value;
        if (k === 'loopMode' && blk.type === 'loop') {
          if (blk.loopMode === 'var') {
            if (!blk.countExpr || !String(blk.countExpr).trim()) {
              const prevVars = Array.from(definedVarsBefore(state.blocks, el.dataset.path));
              blk.countExpr = prevVars.length ? prevVars[prevVars.length - 1] : 'k';
            }
            blk.printCount = false;
          } else {
            blk.printCount = true;
          }
        }
        if (ev === 'change' && ['charset', 'kind', 'weighted', 'scale', 'loopMode', 'printCount'].includes(k)) renderBlocks();
        else {
          if (k === 'name') {
            box.querySelectorAll('.tg-blk').forEach((c) => {
              const p = c.dataset.path;
              const r = getRef(p);
              const metaEl = c.querySelector('.tg-blk-meta');
              if (metaEl && r.list[r.idx]) metaEl.textContent = blockSummary(r.list[r.idx], definedVarsBefore(state.blocks, p));
            });
          } else {
            const card = el.closest('.tg-blk');
            const sumEl = card && card.querySelector('.tg-blk-meta');
            if (sumEl) sumEl.textContent = blockSummary(blk, definedVarsBefore(state.blocks, el.dataset.path));
          }
          renderPreview();
        }
      });
      if (ev === 'input' && (k === 'name' || EXPR_KEYS.has(k))) {
        el.addEventListener('change', () => renderBlocks());
      }
    });

    // Bind ops
    box.querySelectorAll('[data-act]').forEach((btn) => {
      btn.onclick = (e) => {
        e.stopPropagation();
        const { list, idx } = getRef(btn.dataset.path);
        const b = list[idx];
        if (!b) return;
        const act = btn.dataset.act;
        if (act === 'toggle') b.open = !b.open;
        else if (act === 'inline') b.sameLine = !b.sameLine;
        else if (act === 'del') list.splice(idx, 1);
        else if (act === 'out') moveBlockTo(btn.dataset.path, state.blocks, Number(btn.dataset.path.split('.')[0]) + 1);
        renderBlocks();
      };
    });

    // Quick add inside Loop T
    box.querySelectorAll('[data-loop-add]').forEach((btn) => {
      btn.onclick = (e) => {
        e.stopPropagation();
        const ref = getRef(btn.dataset.parent);
        const parent = ref.list[ref.idx];
        if (!parent) return;
        if (!Array.isArray(parent.children)) parent.children = [];
        parent.children.push(makeBlock(btn.dataset.loopAdd));
        renderBlocks();
      };
    });

    // Drop into Loop T
    box.querySelectorAll('[data-loop-drop]').forEach((dz) => {
      const pPath = dz.dataset.loopDrop;
      dz.addEventListener('dragover', (e) => {
        if (e.dataTransfer.types.includes('text/tg-new') || e.dataTransfer.types.includes('text/tg-path')) {
          e.preventDefault(); e.stopPropagation(); dz.classList.add('drag-over');
        }
      });
      dz.addEventListener('dragleave', (e) => { if (!dz.contains(e.relatedTarget)) dz.classList.remove('drag-over'); });
      dz.addEventListener('drop', (e) => {
        dz.classList.remove('drag-over');
        e.preventDefault(); e.stopPropagation();
        const pRef = getRef(pPath), parent = pRef.list[pRef.idx];
        if (!parent) return;
        if (!Array.isArray(parent.children)) parent.children = [];
        const nt = e.dataTransfer.getData('text/tg-new');
        if (nt) { parent.children.push(makeBlock(nt === 'loop' ? 'int' : nt)); renderBlocks(); return; }
        const sp = e.dataTransfer.getData('text/tg-path');
        if (sp && !isDescOrSelf(sp, pPath)) {
          const sr = getRef(sp);
          if (sr.list[sr.idx] && sr.list[sr.idx].type !== 'loop') {
            moveBlockTo(sp, parent.children, parent.children.length);
            renderBlocks();
          }
        }
      });
    });

    // Drag reorder on every block
    box.querySelectorAll('.tg-blk').forEach((card) => {
      const path = card.dataset.path;
      card.addEventListener('dragstart', (e) => { e.stopPropagation(); card.classList.add('dragging'); e.dataTransfer.setData('text/tg-path', path); e.dataTransfer.effectAllowed = 'move'; });
      card.addEventListener('dragend', () => { card.classList.remove('dragging'); box.querySelectorAll('.drop-above,.drag-over').forEach((x) => x.classList.remove('drop-above', 'drag-over')); });
      card.addEventListener('dragover', (e) => { if (e.dataTransfer.types.includes('text/tg-path') || e.dataTransfer.types.includes('text/tg-new')) { e.preventDefault(); e.stopPropagation(); card.classList.add('drop-above'); } });
      card.addEventListener('dragleave', () => card.classList.remove('drop-above'));
      card.addEventListener('drop', (e) => {
        card.classList.remove('drop-above');
        const dst = getRef(path);
        const nt = e.dataTransfer.getData('text/tg-new');
        if (nt) { e.preventDefault(); e.stopPropagation(); dst.list.splice(dst.idx, 0, makeBlock(path.includes('.') && nt === 'loop' ? 'int' : nt)); renderBlocks(); return; }
        const sp = e.dataTransfer.getData('text/tg-path');
        if (!sp || isDescOrSelf(sp, path)) return;
        const sr = getRef(sp);
        if (path.includes('.') && sr.list[sr.idx] && sr.list[sr.idx].type === 'loop') return;
        e.preventDefault(); e.stopPropagation();
        moveBlockTo(sp, dst.list, dst.idx);
        renderBlocks();
      });
    });

    updateReadiness();
    renderPreview();
    scheduleDraftSave();
  }

  function syncCgHighlight() {
    const ed = $('tgCgEditor');
    const g = $('tgCgGutter');
    const hl = $('tgCgHl');
    if (!ed) return;
    if (g) {
      const lines = (ed.value || '').split('\n').length;
      g.textContent = Array.from({ length: Math.max(1, lines) }, (_, i) => i + 1).join('\n');
      g.scrollTop = ed.scrollTop;
    }
    if (hl && window.__tgHighlightCode) {
      hl.innerHTML = window.__tgHighlightCode(ed.value || '', state.cgLang === 'py' ? 'py' : 'cpp');
      hl.scrollTop = ed.scrollTop;
      hl.scrollLeft = ed.scrollLeft;
    }
  }

  function syncModeUI() {
    const isCg = state.mode === 'codegen';
    const grid = document.querySelector('.tg-grid');
    grid.classList.toggle('codegen-mode', isCg);
    // Reset mode cleanly without erasing user's saved Code Gen column widths
    if (isCg && window.__tgApplyActiveCols) window.__tgApplyActiveCols(true);
    else if (!isCg && window.__tgApplyActiveCols) window.__tgApplyActiveCols(false);
    $('tgBlockWorkspace').classList.toggle('hidden', isCg);
    $('tgCodeGenWorkspace').classList.toggle('hidden', !isCg);
    $('tgModeSwitch').classList.toggle('active', isCg);
    $('tgModeSwitch').innerHTML = isCg ? '<i class="fa-solid fa-cubes"></i><span>Kéo thả khối</span>' : '<i class="fa-solid fa-code"></i><span>Code Gen</span>';
    if (isCg) {
      const ed = $('tgCgEditor');
      ed.readOnly = false;
      document.querySelectorAll('[data-cg-lang]').forEach((x) => x.classList.toggle('on', x.dataset.cgLang === state.cgLang));
      if (state.cgLang === 'js') {
        ed.value = state.cgJsCode;
      } else if (state.cgLang === 'py') {
        ed.value = state.cgPyCustom ? state.cgPyCode : exportGenPy();
      } else {
        ed.value = state.cgCppCustom ? state.cgCppCode : exportGenCpp();
      }
      const syncBtn = $('tgCgSyncBtn');
      if (syncBtn) syncBtn.classList.toggle('hidden', state.cgLang === 'js');
      const cgJsBtn = $('tgCgToJsBtn');
      if (cgJsBtn) cgJsBtn.classList.toggle('hidden', state.cgLang === 'js');
      const help = $('tgCgHelp');
      if (help) {
        help.innerHTML =
          state.cgLang === 'js'
            ? '<code>rng(l,r)</code>, <code>randArr(n,l,r)</code>, <code>randPerm(n)</code>, <code>randStr(n,cs)</code>, <code>randTree(n)</code>, <code>randGraph(n,m)</code> · <code>testIdx</code>'
            : state.cgLang === 'py'
              ? `Python 3 · Sửa trực tiếp <b>gen.py</b> (chạy trên máy chủ biên dịch). Bấm <b>Từ khối</b> để sinh lại từ các khối kéo thả.${state.cgPyCustom ? ' · <b style="color:#2563EB">Đã tuỳ chỉnh</b>' : ''}`
              : `C++ · Sửa trực tiếp <b>gen.cpp</b> (chạy trên máy chủ biên dịch khi có g++). Bấm <b>Từ khối</b> để sinh lại từ khung khối.${state.cgCppCustom ? ' · <b style="color:#2563EB">Đã tuỳ chỉnh</b>' : ''}`;
      }
      syncCgHighlight();
    }
    updateReadiness();
    renderPreview();
    scheduleDraftSave();
  }

  function syncSolUI() {
    const ed = $('tgSolEditor');
    const wrap = $('tgSolWrap');
    window.__tgHighlightCode = (code, lang) => {
      const s = String(code || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
      const re = lang === 'py'
        ? /(#.*)|("(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*')|\b(def|return|import|from|if|elif|else|for|while|in|and|or|not|True|False|None|pass|break|continue|raise|try|except|with|as|lambda|class|print|range|len|sum|map|list|int|str)\b|\b(\d+(?:\.\d+)?)\b/gm
        : /(\/\/.*|\/\*[\s\S]*?(?:\*\/|$))|("(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*')|(^[ \t]*#.*)|\b(int|long|double|float|char|bool|void|auto|const|using|namespace|std|return|if|else|for|while|do|break|continue|switch|case|struct|class|vector|string|pair|map|set|queue|stack|sort|cin|cout|ios|function|let|const|var|true|false|nullptr)\b|\b(\d+(?:\.\d+)?)\b/gm;
      return s.replace(re, (m, a, b, c, d, e) => {
        if (lang === 'py') {
          if (a) return `<span class="tk-cm">${a}</span>`;
          if (b) return `<span class="tk-st">${b}</span>`;
          if (c) return `<span class="tk-kw">${c}</span>`;
          if (d) return `<span class="tk-nm">${d}</span>`;
        } else {
          if (a) return `<span class="tk-cm">${a}</span>`;
          if (b) return `<span class="tk-st">${b}</span>`;
          if (c) return `<span class="tk-pp">${c}</span>`;
          if (d) return `<span class="tk-kw">${d}</span>`;
          if (e) return `<span class="tk-nm">${e}</span>`;
        }
        return m;
      }) + '\n';
    };
    const syncSolGutter = () => {
      const g = $('tgSolGutter');
      const hl = $('tgSolHl');
      if (!ed) return;
      if (g) {
        const lines = (ed.value || '').split('\n').length;
        g.textContent = Array.from({ length: Math.max(1, lines) }, (_, i) => i + 1).join('\n');
        g.scrollTop = ed.scrollTop;
      }
      if (hl && window.__tgHighlightCode) {
        hl.innerHTML = window.__tgHighlightCode(ed.value || '', state.solMode);
        hl.scrollTop = ed.scrollTop;
        hl.scrollLeft = ed.scrollLeft;
      }
    };
    window.__tgSyncSolHl = syncSolGutter;
    document.querySelectorAll('[data-sol-mode]').forEach((b) => b.classList.toggle('on', b.dataset.solMode === state.solMode));
    const solJsBtn = $('tgSolToJsBtn');
    if (solJsBtn) solJsBtn.classList.toggle('hidden', state.solMode !== 'cpp' && state.solMode !== 'py');
    if (state.solMode === 'cpp') {
      $('tgSolBadge').textContent = 'C++'; $('tgSolFileName').textContent = /\.cp+$/i.test(state.solFileName) ? state.solFileName : 'solution.cpp';
      $('tgSolMeta').textContent = 'Linux g++ (PokéLab Engine)'; $('tgSolSubnote').innerHTML = 'Đọc <code>stdin</code>, in <code>stdout</code> — biên dịch &amp; chấm trực tiếp trên máy chủ.';
      if (wrap) wrap.classList.remove('hidden'); ed.classList.remove('hidden'); ed.value = state.solCppCode; syncSolGutter();
      $('tgSolFoot').textContent = 'Tự sinh gen.py từ các khối kéo thả (gồm Lặp T lần) để chạy với code C++.';
    } else if (state.solMode === 'py') {
      $('tgSolBadge').textContent = 'PY'; $('tgSolFileName').textContent = /\.py$/i.test(state.solFileName) ? state.solFileName : 'solution.py';
      $('tgSolMeta').textContent = 'Python 3 (PokéLab Engine)'; $('tgSolSubnote').innerHTML = 'Đọc <code>stdin</code>, in <code>stdout</code> — thực thi trực tiếp trên máy chủ.';
      if (wrap) wrap.classList.remove('hidden'); ed.classList.remove('hidden'); ed.value = state.solPyCode; syncSolGutter();
      $('tgSolFoot').textContent = 'Tự động sinh input & chạy bài giải Python qua máy chủ.';
    } else if (state.solMode === 'js') {
      $('tgSolBadge').textContent = 'JS'; $('tgSolFileName').textContent = /\.js$/i.test(state.solFileName) ? state.solFileName : 'solution.js';
      $('tgSolMeta').textContent = 'Web Worker (100% Offline)'; $('tgSolSubnote').innerHTML = 'Hàm <code>solve(input)</code> trả về output string — không cần server.';
      if (wrap) wrap.classList.remove('hidden'); ed.classList.remove('hidden'); ed.value = state.solJsCode; syncSolGutter();
      $('tgSolFoot').textContent = 'Chạy hoàn toàn trên trình duyệt của bạn.';
    } else {
      $('tgSolBadge').textContent = 'INP'; $('tgSolFileName').textContent = 'Chỉ sinh Input';
      $('tgSolMeta').textContent = 'Bỏ qua .OUT'; $('tgSolSubnote').textContent = 'Nén toàn bộ file .INP tải về ngay.';
      if (wrap) wrap.classList.add('hidden'); ed.classList.add('hidden'); $('tgSolFoot').textContent = 'Phù hợp để tự chạy code ở máy cục bộ.';
    }
    updateReadiness();
  }

  async function handleBuildZip() {
    if (state.building) return;
    const code = ($('tgCode').value || 'TASK').trim().replace(/[^a-zA-Z0-9_-]/g, '').toUpperCase() || 'TASK';
    const count = Math.max(1, Math.min(200, Number($('tgCount').value) || 20));
    const tl = Math.max(0.5, Math.min(30, Number($('tgTimeLimit').value) || 10));
    const layout = $('tgZipLayout').value;
    state.building = true; updateReadiness();
    $('tgProgWrap').classList.remove('hidden');
    const setP = (p, t) => { $('tgProgFill').style.width = `${Math.round(p)}%`; $('tgProgPct').textContent = `${Math.round(p)}%`; $('tgProgText').textContent = t; };

    try {
      const usingCustomSrv = isUsingCustomServerGen();
      const usingJsCg = state.mode === 'codegen' && state.cgLang === 'js';
      if (usingJsCg && (state.solMode === 'cpp' || state.solMode === 'py')) {
        throw new Error('Máy chủ Render chạy gen.py / gen.cpp với bài giải C++/Python. Hãy chuyển tab Code Gen sang gen.py / gen.cpp (hoặc đổi bài giải sang JS Offline) để chạy đúng file gen.js của bạn!');
      }
      if (usingCustomSrv && !state.serverOnline) {
        throw new Error(`Đang dùng file ${state.cgLang === 'py' ? 'gen.py' : 'gen.cpp'} tuỳ chỉnh — hãy kết nối máy chủ Render để chạy đúng file sinh test (không tự rơi về khối!).`);
      }
      if ((state.solMode === 'cpp' || state.solMode === 'py') && state.serverOnline) {
        const solve = state.solMode === 'cpp' ? state.solCppCode : state.solPyCode;
        if (!solve.trim()) throw new Error('Vui lòng nhập code bài giải.');
        const job = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
        setP(8, 'Đang khởi tạo tiến trình sinh test…');
        await stPost('clear', {}).catch(() => {});
        let polling = true;
        const poll = (async () => {
          while (polling) {
            await new Promise((r) => setTimeout(r, 1200));
            if (!polling) break;
            try {
              const pr = await (await stPost('progress', { job })).json();
              if (polling && pr && pr.total) setP(12 + (pr.done / pr.total) * 74, `Đang biên dịch & sinh test ${pr.done}/${pr.total}…`);
            } catch (pe) {
              if (pe && (pe.status === 429 || /RATE_LIMITED/i.test(pe.apiCode || ''))) break;
            }
          }
        })();
        try {
          const payload = { code, n: String(count), tl: String(tl), solve, solve_lang: state.solMode, job };
          if (state.useSubtasks && state.subtasks.length) {
            payload.subtasks = state.subtasks.map((s) => {
              const gp = getGenPayload(s);
              return { gen: gp.gen, gen_lang: gp.gen_lang, pct: Number(s.pct) || 1 };
            });
            payload.gen = payload.subtasks[0].gen;
            payload.gen_lang = payload.subtasks[0].gen_lang;
          } else {
            const gp = getGenPayload(null);
            payload.gen = gp.gen;
            payload.gen_lang = gp.gen_lang;
          }
          await stPost('add', payload);
        } finally { polling = false; await poll.catch(() => {}); }
        const extraFiles = await collectSourceFilesForZip(setP);
        setP(93, 'Đang đóng gói & tải file .zip…');
        const zc = activeZipConfig();
        const blob = await (await stPost('zip', { code, inp_tpl: zc.inp_tpl, out_tpl: zc.out_tpl, pad: String(zc.pad), extra_files: extraFiles })).blob();
        const zipName = `${code}_${count}tests.zip`;
        const kit = window.__examExport;
        if (kit && typeof kit.showZipPreviewModal === 'function' && typeof kit.unpackZipBlobForPreview === 'function') {
          try {
            setP(97, 'Đang mở xem trước gói .zip…');
            const entries = await kit.unpackZipBlobForPreview(blob);
            const outcome = await kit.showZipPreviewModal(entries, zipName, {
              pdfCount: 0,
              problemCount: 1,
              hasWarnings: false,
            });
            if (outcome && outcome.downloaded) {
              setP(100, `Hoàn tất! Đã tải ${zipName} (${outcome.fileCount} file)`);
            } else {
              setP(100, `Đã huỷ tải ${zipName} (test vẫn giữ nguyên trên máy chủ).`);
            }
            return;
          } catch (_) { /* Fallback direct download below */ }
        }
        const url = URL.createObjectURL(blob), a = document.createElement('a');
        a.href = url; a.download = zipName; document.body.appendChild(a); a.click(); a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 3000);
        setP(100, `Hoàn tất! Đã tải ${zipName} (+${extraFiles.length} file mã nguồn)`);
        return;
      }
      let inputs = [];
      if (usingCustomSrv && state.serverOnline) {
        setP(12, `Đang chạy file ${state.cgLang === 'py' ? 'gen.py' : 'gen.cpp'} trên máy chủ để sinh ${count} input…`);
        const srvList = await runServerBatchForCodeGen(
          code, count, tl, NOOP_PY_SOLVE, 'py', 'zipinp',
          (d, tot) => setP(12 + (d / tot) * 34, `Đang sinh input từ file ${d}/${tot}…`)
        );
        inputs = srvList.map((x) => x.inp);
      } else {
        setP(12, `Đang sinh ${count} input trên trình duyệt…`);
        for (let i = 1; i <= count; i++) { inputs.push(generateSingleInput(i)); if (i % 10 === 0) await new Promise((r) => setTimeout(r, 0)); }
      }
      let outputs = null;
      if (state.solMode === 'js') {
        setP(48, 'Đang chạy bài giải JS…');
        outputs = await runJsSolution(state.solJsCode, inputs, tl, (d, tot) => setP(48 + (d / tot) * 40, `Đang chạy ${d}/${tot}…`));
      }
      const extraFiles = await collectSourceFilesForZip(setP);
      setP(94, 'Đang đóng gói .zip…');
      const zc = activeZipConfig();
      const alloc = getTestAllocation(count);
      const pw = getZipPadWidth(String(zc.pad), count);
      const fmtP = (num) => (pw > 0 ? String(num).padStart(pw, '0') : String(num));
      const files = [];
      for (let i = 0; i < count; i++) {
        const a = alloc[i] || { testIdx: i + 1, subIdx: 0, localIdx: i + 1 };
        const subNum = String(a.subIdx >= 0 ? a.subIdx + 1 : 1);
        const inpPath = formatZipPath(zc.inp_tpl, code, fmtP(i + 1), subNum, fmtP(a.localIdx));
        const outPath = formatZipPath(zc.out_tpl, code, fmtP(i + 1), subNum, fmtP(a.localIdx));
        files.push({ path: inpPath, content: inputs[i] });
        if (outputs && outputs[i] !== undefined) files.push({ path: outPath, content: outputs[i] });
      }
      extraFiles.forEach((ef) => files.push({ path: ef.path, content: ef.content }));
      const zipName = `${code}_${count}tests.zip`;
      const kit = window.__examExport;
      if (kit && typeof kit.showZipPreviewModal === 'function') {
        setP(98, 'Đang mở xem trước gói .zip…');
        const entries = files.map((f) => ({ name: f.path, data: f.content }));
        const outcome = await kit.showZipPreviewModal(entries, zipName, {
          pdfCount: 0,
          problemCount: 1,
          hasWarnings: false,
        });
        if (outcome && outcome.downloaded) {
          setP(100, `Hoàn tất! Đã tải ${zipName} (${outcome.fileCount} file)`);
        } else {
          setP(100, `Đã huỷ tải ${zipName}.`);
        }
        return;
      }
      const url = URL.createObjectURL(buildZipBlob(files)), a = document.createElement('a');
      a.href = url; a.download = zipName; document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 3000);
      setP(100, `Hoàn tất! Đã tải ${zipName} (${files.length} file)`);
    } catch (err) {
      setP(0, `Lỗi: ${(err.message || String(err)).split('\n')[0]}`);
      showPokeAlert(err.message || String(err));
    } finally { state.building = false; updateReadiness(); }
  }

  function init() {
    const p = new URLSearchParams(window.location.search);
    const qc = (p.get('code') || p.get('file') || '').trim().replace(/\.\*$/, '');
    if (qc) $('tgCode').value = qc.toUpperCase();

    $('tgThemeBtn').onclick = () => {
      const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
      document.documentElement.dataset.theme = next;
      try { localStorage.setItem('printpdf_ui_theme_v1', next); } catch {}
      $('tgThemeBtn').innerHTML = next === 'dark' ? '<i class="fa-solid fa-sun"></i>' : '<i class="fa-solid fa-moon"></i>';
    };
    if (document.documentElement.dataset.theme === 'dark') $('tgThemeBtn').innerHTML = '<i class="fa-solid fa-sun"></i>';

    if ($('tgCursorBtn')) {
      const syncCursorBtn = () => {
        const on = window.__pokeCursor ? window.__pokeCursor.isEnabled() : localStorage.getItem('printpdf_poke_cursor_off') !== '1';
        $('tgCursorBtn').classList.toggle('active', on);
        $('tgCursorBtn').style.opacity = on ? '1' : '.52';
        const nm = window.__pokeCursor && window.__pokeCursor.pokemon ? ` (${window.__pokeCursor.pokemon.name})` : '';
        $('tgCursorBtn').title = on ? `Đang bật chuột Pokémon${nm} — bấm để tắt` : 'Đã tắt chuột Pokémon — bấm để bật';
      };
      $('tgCursorBtn').onclick = () => {
        if (window.__pokeCursor) {
          const on = window.__pokeCursor.toggle();
          showToast(on ? `Đã bật chuột ${window.__pokeCursor.pokemon.name}!` : 'Đã tắt chuột Pokémon');
        }
        syncCursorBtn();
      };
      syncCursorBtn();
      setTimeout(syncCursorBtn, 200);
    }

    document.querySelectorAll('.tg-pal-item').forEach((btn) => {
      const t = btn.dataset.type;
      btn.onclick = () => { pushHistory(); state.blocks.push(makeBlock(t)); renderBlocks(); };
      btn.addEventListener('dragstart', (e) => { e.dataTransfer.setData('text/tg-new', t); e.dataTransfer.effectAllowed = 'copy'; });
    });

    const cv = $('tgCanvas');
    cv.addEventListener('dragover', (e) => { if (e.dataTransfer.types.includes('text/tg-new') || e.dataTransfer.types.includes('text/tg-path')) { e.preventDefault(); cv.classList.add('drag-over'); } });
    cv.addEventListener('dragleave', (e) => { if (!cv.contains(e.relatedTarget)) cv.classList.remove('drag-over'); });
    cv.addEventListener('drop', (e) => {
      cv.classList.remove('drag-over');
      const nt = e.dataTransfer.getData('text/tg-new');
      if (nt) { e.preventDefault(); state.blocks.push(makeBlock(nt)); renderBlocks(); return; }
      const sp = e.dataTransfer.getData('text/tg-path');
      if (sp) { e.preventDefault(); moveBlockTo(sp, state.blocks, state.blocks.length); renderBlocks(); }
    });

    document.querySelectorAll('[data-tpl]').forEach((b) => {
      b.onclick = () => { if (TEMPLATES[b.dataset.tpl]) { pushHistory(); state.blocks = TEMPLATES[b.dataset.tpl](); syncBlocksToActiveSub(); state.cacheTests = []; state.mode = 'blocks'; syncModeUI(); renderBlocks(); showToast('Đã nạp mẫu cấu trúc!'); } };
    });

    $('tgExpandAllBtn').onclick = () => {
      const anyClosed = state.blocks.some((b) => !b.open);
      const setAll = (list, v) => list.forEach((b) => { b.open = v; if (b.children) setAll(b.children, v); });
      setAll(state.blocks, anyClosed);
      renderBlocks();
    };
    $('tgModeSwitch').onclick = () => { state.mode = state.mode === 'blocks' ? 'codegen' : 'blocks'; syncModeUI(); };
    $('tgClearBtn').onclick = () => { pushHistory(); state.blocks = []; syncBlocksToActiveSub(); state.cacheTests = []; renderBlocks(); showToast('Đã xoá hết khối'); };
    $('tgExportGenPy').onclick = async () => { try { await navigator.clipboard.writeText(exportGenPy()); } catch {} };

    document.querySelectorAll('[data-cg-lang]').forEach((b) => {
      b.onclick = () => {
        state.cgLang = b.dataset.cgLang;
        syncModeUI();
      };
    });
    // ---------- AI Auto-Convert C++/Python → JS for instant browser speed ----------
    const _aiJsCache = new Map();
    const _aiJsInflight = new Map();
    let _cgAutoTimer = null;
    let _solAutoTimer = null;
    let _cgJsAutoSig = '';
    let _solJsAutoSig = '';

    function isValidGeneratedJs(role, jsCode) {
      try {
        if (role === 'solve') {
          const fn = new Function(`${jsCode}\nreturn typeof solve === "function" ? solve : null;`)();
          return typeof fn === 'function';
        }
        new Function('testIdx', 'totalTests', 'rng', 'rngFloat', 'randArr', 'randPerm', 'randStr', 'randTree', 'randGraph', 'argc', 'argv', 'seed', 'rand', 'randint', jsCode);
        return true;
      } catch {
        return false;
      }
    }

    async function autoConvertToJs(role, code, fromLang, opts) {
      const o = opts || {};
      const src = String(code || '').trim();
      if (!src || src.length < 15 || (fromLang !== 'cpp' && fromLang !== 'py')) return null;
      if (o.auto) {
        if (role === 'solve' && (normCodeEq(src, DEFAULT_CPP_SOL) || normCodeEq(src, DEFAULT_PY_SOL))) return null;
        if (role === 'gen') {
          const curJs = String(state.cgJsCode || '').trim();
          const canOverwrite = !curJs || normCodeEq(curJs, DEFAULT_JS_GEN) || Boolean(_cgJsAutoSig);
          if (!canOverwrite) return null;
        } else {
          const curJs = String(state.solJsCode || '').trim();
          const canOverwrite = !curJs || normCodeEq(curJs, DEFAULT_JS_SOL) || Boolean(_solJsAutoSig);
          if (!canOverwrite) return null;
        }
      }
      const sig = `${role}|${fromLang}|${src}`;
      if (_aiJsCache.has(sig)) return _aiJsCache.get(sig);
      if (_aiJsInflight.has(sig)) return _aiJsInflight.get(sig);

      const btnEl = role === 'gen' ? $('tgCgToJsBtn') : $('tgSolToJsBtn');
      const oldBtnHtml = btnEl ? btnEl.innerHTML : '';
      if (btnEl) { btnEl.disabled = true; btnEl.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> JS…'; }
      if (!o.silent) {
        showToast(`AI đang tự chuyển ${role === 'gen' ? 'gen' : 'solve'}.${fromLang} → JS để chạy siêu tốc…`);
      }

      const work = (async () => {
        try {
          const r = await fetch(`${apiBase}/api/ai-convert-code`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ code: src, fromLang, toLangs: ['js'], role }),
          });
          const d = await r.json().catch(() => ({}));
          const js = r.ok && d && d.ok && d.files && d.files.js ? String(d.files.js).trim() : '';
          if (!js) {
            if (!o.auto) showToast((d && d.error) || 'Không chuyển được sang JS — kiểm tra kết nối AI / GEMINI_API_KEY.', true);
            return null;
          }
          if (!isValidGeneratedJs(role, js)) {
            if (!o.auto) showToast('Code JS do AI sinh chưa hợp lệ cú pháp — giữ nguyên code cũ.', true);
            return null;
          }
          _aiJsCache.set(sig, js);
          if (role === 'gen') {
            state.cgJsCode = js;
            _cgJsAutoSig = sig;
            state.cacheTests = [];
            syncBlocksToActiveSub();
            if (o.switchTab) { state.mode = 'codegen'; state.cgLang = 'js'; syncModeUI(); }
            else renderPreview();
            scheduleDraftSave();
            showToast(`AI đã tự chuyển gen.${fromLang} → JS và điền sẵn vào tab JS!`);
          } else {
            state.solJsCode = js;
            _solJsAutoSig = sig;
            if (o.switchTab) { state.solMode = 'js'; syncSolUI(); }
            scheduleDraftSave();
            showToast(`AI đã tự chuyển solve.${fromLang} → JS để chạy siêu tốc trên trình duyệt!`);
          }
          return js;
        } catch (err) {
          if (!o.auto) showToast(`Lỗi chuyển → JS: ${err.message || err}`, true);
          return null;
        } finally {
          _aiJsInflight.delete(sig);
          if (btnEl) { btnEl.disabled = false; btnEl.innerHTML = oldBtnHtml || '<i class="fa-solid fa-bolt"></i> → JS'; }
        }
      })();
      _aiJsInflight.set(sig, work);
      return work;
    }
    window.__tgAutoToJs = autoConvertToJs;

    if ($('tgCgToJsBtn')) {
      $('tgCgToJsBtn').onclick = () => {
        if (state.cgLang !== 'py' && state.cgLang !== 'cpp') return;
        const code = $('tgCgEditor').value || (state.cgLang === 'py' ? state.cgPyCode : state.cgCppCode);
        autoConvertToJs('gen', code, state.cgLang, { auto: false, switchTab: true });
      };
    }
    if ($('tgSolToJsBtn')) {
      $('tgSolToJsBtn').onclick = () => {
        if (state.solMode !== 'py' && state.solMode !== 'cpp') return;
        const code = $('tgSolEditor').value || (state.solMode === 'py' ? state.solPyCode : state.solCppCode);
        autoConvertToJs('solve', code, state.solMode, { auto: false, switchTab: true });
      };
    }

    if ($('tgCgUploadBtn') && $('tgCgFileInp')) {
      $('tgCgUploadBtn').onclick = () => $('tgCgFileInp').click();
      $('tgCgFileInp').addEventListener('change', async (e) => {
        const f = e.target.files && e.target.files[0];
        if (!f) return;
        const txt = await f.text();
        state.mode = 'codegen';
        if (/\.js$/i.test(f.name)) {
          state.cgLang = 'js';
          state.cgJsCode = txt;
          _cgJsAutoSig = '';
        } else if (/\.py$/i.test(f.name)) {
          state.cgLang = 'py';
          state.cgPyCode = txt;
          state.cgPyCustom = true;
        } else {
          state.cgLang = 'cpp';
          state.cgCppCode = txt;
          state.cgCppCustom = true;
        }
        state.cacheTests = [];
        syncBlocksToActiveSub();
        syncModeUI();
        showToast(`Đã tải file sinh test: ${f.name}`);
        if (state.cgLang === 'py' || state.cgLang === 'cpp') {
          autoConvertToJs('gen', txt, state.cgLang, { auto: true, switchTab: true });
        }
        e.target.value = '';
      });
    }
    if ($('tgCgSyncBtn')) {
      $('tgCgSyncBtn').onclick = () => {
        if (state.cgLang === 'py') { state.cgPyCustom = false; state.cgPyCode = ''; }
        else if (state.cgLang === 'cpp') { state.cgCppCustom = false; state.cgCppCode = ''; }
        state.cacheTests = [];
        syncBlocksToActiveSub();
        syncModeUI();
        showToast(`Đã đồng bộ lại ${state.cgLang === 'py' ? 'gen.py' : 'gen.cpp'} từ các khối`);
      };
    }
    const enableTabIndent = (el) => {
      if (!el) return;
      el.addEventListener('keydown', (e) => {
        if (e.key === 'Tab') {
          e.preventDefault();
          const start = el.selectionStart, end = el.selectionEnd;
          el.value = el.value.slice(0, start) + '    ' + el.value.slice(end);
          el.selectionStart = el.selectionEnd = start + 4;
          el.dispatchEvent(new Event('input', { bubbles: true }));
        }
      });
    };
    enableTabIndent($('tgCgEditor'));
    enableTabIndent($('tgSolEditor'));
    $('tgCgEditor').addEventListener('input', () => {
      const val = $('tgCgEditor').value;
      state.cacheTests = [];
      if (state.cgLang === 'js') {
        state.cgJsCode = val;
        _cgJsAutoSig = '';
        updateReadiness();
        renderPreview();
      } else if (state.cgLang === 'py') {
        state.cgPyCode = val;
        state.cgPyCustom = true;
        updateReadiness();
        clearTimeout(_cgAutoTimer);
        _cgAutoTimer = setTimeout(() => autoConvertToJs('gen', state.cgPyCode, 'py', { auto: true, switchTab: false, silent: true }), 2200);
      } else if (state.cgLang === 'cpp') {
        state.cgCppCode = val;
        state.cgCppCustom = true;
        updateReadiness();
        clearTimeout(_cgAutoTimer);
        _cgAutoTimer = setTimeout(() => autoConvertToJs('gen', state.cgCppCode, 'cpp', { auto: true, switchTab: false, silent: true }), 2200);
      }
      syncBlocksToActiveSub();
      syncCgHighlight();
      scheduleDraftSave();
    });
    $('tgCgEditor').addEventListener('scroll', () => {
      const g = $('tgCgGutter');
      const hl = $('tgCgHl');
      if (g) g.scrollTop = $('tgCgEditor').scrollTop;
      if (hl) {
        hl.scrollTop = $('tgCgEditor').scrollTop;
        hl.scrollLeft = $('tgCgEditor').scrollLeft;
      }
    });
    $('tgCopyCg').onclick = async () => { try { await navigator.clipboard.writeText($('tgCgEditor').value); } catch {} };

    document.querySelectorAll('[data-sol-mode]').forEach((b) => { b.onclick = () => { state.solMode = b.dataset.solMode; syncSolUI(); }; });
    $('tgSolEditor').addEventListener('input', () => {
      if (state.solMode === 'js') {
        state.solJsCode = $('tgSolEditor').value;
        _solJsAutoSig = '';
      } else if (state.solMode === 'py') {
        state.solPyCode = $('tgSolEditor').value;
        clearTimeout(_solAutoTimer);
        _solAutoTimer = setTimeout(() => autoConvertToJs('solve', state.solPyCode, 'py', { auto: true, switchTab: false, silent: true }), 2200);
      } else if (state.solMode === 'cpp') {
        state.solCppCode = $('tgSolEditor').value;
        clearTimeout(_solAutoTimer);
        _solAutoTimer = setTimeout(() => autoConvertToJs('solve', state.solCppCode, 'cpp', { auto: true, switchTab: false, silent: true }), 2200);
      }
      if (window.__tgSyncSolHl) window.__tgSyncSolHl();
      scheduleDraftSave();
    });
    $('tgSolEditor').addEventListener('scroll', () => {
      const g = $('tgSolGutter');
      const hl = $('tgSolHl');
      if (g) g.scrollTop = $('tgSolEditor').scrollTop;
      if (hl) {
        hl.scrollTop = $('tgSolEditor').scrollTop;
        hl.scrollLeft = $('tgSolEditor').scrollLeft;
      }
    });
    $('tgSolUploadBtn').onclick = () => $('tgSolFileInp').click();
    $('tgSolFileInp').addEventListener('change', async (e) => {
      const f = e.target.files && e.target.files[0]; if (!f) return;
      const txt = await f.text(); state.solFileName = f.name;
      if (/\.js$/i.test(f.name)) { state.solMode = 'js'; state.solJsCode = txt; _solJsAutoSig = ''; }
      else if (/\.py$/i.test(f.name)) { state.solMode = 'py'; state.solPyCode = txt; }
      else { state.solMode = 'cpp'; state.solCppCode = txt; }
      syncSolUI();
      if (state.solMode === 'py' || state.solMode === 'cpp') {
        autoConvertToJs('solve', txt, state.solMode, { auto: true, switchTab: true });
      }
      e.target.value = '';
    });
    $('tgSolClearBtn').onclick = () => {
      if (state.solMode === 'js') state.solJsCode = '';
      else if (state.solMode === 'py') state.solPyCode = '';
      else if (state.solMode === 'cpp') state.solCppCode = '';
      syncSolUI();
    };

    ['tgSeed', 'tgCount'].forEach((id) => $(id).addEventListener('input', () => { updateReadiness(); renderPreview(); }));
    $('tgRandSeed').onclick = () => { $('tgSeed').value = Math.floor(1000 + Math.random() * 900000); renderPreview(); };

    document.querySelectorAll('[data-pv-slot]').forEach((b) => { b.onclick = () => { state.pvSlot = b.dataset.pvSlot; renderPreview(); }; });
    $('tgPvCopy').onclick = async () => { try { await navigator.clipboard.writeText($('tgPvCode').dataset.raw || ''); } catch {} };
    $('tgPvRunOut').onclick = async () => {
      const ow = $('tgPvOutWrap'), op = $('tgPvOut'); ow.classList.remove('hidden'); op.textContent = 'Đang chạy…';
      try {
        const usingCustomSrv = isUsingCustomServerGen();
        const usingJsCg = state.mode === 'codegen' && state.cgLang === 'js';
        if (usingJsCg && (state.solMode === 'cpp' || state.solMode === 'py')) {
          op.textContent = '⚠ Máy chủ Render chạy gen.py / gen.cpp với bài giải C++/Python. Hãy chuyển sang gen.py / gen.cpp hoặc đổi bài giải sang JS Offline!';
          return;
        }
        if (state.solMode === 'js') {
          const n = Math.max(1, Number($('tgCount').value) || 20);
          const idx = state.pvSlot === 'first' ? 1 : state.pvSlot === 'mid' ? Math.ceil(n / 2) : n;
          let inpStr;
          if (usingCustomSrv) {
            if (!state.serverOnline) {
              op.textContent = `⚠ Đang dùng ${state.cgLang === 'py' ? 'gen.py' : 'gen.cpp'} tuỳ chỉnh — cần kết nối máy chủ Render để chạy đúng file.`;
              return;
            }
            const cached = state.cacheTests[idx - 1];
            if (cached && cached.inp !== undefined) {
              inpStr = cached.inp;
            } else {
              const code = ($('tgCode').value || 'PV').trim().replace(/[^a-zA-Z0-9_-]/g, '').toUpperCase() || 'PV';
              const gp = getGenPayload(curSub());
              await stPost('clear', {}).catch(() => {});
              await stPost('add', { code, n: '1', tl: String(Math.max(1, Number($('tgTimeLimit').value) || 5)), gen: gp.gen, gen_lang: gp.gen_lang, solve: NOOP_PY_SOLVE, solve_lang: 'py', job: `pv-${Date.now()}` });
              const vw = await (await stPost('view', { k: 0 })).json();
              inpStr = vw.inp || '';
            }
          } else {
            inpStr = generateSingleInput(idx);
          }
          const [out] = await runJsSolution(state.solJsCode, [inpStr], Number($('tgTimeLimit').value) || 10);
          op.textContent = out || '(trống)';
        } else if ((state.solMode === 'cpp' || state.solMode === 'py') && state.serverOnline) {
          await stPost('clear', {}).catch(() => {});
          const gp = getGenPayload(curSub());
          await stPost('add', { code: 'PV', n: '1', tl: String(Math.max(1, Number($('tgTimeLimit').value) || 5)), gen: gp.gen, gen_lang: gp.gen_lang, solve: state.solMode === 'cpp' ? state.solCppCode : state.solPyCode, solve_lang: state.solMode, job: `pv-${Date.now()}` });
          const vw = await (await stPost('view', { k: 0 })).json();
          op.textContent = vw.out || '(trống)';
        } else {
          op.textContent = 'Cần kết nối máy chủ biên dịch hoặc dùng tab JS Offline.';
        }
      } catch (err) { op.textContent = `⚠ ${err.message || err}`; }
    };

    $('tgBuildBtn').onclick = handleBuildZip;

    const syncCheckerBtn = () => {
      const btn = $('tgCheckerBtn'), lbl = $('tgCheckerLbl');
      if (!btn || !lbl || !window.PokeChecker) return;
      const st = window.PokeChecker.loadState();
      if (st.enabled) {
        lbl.textContent = st.mode === 'custom' ? 'Custom' : st.mode.toUpperCase();
        btn.classList.add('on');
      } else {
        lbl.textContent = 'Tắt';
        btn.classList.remove('on');
      }
    };
    syncCheckerBtn();
    if ($('tgCheckerBtn')) {
      $('tgCheckerBtn').onclick = () => {
        if (!window.PokeChecker) return;
        window.PokeChecker.openCheckerModal({
          apiBase,
          code: ($('tgCode') || {}).value || '',
          solutionCode: state.solMode === 'cpp' ? state.solCppCode : state.solMode === 'py' ? state.solPyCode : state.solJsCode,
          onSave: syncCheckerBtn,
        });
      };
    }
    window.addEventListener('poke-checker-change', syncCheckerBtn);

    // Subtask controls
    $('tgSingleModeBtn').onclick = () => {
      syncBlocksToActiveSub();
      state.useSubtasks = false;
      state.cacheTests = [];
      renderSubtaskBar();
      renderPreview();
    };
    $('tgMultiModeBtn').onclick = () => {
      if (!state.subtasks.length) {
        const seedBlocks = state.blocks.length ? JSON.parse(JSON.stringify(state.blocks)) : TEMPLATES.array();
        state.subtasks = [
          { id: `sub_${uidCounter++}`, pct: 30, blocks: JSON.parse(JSON.stringify(seedBlocks)), cgJsCode: state.cgJsCode },
          { id: `sub_${uidCounter++}`, pct: 30, blocks: JSON.parse(JSON.stringify(seedBlocks)), cgJsCode: state.cgJsCode },
          { id: `sub_${uidCounter++}`, pct: 40, blocks: JSON.parse(JSON.stringify(seedBlocks)), cgJsCode: state.cgJsCode },
        ];
        state.activeSubIdx = 0;
      }
      state.useSubtasks = true;
      state.cacheTests = [];
      loadActiveSubIntoCanvas();
      renderSubtaskBar();
      renderBlocks();
    };
    const pctInpEl = $('tgSubPctInp');
    if (pctInpEl) {
      pctInpEl.addEventListener('input', () => {
        const cur = curSub();
        if (!cur) return;
        const raw = String(pctInpEl.value || '').trim();
        if (raw === '') {
          cur.pct = 0;
          renderSubtaskBar(true);
          return;
        }
        const num = Number(raw);
        if (Number.isNaN(num)) return;
        cur.pct = Math.max(0, Math.min(100, Math.round(num)));
        renderSubtaskBar(true);
        renderPreview();
      });
      const commitPct = () => {
        const cur = curSub();
        if (!cur) return;
        const raw = String(pctInpEl.value || '').trim();
        const num = raw === '' ? 1 : Math.round(Number(raw) || 1);
        cur.pct = Math.max(1, Math.min(100, num));
        pctInpEl.value = String(cur.pct);
        renderSubtaskBar(true);
        renderPreview();
      };
      pctInpEl.addEventListener('blur', commitPct);
      pctInpEl.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') { e.preventDefault(); commitPct(); pctInpEl.blur(); }
      });
    }
    $('tgSubAddBtn').onclick = () => {
      syncBlocksToActiveSub();
      const base = state.blocks.length ? JSON.parse(JSON.stringify(state.blocks)) : TEMPLATES.array();
      state.subtasks.push({ id: `sub_${uidCounter++}`, pct: 20, blocks: base, cgJsCode: DEFAULT_JS_GEN });
      state.activeSubIdx = state.subtasks.length - 1;
      loadActiveSubIntoCanvas();
      renderSubtaskBar();
      renderBlocks();
    };

    // Full Preview All Tests button ("Sinh xem hết")
    $('tgGenAllPvBtn').onclick = async () => {
      const count = Math.max(1, Math.min(200, Number($('tgCount').value) || 20));
      const tl = Math.max(0.5, Math.min(30, Number($('tgTimeLimit').value) || 10));
      const btn = $('tgGenAllPvBtn');
      btn.disabled = true;
      btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i><span>Đang sinh…</span>';
      try {
        const usingCustomSrv = isUsingCustomServerGen();
        const usingJsCg = state.mode === 'codegen' && state.cgLang === 'js';
        if (usingJsCg && (state.solMode === 'cpp' || state.solMode === 'py')) {
          throw new Error('Máy chủ Render chạy gen.py / gen.cpp với bài giải C++/Python. Hãy chuyển sang gen.py / gen.cpp hoặc đổi bài giải sang JS Offline để chạy đúng file gen.js!');
        }
        if (usingCustomSrv && !state.serverOnline) {
          throw new Error(`Đang dùng file ${state.cgLang === 'py' ? 'gen.py' : 'gen.cpp'} tuỳ chỉnh — cần kết nối máy chủ Render để chạy đúng file sinh test (không tự rơi về khối!).`);
        }

        const updateDupBadge = (inps) => {
          const seen = new Set();
          let dups = 0;
          inps.forEach((x) => { const k = String(x || '').trim(); if (seen.has(k)) dups++; else seen.add(k); });
          const db = $('tgDupBadge');
          if (dups > 0) { db.classList.remove('hidden'); db.innerHTML = `<i class="fa-solid fa-triangle-exclamation"></i> ${dups} trùng`; }
          else db.classList.add('hidden');
        };

        const code = ($('tgCode').value || 'PV').trim().replace(/[^a-zA-Z0-9_-]/g, '').toUpperCase() || 'PV';
        if ((state.solMode === 'cpp' || state.solMode === 'py') && state.serverOnline) {
          const list = await runServerBatchForCodeGen(
            code, count, tl,
            state.solMode === 'cpp' ? state.solCppCode : state.solPyCode,
            state.solMode, 'pvall'
          );
          updateDupBadge(list.map((x) => x.inp));
          state.cacheTests = list;
          renderPreview();
          return;
        }
        if (usingCustomSrv && state.serverOnline) {
          const list = await runServerBatchForCodeGen(code, count, tl, NOOP_PY_SOLVE, 'py', 'pvallinp');
          const serverInps = list.map((x) => x.inp);
          updateDupBadge(serverInps);
          let outputs = null;
          if (state.solMode === 'js') {
            outputs = await runJsSolution(state.solJsCode, serverInps, tl);
          }
          state.cacheTests = serverInps.map((inp, i) => ({ inp, out: outputs ? outputs[i] : undefined }));
          renderPreview();
          return;
        }
        const inputs = [];
        for (let i = 1; i <= count; i++) inputs.push(generateSingleInput(i));
        updateDupBadge(inputs);
        let outputs = null;
        if (state.solMode === 'js') {
          outputs = await runJsSolution(state.solJsCode, inputs, tl);
        }
        state.cacheTests = inputs.map((inp, i) => ({ inp, out: outputs ? outputs[i] : undefined }));
        renderPreview();
      } catch (err) {
        showPokeAlert(err.message || String(err), { title: 'Không sinh được preview full test' });
      } finally {
        btn.disabled = false;
        btn.innerHTML = '<i class="fa-solid fa-bolt"></i><span>Sinh xem hết</span>';
      }
    };

    checkServerStatus();
    // Wire Undo / Redo / Balance / JSON Recipe / Keyboard Shortcuts BEFORE restoring draft
    const doUndo = () => {
      if (!undoStack.length) return;
      redoStack.push(snapshotData());
      applySnapshot(undoStack.pop());
      updateUndoButtons();
      showToast('Đã hoàn tác (Undo)');
    };
    const doRedo = () => {
      if (!redoStack.length) return;
      undoStack.push(snapshotData());
      applySnapshot(redoStack.pop());
      updateUndoButtons();
      showToast('Đã làm lại (Redo)');
    };
    if ($('tgUndoBtn')) $('tgUndoBtn').onclick = doUndo;
    if ($('tgRedoBtn')) $('tgRedoBtn').onclick = doRedo;

    if ($('tgSubBalanceBtn')) {
      $('tgSubBalanceBtn').onclick = () => {
        const total = state.subtasks.reduce((a, s) => a + Math.max(1, Number(s.pct) || 1), 0);
        let rem = 100;
        state.subtasks.forEach((s, i) => {
          if (i === state.subtasks.length - 1) s.pct = Math.max(1, rem);
          else {
            const p = Math.max(1, Math.round(((Number(s.pct) || 1) * 100) / total));
            s.pct = p;
            rem -= p;
          }
        });
        renderSubtaskBar();
        renderPreview();
        scheduleDraftSave();
        showToast('Đã cân bằng tổng Subtask về 100%!');
      };
    }

    if ($('tgSaveCfgBtn')) {
      $('tgSaveCfgBtn').onclick = () => {
        const code = ($('tgCode').value || 'task').trim().toLowerCase();
        const blob = new Blob([snapshotData()], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url; a.download = `testgen-${code}.json`; a.click();
        setTimeout(() => URL.revokeObjectURL(url), 1500);
        showToast(`Đã lưu testgen-${code}.json`);
      };
    }
    if ($('tgLoadCfgBtn') && $('tgLoadCfgInp')) {
      $('tgLoadCfgBtn').onclick = () => $('tgLoadCfgInp').click();
      $('tgLoadCfgInp').addEventListener('change', async (e) => {
        const f = e.target.files && e.target.files[0];
        if (!f) return;
        const ok = applySnapshot(await f.text());
        showToast(ok ? `Đã nạp ${f.name}` : 'File cấu hình JSON không hợp lệ', !ok);
        e.target.value = '';
      });
    }

    document.addEventListener('keydown', (e) => {
      const inField = e.target && (e.target.tagName === 'TEXTAREA' || e.target.tagName === 'INPUT');
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z' && !inField) {
        e.preventDefault();
        if (e.shiftKey) doRedo(); else doUndo();
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y' && !inField) {
        e.preventDefault();
        doRedo();
      } else if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
        e.preventDefault();
        $('tgGenAllPvBtn').click();
      } else if (!inField && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) {
        const n = Math.max(1, Number($('tgCount').value) || 20);
        if (e.key === 'ArrowDown' && state.pvIdx < n) { state.pvIdx++; state.pvSlot = ''; renderPreview(); }
        else if (e.key === 'ArrowUp' && state.pvIdx > 1) { state.pvIdx--; state.pvSlot = ''; renderPreview(); }
      }
    });

    // Restore saved draft AFTER handlers are wired
    let restored = false;

    // ---------- Draggable Horizontal Splitters (resize Preview & Solution!) ----------
    const COLS_KEY = 'pokelab_testgen_cols_v1';
    const gridEl = document.querySelector('.tg-grid');
    const colMid = document.querySelector('.tg-col-mid');
    const colFull = document.querySelector('.tg-col-full');
    const colSol = document.querySelector('.tg-col-right');

    const CG_COLS_KEY = 'pokelab_testgen_cg_cols_v1';
    function applyColWidths(cfg, forCg) {
      if (!gridEl) return;
      const isCg = typeof forCg === 'boolean' ? forCg : gridEl.classList.contains('codegen-mode');
      const pfx = isCg ? '--tg-cg-' : '--tg-col-';
      if (cfg && cfg.mid && cfg.full && cfg.sol) {
        // Store as proportional fr values so ALL columns (including right edge & rounding) fit 100% inside any viewport width!
        const tot = Math.max(1, cfg.mid + cfg.full + cfg.sol);
        gridEl.style.setProperty(`${pfx}mid`, `minmax(210px, ${((cfg.mid / tot) * 3).toFixed(4)}fr)`);
        gridEl.style.setProperty(`${pfx}full`, `minmax(210px, ${((cfg.full / tot) * 3).toFixed(4)}fr)`);
        gridEl.style.setProperty(`${pfx}sol`, `minmax(220px, ${((cfg.sol / tot) * 3).toFixed(4)}fr)`);
      } else {
        gridEl.style.removeProperty(`${pfx}mid`);
        gridEl.style.removeProperty(`${pfx}full`);
        gridEl.style.removeProperty(`${pfx}sol`);
      }
    }

    function loadColsForMode(isCg) {
      if (window.innerWidth <= 1120) return;
      try {
        const key = isCg ? CG_COLS_KEY : COLS_KEY;
        const savedCols = JSON.parse(localStorage.getItem(key) || 'null');
        if (savedCols) applyColWidths(savedCols, isCg);
      } catch {}
    }
    window.__tgApplyActiveCols = loadColsForMode;

    loadColsForMode(false);
    loadColsForMode(true);

    function attachSplitter(el, side) {
      if (!el || !gridEl) return;
      el.addEventListener('dblclick', () => {
        const isCg = gridEl.classList.contains('codegen-mode');
        applyColWidths(null, isCg);
        try { localStorage.removeItem(isCg ? CG_COLS_KEY : COLS_KEY); } catch {}
        showToast('Đã đặt lại bề ngang các cột mặc định');
      });
      el.addEventListener('pointerdown', (e) => {
        if (window.innerWidth <= 1120) return;
        e.preventDefault();
        el.setPointerCapture(e.pointerId);
        el.classList.add('dragging');
        document.body.classList.add('tg-resizing');

        const isCg = gridEl.classList.contains('codegen-mode');
        const startX = e.clientX;
        const startMid = colMid.getBoundingClientRect().width;
        const startFull = colFull.getBoundingClientRect().width;
        const startSol = colSol.getBoundingClientRect().width;
        const minMid = isCg ? 260 : 220;
        const minFull = 210;
        const minSol = 210;

        const onMove = (ev) => {
          const dx = ev.clientX - startX;
          if (side === 'left') {
            // Input (colMid) <-> Code (colSol)
            const nextMid = Math.max(minMid, Math.min(startMid + startSol - minSol, startMid + dx));
            const nextSol = Math.max(minSol, startMid + startSol - nextMid);
            applyColWidths({ mid: Math.round(nextMid), sol: Math.round(nextSol), full: Math.round(startFull) }, isCg);
          } else {
            // Code (colSol) <-> Preview (colFull)
            const nextSol = Math.max(minSol, Math.min(startSol + startFull - minFull, startSol + dx));
            const nextFull = Math.max(minFull, startSol + startFull - nextSol);
            applyColWidths({ mid: Math.round(startMid), sol: Math.round(nextSol), full: Math.round(nextFull) }, isCg);
          }
        };
        const onUp = () => {
          el.classList.remove('dragging');
          document.body.classList.remove('tg-resizing');
          el.removeEventListener('pointermove', onMove);
          el.removeEventListener('pointerup', onUp);
          try {
            localStorage.setItem(isCg ? CG_COLS_KEY : COLS_KEY, JSON.stringify({
              mid: Math.round(colMid.getBoundingClientRect().width),
              full: Math.round(colFull.getBoundingClientRect().width),
              sol: Math.round(colSol.getBoundingClientRect().width),
            }));
          } catch {}
        };
        el.addEventListener('pointermove', onMove);
        el.addEventListener('pointerup', onUp);
      });
    }
    attachSplitter($('tgSplitL'), 'left');
    attachSplitter($('tgSplitR'), 'right');

    // ---------- Preview Wrap Toggle (default ON) ----------
    const WRAP_KEY = 'pokelab_testgen_wrap_v1';
    let pvWrap = true;
    try { pvWrap = localStorage.getItem(WRAP_KEY) !== '0'; } catch {}
    const syncWrapUI = () => {
      const btn = $('tgPvWrapBtn');
      const codeEl = $('tgPvCode');
      const outEl = $('tgPvOut');
      if (btn) btn.classList.toggle('on', pvWrap);
      if (codeEl) codeEl.classList.toggle('wrap', pvWrap);
      if (outEl) outEl.classList.toggle('wrap', pvWrap);
    };
    if ($('tgPvWrapBtn')) {
      $('tgPvWrapBtn').onclick = () => {
        pvWrap = !pvWrap;
        try { localStorage.setItem(WRAP_KEY, pvWrap ? '1' : '0'); } catch {}
        syncWrapUI();
        showToast(pvWrap ? 'Đã bật tự xuống dòng (Wrap)' : 'Đã tắt tự xuống dòng (cuộn ngang)');
      };
    }
    // ---------- Code Editors Wrap Toggle (both Code Gen & Solution!) ----------
    const CODE_WRAP_KEY = 'pokelab_testgen_codewrap_v1';
    let codeWrap = true;
    try { codeWrap = localStorage.getItem(CODE_WRAP_KEY) !== '0'; } catch {}
    const syncCodeWrap = () => {
      ['tgSolWrap', 'tgCgWrap'].forEach((id) => {
        const st = $(id) && $(id).querySelector('.tg-sol-code-stack');
        if (st) st.classList.toggle('wrap', codeWrap);
      });
      ['tgSolWrapBtn', 'tgCgWrapBtn'].forEach((id) => {
        if ($(id)) $(id).classList.toggle('on', codeWrap);
      });
    };
    ['tgSolWrapBtn', 'tgCgWrapBtn'].forEach((id) => {
      if ($(id)) {
        $(id).onclick = () => {
          codeWrap = !codeWrap;
          try { localStorage.setItem(CODE_WRAP_KEY, codeWrap ? '1' : '0'); } catch {}
          syncCodeWrap();
          showToast(codeWrap ? 'Đã bật Wrap cho khung code' : 'Đã tắt Wrap (cuộn ngang code)');
        };
      }
    });
    syncCodeWrap();

    // ---------- Custom ZIP Structure Modal ----------
    const zipBd = $('tgZipModalBd');
    const renderZipPv = () => {
      const code = ($('tgCode').value || 'APLUSB').trim().toUpperCase() || 'APLUSB';
      const count = Math.max(1, Number($('tgCount').value) || 20);
      const inpTpl = $('tgZipInpTpl').value.trim() || ZIP_PRESETS.sinhtest.inp_tpl;
      const outTpl = $('tgZipOutTpl').value.trim() || ZIP_PRESETS.sinhtest.out_tpl;
      const pad = $('tgZipPad').value;
      const pw = getZipPadWidth(pad, count);
      const fmtP = (n) => (pw > 0 ? String(n).padStart(pw, '0') : String(n));
      const lines = [];
      for (let i = 1; i <= Math.min(3, count); i++) {
        const sub = i <= 2 ? '1' : '2';
        const j = i <= 2 ? i : 1;
        lines.push(formatZipPath(inpTpl, code, fmtP(i), sub, fmtP(j)));
        lines.push(formatZipPath(outTpl, code, fmtP(i), sub, fmtP(j)));
      }
      if (count > 3) lines.push(`… (tổng ${count * 2} file)`);
      $('tgZipPv').textContent = lines.join('\n');
    };
    const openZipModal = () => {
      const zc = activeZipConfig();
      $('tgZipInpTpl').value = zc.inp_tpl;
      $('tgZipOutTpl').value = zc.out_tpl;
      $('tgZipPad').value = String(zc.pad || '3');
      renderZipPv();
      zipBd.classList.remove('hidden');
    };
    if ($('tgZipCfgBtn')) $('tgZipCfgBtn').onclick = openZipModal;
    if ($('tgZipLayout')) {
      $('tgZipLayout').addEventListener('change', () => {
        if ($('tgZipLayout').value === 'custom') openZipModal();
        scheduleDraftSave();
      });
    }
    if ($('tgZipModalClose')) $('tgZipModalClose').onclick = () => zipBd.classList.add('hidden');
    if (zipBd) zipBd.addEventListener('click', (e) => { if (e.target === zipBd) zipBd.classList.add('hidden'); });
    ['tgZipInpTpl', 'tgZipOutTpl', 'tgZipPad'].forEach((id) => {
      if ($(id)) $(id).addEventListener('input', renderZipPv);
      if ($(id)) $(id).addEventListener('change', renderZipPv);
    });
    document.querySelectorAll('[data-zpre]').forEach((b) => {
      b.onclick = () => {
        const p = ZIP_PRESETS[b.dataset.zpre];
        if (!p) return;
        $('tgZipInpTpl').value = p.inp_tpl;
        $('tgZipOutTpl').value = p.out_tpl;
        $('tgZipPad').value = p.pad;
        renderZipPv();
      };
    });
    if ($('tgZipSaveBtn')) {
      $('tgZipSaveBtn').onclick = () => {
        state.zipCfg = {
          inp_tpl: $('tgZipInpTpl').value.trim() || ZIP_PRESETS.sinhtest.inp_tpl,
          out_tpl: $('tgZipOutTpl').value.trim() || ZIP_PRESETS.sinhtest.out_tpl,
          pad: $('tgZipPad').value || '3',
        };
        $('tgZipLayout').value = 'custom';
        scheduleDraftSave();
        zipBd.classList.add('hidden');
        showToast('Đã lưu cấu hình thư mục .zip!');
      };
    }

    // ---------- AI Test Architect: Gemini + Smart Offline Sample Parser ----------
    const isIntStr = (s) => /^-?\d+$/.test(s);
    const isFltStr = (s) => /^-?\d+\.\d+$/.test(s);
    const detectCharset = (s) => {
      if (/^[01]+$/.test(s)) return 'binary';
      if (/^[0-9]+$/.test(s)) return 'digits';
      if (/^[a-z]+$/.test(s)) return 'lower';
      if (/^[A-Z]+$/.test(s)) return 'upper';
      if (/^[a-zA-Z]+$/.test(s)) return 'alpha';
      return 'custom';
    };
    const isPermArr = (nums) => {
      const n = nums.length;
      if (n < 2) return false;
      const set = new Set(nums);
      if (set.size !== n) return false;
      const mn = Math.min(...nums), mx = Math.max(...nums);
      return (mn === 1 && mx === n) || (mn === 0 && mx === n - 1);
    };
    const inferRange = (nums) => {
      const mn = Math.min(...nums), mx = Math.max(...nums);
      const lo = mn < 0 ? Math.min(-100, Math.floor(mn * 2)) : (mn === 0 ? 0 : 1);
      const hi = Math.max(10, Math.min(1000000000, mx <= 10 ? 100 : mx <= 100 ? 1000 : mx * 10));
      return [lo, hi];
    };

    function inferBlocksFromSample(rawText) {
      const lines = String(rawText || '').replace(/\r/g, '').split('\n').map((l) => l.trim()).filter(Boolean);
      const blocks = [];
      const vars = {};
      const varNames = ['n', 'm', 'k', 'q', 'p', 'x', 'y'];
      let vi = 0;
      const nextVar = () => varNames[vi++] || `v${vi}`;

      let i = 0;
      while (i < lines.length) {
        const toks = lines[i].split(/\s+/);
        const rest = lines.slice(i + 1);

        // Case 1: n (or n m) followed by tree edges (n-1 rows of 2 or 3 ints) or graph edges (m rows)
        if (toks.length === 1 && isIntStr(toks[0])) {
          const n = parseInt(toks[0], 10);
          if (n >= 2 && rest.length >= n - 1 && rest.slice(0, n - 1).every((r) => {
            const p = r.split(/\s+/);
            return (p.length === 2 || p.length === 3) && p.every(isIntStr) && +p[0] >= 0 && +p[0] <= n && +p[1] >= 0 && +p[1] <= n;
          })) {
            const edgeRows = rest.slice(0, n - 1).map((r) => r.split(/\s+/).map(Number));
            const weighted = edgeRows.every((r) => r.length === 3);
            const oneIdx = edgeRows.every((r) => r[0] >= 1 && r[1] >= 1);
            blocks.push({ id: `ai_b${uidCounter++}`, type: 'int', name: 'n', min: Math.max(2, Math.min(n, 5)), max: Math.max(n, 20), scale: true, sameLine: false, open: false });
            blocks.push({ id: `ai_b${uidCounter++}`, type: 'tree', nExpr: 'n', weighted, wMin: 1, wMax: 100, style: 'random', oneIndexed: oneIdx, open: false });
            i += n;
            continue;
          }
          // Single int followed by array of length n on next line
          if (n >= 2 && rest.length >= 1) {
            const nextToks = rest[0].split(/\s+/);
            if (nextToks.length === n && nextToks.every(isIntStr)) {
              const vals = nextToks.map(Number);
              blocks.push({ id: `ai_b${uidCounter++}`, type: 'int', name: 'n', min: Math.min(n, 5), max: Math.max(n, 50), scale: true, sameLine: false, open: false });
              if (isPermArr(vals)) {
                blocks.push({ id: `ai_b${uidCounter++}`, type: 'perm', lenExpr: 'n', oneIndexed: Math.min(...vals) === 1, perLine: false, open: false });
              } else {
                const [lo, hi] = inferRange(vals);
                blocks.push({ id: `ai_b${uidCounter++}`, type: 'array', lenExpr: 'n', min: lo, max: hi, mode: 'random', perLine: false, open: false });
              }
              i += 2;
              continue;
            }
            // Single int followed by n lines of 2 ints -> pairs / points
            if (rest.length >= n && rest.slice(0, n).every((r) => { const p = r.split(/\s+/); return p.length === 2 && p.every(isIntStr); })) {
              const pairs = rest.slice(0, n).map((r) => r.split(/\s+/).map(Number));
              const hasNeg = pairs.some(([a, b]) => a < 0 || b < 0);
              const allVals = pairs.flat();
              const [lo, hi] = inferRange(allVals);
              blocks.push({ id: `ai_b${uidCounter++}`, type: 'int', name: 'n', min: Math.min(n, 5), max: Math.max(n, 30), scale: true, sameLine: false, open: false });
              if (hasNeg) blocks.push({ id: `ai_b${uidCounter++}`, type: 'points', countExpr: 'n', min: lo, max: hi, unique: true, open: false });
              else blocks.push({ id: `ai_b${uidCounter++}`, type: 'pairs', countExpr: 'n', lo: Math.max(1, lo), hiExpr: String(Math.max(10, hi)), ordered: pairs.every(([a, b]) => a <= b), allowEq: true, open: false });
              i += 1 + n;
              continue;
            }
          }
          // Plain single int
          const nm = nextVar();
          vars[nm] = n;
          const [lo, hi] = inferRange([n]);
          blocks.push({ id: `ai_b${uidCounter++}`, type: 'int', name: nm, min: lo, max: hi, scale: true, sameLine: false, open: false });
          i++;
          continue;
        }

        // Case 2: Two ints "n m" followed by m graph edges OR n x m matrix OR array of length n
        if (toks.length === 2 && toks.every(isIntStr)) {
          const [a, b] = toks.map(Number);
          if (a >= 2 && b >= 1 && rest.length >= b && rest.slice(0, b).every((r) => {
            const p = r.split(/\s+/);
            return (p.length === 2 || p.length === 3) && p.every(isIntStr) && +p[0] >= 0 && +p[0] <= a && +p[1] >= 0 && +p[1] <= a;
          }) && (b !== a || !rest.slice(0, a).every((r) => r.split(/\s+/).length === b))) {
            const edgeRows = rest.slice(0, b).map((r) => r.split(/\s+/).map(Number));
            const weighted = edgeRows.every((r) => r.length === 3);
            const oneIdx = edgeRows.every((r) => r[0] >= 1 && r[1] >= 1);
            blocks.push({ id: `ai_b${uidCounter++}`, type: 'int', name: 'n', min: Math.max(2, Math.min(a, 5)), max: Math.max(a, 20), scale: true, sameLine: true, open: false });
            blocks.push({ id: `ai_b${uidCounter++}`, type: 'int', name: 'm', min: Math.max(1, Math.min(b, 5)), max: Math.max(b, 30), scale: true, sameLine: false, open: false });
            blocks.push({ id: `ai_b${uidCounter++}`, type: 'graph', nExpr: 'n', mExpr: 'm', directed: false, dag: false, weighted, wMin: 1, wMax: 100, connected: true, oneIndexed: oneIdx, open: false });
            i += 1 + b;
            continue;
          }
          if (a >= 1 && b >= 1 && rest.length >= a) {
            const matInt = rest.slice(0, a).every((r) => { const p = r.split(/\s+/); return p.length === b && p.every(isIntStr); });
            const matChr = rest.slice(0, a).every((r) => r.length === b && !/\s/.test(r));
            if (matInt) {
              const allV = rest.slice(0, a).flatMap((r) => r.split(/\s+/).map(Number));
              const [lo, hi] = inferRange(allV);
              blocks.push({ id: `ai_b${uidCounter++}`, type: 'int', name: 'n', min: Math.min(a, 2), max: Math.max(a, 8), scale: true, sameLine: true, open: false });
              blocks.push({ id: `ai_b${uidCounter++}`, type: 'int', name: 'm', min: Math.min(b, 2), max: Math.max(b, 8), scale: true, sameLine: false, open: false });
              blocks.push({ id: `ai_b${uidCounter++}`, type: 'matrix', rowsExpr: 'n', colsExpr: 'm', kind: 'int', min: lo, max: hi, chars: '.#', open: false });
              i += 1 + a;
              continue;
            }
            if (matChr) {
              const chars = Array.from(new Set(rest.slice(0, a).join(''))).join('') || '.#';
              blocks.push({ id: `ai_b${uidCounter++}`, type: 'int', name: 'n', min: Math.min(a, 2), max: Math.max(a, 8), scale: true, sameLine: true, open: false });
              blocks.push({ id: `ai_b${uidCounter++}`, type: 'int', name: 'm', min: Math.min(b, 2), max: Math.max(b, 8), scale: true, sameLine: false, open: false });
              blocks.push({ id: `ai_b${uidCounter++}`, type: 'matrix', rowsExpr: 'n', colsExpr: 'm', kind: 'char', min: 0, max: 1, chars, open: false });
              i += 1 + a;
              continue;
            }
          }
          // "n k" followed by array of length n!
          if (a >= 2 && rest.length >= 1) {
            const nextToks = rest[0].split(/\s+/);
            if (nextToks.length === a && nextToks.every(isIntStr)) {
              const vals = nextToks.map(Number);
              const [lo, hi] = inferRange(vals);
              blocks.push({ id: `ai_b${uidCounter++}`, type: 'int', name: 'n', min: Math.min(a, 5), max: Math.max(a, 50), scale: true, sameLine: true, open: false });
              blocks.push({ id: `ai_b${uidCounter++}`, type: 'int', name: 'k', min: 1, max: Math.max(b, 20), scale: true, sameLine: false, open: false });
              blocks.push({ id: `ai_b${uidCounter++}`, type: 'array', lenExpr: 'n', min: lo, max: hi, mode: 'random', perLine: false, open: false });
              i += 2;
              continue;
            }
          }
        }

        // Case 3: Multi-int line (2..4 ints inline)
        if (toks.length >= 2 && toks.length <= 4 && toks.every(isIntStr)) {
          toks.forEach((tk, idx) => {
            const val = parseInt(tk, 10);
            const [lo, hi] = inferRange([val]);
            blocks.push({ id: `ai_b${uidCounter++}`, type: 'int', name: nextVar(), min: lo, max: hi, scale: true, sameLine: idx < toks.length - 1, open: false });
          });
          i++;
          continue;
        }

        // Case 4: Long int array on a single line (without leading n)
        if (toks.length >= 4 && toks.every(isIntStr)) {
          const vals = toks.map(Number);
          const [lo, hi] = inferRange(vals);
          blocks.push({ id: `ai_b${uidCounter++}`, type: 'array', lenExpr: `${Math.max(3, vals.length - 2)}..${vals.length + 5}`, min: lo, max: hi, mode: isPermArr(vals) ? 'perm' : 'random', perLine: false, open: false });
          i++;
          continue;
        }

        // Case 5: Single float
        if (toks.length === 1 && isFltStr(toks[0])) {
          const dec = (toks[0].split('.')[1] || '').length;
          blocks.push({ id: `ai_b${uidCounter++}`, type: 'float', name: nextVar(), min: 0, max: Math.max(100, Math.ceil(Number(toks[0]) * 5)), decimals: Math.min(6, Math.max(1, dec)), sameLine: false, open: false });
          i++;
          continue;
        }

        // Case 6: String line
        const s = toks[0];
        if (toks.length === 1) {
          const isParens = /^[()]+$/.test(s);
          const cs = detectCharset(s);
          blocks.push({
            id: `ai_b${uidCounter++}`,
            type: 'string',
            lenExpr: vars.n === s.length ? 'n' : `${Math.max(3, s.length - 2)}..${Math.max(8, s.length + 6)}`,
            charset: isParens ? 'custom' : cs,
            style: isParens ? 'parens' : 'random',
            customChars: isParens ? '()' : (cs === 'custom' ? Array.from(new Set(s)).join('') : 'abc'),
            open: false,
          });
          i++;
          continue;
        }

        i++;
      }
      return {
        summary: blocks.length ? `Nhận diện nhanh ${blocks.length} khối từ test mẫu (Offline).` : 'Chưa nhận diện rõ cấu trúc — hãy dùng AI đọc & ráp test.',
        blocks,
      };
    }

    function parseSciNum(raw) {
      const s = String(raw || '').replace(/[\s,._]/g, '').replace(/\\le|<=|≤/g, '');
      const pow = s.match(/^10\^\{?(\d+)\}?$/i);
      if (pow) return Math.pow(10, parseInt(pow[1], 10));
      const sci = s.match(/^(\d+(?:\.\d+)?)e\+?(\d+)$/i);
      if (sci) return Math.round(parseFloat(sci[1]) * Math.pow(10, parseInt(sci[2], 10)));
      const num = parseInt(s, 10);
      return Number.isFinite(num) ? num : null;
    }

    function parseSubtasksFromSpec(specText, baseBlocks) {
      const lines = String(specText || '').replace(/\r/g, '').split('\n').map((l) => l.trim()).filter(Boolean);
      const parsed = [];
      for (const line of lines) {
        // Match: "Subtask 1 (30 điểm): $n \le 1000$" OR "Sub 2: 30% | k = n" OR "Subtask 3 (40%): Không có ràng buộc gì thêm"
        const m = line.match(/^(?:sub(?:task)?\s*\d+)\s*(?:\(\s*([\d.,]+)\s*(?:điểm|đ|%|pt|pts)?\s*\)|[:\-|]\s*([\d.,]+)\s*(?:điểm|đ|%|pt|pts)\b)?\s*[:\-|]?\s*(.*)$/i);
        if (!m) continue;
        const ptsRaw = m[1] || m[2] || '';
        const pts = ptsRaw ? parseFloat(ptsRaw.replace(',', '.')) : NaN;
        const cond = (m[3] || '').replace(/^\|\s*/, '').trim();
        parsed.push({ pts, cond, raw: line });
      }
      if (parsed.length < 2) return [];

      // Normalize weights to sum = 100%
      const validPts = parsed.filter((p) => Number.isFinite(p.pts) && p.pts > 0);
      let pcts;
      if (validPts.length === parsed.length) {
        const sum = parsed.reduce((a, p) => a + p.pts, 0) || 1;
        pcts = parsed.map((p) => Math.max(1, Math.round((p.pts / sum) * 100)));
      } else {
        const base = Math.floor(100 / parsed.length);
        pcts = parsed.map(() => base);
      }
      const diff = 100 - pcts.reduce((a, b) => a + b, 0);
      pcts[pcts.length - 1] = Math.max(1, pcts[pcts.length - 1] + diff);

      // Extract global constraints (fallback when subtask is "không có ràng buộc gì thêm")
      const fullSpec = String(specText || '');
      const applyCondToBlocks = (blocks, condStr) => {
        const cloned = JSON.parse(JSON.stringify(blocks || []));
        cloned.forEach((b) => { b.id = `ai_s${uidCounter++}`; });
        const norm = condStr.replace(/\\le/g, '<=').replace(/≤/g, '<=').replace(/\\ge/g, '>=').replace(/≥/g, '>=').replace(/\$/g, '');
        const isFull = /không có ràng buộc|full|tất cả|mặc định/i.test(norm);
        const globalPart = fullSpec.split(/^\s*subtask\s*:/im)[0] || fullSpec;
        const src = isFull ? globalPart.replace(/\\le/g, '<=').replace(/≤/g, '<=').replace(/\$/g, '') : norm;

        // Apply upper bounds like "n <= 1000", "k <= n <= 10^5", "a_i <= 10^4"
        const varBounds = {};
        const bRe = /([a-zA-Z_][a-zA-Z0-9_]*)\s*<=\s*(10\^\{?\d+\}?|\d+(?:e\d+)?|\d+)/g;
        let bm;
        while ((bm = bRe.exec(src)) !== null) {
          const v = parseSciNum(bm[2]);
          const key = bm[1].toLowerCase();
          if (v !== null && v > 0) varBounds[key] = Math.max(varBounds[key] || 0, v);
        }
        // Apply equality rules like "k = n" or "m = n"
        const eqPairs = [];
        const eqRe = /\b([a-zA-Z])\s*=\s*([a-zA-Z])\b/g;
        let em;
        while ((em = eqRe.exec(norm)) !== null) {
          eqPairs.push([em[1].toLowerCase(), em[2].toLowerCase()]);
        }
        // Apply matched bounds to int / array / tree / graph blocks
        cloned.forEach((b) => {
          if (b.type === 'int') {
            const nm = String(b.name || '').toLowerCase();
            if (varBounds[nm] !== undefined) {
              b.max = Math.max(b.min || 1, varBounds[nm]);
              if (b.max >= 1000 && (b.min || 1) < 5) b.min = Math.min(b.max, 5);
            }
          } else if (b.type === 'array') {
            if (varBounds.a_i !== undefined || varBounds.ai !== undefined) {
              const av = varBounds.a_i ?? varBounds.ai;
              b.max = Math.max(b.min || 0, av);
            }
          }
        });

        let py = exportGenPy(cloned);
        eqPairs.forEach(([lhs, rhs]) => {
          // Replace e.g. "k = random.randint(...)" with "k = n" when rhs already exists!
          const rx = new RegExp(`^(\\s*)${lhs}\\s*=\\s*random\\.randint\\([^)]*\\)`, 'm');
          if (rx.test(py) && new RegExp(`\\b${rhs}\\s*=`).test(py)) {
            py = py.replace(rx, `$1${lhs} = ${rhs}`);
          }
        });
        return { blocks: cloned, genPy: py, desc: condStr };
      };

      return parsed.map((p, i) => {
        const res = applyCondToBlocks(baseBlocks, p.cond);
        return {
          name: `Sub ${i + 1}`,
          pct: pcts[i],
          desc: res.desc,
          blocks: res.blocks,
          genPy: res.genPy,
        };
      });
    }

    const aiBd = $('tgAiModalBd');
    const aiStatus = $('tgAiStatus');
    const setAiStatus = (txt, cls) => {
      if (!aiStatus) return;
      if (!txt) { aiStatus.classList.add('hidden'); return; }
      aiStatus.className = `tg-ai-status${cls ? ' ' + cls : ''}`;
      aiStatus.innerHTML = txt;
    };
    const applyAiResult = (data) => {
      const wantSubs = $('tgAiOptSubtasks') ? $('tgAiOptSubtasks').checked : true;
      const wantBlocks = $('tgAiOptBlocks').checked;
      const wantPy = $('tgAiOptPy').checked;
      const wantJsCpp = $('tgAiOptJsCpp').checked;
      pushHistory();
      if (data.code && !qc) $('tgCode').value = data.code;

      const specSubs = wantSubs && (!Array.isArray(data.subtasks) || data.subtasks.length < 2)
        ? parseSubtasksFromSpec($('tgAiSpec').value, Array.isArray(data.blocks) && data.blocks.length ? data.blocks : state.blocks)
        : [];
      const finalSubs = wantSubs
        ? (Array.isArray(data.subtasks) && data.subtasks.length >= 2 ? data.subtasks : specSubs)
        : [];

      if (finalSubs.length >= 2) {
        state.useSubtasks = true;
        state.subtasks = finalSubs.map((s, i) => ({
          id: `sub_${uidCounter++}_${i}`,
          pct: Math.max(1, Number(s.pct) || Math.round(100 / finalSubs.length)),
          blocks: wantBlocks && Array.isArray(s.blocks) && s.blocks.length
            ? JSON.parse(JSON.stringify(s.blocks))
            : JSON.parse(JSON.stringify(data.blocks || state.blocks)),
          cgPyCode: wantPy && s.genPy ? s.genPy : '',
          cgPyCustom: Boolean(wantPy && s.genPy),
          cgJsCode: wantJsCpp && s.genJs ? s.genJs : state.cgJsCode,
          cgCppCode: wantJsCpp && s.genCpp ? s.genCpp : '',
          cgCppCustom: Boolean(wantJsCpp && s.genCpp),
        }));
        state.activeSubIdx = 0;
        loadActiveSubIntoCanvas();
        state.cacheTests = [];
      } else {
        if (wantBlocks && Array.isArray(data.blocks) && data.blocks.length) {
          state.blocks = data.blocks;
          state.cacheTests = [];
        }
        if (wantPy && data.genPy) {
          state.cgPyCode = data.genPy;
          state.cgPyCustom = true;
        }
        if (wantJsCpp) {
          if (data.genJs) state.cgJsCode = data.genJs;
          if (data.genCpp) { state.cgCppCode = data.genCpp; state.cgCppCustom = true; }
        }
        syncBlocksToActiveSub();
      }

      renderSubtaskBar();
      renderBlocks();
      if (wantPy && !wantBlocks && (data.genPy || (finalSubs[0] && finalSubs[0].genPy))) {
        state.mode = 'codegen';
        state.cgLang = 'py';
        syncModeUI();
      } else if (state.mode === 'codegen') {
        syncModeUI();
      }
      scheduleDraftSave();
      return finalSubs;
    };
    const openAiModal = () => {
      try {
        const ctx = JSON.parse(localStorage.getItem('pokelab_testgen_context_v1') || 'null');
        if (ctx) {
          if (!$('tgAiSampleInp').value.trim() && ctx.sampleInput) $('tgAiSampleInp').value = ctx.sampleInput;
          if (!$('tgAiSampleOut').value.trim() && ctx.sampleOutput) $('tgAiSampleOut').value = ctx.sampleOutput;
          if (!$('tgAiSpec').value.trim()) {
            const parts = [];
            if (ctx.title) parts.push(`Bài: ${ctx.title}`);
            if (ctx.inputSpec) parts.push(`Input: ${ctx.inputSpec}`);
            if (ctx.constraints) parts.push(`Ràng buộc: ${ctx.constraints}`);
            if (ctx.subtasks) parts.push(`Subtask:\n${ctx.subtasks}`);
            $('tgAiSpec').value = parts.join('\n');
          }
        }
      } catch {}
      setAiStatus('', '');
      aiBd.classList.remove('hidden');
      $('tgAiSampleInp').focus();
    };
    if ($('tgAiOpenBtn')) $('tgAiOpenBtn').onclick = openAiModal;
    if ($('tgAiModalClose')) $('tgAiModalClose').onclick = () => aiBd.classList.add('hidden');
    if (aiBd) aiBd.addEventListener('click', (e) => { if (e.target === aiBd) aiBd.classList.add('hidden'); });
    if ($('tgAiOfflineBtn')) {
      $('tgAiOfflineBtn').onclick = () => {
        const sample = $('tgAiSampleInp').value;
        if (!sample.trim()) { setAiStatus('<i class="fa-solid fa-circle-exclamation"></i> Hãy dán test mẫu (.INP) trước.', 'err'); return; }
        const res = inferBlocksFromSample(sample);
        if (!res.blocks.length) { setAiStatus(`<i class="fa-solid fa-circle-exclamation"></i> ${esc(res.summary)}`, 'err'); return; }
        const appliedSubs = applyAiResult({ blocks: res.blocks, genPy: exportGenPy(res.blocks) });
        const msg = appliedSubs && appliedSubs.length >= 2
          ? `Đã tự chia ${appliedSubs.length} subtask (${appliedSubs.map((s) => s.pct + '%').join(' · ')}) & ráp ${res.blocks.length} khối!`
          : res.summary;
        setAiStatus(`<i class="fa-solid fa-circle-check"></i> ${esc(msg)}`, 'ok');
        showToast(msg);
        setTimeout(() => aiBd.classList.add('hidden'), 650);
      };
    }
    if ($('tgAiRunBtn')) {
      $('tgAiRunBtn').onclick = async () => {
        const sampleInput = $('tgAiSampleInp').value.trim();
        const sampleOutput = $('tgAiSampleOut').value.trim();
        const inputSpec = $('tgAiSpec').value.trim();
        if (!sampleInput && !inputSpec) {
          setAiStatus('<i class="fa-solid fa-circle-exclamation"></i> Hãy dán test mẫu (.INP) hoặc mô tả Input.', 'err');
          return;
        }
        const btn = $('tgAiRunBtn');
        btn.disabled = true;
        btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i><span>AI đang phân tích…</span>';
        setAiStatus('<i class="fa-solid fa-wand-magic-sparkles"></i> Đang gửi test mẫu cho Gemini đọc &amp; tự chia Subtask + ráp khối + viết code…', '');
        try {
          const resp = await fetch(`${apiBase}/api/ai-testgen`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ sampleInput, sampleOutput, inputSpec, subtasks: inputSpec, code: ($('tgCode').value || '').trim() }),
          });
          const data = await resp.json().catch(() => ({}));
          if (!resp.ok || !data.ok) {
            throw new Error(data.error || `HTTP ${resp.status}`);
          }
          const appliedSubs = applyAiResult(data);
          const msg = appliedSubs && appliedSubs.length >= 2
            ? `${data.summary} (${appliedSubs.map((s) => s.pct + '%').join(' · ')})`
            : data.summary;
          setAiStatus(`<i class="fa-solid fa-circle-check"></i> ${esc(msg)} (${esc(data.model || 'Gemini')})`, 'ok');
          showToast(msg);
          setTimeout(() => aiBd.classList.add('hidden'), 750);
        } catch (err) {
          const msg = err.message || String(err);
          setAiStatus(`<i class="fa-solid fa-triangle-exclamation"></i> ${esc(msg)} — Bạn có thể bấm <b>Phân tích nhanh (Offline)</b> để tự ráp ngay!`, 'err');
        } finally {
          btn.disabled = false;
          btn.innerHTML = '<i class="fa-solid fa-wand-magic-sparkles"></i><span>AI đọc &amp; ráp test</span>';
        }
      };
    }

    syncWrapUI();
    if (!qc) {
      try {
        const saved = localStorage.getItem(DRAFT_KEY);
        if (saved && applySnapshot(saved)) {
          restored = true;
          showToast('Đã khôi phục bản nháp gần nhất');
        }
      } catch {}
    }
    updateUndoButtons();
    if (!restored) {
      syncSolUI();
      renderSubtaskBar();
      renderBlocks();
    }

    // Lightweight read-only bridge for Stress Test, Verify Samples & Full Contest Package
    window.__tgBridge = {
      getState: () => ({
        code: ($('tgCode').value || 'PROB').trim().replace(/[^a-zA-Z0-9_-]/g, '').toUpperCase() || 'PROB',
        count: Math.max(1, Math.min(200, Number($('tgCount').value) || 20)),
        timeLimit: Math.max(0.5, Math.min(30, Number($('tgTimeLimit').value) || 10)),
        mode: state.mode,
        cgLang: state.cgLang,
        cgJsCode: state.cgJsCode,
        solMode: state.solMode,
        solCode: state.solMode === 'cpp' ? state.solCppCode : state.solMode === 'py' ? state.solPyCode : state.solJsCode,
        genPy: getGenPayload(null).gen,
        genLang: getGenPayload(null).gen_lang,
        serverOnline: Boolean(state.serverOnline),
      }),
      generateInput: (idx) => generateSingleInput(idx),
      selectPreviewTest: (idx) => {
        const n = Math.max(1, Math.min(200, Number($('tgCount').value) || 20));
        const clamped = Math.max(1, Math.min(n, Number(idx) || 1));
        state.pvIdx = clamped;
        const mid = Math.max(1, Math.ceil(n / 2));
        state.pvSlot = clamped === 1 ? 'first' : clamped === mid ? 'mid' : clamped === n ? 'last' : '';
        renderPreview();
        const row = $('tgTestList') && $('tgTestList').querySelector(`[data-ti="${clamped}"]`);
        if (row && typeof row.scrollIntoView === 'function') row.scrollIntoView({ block: 'nearest' });
      },
      refreshPreview: () => renderPreview(),
      runJs: (code, inputs, tl) => runJsSolution(code, inputs, tl),
      getApiBase: () => apiBase,
      getSid: () => SID,
      showToast: (msg) => showToast(msg),
    };
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
