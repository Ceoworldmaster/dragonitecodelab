"""Web sinh test chạy trên máy: python sinhtest.py
Cần Python 3.8+ (và g++ trong PATH nếu dùng C++)."""
import io
import json
import os
import re
import secrets
import shutil
import subprocess
import sys
import tempfile
import threading
import time
import webbrowser
import zipfile
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

PORT = 9999
# Thư mục chứa g++.exe (dùng khi PATH của Windows chưa có)
os.environ["PATH"] += os.pathsep + r"C:\Program Files\CodeBlocks\MinGW\bin"
TOKEN = secrets.token_hex(16)  # chặn trang web khác gửi code vào máy bạn

PAGE = r"""<!doctype html>
<html lang="vi"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>PokéLab · Phòng Sinh Test</title>
<link rel="icon" type="image/png" href="https://i.ibb.co/1JqVPFmb/logo.png">
<link href="https://fonts.googleapis.com/css2?family=Be+Vietnam+Pro:wght@400;600;700&family=JetBrains+Mono&family=Chakra+Petch:wght@600;700&display=swap" rel="stylesheet">
<style>
:root{color-scheme:light;--a:#0b6fd6;--bg:#ffffff;--card:#ffffff;--ink:#141a2e;--mute:#59617a;--line:#dde2ee;--nav-h:48px}
:root[data-world="sea"]{--a:#6a45d9}
:root[data-world="fire"]{--a:#cc3d28}
:root[data-world="night"]{--a:#8f6100}
*{box-sizing:border-box;scrollbar-width:thin;scrollbar-color:var(--a) transparent}
::-webkit-scrollbar{width:12px;height:12px}
::-webkit-scrollbar-track:vertical{background:linear-gradient(to right,transparent calc(50% - .5px),var(--line) calc(50% - .5px),var(--line) calc(50% + .5px),transparent calc(50% + .5px))}
::-webkit-scrollbar-track:horizontal{background:linear-gradient(to bottom,transparent calc(50% - .5px),var(--line) calc(50% - .5px),var(--line) calc(50% + .5px),transparent calc(50% + .5px))}
::-webkit-scrollbar-thumb{background:radial-gradient(circle 3.5px at center,var(--mute) 95%,transparent 100%) no-repeat;border:0}
::-webkit-scrollbar-thumb:hover,::-webkit-scrollbar-thumb:active{background:radial-gradient(circle 5px at center,var(--a) 95%,transparent 100%) no-repeat}
::-webkit-scrollbar-corner{background:transparent}
html,body{height:100%;margin:0}
html{background:var(--bg)}
body{color:var(--ink);font:14px/1.5 "Be Vietnam Pro",system-ui,sans-serif;background:transparent;display:flex;flex-direction:column;overflow:hidden;isolation:isolate}
body::before{content:"";position:fixed;inset:-36px;z-index:-1;pointer-events:none;background:linear-gradient(#1b2a5a0c 1px,#0000 1px) 0 0/36px 36px,linear-gradient(90deg,#1b2a5a0c 1px,#0000 1px) 0 0/36px 36px;transform:translate3d(var(--gx,0px),var(--gy,0px),0);will-change:transform}
h1,h2,button,nav b{font-family:"Chakra Petch","Be Vietnam Pro",sans-serif}
h2{margin:0 0 10px;font-size:1.05rem}
p{color:var(--mute);margin:4px 0 12px;font-size:13px}

/* Thanh nav mảnh, hiện đại */
nav{height:var(--nav-h);flex:none;z-index:20;display:flex;align-items:center;gap:14px;padding:0 18px;background:#ffffffeb;backdrop-filter:blur(10px);border-bottom:1px solid var(--line)}
.brand{display:flex;align-items:center;gap:9px;margin-right:auto}
.core{flex:none;width:22px;height:25px;clip-path:polygon(50% 0,100% 25%,100% 75%,50% 100%,0 75%,0 25%);background:conic-gradient(var(--a),var(--card),var(--a),var(--card),var(--a));animation:spin 14s linear infinite}
.busy .core{animation-duration:.8s}
@keyframes spin{to{transform:rotate(360deg)}}
nav b{font-size:1.05rem;color:var(--a);letter-spacing:.3px}
nav .pill{font-size:12px;font-weight:600;padding:2px 10px;border-radius:999px;background:#00000008;color:var(--ink);border:1px solid var(--line)}
nav .pill span{color:var(--a)}
.worlds{position:relative;display:flex;border:1px solid var(--line);padding:2px;border-radius:6px;background:var(--bg)}
.worlds i{position:absolute;top:2px;left:2px;width:28px;height:24px;border-radius:4px;background:var(--a);transition:transform .25s ease}
nav .worlds button{position:relative;width:28px;height:24px;padding:0;border:0;background:none;clip-path:none;color:var(--ink);font-size:11px;display:grid;place-items:center}
nav .worlds button[aria-pressed=true]{color:#fff}

/* Bố cục chia đôi: Trái cố định, Phải cuộn độc lập */
.layout{flex:1;min-height:0;display:grid;grid-template-columns:minmax(0,1fr) 420px;max-width:1680px;width:100%;margin:0 auto}
.left-pane{height:100%;overflow-y:auto;padding:16px 20px;display:flex;flex-direction:column;gap:14px}
aside{height:100%;overflow-y:auto;padding:16px 20px;border-left:1px solid var(--line);background:#ffffffcc;backdrop-filter:blur(4px)}

section{background:var(--card);border:1px solid var(--line);border-top:2px solid var(--a);padding:14px 16px}
.grid{display:grid;gap:14px;grid-template-columns:repeat(auto-fit,minmax(170px,1fr))}
.editors{display:grid;gap:14px;grid-template-columns:repeat(auto-fit,minmax(min(380px,100%),1fr));flex:1;min-height:320px}
label{font-weight:600;font-size:13px}
input[type=text],input[type=number],select.ctrl{display:block;width:100%;margin-top:5px;padding:8px 10px;font:inherit;color:inherit;background:var(--bg);border:1px solid var(--line)}
input:focus,button:focus-visible,select:focus-visible{outline:2px solid var(--a);outline-offset:2px}

.editor{background:#fff;border:1px solid var(--line);border-top:2px solid var(--a);display:flex;flex-direction:column;min-height:320px;--fs:13px}
.bar{display:flex;justify-content:space-between;align-items:center;gap:8px;padding:6px 12px;background:#f8f9fc;font-weight:600;font-size:13px;border-bottom:1px solid var(--line)}
.bar-tools{display:flex;align-items:center;gap:6px;flex-wrap:wrap}
.bar input{position:absolute;opacity:0;width:1px;height:1px}
.bar label{border:1px solid var(--line);background:#fff;padding:2px 9px;cursor:pointer;font-size:12px;font-weight:600;border-radius:3px}
.bar label:hover{border-color:var(--a);color:var(--a)}
.bar label:focus-within{outline:2px solid var(--a)}
.lang{border:1px solid var(--line);background:#fff;color:var(--ink);padding:2px 6px;font:600 12px/1.3 "Be Vietnam Pro",sans-serif;border-radius:3px;cursor:pointer}
.lang:hover{border-color:var(--a);color:var(--a)}

.zoom{display:inline-flex;align-items:center;border:1px solid var(--line);background:#fff;border-radius:3px;overflow:hidden}
.zoom button{padding:2px 7px;border:0;background:none;color:var(--ink);font:600 12px/1.3 "JetBrains Mono",monospace;clip-path:none}
.zoom button:hover:not(:disabled){background:#00000008;color:var(--a);filter:none}
.zoom .zval{min-width:36px;text-align:center;font:600 11px/1.3 "JetBrains Mono",monospace;color:var(--mute);border-inline:1px solid var(--line);cursor:pointer;padding:2px 4px;user-select:none}
.zoom .zval:hover{color:var(--a)}

button{font-weight:600;font-size:14px;padding:9px 18px;border:1px solid var(--a);background:var(--a);color:#fff;cursor:pointer;clip-path:polygon(8px 0,100% 0,100% calc(100% - 8px),calc(100% - 8px) 100%,0 100%,0 8px)}
button.alt{background:var(--line);color:var(--ink);border-color:var(--line)}
button:hover:not(:disabled){filter:brightness(1.1)}
button:disabled{opacity:.45;cursor:not-allowed}
button.small{padding:3px 10px;font-size:12px;clip-path:none;border-radius:3px}

/* Panel cài đặt cấu trúc ZIP */
.zip-cfg{margin:0 0 14px;padding:12px;background:#f8f9fc;border:1px solid var(--line);border-top:2px solid var(--a);display:flex;flex-direction:column;gap:10px}
.zip-cfg label{font-size:12px;display:block}
.zip-cfg input[type=text],.zip-cfg select.ctrl{padding:6px 8px;font-size:12.5px;margin-top:4px;font-family:"JetBrains Mono",monospace}
.zip-cfg select.ctrl{font-family:"Be Vietnam Pro",sans-serif}
.zip-hint{font-size:11.5px;color:var(--mute);line-height:1.45}
.zip-hint code{background:#0000000b;padding:1px 4px;border-radius:3px;font-family:"JetBrains Mono",monospace;color:var(--ink)}
.zip-preview-title{font-size:12.5px;font-weight:700;color:var(--ink);margin-top:2px}
.zip-preview{font:12px/1.6 "JetBrains Mono",monospace;background:#fff;border:1px solid var(--line);border-radius:8px;padding:10px 12px;color:#334155;white-space:pre;overflow-x:auto}

.controls{display:flex;align-items:center;gap:12px;flex-wrap:wrap}
.actions{display:flex;gap:6px;flex-wrap:wrap;align-items:center}
.head{display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap}
.batch{margin-bottom:14px;padding-bottom:12px;border-bottom:1px dashed var(--line)}
.batch:last-child{border-bottom:0;margin-bottom:0}
.cells{display:flex;flex-wrap:wrap;gap:4px;margin-top:8px}
.cells button{width:34px;height:38px;padding:0;border:0;background:var(--c);color:#fff;font-size:12px;clip-path:polygon(50% 0,100% 25%,100% 75%,50% 100%,0 75%,0 25%)}
.cells button.on{background:var(--ink);color:#fff;transform:scale(1.06)}
.cells button:focus-visible{filter:brightness(1.3);text-decoration:underline}

aside pre{max-height:220px;overflow:auto;border:1px solid var(--line);background:#fff;color:#111;padding:10px;margin:4px 0 12px;font:12px/1.5 "JetBrains Mono",monospace;white-space:pre-wrap;word-break:break-all}
.view-box{margin-top:14px;padding-top:14px;border-top:2px solid var(--a)}
#msg{flex:1 1 280px;white-space:pre-wrap;overflow:auto;max-height:110px;margin:0;font:12.5px/1.5 "JetBrains Mono",monospace;color:var(--a)}
#msg.err{color:#c62828}

.code{position:relative;flex:1;min-height:280px;overflow:hidden;background:#fff}
.code pre,.code textarea{position:absolute;inset:0;width:100%;height:100%;margin:0;border:0;padding:10px 12px;font-family:"JetBrains Mono",Consolas,"Courier New",monospace;font-size:var(--fs,13px);line-height:1.55;white-space:pre;tab-size:4;letter-spacing:0;font-variant-ligatures:none}
.code pre{overflow:hidden;color:#000;padding-bottom:40px;padding-right:40px;pointer-events:none}
.code textarea{resize:none;overflow:auto;background:transparent;color:transparent;caret-color:#000;outline:none}
.code textarea::placeholder{color:#8890a4}
.code textarea::selection{background:#3d6be040;color:transparent}
.k{color:#000080;font-weight:bold}.c{color:#3c7a3c;font-style:italic}.s{color:#0000e0}.d{color:#008000}.m{color:#b00080}

@media(max-width:1000px){
  html,body{height:auto;overflow:auto}
  nav{position:sticky;top:0}
  .layout{grid-template-columns:minmax(0,1fr);height:auto}
  .left-pane,aside{height:auto;overflow:visible;border-left:0}
  aside{border-top:1px solid var(--line)}
  .code{height:320px}
}
@media(prefers-reduced-motion:reduce){*{animation:none!important;transition:none!important}}
[hidden]{display:none!important}
.sub-list{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;max-height:220px;overflow:auto;margin-top:10px}
.sub-row{display:flex;align-items:center;gap:8px;flex-wrap:wrap;padding:6px 8px;border:1px solid var(--line);background:#f8f9fc}
.sub-row input[type=number]{width:74px;margin:0;padding:4px 8px}
@media(max-width:700px){.sub-list{grid-template-columns:minmax(0,1fr)}}
.sub-row .has{color:var(--mute);font-size:12px;margin-right:auto}
</style>
<style id="pokelab-theme">
:root{
  --pk-red:#EF4444;--pk-gold:#F59E0B;--pk-blue:#2563EB;
  --a:#2563EB;--bg:#F4F6FB;--card:#FFFFFF;--ink:#0F172A;--mute:#64748B;--line:#E2E8F0;
  --code-bg:#F8FAFC;--code-ink:#0F172A;--code-caret:#2563EB;
  --syn-k:#1D4ED8;--syn-c:#64748B;--syn-s:#047857;--syn-d:#B45309;--syn-m:#BE185D;
  --poke-op:.22;
}
:root[data-world="sea"]{--a:#7C3AED}
:root[data-world="fire"]{--a:#EF4444}
:root[data-world="night"]{--a:#D97706}
:root[data-theme="dark"]{
  color-scheme:dark;
  --bg:#080D1A;--card:#0F172A;--ink:#F1F5F9;--mute:#8FA1BB;--line:rgba(148,163,184,.2);
  --code-bg:#0B1120;--code-ink:#E2E8F0;--code-caret:#60A5FA;
  --syn-k:#93C5FD;--syn-c:#64748B;--syn-s:#86EFAC;--syn-d:#FCD34D;--syn-m:#F9A8D4;
  --poke-op:.28;
}
body{
  background:
    radial-gradient(ellipse 70% 45% at 8% -4%,rgba(239,68,68,.08),transparent 58%),
    radial-gradient(ellipse 65% 45% at 92% 0%,rgba(37,99,235,.1),transparent 56%),
    radial-gradient(ellipse 50% 35% at 50% 102%,rgba(245,158,11,.06),transparent 58%),
    var(--bg)!important;
  color:var(--ink)!important;
  font-family:"Be Vietnam Pro",system-ui,sans-serif!important;
  transition:background-color .22s ease,color .22s ease;
}
:root[data-theme="dark"] body{
  background:
    radial-gradient(ellipse 75% 48% at 8% -4%,rgba(239,68,68,.14),transparent 58%),
    radial-gradient(ellipse 70% 48% at 92% 0%,rgba(59,130,246,.16),transparent 56%),
    radial-gradient(ellipse 55% 38% at 50% 104%,rgba(245,158,11,.08),transparent 60%),
    var(--bg)!important;
}
body::before{
  background:
    linear-gradient(color-mix(in srgb,var(--a) 8.5%,transparent) 1px,transparent 1px) 0 0/44px 44px,
    linear-gradient(90deg,color-mix(in srgb,var(--a) 8.5%,transparent) 1px,transparent 1px) 0 0/44px 44px!important;
}
body::after{
  content:"";position:fixed;right:-110px;bottom:-110px;width:320px;height:320px;border-radius:50%;
  border:32px solid rgba(239,68,68,.075);pointer-events:none;z-index:-1;
  background:
    radial-gradient(circle at center,transparent 0 42px,rgba(239,68,68,.075) 42px 58px,transparent 58px),
    linear-gradient(to bottom,transparent calc(50% - 12px),rgba(239,68,68,.075) calc(50% - 12px) calc(50% + 12px),transparent calc(50% + 12px));
}
@keyframes pkSwim{
  0%,100%{transform:translate3d(0,0,0) rotate(-3deg)}
  50%{transform:translate3d(12px,-16px,0) rotate(3deg)}
}
@keyframes pkBounce{
  0%,100%{transform:translateY(0)}
  50%{transform:translateY(-4px)}
}
.pk-bg-poke{
  position:fixed;pointer-events:none;z-index:-1;opacity:var(--poke-op);
  image-rendering:pixelated;filter:drop-shadow(0 6px 14px rgba(15,23,42,.2));
  animation:pkSwim var(--dur,16s) ease-in-out var(--delay,0s) infinite;
}
nav{
  background:color-mix(in srgb,var(--card) 86%,transparent)!important;
  border-bottom:1px solid var(--line)!important;
  box-shadow:0 4px 18px -12px rgba(15,23,42,.35);
  position:relative;
}
nav::before{
  content:"";position:absolute;left:0;right:0;top:0;height:3px;
  background:linear-gradient(90deg,#EF4444 0%,#F59E0B 46%,#3B82F6 100%);
}
.core{
  width:28px!important;height:28px!important;clip-path:none!important;border-radius:50%!important;
  border:2px solid #0F172A!important;animation:none!important;transition:transform .25s ease;
  background:
    radial-gradient(circle at center,#FFFFFF 0 3.4px,#0F172A 3.4px 5px,transparent 5px),
    linear-gradient(180deg,#EF4444 0 46%,#0F172A 46% 54%,#FFFFFF 54% 100%)!important;
  box-shadow:0 3px 10px rgba(239,68,68,.38);
}
.busy .core{animation:spin .9s linear infinite!important}
nav .brand:hover .core{transform:rotate(-18deg) scale(1.1)}
.pk-nav-sprite{
  width:30px;height:30px;image-rendering:pixelated;object-fit:contain;
  animation:pkBounce 2.6s ease-in-out infinite;
  filter:drop-shadow(0 2px 5px rgba(15,23,42,.25));
}
nav b{
  font-family:"Chakra Petch","Be Vietnam Pro",sans-serif!important;
  background:linear-gradient(90deg,#EF4444,#F59E0B 52%,#2563EB);
  -webkit-background-clip:text;background-clip:text;color:transparent!important;
  letter-spacing:.5px!important;
}
nav .pill{background:var(--bg)!important;border-color:var(--line)!important;color:var(--ink)!important}
aside{
  background:color-mix(in srgb,var(--card) 82%,transparent)!important;
  border-left:1px solid var(--line)!important;
}
section,.editor{
  background:var(--card)!important;
  border:1px solid var(--line)!important;
  border-top:3px solid var(--a)!important;
  border-radius:14px!important;
  box-shadow:0 8px 24px -16px rgba(15,23,42,.28);
  overflow:hidden;
  transition:border-color .18s ease,box-shadow .18s ease;
}
section:hover,.editor:hover{
  box-shadow:0 12px 28px -16px color-mix(in srgb,var(--a) 35%,transparent);
}
.bar,.zip-cfg,.sub-row{
  background:color-mix(in srgb,var(--bg) 78%,var(--card))!important;
  border-color:var(--line)!important;
}
.bar > span::before{
  content:"";display:inline-block;width:9px;height:9px;border-radius:50%;margin-right:6px;vertical-align:-1px;
  border:1.5px solid #0F172A;
  background:linear-gradient(180deg,#EF4444 0 48%,#FFFFFF 48% 100%);
}
.bar label,.lang,.zoom,.zip-preview,aside pre{
  background:var(--card)!important;
  border-color:var(--line)!important;
  color:var(--ink)!important;
  border-radius:8px!important;
}
input[type=text],input[type=number],select.ctrl{
  border-radius:9px!important;
  border-color:var(--line)!important;
  background:var(--bg)!important;
  color:var(--ink)!important;
}
button{
  clip-path:none!important;
  border-radius:9px!important;
  transition:transform .14s ease,filter .14s ease,background .14s ease,box-shadow .14s ease!important;
}
button:hover:not(:disabled){transform:translateY(-1px)}
button.alt{background:var(--bg)!important;border-color:var(--line)!important;color:var(--ink)!important}
button.alt:hover:not(:disabled){border-color:var(--a)!important;color:var(--a)!important}
.cells button{
  border-radius:10px!important;font-weight:700!important;
  box-shadow:0 2px 6px -2px rgba(15,23,42,.25);
}
.cells button.on{
  background:linear-gradient(135deg,#EF4444,#2563EB)!important;
  box-shadow:0 0 0 2px rgba(239,68,68,.35)!important;
}
/* Code editor fully follows Light / Dark mode! */
.code{
  background:var(--code-bg)!important;
  transition:background-color .22s ease;
}
.code pre{color:var(--code-ink)!important}
.code textarea{caret-color:var(--code-caret)!important}
.k{color:var(--syn-k)!important}.c{color:var(--syn-c)!important}.s{color:var(--syn-s)!important}.d{color:var(--syn-d)!important}.m{color:var(--syn-m)!important}
.pk-theme-toggle{
  width:32px;height:32px;padding:0!important;border-radius:9px!important;
  border:1px solid var(--line)!important;background:var(--bg)!important;color:var(--ink)!important;
  display:inline-grid;place-items:center;font-size:15px;cursor:pointer;
}
.pk-theme-toggle:hover{border-color:var(--a)!important;color:var(--a)!important}
</style>
<script>try{var _t=localStorage.getItem('printpdf_ui_theme_v1');if(!_t&&matchMedia('(prefers-color-scheme:dark)').matches)_t='dark';document.documentElement.dataset.theme=_t==='dark'?'dark':'light';}catch(e){}</script></head><body>

<nav>
  <div class="brand">
    <div class="core" aria-hidden="true"></div>
    <img class="pk-nav-sprite" src="https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/479.png" alt="" onerror="this.remove()">
    <b>POKÉLAB · SINH TEST</b>
  </div>
  <div class="pill">Tổng: <span id="badge">0</span> test</div>
  <button type="button" class="pk-theme-toggle" id="pkThemeBtn" title="Đổi giao diện Sáng / Tối" aria-label="Đổi giao diện Sáng / Tối">🌙</button>
  <div class="worlds" role="group" aria-label="Chọn màu">
    <i></i>
    <button data-w="meadow" title="Xanh lam">●</button>
    <button data-w="sea" title="Tím">▲</button>
    <button data-w="fire" title="Đỏ cam">■</button>
    <button data-w="night" title="Vàng">◆</button>
  </div>
</nav>

<main class="layout">
  <div class="left-pane">
    <section class="grid">
      <label>Mã bài<input type="text" id="code" value="MABAI" autocomplete="off"></label>
      <label><span id="n_label">Số test đợt này</span><input type="number" id="n" value="20" min="1" max="1000"></label>
      <label>Giới hạn chạy (giây)<input type="number" id="tl" value="10" min="0.5" max="300" step="0.5"></label>
      <label>Chế độ sinh<select id="mode" class="ctrl"><option value="single">1 file gen</option><option value="multi">Nhiều subtask (mỗi sub 1 gen)</option></select></label>
    </section>

    <section id="sub_panel" hidden>
      <div class="head">
        <b id="sub_sum"></b>
        <div class="actions">
          <button type="button" class="alt small" id="sub_add">+ Thêm subtask</button>
          <button type="button" class="alt small" id="sub_even">Chia đều %</button>
        </div>
      </div>
      <div class="sub-list" id="sub_list"></div>
    </section>

    <div class="controls">
      <button id="add">Sinh tiếp từ test 1</button>
      <pre id="msg" role="status"></pre>
    </div>

    <div class="editors" id="code-area">
      <div class="editor" data-ed="gen">
        <div class="bar">
          <span class="fname">gen.cpp</span>
          <div class="bar-tools">
            <select class="lang" id="gen_lang" aria-label="Ngôn ngữ gen">
              <option value="cpp">C++</option>
              <option value="py">Python</option>
            </select>
            <div class="zoom" title="Ctrl + cuộn chuột để thu phóng">
              <button type="button" data-z="-1" aria-label="Thu nhỏ">−</button>
              <span class="zval" title="Bấm để về 13px">13px</span>
              <button type="button" data-z="1" aria-label="Phóng to">+</button>
            </div>
            <label>Chọn file<input type="file" accept=".cpp,.cc,.cxx,.py" data-for="gen"></label>
          </div>
        </div>
        <div class="code"><pre aria-hidden="true"></pre><textarea wrap="off" id="gen" aria-label="Code sinh test" spellcheck="false" placeholder="Dán code sinh input của subtask này (in ra stdout hoặc MABAI.inp)"></textarea></div>
      </div>
      <div class="editor" data-ed="solve">
        <div class="bar">
          <span class="fname">solve.cpp</span>
          <div class="bar-tools">
            <select class="lang" id="solve_lang" aria-label="Ngôn ngữ solve">
              <option value="cpp">C++</option>
              <option value="py">Python</option>
            </select>
            <div class="zoom" title="Ctrl + cuộn chuột để thu phóng">
              <button type="button" data-z="-1" aria-label="Thu nhỏ">−</button>
              <span class="zval" title="Bấm để về 13px">13px</span>
              <button type="button" data-z="1" aria-label="Phóng to">+</button>
            </div>
            <label>Chọn file<input type="file" accept=".cpp,.cc,.cxx,.py" data-for="solve"></label>
          </div>
        </div>
        <div class="code"><pre aria-hidden="true"></pre><textarea wrap="off" id="solve" aria-label="Code giải chuẩn" spellcheck="false" placeholder="Dán code giải chuẩn (C++ hoặc Python)"></textarea></div>
      </div>
    </div>
  </div>

  <aside id="tests">
    <div class="head" style="margin-bottom:12px">
      <h2 id="title" style="margin:0">Bộ test (0)</h2>
      <div class="actions">
        <button id="zip_cfg_btn" class="alt small" title="Cấu hình thư mục xuất ZIP" aria-expanded="false">⚙ Cấu hình thư mục</button>
        <button id="zip" class="small" disabled>Tải zip</button>
        <button id="clear" class="alt small" disabled>Xóa hết</button>
      </div>
    </div>

    <div id="zip_cfg" class="zip-cfg" hidden>
      <label>Mẫu cấu trúc
        <select id="zip_preset" class="ctrl">
          <option value="themis">Themis chuẩn ({MABAI}/TEST{i}/{MABAI}.inp)</option>
          <option value="themis_noroot">Themis không thư mục gốc (TEST{i}/{MABAI}.inp)</option>
          <option value="flat">Phẳng - VNOJ / DMOJ ({i}.in, {i}.out)</option>
          <option value="inout">Chia thư mục in/ và out/</option>
          <option value="subtask">Chia theo Subtask (sub{sub}/test{j}/...)</option>
          <option value="custom">Tùy chỉnh…</option>
        </select>
      </label>
      <label>Đường dẫn file Input
        <input type="text" id="zip_inp" value="{MABAI}/TEST{i}/{MABAI}.inp" spellcheck="false">
      </label>
      <label>Đường dẫn file Output
        <input type="text" id="zip_out" value="{MABAI}/TEST{i}/{MABAI}.out" spellcheck="false">
      </label>
      <label>Định dạng số thứ tự (Zero-padding)
        <select id="zip_pad" class="ctrl">
          <option value="0">Không đệm (1, 2, …, 10)</option>
          <option value="2">2 chữ số (01, 02, …, 10)</option>
          <option value="3" selected>3 chữ số (001, 002, …, 010)</option>
          <option value="auto">Tự động theo tổng số test</option>
        </select>
      </label>
      <div class="zip-hint">
        Biến: <code>{MABAI}</code> mã bài, <code>{i}</code> STT test, <code>{sub}</code> subtask, <code>{j}</code> STT trong subtask.
      </div>
      <div class="zip-preview-title">Cấu trúc file nén bộ test (.zip)</div>
      <div class="zip-preview" id="zip_preview"></div>
    </div>

    <div id="list">Chưa có test nào.</div>
    <div id="view" class="view-box" hidden>
      <div class="head" style="margin-bottom:10px">
        <h2 id="vname" style="margin:0"></h2>
        <button id="delone" class="alt small">Xóa test này</button>
      </div>
      <div class="head"><b>Input</b><button class="alt small" data-copy="vinp">Copy</button></div>
      <pre id="vinp"></pre>
      <div class="head"><b>Output</b><button class="alt small" data-copy="vout">Copy</button></div>
      <pre id="vout"></pre>
    </div>
  </aside>
</main>

<script>
const $ = id => document.getElementById(id);
const colors = ["#3d4ed8", "#0f7b6c", "#a8481f", "#8a3aa8", "#8a6a00", "#b02a55"];
let total = 0, sel = -1, busy = false;
let multi = false, cur = 0, single = {gen: "", lang: "cpp"};
let subs = [{gen: "", lang: "cpp", pct: 50}, {gen: "", lang: "cpp", pct: 50}];

const ZIP_PRESETS = {
  themis:        { inp: "{MABAI}/TEST{i}/{MABAI}.inp", out: "{MABAI}/TEST{i}/{MABAI}.out" },
  themis_noroot: { inp: "TEST{i}/{MABAI}.inp",         out: "TEST{i}/{MABAI}.out" },
  flat:          { inp: "{i}.in",                      out: "{i}.out" },
  inout:         { inp: "in/{i}.in",                   out: "out/{i}.out" },
  subtask:       { inp: "sub{sub}/test{j}/{MABAI}.inp", out: "sub{sub}/test{j}/{MABAI}.out" }
};

function fmtNum(num, pad, maxVal) {
  let w = 0;
  if (pad === "auto") w = String(Math.max(1, maxVal)).length;
  else w = parseInt(pad, 10) || 0;
  return w > 0 ? String(num).padStart(w, "0") : String(num);
}

function buildTreeLines(paths) {
  const root = new Map();
  for (const p of paths) {
    const parts = p.replace(/\\/g, "/").split("/").filter(Boolean);
    let cur = root;
    parts.forEach((part, idx) => {
      const isFile = idx === parts.length - 1;
      if (!cur.has(part)) cur.set(part, isFile ? null : new Map());
      if (!isFile && cur.get(part) instanceof Map) cur = cur.get(part);
    });
  }
  // Thêm mục "..." vào thư mục chứa nhiều test để giống cấu trúc mẫu
  function addEllipsis(node) {
    if (!(node instanceof Map)) return;
    const entries = [...node.entries()];
    if (entries.length === 1 && entries[0][1] instanceof Map) {
      addEllipsis(entries[0][1]);
    } else if (entries.length >= 2) {
      node.set("...", null);
    }
  }
  addEllipsis(root);

  const lines = [];
  function render(node, prefix) {
    const entries = [...node.entries()];
    entries.forEach(([name, child], idx) => {
      const last = idx === entries.length - 1;
      const branch = last ? "└── " : "├── ";
      const label = child instanceof Map ? name + "/" : name;
      lines.push(prefix + branch + label);
      if (child instanceof Map) {
        render(child, prefix + (last ? "    " : "│   "));
      }
    });
  }
  render(root, "");
  return lines;
}

function updateZipPreview() {
  const code = ($("code").value.trim() || "MABAI");
  const inpTpl = $("zip_inp").value.trim() || "{MABAI}/TEST{i}/{MABAI}.inp";
  const outTpl = $("zip_out").value.trim() || "{MABAI}/TEST{i}/{MABAI}.out";
  const pad = $("zip_pad").value;
  const maxN = Math.max(total, 10);
  const rep = (tpl, idx) => tpl
    .replaceAll("{MABAI}", code)
    .replaceAll("{code}", code)
    .replaceAll("{i}", fmtNum(idx, pad, maxN))
    .replaceAll("{sub}", "1")
    .replaceAll("{j}", fmtNum(idx, pad, maxN));

  const samplePaths = [rep(inpTpl, 1), rep(outTpl, 1), rep(inpTpl, 2), rep(outTpl, 2)];
  const lines = [`${code}.zip`, ...buildTreeLines(samplePaths)];
  $("zip_preview").textContent = lines.join("\n");
  try {
    localStorage.setItem("zip_cfg", JSON.stringify({
      preset: $("zip_preset").value, inp: inpTpl, out: outTpl, pad
    }));
  } catch {}
}

$("zip_cfg_btn").onclick = () => {
  const open = $("zip_cfg").hidden;
  $("zip_cfg").hidden = !open;
  $("zip_cfg_btn").setAttribute("aria-expanded", String(open));
};

$("zip_preset").onchange = () => {
  const p = ZIP_PRESETS[$("zip_preset").value];
  if (p) {
    $("zip_inp").value = p.inp;
    $("zip_out").value = p.out;
  }
  updateZipPreview();
};

["zip_inp", "zip_out"].forEach(id => $(id).addEventListener("input", () => {
  const curInp = $("zip_inp").value.trim(), curOut = $("zip_out").value.trim();
  const match = Object.entries(ZIP_PRESETS).find(([, v]) => v.inp === curInp && v.out === curOut);
  $("zip_preset").value = match ? match[0] : "custom";
  updateZipPreview();
}));
$("zip_pad").onchange = updateZipPreview;
$("code").addEventListener("input", updateZipPreview);

try {
  const savedZip = JSON.parse(localStorage.getItem("zip_cfg") || "null");
  if (savedZip) {
    if (savedZip.preset) $("zip_preset").value = savedZip.preset;
    if (savedZip.inp) $("zip_inp").value = savedZip.inp.replaceAll("{code}", "{MABAI}");
    if (savedZip.out) $("zip_out").value = savedZip.out.replaceAll("{code}", "{MABAI}");
    if (savedZip.pad) $("zip_pad").value = savedZip.pad;
  }
} catch {}
updateZipPreview();

document.querySelectorAll("[type=file]").forEach(f => f.onchange = async () => {
  if (f.files[0]) {
    const file = f.files[0];
    const name = f.dataset.for;
    const langSel = $(name + "_lang");
    if (/\.py$/i.test(file.name)) langSel.value = "py";
    else if (/\.(cpp|cc|cxx)$/i.test(file.name)) langSel.value = "cpp";
    langSel.dispatchEvent(new Event("change"));
    const target = $(name);
    target.value = await file.text();
    target.dispatchEvent(new Event("input"));
  }
  f.value = "";
});

document.querySelectorAll("[data-copy]").forEach(btn => btn.onclick = async () => {
  const txt = $(btn.dataset.copy).textContent;
  try {
    await navigator.clipboard.writeText(txt);
    const old = btn.textContent;
    btn.textContent = "Đã copy!";
    setTimeout(() => btn.textContent = old, 1200);
  } catch {}
});

const SID = (globalThis.crypto && crypto.randomUUID)
  ? crypto.randomUUID()
  : (Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 12));

async function api(path, body = {}) {
  const r = await fetch(path, {
    method: "POST",
    headers: {"Content-Type": "application/json", "X-Token": "__TOKEN__", "X-Session": SID},
    body: JSON.stringify(Object.assign({}, body, {sid: SID}))
  });
  if (!r.ok) throw new Error(await r.text());
  return r;
}
const get = async (path, body) => (await api(path, body)).json();

// Tự động giải phóng RAM của phiên này ngay khi reload (F5) hoặc đóng tab
window.addEventListener("pagehide", () => {
  try {
    const payload = JSON.stringify({sid: SID});
    if (navigator.sendBeacon) {
      navigator.sendBeacon("/reset", new Blob([payload], {type: "application/json"}));
    }
  } catch {}
});

function button(text, cls, click) {
  const b = document.createElement("button");
  b.textContent = text; b.className = cls; b.onclick = click;
  return b;
}

function updateButtons() {
  document.querySelectorAll("main button:not([data-z]):not(#zip_cfg_btn)").forEach(b => b.disabled = busy);
  if (!busy) {
    $("zip").disabled = total === 0;
    $("clear").disabled = total === 0;
  }
}

function show(batches) {
  total = batches.reduce((x, y) => x + y, 0);
  let k = 0;
  $("list").replaceChildren(...batches.map((count, i) => {
    const box = document.createElement("div"), head = document.createElement("div"), cells = document.createElement("div");
    box.className = "batch"; head.className = "head"; cells.className = "cells";
    box.style.setProperty("--c", colors[i % colors.length]);
    const label = document.createElement("span");
    label.innerHTML = `<b>Subtask ${i + 1}</b> (${count} test)`;
    head.append(label, button("Xóa subtask", "alt small", () => {
      if (confirm(`Xóa cả ${count} test của subtask ${i + 1}?`)) remove("/delbatch", {i}, -1);
    }));
    for (let j = 0; j < count; j++, k++) {
      const n = k;
      const cell = button(n + 1, "", () => act("", () => open_(n)));
      cell.dataset.k = n;
      cells.append(cell);
    }
    box.append(head, cells);
    return box;
  }));
  if (!total) $("list").textContent = "Chưa có test nào.";
  $("badge").textContent = total;
  $("title").textContent = `Bộ test (${total})`;
  updateSubInfo();
  updateZipPreview();
  updateButtons();
}

async function open_(k) {
  sel = k >= 0 && total ? Math.min(k, total - 1) : -1;
  $("view").hidden = sel < 0;
  document.querySelectorAll(".cells button").forEach(c => c.classList.toggle("on", +c.dataset.k === sel));
  if (sel >= 0) {
    const t = await get("/view", {k: sel});
    $("vname").textContent = `Test ${sel + 1}`;
    $("vinp").textContent = t.inp;
    $("vout").textContent = t.out;
  }
  return "";
}

async function act(text, job) {
  busy = true;
  updateButtons();
  $("msg").classList.remove("err");
  $("msg").textContent = text;
  document.body.classList.toggle("busy", !!text);
  try {
    $("msg").textContent = await job();
  } catch (e) {
    $("msg").classList.add("err");
    $("msg").textContent = e.message;
  } finally {
    busy = false;
    document.body.classList.remove("busy");
    updateButtons();
  }
}

function remove(path, body, next) {
  act("Đang xóa…", async () => {
    show((await get(path, body)).batches);
    await open_(next);
    return "Đã xóa. Các test còn lại được đánh số lại liên tục.";
  });
}

$("delone").onclick = () => remove("/delete", {k: sel}, sel);
$("clear").onclick = () => { if (confirm("Xóa toàn bộ test?")) remove("/clear", {}, -1); };

$("add").onclick = () => {
  if (multi && total && !confirm(`Bộ ${total} test hiện có sẽ được thay bằng bộ mới. Tiếp tục?`)) return;
  act("Đang chuẩn bị… 0%", async () => {
  const body = {};
  for (const k of ["code", "n", "tl", "gen", "solve", "gen_lang", "solve_lang"]) body[k] = $(k).value;
  if (multi) body.subtasks = subs.map(s => ({gen: s.gen, gen_lang: s.lang, pct: s.pct}));
  if (!(multi ? subs.every(s => s.gen.trim()) : body.gen.trim()) || !body.solve.trim()) {
    throw new Error("Vui lòng nhập đầy đủ code gen (của mọi subtask) và solve.");
  }
  body.job = Date.now() + "-" + Math.random();  // mã đợt sinh, để hỏi đúng tiến độ
  let running = true;
  (async () => {
    while (running) {
      await new Promise(r => setTimeout(r, 300));
      try {
        const p = await get("/progress", {job: body.job});
        if (running && p.total) {
          $("msg").textContent = `Đang sinh test… ${Math.floor(p.done * 100 / p.total)}% (${p.done}/${p.total} test)`;
        }
      } catch {}
    }
  })();
  let res;
  try { res = await get("/add", body); }
  finally { running = false; }
  show(res.batches);
  await open_(body.subtasks ? 0 : total - +body.n);
  return "Xong." + (res.dup ? ` Lưu ý: đang có ${res.dup} test trùng input.` : "");
  });
};

$("zip").onclick = () => act("Đang nén…", async () => {
  const code = $("code").value.trim();
  const payload = {
    code,
    inp_tpl: $("zip_inp").value.trim(),
    out_tpl: $("zip_out").value.trim(),
    pad: $("zip_pad").value
  };
  const blob = await (await api("/zip", payload)).blob();
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = code + ".zip";
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  return `Đã tải ${a.download} gồm ${total} test.`;
});

const TOKEN_CPP = /(\/\/.*|\/\*[\s\S]*?(?:\*\/|$))|("(?:\\.|[^"\\\n])*"?|'(?:\\.|[^'\\\n])*'?)|(^[ \t]*#.*)|\b(alignas|auto|bool|break|case|catch|char|class|const|constexpr|continue|default|delete|do|double|else|enum|explicit|false|float|for|friend|goto|if|inline|int|long|namespace|new|nullptr|operator|private|protected|public|return|short|signed|sizeof|static|struct|switch|template|this|throw|true|try|typedef|typename|union|unsigned|using|virtual|void|while)\b|\b(\d[\w.']*)/gm;
const TOKEN_PY = /(#.*)|(\x22{3}[\s\S]*?(?:\x22{3}|$)|\x27{3}[\s\S]*?(?:\x27{3}|$)|"(?:\\.|[^"\\\n])*"?|'(?:\\.|[^'\\\n])*'?)|(@\w+)|\b(False|None|True|and|as|assert|async|await|break|class|continue|def|del|elif|else|except|finally|for|from|global|if|import|in|is|lambda|nonlocal|not|or|pass|raise|return|try|while|with|yield)\b|\b(\d[\w.]*)/gm;
const esc = t => t.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

function highlight(code, lang) {
  let html = "", last = 0;
  const re = lang === "py" ? TOKEN_PY : TOKEN_CPP;
  for (const m of code.matchAll(re)) {
    const cls = m[1] ? "c" : m[2] ? "s" : m[3] ? "d" : m[4] ? "k" : "m";
    html += esc(code.slice(last, m.index)) + `<span class="${cls}">${esc(m[0])}</span>`;
    last = m.index + m[0].length;
  }
  return html + esc(code.slice(last)) + "\n ";
}

document.querySelectorAll(".editor").forEach(ed => {
  const name = ed.dataset.ed;
  const pre = ed.querySelector("pre"), area = ed.querySelector("textarea");
  const zval = ed.querySelector(".zval"), fname = ed.querySelector(".fname"), langSel = ed.querySelector(".lang");
  const fsKey = "fs_" + name, langKey = "lang_" + name;
  let fs = 13;
  try {
    const v = +localStorage.getItem(fsKey);
    if (v >= 9 && v <= 28) fs = v;
    const lg = localStorage.getItem(langKey);
    if (lg === "cpp" || lg === "py") langSel.value = lg;
  } catch {}
  const sync = () => { pre.scrollTop = area.scrollTop; pre.scrollLeft = area.scrollLeft; };
  const render = () => { pre.innerHTML = highlight(area.value, langSel.value); sync(); };
  const setFs = v => {
    fs = Math.max(9, Math.min(28, v));
    ed.style.setProperty("--fs", fs + "px");
    zval.textContent = fs + "px";
    try { localStorage.setItem(fsKey, fs); } catch {}
    sync();
  };
  const updateLang = () => {
    fname.textContent = name + (name === "gen" && multi ? cur + 1 : "") + "." + langSel.value;
    try { localStorage.setItem(langKey, langSel.value); } catch {}
    render();
  };
  langSel.addEventListener("change", updateLang);
  ed.querySelectorAll("[data-z]").forEach(b => b.onclick = () => setFs(fs + +b.dataset.z));
  zval.onclick = () => setFs(13);
  area.addEventListener("wheel", e => {
    if (e.ctrlKey) { e.preventDefault(); setFs(fs + (e.deltaY < 0 ? 1 : -1)); }
  }, {passive: false});
  area.addEventListener("input", render);
  area.addEventListener("scroll", sync);
  area.addEventListener("keydown", e => {
    if (e.key === "Tab") {
      e.preventDefault();
      const s = area.selectionStart, end = area.selectionEnd;
      area.value = area.value.substring(0, s) + "    " + area.value.substring(end);
      area.selectionStart = area.selectionEnd = s + 4;
      area.dispatchEvent(new Event("input"));
    }
  });
  setFs(fs);
  updateLang();
});

// ===== Nhiều subtask =====
function subCount(s) {
  const n = +$("n").value, p = Math.round(+s.pct * 100);
  return Number.isInteger(n) && n > 0 && p > 0 ? Math.ceil(n * p / 10000) : 0;
}
function updateSubInfo() {
  if (!multi) { $("add").textContent = `Sinh tiếp từ test ${total + 1}`; return; }
  let sum = 0, pct = 0;
  subs.forEach((s, i) => {
    const c = subCount(s), row = $("sub_list").children[i];
    sum += c;
    pct += Math.round((+s.pct || 0) * 100);
    row.querySelector(".cnt").textContent = `→ ${c} test`;
    row.querySelector(".has").textContent = s.gen.trim() ? "✓ đã có gen" : "chưa có gen";
  });
  const extra = sum - +$("n").value;
  $("sub_sum").textContent = `Tổng ${pct / 100}% · sẽ sinh ${sum} test` + (extra > 0 ? ` (dư ${extra})` : "");
  $("sub_sum").style.color = pct >= 9990 && pct <= 10010 ? "" : "#c62828";
  $("add").textContent = `Sinh bộ test theo tỉ lệ (${sum} test)`;
}
function renderSubs() {
  $("sub_list").replaceChildren(...subs.map((s, i) => {
    const row = document.createElement("div"), input = document.createElement("input");
    const cnt = document.createElement("b"), has = document.createElement("span");
    row.className = "sub-row"; cnt.className = "cnt"; has.className = "has";
    input.type = "number"; input.min = 0.01; input.max = 100; input.step = "any"; input.value = s.pct;
    input.setAttribute("aria-label", `% test của subtask ${i + 1}`);
    input.oninput = () => { s.pct = input.value; updateSubInfo(); };
    const del = button("✕", "alt small", () => {
      if (s.gen.trim() && !confirm(`Xóa subtask ${i + 1} cùng code gen của nó?`)) return;
      subs.splice(i, 1);
      if (cur > i || cur >= subs.length) cur--;
      loadSub(); renderSubs();
    });
    del.hidden = subs.length === 1;
    row.append(button(`Subtask ${i + 1}`, i === cur ? "small" : "alt small", () => {
      cur = i; loadSub(); renderSubs();
    }), input, "%", cnt, has, del);
    return row;
  }));
  updateSubInfo();
}
function setGen(code, lang) {
  $("gen").value = code;
  $("gen").scrollTop = $("gen").scrollLeft = 0;
  $("gen_lang").value = lang;
  $("gen_lang").dispatchEvent(new Event("change"));
}
const loadSub = () => setGen(subs[cur].gen, subs[cur].lang);
function saveSub() {
  if (!multi) return;
  subs[cur].gen = $("gen").value;
  subs[cur].lang = $("gen_lang").value;
  updateSubInfo();
}
$("gen").addEventListener("input", saveSub);
$("gen_lang").addEventListener("change", saveSub);
$("n").addEventListener("input", updateSubInfo);
$("mode").onchange = () => {
  multi = $("mode").value === "multi";
  $("sub_panel").hidden = !multi;
  $("n_label").textContent = multi ? "Tổng số test" : "Số test đợt này";
  if (multi) {
    single = {gen: $("gen").value, lang: $("gen_lang").value};
    if (subs.every(s => !s.gen.trim())) Object.assign(subs[0], single);
    renderSubs(); loadSub();
  } else {
    setGen(single.gen, single.lang);
    updateSubInfo();
  }
};
$("mode").value = "single";
$("sub_add").onclick = () => {
  if (subs.length >= 20) return;
  const used = subs.reduce((a, s) => a + Math.round((+s.pct || 0) * 100), 0);
  subs.push({gen: "", lang: "cpp", pct: Math.max(0, 10000 - used) / 100});
  cur = subs.length - 1;
  renderSubs(); loadSub();
};
$("sub_even").onclick = () => {
  subs.forEach(s => s.pct = Math.floor(10000 / subs.length) / 100);
  renderSubs();
};

const worlds = [...document.querySelectorAll("[data-w]")];
function setWorld(name) {
  const i = Math.max(0, worlds.findIndex(b => b.dataset.w === name));
  document.documentElement.dataset.world = worlds[i].dataset.w;
  document.querySelector(".worlds i").style.transform = `translateX(${i * 28}px)`;
  worlds.forEach((b, j) => b.setAttribute("aria-pressed", i === j));
  try { localStorage.setItem("world", worlds[i].dataset.w); } catch {}
}
worlds.forEach(b => b.onclick = () => setWorld(b.dataset.w));
let saved; try { saved = localStorage.getItem("world"); } catch {}
setWorld(saved);

if (!matchMedia("(prefers-reduced-motion: reduce)").matches) {
  let gx = 0, gy = 0, ang = Math.random() * 6.28, target = ang;
  setInterval(() => { target += (Math.random() - 0.5) * 2.4; }, 2200);
  (function drift() {
    ang += (target - ang) * 0.015;
    gx = (gx + Math.cos(ang) * 0.35 + 36) % 36;
    gy = (gy + Math.sin(ang) * 0.35 + 36) % 36;
    document.body.style.setProperty("--gx", gx.toFixed(2) + "px");
    document.body.style.setProperty("--gy", gy.toFixed(2) + "px");
    requestAnimationFrame(drift);
  })();
}

act("", async () => { show((await get("/state")).batches); return ""; });
(function(){
  const b = document.getElementById("pkThemeBtn");
  if (!b) return;
  const sync = () => { b.textContent = document.documentElement.dataset.theme === "dark" ? "☀️" : "🌙"; };
  b.onclick = () => {
    const next = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
    document.documentElement.dataset.theme = next;
    try { localStorage.setItem("printpdf_ui_theme_v1", next); } catch {}
    sync();
  };
  sync();
  // Đồng bộ tức thì khi đổi Sáng/Tối ở tab Trình Soạn Đề chính
  window.addEventListener("storage", (e) => {
    if (e.key === "printpdf_ui_theme_v1" && (e.newValue === "dark" || e.newValue === "light")) {
      document.documentElement.dataset.theme = e.newValue;
      sync();
    }
  });
  // Thả thêm dàn Pokémon mờ dịu lơ lửng nền sau PokéLab
  [
    { id: 149, left: "2%", top: "18%", size: 78, dur: 19, delay: 0 },
    { id: 25, left: "64%", top: "8%", size: 62, dur: 16, delay: -3 },
    { id: 151, left: "58%", top: "82%", size: 70, dur: 20, delay: -7 },
    { id: 94, left: "3%", top: "78%", size: 74, dur: 18, delay: -5 },
    { id: 133, left: "32%", top: "86%", size: 60, dur: 17, delay: -9 },
  ].forEach((p) => {
    const im = document.createElement("img");
    im.className = "pk-bg-poke";
    im.src = `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/${p.id}.png`;
    im.alt = "";
    im.loading = "lazy";
    im.style.cssText = `left:${p.left};top:${p.top};width:${p.size}px;height:${p.size}px;--dur:${p.dur}s;--delay:${p.delay}s`;
    im.onerror = () => im.remove();
    document.body.appendChild(im);
  });
})();
</script></body></html>
"""

