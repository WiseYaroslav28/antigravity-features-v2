import fs from 'fs';
import path from 'path';
import os from 'os';

const ANTIGRAVITY_SUMMARIES_DB = path.join(os.homedir(), '.gemini', 'antigravity', 'conversation_summaries.db');
const UUID_V4_RE = /^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i;
const GRAPH_SCHEMA_VERSION = 1;

// Ubiquitous system/boilerplate filenames that carry zero topic signal across unrelated chats
const NOISY_FILES = new Set([
  'transcript.jsonl', 'transcript_full.jsonl', 'package.json', 'package-lock.json',
  'tsconfig.json', 'readme.md', 'license', '.gitignore', 'settings.json', 'mcp_config.json',
  'skill.md', 'index.html', 'styles.css', 'style.css', 'main.js', 'index.js', 'app.js',
  'index.ts', 'main.ts', 'app.ts', 'init.py', '__init__.py', 'requirements.txt',
  'dockerfile', 'docker-compose.yml', 'env.local', '.env', 'output.txt', 'gemini.md', 'agents.md',
  'implementation_plan.md', 'walkthrough.md', 'task.md', 'config.json', 'node.js', 'version.json'
]);

const NOISY_ENTITIES = new Set([
  'undefined', 'function', 'const_let', 'localhost', 'document', 'classname',
  'innerhtml', 'textcontent', 'addeventlistener', 'queryselector', 'queryselectorall',
  'localstorage', 'json_stringify', 'json_parse', 'console_log', 'child_process',
  'content_type', 'cache_control', 'application_json', 'utf8_encoding', 'node_modules',
  'run_command', 'read_file', 'write_file', 'edit_file', 'search_web', 'invoke_subagent',
  'send_message', 'update_steps', 'update_focus', 'manage_task', 'call_mcp_tool',
  'antigravity', 'conversation_id', 'step_index', 'created_at', 'transcript_jsonl',
  'cmd.exe', 'file_path', 'powershell.exe', 'pwsh.exe', 'node.exe', 'python.exe'
]);

