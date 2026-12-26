import crypto from 'node:crypto';
import { Type, type Schema } from '@google/genai';
import { z } from 'zod';
import type {
  ArticleSection,
  CodeLang,
  CompiledProblem,
  ExamProblemState,
  RawCompiledProblem,
  RawGeminiEnvelope,
  ScoringTable,
  SolBlock,
  SolDoc,
  SolSub,
  SubtaskItem,
} from './types.js';

/**
 * Schema ép kiểu đầu ra có cấu trúc (Structured Output) cho Gemini API.
 * Không dùng additionalProperties để tương thích tối đa với Gemini JSON Schema.
 */
export const GEMINI_RESPONSE_SCHEMA: Schema = {
  type: Type.OBJECT,
  properties: {
    aiNotes: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: 'Ghi chú ngắn gọn bằng tiếng Việt về cách AI đã chuẩn hóa nội dung.',
    },
    warnings: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: 'Cảnh báo thiếu dữ liệu, chỗ ảnh/PDF mờ, hoặc điểm cần người dùng kiểm tra lại.',
    },
    changesSummary: {
      type: Type.STRING,
      description: 'Tóm tắt thay đổi so với bản trước (hoặc mô tả ngắn bản biên dịch mới).',
    },
    problems: {
      type: Type.ARRAY,
      description: 'Danh sách các bài thi/bài viết đã biên dịch (ít nhất 1 phần tử).',
      items: {
        type: Type.OBJECT,
        properties: {
          org: { type: Type.STRING, description: 'Tên đơn vị / kỳ thi (1 dòng, để trống nếu không có).' },
          orgSub: { type: Type.STRING, description: 'Tiêu đề phụ / vòng thi (1 dòng, để trống nếu không có).' },
          title: { type: Type.STRING, description: 'Tiêu đề bài (1 dòng).' },
          slug: { type: Type.STRING, description: 'Slug URL kebab-case chữ thường không dấu tiếng Việt.' },
          excerpt: { type: Type.STRING, description: 'Tóm tắt ngắn 1-2 câu (không markdown).' },
          category: { type: Type.STRING, description: 'Chuyên mục/dạng bài (vd: Đề thi Tin học, Quy hoạch động, Đồ thị).' },
          tags: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
            description: '2-5 tag dạng bài Tin học ngắn gọn (ưu tiên: DP, Greedy, Graph, BFS/DFS, Binary Search, Two Pointers, Sliding Window, Prefix Sum, Segment Tree, BIT/Fenwick, DSU, Dijkstra, MST, Math, Number Theory, Combinatorics, String, Hashing, Bitmask, Backtracking, Sorting, Ad-hoc, Geometry, Tree).',
          },
          difficulty: {
            type: Type.STRING,
            description: 'Độ khó chuẩn hóa: easy | medium | hard | vhard | hsg-tinh | hsg-qg (hoặc để trống nếu không rõ).',
          },
          algo: {
            type: Type.STRING,
            description: 'Tóm tắt 1 dòng ngắn gọn thuật toán/ý tưởng chính kèm độ phức tạp nếu rõ (vd: Cửa sổ trượt — O(n)). Để trống nếu không chắc chắn.',
          },
          file: { type: Type.STRING, description: 'Tên tệp I/O, vd APPLE.*' },
          code: { type: Type.STRING, description: 'Mã bài viết hoa, vd DRB01 hoặc APPLE' },
          time: { type: Type.STRING, description: 'Giới hạn thời gian, vd 1 giây / test' },
          mem: { type: Type.STRING, description: 'Giới hạn bộ nhớ, vd 256 MB' },
          desc: { type: Type.STRING, description: 'Phần mô tả bài (định dạng theo quy tắc của web + KaTeX $...$).' },
          requirement: { type: Type.STRING, description: 'Yêu cầu cần tính/in ra.' },
          inputReq: { type: Type.STRING, description: 'Định dạng dữ liệu vào (không ghi miền giá trị trong ngoặc).' },
          outputReq: { type: Type.STRING, description: 'Định dạng dữ liệu ra.' },
          gcons: { type: Type.STRING, description: 'Ràng buộc chung, mỗi dòng 1 ràng buộc.' },
          subtasks: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                label: { type: Type.STRING, description: 'Nhãn điểm/phần trăm, vd: 30 điểm' },
                condition: { type: Type.STRING, description: 'Điều kiện thêm của subtask (mỗi dòng 1 ý).' },
              },
              required: ['label', 'condition'],
            },
          },
          scoring: {
            type: Type.OBJECT,
            properties: {
              enabled: { type: Type.BOOLEAN },
              title: { type: Type.STRING },
              position: { type: Type.STRING, enum: ['before', 'after'] },
              intro: { type: Type.STRING },
              headers: { type: Type.ARRAY, items: { type: Type.STRING } },
              rows: {
                type: Type.ARRAY,
                items: { type: Type.ARRAY, items: { type: Type.STRING } },
              },
              sumLast: { type: Type.BOOLEAN },
              target: { type: Type.STRING },
              outro: { type: Type.STRING },
            },
            required: ['enabled', 'title', 'position', 'intro', 'headers', 'rows', 'sumLast', 'target', 'outro'],
          },
          tests: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                input: { type: Type.STRING, description: 'Dữ liệu input nguyên văn, KHÔNG kèm ``` bao ngoài.' },
                output: { type: Type.STRING, description: 'Dữ liệu output nguyên văn, KHÔNG kèm ``` bao ngoài.' },
                explain: { type: Type.STRING, description: 'Giải thích test mẫu (có thể để trống).' },
              },
              required: ['input', 'output', 'explain'],
            },
          },
          note: { type: Type.STRING, description: 'Ghi chú hiển thị cho thí sinh/người đọc (khác Nhận xét trong Lời giải).' },
          solHead: { type: Type.STRING, description: 'Tiêu đề bài trong tài liệu lời giải (nếu có).' },
          solSubs: {
            type: Type.ARRAY,
            description: 'Các mục trong phần Lời giải. Để [] nếu đầu vào không có lời giải.',
            items: {
              type: Type.OBJECT,
              properties: {
                title: { type: Type.STRING },
                kind: { type: Type.STRING, enum: ['subtask', 'note'] },
                blocks: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      type: { type: Type.STRING, enum: ['text', 'code'] },
                      lang: { type: Type.STRING, description: 'cpp | py | pas | java | js | text (khi type=code).' },
                      content: { type: Type.STRING },
                      caption: { type: Type.STRING },
                    },
                    required: ['type', 'content'],
                  },
                },
              },
              required: ['title', 'kind', 'blocks'],
            },
          },
          notes: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
            description: 'Ghi chú biên dịch riêng cho bài này.',
          },
          warnings: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
            description: 'Cảnh báo riêng cho bài này.',
          },
        },
        required: [
          'org',
          'orgSub',
          'title',
          'slug',
          'excerpt',
          'category',
          'tags',
          'difficulty',
          'algo',
          'file',
          'code',
          'time',
          'mem',
          'desc',
          'requirement',
          'inputReq',
          'outputReq',
          'gcons',
          'subtasks',
          'scoring',
          'tests',
          'note',
          'solHead',
          'solSubs',
          'notes',
          'warnings',
        ],
      },
    },
  },
  required: ['aiNotes', 'warnings', 'changesSummary', 'problems'],
};

