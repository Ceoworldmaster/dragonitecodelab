import { GoogleGenAI } from '@google/genai';
import { getGeminiConfig } from './compile-service.js';

export interface AiTestgenRequest {
  sampleInput: string;
  sampleOutput?: string;
  inputSpec?: string;
  constraints?: string;
  subtasks?: string;
  problemTitle?: string;
  code?: string;
}

export interface PokelabBlock {
  id?: string;
  type:
    | 'int'
    | 'float'
    | 'array'
    | 'perm'
    | 'string'
    | 'matrix'
    | 'pairs'
    | 'queries'
    | 'points'
    | 'tree'
    | 'graph'
    | 'loop';
  [key: string]: unknown;
}

export interface AiSubtaskSpec {
  name?: string;
  pct: number;
  desc?: string;
  blocks: PokelabBlock[];
  genPy?: string;
  genJs?: string;
  genCpp?: string;
}

export interface AiTestgenResult {
  summary: string;
  code?: string;
  blocks: PokelabBlock[];
  subtasks?: AiSubtaskSpec[];
  genPy: string;
  genJs: string;
  genCpp: string;
  model: string;
}

const FALLBACK_MODELS = ['gemini-3.5-flash-lite', 'gemini-3.1-flash-lite', 'gemini-flash-lite-latest'];

const ALLOWED_TYPES = new Set([
  'int',
  'float',
  'array',
  'perm',
  'string',
  'matrix',
  'pairs',
  'queries',
  'points',
  'tree',
  'graph',
  'loop',
]);

const num = (v: unknown, def: number): number => {
  const n = Number(v);
  return Number.isFinite(n) ? n : def;
};
const str = (v: unknown, def: string): string => {
  const s = String(v == null ? '' : v).trim();
  return s || def;
};
const bool = (v: unknown, def: boolean): boolean => (typeof v === 'boolean' ? v : def);

