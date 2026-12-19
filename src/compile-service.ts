import { GoogleGenAI, type Part } from '@google/genai';
import { extractDocxContent } from './docx.js';
import {
  GEMINI_RESPONSE_SCHEMA,
  normalizeCompiledProblems,
  parseGeminiJsonSafely,
} from './schema.js';
import { SYSTEM_INSTRUCTION } from './system-instruction.js';
import type {
  AttachmentSummary,
  CompileSuccessResponse,
  HistoryTurn,
} from './types.js';

export interface UploadedInputFile {
  originalname: string;
  mimetype: string;
  size: number;
  buffer: Buffer;
}

export interface CompilePostInput {
  prompt: string;
  files: UploadedInputFile[];
  history: HistoryTurn[];
  currentDraftJson?: string;
  orgDefault?: string;
  orgSubDefault?: string;
  abortSignal?: AbortSignal;
}

const IMAGE_MIMES = new Set(['image/png', 'image/jpeg', 'image/webp']);
const PDF_MIME = 'application/pdf';
const DOCX_MIME = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';

export function detectFileKind(file: UploadedInputFile): 'image' | 'pdf' | 'docx' | null {
  const name = (file.originalname || '').toLowerCase();
  const mime = (file.mimetype || '').toLowerCase();

  if (IMAGE_MIMES.has(mime) || /\.(png|jpe?g|webp)$/i.test(name)) {
    return 'image';
  }
  if (mime === PDF_MIME || /\.pdf$/i.test(name)) {
    return 'pdf';
  }
  if (mime === DOCX_MIME || /\.docx$/i.test(name)) {
    return 'docx';
  }
  return null;
}

function resolveImageMime(file: UploadedInputFile): string {
  const mime = (file.mimetype || '').toLowerCase();
  if (IMAGE_MIMES.has(mime)) return mime;
  const name = (file.originalname || '').toLowerCase();
  if (name.endsWith('.png')) return 'image/png';
  if (name.endsWith('.webp')) return 'image/webp';
  return 'image/jpeg';
}

