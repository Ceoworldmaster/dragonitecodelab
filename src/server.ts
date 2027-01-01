import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import express, { type NextFunction, type Request, type Response } from 'express';
import multer from 'multer';
import {
  compilePostWithGemini,
  detectFileKind,
  getGeminiConfig,
  type UploadedInputFile,
} from './compile-service.js';
import { getSinhtestRuntimeInfo, mountSinhtestRoutes, stopSinhtestWorker } from './sinhtest-service.js';
import { mountShareRoutes } from './share-service.js';
import { mountSupabaseStorageRoutes } from './storage-supabase.js';
import { mountGDriveStorageRoutes } from './storage-gdrive.js';
import {
  convertCodeWithGemini,
  generateCheckerWithGemini,
  generateTestSpecWithGemini,
  translateExamTextsWithGemini,
  type CodeLang,
} from './ai-testgen-service.js';
import { isPdfRenderAvailable, renderHtmlToPdf } from './pdf-service.js';
import type { CompileErrorResponse, HistoryTurn } from './types.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');

// Nạp .env.local trước, rồi fallback .env (ưu tiên biến môi trường hệ thống nếu đã set)
const envLocalPath = path.join(ROOT_DIR, '.env.local');
const envPath = path.join(ROOT_DIR, '.env');
if (fs.existsSync(envLocalPath)) dotenv.config({ path: envLocalPath });
if (fs.existsSync(envPath)) dotenv.config({ path: envPath });

const PORT = Number(process.env.PORT) || 3000;
const MAX_FILE_SIZE_MB = Math.max(1, Number(process.env.MAX_FILE_SIZE_MB) || 15);
const MAX_TOTAL_SIZE_MB = Math.max(MAX_FILE_SIZE_MB, Number(process.env.MAX_TOTAL_SIZE_MB) || 30);
const MAX_FILES = Math.max(1, Number(process.env.MAX_FILES) || 6);

const MAX_FILE_BYTES = MAX_FILE_SIZE_MB * 1024 * 1024;
const MAX_TOTAL_BYTES = MAX_TOTAL_SIZE_MB * 1024 * 1024;

const app = express();
app.disable('x-powered-by');
app.set('trust proxy', 1);
app.use(express.json({ limit: '5mb' }));

// ---------- Security headers cơ bản ----------
app.use((_req: Request, res: Response, next: NextFunction) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'SAMEORIGIN');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  next();
});

// ---------- Sliding-window Rate Limiter (không cần thêm thư viện) ----------
const MAX_PROMPT_CHARS = Math.max(1000, Number(process.env.MAX_PROMPT_CHARS) || 50000);
const AI_RATE_LIMIT_PER_MIN = Math.max(1, Number(process.env.AI_RATE_LIMIT_PER_MIN) || 12);
const SINHTEST_ADD_LIMIT_PER_MIN = Math.max(1, Number(process.env.SINHTEST_RATE_LIMIT_PER_MIN) || 60);

function getClientIp(req: Request): string {
  const fwd = req.headers['x-forwarded-for'];
  if (typeof fwd === 'string' && fwd.trim()) {
    return fwd.split(',')[0].trim();
  }
  return req.ip || req.socket.remoteAddress || 'unknown';
}

function createRateLimiter(opts: { windowMs: number; max: number; code: string; message: string }) {
  const hits = new Map<string, number[]>();
  const cleanup = setInterval(() => {
    const cutoff = Date.now() - opts.windowMs;
    for (const [ip, list] of hits.entries()) {
      const kept = list.filter((t) => t > cutoff);
      if (kept.length === 0) hits.delete(ip);
      else hits.set(ip, kept);
    }
  }, opts.windowMs);
  if (typeof cleanup.unref === 'function') cleanup.unref();

  return (req: Request, res: Response, next: NextFunction) => {
    if (req.method === 'OPTIONS') {
      next();
      return;
    }
    const ip = getClientIp(req);
    const now = Date.now();
    const cutoff = now - opts.windowMs;
    const list = (hits.get(ip) || []).filter((t) => t > cutoff);
    if (list.length >= opts.max) {
      const retrySec = Math.max(1, Math.ceil((list[0] + opts.windowMs - now) / 1000));
      res.setHeader('Retry-After', String(retrySec));
      res.status(429).json({
        ok: false,
        code: opts.code,
        error: `${opts.message} Vui lòng thử lại sau ${retrySec} giây.`,
      } satisfies CompileErrorResponse);
      return;
    }
    list.push(now);
    hits.set(ip, list);
    next();
  };
}

