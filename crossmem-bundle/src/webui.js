import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildChronicleShowcase, saveChronicleCard } from './chronicle.js';
import { compileCompactInstructions, extractSmartCompactPlan } from './compact.js';
import { getPaths, loadConfig, loadProvidersSafe, saveConfig, saveProviders } from './config.js';
import { getDatabaseStats, openDatabase } from './db.js';
import { getMediaL1, registerMedia, searchMedia } from './media.js';
import { enrichPendingMedia, getMediaStats, scanMediaSources } from './media_indexer.js';
import { indexAllSources } from './parsers/index.js';
import {
  describeMediaWithProvider,
  getCustomProviderSettings,
  getPacificDateKey,
  getProviderStatus,
  importKeysFromToolkit,
  maskApiKey,
  rerankSearchHitsWithDecisions,
  saveCustomProviderSettings,
} from './providers.js';
import { readSessionTurns, searchMemory } from './search.js';
import { configureDesktopApps, detectDesktopApps } from './setup.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const UI_HTML_PATH = path.join(__dirname, 'webui.html');
const BIN_PATH = path.resolve(__dirname, '..', 'bin', 'crossmem.js');

export const DEFAULT_WEBUI_PORT = 39229;

const MAX_BODY_BYTES = 1024 * 1024;
const SAFE_PREVIEW_MIMES = new Set([
  'image/png', 'image/jpeg', 'image/webp', 'image/gif',
  'application/pdf',
  'audio/mpeg', 'audio/wav', 'audio/mp4', 'audio/ogg', 'audio/flac',
]);

const CSP_HEADER = [
  "default-src 'self'",
  "img-src 'self' data: blob:",
  "media-src 'self'",
  "style-src 'self' 'unsafe-inline'",
  "script-src 'self' 'unsafe-inline'",
  "connect-src 'self'",
  "frame-ancestors 'none'",
  "base-uri 'none'",
].join('; ');

function isAllowedLocalOrigin(origin) {
  if (!origin) return true;
  try {
    const u = new URL(origin);
    return (u.protocol === 'http:' || u.protocol === 'https:')
      && (u.hostname === '127.0.0.1' || u.hostname === 'localhost' || u.hostname === '[::1]');
  } catch {
    return false;
  }
}

function sendJson(res, status, payload) {
  const body = JSON.stringify(payload);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
  });
  res.end(body);
}

async function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let total = 0;
    req.on('data', (chunk) => {
      total += chunk.length;
      if (total > MAX_BODY_BYTES) {
        reject(new Error('Request body too large'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      const raw = Buffer.concat(chunks).toString('utf8').trim();
      if (!raw) return resolve({});
      try { resolve(JSON.parse(raw)); }
      catch { reject(new Error('Invalid JSON payload')); }
    });
    req.on('error', reject);
  });
}

function listMaskedGeminiKeys() {
  const p = loadProvidersSafe();
  const ptDay = getPacificDateKey();
  const keys = Array.isArray(p.geminiKeys) ? p.geminiKeys : [];
  return keys.map((k, idx) => ({
    id: String(k.id || `k_${idx}`),
    label: String(k.label || `Key #${idx + 1}`),
    masked: maskApiKey(k.key),
    disabled: Boolean(k.disabled),
    rpdUsed: k.usageDay === ptDay ? Number(k.rpdUsed || 0) : 0,
    inCooldown: Boolean(k.cooldownUntil && Date.now() < k.cooldownUntil),
    lastError: k.lastError ? String(k.lastError).slice(0, 120) : '',
  }));
}

function detectToolkitSecretsCandidates() {
  const candidates = [
    path.resolve(__dirname, '..', '..', 'antigravity-features-v2', 'backups', 'byok-secrets.json'),
  ];
  return candidates.filter((p) => {
    try { return fs.existsSync(p) && fs.statSync(p).isFile(); } catch { return false; }
  });
}

/**
 * Create local-only HTTP dashboard server (`127.0.0.1`) for CrossMem.
 * Works identically for Codex Desktop, Claude Desktop, and AntiGravity users.
 * Zero external CDNs, zero raw secret exposure, strict local Origin guard.
 */
