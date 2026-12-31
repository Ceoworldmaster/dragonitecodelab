import crypto from 'node:crypto';
import type { Express, Request, Response } from 'express';

interface SharedExam {
  id: string;
  ownerToken: string;
  title: string;
  frontendOrigin: string;
  folderData: Record<string, unknown>;
  allowEdit: boolean;
  createdAt: number;
  expiresAt: number;
}

const MAX_SHARES = Math.max(10, Number(process.env.MAX_SHARES) || 40);
const MAX_JSON_BYTES = 4_500_000;
const ALLOWED_TTLS = new Set([30, 60, 120, 360, 1440]); // 30m, 1h, 2h, 6h, 24h

const shares = new Map<string, SharedExam>();

const cleanupTimer = setInterval(() => {
  const now = Date.now();
  for (const [id, item] of shares.entries()) {
    if (item.expiresAt <= now) shares.delete(id);
  }
}, 60_000);
if (typeof cleanupTimer.unref === 'function') cleanupTimer.unref();

function normalizeFrontendUrl(raw: unknown, fallbackOrigin: string): string {
  const s = String(raw || '').trim();
  if (/^https?:\/\/[a-z0-9.-]+(:\d+)?(\/[^"'<>?#]*)?$/i.test(s)) {
    return s;
  }
  return fallbackOrigin;
}

function renderExpiredPage(): string {
  return `<!doctype html>
<html lang="vi">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <meta name="robots" content="noindex,nofollow">
  <title>Liên kết đã hết hạn</title>
  <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.2/css/all.min.css">
  <style>
    body{margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;
      background:linear-gradient(135deg,#0B1120,#111C35);font-family:system-ui,-apple-system,sans-serif;color:#F1F5F9;padding:1.5rem}
    .box{max-width:440px;background:#0F172A;border:2px solid #EF4444;border-radius:10px;padding:2.2rem 2rem;text-align:center;box-shadow:8px 8px 0 #EF4444}
    .poke{width:92px;height:92px;image-rendering:pixelated;margin-bottom:.5rem}
    h1{margin:0 0 .45rem;font-size:1.2rem;font-weight:900;text-transform:uppercase;letter-spacing:.04em}
    p{margin:0;font-size:.9rem;color:#94A3B8;line-height:1.55}
  </style>
</head>
<body>
  <div class="box">
    <img class="poke" src="https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/143.png" alt="Snorlax">
    <h1><i class="fa-solid fa-lock" style="color:#EF4444"></i> Liên kết đã hết hạn</h1>
    <p>Đề thi tạm thời này đã hết thời gian chia sẻ hoặc không còn tồn tại trên máy chủ.</p>
  </div>
</body>
</html>`;
}

export function mountShareRoutes(app: Express) {
  // Create temporary share storing the native exam folder JSON
  app.post('/api/share', (req: Request, res: Response) => {
    const folderData = req.body?.folderData;
    if (!folderData || typeof folderData !== 'object') {
      res.status(400).json({ ok: false, error: 'Dữ liệu đề chia sẻ không hợp lệ.' });
      return;
    }

    const byteLen = Buffer.byteLength(JSON.stringify(folderData), 'utf8');
    if (byteLen > MAX_JSON_BYTES) {
      res.status(413).json({ ok: false, error: 'Dữ liệu đề quá lớn (tối đa 4.5 MB).' });
      return;
    }

    if (shares.size >= MAX_SHARES) {
      const oldestKey = shares.keys().next().value;
      if (oldestKey) shares.delete(oldestKey);
    }

    const proto = String(req.headers['x-forwarded-proto'] || req.protocol || 'https').split(',')[0].trim();
    const host = String(req.headers['x-forwarded-host'] || req.get('host') || '');
    const fallbackOrigin = `${proto}://${host}/`;

    const reqTtl = Number(req.body?.ttlMinutes) || 120;
    const ttlMinutes = ALLOWED_TTLS.has(reqTtl) ? reqTtl : 120;
    const now = Date.now();
    const id = crypto.randomBytes(6).toString('base64url');
    const ownerToken = crypto.randomBytes(12).toString('hex');
    const title = String(req.body?.title || 'Đề thi chia sẻ').trim().slice(0, 120) || 'Đề thi chia sẻ';
    const frontendOrigin = normalizeFrontendUrl(req.body?.frontendOrigin, fallbackOrigin);
    const allowEdit = req.body?.allowEdit !== false;

    shares.set(id, {
      id,
      ownerToken,
      title,
      frontendOrigin,
      folderData: folderData as Record<string, unknown>,
      allowEdit,
      createdAt: now,
      expiresAt: now + ttlMinutes * 60_000,
    });

    const sep = frontendOrigin.includes('?') ? '&' : '?';
    const url = `${frontendOrigin}${sep}share=${encodeURIComponent(id)}`;
    const ownerUrl = `${url}&owner=${encodeURIComponent(ownerToken)}`;

    res.json({
      ok: true,
      id,
      url,
      ownerUrl,
      expiresAt: now + ttlMinutes * 60_000,
      ttlMinutes,
      byteSize: byteLen,
    });
  });

  // Fetch native exam folder JSON for index.html?share=<id>
  app.get('/api/share/:id', (req: Request, res: Response) => {
    res.setHeader('X-Robots-Tag', 'noindex, nofollow');
    const id = String(req.params.id || '').trim();
    const item = shares.get(id);
    if (!item || item.expiresAt <= Date.now()) {
      if (item) shares.delete(id);
      res.status(404).json({ ok: false, error: 'Liên kết chia sẻ đã hết hạn hoặc không tồn tại.' });
      return;
    }
    const providedToken = String(req.query?.owner || '');
    const isOwner = Boolean(providedToken && providedToken === item.ownerToken);

    res.json({
      ok: true,
      id: item.id,
      title: item.title,
      folderData: item.folderData,
      allowEdit: item.allowEdit,
      isOwner,
      expiresAt: item.expiresAt,
    });
  });

  // Update shared JSON back to the temporary link (owner or when allowEdit is enabled)
  app.post('/api/share/:id/update', (req: Request, res: Response) => {
    const id = String(req.params.id || '').trim();
    const item = shares.get(id);
    if (!item || item.expiresAt <= Date.now()) {
      if (item) shares.delete(id);
      res.status(404).json({ ok: false, error: 'Liên kết chia sẻ đã hết hạn hoặc không tồn tại.' });
      return;
    }
    const providedToken = String(req.body?.ownerToken || '');
    const isOwner = Boolean(providedToken && providedToken === item.ownerToken);

    if (!isOwner && !item.allowEdit) {
      res.status(403).json({ ok: false, error: 'Chủ đề đã khoá quyền lưu cập nhật trên link này.' });
      return;
    }

    const nextFolderData = req.body?.folderData;
    if (nextFolderData && typeof nextFolderData === 'object') {
      const byteLen = Buffer.byteLength(JSON.stringify(nextFolderData), 'utf8');
      if (byteLen > MAX_JSON_BYTES) {
        res.status(413).json({ ok: false, error: 'Dữ liệu đề vượt giới hạn 4.5 MB.' });
        return;
      }
      item.folderData = nextFolderData as Record<string, unknown>;
    }
    if (isOwner && typeof req.body?.allowEdit === 'boolean') {
      item.allowEdit = req.body.allowEdit;
    }
    if (typeof req.body?.title === 'string' && req.body.title.trim()) {
      item.title = req.body.title.trim().slice(0, 120);
    }

    res.json({ ok: true, isOwner, allowEdit: item.allowEdit, updatedAt: Date.now() });
  });

  // Friendly redirect for direct /share/:id links -> opens the REAL web app with ?share=<id>
  app.get('/share/:id', (req: Request, res: Response) => {
    res.setHeader('X-Robots-Tag', 'noindex, nofollow');
    const id = String(req.params.id || '').trim();
    const item = shares.get(id);
    if (!item || item.expiresAt <= Date.now()) {
      if (item) shares.delete(id);
      res.status(404).type('text/html; charset=utf-8').send(renderExpiredPage());
      return;
    }
    const ownerQ = typeof req.query?.owner === 'string' && req.query.owner ? `&owner=${encodeURIComponent(req.query.owner)}` : '';
    const sep = item.frontendOrigin.includes('?') ? '&' : '?';
    res.redirect(302, `${item.frontendOrigin}${sep}share=${encodeURIComponent(id)}${ownerQ}`);
  });
}
