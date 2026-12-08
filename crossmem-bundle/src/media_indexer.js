import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { discoverSourceLocations, isPathExcluded } from './config.js';
import { registerMedia } from './media.js';
import { describeMediaBatchWithProvider, describeMediaWithProvider, hasVisionQuotaReserve, MAX_MULTIMODAL_BYTES } from './providers.js';

const SUPPORTED_SCAN_EXTS = new Set([
  '.png', '.jpg', '.jpeg', '.webp', '.gif',
  '.pdf',
  '.mp3', '.wav', '.m4a', '.ogg', '.flac',
  '.md', '.txt', '.csv', '.json', '.yaml', '.yml',
  '.docx',
]);

const MAX_SCAN_FILE_BYTES = 100 * 1024 * 1024; // Avoid hashing huge >100MB binaries during passive scan

function findLatestNumberedSqlite(dir, pattern) {
  if (!dir || !fs.existsSync(dir)) return '';
  let bestNum = -1;
  let bestPath = '';
  try {
    for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
      if (!ent.isFile()) continue;
      const m = ent.name.match(pattern);
      if (!m) continue;
      const n = Number(m[1]);
      if (n > bestNum) {
        bestNum = n;
        bestPath = path.join(dir, ent.name);
      }
    }
  } catch {}
  return bestPath;
}

function normPathKey(p) {
  const abs = path.resolve(String(p || ''));
  return process.platform === 'win32' ? abs.toLowerCase() : abs;
}

export function parseSinceToMs(raw) {
  const s = String(raw || '').trim();
  if (!s) return 0;
  const rel = s.match(/^(\d+)\s*([hdwm])$/i);
  if (rel) {
    const n = Number(rel[1]);
    const unit = rel[2].toLowerCase();
    const mult = unit === 'h' ? 3600_000
      : unit === 'd' ? 86400_000
      : unit === 'w' ? 7 * 86400_000
      : 30 * 86400_000;
    return Date.now() - n * mult;
  }
  const parsed = Date.parse(s);
  return Number.isFinite(parsed) ? parsed : 0;
}

export function getMediaStats(db) {
  const byStatus = {};
  const byKind = {};
  let total = 0;
  try {
    for (const r of db.prepare('SELECT status, COUNT(*) AS c FROM media_index GROUP BY status').all()) {
      byStatus[r.status] = Number(r.c);
      total += Number(r.c);
    }
    for (const r of db.prepare('SELECT kind, COUNT(*) AS c FROM media_index GROUP BY kind').all()) {
      byKind[r.kind] = Number(r.c);
    }
  } catch {}
  return {
    total,
    pending: Number(byStatus.pending || 0),
    indexedText: Number(byStatus.indexed_text || 0),
    indexedVision: Number(byStatus.indexed_vision || 0),
    byStatus,
    byKind,
  };
}

function loadSessionMetaMap(db) {
  const map = new Map();
  try {
    const rows = db.prepare('SELECT session_uid, project_key, cwd FROM sessions').all();
    for (const r of rows) {
      map.set(r.session_uid, { projectKey: r.project_key || '', cwd: r.cwd || '' });
    }
  } catch {}
  return map;
}

function loadExistingMediaMap(db) {
  const byPath = new Map();
  const byAnchor = new Set();
  try {
    const rows = db.prepare('SELECT file_path, file_size, source_anchors_json FROM media_index').all();
    for (const r of rows) {
      const key = normPathKey(r.file_path);
      const anchorKeys = new Set();
      try {
        for (const a of JSON.parse(r.source_anchors_json || '[]')) {
          const ak = JSON.stringify(a);
          anchorKeys.add(ak);
          if (a?.sessionUid && a?.fileName) {
            byAnchor.add(`${a.sessionUid}::${String(a.fileName).toLowerCase()}::${Number(r.file_size || 0)}`);
          }
        }
      } catch {}
      byPath.set(key, { size: Number(r.file_size || 0), anchorKeys });
    }
  } catch {}
  return { byPath, byAnchor };
}

