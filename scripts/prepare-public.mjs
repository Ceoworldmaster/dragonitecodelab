import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const OUT = path.join(ROOT, 'public');

const PUBLIC_FILES = [
  'index.html',
  'huong-dan.html',
  'sinhtest-loading.html',
  'sinh-test-trinh-duyet.html',
  'stress-test.html',
  'trinh-soan-van-ban.html',
  'backround.jpg',
  'Ceoworldmaster.png',
  'daumoc.png',
  'draco.webp',
  'drain.png',
  'dranote.png',
  'draout.png',
  'logo.png',
];

const PUBLIC_DIRS = ['assets'];

fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(OUT, { recursive: true });

for (const file of PUBLIC_FILES) {
  const src = path.join(ROOT, file);
  if (fs.existsSync(src)) {
    fs.copyFileSync(src, path.join(OUT, file));
  }
}

for (const dir of PUBLIC_DIRS) {
  const src = path.join(ROOT, dir);
  if (fs.existsSync(src)) {
    fs.cpSync(src, path.join(OUT, dir), { recursive: true });
  }
}

// Generate runtime config so Vercel frontend can point to Render/Railway backend via BACKEND_API_URL
const apiBase = (process.env.BACKEND_API_URL || '').trim().replace(/\/+$/, '');
const assetsOut = path.join(OUT, 'assets');
fs.mkdirSync(assetsOut, { recursive: true });
fs.writeFileSync(
  path.join(assetsOut, 'runtime-config.js'),
  `window.AI_STUDIO_API_BASE = ${JSON.stringify(apiBase)};\n`,
  'utf8',
);

const indexOutPath = path.join(OUT, 'index.html');
if (fs.existsSync(indexOutPath)) {
  let html = fs.readFileSync(indexOutPath, 'utf8');
  if (!html.includes('assets/runtime-config.js')) {
    html = html.replace(
      '<script defer src="assets/ai-studio.js"></script>',
      '<script defer src="assets/runtime-config.js"></script>\n  <script defer src="assets/ai-studio.js"></script>',
    );
    fs.writeFileSync(indexOutPath, html, 'utf8');
  }
}

console.log(
  `✓ Prepared Vercel public/ output (${PUBLIC_FILES.length} files + ${PUBLIC_DIRS.join(', ')}) · API_BASE=${apiBase || '(same-origin)'}`,
);