/**
 * Zod validator phòng thủ phía server (chấp nhận thiếu trường lẻ và tự bù giá trị an toàn).
 */
const str = z.preprocess((v) => (v == null ? '' : String(v)), z.string());
const strArr = z.preprocess(
  (v) => (Array.isArray(v) ? v.map((x) => String(x ?? '').trim()).filter(Boolean) : []),
  z.array(z.string()),
);

const SubtaskSchema = z.object({
  label: str,
  condition: str,
});

const TestSchema = z.object({
  input: str,
  output: str,
  explain: str,
});

const SolBlockSchema = z.object({
  type: z.enum(['text', 'code']).catch('text'),
  lang: str.optional().default('cpp'),
  content: str,
  caption: str.optional().default(''),
});

const SolSubSchema = z.object({
  title: str,
  kind: z.enum(['subtask', 'note']).catch('subtask'),
  blocks: z.array(SolBlockSchema).default([]),
});

const ScoringSchema = z
  .object({
    enabled: z.boolean().catch(false),
    title: str,
    position: z.enum(['before', 'after']).catch('after'),
    intro: str,
    headers: strArr,
    rows: z
      .preprocess(
        (v) => (Array.isArray(v) ? v.map((r) => (Array.isArray(r) ? r.map((c) => String(c ?? '')) : [])) : []),
        z.array(z.array(z.string())),
      )
      .default([]),
    sumLast: z.boolean().catch(false),
    target: str,
    outro: str,
  })
  .default({
    enabled: false,
    title: 'Scoring',
    position: 'after',
    intro: '',
    headers: [],
    rows: [],
    sumLast: false,
    target: '',
    outro: '',
  });