const aiRateLimiter = createRateLimiter({
  windowMs: 60_000,
  max: AI_RATE_LIMIT_PER_MIN,
  code: 'RATE_LIMITED',
  message: `Bạn đã gửi quá ${AI_RATE_LIMIT_PER_MIN} yêu cầu biên dịch AI trong 1 phút.`,
});

const sinhtestAddLimiter = createRateLimiter({
  windowMs: 60_000,
  max: SINHTEST_ADD_LIMIT_PER_MIN,
  code: 'SINHTEST_RATE_LIMITED',
  message: `Bạn đã gửi quá ${SINHTEST_ADD_LIMIT_PER_MIN} yêu cầu sinh test trong 1 phút.`,
});

const sinhtestGeneralLimiter = createRateLimiter({
  windowMs: 60_000,
  max: Math.max(60, Number(process.env.SINHTEST_GENERAL_LIMIT_PER_MIN) || 600),
  code: 'SINHTEST_RATE_LIMITED',
  message: 'Quá nhiều yêu cầu tới Phòng Sinh Test trong 1 phút.',
});

const shareRateLimiter = createRateLimiter({
  windowMs: 60_000,
  max: 15,
  code: 'SHARE_RATE_LIMITED',
  message: 'Bạn đã tạo quá nhiều link chia sẻ trong 1 phút.',
});

// ---------- CORS cho mô hình tách Frontend (Vercel/Netlify) + Backend (Render/Railway) ----------
const ALLOWED_ORIGINS = (process.env.ALLOWED_ORIGINS || '')
  .split(',')
  .map((s) => s.trim().replace(/\/+$/, ''))
  .filter(Boolean);

app.use('/api', (req: Request, res: Response, next: NextFunction) => {
  const origin = (req.headers.origin || '').replace(/\/+$/, '');
  const allowAll = ALLOWED_ORIGINS.includes('*');
  const isAllowed = allowAll || (origin && ALLOWED_ORIGINS.includes(origin));

  if (isAllowed) {
    res.setHeader('Access-Control-Allow-Origin', allowAll ? '*' : origin);
    res.setHeader('Vary', 'Origin');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Accept, X-Session, X-Token');
    res.setHeader('Access-Control-Max-Age', '86400');
  }

  if (req.method === 'OPTIONS') {
    const ok = !ALLOWED_ORIGINS.length || Boolean(isAllowed);
    res.status(ok ? 204 : 403).end();
    return;
  }
  next();
});

// Cấu hình Multer bộ nhớ tạm (không ghi rác lên ổ cứng)
const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: MAX_FILE_BYTES,
    files: MAX_FILES,
    fields: 12,
    fieldSize: 512 * 1024,
  },
  fileFilter: (_req, file, cb) => {
    const kind = detectFileKind({
      originalname: file.originalname,
      mimetype: file.mimetype,
      size: 0,
      buffer: Buffer.alloc(0),
    });
    if (!kind) {
      cb(
        new Error(
          `Định dạng tệp "${decodeOriginalName(file.originalname)}" không được hỗ trợ. Chỉ chấp nhận PNG, JPG, WEBP, PDF, DOCX.`,
        ),
      );
      return;
    }
    cb(null, true);
  },
});

function decodeOriginalName(name: string): string {
  try {
    // Sửa lỗi tên file tiếng Việt bị encode latin1 trong header multipart trên một số trình duyệt
    if (/[^\x00-\x7f]/.test(name) && Buffer.from(name, 'latin1').toString('utf8') !== name) {
      const converted = Buffer.from(name, 'latin1').toString('utf8');
      if (!converted.includes('\uFFFD')) return converted;
    }
  } catch {
    // giữ nguyên tên gốc
  }
  return name;
}

