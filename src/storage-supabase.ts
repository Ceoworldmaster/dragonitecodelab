import type { Express, Request, Response } from 'express';
import {
  attachExternalTestBundle,
  getAttachedTestBundle,
  getBundleMaxExpiresAt,
  getCanonicalBundle,
  getShareForStorage,
  linkShareToCanonicalBundle,
  purgeShareById,
  registerBundleMetaHook,
  registerShareExpiryHook,
  sanitizeBundleId,
} from './share-service.js';
import { getGDriveQuota, isGDriveConfigured } from './storage-gdrive.js';

/**
 * Supabase Storage adapter (free 1 GB, NO Visa card required!)
 * - Supports chunked direct signed PUT/GET URLs (45 MB/chunk -> fits 200 MB+ test ZIPs!)
 * - Checks live bucket usage before every upload; when full or unconfigured,
 *   returns `{ mode: 'p2p' }` so the frontend seamlessly falls back to WebRTC P2P!
 * - Registers an expiry hook on `share-service.ts` so ALL cloud chunks auto-delete
 *   the moment the parent share link expires, is evicted, or is manually deleted.
 */

// Read env dynamically (ESM imports run BEFORE dotenv.config() in server.ts!)
const getSbUrl = () => String(process.env.SUPABASE_URL || '').trim().replace(/\/+$/, '');
const getSbKey = () => String(process.env.SUPABASE_SERVICE_ROLE_KEY || '').trim();
const getSbBucket = () => String(process.env.SUPABASE_BUCKET || 'pokelab-temp').trim();
const getMaxStorageBytes = () => Math.max(50_000_000, Number(process.env.SUPABASE_MAX_STORAGE_BYTES) || 900_000_000);
const getChunkBytes = () => Math.min(48_000_000, Math.max(5_000_000, Number(process.env.SUPABASE_CHUNK_BYTES) || 45_000_000));
const PREFIX = 'shares';
const BUNDLES_PREFIX = 'bundles';

function isConfigured(): boolean {
  return Boolean(getSbUrl() && getSbKey() && getSbBucket());
}

function authHeaders(extra?: Record<string, string>): Record<string, string> {
  const key = getSbKey();
  return {
    Authorization: `Bearer ${key}`,
    apikey: key,
    ...(extra || {}),
  };
}

interface StorageObjectRow {
  name?: string;
  id?: string | null;
  created_at?: string | null;
  updated_at?: string | null;
  metadata?: { size?: number } | null;
}

const META_FILE = '.meta.json';
const getOrphanMaxHours = () => Math.max(0.5, Number(process.env.SUPABASE_ORPHAN_MAX_HOURS) || 2);
const getBundleFallbackHours = () => Math.max(1, Number(process.env.SUPABASE_BUNDLE_FALLBACK_HOURS) || 24);

async function listFolder(folderPath: string): Promise<StorageObjectRow[]> {
  const resp = await fetch(`${getSbUrl()}/storage/v1/object/list/${encodeURIComponent(getSbBucket())}`, {
    method: 'POST',
    headers: authHeaders({ 'Content-Type': 'application/json' }),
    body: JSON.stringify({
      prefix: folderPath,
      limit: 1000,
      offset: 0,
      sortBy: { column: 'name', order: 'asc' },
    }),
  });
  if (!resp.ok) {
    throw new Error(`Supabase list failed (${resp.status})`);
  }
  const rows = (await resp.json()) as unknown;
  return Array.isArray(rows) ? (rows as StorageObjectRow[]) : [];
}

async function getPrefixUsageBytes(prefix: string): Promise<number> {
  let total = 0;
  let top: StorageObjectRow[] = [];
  try {
    top = await listFolder(prefix);
  } catch {
    return 0;
  }
  for (const entry of top) {
    if (!entry || !entry.name) continue;
    // Folder entries in Supabase Storage list have `id: null`
    if (entry.id === null) {
      const children = await listFolder(`${prefix}/${entry.name}`);
      for (const ch of children) {
        total += Number(ch?.metadata?.size) || 0;
      }
    } else {
      total += Number(entry?.metadata?.size) || 0;
    }
  }
  return total;
}

