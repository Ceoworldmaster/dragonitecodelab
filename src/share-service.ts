import crypto from 'node:crypto';
import type { Express, Request, Response } from 'express';

interface SharedTestBundle {
  shareId: string;
  bundleId?: string;
  problemCode: string;
  data: Buffer;
  contentType: string;
  filename: string;
  sizeBytes: number;
  uploadedAt: number;
  expiresAt: number;
  externalKey?: string;
  externalKeys?: string[];
  storageMode?: 'inline' | 'supabase' | 'gdrive';
}

interface CanonicalCloudBundle {
  bundleId: string;
  problemCode: string;
  filename: string;
  sizeBytes: number;
  externalKeys: string[];
  storageMode: 'supabase' | 'gdrive';
  linkedShareIds: Set<string>;
  updatedAt: number;
}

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

type ShareExpiryHook = (shareId: string, bundle?: SharedTestBundle) => void | Promise<void>;
type BundleMetaHook = (bundleId: string, maxExpiresAt: number, problemCode?: string) => void | Promise<void>;

const MAX_SHARES = Math.max(10, Number(process.env.MAX_SHARES) || 40);
const MAX_JSON_BYTES = 4_500_000;
const MAX_TEST_BYTES = Math.max(1_000_000, Number(process.env.MAX_SHARE_TEST_BYTES) || 12_000_000);
const ALLOWED_TTLS = new Set([10, 30, 60, 120, 360, 1440]); // 10m, 30m, 1h, 2h, 6h, 24h

const shares = new Map<string, SharedExam>();
const shareTests = new Map<string, SharedTestBundle>();
const canonicalBundles = new Map<string, CanonicalCloudBundle>();
const expiryHooks: ShareExpiryHook[] = [];
const bundleMetaHooks: BundleMetaHook[] = [];

export function registerBundleMetaHook(hook: BundleMetaHook) {
  bundleMetaHooks.push(hook);
}

export function getBundleMaxExpiresAt(bundleId: string): number {
  const cleanId = sanitizeBundleId(bundleId);
  if (!cleanId) return 0;
  const cb = canonicalBundles.get(cleanId);
  if (!cb) return 0;
  const now = Date.now();
  let maxExp = 0;
  for (const sid of cb.linkedShareIds) {
    const sh = shares.get(sid);
    if (sh && sh.expiresAt > now && sh.expiresAt > maxExp) {
      maxExp = sh.expiresAt;
    }
  }
  return maxExp;
}

function emitBundleMeta(bundleId: string, problemCode?: string) {
  if (!bundleId) return;
  const maxExp = getBundleMaxExpiresAt(bundleId);
  if (maxExp <= 0) return;
  bundleMetaHooks.forEach((fn) => {
    try { Promise.resolve(fn(bundleId, maxExp, problemCode)).catch(() => {}); } catch {}
  });
}

export function sanitizeBundleId(raw: unknown): string {
  return String(raw || '').trim().replace(/[^A-Za-z0-9_-]/g, '').slice(0, 64);
}

/** Drop expired/missing share references from a canonical bundle and return remaining live count. */
function pruneBundleRefs(cb: CanonicalCloudBundle, now = Date.now()): number {
  for (const sid of Array.from(cb.linkedShareIds)) {
    const sh = shares.get(sid);
    if (!sh || sh.expiresAt <= now) {
      cb.linkedShareIds.delete(sid);
    }
  }
  return cb.linkedShareIds.size;
}

export function getCanonicalBundle(bundleId: string): CanonicalCloudBundle | null {
  const cleanId = sanitizeBundleId(bundleId);
  if (!cleanId) return null;
  const cb = canonicalBundles.get(cleanId);
  if (!cb) return null;
  if (pruneBundleRefs(cb) === 0) {
    // No active share still references it — clean up registry
    canonicalBundles.delete(cleanId);
    return null;
  }
  return cb;
}