function parseHistory(raw: unknown): HistoryTurn[] {
  if (typeof raw !== 'string' || !raw.trim()) return [];
  try {
    const arr = JSON.parse(raw);
    if (!Array.isArray(arr)) return [];
    return arr
      .filter((x) => x && (x.role === 'user' || x.role === 'assistant') && typeof x.text === 'string')
      .map((x) => ({ role: x.role as 'user' | 'assistant', text: x.text }));
  } catch {
    return [];
  }
}

function sendError(res: Response, status: number, code: string, error: string, details?: string) {
  const payload: CompileErrorResponse = { ok: false, code, error };
  if (details) payload.details = details;
  res.status(status).json(payload);
}

function readServerMemory() {
  const rssBytes = process.memoryUsage().rss;
  let totalBytes = 0;

  // Prefer Linux container cgroup limit (accurate on Render/Docker!)
  const cgroupFiles = [
    '/sys/fs/cgroup/memory.max',
    '/sys/fs/cgroup/memory/memory.limit_in_bytes',
  ];
  for (const fp of cgroupFiles) {
    try {
      const raw = fs.readFileSync(fp, 'utf8').trim();
      if (raw && raw !== 'max') {
        const val = Number(raw);
        if (Number.isFinite(val) && val > 0 && val < 64 * 1024 * 1024 * 1024) {
          totalBytes = val;
          break;
        }
      }
    } catch {
      // not present on this OS
    }
  }

  if (!totalBytes) {
    const envMB = Number(process.env.SERVER_RAM_LIMIT_MB);
    if (Number.isFinite(envMB) && envMB >= 64) {
      totalBytes = envMB * 1024 * 1024;
    } else if (process.env.RENDER) {
      totalBytes = 512 * 1024 * 1024; // Render Free default
    } else {
      totalBytes = os.totalmem();
    }
  }

  const usedBytes = Math.min(totalBytes, process.env.RENDER ? rssBytes : os.totalmem() - os.freemem());
  const freeBytes = Math.max(0, totalBytes - usedBytes);
  const totalMB = Math.round(totalBytes / 1024 / 1024);
  const usedMB = Math.round(usedBytes / 1024 / 1024);
  const freeMB = Math.round(freeBytes / 1024 / 1024);
  const freePct = totalBytes > 0 ? Math.round((freeBytes / totalBytes) * 100) : 0;
  const usedPct = 100 - freePct;
  return { usedMB, freeMB, totalMB, freePct, usedPct };
}

// ---------- API AI đọc test mẫu -> tự ráp khối + viết code sinh test ----------
app.post('/api/ai-testgen', aiRateLimiter, async (req: Request, res: Response) => {
  try {
    const body = (req.body || {}) as Record<string, unknown>;
    const sampleInput = String(body.sampleInput || '').trim();
    const inputSpec = String(body.inputSpec || '').trim();
    if (!sampleInput && !inputSpec) {
      res.status(400).json({ ok: false, error: 'Hãy dán ít nhất một test mẫu (.INP) hoặc mô tả định dạng Input.' });
      return;
    }
    const result = await generateTestSpecWithGemini({
      sampleInput,
      sampleOutput: String(body.sampleOutput || '').trim() || undefined,
      inputSpec: inputSpec || undefined,
      constraints: String(body.constraints || '').trim() || undefined,
      subtasks: String(body.subtasks || '').trim() || undefined,
      problemTitle: String(body.problemTitle || '').trim() || undefined,
      code: String(body.code || '').trim() || undefined,
    });
    res.json({ ok: true, ...result });
  } catch (err) {
    const e = err as Error & { status?: number; code?: string };
    const status = e.status && e.status >= 400 && e.status < 600 ? e.status : 500;
    res.status(status).json({
      ok: false,
      code: e.code || 'AI_TESTGEN_FAILED',
      error: e.message || 'Không thể phân tích test mẫu bằng AI.',
    });
  }
});

