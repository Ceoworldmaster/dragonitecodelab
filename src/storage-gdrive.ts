import crypto from 'node:crypto';
import type { Express, Request, Response } from 'express';
import {
  attachExternalTestBundle,
  getAttachedTestBundle,
  getShareForStorage,
  purgeShareById,
  registerShareExpiryHook,
} from './share-service.js';

/**
 * Google Drive Storage adapter (free 15 GB, NO Visa card required!)
 * - Supports either OAuth2 Refresh Token (`GDRIVE_CLIENT_ID`, `GDRIVE_CLIENT_SECRET`, `GDRIVE_REFRESH_TOKEN`)
 *   OR Service Account JSON (`GDRIVE_SERVICE_ACCOUNT_JSON`) — zero external npm dependencies!
 * - Checks live Drive quota before every upload (`limit - usage`).
 * - Uploads via Google Drive Resumable Upload API (handles 200 MB+ files cleanly).
 * - Registers an expiry hook on `share-service.ts` so every Drive file is permanently
 *   DELETED the moment the parent share link expires, evicts, or is manually deleted!
 */

// Read env dynamically (ESM imports run BEFORE dotenv.config() in server.ts!)
const getGdClientId = () => String(process.env.GDRIVE_CLIENT_ID || '').trim();
const getGdClientSecret = () => String(process.env.GDRIVE_CLIENT_SECRET || '').trim();
const getGdRefreshToken = () => String(process.env.GDRIVE_REFRESH_TOKEN || '').trim();
const getGdSaRaw = () => String(process.env.GDRIVE_SERVICE_ACCOUNT_JSON || '').trim();
const getGdFolderId = () => String(process.env.GDRIVE_FOLDER_ID || '').trim();
const getGdMinFreeBytes = () => Math.max(20_000_000, Number(process.env.GDRIVE_MIN_FREE_BYTES) || 100_000_000);

let cachedToken: { accessToken: string; expiresAt: number } | null = null;

export function isGDriveConfigured(): boolean {
  return Boolean(
    (getGdClientId() && getGdClientSecret() && getGdRefreshToken()) || getGdSaRaw(),
  );
}

function base64Url(input: string | Buffer): string {
  return Buffer.from(input)
    .toString('base64')
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/g, '');
}

async function getAccessToken(): Promise<string> {
  if (cachedToken && cachedToken.expiresAt > Date.now() + 30_000) {
    return cachedToken.accessToken;
  }

  // Option A: OAuth2 Refresh Token (recommended for personal 15 GB Gmail Drive!)
  const cid = getGdClientId(), csec = getGdClientSecret(), rtok = getGdRefreshToken();
  if (cid && csec && rtok) {
    const resp = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        client_id: cid,
        client_secret: csec,
        refresh_token: rtok,
        grant_type: 'refresh_token',
      }).toString(),
    });
    if (!resp.ok) {
      const txt = await resp.text().catch(() => '');
      throw new Error(`Google OAuth token error (${resp.status}): ${txt.slice(0, 180)}`);
    }
    const data = (await resp.json()) as { access_token?: string; expires_in?: number };
    if (!data.access_token) throw new Error('Google OAuth không trả về access_token.');
    cachedToken = {
      accessToken: data.access_token,
      expiresAt: Date.now() + (Number(data.expires_in) || 3500) * 1000,
    };
    return cachedToken.accessToken;
  }

  // Option B: Service Account JSON (for Shared Drive)
  const sa = JSON.parse(getGdSaRaw()) as { client_email: string; private_key: string; token_uri?: string };
  const nowSec = Math.floor(Date.now() / 1000);
  const header = base64Url(JSON.stringify({ alg: 'RS256', typ: 'JWT' }));
  const claim = base64Url(
    JSON.stringify({
      iss: sa.client_email,
      scope: 'https://www.googleapis.com/auth/drive.file',
      aud: sa.token_uri || 'https://oauth2.googleapis.com/token',
      iat: nowSec,
      exp: nowSec + 3600,
    }),
  );
  const signer = crypto.createSign('RSA-SHA256');
  signer.update(`${header}.${claim}`);
  const sig = base64Url(signer.sign(sa.private_key));
  const jwt = `${header}.${claim}.${sig}`;

  const resp = await fetch(sa.token_uri || 'https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
      assertion: jwt,
    }).toString(),
  });
  if (!resp.ok) {
    const txt = await resp.text().catch(() => '');
    throw new Error(`Google SA token error (${resp.status}): ${txt.slice(0, 180)}`);
  }
  const data = (await resp.json()) as { access_token?: string; expires_in?: number };
  if (!data.access_token) throw new Error('Google SA không trả về access_token.');
  cachedToken = {
    accessToken: data.access_token,
    expiresAt: Date.now() + (Number(data.expires_in) || 3500) * 1000,
  };
  return cachedToken.accessToken;
}

