import mammoth from 'mammoth';

export interface DocxExtractionResult {
  markdown: string;
  charCount: number;
  headingCount: number;
  tableCount: number;
  listItemCount: number;
  warnings: string[];
}

const MAX_DOCX_TEXT_CHARS = 120_000;

function decodeHtmlEntities(input: string): string {
  return input
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/&#x([0-9a-f]+);/gi, (_, hex: string) => {
      const code = parseInt(hex, 16);
      return Number.isFinite(code) ? String.fromCodePoint(code) : '';
    })
    .replace(/&#(\d+);/g, (_, dec: string) => {
      const code = parseInt(dec, 10);
      return Number.isFinite(code) ? String.fromCodePoint(code) : '';
    });
}

function stripTags(html: string): string {
  return decodeHtmlEntities(
    html
      .replace(/<br\s*\/?>/gi, '\n')
      .replace(/<[^>]+>/g, ''),
  );
}

function inlineHtmlToMarkdown(html: string): string {
  let text = html;
  text = text.replace(/<br\s*\/?>/gi, '\n');
  text = text.replace(/<(strong|b)\b[^>]*>([\s\S]*?)<\/\1>/gi, (_, _tag, inner: string) => {
    const clean = inner.trim();
    return clean ? `**${clean}**` : '';
  });
  text = text.replace(/<(em|i)\b[^>]*>([\s\S]*?)<\/\1>/gi, (_, _tag, inner: string) => {
    const clean = inner.trim();
    return clean ? `_${clean}_` : '';
  });
  text = text.replace(/<u\b[^>]*>([\s\S]*?)<\/u>/gi, (_, inner: string) => {
    const clean = inner.trim();
    return clean ? `[u]${clean}[/u]` : '';
  });
  text = text.replace(/<sup\b[^>]*>([\s\S]*?)<\/sup>/gi, (_, inner: string) => {
    const clean = inner.trim();
    return clean ? `^${clean}` : '';
  });
  text = text.replace(/<sub\b[^>]*>([\s\S]*?)<\/sub>/gi, (_, inner: string) => {
    const clean = inner.trim();
    return clean ? `_${clean}` : '';
  });
  text = text.replace(/<code\b[^>]*>([\s\S]*?)<\/code>/gi, (_, inner: string) => {
    const clean = stripTags(inner).trim();
    return clean ? `\`${clean}\`` : '';
  });
  text = text.replace(/<a\b[^>]*href="([^"]*)"[^>]*>([\s\S]*?)<\/a>/gi, (_, href: string, inner: string) => {
    const label = stripTags(inner).trim();
    if (!label) return href;
    if (/^https?:\/\//i.test(href)) return `${label} (${href})`;
    return label;
  });
  return decodeHtmlEntities(text.replace(/<[^>]+>/g, ''))
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n[ \t]+/g, '\n')
    .trim();
}

function convertTableHtml(tableHtml: string): string {
  const rowMatches = [...tableHtml.matchAll(/<tr\b[^>]*>([\s\S]*?)<\/tr>/gi)];
  if (!rowMatches.length) return '';

  const rows: string[][] = [];
  for (const rowMatch of rowMatches) {
    const cellMatches = [...rowMatch[1].matchAll(/<(th|td)\b[^>]*>([\s\S]*?)<\/\1>/gi)];
    if (!cellMatches.length) continue;
    const cells = cellMatches.map((m) =>
      inlineHtmlToMarkdown(m[2])
        .replace(/\r?\n+/g, ' / ')
        .replace(/\|/g, '\\|')
        .trim(),
    );
    rows.push(cells);
  }
  if (!rows.length) return '';

  const colCount = Math.max(...rows.map((r) => r.length));
  const padded = rows.map((r) => {
    const copy = r.slice();
    while (copy.length < colCount) copy.push('');
    return copy;
  });

  const lines: string[] = [];
  lines.push(`| ${padded[0].join(' | ')} |`);
  lines.push(`| ${padded[0].map(() => '---').join(' | ')} |`);
  for (let i = 1; i < padded.length; i++) {
    lines.push(`| ${padded[i].join(' | ')} |`);
  }
  return `\n\n${lines.join('\n')}\n\n`;
}

function convertListHtml(listHtml: string, ordered: boolean): { text: string; count: number } {
  const items = [...listHtml.matchAll(/<li\b[^>]*>([\s\S]*?)<\/li>/gi)];
  if (!items.length) return { text: '', count: 0 };
  const lines = items.map((m, idx) => {
    const prefix = ordered ? `${idx + 1}. ` : '- ';
    const content = inlineHtmlToMarkdown(m[1]).replace(/\n+/g, ' ').trim();
    return `${prefix}${content}`;
  });
  return { text: `\n\n${lines.join('\n')}\n\n`, count: items.length };
}