// ---------- API AI chuyển đổi code giữa C++ / Python / JS ----------
app.post('/api/ai-convert-code', aiRateLimiter, async (req: Request, res: Response) => {
  try {
    const body = (req.body || {}) as Record<string, unknown>;
    const code = String(body.code || '').trim();
    if (!code) {
      res.status(400).json({ ok: false, error: 'Thiếu mã nguồn gốc cần chuyển đổi.' });
      return;
    }
    const valid: CodeLang[] = ['cpp', 'py', 'js'];
    const fromLang = valid.includes(body.fromLang as CodeLang) ? (body.fromLang as CodeLang) : 'cpp';
    const rawTo = Array.isArray(body.toLangs) ? body.toLangs : [];
    const toLangs = rawTo.filter((x): x is CodeLang => valid.includes(x as CodeLang) && x !== fromLang);
    const role: 'solve' | 'gen' | 'checker' = body.role === 'gen' ? 'gen' : body.role === 'checker' ? 'checker' : 'solve';
    const result = await convertCodeWithGemini({ code, fromLang, toLangs, role });
    res.json({ ok: true, ...result });
  } catch (err) {
    const e = err as Error & { status?: number; code?: string };
    const status = e.status && e.status >= 400 && e.status < 600 ? e.status : 500;
    res.status(status).json({
      ok: false,
      code: e.code || 'AI_CONVERT_FAILED',
      error: e.message || 'Không thể chuyển đổi code bằng AI.',
    });
  }
});

// ---------- API AI sinh Custom Checker (C++ / Python / JS) theo đề bài ----------
app.post('/api/ai-checker', aiRateLimiter, async (req: Request, res: Response) => {
  try {
    const body = (req.body || {}) as Record<string, unknown>;
    const hasCtx = Boolean(
      String(body.statement || '').trim() ||
      String(body.outputSpec || '').trim() ||
      String(body.scoringNote || '').trim() ||
      String(body.solutionCode || '').trim() ||
      (Array.isArray(body.samples) && body.samples.length > 0),
    );
    if (!hasCtx) {
      res.status(400).json({ ok: false, error: 'Hãy nhập mô tả đề bài, định dạng output, quy tắc chấm hoặc code giải để AI sinh Checker.' });
      return;
    }
    const result = await generateCheckerWithGemini({
      problemTitle: String(body.problemTitle || '').trim() || undefined,
      code: String(body.code || '').trim() || undefined,
      statement: String(body.statement || '').trim() || undefined,
      inputSpec: String(body.inputSpec || '').trim() || undefined,
      outputSpec: String(body.outputSpec || '').trim() || undefined,
      constraints: String(body.constraints || '').trim() || undefined,
      scoringNote: String(body.scoringNote || '').trim() || undefined,
      samples: Array.isArray(body.samples) ? body.samples : undefined,
      solutionCode: String(body.solutionCode || '').trim() || undefined,
    });
    res.json({ ok: true, ...result });
  } catch (err) {
    const e = err as Error & { status?: number; code?: string };
    const status = e.status && e.status >= 400 && e.status < 600 ? e.status : 500;
    res.status(status).json({
      ok: false,
      code: e.code || 'AI_CHECKER_FAILED',
      error: e.message || 'Không thể sinh Checker bằng AI.',
    });
  }
});

// ---------- API AI dịch nội dung đề thi (VI <-> EN) giữ nguyên LaTeX ----------
app.post('/api/ai-translate', aiRateLimiter, async (req: Request, res: Response) => {
  try {
    const body = (req.body || {}) as Record<string, unknown>;
    const rawTexts = body.texts;
    if (!rawTexts || typeof rawTexts !== 'object' || Array.isArray(rawTexts)) {
      res.status(400).json({ ok: false, error: 'Thiếu danh sách đoạn văn bản cần dịch.' });
      return;
    }
    const targetLang = body.targetLang === 'vi' ? 'vi' : 'en';
    const clean: Record<string, string> = {};
    let totalChars = 0;
    for (const [k, v] of Object.entries(rawTexts as Record<string, unknown>)) {
      const s = String(v == null ? '' : v);
      if (!s.trim()) continue;
      clean[k] = s.slice(0, 8000);
      totalChars += clean[k].length;
      if (totalChars > 40000) break;
    }
    if (!Object.keys(clean).length) {
      res.json({ ok: true, translations: {}, model: 'noop' });
      return;
    }
    const result = await translateExamTextsWithGemini({ texts: clean, targetLang });
    res.json({ ok: true, ...result });
  } catch (err) {
    const e = err as Error & { status?: number; code?: string };
    const status = e.status && e.status >= 400 && e.status < 600 ? e.status : 500;
    res.status(status).json({
      ok: false,
      code: e.code || 'AI_TRANSLATE_FAILED',
      error: e.message || 'Không thể dịch đề thi bằng AI.',
    });
  }
});