function sanitizeBlock(raw: unknown, counter: { n: number }, depth = 0): PokelabBlock | null {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Record<string, unknown>;
  const type = String(r.type || '').trim().toLowerCase();
  if (!ALLOWED_TYPES.has(type)) return null;
  if (type === 'loop' && depth > 0) return null; // avoid nested loop inside loop
  const id = `ai_b${counter.n++}`;

  switch (type) {
    case 'int':
      return {
        id,
        type: 'int',
        name: str(r.name, 'n').replace(/[^a-zA-Z0-9_]/g, '') || 'n',
        min: Math.round(num(r.min, 1)),
        max: Math.round(num(r.max, 100)),
        scale: bool(r.scale, true),
        sameLine: bool(r.sameLine, false),
        open: false,
      };
    case 'float':
      return {
        id,
        type: 'float',
        name: str(r.name, 'x').replace(/[^a-zA-Z0-9_]/g, '') || 'x',
        min: num(r.min, 0),
        max: num(r.max, 100),
        decimals: Math.max(0, Math.min(8, Math.round(num(r.decimals, 2)))),
        sameLine: bool(r.sameLine, false),
        open: false,
      };
    case 'array': {
      const modes = new Set(['random', 'unique', 'asc', 'desc', 'few', 'perm']);
      const mode = modes.has(String(r.mode)) ? String(r.mode) : 'random';
      return {
        id,
        type: 'array',
        lenExpr: str(r.lenExpr, 'n'),
        min: Math.round(num(r.min, 1)),
        max: Math.round(num(r.max, 1000)),
        mode,
        perLine: bool(r.perLine, false),
        open: false,
      };
    }
    case 'perm':
      return {
        id,
        type: 'perm',
        lenExpr: str(r.lenExpr, 'n'),
        oneIndexed: bool(r.oneIndexed, true),
        perLine: bool(r.perLine, false),
        open: false,
      };
    case 'string': {
      const charsets = new Set(['lower', 'upper', 'alpha', 'digits', 'binary', 'custom']);
      const styles = new Set(['random', 'palin', 'parens']);
      return {
        id,
        type: 'string',
        lenExpr: str(r.lenExpr, 'n'),
        charset: charsets.has(String(r.charset)) ? String(r.charset) : 'lower',
        style: styles.has(String(r.style)) ? String(r.style) : 'random',
        customChars: str(r.customChars, 'abc'),
        open: false,
      };
    }
    case 'matrix':
      return {
        id,
        type: 'matrix',
        rowsExpr: str(r.rowsExpr, 'n'),
        colsExpr: str(r.colsExpr, 'm'),
        kind: r.kind === 'char' ? 'char' : 'int',
        min: Math.round(num(r.min, 0)),
        max: Math.round(num(r.max, 9)),
        chars: str(r.chars, '.#'),
        open: false,
      };
    case 'pairs':
      return {
        id,
        type: 'pairs',
        countExpr: str(r.countExpr, 'q'),
        lo: Math.round(num(r.lo, 1)),
        hiExpr: str(r.hiExpr, 'n'),
        ordered: bool(r.ordered, true),
        allowEq: bool(r.allowEq, true),
        open: false,
      };
    case 'queries':
      return {
        id,
        type: 'queries',
        countExpr: str(r.countExpr, 'q'),
        nExpr: str(r.nExpr, 'n'),
        valMax: Math.round(num(r.valMax, 1000)),
        kind: r.kind === 'point_rng' ? 'point_rng' : 'range_upd',
        open: false,
      };
    case 'points':
      return {
        id,
        type: 'points',
        countExpr: str(r.countExpr, 'n'),
        min: Math.round(num(r.min, -100)),
        max: Math.round(num(r.max, 100)),
        unique: bool(r.unique, true),
        open: false,
      };
    case 'tree': {
      const styles = new Set(['random', 'line', 'star', 'binary']);
      return {
        id,
        type: 'tree',
        nExpr: str(r.nExpr, 'n'),
        weighted: bool(r.weighted, false),
        wMin: Math.round(num(r.wMin, 1)),
        wMax: Math.round(num(r.wMax, 10)),
        style: styles.has(String(r.style)) ? String(r.style) : 'random',
        oneIndexed: bool(r.oneIndexed, true),
        open: false,
      };
    }
    case 'graph':
      return {
        id,
        type: 'graph',
        nExpr: str(r.nExpr, 'n'),
        mExpr: str(r.mExpr, 'm'),
        directed: bool(r.directed, false),
        dag: bool(r.dag, false),
        weighted: bool(r.weighted, false),
        wMin: Math.round(num(r.wMin, 1)),
        wMax: Math.round(num(r.wMax, 10)),
        connected: bool(r.connected, true),
        oneIndexed: bool(r.oneIndexed, true),
        open: false,
      };
    case 'loop': {
      const rawChildren = Array.isArray(r.children) ? r.children : [];
      const children = rawChildren
        .map((c) => sanitizeBlock(c, counter, depth + 1))
        .filter((x): x is PokelabBlock => Boolean(x));
      return {
        id,
        type: 'loop',
        name: str(r.name, 't').replace(/[^a-zA-Z0-9_]/g, '') || 't',
        min: Math.max(1, Math.round(num(r.min, 1))),
        max: Math.max(1, Math.round(num(r.max, 5))),
        scale: bool(r.scale, true),
        open: false,
        children,
      };
    }
    default:
      return null;
  }
}