export async function getGDriveQuota(): Promise<{ limit: number; usage: number; free: number }> {
  const token = await getAccessToken();
  const resp = await fetch('https://www.googleapis.com/drive/v3/about?fields=storageQuota', {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!resp.ok) throw new Error(`Google Drive quota check failed (${resp.status})`);
  const data = (await resp.json()) as { storageQuota?: { limit?: string; usage?: string } };
  const limit = Number(data?.storageQuota?.limit) || 15 * 1024 * 1024 * 1024;
  const usage = Number(data?.storageQuota?.usage) || 0;
  return { limit, usage, free: Math.max(0, limit - usage) };
}

async function createResumableUploadUrl(
  filename: string,
  sizeBytes: number,
  origin?: string,
): Promise<string> {
  const token = await getAccessToken();
  const meta: Record<string, unknown> = {
    name: filename,
    mimeType: 'application/zip',
  };
  const folderId = getGdFolderId();
  if (folderId) meta.parents = [folderId];

  const headers: Record<string, string> = {
    Authorization: `Bearer ${token}`,
    'Content-Type': 'application/json; charset=UTF-8',
    'X-Upload-Content-Type': 'application/zip',
    'X-Upload-Content-Length': String(sizeBytes),
  };
  if (origin) headers.Origin = origin;

  const resp = await fetch('https://www.googleapis.com/upload/drive/v3/files?uploadType=resumable&fields=id,name,size', {
    method: 'POST',
    headers,
    body: JSON.stringify(meta),
  });
  if (!resp.ok) {
    const txt = await resp.text().catch(() => '');
    throw new Error(`Google Drive init upload failed (${resp.status}): ${txt.slice(0, 180)}`);
  }
  const uploadUrl = resp.headers.get('location') || '';
  if (!uploadUrl) throw new Error('Google Drive không trả về Location resumable upload URL.');
  return uploadUrl;
}

export async function deleteGDriveFile(fileId: string): Promise<void> {
  if (!isGDriveConfigured() || !fileId) return;
  try {
    const token = await getAccessToken();
    await fetch(`https://www.googleapis.com/drive/v3/files/${encodeURIComponent(fileId)}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    });
  } catch {
    // Best-effort cleanup
  }
}

export function mountGDriveStorageRoutes(app: Express) {
  // Auto-delete Google Drive file whenever the parent share link expires, evicts, or is deleted!
  registerShareExpiryHook(async (_shareId, bundle) => {
    if (!bundle || bundle.storageMode !== 'gdrive') return;
    const ids = Array.isArray(bundle.externalKeys) && bundle.externalKeys.length
      ? bundle.externalKeys
      : (bundle.externalKey ? [bundle.externalKey] : []);
    for (const fid of ids) {
      await deleteGDriveFile(fid);
    }
  });

  app.get('/api/storage/gdrive/status', async (_req: Request, res: Response) => {
    if (!isGDriveConfigured()) {
      res.json({ ok: true, configured: false, freeBytes: 0, usedBytes: 0, maxBytes: 0 });
      return;
    }
    try {
      const q = await getGDriveQuota();
      res.json({ ok: true, configured: true, maxBytes: q.limit, usedBytes: q.usage, freeBytes: q.free });
    } catch (err) {
      res.json({
        ok: true,
        configured: true,
        error: err instanceof Error ? err.message : String(err),
        maxBytes: 0,
        usedBytes: 0,
        freeBytes: 0,
      });
    }
  });

  // Start direct browser -> Google Drive resumable upload session (0 MB RAM on server!)
  app.post('/api/share/:id/gdrive-upload', async (req: Request, res: Response) => {
    const shareId = String(req.params.id || '').trim();
    const item = getShareForStorage(shareId);
    if (!item) {
      res.status(404).json({ ok: false, error: 'Liên kết chia sẻ đã hết hạn hoặc không tồn tại.' });
      return;
    }
    const providedToken = String(req.body?.ownerToken || '');
    const isOwner = Boolean(providedToken && providedToken === item.ownerToken);
    if (!isOwner && !item.allowEdit) {
      res.status(403).json({ ok: false, error: 'Chủ đề đã khoá quyền tải test lên link này.' });
      return;
    }
    if (!isGDriveConfigured()) {
      res.json({ ok: true, mode: 'p2p', reason: 'gdrive_not_configured' });
      return;
    }

    const sizeBytes = Math.max(1, Number(req.body?.sizeBytes) || 0);
    const problemCode = String(req.body?.problemCode || 'TESTS').trim().replace(/[^A-Za-z0-9_-]/g, '').slice(0, 40) || 'TESTS';
    const filename = String(req.body?.filename || `${problemCode}_tests.zip`).replace(/[^A-Za-z0-9._-]/g, '_').slice(0, 96);
    const origin = String(req.headers.origin || '').trim() || undefined;

    try {
      const q = await getGDriveQuota();
      if (sizeBytes + getGdMinFreeBytes() > q.free) {
        res.json({ ok: true, mode: 'p2p', reason: 'gdrive_quota_full', usedBytes: q.usage, freeBytes: q.free, maxBytes: q.limit });
        return;
      }
      const uploadUrl = await createResumableUploadUrl(`pokelab_${shareId}_${filename}`, sizeBytes, origin);
      res.json({
        ok: true,
        mode: 'gdrive',
        shareId,
        problemCode,
        filename,
        sizeBytes,
        uploadUrl,
        expiresAt: item.expiresAt,
      });
    } catch (err) {
      res.json({
        ok: true,
        mode: 'p2p',
        reason: 'gdrive_error',
        detail: err instanceof Error ? err.message : String(err),
      });
    }
  });

  // Register finished Google Drive fileId on the share link so it auto-deletes when the link expires!
  app.post('/api/share/:id/gdrive-commit', async (req: Request, res: Response) => {
    const shareId = String(req.params.id || '').trim();
    const item = getShareForStorage(shareId);
    if (!item) {
      const fid = String(req.body?.fileId || '').trim();
      if (fid) await deleteGDriveFile(fid);
      res.status(404).json({ ok: false, error: 'Liên kết chia sẻ đã hết hạn.' });
      return;
    }
    const providedToken = String(req.body?.ownerToken || '');
    const isOwner = Boolean(providedToken && providedToken === item.ownerToken);
    if (!isOwner && !item.allowEdit) {
      res.status(403).json({ ok: false, error: 'Không có quyền gắn file cho link này.' });
      return;
    }
    const fileId = String(req.body?.fileId || '').trim().replace(/[^A-Za-z0-9_-]/g, '');
    const sizeBytes = Math.max(0, Number(req.body?.sizeBytes) || 0);
    const problemCode = String(req.body?.problemCode || 'TESTS').trim().replace(/[^A-Za-z0-9_-]/g, '').slice(0, 40) || 'TESTS';
    const filename = String(req.body?.filename || `${problemCode}_tests.zip`).replace(/[^A-Za-z0-9._-]/g, '_').slice(0, 96);
    if (!fileId) {
      res.status(400).json({ ok: false, error: 'Thiếu fileId từ Google Drive.' });
      return;
    }

    attachExternalTestBundle(shareId, {
      problemCode,
      filename,
      sizeBytes,
      externalKeys: [fileId],
      storageMode: 'gdrive',
    });

    res.json({
      ok: true,
      mode: 'gdrive',
      shareId,
      fileId,
      problemCode,
      filename,
      sizeBytes,
      expiresAt: item.expiresAt,
      downloadUrl: `/api/share/${encodeURIComponent(shareId)}/gdrive-download`,
    });
  });

  // Stream download from Google Drive (keeps Drive credentials 100% private; auto-deletes when share expired!)
  app.get('/api/share/:id/gdrive-download', async (req: Request, res: Response) => {
    res.setHeader('X-Robots-Tag', 'noindex, nofollow');
    const shareId = String(req.params.id || '').trim();
    const bundle = getAttachedTestBundle(shareId);
    if (!bundle || bundle.storageMode !== 'gdrive' || !bundle.externalKey) {
      purgeShareById(shareId);
      res.status(404).json({ ok: false, error: 'Bộ test Google Drive đã tự động xóa do link chia sẻ hết hạn.' });
      return;
    }
    if (!isGDriveConfigured()) {
      res.status(404).json({ ok: false, error: 'Google Drive chưa được cấu hình.' });
      return;
    }
    try {
      const token = await getAccessToken();
      const gdResp = await fetch(
        `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(bundle.externalKey)}?alt=media`,
        { headers: { Authorization: `Bearer ${token}` } },
      );
      if (!gdResp.ok || !gdResp.body) {
        purgeShareById(shareId);
        res.status(404).json({ ok: false, error: 'File test không còn trên Google Drive.' });
        return;
      }
      res.setHeader('Content-Type', 'application/zip');
      res.setHeader('Content-Disposition', `attachment; filename="${bundle.filename}"`);
      res.setHeader('Cache-Control', 'no-store');
      if (bundle.sizeBytes > 0) res.setHeader('Content-Length', String(bundle.sizeBytes));
      const reader = gdResp.body.getReader();
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        if (value) res.write(Buffer.from(value));
      }
      res.end();
    } catch (err) {
      if (!res.headersSent) {
        res.status(502).json({
          ok: false,
          error: err instanceof Error ? err.message : 'Không tải được file test từ Google Drive.',
        });
      } else {
        res.end();
      }
    }
  });
}