async function getBucketUsageBytes(): Promise<number> {
  if (!isConfigured()) return 0;
  const [legacyUsed, sharedUsed] = await Promise.all([
    getPrefixUsageBytes(PREFIX),
    getPrefixUsageBytes(BUNDLES_PREFIX),
  ]);
  return legacyUsed + sharedUsed;
}

async function createSignedUploadUrl(objectPath: string): Promise<string> {
  const sbUrl = getSbUrl();
  const resp = await fetch(
    `${sbUrl}/storage/v1/object/upload/sign/${encodeURIComponent(getSbBucket())}/${objectPath}`,
    {
      method: 'POST',
      headers: authHeaders({ 'Content-Type': 'application/json', 'x-upsert': 'true' }),
      body: JSON.stringify({}),
    },
  );
  if (!resp.ok) {
    const txt = await resp.text().catch(() => '');
    throw new Error(`Supabase signed upload failed (${resp.status}): ${txt.slice(0, 180)}`);
  }
  const data = (await resp.json()) as { url?: string };
  const raw = String(data?.url || '');
  if (!raw) throw new Error('Supabase không trả về signed upload URL.');
  return raw.startsWith('http') ? raw : `${sbUrl}/storage/v1${raw.startsWith('/') ? '' : '/'}${raw}`;
}

async function createSignedDownloadUrl(objectPath: string, expiresInSec: number): Promise<string> {
  const sbUrl = getSbUrl();
  const resp = await fetch(
    `${sbUrl}/storage/v1/object/sign/${encodeURIComponent(getSbBucket())}/${objectPath}`,
    {
      method: 'POST',
      headers: authHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify({ expiresIn: Math.max(60, Math.min(3600, Math.floor(expiresInSec))) }),
    },
  );
  if (!resp.ok) {
    const txt = await resp.text().catch(() => '');
    throw new Error(`Supabase signed download failed (${resp.status}): ${txt.slice(0, 180)}`);
  }
  const data = (await resp.json()) as { signedURL?: string; signedUrl?: string };
  const raw = String(data?.signedURL || data?.signedUrl || '');
  if (!raw) throw new Error('Supabase không trả về signed download URL.');
  return raw.startsWith('http') ? raw : `${sbUrl}/storage/v1${raw.startsWith('/') ? '' : '/'}${raw}`;
}

async function deleteObjects(objectPaths: string[]): Promise<void> {
  const clean = Array.from(new Set(objectPaths.filter(Boolean)));
  if (!isConfigured() || !clean.length) return;
  try {
    const resp = await fetch(`${getSbUrl()}/storage/v1/object/${encodeURIComponent(getSbBucket())}`, {
      method: 'DELETE',
      headers: authHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify({ prefixes: clean }),
    });
    if (!resp.ok) {
      console.warn(`[supabase-storage] delete failed (${resp.status}):`, (await resp.text().catch(() => '')).slice(0, 180));
    }
  } catch (err) {
    console.warn('[supabase-storage] delete error:', err instanceof Error ? err.message : String(err));
  }
}

async function deleteFolderChildren(folderPath: string): Promise<number> {
  if (!isConfigured() || !folderPath) return 0;
  try {
    const children = await listFolder(folderPath);
    const paths = children
      .filter((ch) => ch && ch.name && ch.id !== null)
      .map((ch) => `${folderPath}/${ch.name}`);
    if (!paths.length) return 0;
    await deleteObjects(paths);
    return paths.length;
  } catch {
    return 0;
  }
}