function collectAgyMediaCandidates(brainDir, sessionMeta, opts = {}) {
  const out = [];
  if (!brainDir || !fs.existsSync(brainDir)) return out;
  let dirs;
  try {
    dirs = fs.readdirSync(brainDir, { withFileTypes: true });
  } catch {
    return out;
  }

  const subFolders = ['.user_uploaded'];
  if (opts.includeBrowserEvidence) subFolders.push('browser_evidence');

  for (const ent of dirs) {
    if (!ent.isDirectory()) continue;
    const convId = ent.name;
    const convDir = path.join(brainDir, convId);
    const sessionUid = `agy:${convId}`;
    const meta = sessionMeta.get(sessionUid) || { projectKey: '', cwd: '' };

    for (const sub of subFolders) {
      const target = path.join(convDir, sub);
      if (!fs.existsSync(target)) continue;
      walkMediaDir(target, (filePath) => {
        out.push({
          source: 'agy',
          sessionUid,
          projectKey: meta.projectKey,
          filePath,
        });
      }, 3);
    }

    // Optional top-level user-facing markdown artifacts in brain/<uuid>/*.md (0 API calls offline TOC!)
    if (opts.includeAgyArtifacts) {
      try {
        for (const f of fs.readdirSync(convDir, { withFileTypes: true })) {
          if (!f.isFile()) continue;
          const ext = path.extname(f.name).toLowerCase();
          if (ext === '.md' || ext === '.pdf') {
            out.push({
              source: 'agy',
              sessionUid,
              projectKey: meta.projectKey,
              filePath: path.join(convDir, f.name),
            });
          }
        }
      } catch {}
    }
  }
  return out;
}

function collectCodexMediaCandidates(codexHome, sessionMeta) {
  const out = [];
  if (!codexHome || !fs.existsSync(codexHome)) return out;
  const histPath = findLatestNumberedSqlite(codexHome, /^thread_history_(\d+)\.sqlite$/i);
  if (!histPath) return out;

  let hDb = null;
  try {
    hDb = new DatabaseSync(histPath, { readOnly: true });
    const rows = hDb.prepare(`
      SELECT thread_id, rollout_ordinal, item_type, item_json
      FROM thread_items
      WHERE item_type IN ('imageView', 'userMessage')
      ORDER BY thread_id ASC, rollout_ordinal ASC
    `).all();

    for (const r of rows) {
      const threadId = String(r.thread_id || '').trim();
      if (!threadId) continue;
      const sessionUid = `codex:${threadId}`;
      const meta = sessionMeta.get(sessionUid) || { projectKey: '', cwd: '' };

      if (r.item_type === 'imageView') {
        let obj;
        try { obj = JSON.parse(r.item_json || '{}'); } catch { continue; }
        const raw = typeof obj.path === 'string' ? obj.path.trim() : '';
        if (!raw) continue;
        const resolved = path.isAbsolute(raw) ? raw : (meta.cwd ? path.resolve(meta.cwd, raw) : '');
        if (!resolved) continue;
        out.push({
          source: 'codex',
          sessionUid,
          projectKey: meta.projectKey,
          filePath: resolved,
        });
      } else if (r.item_type === 'userMessage' && typeof r.item_json === 'string' && r.item_json.includes('local')) {
        let obj;
        try { obj = JSON.parse(r.item_json); } catch { continue; }
        const content = Array.isArray(obj.content) ? obj.content : [];
        for (const part of content) {
          if (!part || typeof part !== 'object') continue;
          const t = String(part.type || '').toLowerCase();
          if (t === 'localimage' || t === 'local_image') {
            const raw = String(part.path || part.file_path || '').trim();
            if (!raw) continue;
            const resolved = path.isAbsolute(raw) ? raw : (meta.cwd ? path.resolve(meta.cwd, raw) : '');
            if (resolved) {
              out.push({
                source: 'codex',
                sessionUid,
                projectKey: meta.projectKey,
                filePath: resolved,
              });
            }
          }
        }
      }
    }
  } catch {
    // Non-fatal: DB may be missing table on older Codex versions
  } finally {
    try { hDb?.close(); } catch {}
  }
  return out;
}