export function getGeminiConfig() {
  const apiKey = (process.env.GEMINI_API_KEY || '').trim();
  const model = (process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite').trim();
  return { apiKey, model };
}

const FALLBACK_MODELS = ['gemini-3.5-flash-lite', 'gemini-3.1-flash-lite', 'gemini-flash-lite-latest'];

function translateGeminiError(err: unknown): { message: string; code: string; status: number } {
  const raw = err instanceof Error ? err.message : String(err);
  if (/API_KEY_INVALID|API key not valid|PERMISSION_DENIED/i.test(raw)) {
    return {
      message: 'GEMINI_API_KEY không hợp lệ hoặc chưa được cấp quyền trên Google AI Studio. Hãy kiểm tra lại file .env.local.',
      code: 'INVALID_API_KEY',
      status: 401,
    };
  }
  if (/UNAVAILABLE|high demand|503|service_unavailable/i.test(raw)) {
    return {
      message: 'Model Gemini đang quá tải tạm thời (503). Hãy thử lại sau vài giây hoặc đổi GEMINI_MODEL trong .env.local (vd: gemini-3.8-flash hoặc gemini-flash-latest).',
      code: 'MODEL_UNAVAILABLE',
      status: 503,
    };
  }
  if (/RESOURCE_EXHAUSTED|quota|429/i.test(raw)) {
    return {
      message: 'Đã vượt giới hạn quota / tốc độ gọi Gemini API. Vui lòng đợi một chút rồi thử lại.',
      code: 'RATE_LIMITED',
      status: 429,
    };
  }
  if (/NOT_FOUND|model.*not found|unsupported model|no longer available/i.test(raw)) {
    return {
      message: `Model Gemini cấu hình trong GEMINI_MODEL không khả dụng. Hãy đổi GEMINI_MODEL trong .env.local (vd: gemini-4-hydrogen, gemini-3.8-flash hoặc gemini-flash-latest).`,
      code: 'MODEL_NOT_FOUND',
      status: 400,
    };
  }
  if (/abort|cancelled|canceled/i.test(raw)) {
    return {
      message: 'Đã hủy yêu cầu biên dịch.',
      code: 'REQUEST_ABORTED',
      status: 499,
    };
  }
  if (/SAFETY|blocked/i.test(raw)) {
    return {
      message: 'Nội dung bị bộ lọc an toàn của Gemini từ chối xử lý. Hãy điều chỉnh lại tệp/văn bản đầu vào.',
      code: 'SAFETY_BLOCKED',
      status: 422,
    };
  }
  return {
    message: raw || 'Có lỗi khi gọi Google AI Studio. Vui lòng thử lại.',
    code: 'GEMINI_ERROR',
    status: 500,
  };
}

export async function compilePostWithGemini(input: CompilePostInput): Promise<CompileSuccessResponse> {
  const startedAt = Date.now();
  const { apiKey, model } = getGeminiConfig();

  if (!apiKey || apiKey === 'your_gemini_api_key_here') {
    const err = new Error(
      'Chưa cấu hình GEMINI_API_KEY ở server. Hãy sao chép .env.example thành .env.local, điền API key từ Google AI Studio rồi khởi động lại server.',
    );
    (err as Error & { status?: number; code?: string }).status = 503;
    (err as Error & { status?: number; code?: string }).code = 'MISSING_API_KEY';
    throw err;
  }

  const parts: Part[] = [];
  const attachments: AttachmentSummary[] = [];
  const extraWarnings: string[] = [];
  const sourceTypes = new Set<string>();

  if (input.prompt.trim()) {
    sourceTypes.add('chat');
  }

  // 1. Chuẩn bị các phần dữ liệu đính kèm (DOCX -> mammoth markdown, ảnh/PDF -> inlineData)
  for (let i = 0; i < input.files.length; i++) {
    const file = input.files[i];
    const kind = detectFileKind(file);
    if (!kind) {
      throw Object.assign(
        new Error(`Định dạng tệp "${file.originalname}" không được hỗ trợ. Chỉ chấp nhận PNG, JPG, WEBP, PDF, DOCX.`),
        { status: 400, code: 'UNSUPPORTED_FILE_TYPE' },
      );
    }

    if (kind === 'docx') {
      sourceTypes.add('docx');
      const extracted = await extractDocxContent(file.buffer, file.originalname);
      extraWarnings.push(...extracted.warnings);
      attachments.push({
        name: file.originalname,
        kind: 'docx',
        mimeType: DOCX_MIME,
        sizeBytes: file.size,
        detail: `${extracted.headingCount} tiêu đề · ${extracted.tableCount} bảng · ${extracted.listItemCount} mục danh sách`,
      });
      parts.push({
        text: `\n=== NỘI DUNG TỆP DOCX: "${file.originalname}" (đã trích xuất bằng mammoth, giữ heading/danh sách/bảng) ===\n${extracted.markdown}\n=== HẾT TỆP "${file.originalname}" ===\n`,
      });
    } else if (kind === 'pdf') {
      sourceTypes.add('pdf');
      attachments.push({
        name: file.originalname,
        kind: 'pdf',
        mimeType: PDF_MIME,
        sizeBytes: file.size,
        detail: 'Gửi trực tiếp đa phương thức cho Gemini',
      });
      parts.push({ text: `\n[Đính kèm PDF #${i + 1}: "${file.originalname}"]` });
      parts.push({
        inlineData: {
          mimeType: PDF_MIME,
          data: file.buffer.toString('base64'),
        },
      });
    } else {
      sourceTypes.add('image');
      const mimeType = resolveImageMime(file);
      attachments.push({
        name: file.originalname,
        kind: 'image',
        mimeType,
        sizeBytes: file.size,
        detail: 'Ảnh đa phương thức',
      });
      parts.push({ text: `\n[Đính kèm hình ảnh #${i + 1}: "${file.originalname}"]` });
      parts.push({
        inlineData: {
          mimeType,
          data: file.buffer.toString('base64'),
        },
      });
    }
  }

  // 2. Ghép ngữ cảnh hội thoại gần nhất (tối đa 6 lượt để tiết kiệm token)
  const instructionBlocks: string[] = [];
  if (input.orgDefault || input.orgSubDefault) {
    instructionBlocks.push(
      `THÔNG TIN MẶC ĐỊNH CỦA ĐỀ ĐANG MỞ (dùng nếu tài liệu gốc không ghi):\n- Đơn vị (org): "${input.orgDefault || ''}"\n- Tiêu đề phụ (orgSub): "${input.orgSubDefault || ''}"`,
    );
  }

  const recentHistory = (input.history || []).slice(-6).filter((t) => t.text.trim());
  if (recentHistory.length) {
    const formatted = recentHistory
      .map((t) => `[${t.role === 'user' ? 'Người dùng' : 'Trợ lý AI'}]: ${t.text.slice(0, 1200)}`)
      .join('\n');
    instructionBlocks.push(`NGỮ CẢNH HỘI THOẠI TRƯỚC ĐÓ:\n${formatted}`);
  }

  if (input.currentDraftJson && input.currentDraftJson.trim()) {
    const draft = input.currentDraftJson.slice(0, 30_000);
    instructionBlocks.push(
      `BẢN NHÁP HIỆN TẠI (CHẾ ĐỘ CHỈNH SỬA / BIÊN DỊCH LẠI THEO GÓP Ý — giữ nguyên các phần tốt không được yêu cầu sửa):\n${draft}`,
    );
  }

  instructionBlocks.push(
    input.prompt.trim()
      ? `YÊU CẦU / VĂN BẢN CHAT CỦA NGƯỜI DÙNG:\n${input.prompt.trim()}`
      : 'YÊU CẦU: Hãy đọc kỹ toàn bộ tệp đính kèm ở trên và biên dịch đầy đủ thành cấu trúc JSON chuẩn của web.',
  );

  parts.unshift({ text: instructionBlocks.join('\n\n') });

  // 3. Gọi Gemini API với Structured Output (JSON Schema) + fallback tự động khi 503/404
  const ai = new GoogleGenAI({ apiKey });
  const candidateModels = [model, ...FALLBACK_MODELS.filter((m) => m !== model)];

  let rawResponseText = '';
  let usedModel = model;
  let lastErr: unknown = null;

  for (let i = 0; i < candidateModels.length; i++) {
    const currentModel = candidateModels[i];
    try {
      const response = await ai.models.generateContent({
        model: currentModel,
        contents: [{ role: 'user', parts }],
        config: {
          systemInstruction: SYSTEM_INSTRUCTION,
          responseMimeType: 'application/json',
          responseSchema: GEMINI_RESPONSE_SCHEMA,
          temperature: 0.2,
          abortSignal: input.abortSignal,
        },
      });
      rawResponseText = response.text || '';
      usedModel = currentModel;
      if (i > 0) {
        extraWarnings.push(
          `Model chính "${model}" tạm thời quá tải/không khả dụng, hệ thống đã tự chuyển sang "${currentModel}".`,
        );
      }
      lastErr = null;
      break;
    } catch (err) {
      lastErr = err;
      const mapped = translateGeminiError(err);
      const retryable = mapped.code === 'MODEL_UNAVAILABLE' || mapped.code === 'MODEL_NOT_FOUND';
      if (!retryable || i === candidateModels.length - 1 || input.abortSignal?.aborted) {
        throw Object.assign(new Error(mapped.message), {
          status: mapped.status,
          code: mapped.code,
        });
      }
    }
  }

  if (lastErr) {
    const mapped = translateGeminiError(lastErr);
    throw Object.assign(new Error(mapped.message), {
      status: mapped.status,
      code: mapped.code,
    });
  }

  // 4. Parse & validate phòng thủ + map sang schema lưu bài chính xác của index.html
  const { envelope, parsedVia } = parseGeminiJsonSafely(rawResponseText);
  const sourceSummary = [...sourceTypes].join('+') || 'chat';
  const problems = normalizeCompiledProblems(envelope, {
    org: input.orgDefault,
    orgSub: input.orgSubDefault,
    sourceSummary,
  });

  const mergedWarnings = [...extraWarnings, ...envelope.warnings];
  if (parsedVia === 'fallback') {
    mergedWarnings.unshift('AI trả về JSON cần làm sạch nhẹ trước khi đọc; hệ thống đã tự khôi phục an toàn.');
  }

  return {
    ok: true,
    model: usedModel,
    processingMs: Date.now() - startedAt,
    parsedVia,
    aiNotes: envelope.aiNotes,
    warnings: mergedWarnings,
    changesSummary: envelope.changesSummary,
    attachments,
    problems,
  };
}