const RawProblemSchema = z.object({
  org: str,
  orgSub: str,
  title: str,
  slug: str,
  excerpt: str,
  category: str,
  tags: strArr,
  difficulty: str,
  algo: str.optional().default(''),
  file: str,
  code: str,
  time: str,
  mem: str,
  desc: str,
  requirement: str,
  inputReq: str,
  outputReq: str,
  gcons: str,
  subtasks: z.array(SubtaskSchema).default([]),
  scoring: ScoringSchema,
  tests: z.array(TestSchema).default([]),
  note: str,
  solHead: str,
  solSubs: z.array(SolSubSchema).default([]),
  notes: strArr,
  warnings: strArr,
});

const RawEnvelopeSchema = z.object({
  aiNotes: strArr,
  warnings: strArr,
  changesSummary: str,
  problems: z.array(RawProblemSchema).min(1, 'AI không trả về bài viết nào hợp lệ.'),
});

function uid(): string {
  return `ai_${crypto.randomBytes(5).toString('hex')}`;
}

export function slugifyVi(input: string): string {
  return input
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);
}

function normalizeCodeLang(raw?: string): CodeLang {
  const s = (raw || '').trim().toLowerCase();
  if (s === 'c++' || s === 'cpp' || s === 'c' || s === 'cc' || s === 'cxx') return 'cpp';
  if (s === 'python' || s === 'py' || s === 'python3') return 'py';
  if (s === 'pascal' || s === 'pas') return 'pas';
  if (s === 'java') return 'java';
  if (s === 'javascript' || s === 'js' || s === 'node' || s === 'ts') return 'js';
  if (s === 'text' || s === 'txt' || s === 'plain' || s === 'pseudocode') return 'text';
  return 'cpp';
}

function stripTrailingCommasOutsideStrings(src: string): string {
  let out = '';
  let inString = false;
  let escaped = false;
  for (let i = 0; i < src.length; i++) {
    const ch = src[i];
    if (inString) {
      out += ch;
      if (escaped) escaped = false;
      else if (ch === '\\') escaped = true;
      else if (ch === '"') inString = false;
      continue;
    }
    if (ch === '"') {
      inString = true;
      out += ch;
      continue;
    }
    if (ch === ',') {
      let j = i + 1;
      while (j < src.length && /\s/.test(src[j])) j++;
      if (src[j] === '}' || src[j] === ']') continue;
    }
    out += ch;
  }
  return out;
}

function extractBalancedJsonObject(src: string): string | null {
  const start = src.indexOf('{');
  if (start === -1) return null;
  let depth = 0;
  let inString = false;
  let escaped = false;
  for (let i = start; i < src.length; i++) {
    const ch = src[i];
    if (inString) {
      if (escaped) escaped = false;
      else if (ch === '\\') escaped = true;
      else if (ch === '"') inString = false;
      continue;
    }
    if (ch === '"') inString = true;
    else if (ch === '{') depth++;
    else if (ch === '}') {
      depth--;
      if (depth === 0) return src.slice(start, i + 1);
    }
  }
  return null;
}

/**
 * Parse JSON an toàn từ text Gemini trả về (hỗ trợ fallback nếu AI lỡ bọc markdown fence hoặc thêm dấu phẩy thừa).
 */