async function writeBundleMeta(bundleId: string, expiresAt: number, problemCode?: string): Promise<void> {
  const cleanId = sanitizeBundleId(bundleId);
  if (!isConfigured() || !cleanId || !Number.isFinite(expiresAt) || expiresAt <= 0) return;
  const metaPath = `${BUNDLES_PREFIX}/${cleanId}/${META_FILE}`;
  const body = JSON.stringify({
    bundleId: cleanId,
    problemCode: problemCode || '',
    expiresAt: Math.floor(expiresAt),
    updatedAt: Date.now(),
  });
  try {
    const resp = await fetch(
      `${getSbUrl()}/storage/v1/object/${encodeURIComponent(getSbBucket())}/${metaPath}`,
      {
        method: 'POST',
        headers: authHeaders({
          'Content-Type': 'application/json',
          'x-upsert': 'true',
          'cache-control': '0',
        }),
        body,
      },
    );
    if (!resp.ok) {
      console.warn(`[supabase-storage] meta write failed (${resp.status})`);
    }
  } catch (err) {
    console.warn('[supabase-storage] meta write error:', err instanceof Error ? err.message : String(err));
  }
}

async function readBundleMeta(metaPath: string): Promise<{ expiresAt?: number } | null> {
  if (!isConfigured() || !metaPath) return null;
  try {
    const resp = await fetch(
      `${getSbUrl()}/storage/v1/object/authenticated/${encodeURIComponent(getSbBucket())}/${metaPath}`,
      { headers: authHeaders() },
    );
    if (!resp.ok) return null;
    const j = (await resp.json()) as { expiresAt?: unknown };
    const exp = Number(j?.expiresAt);
    return Number.isFinite(exp) && exp > 0 ? { expiresAt: exp } : null;
  } catch {
    return null;
  }
}

let sweepRunning = false;
/**
 * Restart-proof Supabase Storage sweeper:
 * Deletes EVERY expired bundle & orphaned legacy share folder even after server restarts/redeployments!
 */
export async function sweepExpiredSupabaseStorage(): Promise<{ deletedFiles: number; deletedFolders: number }> {
  if (!isConfigured() || sweepRunning) return { deletedFiles: 0, deletedFolders: 0 };
  sweepRunning = true;
  let deletedFiles = 0;
  let deletedFolders = 0;
  const now = Date.now();
  const orphanMaxMs = getOrphanMaxHours() * 3600_000;
  const bundleFallbackMs = getBundleFallbackHours() * 3600_000;

  try {
    // 1) Sweep canonical `bundles/<bundleId>/` using persistent `.meta.json` expiresAt!
    const bundleDirs = await listFolder(BUNDLES_PREFIX).catch(() => []);
    for (const entry of bundleDirs) {
      if (!entry || !entry.name || entry.id !== null) continue;
      const bId = entry.name;
      const dirPath = `${BUNDLES_PREFIX}/${bId}`;

      // If actively referenced in RAM, respect live max expiresAt across all linked shares
      const ramMaxExp = getBundleMaxExpiresAt(bId);
      if (ramMaxExp > now) continue;

      const meta = await readBundleMeta(`${dirPath}/${META_FILE}`);
      if (meta && meta.expiresAt) {
        if (meta.expiresAt <= now) {
          const n = await deleteFolderChildren(dirPath);
          if (n > 0) { deletedFiles += n; deletedFolders++; }
        }
        continue;
      }

      // No `.meta.json` (interrupted upload or pre-meta object) -> inspect object age safely
      const children = await listFolder(dirPath).catch(() => []);
      if (!children.length) continue;
      let newestMs = 0;
      for (const ch of children) {
        const ts = Date.parse(String(ch?.updated_at || ch?.created_at || ''));
        if (Number.isFinite(ts) && ts > newestMs) newestMs = ts;
      }
      if (newestMs > 0 && (now - newestMs) > bundleFallbackMs) {
        const n = await deleteFolderChildren(dirPath);
        if (n > 0) { deletedFiles += n; deletedFolders++; }
      }
    }

    // 2) Sweep legacy `shares/<shareId>/` objects (not in RAM and older than orphanMaxMs)
    const legacyDirs = await listFolder(PREFIX).catch(() => []);
    for (const entry of legacyDirs) {
      if (!entry || !entry.name || entry.id !== null) continue;
      const sid = entry.name;
      if (getShareForStorage(sid)) continue;
      const dirPath = `${PREFIX}/${sid}`;
      const children = await listFolder(dirPath).catch(() => []);
      if (!children.length) continue;
      let newestMs = 0;
      for (const ch of children) {
        const ts = Date.parse(String(ch?.updated_at || ch?.created_at || ''));
        if (Number.isFinite(ts) && ts > newestMs) newestMs = ts;
      }
      if (newestMs > 0 && (now - newestMs) > orphanMaxMs) {
        const n = await deleteFolderChildren(dirPath);
        if (n > 0) { deletedFiles += n; deletedFolders++; }
      }
    }
  } finally {
    sweepRunning = false;
  }
  return { deletedFiles, deletedFolders };
}

