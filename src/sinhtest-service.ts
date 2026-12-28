import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { spawn, spawnSync, type ChildProcess } from 'node:child_process';
import type { Express, Request, Response } from 'express';

const ALLOWED_ACTIONS = new Set([
  'state',
  'add',
  'progress',
  'view',
  'zip',
  'check',
  'delete',
  'delbatch',
  'clear',
  'reset',
]);

const INTERNAL_PORT = Number(process.env.SINHTEST_PORT) || 9999;
const INTERNAL_TOKEN = crypto.randomBytes(16).toString('hex');
const INTERNAL_ORIGIN = `http://127.0.0.1:${INTERNAL_PORT}`;

const MAX_CONCURRENT_ADDS = Math.max(1, Number(process.env.SINHTEST_MAX_CONCURRENT) || 2);
const ENV_CACHE_TTL_MS = 10 * 60_000;
const IDLE_STOP_MS = Math.max(60_000, Number(process.env.SINHTEST_IDLE_STOP_MS) || 10 * 60_000);
let activeAddJobs = 0;
let lastActivityAt = 0;
let cachedEnv: { value: ReturnType<typeof probeSinhtestEnv>; at: number } | null = null;

let pyProc: ChildProcess | null = null;
let startPromise: Promise<void> | null = null;
let lastStderr = '';

function findCommand(candidates: string[]): string | null {
  for (const cmd of candidates) {
    const r = spawnSync(cmd, ['--version'], {
      stdio: 'ignore',
      timeout: 3000,
    });
    if (r.status === 0) return cmd;
  }
  return null;
}

function probeSinhtestEnv() {
  const python = findCommand(process.platform === 'win32' ? ['python', 'python3', 'py'] : ['python3', 'python']);
  const gxx = findCommand(['g++']);
  const scriptPath = path.resolve(process.cwd(), 'sinhtest.py');
  return {
    python,
    gxx,
    scriptExists: fs.existsSync(scriptPath),
    scriptPath,
    ready: Boolean(python && fs.existsSync(scriptPath)),
  };
}

export function checkSinhtestEnv(forceRefresh = false) {
  if (!forceRefresh && cachedEnv && Date.now() - cachedEnv.at < ENV_CACHE_TTL_MS) {
    return cachedEnv.value;
  }
  const value = probeSinhtestEnv();
  cachedEnv = { value, at: Date.now() };
  return value;
}

export function getSinhtestRuntimeInfo() {
  const env = checkSinhtestEnv();
  const running = Boolean(pyProc && pyProc.exitCode === null);
  return {
    ready: env.ready,
    python: env.python || null,
    gxx: env.gxx || null,
    cppSupported: Boolean(env.gxx),
    running,
    activeJobs: activeAddJobs,
    idleSec: running && lastActivityAt ? Math.max(0, Math.floor((Date.now() - lastActivityAt) / 1000)) : 0,
  };
}

async function waitForInternalServer(timeoutMs = 20000): Promise<void> {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    if (!pyProc || pyProc.exitCode !== null) {
      const detail = lastStderr.trim().split('\n').slice(-3).join(' | ');
      throw new Error(
        `Tiến trình sinhtest.py đã thoát sớm (exitCode=${pyProc ? pyProc.exitCode : 'null'})${detail ? `: ${detail}` : '.'}`,
      );
    }
    try {
      const r = await fetch(`${INTERNAL_ORIGIN}/`, {
        headers: { Host: `127.0.0.1:${INTERNAL_PORT}` },
        signal: AbortSignal.timeout(1500),
      });
      if (r.status === 200) return;
    } catch {
      // retry until ready
    }
    await new Promise((res) => setTimeout(res, 180));
  }
  const detail = lastStderr.trim().split('\n').slice(-3).join(' | ');
  throw new Error(
    `Không thể khởi động tiến trình sinhtest.py nội bộ sau ${Math.round(timeoutMs / 1000)}s${detail ? `: ${detail}` : '.'}`,
  );
}