function htmlToStructuredMarkdown(html: string): {
  markdown: string;
  headingCount: number;
  tableCount: number;
  listItemCount: number;
} {
  let headingCount = 0;
  let tableCount = 0;
  let listItemCount = 0;
  const placeholders: string[] = [];

  const hold = (value: string): string => {
    const idx = placeholders.length;
    placeholders.push(value);
    return `\n\n__BLOCK_${idx}__\n\n`;
  };

  let out = html;

  // 1. Pre / code blocks
  out = out.replace(/<pre\b[^>]*>([\s\S]*?)<\/pre>/gi, (_, inner: string) => {
    const code = stripTags(inner).replace(/\r\n/g, '\n').trimEnd();
    return hold(`\`\`\`\n${code}\n\`\`\``);
  });

  // 2. Tables (preserve grid structure)
  out = out.replace(/<table\b[^>]*>([\s\S]*?)<\/table>/gi, (full) => {
    tableCount++;
    return hold(convertTableHtml(full).trim());
  });

  // 3. Headings h1..h6
  out = out.replace(/<h([1-6])\b[^>]*>([\s\S]*?)<\/h\1>/gi, (_, levelStr: string, inner: string) => {
    const level = Math.min(Math.max(parseInt(levelStr, 10) || 2, 1), 6);
    const title = inlineHtmlToMarkdown(inner).replace(/\n+/g, ' ').trim();
    if (!title) return '';
    headingCount++;
    return hold(`${'#'.repeat(level)} ${title}`);
  });

  // 4. Lists (repeat to handle simple nesting cleanly from inside out)
  const listRegex = /<(ul|ol)\b[^>]*>((?:(?!<(?:ul|ol)\b)[\s\S])*?)<\/\1>/gi;
  let guard = 0;
  while (listRegex.test(out) && guard < 6) {
    guard++;
    out = out.replace(listRegex, (_, tag: string, inner: string) => {
      const res = convertListHtml(inner, tag.toLowerCase() === 'ol');
      listItemCount += res.count;
      return hold(res.text.trim());
    });
  }

  // 5. Paragraphs & blockquotes
  out = out.replace(/<blockquote\b[^>]*>([\s\S]*?)<\/blockquote>/gi, (_, inner: string) => {
    const txt = inlineHtmlToMarkdown(inner)
      .split('\n')
      .map((l) => `> ${l}`)
      .join('\n');
    return hold(txt);
  });
  out = out.replace(/<p\b[^>]*>([\s\S]*?)<\/p>/gi, (_, inner: string) => {
    const txt = inlineHtmlToMarkdown(inner);
    return txt ? `\n\n${txt}\n\n` : '\n\n';
  });

  // 6. Clean remaining tags
  out = inlineHtmlToMarkdown(out);

  // 7. Restore placeholders
  for (let i = placeholders.length - 1; i >= 0; i--) {
    out = out.replaceAll(`__BLOCK_${i}__`, placeholders[i]);
  }

  out = out
    .replace(/\r\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();

  return { markdown: out, headingCount, tableCount, listItemCount };
}

/**
 * Kiểm tra chữ ký ZIP (PK\x03\x04) vì file .docx thực chất là gói OOXML nén ZIP.
 */
export function isValidDocxSignature(buffer: Buffer): boolean {
  if (buffer.length < 4) return false;
  return buffer[0] === 0x50 && buffer[1] === 0x4b && (buffer[2] === 0x03 || buffer[2] === 0x05 || buffer[2] === 0x07);
}

/**
 * Trích xuất DOCX bằng mammoth (ưu tiên giữ heading, danh sách, bảng).
 */
export async function extractDocxContent(buffer: Buffer, fileName: string): Promise<DocxExtractionResult> {
  if (!isValidDocxSignature(buffer)) {
    throw new Error(`Tệp "${fileName}" không phải tệp .docx hợp lệ (sai định dạng nội bộ). Vui lòng mở bằng Word và lưu lại dưới dạng .docx.`);
  }

  const result = await mammoth.convertToHtml(
    { buffer },
    {
      styleMap: [
        "p[style-name='Title'] => h1:fresh",
        "p[style-name='Subtitle'] => h2:fresh",
        "p[style-name='Heading 1'] => h1:fresh",
        "p[style-name='Heading 2'] => h2:fresh",
        "p[style-name='Heading 3'] => h3:fresh",
        "p[style-name='Heading 4'] => h4:fresh",
        "p[style-name='Code'] => pre:fresh",
      ],
    },
  );

  const parsed = htmlToStructuredMarkdown(result.value);
  const warnings: string[] = [];

  for (const msg of result.messages) {
    if (msg.type === 'warning' && !/Unrecognised paragraph style/i.test(msg.message)) {
      warnings.push(`DOCX (${fileName}): ${msg.message}`);
    }
  }

  let markdown = parsed.markdown;
  if (!markdown.trim()) {
    const raw = await mammoth.extractRawText({ buffer });
    markdown = raw.value.replace(/\r\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim();
    if (!markdown) {
      warnings.push(`Không trích xuất được văn bản từ "${fileName}". Có thể file chủ yếu chứa ảnh chụp hoặc công thức Word Equation (hãy xuất sang PDF nếu cần giữ hình/công thức).`);
    }
  }

  if (markdown.length > MAX_DOCX_TEXT_CHARS) {
    markdown = `${markdown.slice(0, MAX_DOCX_TEXT_CHARS)}\n\n[... Đã cắt bớt nội dung do tài liệu vượt ${MAX_DOCX_TEXT_CHARS.toLocaleString('vi-VN')} ký tự ...]`;
    warnings.push(`Tài liệu "${fileName}" rất dài, đã gửi ${MAX_DOCX_TEXT_CHARS.toLocaleString('vi-VN')} ký tự đầu tiên cho AI.`);
  }

  return {
    markdown,
    charCount: markdown.length,
    headingCount: parsed.headingCount,
    tableCount: parsed.tableCount,
    listItemCount: parsed.listItemCount,
    warnings: warnings.slice(0, 5),
  };
}