export function parseGeminiJsonSafely(rawText: string): {
  envelope: RawGeminiEnvelope;
  parsedVia: 'direct' | 'fallback';
} {
  const trimmed = (rawText || '').trim();
  if (!trimmed) {
    throw new Error('Gemini trả về phản hồi rỗng. Vui lòng thử lại hoặc bổ sung mô tả rõ hơn.');
  }

  let parsedUnknown: unknown;
  let parsedVia: 'direct' | 'fallback' = 'direct';

  try {
    parsedUnknown = JSON.parse(trimmed);
  } catch {
    parsedVia = 'fallback';
    const unfenced = trimmed
      .replace(/^```(?:json)?\s*/i, '')
      .replace(/\s*```$/i, '')
      .trim();
    const candidates = [
      unfenced,
      extractBalancedJsonObject(unfenced),
      extractBalancedJsonObject(trimmed),
    ].filter((x): x is string => Boolean(x));

    let ok = false;
    let lastErr: unknown;
    for (const candidate of candidates) {
      for (const attempt of [candidate, stripTrailingCommasOutsideStrings(candidate)]) {
        try {
          parsedUnknown = JSON.parse(attempt);
          ok = true;
          break;
        } catch (err) {
          lastErr = err;
        }
      }
      if (ok) break;
    }

    if (!ok) {
      throw new Error(
        `Không thể đọc JSON từ AI Studio (${lastErr instanceof Error ? lastErr.message : 'định dạng không hợp lệ'}). Hãy bấm thử lại.`,
      );
    }
  }

  // Hỗ trợ nếu AI vô tình trả về trực tiếp 1 object bài thay vì envelope { problems: [...] }
  if (
    parsedUnknown &&
    typeof parsedUnknown === 'object' &&
    !Array.isArray(parsedUnknown) &&
    !('problems' in parsedUnknown) &&
    ('title' in parsedUnknown || 'desc' in parsedUnknown)
  ) {
    parsedVia = 'fallback';
    parsedUnknown = {
      aiNotes: [],
      warnings: ['AI trả về 1 bài đơn lẻ, hệ thống đã tự gói lại theo cấu trúc chuẩn.'],
      changesSummary: '',
      problems: [parsedUnknown],
    };
  }

  const result = RawEnvelopeSchema.safeParse(parsedUnknown);
  if (!result.success) {
    const issueMsg = result.error.issues
      .slice(0, 3)
      .map((i) => `${i.path.join('.') || 'root'}: ${i.message}`)
      .join('; ');
    throw new Error(`Dữ liệu AI trả về chưa đúng cấu trúc lưu của web (${issueMsg}).`);
  }

  return { envelope: result.data as RawGeminiEnvelope, parsedVia };
}

const SPECIAL_SCORING_RE =
  /(checker|công\s*thức|cong\s*thuc|chỉ\s*được\s*tính|chi\s*duoc\s*tinh|đúng\s*(?:hết|tất\s*cả|toàn\s*bộ)|dung\s*(?:het|tat\s*ca|toan\s*bo)|all[\s-]*or[\s-]*nothing|partial|từng\s*phần|tung\s*phan|sai\s*số|sai\s*so|tỷ\s*lệ|ty\s*le|trọng\s*số|trong\s*so|quy\s*tắc\s*chấm|cách\s*chấm|cach\s*cham)/i;

function normalizeScoring(
  raw: RawCompiledProblem['scoring'],
  subtaskCount: number,
): ScoringTable {
  const maxCols = 5;
  const intro = (raw.intro || '').trim();
  const outro = (raw.outro || '').trim();
  const title = (raw.title || 'Scoring').trim() || 'Scoring';
  const headers = (raw.headers || []).slice(0, maxCols).map((h) => h.trim());
  const rows = (raw.rows || [])
    .filter((r) => r.some((c) => c.trim().length > 0))
    .map((r) => {
      const sliced = r.slice(0, headers.length).map((c) => c.trim());
      while (sliced.length < headers.length) sliced.push('');
      return sliced;
    });

  const hasSpecialRule = SPECIAL_SCORING_RE.test(`${title}\n${intro}\n${outro}`);
  const isRedundantSubtaskDup =
    !hasSpecialRule &&
    !intro &&
    !outro &&
    headers.length <= 2 &&
    subtaskCount > 0 &&
    rows.length === subtaskCount;

  const hasContent = (headers.length > 0 && rows.length > 0) || Boolean(intro || outro);
  const enabled = Boolean(raw.enabled && hasContent && !isRedundantSubtaskDup);

  return {
    enabled,
    title,
    position: raw.position === 'before' ? 'before' : 'after',
    intro: enabled ? intro : '',
    headers: enabled ? headers : [],
    rows: enabled ? rows : [],
    sumLast: enabled ? Boolean(raw.sumLast) : false,
    target: enabled ? (raw.target || '').trim() : '',
    outro: enabled ? outro : '',
  };
}

function buildSolDoc(raw: RawCompiledProblem): SolDoc {
  const subs: SolSub[] = (raw.solSubs || []).map((s) => {
    const blocks: SolBlock[] = (s.blocks || []).map((b) => {
      if (b.type === 'code') {
        return {
          id: uid(),
          t: 'code',
          lang: normalizeCodeLang(b.lang),
          code: (b.content || '').replace(/\r\n/g, '\n').replace(/\s+$/, ''),
          caption: (b.caption || '').trim(),
        };
      }
      return {
        id: uid(),
        t: 'text',
        text: (b.content || '').replace(/\r\n/g, '\n').trim(),
      };
    });
    if (!blocks.length) {
      blocks.push({ id: uid(), t: 'text', text: '' });
    }
    return {
      id: uid(),
      title: (s.title || (s.kind === 'note' ? 'Nhận xét chung' : 'Lời giải')).trim(),
      kind: s.kind === 'note' ? 'note' : '',
      blocks,
    };
  });

  return {
    head: (raw.solHead || '').trim(),
    note: '',
    noteTitle: '',
    subs,
  };
}