function walkMediaDir(dir, onFile, maxDepth = 3, depth = 0) {
  if (depth > maxDepth) return;
  let entries;
  try {
    entries = fs.readdirSync(dir, { withFileTypes: true });
  } catch {
    return;
  }
  for (const ent of entries) {
    if (ent.name === '.git' || ent.name === 'node_modules' || ent.name === '.system_generated') continue;
    const full = path.join(dir, ent.name);
    if (ent.isDirectory()) {
      walkMediaDir(full, onFile, maxDepth, depth + 1);
    } else if (ent.isFile()) {
      const ext = path.extname(ent.name).toLowerCase();
      if (SUPPORTED_SCAN_EXTS.has(ext)) onFile(full);
    }
  }
}

/**
 * Passive, read-only, ZERO-API-CALL discovery of screenshots, PDFs, audio & docs across:
 * - AntiGravity `brain/<uuid>/.user_uploaded/` (plus optional top-level artifacts)
 * - Codex Desktop `thread_history_*.sqlite` (`imageView` & `localImage`)
 * - Optional explicit `extraDirs`
 *
 * Registers SHA-256 anchors immediately so filenames & `file://` URIs are searchable right away.
 * Text/Markdown files get instant free offline L0+L1; binary media stay `status='pending'`
 * until the user opts into `enrichPendingMedia()`.
 */
export function scanMediaSources(db, cfg, opts = {}) {
  const t0 = Date.now();
  const locs = discoverSourceLocations(cfg);
  const allowedSources = new Set(
    Array.isArray(opts.sources) && opts.sources.length
      ? opts.sources.map((s) => String(s).toLowerCase())
      : (cfg?.enabledSources || ['agy', 'codex', 'claude'])
  );
  const force = Boolean(opts.force);
  const maxFiles = Math.max(1, Math.min(20_000, Number(opts.maxFiles || 5000)));
  const sessionMeta = loadSessionMetaMap(db);
  const existing = loadExistingMediaMap(db);

  const candidates = [];
  if (allowedSources.has('agy') && locs.agy.exists) {
    candidates.push(...collectAgyMediaCandidates(locs.agy.brainDir, sessionMeta, opts));
  }
  if (allowedSources.has('codex') && locs.codex.home) {
    candidates.push(...collectCodexMediaCandidates(locs.codex.home, sessionMeta));
  }
  if (Array.isArray(opts.extraDirs)) {
    for (const d of opts.extraDirs) {
      if (!d || !fs.existsSync(d)) continue;
      walkMediaDir(path.resolve(d), (filePath) => {
        candidates.push({
          source: 'extra',
          sessionUid: opts.sessionUid || '',
          projectKey: opts.projectKey || '',
          filePath,
        });
      }, 4);
    }
  }

  const bySource = {
    agy: { seen: 0, registered: 0, alreadyIndexed: 0, missingOnDisk: 0 },
    codex: { seen: 0, registered: 0, alreadyIndexed: 0, missingOnDisk: 0 },
    extra: { seen: 0, registered: 0, alreadyIndexed: 0, missingOnDisk: 0 },
  };
  let scanned = 0;
  let registered = 0;
  let alreadyIndexed = 0;
  let missingOnDisk = 0;
  let skippedExcluded = 0;
  let skippedTooLarge = 0;
  let skippedUnsupported = 0;
  let errors = 0;

  const dedupBatch = new Set();

  for (const cand of candidates) {
    if (scanned >= maxFiles) break;
    const bucket = bySource[cand.source] || bySource.extra;
    const rawPath = cand.filePath;
    if (!rawPath) continue;

    const ext = path.extname(rawPath).toLowerCase();
    if (!SUPPORTED_SCAN_EXTS.has(ext)) {
      skippedUnsupported++;
      continue;
    }

    const batchKey = `${normPathKey(rawPath)}::${cand.sessionUid}`;
    if (dedupBatch.has(batchKey)) continue;
    dedupBatch.add(batchKey);

    if (isPathExcluded(rawPath, cfg)) {
      skippedExcluded++;
      continue;
    }

    scanned++;
    bucket.seen++;

    let stat;
    try {
      stat = fs.statSync(rawPath);
    } catch {
      missingOnDisk++;
      bucket.missingOnDisk++;
      continue;
    }
    if (!stat.isFile()) {
      missingOnDisk++;
      bucket.missingOnDisk++;
      continue;
    }
    if (stat.size === 0 || stat.size > MAX_SCAN_FILE_BYTES) {
      skippedTooLarge++;
      continue;
    }

    const fileName = path.basename(rawPath);
    const anchor = cand.sessionUid ? { source: cand.source, sessionUid: cand.sessionUid, fileName } : null;
    const anchorKey = anchor ? JSON.stringify(anchor) : '';
    const sessionFileSig = cand.sessionUid ? `${cand.sessionUid}::${fileName.toLowerCase()}::${stat.size}` : '';
    const pKey = normPathKey(rawPath);
    const prev = existing.byPath.get(pKey);

    if (
      !force && (
        (sessionFileSig && existing.byAnchor.has(sessionFileSig)) ||
        (prev && prev.size === stat.size && (!anchorKey || prev.anchorKeys.has(anchorKey)))
      )
    ) {
      alreadyIndexed++;
      bucket.alreadyIndexed++;
      continue;
    }

    try {
      const res = registerMedia(db, {
        filePath: rawPath,
        projectKey: cand.projectKey,
        sourceAnchor: anchor,
      });
      if (res.ok) {
        registered++;
        bucket.registered++;
        const nextSet = prev ? prev.anchorKeys : new Set();
        if (anchorKey) nextSet.add(anchorKey);
        existing.byPath.set(pKey, { size: stat.size, anchorKeys: nextSet });
        if (sessionFileSig) existing.byAnchor.add(sessionFileSig);
      } else {
        errors++;
      }
    } catch {
      errors++;
    }
  }

  return {
    ok: true,
    apiCallsMade: 0,
    elapsedMs: Date.now() - t0,
    totalCandidates: candidates.length,
    scanned,
    registered,
    alreadyIndexed,
    missingOnDisk,
    skippedExcluded,
    skippedTooLarge,
    skippedUnsupported,
    errors,
    bySource,
    stats: getMediaStats(db),
  };
}