const pdfRateLimiter = createRateLimiter({
  windowMs: 60_000,
  max: 20,
  code: 'PDF_RATE_LIMITED',
  message: 'Bạn đã tạo quá nhiều file PDF trong 1 phút.',
});

// ---------- API xuất PDF vector A4 thật bằng Headless Chromium/Edge ----------
app.post('/api/render-pdf', pdfRateLimiter, async (req: Request, res: Response) => {
  try {
    const body = (req.body || {}) as Record<string, unknown>;
    const html = String(body.html || '');
    if (!html || html.length < 20) {
      res.status(400).json({ ok: false, error: 'Thiếu nội dung HTML để xuất PDF.' });
      return;
    }
    if (html.length > 4_800_000) {
      res.status(413).json({ ok: false, error: 'Nội dung HTML quá lớn (tối đa ~4.8MB).' });
      return;
    }
    const rawName = String(body.filename || 'exam.pdf').replace(/[^a-zA-Z0-9._-]/g, '_');
    const filename = rawName.toLowerCase().endsWith('.pdf') ? rawName : `${rawName}.pdf`;
    const pdfBuf = await renderHtmlToPdf(html);
    res.status(200);
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.send(pdfBuf);
  } catch (err) {
    const e = err as Error & { status?: number; code?: string };
    const status = e.status && e.status >= 400 && e.status < 600 ? e.status : 500;
    res.status(status).json({
      ok: false,
      code: e.code || 'PDF_RENDER_FAILED',
      error: e.message || 'Không thể kết xuất PDF vector.',
    });
  }
});

// ---------- API Health (không bao giờ trả API key!) ----------
app.get('/api/health', (_req: Request, res: Response) => {
  const { apiKey, model } = getGeminiConfig();
  const configured = Boolean(apiKey && apiKey !== 'your_gemini_api_key_here');
  res.json({
    ok: true,
    configured,
    model,
    pdfReady: isPdfRenderAvailable(),
    memory: readServerMemory(),
    sinhtest: getSinhtestRuntimeInfo(),
    limits: {
      maxFiles: MAX_FILES,
      maxFileSizeMB: MAX_FILE_SIZE_MB,
      maxTotalSizeMB: MAX_TOTAL_SIZE_MB,
      allowedTypes: ['png', 'jpg', 'jpeg', 'webp', 'pdf', 'docx'],
    },
  });
});