LOCK = threading.Lock()
SESSION_TTL_SEC = 1800  # tự động dọn phiên bỏ quên quá 30 phút để bảo vệ RAM
SESSIONS = {}  # sid -> {"batches": [...], "seed": int, "last": float}
PROGRESS = {}  # mã đợt đang sinh -> (số test đã xong, tổng số test)


def clean_sid(raw):
    s = re.sub(r"[^A-Za-z0-9_-]", "", str(raw or "").strip())[:80]
    return s or "default"


def prune_sessions_locked(now=None):
    now = now or time.time()
    dead = [k for k, v in SESSIONS.items() if now - v["last"] > SESSION_TTL_SEC]
    for k in dead:
        SESSIONS.pop(k, None)


def get_session(sid):
    """Lấy (hoặc tạo) vùng RAM riêng cho từng người dùng / tab."""
    now = time.time()
    with LOCK:
        prune_sessions_locked(now)
        sess = SESSIONS.get(sid)
        if sess is None:
            sess = {"batches": [], "seed": 0, "last": now}
            SESSIONS[sid] = sess
        else:
            sess["last"] = now
        return sess


def drop_session(sid):
    """Giải phóng ngay RAM của phiên khi reload / đóng tab."""
    with LOCK:
        SESSIONS.pop(sid, None)
        prune_sessions_locked()