function buildSubtasks(raw: RawCompiledProblem): SubtaskItem[] {
  return (raw.subtasks || []).map((s, idx) => {
    const label = (s.label || '').trim();
    const desc = label ? `Subtask ${idx + 1} (${label}):` : `Subtask ${idx + 1}:`;
    const cond = (s.condition || '')
      .replace(/\r\n/g, '\n')
      .split('\n')
      .map((l) => l.replace(/^\s*[-*•]\s+/, '').trim())
      .filter(Boolean)
      .join('\n');
    return { desc, cond };
  });
}

function stripOuterFence(value: string): string {
  const s = (value || '').replace(/\r\n/g, '\n');
  const m = s.match(/^\s*```[^\n]*\n([\s\S]*?)\n?```\s*$/);
  return m ? m[1] : s.trim();
}

const LATEX_CMDS_PATTERN =
  /(^|[\s,({\[=+\-*/<>^_])(le|ge|leq|geq|neq|ne|times|cdot|cdots|ldots|dots|infty|sum|prod|frac|sqrt|rightarrow|leftarrow|leftrightarrow|Rightarrow|Leftarrow|implies|iff|notin|subseteq|subset|supseteq|supset|cup|cap|forall|exists|pmod|bmod|equiv|approx|floor|ceil|min|max|log|alpha|beta|gamma|delta|theta|lambda|sigma|omega)(?=$|[\s,)}\]=+\-*/<>^_{0-9])/g;

/**
 * Khôi phục các dấu "\" bị LLM làm rơi khi sinh JSON string bên trong công thức KaTeX ($...$, $$...$$).
 */
export function repairLatexBackslashes(input: string): string {
  if (!input || !input.includes('$')) return input;
  return input.replace(/(\$\$[\s\S]*?\$\$|\$(?!\s)[^$\n]+?\$)/g, (mathSpan) => {
    const isDisplay = mathSpan.startsWith('$$') && mathSpan.endsWith('$$');
    const delim = isDisplay ? '$$' : '$';
    const inner = mathSpan.slice(delim.length, mathSpan.length - delim.length);
    const repaired = inner.replace(LATEX_CMDS_PATTERN, (full, prefix: string, cmd: string) => {
      if (prefix.endsWith('\\')) return full;
      // Chỉ sửa nếu không có dấu "\" ngay trước cmd (check trong inner)
      return `${prefix}\\${cmd}`;
    });
    // Xóa khoảng trắng thừa kép trước lệnh LaTeX vừa sửa (vd: "10^9  \le" -> "10^9 \le")
    const cleaned = repaired
      .replace(/ {2,}(\\[a-zA-Z]+)/g, ' $1')
      .replace(/\\\\([a-zA-Z]+)/g, '\\$1');
    return `${delim}${cleaned}${delim}`;
  });
}

/**
 * Loại bỏ hoàn toàn các thẻ [ul], [/ul], [ol], [/ol] bị AI sinh nhầm
 * (tránh hiển thị nguyên chữ "[ul]" trên bản xem trước và PDF in ra).
 */
export function stripListTags(input: string): string {
  if (!input || !/\[\/?(?:ul|ol)\b/i.test(input)) return input;
  let out = input.replace(/\r\n/g, '\n');

  out = out.replace(/\[ol(?:=[^\]]+)?\]([\s\S]*?)\[\/ol\]/gi, (_m, inner: string) => {
    const items = inner
      .split('\n')
      .map((l) => l.trim())
      .filter(Boolean)
      .map((l, i) => (/^\d+[.)]\s/.test(l) ? l : `${i + 1}. ${l.replace(/^[-*•]\s*/, '')}`));
    return items.length ? `\n\n${items.join('\n')}\n\n` : '\n';
  });

  out = out.replace(/\[ul\]([\s\S]*?)\[\/ul\]/gi, (_m, inner: string) => {
    const items = inner
      .split('\n')
      .map((l) => l.trim())
      .filter(Boolean)
      .map((l) => (/^[-*•]\s/.test(l) ? l : `- ${l}`));
    return items.length ? `\n\n${items.join('\n')}\n\n` : '\n';
  });

  // Dọn mọi thẻ [ul] / [/ul] / [ol] / [/ol] mồ côi còn sót
  out = out.replace(/^\s*\[\/?(?:ul|ol)(?:=[^\]]+)?\]\s*$/gim, '');
  out = out.replace(/\s*\[\/?(?:ul|ol)(?:=[^\]]+)?\]\s*/gi, (m) => (m.includes('\n') ? '\n' : ' '));
  return out.replace(/\n{3,}/g, '\n\n').trim();
}