// ---------- API Biên dịch đa phương thức -> JSON cấu trúc web ----------
app.post(
  '/api/compile-post',
  aiRateLimiter,
  (req: Request, res: Response, next: NextFunction) => {
    upload.array('files', MAX_FILES)(req, res, (err: unknown) => {
      if (!err) return next();
      if (err instanceof multer.MulterError) {
        if (err.code === 'LIMIT_FILE_SIZE') {
          return sendError(
            res,
            413,
            'FILE_TOO_LARGE',
            `Tệp đính kèm vượt quá giới hạn ${MAX_FILE_SIZE_MB} MB mỗi tệp. Hãy nén nhỏ tệp hoặc chia làm nhiều lần.`,
          );
        }
        if (err.code === 'LIMIT_FILE_COUNT') {
          return sendError(
            res,
            400,
            'TOO_MANY_FILES',
            `Chỉ được đính kèm tối đa ${MAX_FILES} tệp trong một lần gửi.`,
          );
        }
        return sendError(res, 400, 'UPLOAD_ERROR', `Lỗi tải tệp lên: ${err.message}`);
      }
      return sendError(res, 400, 'INVALID_FILE', err instanceof Error ? err.message : 'Tệp tải lên không hợp lệ.');
    });
  },
  async (req: Request, res: Response) => {
    const rawFiles = (req.files as Express.Multer.File[] | undefined) || [];
    const files: UploadedInputFile[] = rawFiles.map((f) => ({
      originalname: decodeOriginalName(f.originalname),
      mimetype: f.mimetype,
      size: f.size,
      buffer: f.buffer,
    }));

    const totalBytes = files.reduce((sum, f) => sum + f.size, 0);
    if (totalBytes > MAX_TOTAL_BYTES) {
      return sendError(
        res,
        413,
        'TOTAL_SIZE_EXCEEDED',
        `Tổng dung lượng tệp đính kèm (${(totalBytes / 1024 / 1024).toFixed(1)} MB) vượt mức tối đa ${MAX_TOTAL_SIZE_MB} MB.`,
      );
    }

    const prompt = typeof req.body?.prompt === 'string' ? req.body.prompt.trim() : '';
    if (prompt.length > MAX_PROMPT_CHARS) {
      return sendError(
        res,
        400,
        'PROMPT_TOO_LONG',
        `Nội dung nhập quá dài (${prompt.length} ký tự). Giới hạn tối đa là ${MAX_PROMPT_CHARS} ký tự.`,
      );
    }
    if (!prompt && files.length === 0) {
      return sendError(
        res,
        400,
        'EMPTY_INPUT',
        'Vui lòng nhập nội dung chat hoặc đính kèm ít nhất 1 tệp (ảnh, PDF, DOCX).',
      );
    }

    const controller = new AbortController();
    const onClose = () => {
      if (!res.writableEnded) controller.abort();
    };
    res.on('close', onClose);

    try {
      const result = await compilePostWithGemini({
        prompt,
        files,
        history: parseHistory(req.body?.history),
        currentDraftJson: typeof req.body?.currentDraftJson === 'string' ? req.body.currentDraftJson : undefined,
        orgDefault: typeof req.body?.orgDefault === 'string' ? req.body.orgDefault : undefined,
        orgSubDefault: typeof req.body?.orgSubDefault === 'string' ? req.body.orgSubDefault : undefined,
        abortSignal: controller.signal,
      });
      if (!res.writableEnded) {
        return res.json(result);
      }
      return undefined;
    } catch (err) {
      if (res.writableEnded) return undefined;
      const typed = err as Error & { status?: number; code?: string };
      const status = typed.status && typed.status >= 400 && typed.status < 600 ? typed.status : 500;
      const code = typed.code || 'INTERNAL_ERROR';
      if (status >= 500) {
        console.error('[compile-post error]', err);
      }
      return sendError(res, status, code, typed.message || 'Đã xảy ra lỗi không xác định khi biên dịch.');
    } finally {
      res.off('close', onClose);
    }
  },
);

// ---------- API Phòng Sinh Test (Python + Linux g++ qua sinhtest.py) ----------
app.post('/api/sinhtest/add', sinhtestAddLimiter);
app.use('/api/sinhtest', sinhtestGeneralLimiter);
mountSinhtestRoutes(app);

// ---------- API Chia sẻ đề thi online bằng link tạm (1h / 2h / 6h) ----------
app.post('/api/share', shareRateLimiter);
app.post('/api/share/:id/update', shareRateLimiter);
mountShareRoutes(app);
mountSupabaseStorageRoutes(app);
mountGDriveStorageRoutes(app);

// ---------- Chặn truy cập tệp nhạy cảm / mã nguồn server / rác test ----------
const BLOCKED_PREFIXES = [
  '/src/',
  '/dist/',
  '/node_modules/',
  '/api/',
  '/scripts/',
  '/.env',
  '/.git',
  '/.vscode/',
  '/.vercel/',
  '/package',
  '/tsconfig',
  '/sinhtest.py',
  '/dockerfile',
  '/render.yaml',
  '/vercel.json',
  '/skill.md',
];
const BLOCKED_EXTS = ['.inp', '.out', '.ts', '.py', '.md', '.yaml', '.yml', '.map', '.log'];
app.use((req: Request, res: Response, next: NextFunction) => {
  const lower = req.path.toLowerCase();
  if (
    BLOCKED_PREFIXES.some((p) => lower === p || lower.startsWith(p)) ||
    BLOCKED_EXTS.some((ext) => lower.endsWith(ext))
  ) {
    res.status(404).end();
    return;
  }
  next();
});