export function linkShareToCanonicalBundle(shareId: string, bundleId: string): SharedTestBundle | null {
  const item = getShareForStorage(shareId);
  const cb = getCanonicalBundle(bundleId);
  if (!item || !cb) return null;

  // If this share previously pointed to a different bundle, detach it safely (ref-counted!)
  const prev = shareTests.get(shareId);
  if (prev && prev.bundleId !== cb.bundleId) {
    detachShareFromBundle(shareId, prev).catch(() => {});
  }

  cb.linkedShareIds.add(shareId);
  const attached: SharedTestBundle = {
    shareId,
    bundleId: cb.bundleId,
    problemCode: cb.problemCode,
    data: Buffer.alloc(0),
    contentType: 'application/zip',
    filename: cb.filename,
    sizeBytes: cb.sizeBytes,
    uploadedAt: cb.updatedAt,
    expiresAt: item.expiresAt,
    externalKey: cb.externalKeys[0],
    externalKeys: cb.externalKeys.slice(),
    storageMode: cb.storageMode,
  };
  shareTests.set(shareId, attached);
  emitBundleMeta(cb.bundleId, cb.problemCode);
  return attached;
}

async function detachShareFromBundle(shareId: string, bundle: SharedTestBundle | undefined): Promise<void> {
  if (!bundle) return;
  bundle.data = Buffer.alloc(0);

  if (bundle.bundleId) {
    const cb = canonicalBundles.get(bundle.bundleId);
    if (cb) {
      cb.linkedShareIds.delete(shareId);
      const liveRefs = pruneBundleRefs(cb);
      if (liveRefs > 0) {
        // Another active share link still uses this exact cloud file -> keep & update max expiresAt!
        emitBundleMeta(cb.bundleId, cb.problemCode);
        return;
      }
      canonicalBundles.delete(bundle.bundleId);
      const delBundle: SharedTestBundle = Object.assign({}, bundle, {
        externalKeys: cb.externalKeys.slice(),
        externalKey: cb.externalKeys[0],
        storageMode: cb.storageMode,
      });
      await Promise.allSettled(expiryHooks.map(async (fn) => { await fn(shareId, delBundle); }));
      return;
    }
  }

  await Promise.allSettled(expiryHooks.map(async (fn) => { await fn(shareId, bundle); }));
}

export function registerShareExpiryHook(hook: ShareExpiryHook) {
  expiryHooks.push(hook);
}

export function getShareForStorage(id: string) {
  const item = shares.get(id);
  if (!item || item.expiresAt <= Date.now()) {
    if (item) purgeShare(id);
    return null;
  }
  return item;
}

export function getAttachedTestBundle(id: string) {
  const item = shares.get(id);
  const bundle = shareTests.get(id);
  if (!item || item.expiresAt <= Date.now() || !bundle || bundle.expiresAt <= Date.now()) {
    if (item || bundle) purgeShare(id);
    return null;
  }
  return bundle;
}