async function ensureWorkerRunning(): Promise<void> {
  if (pyProc && pyProc.exitCode === null) {
    try {
      const r = await fetch(`${INTERNAL_ORIGIN}/`, { signal: AbortSignal.timeout(800) });
      if (r.status === 200) return;
    } catch {
      // fall through and wait/restart
    }
  }
  if (startPromise) return startPromise;

  startPromise = (async () => {
    const env = checkSinhtestEnv();
    if (!env.python || !env.scriptExists) {
      throw new Error(
        `Máy chủ thiếu môi trường chạy sinh test (python: ${env.python || 'không tìm thấy'}, sinhtest.py: ${env.scriptExists ? 'có' : 'không có'}).`,
      );
    }

    lastStderr = '';
    pyProc = spawn(
      env.python,
      [env.scriptPath, '--headless', '--port', String(INTERNAL_PORT), '--token', INTERNAL_TOKEN],
      {
        cwd: process.cwd(),
        env: { ...process.env, PYTHONUTF8: '1', PYTHONIOENCODING: 'utf-8' },
        stdio: ['ignore', 'pipe', 'pipe'],
      },
    );

    pyProc.stdout?.on('data', (d) => {
      const line = String(d).trim();
      if (line) console.log(`[sinhtest] ${line}`);
    });
    pyProc.stderr?.on('data', (d) => {
      const line = String(d).trim();
      if (line) {
        lastStderr = (lastStderr + '\n' + line).slice(-1200);
        console.error(`[sinhtest err] ${line}`);
      }
    });
    pyProc.on('error', (err) => {
      lastStderr = (lastStderr + '\n' + err.message).slice(-1200);
      console.error(`[sinhtest spawn err] ${err.message}`);
    });
    pyProc.on('exit', () => {
      pyProc = null;
    });

    await waitForInternalServer();
  })();

  try {
    await startPromise;
  } finally {
    startPromise = null;
  }
}

export function stopSinhtestWorker() {
  const proc = pyProc;
  pyProc = null;
  if (!proc || proc.exitCode !== null) return;
  try {
    if (process.platform === 'win32' && proc.pid) {
      spawnSync('taskkill', ['/PID', String(proc.pid), '/T', '/F'], {
        stdio: 'ignore',
        timeout: 3000,
      });
    } else {
      proc.kill('SIGTERM');
    }
  } catch {
    try {
      proc.kill();
    } catch {
      // ignore
    }
  }
}