// Đường dẫn đẹp tương thích các liên kết sẵn có trong index.html
app.get('/huong-dan', (_req, res) => res.sendFile(path.join(ROOT_DIR, 'huong-dan.html')));
app.get('/sinhtest-studio', (_req, res) => res.sendFile(path.join(ROOT_DIR, 'sinh-test-trinh-duyet.html')));
app.get('/stress-test', (_req, res) => res.sendFile(path.join(ROOT_DIR, 'stress-test.html')));
app.get('/sinh-test-trinh-duyet', (_req, res) => res.redirect(301, '/sinhtest-studio'));
app.get('/pokelabstudiothanks', (_req, res) => res.sendFile(path.join(ROOT_DIR, 'Pokelabstudiothanks.html')));
app.get('/thanks', (_req, res) => res.sendFile(path.join(ROOT_DIR, 'Pokelabstudiothanks.html')));

// PWA manifest & Service Worker
app.get('/manifest.json', (_req, res) => {
  res.setHeader('Content-Type', 'application/manifest+json; charset=utf-8');
  res.sendFile(path.join(ROOT_DIR, 'manifest.json'));
});
app.get('/sw.js', (_req, res) => {
  res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
  res.setHeader('Service-Worker-Allowed', '/');
  res.sendFile(path.join(ROOT_DIR, 'sw.js'));
});

// Tương thích ngược cho dữ liệu JSON / link chia sẻ cũ trỏ thẳng tới ảnh ở thư mục gốc
for (const img of ['backround.jpg', 'Ceoworldmaster.png', 'daumoc.png', 'draco.webp', 'drain.png', 'dranote.png', 'draout.png', 'logo.png', 'logomain.png', 'thumbnail.png']) {
  app.get(`/${img}`, (_req, res) => res.sendFile(path.join(ROOT_DIR, 'assets', 'img', img)));
}

// Phục vụ các file tĩnh công khai
app.use(
  express.static(ROOT_DIR, {
    index: 'index.html',
    dotfiles: 'deny',
  }),
);

// Xử lý lỗi chung
app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
  console.error('[server error]', err);
  sendError(res, 500, 'SERVER_ERROR', 'Lỗi máy chủ nội bộ.');
});

const server = app.listen(PORT, () => {
  const { apiKey, model } = getGeminiConfig();
  const configured = Boolean(apiKey && apiKey !== 'your_gemini_api_key_here');
  console.log(`\n🚀 Trình soạn đề thi Tin học + Google AI Studio đang chạy tại: http://localhost:${PORT}`);
  console.log(`   Model Gemini : ${model}`);
  console.log(`   API Key      : ${configured ? '✓ Đã cấu hình (.env.local / env)' : '⚠ CHƯA cấu hình — tạo file .env.local từ .env.example'}`);
  console.log(`   Giới hạn tệp : Tối đa ${MAX_FILES} tệp · ${MAX_FILE_SIZE_MB} MB/tệp · ${MAX_TOTAL_SIZE_MB} MB/lần\n`);
});

server.on('error', (err: NodeJS.ErrnoException) => {
  if (err.code === 'EADDRINUSE') {
    console.error(`\n⚠ Cổng ${PORT} đang được sử dụng. Hãy tắt tiến trình cũ hoặc chạy với $env:PORT=3001; npm start\n`);
  } else {
    console.error('[server listen error]', err);
  }
  stopSinhtestWorker();
  process.exit(1);
});

let shuttingDown = false;
function gracefulShutdown(signal: string) {
  if (shuttingDown) return;
  shuttingDown = true;
  console.log(`\n[shutdown] Nhận tín hiệu ${signal} — đang đóng server và tiến trình sinhtest.py...`);
  stopSinhtestWorker();

  const forceTimer = setTimeout(() => {
    console.warn('[shutdown] Quá thời gian chờ — buộc thoát tiến trình.');
    process.exit(0);
  }, 3000);
  if (typeof forceTimer.unref === 'function') forceTimer.unref();

  server.close(() => {
    clearTimeout(forceTimer);
    console.log('[shutdown] Đã đóng sạch cổng ' + PORT + '. Tạm biệt!');
    process.exit(0);
  });
}

process.on('SIGINT', () => gracefulShutdown('SIGINT'));
process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
process.on('SIGHUP', () => gracefulShutdown('SIGHUP'));
