import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFile } from 'node:child_process';
import { pathToFileURL } from 'node:url';

const CANDIDATE_PATHS = process.platform === 'win32'
  ? [
      process.env.CHROME_PATH || '',
      'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
      'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
      'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
      'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
    ]
  : [
      process.env.CHROME_PATH || '',
      '/usr/bin/chromium',
      '/usr/bin/chromium-browser',
      '/usr/bin/google-chrome',
      '/usr/bin/google-chrome-stable',
      '/snap/bin/chromium',
    ];

let cachedBin: string | null | undefined;
let renderQueue: Promise<unknown> = Promise.resolve();

export function findChromiumBinary(): string | null {
  if (cachedBin !== undefined) return cachedBin;
  for (const p of CANDIDATE_PATHS) {
    if (p && fs.existsSync(p)) {
      cachedBin = p;
      return p;
    }
  }
  cachedBin = null;
  return null;
}

export function isPdfRenderAvailable(): boolean {
  return Boolean(findChromiumBinary());
}

function runChromiumPrint(bin: string, html: string, timeoutMs = 40_000): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'pokelab-pdf-'));
    const htmlPath = path.join(tmpDir, 'exam.html');
    const pdfPath = path.join(tmpDir, 'exam.pdf');
    const profileDir = path.join(tmpDir, 'profile');
    fs.mkdirSync(profileDir, { recursive: true });
    fs.writeFileSync(htmlPath, html, 'utf-8');

    const cleanup = () => {
      try { fs.rmSync(tmpDir, { recursive: true, force: true }); } catch {}
    };

    const args = [
      '--headless=new',
      '--disable-gpu',
      '--no-sandbox',
      '--disable-setuid-sandbox',
      '--disable-dev-shm-usage',
      '--no-first-run',
      '--disable-extensions',
      '--no-pdf-header-footer',
      `--user-data-dir=${profileDir}`,
      '--virtual-time-budget=12000',
      `--print-to-pdf=${pdfPath}`,
      pathToFileURL(htmlPath).href,
    ];

    execFile(bin, args, { timeout: timeoutMs, windowsHide: true }, (err) => {
      try {
        if (!fs.existsSync(pdfPath)) {
          cleanup();
          reject(err || new Error('Chromium không tạo được file PDF.'));
          return;
        }
        const buf = fs.readFileSync(pdfPath);
        cleanup();
        if (buf.length < 500 || buf.subarray(0, 4).toString('ascii') !== '%PDF') {
          reject(new Error('Dữ liệu PDF trả về không hợp lệ.'));
          return;
        }
        resolve(buf);
      } catch (e) {
        cleanup();
        reject(e);
      }
    });
  });
}

/**
 * Render HTML thành PDF vector A4 thật bằng Headless Chromium/Edge.
 * Chạy tuần tự 1 job mỗi lúc để bảo vệ RAM trên Render Free Tier.
 */
export function renderHtmlToPdf(html: string): Promise<Buffer> {
  const bin = findChromiumBinary();
  if (!bin) {
    const err = new Error('Máy chủ chưa cài Chromium / Edge để xuất PDF vector trực tiếp.');
    (err as Error & { code?: string; status?: number }).code = 'CHROMIUM_MISSING';
    (err as Error & { code?: string; status?: number }).status = 503;
    return Promise.reject(err);
  }
  const job = renderQueue.then(() => runChromiumPrint(bin, html));
  renderQueue = job.catch(() => {});
  return job;
}