export function attachExternalTestBundle(
  shareId: string,
  meta: {
    bundleId?: string;
    problemCode: string;
    filename: string;
    sizeBytes: number;
    externalKeys: string[];
    storageMode: 'supabase' | 'gdrive';
  },
): SharedTestBundle | null {
  const item = getShareForStorage(shareId);
  if (!item) return null;

  const cleanBundleId = sanitizeBundleId(meta.bundleId);
  const prev = shareTests.get(shareId);
  const now = Date.now();

  if (prev && (!cleanBundleId || prev.bundleId !== cleanBundleId)) {
    // Switching away from an old bundle or legacy share path -> safely detach old ref
    if (prev.bundleId) {
      detachShareFromBundle(shareId, prev).catch(() => {});
    } else {
      const nextKeySet = new Set(meta.externalKeys);
      const oldKeys = (Array.isArray(prev.externalKeys) ? prev.externalKeys : (prev.externalKey ? [prev.externalKey] : []))
        .filter((k) => !nextKeySet.has(k));
      if (oldKeys.length) {
        const cleanupBundle = Object.assign({}, prev, { externalKeys: oldKeys, externalKey: oldKeys[0] });
        expiryHooks.forEach((fn) => {
          try { Promise.resolve(fn(shareId, cleanupBundle)).catch(() => {}); } catch {}
        });
      }
    }
  }

  if (cleanBundleId) {
    const prevCb = canonicalBundles.get(cleanBundleId);
    if (prevCb) {
      const nextKeySet = new Set(meta.externalKeys);
      const obsoleteKeys = prevCb.externalKeys.filter((k) => !nextKeySet.has(k));
      if (obsoleteKeys.length) {
        const cleanupBundle: SharedTestBundle = {
          shareId,
          bundleId: cleanBundleId,
          problemCode: prevCb.problemCode,
          data: Buffer.alloc(0),
          contentType: 'application/zip',
          filename: prevCb.filename,
          sizeBytes: prevCb.sizeBytes,
          uploadedAt: prevCb.updatedAt,
          expiresAt: now,
          externalKey: obsoleteKeys[0],
          externalKeys: obsoleteKeys,
          storageMode: prevCb.storageMode,
        };
        expiryHooks.forEach((fn) => {
          try { Promise.resolve(fn(shareId, cleanupBundle)).catch(() => {}); } catch {}
        });
      }
      prevCb.problemCode = meta.problemCode;
      prevCb.filename = meta.filename;
      prevCb.sizeBytes = meta.sizeBytes;
      prevCb.externalKeys = meta.externalKeys.slice();
      prevCb.storageMode = meta.storageMode;
      prevCb.linkedShareIds.add(shareId);
      prevCb.updatedAt = now;

      // Propagate fresh metadata to ALL active share links referencing this shared cloud bundle!
      pruneBundleRefs(prevCb, now);
      for (const sid of prevCb.linkedShareIds) {
        const sh = shares.get(sid);
        if (!sh) continue;
        shareTests.set(sid, {
          shareId: sid,
          bundleId: cleanBundleId,
          problemCode: meta.problemCode,
          data: Buffer.alloc(0),
          contentType: 'application/zip',
          filename: meta.filename,
          sizeBytes: meta.sizeBytes,
          uploadedAt: now,
          expiresAt: sh.expiresAt,
          externalKey: meta.externalKeys[0],
          externalKeys: meta.externalKeys.slice(),
          storageMode: meta.storageMode,
        });
      }
      return shareTests.get(shareId) || null;
    }

    canonicalBundles.set(cleanBundleId, {
      bundleId: cleanBundleId,
      problemCode: meta.problemCode,
      filename: meta.filename,
      sizeBytes: meta.sizeBytes,
      externalKeys: meta.externalKeys.slice(),
      storageMode: meta.storageMode,
      linkedShareIds: new Set([shareId]),
      updatedAt: now,
    });
  }

  const bundle: SharedTestBundle = {
    shareId,
    bundleId: cleanBundleId || undefined,
    problemCode: meta.problemCode,
    data: Buffer.alloc(0),
    contentType: 'application/zip',
    filename: meta.filename,
    sizeBytes: meta.sizeBytes,
    uploadedAt: now,
    expiresAt: item.expiresAt,
    externalKey: meta.externalKeys[0],
    externalKeys: meta.externalKeys.slice(),
    storageMode: meta.storageMode,
  };
  shareTests.set(shareId, bundle);
  if (cleanBundleId) emitBundleMeta(cleanBundleId, meta.problemCode);
  return bundle;
}

export function purgeShareById(id: string): boolean {
  return purgeShare(id);
}

/** Immediately purge a share link AND only delete cloud files when no other active share links use them! */
async function purgeShareAsync(id: string): Promise<boolean> {
  const existed = shares.delete(id);
  const bundle = shareTests.get(id);
  if (bundle) {
    shareTests.delete(id);
  }
  if (existed || bundle) {
    await detachShareFromBundle(id, bundle);
  }
  return existed || Boolean(bundle);
}

function purgeShare(id: string): boolean {
  const existed = shares.has(id);
  const hadBundle = shareTests.has(id);
  purgeShareAsync(id).catch(() => {});
  return existed || hadBundle;
}

function purgeExpiredShares(now = Date.now()): number {
  let removed = 0;
  for (const [id, item] of shares.entries()) {
    if (item.expiresAt <= now) {
      if (purgeShare(id)) removed++;
    }
  }
  for (const [id, bundle] of shareTests.entries()) {
    if (!shares.has(id) || bundle.expiresAt <= now) {
      if (purgeShare(id)) removed++;
    }
  }
  return removed;
}