function cleanTextField(input: string): string {
  return repairLatexBackslashes(stripListTags((input || '').replace(/\r\n/g, '\n').trim()));
}

function normalizeDifficultyId(raw: string): string {
  const s = (raw || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .trim();
  if (!s) return '';
  if (s === 'easy' || s === 'de' || s.includes('co ban') || s.includes('nhap mon')) return 'easy';
  if (s === 'medium' || s === 'trung binh' || s === 'tb' || s.includes('kha')) return 'medium';
  if (s === 'vhard' || s === 'rat kho' || s.includes('cuc kho')) return 'vhard';
  if (s === 'hard' || s === 'kho') return 'hard';
  if (s === 'hsg-qg' || s.includes('quoc gia') || s.includes('hsg qg') || s.includes('voi')) return 'hsg-qg';
  if (s === 'hsg-tinh' || s.includes('hsg tinh') || s.includes('cap tinh') || s.includes('tinh')) return 'hsg-tinh';
  return '';
}

function buildProblemState(
  raw: RawCompiledProblem,
  defaults: { org?: string; orgSub?: string },
): ExamProblemState {
  const solDoc = buildSolDoc(raw);
  const firstCode = solDoc.subs
    .flatMap((u) => u.blocks)
    .find((b): b is Extract<SolBlock, { t: 'code' }> => b.t === 'code' && b.code.trim().length > 0);
  const firstText = solDoc.subs
    .filter((u) => u.kind !== 'note')
    .flatMap((u) => u.blocks)
    .find((b): b is Extract<SolBlock, { t: 'text' }> => b.t === 'text' && b.text.trim().length > 0);

  const gconsClean = repairLatexBackslashes(
    stripListTags(raw.gcons || '')
      .replace(/\r\n/g, '\n')
      .split('\n')
      .map((l) => l.replace(/^\s*[-*•]\s+/, '').trim())
      .filter(Boolean)
      .join('\n'),
  );

  const ioSamples = (raw.tests || [])
    .map((t) => ({
      input: stripOuterFence(t.input),
      output: stripOuterFence(t.output),
      explain: cleanTextField(t.explain),
    }))
    .filter((t) => t.input || t.output || t.explain);

  return {
    meta: {
      'f-org': (raw.org || defaults.org || '').trim(),
      'f-org-sub': (raw.orgSub || defaults.orgSub || '').trim(),
      'f-title': (raw.title || '').trim(),
      'f-file': (raw.file || '').trim(),
      'f-code': (raw.code || '').trim().toUpperCase(),
      'f-time': (raw.time || '1 giây / test').trim(),
      'f-mem': (raw.mem || '256 MB').trim(),
    },
    metaTags: {
      difficulty: normalizeDifficultyId(raw.difficulty || ''),
      tags: (raw.tags || [])
        .map((t) => String(t || '').trim().slice(0, 32))
        .filter(Boolean)
        .slice(0, 8),
      algo: (raw.algo || '').trim().slice(0, 220),
      showInColor: false,
      showInPlain: false,
      showInSol: true,
    },
    body: {
      'f-desc-img': '',
      'f-desc-img-size': '250',
      'f-desc': cleanTextField(raw.desc),
      'f-requirement': cleanTextField(raw.requirement),
      'f-input-req': cleanTextField(raw.inputReq),
      'f-output-req': cleanTextField(raw.outputReq),
      'f-gcons': gconsClean,
    },
    note: {
      'f-note': cleanTextField(raw.note),
    },
    wm: {
      'f-watermark-text': '',
      'f-watermark-opacity': '20',
      'f-watermark-img': '',
      'f-watermark-img-size': '120',
      'f-watermark-skipfirst': '0',
    },
    solution: {
      'f-sol-idea': firstText ? cleanTextField(firstText.text.slice(0, 600)) : '',
      'f-sol-complexity': '',
      'f-sol-lang': firstCode ? firstCode.lang : 'cpp',
      'f-sol-code': firstCode ? firstCode.code : '',
      showInPrint: false,
    },
    io: ioSamples.length ? ioSamples : [{ input: '', output: '', explain: '' }],
    sub: buildSubtasks(raw).map((s) => ({
      desc: cleanTextField(s.desc),
      cond: cleanTextField(s.cond),
    })),
    score: normalizeScoring(raw.scoring, (raw.subtasks || []).length),
    sol: {
      ...solDoc,
      subs: solDoc.subs.map((u) => ({
        ...u,
        blocks: u.blocks.map((b) => (b.t === 'text' ? { ...b, text: cleanTextField(b.text) } : b)),
      })),
    },
  };
}

function wrapIfHashLine(data: string): string {
  const needsFence = data.split('\n').some((l) => /^\s*#/.test(l)) || data.includes('\n');
  if (!needsFence) return data;
  return `\n\`\`\`\n${data}\n\`\`\``;
}

/**
 * Dựng văn bản chuẩn "### ..." khớp SKILL.md để đẩy ngược sang tab "Nhập từ Text" nếu người dùng muốn chỉnh sửa thủ công.
 */
export function buildCompiledText(state: ExamProblemState): string {
  const lines: string[] = [];
  const pushSec = (heading: string, content: string) => {
    const clean = (content || '').trim();
    if (!clean) return;
    lines.push(`### ${heading}\n${clean}`);
  };

  pushSec('Đơn vị', state.meta['f-org']);
  pushSec('Đơn vị phụ', state.meta['f-org-sub']);
  pushSec('Tiêu đề', state.meta['f-title']);
  pushSec('File', state.meta['f-file']);
  pushSec('Mã bài', state.meta['f-code']);
  pushSec('Thời gian', state.meta['f-time']);
  pushSec('Bộ nhớ', state.meta['f-mem']);
  pushSec('Mô tả', state.body['f-desc']);
  pushSec('Yêu cầu', state.body['f-requirement']);
  pushSec('Input', state.body['f-input-req']);
  pushSec('Output', state.body['f-output-req']);
  pushSec('Ràng buộc chung', state.body['f-gcons']);

  if (state.sub.length) {
    const subLines = state.sub.map((s, idx) => {
      const m = s.desc.match(/\(([^)]+)\)/);
      const label = m ? m[1].trim() : '';
      const head = label ? `#sub${idx + 1}: ${label} | ` : `#sub${idx + 1}\n`;
      if (label && !s.cond.includes('\n')) return `${head}${s.cond}`;
      return label ? `#sub${idx + 1}: ${label} |\n${s.cond}` : `#sub${idx + 1}\n${s.cond}`;
    });
    pushSec('Subtask', subLines.join('\n'));
  }

  if (state.score.enabled && ((state.score.headers.length && state.score.rows.length) || state.score.intro || state.score.outro)) {
    const sc: string[] = [];
    if (state.score.title) sc.push(`title: ${state.score.title}`);
    sc.push(`position: ${state.score.position}`);
    if (state.score.target) sc.push(`total: ${state.score.target}`);
    if (state.score.sumLast && state.score.headers.length) sc.push(`sum: yes`);
    if (state.score.intro) sc.push(`intro: ${state.score.intro}`);
    if (state.score.headers.length && state.score.rows.length) {
      sc.push(`| ${state.score.headers.join(' | ')} |`);
      sc.push(`| ${state.score.headers.map(() => '---').join(' | ')} |`);
      state.score.rows.forEach((r) => sc.push(`| ${r.join(' | ')} |`));
    }
    if (state.score.outro) sc.push(`outro: ${state.score.outro}`);
    pushSec('Scoring', sc.join('\n'));
  }

  const validTests = state.io.filter((t) => t.input || t.output || t.explain);
  if (validTests.length) {
    const testBlocks = validTests.map((t, idx) => {
      const parts = [`#test${idx + 1}`];
      const inp = wrapIfHashLine(t.input);
      const out = wrapIfHashLine(t.output);
      parts.push(inp.startsWith('\n') ? `input:${inp}` : `input: ${inp}`);
      parts.push(out.startsWith('\n') ? `output:${out}` : `output: ${out}`);
      if (t.explain) parts.push(`explain: ${t.explain}`);
      return parts.join('\n');
    });
    pushSec('Test mẫu', testBlocks.join('\n'));
  }

  pushSec('Note', state.note['f-note']);

  if (state.sol.subs.length) {
    const solParts: string[] = [];
    if (state.sol.head) solParts.push(`#### Tiêu đề\n${state.sol.head}`);
    state.sol.subs.forEach((u) => {
      const title = u.title || (u.kind === 'note' ? 'Nhận xét chung' : 'Lời giải');
      solParts.push(`#### ${title}`);
      u.blocks.forEach((b) => {
        if (b.t === 'code') {
          solParts.push(`\`\`\`${b.lang || 'cpp'}\n${b.code}\n\`\`\``);
        } else if (b.text.trim()) {
          solParts.push(b.text.trim());
        }
      });
    });
    pushSec('Lời giải', solParts.join('\n\n'));
  }

  return lines.join('\n\n');
}

function buildSections(state: ExamProblemState): ArticleSection[] {
  const sections: ArticleSection[] = [];
  const add = (heading: string, body: string) => {
    const clean = (body || '').trim();
    if (clean) sections.push({ heading, body: clean });
  };
  add('Mô tả', state.body['f-desc']);
  add('Yêu cầu', state.body['f-requirement']);
  add('Input', state.body['f-input-req']);
  add('Output', state.body['f-output-req']);
  add('Ràng buộc chung', state.body['f-gcons']);
  if (state.sub.length) {
    add('Subtask', state.sub.map((s) => `${s.desc} ${s.cond}`.trim()).join('\n'));
  }
  const tests = state.io.filter((t) => t.input || t.output || t.explain);
  if (tests.length) {
    add(
      'Test mẫu',
      tests
        .map((t, i) => {
          let s = `Test ${i + 1}:\nInput:\n${t.input}\nOutput:\n${t.output}`;
          if (t.explain) s += `\nGiải thích: ${t.explain}`;
          return s;
        })
        .join('\n\n'),
    );
  }
  add('Ghi chú', state.note['f-note']);
  if (state.sol.subs.length) {
    add(
      'Lời giải',
      state.sol.subs
        .map((u) => {
          const inner = u.blocks
            .map((b) => (b.t === 'code' ? `\`\`\`${b.lang}\n${b.code}\n\`\`\`` : b.text))
            .filter(Boolean)
            .join('\n\n');
          return `## ${u.title}\n${inner}`;
        })
        .join('\n\n'),
    );
  }
  return sections;
}

function buildExcerpt(raw: RawCompiledProblem): string {
  const existing = (raw.excerpt || '').replace(/\s+/g, ' ').trim();
  if (existing) return existing.slice(0, 260);
  const fallback = `${raw.desc || ''} ${raw.requirement || ''}`
    .replace(/\s+/g, ' ')
    .replace(/\[(?:\/?(?:ul|ol|table|align|indent|u|s|sup|sub|color|size|font)[^\]]*)\]/gi, '')
    .trim();
  return fallback.length > 200 ? `${fallback.slice(0, 197)}...` : fallback;
}

