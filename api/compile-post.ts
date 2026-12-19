import type { IncomingMessage, ServerResponse } from 'node:http';
import multer from 'multer';
import {
  compilePostWithGemini,
  detectFileKind,
  type UploadedInputFile,
} from '../src/compile-service.js';
import type { CompileErrorResponse, HistoryTurn } from '../src/types.js';

export const config = {
  api: {
    bodyParser: false,
  },
};

const MAX_FILE_SIZE_MB = Math.max(1, Number(process.env.MAX_FILE_SIZE_MB) || 4);
const MAX_TOTAL_SIZE_MB = Math.max(MAX_FILE_SIZE_MB, Number(process.env.MAX_TOTAL_SIZE_MB) || 4);
const MAX_FILES = Math.max(1, Number(process.env.MAX_FILES) || 4);

const MAX_FILE_BYTES = MAX_FILE_SIZE_MB * 1024 * 1024;
const MAX_TOTAL_BYTES = MAX_TOTAL_SIZE_MB * 1024 * 1024;

function decodeOriginalName(name: string): string {
  try {
    if (/[^\x00-\x7f]/.test(name) && Buffer.from(name, 'latin1').toString('utf8') !== name) {
      const converted = Buffer.from(name, 'latin1').toString('utf8');
      if (!converted.includes('\uFFFD')) return converted;
    }
  } catch {
    // ignore
  }
  return name;
}

function sendJson(res: ServerResponse, status: number, payload: unknown) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.end(JSON.stringify(payload));
}

function sendError(res: ServerResponse, status: number, code: string, error: string) {
  const payload: CompileErrorResponse = { ok: false, code, error };
  sendJson(res, status, payload);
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

type VercelRequest = IncomingMessage & {
  method?: string;
  body?: Record<string, unknown>;
  files?: Express.Multer.File[];
};

function runMulter(req: VercelRequest, res: ServerResponse): Promise<void> {
  return new Promise((resolve, reject) => {
    upload.array('files', MAX_FILES)(req as never, res as never, (err: unknown) => {
      if (err) reject(err);
      else resolve();
    });
  });
}

export default async function handler(req: VercelRequest, res: ServerResponse) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return sendError(res, 405, 'METHOD_NOT_ALLOWED', 'Chỉ hỗ trợ phương thức POST.');
  }

  try {
    await runMulter(req, res);
  } catch (err) {
    if (err instanceof multer.MulterError) {
      if (err.code === 'LIMIT_FILE_SIZE') {
        return sendError(
          res,
          413,
          'FILE_TOO_LARGE',
          `Tệp đính kèm vượt quá giới hạn ${MAX_FILE_SIZE_MB} MB mỗi tệp trên Vercel. Hãy nén nhỏ tệp hoặc chia làm nhiều lần.`,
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
  }

  const rawFiles = req.files || [];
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

  const body = req.body || {};
  const prompt = typeof body.prompt === 'string' ? body.prompt.trim() : '';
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
      history: parseHistory(body.history),
      currentDraftJson: typeof body.currentDraftJson === 'string' ? body.currentDraftJson : undefined,
      orgDefault: typeof body.orgDefault === 'string' ? body.orgDefault : undefined,
      orgSubDefault: typeof body.orgSubDefault === 'string' ? body.orgSubDefault : undefined,
      abortSignal: controller.signal,
    });
    if (!res.writableEnded) {
      return sendJson(res, 200, result);
    }
    return undefined;
  } catch (err) {
    if (res.writableEnded) return undefined;
    const typed = err as Error & { status?: number; code?: string };
    const status = typed.status && typed.status >= 400 && typed.status < 600 ? typed.status : 500;
    const code = typed.code || 'INTERNAL_ERROR';
    if (status >= 500) {
      console.error('[vercel compile-post error]', err);
    }
    return sendError(res, status, code, typed.message || 'Đã xảy ra lỗi khi biên dịch.');
  } finally {
    res.off('close', onClose);
  }
}
