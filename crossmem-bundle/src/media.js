import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { resolveProjectKey } from './project_key.js';
import { redactText } from './redactor.js';

const EXT_KIND_MAP = new Map([
  ['.png', ['image', 'image/png']],
  ['.jpg', ['image', 'image/jpeg']],
  ['.jpeg', ['image', 'image/jpeg']],
  ['.webp', ['image', 'image/webp']],
  ['.gif', ['image', 'image/gif']],
  ['.svg', ['image', 'image/svg+xml']],
  ['.pdf', ['pdf', 'application/pdf']],
  ['.mp3', ['audio', 'audio/mpeg']],
  ['.wav', ['audio', 'audio/wav']],
  ['.m4a', ['audio', 'audio/mp4']],
  ['.ogg', ['audio', 'audio/ogg']],
  ['.flac', ['audio', 'audio/flac']],
  ['.mp4', ['video', 'video/mp4']],
  ['.webm', ['video', 'video/webm']],
  ['.md', ['doc', 'text/markdown']],
  ['.txt', ['doc', 'text/plain']],
  ['.csv', ['doc', 'text/csv']],
  ['.json', ['doc', 'application/json']],
  ['.yaml', ['doc', 'text/yaml']],
  ['.yml', ['doc', 'text/yaml']],
  ['.docx', ['doc', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document']],
]);

const TEXT_EXTS = new Set(['.md', '.txt', '.csv', '.json', '.yaml', '.yml', '.svg', '.log']);

function detectKindMime(filePath) {
  const ext = path.extname(filePath || '').toLowerCase();
  const hit = EXT_KIND_MAP.get(ext);
  return hit ? { kind: hit[0], mime: hit[1], ext } : { kind: 'doc', mime: 'application/octet-stream', ext };
}

function hashFileSha256(filePath) {
  const hash = crypto.createHash('sha256');
  const fd = fs.openSync(filePath, 'r');
  try {
    const buf = Buffer.allocUnsafe(65536);
    let n;
    while ((n = fs.readSync(fd, buf, 0, buf.length, null)) > 0) {
      hash.update(buf.subarray(0, n));
    }
  } finally {
    fs.closeSync(fd);
  }
  return hash.digest('hex');
}

function extractMarkdownOutline(text) {
  const headings = [];
  const lines = text.split(/\r?\n/);
  for (let i = 0; i < lines.length; i++) {
    const m = lines[i].match(/^(#{1,4})\s+(.+?)\s*$/);
    if (m) {
      headings.push({ level: m[1].length, title: m[2].slice(0, 100), line: i + 1 });
      if (headings.length >= 60) break;
    }
  }
  return { totalLines: lines.length, headings };
}

/**
 * Register or update a file inside SHA-256 `media_index` with progressive disclosure:
 * - L0: compact summary (~40-400 tokens) + file link
 * - L1: outline / TOC / page ranges / audio timestamps (loaded on demand)
 * - L2: original file_path for native read_file
 */
export function registerMedia(db, params = {}) {
  const rawPath = String(params.filePath || '').trim();
  if (!rawPath) return { ok: false, error: 'filePath is required.' };
  const absPath = path.resolve(rawPath);
  if (!fs.existsSync(absPath)) {
    return { ok: false, error: `File not found: ${absPath}` };
  }
  const stat = fs.statSync(absPath);
  if (!stat.isFile()) return { ok: false, error: `Not a file: ${absPath}` };

  const sha256 = hashFileSha256(absPath);
  const { kind, mime, ext } = detectKindMime(absPath);
  const fileName = path.basename(absPath);
  const now = new Date().toISOString();

  let projectKey = '';
  if (params.workspace || params.projectKey) {
    const direct = db.prepare('SELECT project_key FROM projects WHERE project_key = ? OR LOWER(label) = LOWER(?) LIMIT 1')
      .get(params.workspace || params.projectKey, params.workspace || params.projectKey);
    projectKey = direct ? direct.project_key : resolveProjectKey(params.workspace || params.projectKey, { skipGit: true }).projectKey;
  }

  let l0 = params.l0Summary ? redactText(String(params.l0Summary).trim(), { maxLen: 1600 }) : '';
  let l1 = params.l1Structure && typeof params.l1Structure === 'object' ? params.l1Structure : null;
  let status = l0 ? (params.providerUsed ? 'indexed_vision' : 'indexed_text') : 'pending';
  let providerUsed = String(params.providerUsed || '');

  // Free offline extraction for plain-text / markdown / structured docs
  if (!l0 && TEXT_EXTS.has(ext) && stat.size <= 2 * 1024 * 1024) {
    try {
      const content = fs.readFileSync(absPath, 'utf8');
      const outline = ext === '.md' ? extractMarkdownOutline(content) : { totalLines: content.split(/\r?\n/).length };
      const preview = redactText(content.replace(/\s+/g, ' ').trim(), { maxLen: 380 });
      const headPreview = outline.headings?.length
        ? `Sections: ${outline.headings.slice(0, 6).map((h) => h.title).join(' · ')}. `
        : '';
      l0 = `${headPreview}${preview}`.trim();
      l1 = l1 || outline;
      status = 'indexed_text';
      providerUsed = 'local-text';
    } catch {}
  }

  const prev = db.prepare('SELECT l0_summary, l1_structure_json, status, provider_used, source_anchors_json FROM media_index WHERE sha256 = ?').get(sha256);
  if (!l0 && prev?.l0_summary) l0 = prev.l0_summary;
  if (!l1 && prev?.l1_structure_json) {
    try { l1 = JSON.parse(prev.l1_structure_json); } catch {}
  }
  if (status === 'pending' && prev?.status && prev.status !== 'pending') {
    status = prev.status;
    providerUsed = prev.provider_used || providerUsed;
  }

  let anchors = [];
  if (prev?.source_anchors_json) {
    try { anchors = JSON.parse(prev.source_anchors_json); } catch {}
  }
  if (params.sourceAnchor && typeof params.sourceAnchor === 'object') {
    const key = JSON.stringify(params.sourceAnchor);
    if (!anchors.some((a) => JSON.stringify(a) === key)) anchors.push(params.sourceAnchor);
  }

  db.prepare(`
    INSERT INTO media_index(
      sha256, kind, mime, file_name, file_path, file_size, l0_summary,
      l1_structure_json, status, provider_used, project_key, source_anchors_json, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(sha256) DO UPDATE SET
      file_name = excluded.file_name,
      file_path = excluded.file_path,
      file_size = excluded.file_size,
      l0_summary = CASE WHEN excluded.l0_summary != '' THEN excluded.l0_summary ELSE media_index.l0_summary END,
      l1_structure_json = CASE WHEN excluded.l1_structure_json != '{}' THEN excluded.l1_structure_json ELSE media_index.l1_structure_json END,
      status = excluded.status,
      provider_used = CASE WHEN excluded.provider_used != '' THEN excluded.provider_used ELSE media_index.provider_used END,
      project_key = CASE WHEN excluded.project_key != '' THEN excluded.project_key ELSE media_index.project_key END,
      source_anchors_json = excluded.source_anchors_json,
      updated_at = excluded.updated_at
  `).run(
    sha256, kind, mime, fileName, absPath, stat.size,
    l0, JSON.stringify(l1 || {}), status, providerUsed, projectKey, JSON.stringify(anchors), now
  );

  return {
    ok: true,
    sha256,
    kind,
    mime,
    fileName,
    filePath: absPath,
    fileSize: stat.size,
    status,
    providerUsed,
    l0Summary: l0,
    hasL1: Boolean(l1 && Object.keys(l1).length > 0),
    fileUri: pathToFileURL(absPath).href,
  };
}

export function searchMedia(db, params = {}) {
  const q = String(params.query || '').trim().toLowerCase();
  const kind = params.kind && params.kind !== 'all' ? String(params.kind).toLowerCase() : '';
  const limit = Math.max(1, Math.min(30, Number(params.limit || 10)));

  const where = [];
  const args = [];
  if (kind) { where.push('kind = ?'); args.push(kind); }
  if (params.projectKey) { where.push('project_key = ?'); args.push(params.projectKey); }
  if (q) {
    where.push('(LOWER(file_name) LIKE ? OR LOWER(l0_summary) LIKE ? OR LOWER(l1_structure_json) LIKE ?)');
    args.push(`%${q}%`, `%${q}%`, `%${q}%`);
  }
  args.push(limit);

  const sql = `
    SELECT sha256, kind, mime, file_name, file_path, file_size, l0_summary, status, provider_used, project_key, updated_at
    FROM media_index
    ${where.length ? 'WHERE ' + where.join(' AND ') : ''}
    ORDER BY updated_at DESC
    LIMIT ?
  `;
  const rows = db.prepare(sql).all(...args).map((r) => ({
    sha256: r.sha256,
    kind: r.kind,
    mime: r.mime,
    fileName: r.file_name,
    filePath: r.file_path,
    existsOnDisk: fs.existsSync(r.file_path),
    fileSize: r.file_size,
    status: r.status,
    l0Summary: r.l0_summary,
    projectKey: r.project_key,
    updatedAt: r.updated_at,
  }));
  return { ok: true, count: rows.length, items: rows };
}

export function getMediaL1(db, sha256OrPrefix) {
  const key = String(sha256OrPrefix || '').trim().toLowerCase();
  if (!key) return { ok: false, error: 'sha256 is required.' };
  const row = db.prepare('SELECT * FROM media_index WHERE sha256 = ? OR sha256 LIKE ? LIMIT 1').get(key, `${key}%`);
  if (!row) return { ok: false, error: `Media item not found: ${sha256OrPrefix}` };

  let l1 = {};
  let anchors = [];
  try { l1 = JSON.parse(row.l1_structure_json || '{}'); } catch {}
  try { anchors = JSON.parse(row.source_anchors_json || '[]'); } catch {}

  const exists = fs.existsSync(row.file_path);
  return {
    ok: true,
    sha256: row.sha256,
    kind: row.kind,
    mime: row.mime,
    fileName: row.file_name,
    filePath: row.file_path,
    fileUri: pathToFileURL(row.file_path).href,
    existsOnDisk: exists,
    fileSize: row.file_size,
    status: exists ? row.status : 'missing_file',
    providerUsed: row.provider_used,
    l0Summary: row.l0_summary,
    l1Structure: l1,
    sourceAnchors: anchors,
    updatedAt: row.updated_at,
  };
}