export function mountSinhtestRoutes(app: Express) {
  process.once('exit', stopSinhtestWorker);

  // Auto-stop idle sinhtest.py worker after 10 minutes with zero jobs -> reclaims RAM on Render Free Tier
  const idleTimer = setInterval(() => {
    if (!pyProc || pyProc.exitCode !== null || activeAddJobs > 0) return;
    if (lastActivityAt && Date.now() - lastActivityAt >= IDLE_STOP_MS) {
      console.log('[sinhtest] Worker idle too long — stopping to free RAM.');
      stopSinhtestWorker();
    }
  }, 60_000);
  if (typeof idleTimer.unref === 'function') idleTimer.unref();

  // Trạng thái môi trường python / g++ (đã cache — 0 subprocess spawn mỗi lần gọi!)
  app.get('/api/sinhtest/status', (_req: Request, res: Response) => {
    res.json({ ok: true, ...getSinhtestRuntimeInfo() });
  });

  // Giải phóng RAM: dừng worker sinhtest.py đang rảnh
  app.post('/api/sinhtest/gc', (_req: Request, res: Response) => {
    if (activeAddJobs > 0) {
      res.status(409).json({
        ok: false,
        code: 'WORKER_BUSY',
        error: `Đang có ${activeAddJobs} tiến trình sinh test chạy — hãy đợi xong rồi giải phóng RAM.`,
      });
      return;
    }
    const wasRunning = Boolean(pyProc && pyProc.exitCode === null);
    if (wasRunning) stopSinhtestWorker();
    res.json({ ok: true, freed: wasRunning, ...getSinhtestRuntimeInfo() });
  });

  // Giao diện web Phòng Sinh Test (dùng chính HTML của sinhtest.py, điều hướng API qua /api/sinhtest/*)
  app.get('/sinhtest', async (_req: Request, res: Response) => {
    try {
      await ensureWorkerRunning();
      const upstream = await fetch(`${INTERNAL_ORIGIN}/`, {
        signal: AbortSignal.timeout(5000),
      });
      if (!upstream.ok) {
        res.status(502).type('text/plain').send('Không tải được giao diện sinh test.');
        return;
      }
      let html = await upstream.text();
      // Chuyển mọi gọi fetch(path, ...) sang /api/sinhtest/... và bỏ rò token nội bộ xuống trình duyệt
      html = html
        .replace(
          'const r = await fetch(path, {',
          'const r = await fetch("/api/sinhtest" + path, {',
        )
        .replace(
          'navigator.sendBeacon("/reset",',
          'navigator.sendBeacon("/api/sinhtest/reset",',
        )
        .replace(
          `"X-Token": "${INTERNAL_TOKEN}"`,
          '"X-Token": "proxied"',
        );
      res.setHeader('Content-Type', 'text/html; charset=utf-8');
      res.send(html);
    } catch (err) {
      res
        .status(503)
        .type('text/plain; charset=utf-8')
        .send(err instanceof Error ? err.message : 'Dịch vụ sinh test tạm thời không sẵn sàng.');
    }
  });

  // Proxy các endpoint POST của sinhtest.py
  app.post('/api/sinhtest/:action', async (req: Request, res: Response) => {
    const action = String(req.params.action || '').trim();
    if (!ALLOWED_ACTIONS.has(action)) {
      res.status(404).type('text/plain; charset=utf-8').send('Endpoint sinh test không hợp lệ.');
      return;
    }

    if (action === 'add' && activeAddJobs >= MAX_CONCURRENT_ADDS) {
      res
        .status(429)
        .type('text/plain; charset=utf-8')
        .send(`Máy chủ đang xử lý tối đa ${MAX_CONCURRENT_ADDS} yêu cầu sinh test cùng lúc để bảo vệ RAM. Vui lòng thử lại sau vài giây.`);
      return;
    }

    if (action === 'add') activeAddJobs += 1;
    lastActivityAt = Date.now();
    try {
      await ensureWorkerRunning();
      const sidHeader = String(req.headers['x-session'] || req.body?.sid || '').trim();
      const upstream = await fetch(`${INTERNAL_ORIGIN}/${action}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Token': INTERNAL_TOKEN,
          ...(sidHeader ? { 'X-Session': sidHeader } : {}),
        },
        body: JSON.stringify(req.body ?? {}),
        signal: AbortSignal.timeout(action === 'add' ? 300_000 : 30_000),
      });

      const contentType = upstream.headers.get('content-type') || 'application/octet-stream';
      const buf = Buffer.from(await upstream.arrayBuffer());
      res.status(upstream.status);
      res.setHeader('Content-Type', contentType);
      if (action === 'zip' && upstream.ok) {
        const code = String(req.body?.code || 'TESTS').replace(/[^A-Za-z0-9_-]/g, '') || 'TESTS';
        res.setHeader('Content-Disposition', `attachment; filename="${code}.zip"`);
      }
      res.send(buf);
    } catch (err) {
      res
        .status(502)
        .type('text/plain; charset=utf-8')
        .send(err instanceof Error ? err.message : 'Lỗi kết nối dịch vụ sinh test.');
    } finally {
      if (action === 'add') activeAddJobs = Math.max(0, activeAddJobs - 1);
    }
  });
}