/**
 * Automatic parallel batched multimodal enrichment (invisible to end users!).
 * Groups pending images/PDFs/audio into batches of up to `batchSize` (default: 6)
 * and runs up to `concurrency` (default: 2) batches in parallel.
 * Every described file is immediately persisted in `media_index` by SHA-256 forever.
 * Mutates matching input `rows` in place so callers immediately have `l0_summary`.
 */
export async function enrichMediaItemsParallel(db, cfg, rows = [], opts = {}) {
  const mode = String(cfg?.chronicle?.provider || 'off');
  const out = { enriched: 0, failed: 0, requestsMade: 0, enrichedShas: [], items: [], errors: [], stopReason: '' };
  if (mode !== 'byok-gemini' && mode !== 'openrouter' && mode !== 'openai-compat' && mode !== 'ollama') {
    out.stopReason = 'provider_off';
    return out;
  }
  const minReserveRpd = Number(opts.minReserveRpd || 0);
  if (mode === 'byok-gemini' && minReserveRpd > 0 && !hasVisionQuotaReserve(cfg, minReserveRpd, opts.providersOverride)) {
    out.stopReason = 'reserve_protected';
    return out;
  }

  const limit = Math.max(0, Math.min(48, Number(opts.limit ?? 24)));
  if (limit === 0) return out;
  const eligible = [];
  for (const r of Array.isArray(rows) ? rows : []) {
    if (eligible.length >= limit) break;
    if (!r || r.status !== 'pending' || (r.l0_summary && String(r.l0_summary).trim())) continue;
    if ((mode === 'openai-compat' || mode === 'openrouter' || mode === 'ollama') && r.kind !== 'image') continue;
    if (!['image', 'pdf', 'audio'].includes(String(r.kind || ''))) continue;
    try {
      const st = fs.statSync(r.file_path);
      if (!st.isFile() || st.size <= 0 || st.size > MAX_MULTIMODAL_BYTES) continue;
    } catch { continue; }
    eligible.push(r);
  }
  if (!eligible.length) return out;

  const batchSize = mode === 'byok-gemini' ? Math.max(1, Math.min(8, Number(opts.batchSize ?? 6))) : 1;
  const concurrency = Math.max(1, Math.min(3, Number(opts.concurrency ?? 2)));
  const batches = [];
  for (let i = 0; i < eligible.length; i += batchSize) {
    batches.push(eligible.slice(i, i + batchSize));
  }

  let nextIdx = 0;
  let aborted = false;
  const fallbackProjectKey = String(opts.projectKey || '');

  const runBatch = async (group) => {
    if (aborted) return;
    if (group.length === 1 || mode !== 'byok-gemini') {
      const row = group[0];
      const desc = await describeMediaWithProvider(cfg, {
        filePath: row.file_path,
        kind: row.kind,
        mime: row.mime,
        lang: opts.lang || '',
        fetchImpl: opts.fetchImpl,
        providersOverride: opts.providersOverride,
        timeoutMs: opts.timeoutMs || 28_000,
        model: opts.model,
      });
      out.requestsMade++;
      if (desc.ok) {
        registerMedia(db, {
          filePath: row.file_path,
          projectKey: row.project_key || fallbackProjectKey,
          l0Summary: desc.l0Summary,
          l1Structure: desc.l1Structure,
          providerUsed: desc.providerUsed,
        });
        row.l0_summary = desc.l0Summary;
        row.l1_structure_json = JSON.stringify(desc.l1Structure || {});
        row.status = 'indexed_vision';
        row.provider_used = desc.providerUsed;
        out.enriched++;
        out.enrichedShas.push(String(row.sha256 || '').slice(0, 12));
        out.items.push({ shaPrefix: String(row.sha256 || '').slice(0, 12), kind: row.kind, fileName: row.file_name, status: 'indexed_vision', l0Summary: desc.l0Summary });
      } else {
        out.failed++;
        out.errors.push({ fileName: row.file_name, code: desc.code, error: desc.error });
        out.items.push({ shaPrefix: String(row.sha256 || '').slice(0, 12), kind: row.kind, fileName: row.file_name, status: 'error', code: desc.code, error: desc.error });
        if (desc.code === 'QUOTA_EXHAUSTED' || desc.code === 'RATE_LIMITED' || desc.code === 'AUTH_ERROR' || desc.code === 'PROVIDER_OFF') {
          aborted = true;
          out.stopReason = out.stopReason || desc.code;
        }
      }
      return;
    }

    const batchRes = await describeMediaBatchWithProvider(cfg, group.map((r) => ({
      sha256: r.sha256,
      filePath: r.file_path,
      kind: r.kind,
      mime: r.mime,
    })), {
      lang: opts.lang || '',
      batchSize,
      fetchImpl: opts.fetchImpl,
      providersOverride: opts.providersOverride,
      timeoutMs: opts.timeoutMs || 38_000,
      model: opts.model,
    });
    out.requestsMade += Math.max(1, Number(batchRes.requestsMade || 1));
    if (batchRes.ok && Array.isArray(batchRes.results)) {
      const bySha = new Map(batchRes.results.map((x) => [x.sha256, x]));
      for (const row of group) {
        const hit = bySha.get(row.sha256);
        if (hit && hit.l0Summary) {
          registerMedia(db, {
            filePath: row.file_path,
            projectKey: row.project_key || fallbackProjectKey,
            l0Summary: hit.l0Summary,
            l1Structure: hit.l1Structure,
            providerUsed: hit.providerUsed,
          });
          row.l0_summary = hit.l0Summary;
          row.l1_structure_json = JSON.stringify(hit.l1Structure || {});
          row.status = 'indexed_vision';
          row.provider_used = hit.providerUsed;
          out.enriched++;
          out.enrichedShas.push(String(row.sha256 || '').slice(0, 12));
          out.items.push({ shaPrefix: String(row.sha256 || '').slice(0, 12), kind: row.kind, fileName: row.file_name, status: 'indexed_vision', l0Summary: hit.l0Summary });
        } else {
          out.failed++;
          out.errors.push({ fileName: row.file_name, code: 'BATCH_ITEM_MISSING', error: 'Model omitted item from batch' });
        }
      }
    } else {
      out.failed += group.length;
      out.errors.push({ fileName: group.map((g) => g.file_name).join(', '), code: batchRes.code, error: batchRes.error });
      if (batchRes.code === 'QUOTA_EXHAUSTED' || batchRes.code === 'RATE_LIMITED' || batchRes.code === 'AUTH_ERROR') {
        aborted = true;
        out.stopReason = out.stopReason || batchRes.code;
      }
    }
  };

  const workers = Array.from({ length: Math.min(concurrency, batches.length) }, async () => {
    while (!aborted) {
      const idx = nextIdx++;
      if (idx >= batches.length) break;
      await runBatch(batches[idx]);
    }
  });
  await Promise.all(workers);
  return out;
}

