/**
 * Cấu trúc dữ liệu khớp CHÍNH XÁC với storage state trong index.html
 * (xem collectState(), blankState(), normalizeScore(), normSol()).
 */

export type CodeLang = 'cpp' | 'py' | 'pas' | 'java' | 'js' | 'text';

export interface ProblemMeta {
  'f-org': string;
  'f-org-sub': string;
  'f-title': string;
  'f-file': string;
  'f-code': string;
  'f-time': string;
  'f-mem': string;
}

export interface ProblemBody {
  'f-desc-img': string;
  'f-desc-img-size': string;
  'f-desc': string;
  'f-requirement': string;
  'f-input-req': string;
  'f-output-req': string;
  'f-gcons': string;
}

export interface ProblemNote {
  'f-note': string;
}

export interface ProblemWatermark {
  'f-watermark-text': string;
  'f-watermark-opacity': string;
  'f-watermark-img': string;
  'f-watermark-img-size': string;
  'f-watermark-skipfirst': string;
}

export interface ProblemSolutionLegacy {
  'f-sol-idea': string;
  'f-sol-complexity': string;
  'f-sol-lang': CodeLang;
  'f-sol-code': string;
  showInPrint: boolean;
}

export interface IOSample {
  input: string;
  output: string;
  explain: string;
}

export interface SubtaskItem {
  desc: string;
  cond: string;
}

export interface ScoringTable {
  enabled: boolean;
  title: string;
  position: 'before' | 'after';
  intro: string;
  headers: string[];
  rows: string[][];
  sumLast: boolean;
  target: string;
  outro: string;
}

export interface SolTextBlock {
  id: string;
  t: 'text';
  text: string;
}

export interface SolCodeBlock {
  id: string;
  t: 'code';
  lang: CodeLang;
  code: string;
  caption: string;
}

export type SolBlock = SolTextBlock | SolCodeBlock;

export interface SolSub {
  id: string;
  title: string;
  kind: '' | 'note';
  blocks: SolBlock[];
}

export interface SolDoc {
  head: string;
  note: string;
  noteTitle: string;
  subs: SolSub[];
}

export interface ProblemMetaTags {
  difficulty: string;
  tags: string[];
  algo: string;
  showInColor: boolean;
  showInPlain: boolean;
  showInSol: boolean;
}

export interface ExamProblemState {
  meta: ProblemMeta;
  metaTags?: ProblemMetaTags;
  body: ProblemBody;
  note: ProblemNote;
  wm: ProblemWatermark;
  solution: ProblemSolutionLegacy;
  io: IOSample[];
  sub: SubtaskItem[];
  score: ScoringTable;
  sol: SolDoc;
}

/**
 * Cấu trúc bài viết chuẩn hóa kèm metadata để hiển thị preview / export JSON / áp dụng vào web.
 */
export interface ArticleSection {
  heading: string;
  body: string;
}

export interface CompiledProblem {
  /** Tên bài (dùng cho tên tab trong thư mục) */
  name: string;
  /** Các trường chuẩn mở rộng */
  title: string;
  slug: string;
  excerpt: string;
  category: string;
  tags: string[];
  contentMarkdown: string;
  sections: ArticleSection[];
  metadata: {
    org: string;
    orgSub: string;
    file: string;
    code: string;
    time: string;
    mem: string;
    difficulty: string;
    totalScore: string;
    sourceType: string;
  };
  /** Object state khớp 100% với index.html để đổ thẳng vào form & lưu localStorage/JSON */
  state: ExamProblemState;
  /** Văn bản định dạng ### ... tương thích ô "Nhập từ Text" có sẵn */
  compiledText: string;
  /** Ghi chú riêng của AI cho bài này */
  notes: string[];
  /** Cảnh báo thiếu dữ liệu / nghi ngờ OCR / cần người dùng kiểm tra */
  warnings: string[];
}

export interface AttachmentSummary {
  name: string;
  kind: 'image' | 'pdf' | 'docx';
  mimeType: string;
  sizeBytes: number;
  detail?: string;
}

export interface CompileSuccessResponse {
  ok: true;
  model: string;
  processingMs: number;
  parsedVia: 'direct' | 'fallback';
  aiNotes: string[];
  warnings: string[];
  changesSummary: string;
  attachments: AttachmentSummary[];
  /** Danh sách bài biên dịch được (1 hoặc nhiều bài) */
  problems: CompiledProblem[];
}

export interface CompileErrorResponse {
  ok: false;
  error: string;
  code: string;
  details?: string;
}

export interface HistoryTurn {
  role: 'user' | 'assistant';
  text: string;
}

export interface RawCompiledSubtask {
  label: string;
  condition: string;
}

export interface RawCompiledTest {
  input: string;
  output: string;
  explain: string;
}

export interface RawCompiledSolBlock {
  type: 'text' | 'code';
  lang?: string;
  content: string;
  caption?: string;
}

export interface RawCompiledSolSub {
  title: string;
  kind: 'subtask' | 'note';
  blocks: RawCompiledSolBlock[];
}

export interface RawCompiledScoring {
  enabled: boolean;
  title: string;
  position: 'before' | 'after';
  intro: string;
  headers: string[];
  rows: string[][];
  sumLast: boolean;
  target: string;
  outro: string;
}

export interface RawCompiledProblem {
  org: string;
  orgSub: string;
  title: string;
  slug: string;
  excerpt: string;
  category: string;
  tags: string[];
  difficulty: string;
  algo?: string;
  file: string;
  code: string;
  time: string;
  mem: string;
  desc: string;
  requirement: string;
  inputReq: string;
  outputReq: string;
  gcons: string;
  subtasks: RawCompiledSubtask[];
  scoring: RawCompiledScoring;
  tests: RawCompiledTest[];
  note: string;
  solHead: string;
  solSubs: RawCompiledSolSub[];
  notes: string[];
  warnings: string[];
}

export interface RawGeminiEnvelope {
  aiNotes: string[];
  warnings: string[];
  changesSummary: string;
  problems: RawCompiledProblem[];
}