def locate(sess, k):
    for batch in sess["batches"]:
        if 0 <= k < len(batch):
            return batch, k
        k -= len(batch)
    raise ValueError("Không còn test này.")


def preview(data):
    text = data[:20000].decode("utf-8", "replace")
    return text + (f"\n… (tổng {len(data)} byte)" if len(data) > 20000 else "")


def check_code(req):
    code = str(req.get("code", "")).strip()
    if not re.fullmatch(r"[A-Za-z0-9_-]+", code):
        raise ValueError("Mã bài chỉ gồm chữ không dấu, số, _ và -")
    return code


def state(sess):
    inputs = [inp for batch in sess["batches"] for inp, _ in batch]
    return {"batches": [len(b) for b in sess["batches"]], "dup": len(inputs) - len(set(inputs))}


def prepare_runner(gxx, work, name, source, lang):
    if lang == "py":
        src = work / f"{name}.py"
        src.write_text(source, encoding="utf-8")
        try:
            compile(source, f"{name}.py", "exec")
        except SyntaxError as e:
            raise ValueError(f"Lỗi cú pháp {name}.py (dòng {e.lineno}):\n{e.msg}")
        return [sys.executable, str(src)]
    return [str(compile_cpp(gxx, work, name, source))]


def add_batch(sess, req):
    code = check_code(req)
    n, limit = int(req["n"]), float(req["tl"])
    if not 1 <= n <= 1000 or not 0 < limit <= 300:
        raise ValueError("Số test phải từ 1 đến 1000, thời gian từ 0.5 đến 300 giây.")
    subtasks = req.get("subtasks")
    multi = subtasks is not None
    if multi:
        if not 1 <= len(subtasks) <= 20:
            raise ValueError("Số subtask phải từ 1 đến 20.")
        # phần trăm tính theo đơn vị 0.01% bằng số nguyên để làm tròn lên không bị sai số
        parts = [round(float(t.get("pct") or 0) * 100) for t in subtasks]
        if min(parts) <= 0:
            raise ValueError("Mỗi subtask phải có % test lớn hơn 0.")
        if not 9990 <= sum(parts) <= 10010:
            raise ValueError(f"Tổng tỉ lệ phải bằng 100% (hiện là {sum(parts) / 100}%).")
        counts = [(n * p + 9999) // 10000 for p in parts]  # làm tròn lên, có thể dư
    else:
        subtasks, counts = [req], [n]
    gens = [(str(t.get("gen", "")), t.get("gen_lang", "cpp")) for t in subtasks]
    solve, solve_lang = str(req.get("solve", "")), req.get("solve_lang", "cpp")
    langs = [lang for _, lang in gens] + [solve_lang]
    if any(lang not in ("cpp", "py") for lang in langs):
        raise ValueError("Ngôn ngữ không hợp lệ.")
    if not solve.strip() or not all(src.strip() for src, _ in gens):
        raise ValueError("Thiếu code gen hoặc solve.")
    gxx = shutil.which("g++")
    if "cpp" in langs and not gxx:
        raise ValueError("Không tìm thấy g++. Hãy thêm thư mục bin của MinGW vào PATH rồi mở lại.")
    with LOCK:
        start = 0 if multi else sess["seed"]
        first_sub = 1 if multi else len(sess["batches"]) + 1
    batches, done, total = [], 0, sum(counts)
    job = str(req.get("job", ""))
    with tempfile.TemporaryDirectory() as tmp:
        work = Path(tmp)
        # biên dịch hết trước, lỗi ở subtask nào cũng báo ngay
        gen_cmds = [prepare_runner(gxx, work, f"gen{first_sub + k}", src, lang)
                    for k, (src, lang) in enumerate(gens)]
        solve_cmd = prepare_runner(gxx, work, "solve", solve, solve_lang)
        PROGRESS[job] = (0, total)
        for k, (gen_cmd, count) in enumerate(zip(gen_cmds, counts)):
            sub, batch = first_sub + k, []
            for j in range(1, count + 1):
                i = start + done + 1
                args = [str(i), str(count), str(sub)] + ([str(j)] if multi else [])
                inp = run(gen_cmd, work / f"g{i}", args, None, f"{code}.inp", limit,
                          f"Test {i} (subtask {sub}), gen{sub}.{gens[k][1]}")
                out = run(solve_cmd, work / f"s{i}", [], inp, f"{code}.out", limit,
                          f"Test {i} (subtask {sub}), solve.{solve_lang}")
                batch.append((inp, out))
                done += 1
                PROGRESS[job] = (done, total)
                print(f"Đã sinh test {i}")
            batches.append(batch)
    with LOCK:
        sess["last"] = time.time()
        if multi:
            sess["batches"][:] = batches  # thay cả bộ, chỉ khi mọi subtask thành công
            sess["seed"] = total
        else:
            sess["seed"] = max(sess["seed"], start + total)
            sess["batches"].extend(batches)


def format_zip_path(tpl, code, i_str, sub_str, j_str):
    path = (tpl.replace("{MABAI}", code)
               .replace("{code}", code)
               .replace("{i}", i_str)
               .replace("{sub}", sub_str)
               .replace("{j}", j_str)
               .replace("\\", "/")
               .strip("/"))
    if not path or any(part in ("", ".", "..") for part in path.split("/")):
        raise ValueError(f"Đường dẫn ZIP không hợp lệ: {tpl}")
    if re.search(r'[<>:"|?*]', path):
        raise ValueError(f"Đường dẫn ZIP chứa ký tự không hợp lệ: {path}")
    return path


def make_zip(sess, code, req):
    inp_tpl = str(req.get("inp_tpl") or "{MABAI}/TEST{i}/{MABAI}.inp").strip()
    out_tpl = str(req.get("out_tpl") or "{MABAI}/TEST{i}/{MABAI}.out").strip()
    pad = str(req.get("pad", "3"))
    with LOCK:
        if not sess["batches"]:
            raise ValueError("Chưa có test nào.")
        batches_copy = [list(b) for b in sess["batches"]]

    total = sum(len(b) for b in batches_copy)
    if pad == "auto":
        width = len(str(max(1, total)))
    else:
        width = int(pad) if pad.isdigit() else 0
    fmt = lambda num: str(num).zfill(width) if width > 0 else str(num)

    buf = io.BytesIO()
    seen = set()
    with zipfile.ZipFile(buf, "w", zipfile.ZIP_DEFLATED) as z:
        idx = 0
        for sub, batch in enumerate(batches_copy, 1):
            for j, (inp, out) in enumerate(batch, 1):
                idx += 1
                p_inp = format_zip_path(inp_tpl, code, fmt(idx), str(sub), fmt(j))
                p_out = format_zip_path(out_tpl, code, fmt(idx), str(sub), fmt(j))
                if p_inp in seen or p_out in seen or p_inp == p_out:
                    raise ValueError(
                        "Cấu trúc ZIP tạo ra đường dẫn bị trùng nhau. "
                        "Hãy đảm bảo mẫu có chứa {i} (hoặc {sub} và {j}) và phân biệt input/output."
                    )
                seen.add(p_inp)
                seen.add(p_out)
                z.writestr(p_inp, inp)
                z.writestr(p_out, out)
        # Optional source files bundle (gen.py/cpp/js, solve.cpp/py/js, notes)
        extra_files = req.get("extra_files")
        if isinstance(extra_files, list):
            total_extra = 0
            for item in extra_files[:60]:
                if not isinstance(item, dict):
                    continue
                raw_path = str(item.get("path") or "").replace("\\", "/").lstrip("/")
                if not raw_path or ".." in raw_path.split("/") or raw_path in seen:
                    continue
                content = str(item.get("content") if item.get("content") is not None else "")
                encoded = content.encode("utf-8")
                if total_extra + len(encoded) > 2 * 1024 * 1024:
                    break
                total_extra += len(encoded)
                seen.add(raw_path)
                z.writestr(raw_path, encoded)
    return buf.getvalue()


def run_checker(req):
    checker_code = str(req.get("checker_code") or "").strip()
    lang = str(req.get("checker_lang") or "py").strip().lower()
    cases = req.get("cases") or []
    tl = max(0.5, min(15.0, float(req.get("tl") or 5.0)))
    if not checker_code:
        raise ValueError("Chưa có mã nguồn checker.")
    if not isinstance(cases, list) or not cases:
        return {"ok": True, "results": []}
    if len(cases) > 200:
        raise ValueError("Tối đa 200 test mỗi lượt chấm checker.")

    with tempfile.TemporaryDirectory(prefix="pk_chk_") as tmp:
        work = Path(tmp)
        if lang == "cpp":
            gxx = shutil.which("g++")
            if not gxx:
                raise ValueError("Máy chủ không có g++ để biên dịch checker.cpp.")
            cmd_base = [str(compile_cpp(gxx, work, "checker", checker_code))]
        elif lang == "py":
            chk_py = work / "checker.py"
            chk_py.write_text(checker_code, encoding="utf-8")
            cmd_base = [sys.executable, str(chk_py)]
        else:
            raise ValueError(f"Ngôn ngữ checker không hỗ trợ trên máy chủ: {lang}")

        inp_f = work / "input.inp"
        out_f = work / "output.out"
        ans_f = work / "answer.ans"
        results = []
        for case in cases:
            inp_s = str(case.get("inp") or "")
            out_s = str(case.get("out") or "")
            ans_s = str(case.get("ans") or "")
            inp_f.write_text(inp_s, encoding="utf-8")
            out_f.write_text(out_s, encoding="utf-8")
            ans_f.write_text(ans_s, encoding="utf-8")
            try:
                r = subprocess.run(
                    cmd_base + [str(inp_f), str(out_f), str(ans_f)],
                    capture_output=True,
                    text=True,
                    errors="replace",
                    timeout=tl,
                )
                combined = ((r.stderr or "") + "\n" + (r.stdout or "")).strip()[:600]
                ok = r.returncode == 0
                score = 1.0 if ok else 0.0
                ms = re.search(r"(?:score|points)\s*[:=]?\s*([0-9]+(?:\.[0-9]+)?)", combined, re.I)
                if ms:
                    try:
                        val = float(ms.group(1))
                        score = val / 100.0 if val > 1.0 and val <= 100.0 else max(0.0, min(1.0, val))
                    except Exception:
                        pass
                results.append({"ok": ok, "score": score, "msg": combined})
            except subprocess.TimeoutExpired:
                results.append({"ok": False, "score": 0.0, "msg": f"Checker TLE ({tl}s)"})
        return {"ok": True, "results": results}


def compile_cpp(gxx, work, name, source):
    src = work / f"{name}.cpp"
    exe = work / (name + (".exe" if os.name == "nt" else ""))
    src.write_text(source, encoding="utf-8")
    cmd = [gxx, "-O2", "-std=c++17", str(src), "-o", str(exe)]
    if os.name == "nt":
        cmd += ["-static", "-Wl,--stack,268435456"]
    r = subprocess.run(cmd, capture_output=True, text=True, errors="replace", timeout=120)
    if r.returncode:
        raise ValueError(f"Lỗi biên dịch {name}.cpp:\n{r.stderr[:4000]}")
    return exe


def run(cmd, folder, args, stdin_data, out_name, limit, label):
    """Chạy chương trình; ưu tiên file do freopen/open tạo ra, nếu không có thì lấy stdout."""
    folder.mkdir()
    if stdin_data is not None:  # solve đọc file input vẫn hoạt động
        stem = out_name.rsplit(".", 1)[0]
        if os.name == "nt":
            (folder / f"{stem}.inp").write_bytes(stdin_data)
        else:
            for name in {f"{stem}.inp", f"{stem.lower()}.inp", f"{stem.upper()}.INP"}:
                (folder / name).write_bytes(stdin_data)
    stdout = folder / "_stdout"
    env = os.environ.copy()
    env["PYTHONUTF8"] = "1"
    try:
        with open(stdout, "wb") as f:
            r = subprocess.run([*cmd, *args], cwd=folder, input=stdin_data or b"",
                               stdout=f, stderr=subprocess.PIPE, timeout=limit, env=env)
    except subprocess.TimeoutExpired:
        raise ValueError(f"{label}: chạy quá {limit} giây.")
    if r.returncode:
        err = r.stderr[:1000].decode("utf-8", "replace").strip()
        detail = f"\n{err}" if err else ""
        raise ValueError(f"{label}: chương trình lỗi (mã {r.returncode}).{detail}")
    made = [p for p in folder.iterdir() if p.name.lower() == out_name.lower()]
    data = (made[0] if made else stdout).read_bytes()
    if not data:
        raise ValueError(f"{label}: không xuất ra dữ liệu nào.")
    return data


class ReusableHTTPServer(ThreadingHTTPServer):
    allow_reuse_address = True


class Handler(BaseHTTPRequestHandler):
    def log_request(self, code="-", size="-"):
        if self.path != "/progress":  # không in log mỗi lần hỏi tiến độ
            super().log_request(code, size)

    def reply(self, status, ctype, data, extra=()):
        self.send_response(status)
        self.send_header("Content-Type", ctype)
        self.send_header("Content-Length", str(len(data)))
        for k, v in extra:
            self.send_header(k, v)
        self.end_headers()
        self.wfile.write(data)

    def local(self):
        return self.headers.get("Host") in (f"127.0.0.1:{PORT}", f"localhost:{PORT}")

    def do_GET(self):
        if not self.local() or self.path != "/":
            return self.reply(404, "text/plain", b"")
        self.reply(200, "text/html; charset=utf-8", PAGE.replace("__TOKEN__", TOKEN).encode())

    def do_POST(self):
        if not self.local():
            return self.reply(403, "text/plain; charset=utf-8",
                              "Phiên đã cũ, hãy tải lại trang.".encode())
        # /reset được gọi qua navigator.sendBeacon khi reload / đóng tab -> không bắt buộc header X-Token
        if self.path == "/reset":
            try:
                length = int(self.headers.get("Content-Length", 0))
                req = json.loads(self.rfile.read(length) if length else b"{}")
                sid = clean_sid(self.headers.get("X-Session") or req.get("sid"))
                drop_session(sid)
                return self.reply(200, "application/json", b'{"ok":true}')
            except Exception as e:
                return self.reply(400, "text/plain; charset=utf-8", str(e).encode())
        if self.headers.get("X-Token") != TOKEN:
            return self.reply(403, "text/plain; charset=utf-8",
                              "Phiên đã cũ, hãy tải lại trang.".encode())
        try:
            length = int(self.headers.get("Content-Length", 0))
            req = json.loads(self.rfile.read(length) if length else b"{}")
            sid = clean_sid(self.headers.get("X-Session") or req.get("sid"))
            sess = get_session(sid)
            if self.path == "/progress":
                done, total = PROGRESS.get(str(req.get("job", "")), (0, 0))
                res = {"done": done, "total": total}
                return self.reply(200, "application/json", json.dumps(res).encode())
            if self.path == "/zip":
                return self.reply(200, "application/zip", make_zip(sess, check_code(req), req))
            if self.path == "/check":
                return self.reply(200, "application/json", json.dumps(run_checker(req)).encode())
            if self.path == "/view":
                with LOCK:
                    batch, j = locate(sess, int(req["k"]))
                    test = {"inp": preview(batch[j][0]), "out": preview(batch[j][1])}
                return self.reply(200, "application/json", json.dumps(test).encode())
            if self.path == "/add":
                try:
                    add_batch(sess, req)
                finally:
                    PROGRESS.pop(str(req.get("job", "")), None)
            else:
                with LOCK:
                    if self.path == "/delete":
                        batch, j = locate(sess, int(req["k"]))
                        del batch[j]
                    elif self.path == "/delbatch":
                        del sess["batches"][int(req["i"])]
                    elif self.path == "/clear":
                        sess["batches"].clear()
                    sess["batches"][:] = [b for b in sess["batches"] if b]
                    if not sess["batches"]:
                        sess["seed"] = 0
            with LOCK:
                res = state(sess)
            self.reply(200, "application/json", json.dumps(res).encode())
        except Exception as e:
            self.reply(400, "text/plain; charset=utf-8", str(e).encode())


if __name__ == "__main__":
    import argparse
    for stream in (sys.stdout, sys.stderr):
        if hasattr(stream, "reconfigure"):
            try:
                stream.reconfigure(encoding="utf-8", errors="replace")
            except Exception:
                pass
    parser = argparse.ArgumentParser(description="Phòng sinh test (C++ / Python)")
    parser.add_argument("--headless", action="store_true", help="Chạy nền không mở trình duyệt (dùng cho server web)")
    parser.add_argument("--port", type=int, default=PORT, help="Cổng lắng nghe trên 127.0.0.1")
    parser.add_argument("--token", type=str, default=None, help="Token nội bộ cho X-Token")
    args = parser.parse_args()
    PORT = args.port
    if args.token:
        TOKEN = args.token
    server = ReusableHTTPServer(("127.0.0.1", PORT), Handler)
    url = f"http://127.0.0.1:{PORT}"
    print(f"Mở {url}  (nhấn Ctrl+C để tắt)", flush=True)
    if not args.headless:
        webbrowser.open(url)
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass