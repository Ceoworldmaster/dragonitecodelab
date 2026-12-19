import type { IncomingMessage, ServerResponse } from 'node:http';
import { getGeminiConfig } from '../src/compile-service.js';

export default function handler(_req: IncomingMessage, res: ServerResponse) {
  const { apiKey, model } = getGeminiConfig();
  const configured = Boolean(apiKey && apiKey !== 'your_gemini_api_key_here');
  const maxFiles = Math.max(1, Number(process.env.MAX_FILES) || 4);
  const maxFileSizeMB = Math.max(1, Number(process.env.MAX_FILE_SIZE_MB) || 4);
  const maxTotalSizeMB = Math.max(maxFileSizeMB, Number(process.env.MAX_TOTAL_SIZE_MB) || 4);

  res.statusCode = 200;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.end(
    JSON.stringify({
      ok: true,
      configured,
      model,
      runtime: 'vercel',
      limits: {
        maxFiles,
        maxFileSizeMB,
        maxTotalSizeMB,
        allowedTypes: ['png', 'jpg', 'jpeg', 'webp', 'pdf', 'docx'],
      },
    }),
  );
}