export function normalizeCompiledProblems(
  envelope: RawGeminiEnvelope,
  defaults: { org?: string; orgSub?: string; sourceSummary: string },
): CompiledProblem[] {
  return envelope.problems.map((raw, idx) => {
    const state = buildProblemState(raw, defaults);
    const title = state.meta['f-title'] || `Bài ${idx + 1}`;
    const slug = slugifyVi(raw.slug || title) || `bai-${idx + 1}`;
    const sections = buildSections(state);
    const compiledText = buildCompiledText(state);
    const contentMarkdown = sections.map((s) => `## ${s.heading}\n\n${s.body}`).join('\n\n');

    return {
      name: title,
      title,
      slug,
      excerpt: buildExcerpt(raw),
      category: (raw.category || 'Đề thi Tin học').trim(),
      tags: (raw.tags || []).slice(0, 8),
      contentMarkdown,
      sections,
      metadata: {
        org: state.meta['f-org'],
        orgSub: state.meta['f-org-sub'],
        file: state.meta['f-file'],
        code: state.meta['f-code'],
        time: state.meta['f-time'],
        mem: state.meta['f-mem'],
        difficulty: (raw.difficulty || '').trim(),
        totalScore: state.score.target || '',
        sourceType: defaults.sourceSummary,
      },
      state,
      compiledText,
      notes: raw.notes || [],
      warnings: raw.warnings || [],
    };
  });
}