const FILE_EXT_RE = /(?:^|[\s"'`(\[\\/])([a-zA-Z0-9][a-zA-Z0-9._-]{1,52}\.(?:js|cjs|mjs|ts|tsx|jsx|py|go|rs|java|kt|cs|cpp|c|h|hpp|sql|db|json|yaml|yml|toml|md|sh|ps1|bat|css|scss|html|vue|svelte|proto|pbtxt|vbs))\b/g;
const CONV_LINK_RE = /conversation:\/\/([a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12})/gi;
const BACKTICK_ENTITY_RE = /`([a-zA-Z][a-zA-Z0-9_.-]{5,44})`/g;

let __sqliteMod = undefined;
async function getSqlite() {
  if (__sqliteMod !== undefined) return __sqliteMod;
  try {
    __sqliteMod = await import('node:sqlite');
  } catch (e) {
    __sqliteMod = null;
  }
  return __sqliteMod;
}

function parseWorkspacePath(workspaceUrisRaw) {
  if (!workspaceUrisRaw || typeof workspaceUrisRaw !== 'string') return { full: '', label: '' };
  try {
    const arr = JSON.parse(workspaceUrisRaw);
    if (Array.isArray(arr) && arr.length > 0) {
      const norm = decodeURIComponent(String(arr[0] || ''))
        .replace(/^file:\/\/\/?/i, '')
        .replace(/\\/g, '/')
        .replace(/\/+$/, '');
      const segs = norm.split('/').filter(Boolean);
      return {
        full: norm.toLowerCase(),
        label: segs.length ? segs[segs.length - 1] : ''
      };
    }
  } catch (e) {}
  return { full: '', label: '' };
}

function cleanUserTextBrief(raw) {
  if (!raw || typeof raw !== 'string') return '';
  let t = raw;
  const m = t.match(/<USER_REQUEST>([\s\S]*?)<\/USER_REQUEST>/i);
  if (m) t = m[1];
  else {
    t = t.replace(/<ADDITIONAL_METADATA>[\s\S]*?<\/ADDITIONAL_METADATA>/gi, '');
    t = t.replace(/<CONTEXT_SUMMARY>[\s\S]*?<\/CONTEXT_SUMMARY>/gi, '');
  }
  return t.replace(/\s+/g, ' ').trim();
}

function parseTimestampEpoch(raw) {
  if (!raw) return 0;
  const dt = new Date(String(raw).trim().replace(' ', 'T'));
  const ms = dt.getTime();
  return Number.isFinite(ms) ? Math.floor(ms / 1000) : 0;
}

function extractSignalsFromText(text, selfConvId) {
  const files = new Map();
  const entities = new Map();
  const links = new Set();
  if (!text) return { files, entities, links };

  let m;
  CONV_LINK_RE.lastIndex = 0;
  while ((m = CONV_LINK_RE.exec(text)) !== null) {
    const target = m[1].toLowerCase();
    if (target !== selfConvId) links.add(target);
  }

  FILE_EXT_RE.lastIndex = 0;
  while ((m = FILE_EXT_RE.exec(text)) !== null) {
    const rawName = m[1];
    const lw = rawName.toLowerCase();
    if (lw.length < 5 || lw.length > 56) continue;
    if (NOISY_FILES.has(lw)) continue;
    if (/^(?:media_|step_|final_step_|screen_|image|img_|screenshot)/i.test(lw)) continue;
    if (/^\d+\.\d+\./.test(lw)) continue; // version-like false positives
    files.set(lw, (files.get(lw) || 0) + 1);
  }

  BACKTICK_ENTITY_RE.lastIndex = 0;
  while ((m = BACKTICK_ENTITY_RE.exec(text)) !== null) {
    const rawEnt = m[1];
    const lw = rawEnt.toLowerCase();
    if (lw.length < 6 || lw.length > 44) continue;
    if (files.has(lw) || NOISY_FILES.has(lw) || NOISY_ENTITIES.has(lw)) continue;
    if (/^https?:|^file:|^[a-f0-9-]{20,}$/i.test(lw)) continue;
    // Keep only code-like identifiers (camelCase, snake_case, kebab-case, dotted API, or mixed alphanumeric)
    const isCodeLike = (
      rawEnt.includes('_') ||
      rawEnt.includes('-') ||
      rawEnt.includes('.') ||
      /[a-z][A-Z]/.test(rawEnt) ||
      /[a-zA-Z]\d/.test(rawEnt)
    );
    if (!isCodeLike) continue;
    entities.set(lw, (entities.get(lw) || 0) + 1);
  }

  return { files, entities, links };
}

function openGraphDb(sqlite, dbPath) {
  fs.mkdirSync(path.dirname(dbPath), { recursive: true });
  const db = new sqlite.DatabaseSync(dbPath);
  db.exec(`
    PRAGMA journal_mode = WAL;
    PRAGMA synchronous = NORMAL;
    PRAGMA temp_store = MEMORY;
    CREATE TABLE IF NOT EXISTS graph_meta (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS chat_nodes (
      conv_id TEXT PRIMARY KEY,
      title TEXT NOT NULL DEFAULT '',
      workspace_full TEXT NOT NULL DEFAULT '',
      workspace_label TEXT NOT NULL DEFAULT '',
      last_modified_time TEXT NOT NULL DEFAULT '',
      mtime_epoch INTEGER NOT NULL DEFAULT 0,
      indexed_at INTEGER NOT NULL DEFAULT 0
    );
    CREATE INDEX IF NOT EXISTS idx_nodes_ws_time ON chat_nodes(workspace_full, mtime_epoch);
    CREATE TABLE IF NOT EXISTS chat_entities (
      conv_id TEXT NOT NULL,
      entity TEXT NOT NULL,
      kind TEXT NOT NULL,
      freq INTEGER NOT NULL DEFAULT 1,
      PRIMARY KEY (conv_id, entity, kind)
    ) WITHOUT ROWID;
    CREATE INDEX IF NOT EXISTS idx_ent_lookup ON chat_entities(entity, kind, conv_id);
    CREATE TABLE IF NOT EXISTS chat_links (
      src_conv_id TEXT NOT NULL,
      dst_conv_id TEXT NOT NULL,
      PRIMARY KEY (src_conv_id, dst_conv_id)
    ) WITHOUT ROWID;
    CREATE INDEX IF NOT EXISTS idx_links_dst ON chat_links(dst_conv_id);
  `);
  return db;
}

let __isSyncingGraph = false;

export async function syncMemoryGraph(dbPath, opts = {}) {
  if (__isSyncingGraph) return { ok: true, skipped: 'busy' };
  const sqlite = await getSqlite();
  if (!sqlite || !fs.existsSync(ANTIGRAVITY_SUMMARIES_DB)) {
    return { ok: false, reason: 'sqlite_or_summaries_unavailable' };
  }

  __isSyncingGraph = true;
  const t0 = Date.now();
  let srcDb = null;
  let gDb = null;
  try {
    srcDb = new sqlite.DatabaseSync(ANTIGRAVITY_SUMMARIES_DB, { readOnly: true });
    gDb = openGraphDb(sqlite, dbPath);

    const verRow = gDb.prepare("SELECT value FROM graph_meta WHERE key = 'schema_version'").get();
    if (!verRow || Number(verRow.value) !== GRAPH_SCHEMA_VERSION) {
      gDb.exec('DELETE FROM chat_nodes; DELETE FROM chat_entities; DELETE FROM chat_links;');
      gDb.prepare("INSERT OR REPLACE INTO graph_meta(key, value) VALUES('schema_version', ?)").run(String(GRAPH_SCHEMA_VERSION));
    }

    const existingMap = new Map();
    for (const row of gDb.prepare('SELECT conv_id, mtime_epoch FROM chat_nodes').all()) {
      existingMap.set(row.conv_id, Number(row.mtime_epoch || 0));
    }

    const srcRows = srcDb.prepare(`
      SELECT conversation_id, title, preview, workspace_uris, last_modified_time
      FROM conversation_summaries
      WHERE COALESCE(parent_conversation_id, '') = ''
      ORDER BY last_modified_time DESC
    `).all();

    const maxToIndex = Math.max(10, parseInt(opts.maxChats, 10) || 2500);
    const toUpdate = [];
    for (const r of srcRows) {
      const cid = String(r.conversation_id || '');
      if (!UUID_V4_RE.test(cid)) continue;
      const ep = parseTimestampEpoch(r.last_modified_time);
      const prevEp = existingMap.get(cid);
      if (prevEp === undefined || ep > prevEp) {
        toUpdate.push({ row: r, cid, ep });
        if (toUpdate.length >= maxToIndex) break;
      }
    }

    if (toUpdate.length > 0) {
      const targetIds = new Set(toUpdate.map((x) => x.cid));
      const signalsByConv = new Map();
      const getSigBucket = (cid) => {
        let b = signalsByConv.get(cid);
        if (!b) {
          b = { files: new Map(), entities: new Map(), links: new Set(), chunks: 0 };
          signalsByConv.set(cid, b);
        }
        return b;
      };

      // Single linear pass over conversations_fts (because conversation_id is UNINDEXED in FTS5:
      // 1 linear scan takes ~1-2s vs ~128s for 2,000 individual WHERE scans!)
      const iterSql = 'SELECT conversation_id, user_body, agent_body FROM conversations_fts';
      for (const ch of srcDb.prepare(iterSql).iterate()) {
        const cid = String(ch.conversation_id || '');
        if (!targetIds.has(cid)) continue;
        const b = getSigBucket(cid);
        if (b.chunks >= 24) continue;
        b.chunks++;
        const combined = (ch.user_body ? String(ch.user_body) : '') + '\n' + (ch.agent_body ? String(ch.agent_body) : '');
        const sample = combined.length > 102400 ? combined.slice(0, 102400) : combined;
        const sig = extractSignalsFromText(sample, cid.toLowerCase());
        for (const [k, v] of sig.files) b.files.set(k, (b.files.get(k) || 0) + v);
        for (const [k, v] of sig.entities) b.entities.set(k, (b.entities.get(k) || 0) + v);
        for (const l of sig.links) b.links.add(l);
      }

      const upsertNode = gDb.prepare(`
        INSERT OR REPLACE INTO chat_nodes(conv_id, title, workspace_full, workspace_label, last_modified_time, mtime_epoch, indexed_at)
        VALUES (?, ?, ?, ?, ?, ?, ?)
      `);
      const delEnt = gDb.prepare('DELETE FROM chat_entities WHERE conv_id = ?');
      const insEnt = gDb.prepare('INSERT OR REPLACE INTO chat_entities(conv_id, entity, kind, freq) VALUES (?, ?, ?, ?)');
      const delLink = gDb.prepare('DELETE FROM chat_links WHERE src_conv_id = ?');
      const insLink = gDb.prepare('INSERT OR IGNORE INTO chat_links(src_conv_id, dst_conv_id) VALUES (?, ?)');
      const nowSec = Math.floor(Date.now() / 1000);

      gDb.exec('BEGIN');
      try {
        for (const item of toUpdate) {
          const { row, cid, ep } = item;
          const ws = parseWorkspacePath(row.workspace_uris);
          const cleanTitle = String(row.title || '').trim()
            || cleanUserTextBrief(String(row.preview || '')).slice(0, 80)
            || cid.slice(0, 8);
          upsertNode.run(cid, cleanTitle, ws.full, ws.label, String(row.last_modified_time || ''), ep, nowSec);

          const b = signalsByConv.get(cid);
          delEnt.run(cid);
          delLink.run(cid);
          if (b) {
            const topFiles = Array.from(b.files.entries()).sort((a, b2) => b2[1] - a[1]).slice(0, 36);
            for (const [f, cnt] of topFiles) insEnt.run(cid, f, 'file', cnt);

            const topEntities = Array.from(b.entities.entries()).sort((a, b2) => b2[1] - a[1]).slice(0, 30);
            for (const [e, cnt] of topEntities) insEnt.run(cid, e, 'entity', cnt);

            for (const dst of b.links) insLink.run(cid, dst);
          }
        }
        gDb.exec('COMMIT');
      } catch (txErr) {
        try { gDb.exec('ROLLBACK'); } catch (e) {}
        throw txErr;
      }
    }

    const counts = gDb.prepare(`
      SELECT
        (SELECT count(*) FROM chat_nodes) AS chats,
        (SELECT count(*) FROM chat_entities) AS entity_edges,
        (SELECT count(*) FROM chat_links) AS cite_links
    `).get();

    const metaUpsert = gDb.prepare('INSERT OR REPLACE INTO graph_meta(key, value) VALUES(?, ?)');
    metaUpsert.run('last_sync_at', new Date().toISOString());
    metaUpsert.run('indexed_chats', String(counts.chats || 0));
    metaUpsert.run('entity_edges', String(counts.entity_edges || 0));
    metaUpsert.run('cite_links', String(counts.cite_links || 0));

    return {
      ok: true,
      updatedChats: toUpdate.length,
      indexedChats: Number(counts.chats || 0),
      entityEdges: Number(counts.entity_edges || 0),
      citeLinks: Number(counts.cite_links || 0),
      elapsedMs: Date.now() - t0
    };
  } catch (err) {
    return { ok: false, error: err.message };
  } finally {
    if (srcDb) try { srcDb.close(); } catch (e) {}
    if (gDb) try { gDb.close(); } catch (e) {}
    __isSyncingGraph = false;
  }
}

export async function getMemoryGraphStats(dbPath) {
  const sqlite = await getSqlite();
  if (!sqlite || !fs.existsSync(dbPath)) {
    return { available: false, indexedChats: 0, entityEdges: 0, citeLinks: 0, lastSyncAt: null };
  }
  let gDb = null;
  try {
    gDb = new sqlite.DatabaseSync(dbPath, { readOnly: true });
    const rows = gDb.prepare('SELECT key, value FROM graph_meta').all();
    const map = {};
    for (const r of rows) map[r.key] = r.value;
    return {
      available: Number(map.indexed_chats || 0) > 0,
      indexedChats: Number(map.indexed_chats || 0),
      entityEdges: Number(map.entity_edges || 0),
      citeLinks: Number(map.cite_links || 0),
      lastSyncAt: map.last_sync_at || null
    };
  } catch (e) {
    return { available: false, indexedChats: 0, entityEdges: 0, citeLinks: 0, lastSyncAt: null };
  } finally {
    if (gDb) try { gDb.close(); } catch (e) {}
  }
}

export async function getRelatedConversations(dbPath, convId, opts = {}) {
  const t0 = Date.now();
  if (!convId || !UUID_V4_RE.test(convId)) return { ok: false, error: 'invalid_conv_id', related: [] };
  const sqlite = await getSqlite();
  if (!sqlite || !fs.existsSync(dbPath)) {
    return { ok: true, available: false, elapsedMs: Date.now() - t0, related: [] };
  }

  const limit = Math.max(1, Math.min(15, parseInt(opts.limit, 10) || 5));
  let gDb = null;
  try {
    gDb = new sqlite.DatabaseSync(dbPath, { readOnly: true });
    const totalChatsRow = gDb.prepare('SELECT count(*) AS c FROM chat_nodes').get();
    const totalChats = Math.max(1, Number((totalChatsRow && totalChatsRow.c) || 1));
    const selfNode = gDb.prepare('SELECT conv_id, title, workspace_full, workspace_label, mtime_epoch FROM chat_nodes WHERE conv_id = ?').get(convId);
    if (!selfNode) {
      return { ok: true, available: true, elapsedMs: Date.now() - t0, related: [] };
    }

    const agg = new Map();
    const ensure = (cid) => {
      let e = agg.get(cid);
      if (!e) {
        e = { convId: cid, score: 0, cited: false, files: [], entities: [], chainHours: null };
        agg.set(cid, e);
      }
      return e;
    };

    // 1. Direct conversation:// citations (highest signal)
    const linkRows = gDb.prepare(`
      SELECT dst_conv_id AS other_id FROM chat_links WHERE src_conv_id = ?
      UNION
      SELECT src_conv_id AS other_id FROM chat_links WHERE dst_conv_id = ?
    `).all(convId, convId);
    for (const r of linkRows) {
      if (!r.other_id || r.other_id === convId) continue;
      const entry = ensure(r.other_id);
      entry.score += 12.0;
      entry.cited = true;
    }

    // 2. Shared rare files & code entities weighted by IDF (filters out noisy ubiquitous tokens automatically)
    const maxDocFreq = Math.max(18, Math.min(55, Math.floor(totalChats * 0.04)));
    const sharedRows = gDb.prepare(`
      SELECT
        e2.conv_id AS other_id,
        e1.entity,
        e1.kind,
        (SELECT count(*) FROM chat_entities ec WHERE ec.entity = e1.entity AND ec.kind = e1.kind) AS df
      FROM chat_entities e1
      JOIN chat_entities e2 ON e2.entity = e1.entity AND e2.kind = e1.kind AND e2.conv_id != e1.conv_id
      WHERE e1.conv_id = ?
    `).all(convId);

    for (const r of sharedRows) {
      const df = Number(r.df || 1);
      if (df > maxDocFreq) continue;
      const idf = Math.log((totalChats + 1) / (df + 1));
      const baseWeight = r.kind === 'file' ? 1.55 : 1.05;
      const w = baseWeight * idf;
      const entry = ensure(r.other_id);
      entry.score += w;
      if (r.kind === 'file') {
        if (entry.files.length < 4 && !entry.files.includes(r.entity)) entry.files.push(r.entity);
      } else {
        if (entry.entities.length < 4 && !entry.entities.includes(r.entity)) entry.entities.push(r.entity);
      }
    }

    // 3. Temporal project neighbors (prev & next conversation in the same workspace within 48 hours)
    if (selfNode.workspace_full && selfNode.mtime_epoch > 0) {
      const windowSec = 48 * 3600;
      const prevRow = gDb.prepare(`
        SELECT conv_id, mtime_epoch FROM chat_nodes
        WHERE workspace_full = ? AND conv_id != ? AND mtime_epoch <= ? AND mtime_epoch >= ?
        ORDER BY mtime_epoch DESC LIMIT 1
      `).get(selfNode.workspace_full, convId, selfNode.mtime_epoch, selfNode.mtime_epoch - windowSec);
      const nextRow = gDb.prepare(`
        SELECT conv_id, mtime_epoch FROM chat_nodes
        WHERE workspace_full = ? AND conv_id != ? AND mtime_epoch > ? AND mtime_epoch <= ?
        ORDER BY mtime_epoch ASC LIMIT 1
      `).get(selfNode.workspace_full, convId, selfNode.mtime_epoch, selfNode.mtime_epoch + windowSec);
      for (const nb of [prevRow, nextRow]) {
        if (!nb) continue;
        const entry = ensure(nb.conv_id);
        entry.score += 1.4;
        entry.chainHours = Math.round(Math.abs(Number(nb.mtime_epoch) - Number(selfNode.mtime_epoch)) / 3600);
      }
    }

    // Filter weak noise and enrich with chat metadata
    const ranked = Array.from(agg.values())
      .filter((e) => e.cited || e.files.length > 0 || e.entities.length >= 2 || e.chainHours !== null)
      .sort((a, b) => b.score - a.score)
      .slice(0, limit * 2);

    const selNode = gDb.prepare('SELECT conv_id, title, workspace_label, last_modified_time FROM chat_nodes WHERE conv_id = ?');
    const related = [];
    for (const r of ranked) {
      const meta = selNode.get(r.convId);
      if (!meta) continue;
      const reasons = [];
      if (r.cited) reasons.push({ kind: 'cite', labels: [] });
      if (r.files.length) reasons.push({ kind: 'file', labels: r.files.slice(0, 3) });
      if (r.entities.length) reasons.push({ kind: 'entity', labels: r.entities.slice(0, 3) });
      if (r.chainHours !== null && !r.cited && !r.files.length) reasons.push({ kind: 'chain', labels: [String(r.chainHours) + 'h'] });

      related.push({
        convId: r.convId,
        title: String(meta.title || r.convId.slice(0, 8)),
        workspace: String(meta.workspace_label || ''),
        updatedAt: String(meta.last_modified_time || ''),
        score: Number(r.score.toFixed(2)),
        reasons
      });
      if (related.length >= limit) break;
    }

    return { ok: true, available: true, elapsedMs: Date.now() - t0, related };
  } catch (err) {
    return { ok: false, error: err.message, related: [] };
  } finally {
    if (gDb) try { gDb.close(); } catch (e) {}
  }
}

export async function getGraphBoostMap(dbPath, activeConvId) {
  const boostMap = new Map();
  if (!activeConvId || !UUID_V4_RE.test(activeConvId)) return boostMap;
  const res = await getRelatedConversations(dbPath, activeConvId, { limit: 15 });
  if (res.ok && Array.isArray(res.related)) {
    for (const r of res.related) {
      boostMap.set(r.convId, Math.min(1.6, 0.4 + Math.log1p(r.score) * 0.35));
    }
  }
  return boostMap;
}