const SYSTEM_PROMPT = `Bạn là chuyên gia ra đề thi Tin học (OI/HSG/ICPC) cho PokéLab Test Studio.
Nhiệm vụ: Đọc test mẫu (.INP / .OUT), mô tả định dạng Input và ràng buộc để:
1. Tự ráp danh sách "blocks" đúng schema kéo thả của PokéLab.
2. Tự viết code sinh test chất lượng cao: "genPy" (Python 3), "genJs" (JavaScript body), "genCpp" (C++17).

Schema cho từng phần tử trong "blocks":
- { type: "int", name: "n", min: 1, max: 1000, scale: true, sameLine: false } (đặt sameLine: true nếu chung dòng với biến tiếp theo, vd: n và k trên cùng 1 dòng)
- { type: "float", name: "x", min: 0, max: 100, decimals: 2, sameLine: false }
- { type: "array", lenExpr: "n", min: 1, max: 1000, mode: "random"|"unique"|"asc"|"desc"|"few"|"perm", perLine: false }
- { type: "perm", lenExpr: "n", oneIndexed: true, perLine: false }
- { type: "string", lenExpr: "n", charset: "lower"|"upper"|"alpha"|"digits"|"binary"|"custom", style: "random"|"palin"|"parens", customChars: "abc" }
- { type: "matrix", rowsExpr: "n", colsExpr: "m", kind: "int"|"char", min: 0, max: 9, chars: ".#" }
- { type: "pairs", countExpr: "q", lo: 1, hiExpr: "n", ordered: true, allowEq: true }
- { type: "queries", countExpr: "q", nExpr: "n", valMax: 1000, kind: "range_upd"|"point_rng" }
- { type: "points", countExpr: "n", min: -100, max: 100, unique: true }
- { type: "tree", nExpr: "n", weighted: false, wMin: 1, wMax: 10, style: "random"|"line"|"star"|"binary", oneIndexed: true }
- { type: "graph", nExpr: "n", mExpr: "m", directed: false, dag: false, weighted: false, wMin: 1, wMax: 10, connected: true, oneIndexed: true }
- { type: "loop", name: "t", min: 1, max: 5, scale: true, children: [...] } (chỉ dùng khi input có số bộ test T ở đầu!)

Quy tắc quan trọng:
- Với test mẫu như "5 2\\n3 7 2 9 4" → int n (sameLine: true), int k (sameLine: false), array lenExpr="n".
- Các giới hạn min/max nên vừa đủ hợp lý cho bộ test (nếu ràng buộc quá lớn như 10^5 hoặc 10^9 thì vẫn ghi đúng nếu an toàn, nhưng lưu ý giữ mặc định hợp lý cho preview trình duyệt không treo — vd mảng max len <= 1000 nếu không có giới hạn rõ).
- genPy phải dùng \`import random, sys\`, seed từ \`sys.argv[1]\` nếu có, và in đúng định dạng .INP ra stdout.
- genJs là thân hàm JavaScript (KHÔNG bọc function), có sẵn: \`testIdx, totalTests, rng(l,r), rngFloat(l,h,d), randArr(n,l,h), randPerm(n), randStr(n,cs), randTree(n), randGraph(n,m,conn)\`, phải \`return\` chuỗi input.
- genCpp là file C++17 hoàn chỉnh dùng \`mt19937_64\`, nhận seed qua \`argv[1]\` nếu có.
- Nếu trong đề / MÔ TẢ INPUT / SUBTASK có chia subtask (ví dụ: Subtask 1 30%: n <= 1000; Subtask 2 30%: k = n; Subtask 3 40%: full), BẮT BUỘC trả về mảng "subtasks" theo đúng thứ tự, "pct" là số nguyên chuẩn hoá tổng = 100, MỖI subtask có bộ "blocks" và "genPy" RIÊNG khớp đúng ràng buộc đặc biệt (vd nếu k = n thì trong genPy gán thẳng \`k = n\`, nếu n <= 1000 thì max của n là 1000). Nếu không có subtask thì để "subtasks": [].

Chỉ trả về JSON hợp lệ với đúng các khoá:
{
  "summary": "string tiếng Việt ngắn gọn mô tả cấu trúc & các subtask đã chia",
  "code": "string mã bài viết hoa không dấu (tuỳ chọn)",
  "blocks": [ ... ],
  "subtasks": [
    {
      "name": "Sub 1",
      "pct": 30,
      "desc": "n <= 1000",
      "blocks": [ ... ],
      "genPy": "string",
      "genJs": "string",
      "genCpp": "string"
    }
  ],
  "genPy": "string",
  "genJs": "string",
  "genCpp": "string"
}`;