/**
 * Batched multimodal enrichment for `status = 'pending'` items in `media_index`.
 * Automatically groups up to 6 files per API call and executes batches in parallel.
 */
export async function enrichPendingMedia(db, cfg, opts = {}) {
  const t0 = Date.now();
  const limit = Math.max(1, Math.min(50, Number(opts.limit ?? 10)));
  const kinds = Array.isArray(opts.kinds) && opts.kinds.length
    ? opts.kinds.map((k) => String(k).toLowerCase())
    : ['image', 'pdf', 'audio'];
  const sinceMs = parseSinceToMs(opts.onlySince || opts.since || '');
  const dryRun = Boolean(opts.dryRun);
  const mode = String(cfg?.chronicle?.provider || 'off');

  const placeholders = kinds.map(() => '?').join(', ');
  const where = [`status = 'pending'`, `kind IN (${placeholders})`];
  const args = [...kinds];

  if (opts.projectKey || opts.workspace) {
    const raw = String(opts.projectKey || opts.workspace).trim();
    const row = db.prepare('SELECT project_key FROM projects WHERE project_key = ? OR LOWER(label) = LOWER(?) LIMIT 1').get(raw, raw);
    where.push('project_key = ?');
    args.push(row ? row.project_key : raw);
  }

  const allPending = db.prepare(`
    SELECT sha256, kind, mime, file_name, file_path, file_size, status, l0_summary, project_key, updated_at
    FROM media_index
    WHERE ${where.join(' AND ')}
    ORDER BY updated_at DESC
    LIMIT 500
  `).all(...args);

  if (!dryRun && mode === 'off') {
    return {
      ok: false,
      skipped: 'provider_off',
      pendingMatching: allPending.length,
      error: 'Chronicle provider is "off". Enable byok-gemini (or openai-compat for images) before enriching binary media.',
      elapsedMs: Date.now() - t0,
    };
  }

  const eligible = [];
  let skippedMissing = 0;
  let skippedTooLarge = 0;
  let skippedOlderThanSince = 0;

  for (const row of allPending) {
    let st;
    try { st = fs.statSync(row.file_path); } catch {
      skippedMissing++;
      continue;
    }
    if (!st.isFile()) { skippedMissing++; continue; }
    if (st.size > MAX_MULTIMODAL_BYTES) { skippedTooLarge++; continue; }
    if (sinceMs > 0 && st.mtimeMs < sinceMs) { skippedOlderThanSince++; continue; }
    eligible.push({ ...row, mtimeMs: st.mtimeMs, realSize: st.size });
    if (eligible.length >= limit) break;
  }

  if (dryRun) {
    return {
      ok: true,
      dryRun: true,
      elapsedMs: Date.now() - t0,
      wouldProcess: eligible.length,
      totalPendingMatching: allPending.length,
      skippedMissing,
      skippedTooLarge,
      skippedOlderThanSince,
      items: eligible.map((e) => ({
        shaPrefix: e.sha256.slice(0, 12),
        kind: e.kind,
        fileName: e.file_name,
        fileSize: e.realSize,
        modifiedAt: new Date(e.mtimeMs).toISOString(),
      })),
    };
  }

  const run = await enrichMediaItemsParallel(db, cfg, eligible, {
    limit: eligible.length,
    batchSize: opts.batchSize ?? 6,
    concurrency: opts.concurrency ?? 2,
    lang: opts.lang || '',
    minReserveRpd: opts.minReserveRpd || 0,
    fetchImpl: opts.fetchImpl,
    providersOverride: opts.providersOverride,
    timeoutMs: opts.timeoutMs,
    model: opts.model,
  });

  const remaining = getMediaStats(db).pending;
  return {
    ok: true,
    elapsedMs: Date.now() - t0,
    processed: run.enriched + run.failed,
    enriched: run.enriched,
    failed: run.failed,
    requestsMade: run.requestsMade,
    skippedMissing,
    skippedTooLarge,
    skippedOlderThanSince,
    remainingPending: remaining,
    ...(run.stopReason ? { stopReason: run.stopReason } : {}),
    items: run.items,
  };
}