export function mountSupabaseStorageRoutes(app: Express) {
  // Keep persistent `.meta.json` synced in Supabase whenever a bundle is uploaded, linked, detached, or extended
  registerBundleMetaHook(async (bundleId, maxExpiresAt, problemCode) => {
    await writeBundleMeta(bundleId, maxExpiresAt, problemCode);
  });

  // Auto-delete ALL Supabase chunks + `.meta.json` when the LAST share referencing a bundle expires or is deleted!
  registerShareExpiryHook(async (_shareId, bundle) => {
    if (!bundle || (bundle.storageMode && bundle.storageMode !== 'supabase')) return;
    const keys = Array.isArray(bundle.externalKeys) && bundle.externalKeys.length
      ? bundle.externalKeys
      : (bundle.externalKey ? [bundle.externalKey] : []);
    if (bundle.bundleId) {
      await deleteFolderChildren(`${BUNDLES_PREFIX}/${bundle.bundleId}`);
    } else if (keys.length) {
      await deleteObjects(keys);
    }
  });

  // Restart-proof background cleanup: once shortly after boot, then every 90 seconds
  const bootSweep = setTimeout(() => {
    sweepExpiredSupabaseStorage().then((res) => {
      if (res.deletedFiles > 0) {
        console.log(`[supabase-storage] boot sweep cleaned ${res.deletedFiles} expired file(s) across ${res.deletedFolders} folder(s).`);
      }
    }).catch(() => {});
  }, 8_000);
  if (typeof bootSweep.unref === 'function') bootSweep.unref();

  const periodicSweep = setInterval(() => {
    sweepExpiredSupabaseStorage().then((res) => {
      if (res.deletedFiles > 0) {
        console.log(`[supabase-storage] auto-deleted ${res.deletedFiles} expired file(s) across ${res.deletedFolders} folder(s).`);
      }
    }).catch(() => {});
  }, 90_000);
  if (typeof periodicSweep.unref === 'function') periodicSweep.unref();

  // Manual sweep endpoint (useful for checking cleanup anytime)
  app.post('/api/storage/sweep', async (_req: Request, res: Response) => {
    const out = await sweepExpiredSupabaseStorage();
    res.json({ ok: true, ...out });
  });

  // Quick status endpoint for UI badges
  app.get('/api/storage/status', async (_req: Request, res: Response) => {
    const maxBytes = getMaxStorageBytes();
    const chunkBytes = getChunkBytes();
    if (!isConfigured()) {
      res.json({
        ok: true,
        configured: false,
        defaultMode: 'p2p',
        maxBytes,
        usedBytes: 0,
        freeBytes: 0,
        chunkBytes,
      });
      return;
    }
    try {
      const usedBytes = await getBucketUsageBytes();
      const freeBytes = Math.max(0, maxBytes - usedBytes);
      res.json({
        ok: true,
        configured: true,
        defaultMode: freeBytes > 0 ? 'supabase' : 'p2p',
        bucket: getSbBucket(),
        maxBytes,
        usedBytes,
        freeBytes,
        chunkBytes,
      });
    } catch (err) {
      res.json({
        ok: true,
        configured: true,
        defaultMode: 'p2p',
        error: err instanceof Error ? err.message : String(err),
        maxBytes,
        usedBytes: 0,
        freeBytes: 0,
        chunkBytes,
      });
    }
  });

  // Check Supabase first -> if full or unconfigured, check Google Drive (15 GB free) -> else P2P!
  app.post('/api/storage/preflight', async (req: Request, res: Response) => {
    const sizeBytes = Math.max(0, Number(req.body?.sizeBytes) || 0);
    const maxBytes = getMaxStorageBytes();
    const chunkBytes = getChunkBytes();
    let sbReason = 'not_configured';
    let sbUsed = 0;
    let sbFree = 0;

    if (isConfigured()) {
      try {
        sbUsed = await getBucketUsageBytes();
        sbFree = Math.max(0, maxBytes - sbUsed);
        if (sizeBytes > 0 && sizeBytes <= sbFree) {
          const chunkCount = Math.max(1, Math.ceil(sizeBytes / chunkBytes));
          res.json({
            ok: true,
            mode: 'supabase',
            usedBytes: sbUsed,
            freeBytes: sbFree,
            maxBytes,
            chunkBytes,
            chunkCount,
          });
          return;
        }
        sbReason = sizeBytes > sbFree ? 'quota_full' : 'invalid_size';
      } catch {
        sbReason = 'storage_unreachable';
      }
    }

    // Fallback #1: Google Drive (15 GB free, NO Visa!)
    if (isGDriveConfigured() && sizeBytes > 0) {
      try {
        const gq = await getGDriveQuota();
        const gdFree = Math.max(0, gq.free - 100_000_000);
        if (sizeBytes <= gdFree) {
          res.json({
            ok: true,
            mode: 'gdrive',
            reason: sbReason,
            usedBytes: gq.usage,
            freeBytes: gq.free,
            maxBytes: gq.limit,
          });
          return;
        }
      } catch {
        // Fall through to P2P
      }
    }

    // Fallback #2: Direct WebRTC P2P
    res.json({
      ok: true,
      mode: 'p2p',
      reason: sbReason,
      usedBytes: sbUsed,
      freeBytes: sbFree,
      maxBytes,
    });
  });

  // Fast reuse: link a share directly to an existing shared canonical bundle (0 KB re-upload!)
  app.post('/api/share/:id/cloud-link', (req: Request, res: Response) => {
    const shareId = String(req.params.id || '').trim();
    const item = getShareForStorage(shareId);
    if (!item) {
      res.status(404).json({ ok: false, error: 'Liên kết chia sẻ đã hết hạn hoặc không tồn tại.' });
      return;
    }
    const providedToken = String(req.body?.ownerToken || '');
    const isOwner = Boolean(providedToken && providedToken === item.ownerToken);
    if (!isOwner && !item.allowEdit) {
      res.status(403).json({ ok: false, error: 'Chủ đề đã khoá quyền gắn bộ test trên link này.' });
      return;
    }
    const bundleId = sanitizeBundleId(req.body?.bundleId);
    if (!bundleId || !isConfigured()) {
      res.json({ ok: true, reused: false });
      return;
    }
    const existing = getCanonicalBundle(bundleId);
    if (!existing || existing.storageMode !== 'supabase' || !existing.externalKeys.length) {
      res.json({ ok: true, reused: false });
      return;
    }
    const attached = linkShareToCanonicalBundle(shareId, bundleId);
    if (!attached) {
      res.json({ ok: true, reused: false });
      return;
    }
    res.json({
      ok: true,
      reused: true,
      mode: 'supabase',
      shareId,
      bundleId,
      problemCode: attached.problemCode,
      filename: attached.filename,
      sizeBytes: attached.sizeBytes,
      chunkCount: existing.externalKeys.length,
      expiresAt: item.expiresAt,
    });
  });

  // Issue chunked direct signed PUT URLs on Supabase (or gracefully return `{ mode: 'p2p' }` when full!)
  app.post('/api/share/:id/cloud-upload', async (req: Request, res: Response) => {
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

    const sizeBytes = Math.max(1, Number(req.body?.sizeBytes) || 0);
    const problemCode = String(req.body?.problemCode || 'TESTS').trim().replace(/[^A-Za-z0-9_-]/g, '').slice(0, 40) || 'TESTS';
    const filename = String(req.body?.filename || `${problemCode}_tests.zip`).replace(/[^A-Za-z0-9._-]/g, '_').slice(0, 96);
    const bundleId = sanitizeBundleId(req.body?.bundleId) || `${problemCode}-${shareId}`;

    if (!isConfigured()) {
      res.json({ ok: true, mode: 'p2p', reason: 'not_configured' });
      return;
    }

    const maxBytes = getMaxStorageBytes();
    const chunkBytes = getChunkBytes();
    try {
      const existing = getCanonicalBundle(bundleId);
      const existingBytes = existing && existing.storageMode === 'supabase' ? existing.sizeBytes : 0;
      let usedBytes = await getBucketUsageBytes();
      // If bucket is >75% full, proactively sweep expired files before checking quota!
      if (usedBytes > maxBytes * 0.75) {
        const swept = await sweepExpiredSupabaseStorage();
        if (swept.deletedFiles > 0) usedBytes = await getBucketUsageBytes();
      }
      const freeBytes = Math.max(0, maxBytes - Math.max(0, usedBytes - existingBytes));
      if (sizeBytes > freeBytes) {
        res.json({ ok: true, mode: 'p2p', reason: 'quota_full', usedBytes, freeBytes, maxBytes });
        return;
      }

      const chunkCount = Math.max(1, Math.ceil(sizeBytes / chunkBytes));
      const objectPaths: string[] = [];
      const uploadUrls: string[] = [];
      for (let i = 0; i < chunkCount; i++) {
        // Store under shared canonical `bundles/<bundleId>/...` so multiple share links reuse 1 cloud copy!
        const objPath = chunkCount === 1
          ? `${BUNDLES_PREFIX}/${bundleId}/${filename}`
          : `${BUNDLES_PREFIX}/${bundleId}/part-${String(i).padStart(3, '0')}.bin`;
        objectPaths.push(objPath);
        uploadUrls.push(await createSignedUploadUrl(objPath));
      }

      attachExternalTestBundle(shareId, {
        bundleId,
        problemCode,
        filename,
        sizeBytes,
        externalKeys: objectPaths,
        storageMode: 'supabase',
      });

      res.json({
        ok: true,
        mode: 'supabase',
        shareId,
        bundleId,
        problemCode,
        filename,
        sizeBytes,
        chunkBytes,
        chunkCount,
        uploadUrls,
        expiresAt: item.expiresAt,
      });
    } catch (err) {
      res.json({
        ok: true,
        mode: 'p2p',
        reason: 'storage_error',
        detail: err instanceof Error ? err.message : String(err),
      });
    }
  });

  // Issue signed GET URLs for downloading the attached Supabase chunks (auto-deletes if expired!)
  app.get('/api/share/:id/cloud-download', async (req: Request, res: Response) => {
    res.setHeader('X-Robots-Tag', 'noindex, nofollow');
    const shareId = String(req.params.id || '').trim();
    const bundle = getAttachedTestBundle(shareId);
    if (!bundle) {
      purgeShareById(shareId);
      res.status(404).json({ ok: false, error: 'Bộ test đám mây đã tự động xóa do link chia sẻ hết hạn.' });
      return;
    }
    const keys = Array.isArray(bundle.externalKeys) && bundle.externalKeys.length
      ? bundle.externalKeys
      : (bundle.externalKey ? [bundle.externalKey] : []);
    if (!isConfigured() || !keys.length) {
      res.status(404).json({ ok: false, error: 'Không tìm thấy file test trên Supabase Storage.' });
      return;
    }
    try {
      const ttlSec = Math.max(60, Math.floor((bundle.expiresAt - Date.now()) / 1000));
      const urls = await Promise.all(keys.map((k) => createSignedDownloadUrl(k, ttlSec)));
      res.json({
        ok: true,
        mode: 'supabase',
        shareId,
        bundleId: bundle.bundleId || '',
        problemCode: bundle.problemCode,
        filename: bundle.filename,
        sizeBytes: bundle.sizeBytes,
        chunkCount: urls.length,
        urls,
        expiresAt: bundle.expiresAt,
      });
    } catch (err) {
      res.status(502).json({
        ok: false,
        error: err instanceof Error ? err.message : 'Không tạo được link tải tạm từ Supabase.',
      });
    }
  });
}