export async function generateTestSpecWithGemini(req: AiTestgenRequest): Promise<AiTestgenResult> {
  const { apiKey, model } = getGeminiConfig();
  if (!apiKey || apiKey === 'your_gemini_api_key_here') {
    const err = new Error('Chưa cấu hình GEMINI_API_KEY trên máy chủ. Bạn vẫn có thể dùng nút "Phân tích nhanh (Offline)"!');
    (err as Error & { code?: string; status?: number }).code = 'NOT_CONFIGURED';
    (err as Error & { code?: string; status?: number }).status = 503;
    throw err;
  }

  const parts: string[] = [];
  if (req.problemTitle) parts.push(`TÊN BÀI: ${req.problemTitle}`);
  if (req.code) parts.push(`MÃ BÀI: ${req.code}`);
  if (req.inputSpec) parts.push(`MÔ TẢ INPUT:\n${req.inputSpec.slice(0, 6000)}`);
  if (req.constraints) parts.push(`RÀNG BUỘC:\n${req.constraints.slice(0, 3000)}`);
  if (req.subtasks) parts.push(`SUBTASK:\n${req.subtasks.slice(0, 3000)}`);
  parts.push(`TEST MẪU (.INP):\n\`\`\`\n${String(req.sampleInput || '').slice(0, 8000)}\n\`\`\``);
  if (req.sampleOutput) {
    parts.push(`OUTPUT MẪU (.OUT):\n\`\`\`\n${String(req.sampleOutput).slice(0, 4000)}\n\`\`\``);
  }

  const ai = new GoogleGenAI({ apiKey });
  const candidates = [model, ...FALLBACK_MODELS.filter((m) => m !== model)];
  let lastErr: unknown = null;
  let text = '';
  let usedModel = model;

  for (const m of candidates) {
    try {
      const resp = await ai.models.generateContent({
        model: m,
        contents: [{ role: 'user', parts: [{ text: parts.join('\n\n') }] }],
        config: {
          systemInstruction: SYSTEM_PROMPT,
          responseMimeType: 'application/json',
          temperature: 0.15,
        },
      });
      text = (resp.text || '').trim();
      usedModel = m;
      if (text) break;
    } catch (err) {
      lastErr = err;
    }
  }

  if (!text) {
    throw lastErr instanceof Error ? lastErr : new Error('Không nhận được phản hồi từ Gemini.');
  }

  let parsed: Record<string, unknown>;
  try {
    parsed = JSON.parse(text.replace(/^```(?:json)?\s*/i, '').replace(/```\s*$/, ''));
  } catch {
    throw new Error('Phản hồi từ AI không đúng định dạng JSON.');
  }

  const counter = { n: 1 };
  const rawBlocks = Array.isArray(parsed.blocks) ? parsed.blocks : [];
  const blocks = rawBlocks
    .map((b) => sanitizeBlock(b, counter, 0))
    .filter((x): x is PokelabBlock => Boolean(x));

  const rawSubs = Array.isArray(parsed.subtasks) ? parsed.subtasks : [];
  const subtasks: AiSubtaskSpec[] = rawSubs
    .map((item, idx) => {
      if (!item || typeof item !== 'object') return null;
      const s = item as Record<string, unknown>;
      const subBlocks = (Array.isArray(s.blocks) ? s.blocks : rawBlocks)
        .map((b) => sanitizeBlock(b, counter, 0))
        .filter((x): x is PokelabBlock => Boolean(x));
      if (!subBlocks.length && !s.genPy) return null;
      return {
        name: str(s.name, `Sub ${idx + 1}`),
        pct: Math.max(1, Math.round(num(s.pct, Math.round(100 / Math.max(1, rawSubs.length))))),
        desc: s.desc ? String(s.desc).trim() : undefined,
        blocks: subBlocks,
        genPy: s.genPy ? String(s.genPy) : undefined,
        genJs: s.genJs ? String(s.genJs) : undefined,
        genCpp: s.genCpp ? String(s.genCpp) : undefined,
      } as AiSubtaskSpec;
    })
    .filter((x): x is AiSubtaskSpec => x !== null);

  if (subtasks.length >= 2) {
    const sum = subtasks.reduce((a, b) => a + b.pct, 0) || 1;
    const scaled = subtasks.map((s) => Math.max(1, Math.round((s.pct / sum) * 100)));
    const diff = 100 - scaled.reduce((a, b) => a + b, 0);
    scaled[scaled.length - 1] = Math.max(1, scaled[scaled.length - 1] + diff);
    subtasks.forEach((s, i) => { s.pct = scaled[i]; });
  }

  return {
    summary: str(
      parsed.summary,
      subtasks.length >= 2
        ? `Đã nhận diện ${blocks.length} khối & tự chia ${subtasks.length} subtask (${subtasks.map((s) => s.pct + '%').join(' · ')}).`
        : `Đã nhận diện ${blocks.length} khối sinh test từ test mẫu.`,
    ),
    code: parsed.code ? String(parsed.code).toUpperCase().replace(/[^A-Z0-9_-]/g, '') : undefined,
    blocks: blocks.length ? blocks : (subtasks[0]?.blocks || []),
    subtasks: subtasks.length >= 2 ? subtasks : undefined,
    genPy: String(parsed.genPy || subtasks[0]?.genPy || ''),
    genJs: String(parsed.genJs || subtasks[0]?.genJs || ''),
    genCpp: String(parsed.genCpp || subtasks[0]?.genCpp || ''),
    model: usedModel,
  };
}