const cleanupTimer = setInterval(() => {
  purgeExpiredShares(Date.now());
}, 20_000);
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
      if (oldestKey) purgeShare(oldestKey);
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
      if (item) purgeShare(id);
      res.status(404).json({ ok: false, error: 'Liên kết chia sẻ đã hết hạn hoặc không tồn tại.' });
      return;
    }
    const providedToken = String(req.query?.owner || '');
    const isOwner = Boolean(providedToken && providedToken === item.ownerToken);
    const attached = shareTests.get(id);

    res.json({
      ok: true,
      id: item.id,
      title: item.title,
      folderData: item.folderData,
      allowEdit: item.allowEdit,
      isOwner,
      expiresAt: item.expiresAt,
      testBundle: attached && attached.expiresAt > Date.now()
        ? {
            mode: attached.storageMode || 'inline',
            bundleId: attached.bundleId || '',
            problemCode: attached.problemCode,
            filename: attached.filename,
            sizeBytes: attached.sizeBytes,
            chunkCount: attached.externalKeys ? attached.externalKeys.length : 1,
            expiresAt: attached.expiresAt,
            downloadUrl: attached.storageMode === 'supabase'
              ? `/api/share/${encodeURIComponent(id)}/cloud-download`
              : attached.storageMode === 'gdrive'
                ? `/api/share/${encodeURIComponent(id)}/gdrive-download`
                : `/api/share/${encodeURIComponent(id)}/tests`,
          }
        : null,
    });
  });

  // Attach a test bundle (base64 ZIP or externalKey metadata) strictly bound to the parent share TTL
  app.post('/api/share/:id/tests', (req: Request, res: Response) => {
    const id = String(req.params.id || '').trim();
    const item = shares.get(id);
    if (!item || item.expiresAt <= Date.now()) {
      if (item) purgeShare(id);
      res.status(404).json({ ok: false, error: 'Liên kết chia sẻ đã hết hạn hoặc không tồn tại.' });
      return;
    }
    const providedToken = String(req.body?.ownerToken || '');
    const isOwner = Boolean(providedToken && providedToken === item.ownerToken);
    if (!isOwner && !item.allowEdit) {
      res.status(403).json({ ok: false, error: 'Chủ đề đã khoá quyền đính kèm bộ test trên link này.' });
      return;
    }

    const base64Zip = typeof req.body?.base64Zip === 'string' ? req.body.base64Zip : '';
    const externalKey = typeof req.body?.externalKey === 'string' ? req.body.externalKey.trim().slice(0, 240) : '';
    const problemCode = String(req.body?.problemCode || 'TESTS').trim().replace(/[^A-Za-z0-9_-]/g, '').slice(0, 40) || 'TESTS';
    const filename = String(req.body?.filename || `${problemCode}_tests.zip`).replace(/[^A-Za-z0-9._-]/g, '_').slice(0, 96);

    if (!base64Zip && !externalKey) {
      res.status(400).json({ ok: false, error: 'Thiếu dữ liệu bộ test (base64Zip hoặc externalKey).' });
      return;
    }

    const buf = base64Zip ? Buffer.from(base64Zip, 'base64') : Buffer.alloc(0);
    if (buf.length > MAX_TEST_BYTES) {
      res.status(413).json({ ok: false, error: `Bộ test vượt giới hạn ${(MAX_TEST_BYTES / 1_000_000).toFixed(1)} MB trên server.` });
      return;
    }

    const prev = shareTests.get(id);
    if (prev) prev.data = Buffer.alloc(0);

    const bundle: SharedTestBundle = {
      shareId: id,
      problemCode,
      data: buf,
      contentType: 'application/zip',
      filename,
      sizeBytes: buf.length || Math.max(0, Number(req.body?.sizeBytes) || 0),
      uploadedAt: Date.now(),
      expiresAt: item.expiresAt,
      externalKey: externalKey || undefined,
    };
    shareTests.set(id, bundle);

    res.json({
      ok: true,
      problemCode: bundle.problemCode,
      filename: bundle.filename,
      sizeBytes: bundle.sizeBytes,
      expiresAt: bundle.expiresAt,
      downloadUrl: `/api/share/${encodeURIComponent(id)}/tests`,
    });
  });

  // Download attached test bundle (immediately deletes & returns 404 when parent share expired)
  app.get('/api/share/:id/tests', (req: Request, res: Response) => {
    res.setHeader('X-Robots-Tag', 'noindex, nofollow');
    const id = String(req.params.id || '').trim();
    const item = shares.get(id);
    const bundle = shareTests.get(id);
    if (!item || item.expiresAt <= Date.now() || !bundle || bundle.expiresAt <= Date.now()) {
      purgeShare(id);
      res.status(404).json({ ok: false, error: 'Bộ test tạm thời đã tự động xóa do link chia sẻ hết hạn.' });
      return;
    }
    res.setHeader('Content-Type', bundle.contentType);
    res.setHeader('Content-Disposition', `attachment; filename="${bundle.filename}"`);
    res.setHeader('Cache-Control', 'no-store');
    res.send(bundle.data);
  });

  // Manually delete attached tests only (owner or allowEdit)
  app.delete('/api/share/:id/tests', async (req: Request, res: Response) => {
    const id = String(req.params.id || '').trim();
    const item = shares.get(id);
    if (!item || item.expiresAt <= Date.now()) {
      await purgeShareAsync(id);
      res.status(404).json({ ok: false, error: 'Liên kết chia sẻ đã hết hạn.' });
      return;
    }
    const providedToken = String(req.body?.ownerToken || req.query?.owner || '');
    const isOwner = Boolean(providedToken && providedToken === item.ownerToken);
    if (!isOwner && !item.allowEdit) {
      res.status(403).json({ ok: false, error: 'Không có quyền xóa bộ test của link này.' });
      return;
    }
    const bundle = shareTests.get(id);
    if (bundle) {
      shareTests.delete(id);
      await detachShareFromBundle(id, bundle);
    }
    res.json({ ok: true, deleted: Boolean(bundle) });
  });

  // Manually delete entire share link AND its attached tests (owner only)
  app.delete('/api/share/:id', async (req: Request, res: Response) => {
    const id = String(req.params.id || '').trim();
    const item = shares.get(id);
    if (!item) {
      await purgeShareAsync(id);
      res.status(404).json({ ok: false, error: 'Liên kết không tồn tại hoặc đã bị xóa.' });
      return;
    }
    const providedToken = String(req.body?.ownerToken || req.query?.owner || '');
    if (!providedToken || providedToken !== item.ownerToken) {
      res.status(403).json({ ok: false, error: 'Chỉ chủ đề mới được xóa vĩnh viễn link chia sẻ này.' });
      return;
    }
    await purgeShareAsync(id);
    res.json({ ok: true, deleted: true });
  });

  // Update shared JSON back to the temporary link (owner or when allowEdit is enabled)
  app.post('/api/share/:id/update', (req: Request, res: Response) => {
    const id = String(req.params.id || '').trim();
    const item = shares.get(id);
    if (!item || item.expiresAt <= Date.now()) {
      if (item) purgeShare(id);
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
    if (isOwner && req.body?.ttlMinutes !== undefined) {
      const reqTtl = Number(req.body.ttlMinutes);
      if (ALLOWED_TTLS.has(reqTtl)) {
        item.expiresAt = Date.now() + reqTtl * 60_000;
        const attached = shareTests.get(id);
        if (attached) {
          attached.expiresAt = item.expiresAt;
          if (attached.bundleId) emitBundleMeta(attached.bundleId, attached.problemCode);
        }
      }
    }
    if (typeof req.body?.title === 'string' && req.body.title.trim()) {
      item.title = req.body.title.trim().slice(0, 120);
    }

    res.json({ ok: true, isOwner, allowEdit: item.allowEdit, expiresAt: item.expiresAt, updatedAt: Date.now() });
  });

  // Friendly redirect for direct /share/:id links -> opens the REAL web app with ?share=<id>
  app.get('/share/:id', (req: Request, res: Response) => {
    res.setHeader('X-Robots-Tag', 'noindex, nofollow');
    const id = String(req.params.id || '').trim();
    const item = shares.get(id);
    if (!item || item.expiresAt <= Date.now()) {
      if (item) purgeShare(id);
      res.status(404).type('text/html; charset=utf-8').send(renderExpiredPage());
      return;
    }
    const ownerQ = typeof req.query?.owner === 'string' && req.query.owner ? `&owner=${encodeURIComponent(req.query.owner)}` : '';
    const sep = item.frontendOrigin.includes('?') ? '&' : '?';
    res.redirect(302, `${item.frontendOrigin}${sep}share=${encodeURIComponent(id)}${ownerQ}`);
  });
}