export function createWebUiServer(opts = {}) {
  const paths = getPaths();
  const dbPath = opts.dbPath || paths.dbPath;
  const ownDb = !opts.db;
  const db = opts.db || openDatabase(dbPath);
  const getCfg = () => (opts.config ? opts.config : loadConfig());
  const version = opts.version || '1.2.1';

  const server = http.createServer(async (req, res) => {
    const method = (req.method || 'GET').toUpperCase();
    const origin = req.headers.origin || '';
    if (origin && !isAllowedLocalOrigin(origin)) {
      return sendJson(res, 403, { ok: false, error: 'Forbidden cross-origin request.' });
    }
    if (origin) {
      res.setHeader('Access-Control-Allow-Origin', origin);
      res.setHeader('Vary', 'Origin');
    }
    if (method === 'OPTIONS') {
      res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
      res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
      res.writeHead(204);
      res.end();
      return;
    }

    let urlObj;
    try {
      urlObj = new URL(req.url || '/', 'http://127.0.0.1');
    } catch {
      return sendJson(res, 400, { ok: false, error: 'Invalid URL' });
    }
    const pathname = urlObj.pathname;

    try {
      // Static HTML UI
      if (method === 'GET' && (pathname === '/' || pathname === '/index.html')) {
        const html = fs.readFileSync(UI_HTML_PATH, 'utf8');
        res.writeHead(200, {
          'Content-Type': 'text/html; charset=utf-8',
          'Cache-Control': 'no-store',
          'Content-Security-Policy': CSP_HEADER,
          'X-Content-Type-Options': 'nosniff',
        });
        res.end(html);
        return;
      }

      // Health & Status (zero secrets!)
      if (method === 'GET' && pathname === '/api/status') {
        const cfg = getCfg();
        return sendJson(res, 200, {
          ok: true,
          version,
          database: getDatabaseStats(db, dbPath),
          media: getMediaStats(db),
          provider: getProviderStatus(cfg),
          customProvider: getCustomProviderSettings(cfg),
          keys: listMaskedGeminiKeys(),
          config: cfg,
          desktopApps: detectDesktopApps(cfg),
          toolkitSecretsFound: detectToolkitSecretsCandidates(),
        });
      }

      // Projects list
      if (method === 'GET' && pathname === '/api/projects') {
        const rows = db.prepare(`
          SELECT p.project_key, p.label, p.isolated, p.updated_at,
                 (SELECT COUNT(*) FROM sessions s WHERE s.project_key = p.project_key AND s.is_subagent = 0) AS session_count,
                 (SELECT COUNT(*) FROM chronicle_topics t WHERE t.project_key = p.project_key) AS card_count
          FROM projects p
          ORDER BY session_count DESC, p.updated_at DESC
          LIMIT 200
        `).all();
        return sendJson(res, 200, { ok: true, projects: rows });
      }

      // Recent sessions (for Smart Compact dropdown & browsing)
      if (method === 'GET' && pathname === '/api/sessions') {
        const q = String(urlObj.searchParams.get('q') || '').trim().toLowerCase();
        const source = String(urlObj.searchParams.get('source') || '').trim().toLowerCase();
        const includeSub = urlObj.searchParams.get('subagents') === '1';
        const limit = Math.max(1, Math.min(100, Number(urlObj.searchParams.get('limit') || 40)));
        const where = [];
        const args = [];
        if (!includeSub) where.push('s.is_subagent = 0');
        if (source && source !== 'all') { where.push('s.source = ?'); args.push(source); }
        if (q) {
          where.push('(LOWER(s.title) LIKE ? OR LOWER(s.session_uid) LIKE ? OR LOWER(COALESCE(p.label, \'\')) LIKE ?)');
          args.push(`%${q}%`, `%${q}%`, `%${q}%`);
        }
        args.push(limit);
        const rows = db.prepare(`
          SELECT s.session_uid, s.source, s.title, s.project_key, p.label AS project_label,
                 s.git_branch, s.turn_count, s.is_subagent, s.last_activity_at
          FROM sessions s
          LEFT JOIN projects p ON p.project_key = s.project_key
          ${where.length ? 'WHERE ' + where.join(' AND ') : ''}
          ORDER BY s.last_activity_at DESC
          LIMIT ?
        `).all(...args);
        return sendJson(res, 200, { ok: true, sessions: rows });
      }

      // Read session turns
      if (method === 'GET' && pathname === '/api/turns') {
        const sessionUid = String(urlObj.searchParams.get('sessionUid') || '').trim();
        const turnFrom = Number(urlObj.searchParams.get('turnFrom') || 0);
        const turnTo = urlObj.searchParams.has('turnTo')
          ? Number(urlObj.searchParams.get('turnTo'))
          : turnFrom + 19;
        const maxChars = Number(urlObj.searchParams.get('maxChars') || 24000);
        const r = readSessionTurns(db, getCfg(), { sessionUid, turnFrom, turnTo, maxChars });
        return sendJson(res, r.ok ? 200 : 404, r);
      }

      // Search (with optional gemini-decision-1 0-output-token rerank!)
      if (method === 'GET' && pathname === '/api/search') {
        const cfg = getCfg();
        const query = String(urlObj.searchParams.get('q') || '').trim();
        if (!query) return sendJson(res, 200, { ok: true, hits: [], chronicleHits: [], mediaHits: [], elapsedMs: 0 });
        const srcRaw = String(urlObj.searchParams.get('sources') || '').trim();
        const sources = srcRaw && srcRaw !== 'all' ? srcRaw.split(',').map((s) => s.trim()).filter(Boolean) : undefined;
        const scope = String(urlObj.searchParams.get('scope') || 'all');
        const workspace = String(urlObj.searchParams.get('workspace') || '').trim() || undefined;
        const since = String(urlObj.searchParams.get('since') || '').trim() || undefined;
        const includeSubagents = urlObj.searchParams.get('subagents') === '1';
        const limit = Math.max(1, Math.min(30, Number(urlObj.searchParams.get('limit') || 12)));
        const doRerank = urlObj.searchParams.get('rerank') === '1';

        const resSearch = searchMemory(db, cfg, {
          query, sources, scope, workspace, since, includeSubagents,
          limit: doRerank ? Math.max(limit, 12) : limit,
        });
        let rerankMeta = null;
        if (doRerank && resSearch.ok && resSearch.hits?.length >= 2 && cfg.chronicle?.provider === 'byok-gemini') {
          const rr = await rerankSearchHitsWithDecisions(cfg, {
            query,
            hits: resSearch.hits,
            limit,
            fetchImpl: opts.fetchImpl,
          });
          if (rr.ok) {
            resSearch.hits = rr.hits;
            rerankMeta = { applied: true, elapsedMs: rr.elapsedMs, tokensUsed: rr.tokensUsed };
          } else {
            rerankMeta = { applied: false, reason: rr.skipped || rr.error };
          }
        }
        return sendJson(res, 200, { ...resSearch, rerank: rerankMeta });
      }

      // Trigger index refresh
      if (method === 'POST' && pathname === '/api/index') {
        const body = await readJsonBody(req);
        const rep = indexAllSources(db, getCfg(), {
          force: Boolean(body.force),
          sources: Array.isArray(body.sources) ? body.sources : undefined,
          skipGit: true,
        });
        return sendJson(res, 200, rep);
      }

      // Chronicle cards & showcase
      if (method === 'GET' && pathname === '/api/chronicle') {
        const projectKey = String(urlObj.searchParams.get('projectKey') || '').trim();
        const includeClosed = urlObj.searchParams.get('archived') === '1';
        const where = [];
        const args = [];
        if (projectKey && projectKey !== 'all') { where.push('t.project_key = ?'); args.push(projectKey); }
        if (!includeClosed) {
          where.push("t.state NOT IN ('completed_archived','superseded_archived','rejected_obsolete')");
        }
        const rows = db.prepare(`
          SELECT t.*, p.label AS project_label
          FROM chronicle_topics t
          LEFT JOIN projects p ON p.project_key = t.project_key
          ${where.length ? 'WHERE ' + where.join(' AND ') : ''}
          ORDER BY t.pinned DESC, t.updated_at DESC
          LIMIT 150
        `).all(...args).map((r) => ({
          ...r,
          pinned: Boolean(r.pinned),
          layer3: (() => { try { return JSON.parse(r.layer3_json || '{}'); } catch { return {}; } })(),
          linkedFiles: (() => { try { return JSON.parse(r.linked_files_json || '[]'); } catch { return []; } })(),
          linkedMedia: (() => { try { return JSON.parse(r.linked_media_json || '[]'); } catch { return []; } })(),
        }));
        const showcase = projectKey && projectKey !== 'all'
          ? buildChronicleShowcase(db, getCfg(), { workspace: projectKey, includeArchived: includeClosed })
          : null;
        return sendJson(res, 200, { ok: true, cards: rows, showcase: showcase?.ok ? showcase : null });
      }

      if (method === 'POST' && pathname === '/api/chronicle/save') {
        const body = await readJsonBody(req);
        const r = saveChronicleCard(db, getCfg(), { ...body, actor: 'user:webui' });
        return sendJson(res, r.ok ? 200 : 400, r);
      }

      // Media list / L1 / safe binary preview / scan / enrich / single enrich
      if (method === 'GET' && pathname === '/api/media') {
        const q = String(urlObj.searchParams.get('q') || '').trim().toLowerCase();
        const kind = String(urlObj.searchParams.get('kind') || 'all').toLowerCase();
        const status = String(urlObj.searchParams.get('status') || 'all').toLowerCase();
        const limit = Math.max(1, Math.min(80, Number(urlObj.searchParams.get('limit') || 36)));
        const offset = Math.max(0, Number(urlObj.searchParams.get('offset') || 0));

        const where = [];
        const args = [];
        if (kind && kind !== 'all') { where.push('kind = ?'); args.push(kind); }
        if (status && status !== 'all') { where.push('status = ?'); args.push(status); }
        if (q) {
          where.push('(LOWER(file_name) LIKE ? OR LOWER(l0_summary) LIKE ? OR LOWER(l1_structure_json) LIKE ?)');
          args.push(`%${q}%`, `%${q}%`, `%${q}%`);
        }
        const totalMatch = Number(db.prepare(`SELECT COUNT(*) AS c FROM media_index ${where.length ? 'WHERE ' + where.join(' AND ') : ''}`).get(...args)?.c || 0);
        args.push(limit, offset);
        const items = db.prepare(`
          SELECT sha256, kind, mime, file_name, file_path, file_size, l0_summary, status, provider_used, project_key, source_anchors_json, updated_at
          FROM media_index
          ${where.length ? 'WHERE ' + where.join(' AND ') : ''}
          ORDER BY CASE WHEN status = 'indexed_vision' THEN 0 WHEN status = 'indexed_text' THEN 1 ELSE 2 END ASC, updated_at DESC
          LIMIT ? OFFSET ?
        `).all(...args).map((r) => ({
          sha256: r.sha256,
          shaPrefix: r.sha256.slice(0, 12),
          kind: r.kind,
          mime: r.mime,
          fileName: r.file_name,
          filePath: r.file_path,
          fileSize: r.file_size,
          status: r.status,
          providerUsed: r.provider_used,
          l0Summary: r.l0_summary,
          projectKey: r.project_key,
          sourceAnchors: (() => { try { return JSON.parse(r.source_anchors_json || '[]'); } catch { return []; } })(),
          existsOnDisk: fs.existsSync(r.file_path),
          previewUrl: SAFE_PREVIEW_MIMES.has(r.mime) ? `/api/media/file/${r.sha256}` : '',
          updatedAt: r.updated_at,
        }));
        return sendJson(res, 200, { ok: true, totalMatch, items, stats: getMediaStats(db) });
      }

      if (method === 'GET' && pathname.startsWith('/api/media/l1/')) {
        const sha = decodeURIComponent(pathname.slice('/api/media/l1/'.length));
        const r = getMediaL1(db, sha);
        return sendJson(res, r.ok ? 200 : 404, r);
      }

      if (method === 'GET' && pathname.startsWith('/api/media/file/')) {
        const sha = decodeURIComponent(pathname.slice('/api/media/file/'.length)).replace(/[^a-f0-9]/gi, '').toLowerCase();
        if (sha.length < 8) return sendJson(res, 400, { ok: false, error: 'Invalid hash' });
        const row = db.prepare('SELECT file_path, mime, file_name FROM media_index WHERE sha256 = ? LIMIT 1').get(sha);
        if (!row || !row.file_path || !fs.existsSync(row.file_path)) {
          return sendJson(res, 404, { ok: false, error: 'Media file not found' });
        }
        if (!SAFE_PREVIEW_MIMES.has(String(row.mime || '').toLowerCase())) {
          return sendJson(res, 415, { ok: false, error: 'Preview disabled for this file type' });
        }
        const st = fs.statSync(row.file_path);
        res.writeHead(200, {
          'Content-Type': row.mime,
          'Content-Length': st.size,
          'Cache-Control': 'private, max-age=3600',
          'X-Content-Type-Options': 'nosniff',
        });
        fs.createReadStream(row.file_path).pipe(res);
        return;
      }

      if (method === 'POST' && pathname === '/api/media/scan') {
        const body = await readJsonBody(req);
        const r = scanMediaSources(db, getCfg(), {
          sources: Array.isArray(body.sources) ? body.sources : undefined,
          force: Boolean(body.force),
        });
        return sendJson(res, 200, r);
      }

      if (method === 'POST' && pathname === '/api/media/enrich') {
        const body = await readJsonBody(req);
        const cfg = getCfg();
        if (body.sha256) {
          const item = getMediaL1(db, body.sha256);
          if (!item.ok) return sendJson(res, 404, item);
          const desc = await describeMediaWithProvider(cfg, {
            filePath: item.filePath,
            kind: item.kind,
            mime: item.mime,
            fetchImpl: opts.fetchImpl,
          });
          if (!desc.ok) return sendJson(res, 400, desc);
          const saved = registerMedia(db, {
            filePath: item.filePath,
            l0Summary: desc.l0Summary,
            l1Structure: desc.l1Structure,
            providerUsed: desc.providerUsed,
          });
          return sendJson(res, 200, { ok: true, item: saved, l1Structure: desc.l1Structure });
        }
        const r = await enrichPendingMedia(db, cfg, {
          limit: Number(body.limit || 5),
          onlySince: body.onlySince || '',
          kinds: Array.isArray(body.kinds) ? body.kinds : undefined,
          dryRun: Boolean(body.dryRun),
          fetchImpl: opts.fetchImpl,
        });
        return sendJson(res, r.ok ? 200 : 400, r);
      }

      if (method === 'POST' && pathname === '/api/media/update-l0') {
        const body = await readJsonBody(req);
        const item = getMediaL1(db, body.sha256);
        if (!item.ok) return sendJson(res, 404, item);
        const saved = registerMedia(db, {
          filePath: item.filePath,
          l0Summary: String(body.l0Summary || '').trim(),
          l1Structure: body.l1Structure || item.l1Structure,
          providerUsed: 'user-edited',
        });
        return sendJson(res, 200, saved);
      }

      // Smart Compact: extract semantic LLM theses + auto-describe media L0 + links!
      if (method === 'POST' && pathname === '/api/compact/plan') {
        const body = await readJsonBody(req);
        const cfg = getCfg();
        const plan = await extractSmartCompactPlan(db, cfg, {
          sessionUid: body.sessionUid,
          workspace: body.workspace,
          fullSession: Boolean(body.fullSession),
          autoDescribeMedia: body.autoDescribeMedia !== false,
          mediaEnrichLimit: body.mediaEnrichLimit !== undefined ? Number(body.mediaEnrichLimit) : 6,
          useDecisionTriage: body.useDecisionTriage !== false,
          fetchImpl: opts.fetchImpl,
        });
        if (plan.ok && Array.isArray(plan.mediaItems)) {
          plan.mediaItems = plan.mediaItems.map((m) => ({
            ...m,
            previewUrl: SAFE_PREVIEW_MIMES.has(m.mime) ? `/api/media/file/${m.sha256}` : '',
          }));
        }
        return sendJson(res, plan.ok ? 200 : 400, plan);
      }

      if (method === 'POST' && pathname === '/api/compact/compile') {
        const body = await readJsonBody(req);
        if (!body.plan || typeof body.plan !== 'object') {
          return sendJson(res, 400, { ok: false, error: 'plan object is required' });
        }
        const compiled = compileCompactInstructions(body.plan, body.overrides || {});
        return sendJson(res, 200, { ok: true, ...compiled });
      }

      // Settings & Provider Keys (NEVER return raw key strings!)
      if (method === 'POST' && pathname === '/api/config') {
        const body = await readJsonBody(req);
        const current = loadConfig();
        const patch = {};
        if (Array.isArray(body.enabledSources)) {
          patch.enabledSources = body.enabledSources.filter((s) => ['agy', 'codex', 'claude'].includes(s));
        }
        if (typeof body.strictWorkspace === 'boolean') patch.strictWorkspace = body.strictWorkspace;
        if (['compact', 'balanced', 'deep'].includes(body.showcasePreset)) patch.showcasePreset = body.showcasePreset;
        if (body.chronicle && typeof body.chronicle === 'object') {
          patch.chronicle = {};
          if (['off', 'byok-gemini', 'native-light', 'openai-compat', 'anthropic', 'ollama'].includes(body.chronicle.provider)) {
            patch.chronicle.provider = body.chronicle.provider;
          }
          if (typeof body.chronicle.model === 'string') patch.chronicle.model = body.chronicle.model.trim().slice(0, 80);
          if (typeof body.chronicle.radarEnabled === 'boolean') patch.chronicle.radarEnabled = body.chronicle.radarEnabled;
          if (typeof body.chronicle.decisionGate === 'boolean') patch.chronicle.decisionGate = body.chronicle.decisionGate;
        }
        const saved = saveConfig({ ...current, ...patch, chronicle: { ...current.chronicle, ...(patch.chronicle || {}) } });
        let customProvider = getCustomProviderSettings(saved);
        if (body.customProvider && typeof body.customProvider === 'object') {
          const cp = body.customProvider;
          const isValidHttpUrl = (u) => {
            const s = String(u || '').trim();
            return s === '' || /^https?:\/\//i.test(s);
          };
          for (const [field, val] of [
            ['openaiBaseUrl', cp.openaiBaseUrl],
            ['anthropicBaseUrl', cp.anthropicBaseUrl],
            ['ollamaUrl', cp.ollamaUrl],
          ]) {
            if (typeof val === 'string' && !isValidHttpUrl(val)) {
              return sendJson(res, 400, { ok: false, error: `Invalid ${field}: must start with http:// or https://` });
            }
          }
          const cpPatch = {};
          if (typeof cp.openaiBaseUrl === 'string') cpPatch.openaiBaseUrl = cp.openaiBaseUrl;
          if (typeof cp.openaiApiKey === 'string') cpPatch.openaiApiKey = cp.openaiApiKey;
          if (cp.clearOpenaiKey === true) cpPatch.clearOpenaiKey = true;
          if (typeof cp.anthropicBaseUrl === 'string') cpPatch.anthropicBaseUrl = cp.anthropicBaseUrl;
          if (typeof cp.anthropicApiKey === 'string') cpPatch.anthropicApiKey = cp.anthropicApiKey;
          if (cp.clearAnthropicKey === true) cpPatch.clearAnthropicKey = true;
          if (typeof cp.ollamaUrl === 'string') cpPatch.ollamaUrl = cp.ollamaUrl;
          if (Object.keys(cpPatch).length > 0) {
            // Clear any Toolkit-created named connection so flat Web UI settings actually take effect
            cpPatch.activeConnectionId = '';
            customProvider = saveCustomProviderSettings(cpPatch);
          }
        }
        const latestCfg = opts.config ? saved : loadConfig();
        return sendJson(res, 200, { ok: true, config: latestCfg, provider: getProviderStatus(latestCfg), customProvider });
      }

      if (method === 'POST' && pathname === '/api/keys') {
        const body = await readJsonBody(req);
        const action = String(body.action || '').toLowerCase();
        const providers = loadProvidersSafe();
        if (!Array.isArray(providers.geminiKeys)) providers.geminiKeys = [];

        if (action === 'add') {
          const rawKey = String(body.apiKey || '').trim();
          if (rawKey.length < 16) return sendJson(res, 400, { ok: false, error: 'Key looks too short.' });
          const label = String(body.label || `Key #${providers.geminiKeys.length + 1}`).trim().slice(0, 32);
          if (!providers.geminiKeys.some((k) => k.key === rawKey)) {
            providers.geminiKeys.push({
              id: `k_${Date.now().toString(36)}`,
              label,
              key: rawKey,
              disabled: false,
              usageDay: getPacificDateKey(),
              rpdUsed: 0,
              addedAt: Date.now(),
            });
            saveProviders(providers);
          }
          return sendJson(res, 200, { ok: true, keys: listMaskedGeminiKeys(), provider: getProviderStatus(getCfg()) });
        }
        if (action === 'remove') {
          const id = String(body.id || '').trim();
          providers.geminiKeys = providers.geminiKeys.filter((k) => String(k.id) !== id);
          saveProviders(providers);
          return sendJson(res, 200, { ok: true, keys: listMaskedGeminiKeys(), provider: getProviderStatus(getCfg()) });
        }
        if (action === 'toggle') {
          const id = String(body.id || '').trim();
          const hit = providers.geminiKeys.find((k) => String(k.id) === id);
          if (!hit) return sendJson(res, 404, { ok: false, error: 'Key not found' });
          hit.disabled = !hit.disabled;
          saveProviders(providers);
          return sendJson(res, 200, { ok: true, keys: listMaskedGeminiKeys(), provider: getProviderStatus(getCfg()) });
        }
        if (action === 'import-toolkit') {
          const src = String(body.sourcePath || detectToolkitSecretsCandidates()[0] || '').trim();
          if (!src) return sendJson(res, 404, { ok: false, error: 'AntiGravity Features byok-secrets.json not found.' });
          const imp = importKeysFromToolkit({ sourcePath: src });
          return sendJson(res, imp.ok ? 200 : 400, { ...imp, keys: listMaskedGeminiKeys(), provider: getProviderStatus(getCfg()) });
        }
        if (action === 'rotation') {
          if (body.rotation === 'failover' || body.rotation === 'round-robin') providers.rotation = body.rotation;
          if (Number.isFinite(Number(body.softRpdLimit))) {
            providers.softRpdLimit = Math.min(100000, Math.max(100, Math.round(Number(body.softRpdLimit))));
          }
          saveProviders(providers);
          return sendJson(res, 200, { ok: true, provider: getProviderStatus(getCfg()) });
        }
        return sendJson(res, 400, { ok: false, error: 'Unsupported key action.' });
      }

      // 1-click Desktop App MCP setup (Codex, Claude, AntiGravity)
      if (method === 'POST' && pathname === '/api/setup') {
        const body = await readJsonBody(req);
        const targets = Array.isArray(body.targets) ? body.targets : [];
        const r = configureDesktopApps({
          dryRun: Boolean(body.dryRun),
          useNpx: Boolean(body.useNpx),
          targets,
          binScript: BIN_PATH,
        });
        return sendJson(res, 200, r);
      }

      sendJson(res, 404, { ok: false, error: `Not found: ${pathname}` });
    } catch (err) {
      sendJson(res, 500, { ok: false, error: String(err?.message || err).slice(0, 240) });
    }
  });

  server.on('close', () => {
    if (ownDb) {
      try { db.close(); } catch {}
    }
  });

  return { server, db, dbPath };
}

export async function startWebUiServer(opts = {}) {
  const host = '127.0.0.1';
  const port = Number(opts.port ?? DEFAULT_WEBUI_PORT);
  const { server, db, dbPath } = createWebUiServer(opts);
  await new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(port, host, resolve);
  });
  const addr = server.address();
  const actualPort = typeof addr === 'object' && addr ? addr.port : port;
  const url = `http://${host}:${actualPort}`;
  return { server, db, dbPath, host, port: actualPort, url };
}
