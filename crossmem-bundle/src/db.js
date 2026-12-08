import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { ensureCrossmemDirs } from './config.js';

export const SCHEMA_VERSION = '2';

const SCHEMA_SQL = `
CREATE TABLE IF NOT EXISTS schema_meta (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS projects (
  project_key TEXT PRIMARY KEY,
  label TEXT NOT NULL,
  git_remote_norm TEXT NOT NULL DEFAULT '',
  canonical_paths_json TEXT NOT NULL DEFAULT '[]',
  isolated INTEGER NOT NULL DEFAULT 0,
  linked_keys_json TEXT NOT NULL DEFAULT '[]',
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS sessions (
  session_uid TEXT PRIMARY KEY,
  source TEXT NOT NULL,
  native_id TEXT NOT NULL,
  project_key TEXT REFERENCES projects(project_key),
  title TEXT NOT NULL DEFAULT '',
  cwd TEXT NOT NULL DEFAULT '',
  git_branch TEXT NOT NULL DEFAULT '',
  originator TEXT NOT NULL DEFAULT '',
  model_hint TEXT NOT NULL DEFAULT '',
  file_path TEXT NOT NULL,
  file_size INTEGER NOT NULL DEFAULT 0,
  mtime_ms INTEGER NOT NULL DEFAULT 0,
  byte_offset INTEGER NOT NULL DEFAULT 0,
  turn_count INTEGER NOT NULL DEFAULT 0,
  is_subagent INTEGER NOT NULL DEFAULT 0,
  started_at TEXT NOT NULL DEFAULT '',
  last_activity_at TEXT NOT NULL DEFAULT ''
);
CREATE INDEX IF NOT EXISTS idx_sessions_proj_time ON sessions(project_key, last_activity_at DESC);
CREATE INDEX IF NOT EXISTS idx_sessions_source ON sessions(source, last_activity_at DESC);
CREATE INDEX IF NOT EXISTS idx_sessions_filepath ON sessions(file_path);

CREATE TABLE IF NOT EXISTS messages (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  session_uid TEXT NOT NULL REFERENCES sessions(session_uid) ON DELETE CASCADE,
  turn_index INTEGER NOT NULL,
  native_step INTEGER,
  role TEXT NOT NULL,
  text TEXT NOT NULL,
  session_title TEXT NOT NULL DEFAULT '',
  tool_summary TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT '',
  UNIQUE(session_uid, turn_index)
);
CREATE INDEX IF NOT EXISTS idx_messages_session_turn ON messages(session_uid, turn_index);

CREATE VIRTUAL TABLE IF NOT EXISTS messages_fts USING fts5(
  text,
  session_title,
  tool_summary,
  content='messages',
  content_rowid='id',
  tokenize='unicode61 remove_diacritics 2'
);

CREATE TRIGGER IF NOT EXISTS messages_ai AFTER INSERT ON messages BEGIN
  INSERT INTO messages_fts(rowid, text, session_title, tool_summary)
  VALUES (new.id, new.text, new.session_title, new.tool_summary);
END;

CREATE TRIGGER IF NOT EXISTS messages_ad AFTER DELETE ON messages BEGIN
  INSERT INTO messages_fts(messages_fts, rowid, text, session_title, tool_summary)
  VALUES ('delete', old.id, old.text, old.session_title, old.tool_summary);
END;

CREATE TRIGGER IF NOT EXISTS messages_au AFTER UPDATE ON messages BEGIN
  INSERT INTO messages_fts(messages_fts, rowid, text, session_title, tool_summary)
  VALUES ('delete', old.id, old.text, old.session_title, old.tool_summary);
  INSERT INTO messages_fts(rowid, text, session_title, tool_summary)
  VALUES (new.id, new.text, new.session_title, new.tool_summary);
END;

CREATE TABLE IF NOT EXISTS session_signals (
  session_uid TEXT NOT NULL REFERENCES sessions(session_uid) ON DELETE CASCADE,
  signal_type TEXT NOT NULL,
  signal_key TEXT NOT NULL,
  weight REAL NOT NULL DEFAULT 1.0,
  PRIMARY KEY (session_uid, signal_type, signal_key)
);
CREATE INDEX IF NOT EXISTS idx_signals_key ON session_signals(signal_type, signal_key);

CREATE TABLE IF NOT EXISTS chronicle_topics (
  topic_id TEXT PRIMARY KEY,
  project_key TEXT NOT NULL REFERENCES projects(project_key),
  kind TEXT NOT NULL,
  module_tag TEXT NOT NULL DEFAULT '',
  title TEXT NOT NULL,
  state TEXT NOT NULL,
  epistemic_status TEXT NOT NULL DEFAULT 'unverified',
  superseded_by TEXT REFERENCES chronicle_topics(topic_id),
  interrupted_by TEXT REFERENCES chronicle_topics(topic_id),
  pinned INTEGER NOT NULL DEFAULT 0,
  confidence REAL NOT NULL DEFAULT 0.8,
  layer2_summary TEXT NOT NULL DEFAULT '',
  layer3_json TEXT NOT NULL DEFAULT '{}',
  linked_files_json TEXT NOT NULL DEFAULT '[]',
  linked_media_json TEXT NOT NULL DEFAULT '[]',
  source_anchors_json TEXT NOT NULL DEFAULT '[]',
  last_source TEXT NOT NULL DEFAULT '',
  last_session_uid TEXT NOT NULL DEFAULT '',
  last_touched_turn INTEGER NOT NULL DEFAULT 0,
  closed_at_turn INTEGER,
  version INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_topics_proj_state ON chronicle_topics(project_key, state, updated_at DESC);

CREATE VIRTUAL TABLE IF NOT EXISTS chronicle_fts USING fts5(
  title,
  module_tag,
  layer2_summary,
  linked_files_json,
  content='chronicle_topics',
  content_rowid='rowid',
  tokenize='unicode61 remove_diacritics 2'
);

CREATE TRIGGER IF NOT EXISTS chronicle_ai AFTER INSERT ON chronicle_topics BEGIN
  INSERT INTO chronicle_fts(rowid, title, module_tag, layer2_summary, linked_files_json)
  VALUES (new.rowid, new.title, new.module_tag, new.layer2_summary, new.linked_files_json);
END;

CREATE TRIGGER IF NOT EXISTS chronicle_ad AFTER DELETE ON chronicle_topics BEGIN
  INSERT INTO chronicle_fts(chronicle_fts, rowid, title, module_tag, layer2_summary, linked_files_json)
  VALUES ('delete', old.rowid, old.title, old.module_tag, old.layer2_summary, old.linked_files_json);
END;

CREATE TRIGGER IF NOT EXISTS chronicle_au AFTER UPDATE ON chronicle_topics BEGIN
  INSERT INTO chronicle_fts(chronicle_fts, rowid, title, module_tag, layer2_summary, linked_files_json)
  VALUES ('delete', old.rowid, old.title, old.module_tag, old.layer2_summary, old.linked_files_json);
  INSERT INTO chronicle_fts(rowid, title, module_tag, layer2_summary, linked_files_json)
  VALUES (new.rowid, new.title, new.module_tag, new.layer2_summary, new.linked_files_json);
END;

CREATE TABLE IF NOT EXISTS chronicle_links (
  from_topic_id TEXT NOT NULL REFERENCES chronicle_topics(topic_id) ON DELETE CASCADE,
  to_topic_id TEXT NOT NULL REFERENCES chronicle_topics(topic_id) ON DELETE CASCADE,
  relation TEXT NOT NULL,
  PRIMARY KEY (from_topic_id, to_topic_id, relation)
);

CREATE TABLE IF NOT EXISTS chronicle_revisions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  topic_id TEXT NOT NULL REFERENCES chronicle_topics(topic_id) ON DELETE CASCADE,
  version INTEGER NOT NULL,
  snapshot_json TEXT NOT NULL,
  change_reason TEXT NOT NULL DEFAULT '',
  actor TEXT NOT NULL DEFAULT 'agent',
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_revisions_topic ON chronicle_revisions(topic_id, version DESC);

CREATE TABLE IF NOT EXISTS ephemeral_radar_state (
  session_uid TEXT PRIMARY KEY,
  activated_ids_json TEXT NOT NULL DEFAULT '[]',
  shifted_away_ids_json TEXT NOT NULL DEFAULT '[]',
  indirect_p2_ids_json TEXT NOT NULL DEFAULT '[]',
  indirect_p3_ids_json TEXT NOT NULL DEFAULT '[]',
  excluded_ids_json TEXT NOT NULL DEFAULT '[]',
  rationale TEXT NOT NULL DEFAULT '',
  computed_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS media_index (
  sha256 TEXT PRIMARY KEY,
  kind TEXT NOT NULL,
  mime TEXT NOT NULL DEFAULT '',
  file_name TEXT NOT NULL,
  file_path TEXT NOT NULL,
  file_size INTEGER NOT NULL DEFAULT 0,
  l0_summary TEXT NOT NULL DEFAULT '',
  l1_structure_json TEXT NOT NULL DEFAULT '{}',
  status TEXT NOT NULL DEFAULT 'pending',
  provider_used TEXT NOT NULL DEFAULT '',
  project_key TEXT NOT NULL DEFAULT '',
  source_anchors_json TEXT NOT NULL DEFAULT '[]',
  updated_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_media_proj ON media_index(project_key, updated_at DESC);
`;

export function openDatabase(customDbPath) {
  let dbPath = customDbPath;
  if (!dbPath) {
    dbPath = ensureCrossmemDirs().dbPath;
  } else if (dbPath !== ':memory:') {
    fs.mkdirSync(path.dirname(path.resolve(dbPath)), { recursive: true });
  }

  const db = new DatabaseSync(dbPath);
  if (dbPath !== ':memory:') {
    db.exec('PRAGMA journal_mode = WAL;');
    db.exec('PRAGMA synchronous = NORMAL;');
  }
  db.exec('PRAGMA busy_timeout = 5000;');
  db.exec('PRAGMA foreign_keys = ON;');
  db.exec('PRAGMA temp_store = MEMORY;');
  db.exec(SCHEMA_SQL);

  // Version-gated idempotent SQLite migrations (safe on both fresh & existing v1 databases)
  const ensureColumn = (table, col, defSql) => {
    const cols = db.prepare(`PRAGMA table_info(${table})`).all().map((c) => c.name);
    if (!cols.includes(col)) {
      db.exec(`ALTER TABLE ${table} ADD COLUMN ${col} ${defSql}`);
      return true;
    }
    return false;
  };
  const addedDirectTurn = ensureColumn('chronicle_topics', 'last_direct_touched_turn', 'INTEGER NOT NULL DEFAULT 0');
  ensureColumn('chronicle_topics', 'touch_history_json', "TEXT NOT NULL DEFAULT '[]'");
  ensureColumn('chronicle_topics', 'parent_topic_id', "TEXT NOT NULL DEFAULT ''");
  ensureColumn('chronicle_topics', 'scope_session_uid', "TEXT NOT NULL DEFAULT ''");
  if (addedDirectTurn) {
    db.exec('UPDATE chronicle_topics SET last_direct_touched_turn = last_touched_turn WHERE last_direct_touched_turn = 0 AND last_touched_turn > 0');
  }
  ensureColumn('chronicle_links', 'weight', 'REAL NOT NULL DEFAULT 1.0');
  ensureColumn('chronicle_links', 'note', "TEXT NOT NULL DEFAULT ''");
  ensureColumn('chronicle_links', 'created_at', "TEXT NOT NULL DEFAULT ''");
  db.exec(`
    CREATE INDEX IF NOT EXISTS idx_links_to ON chronicle_links(to_topic_id);
    CREATE INDEX IF NOT EXISTS idx_topics_proj_turn ON chronicle_topics(project_key, last_touched_turn DESC);
    CREATE INDEX IF NOT EXISTS idx_topics_proj_direct ON chronicle_topics(project_key, last_direct_touched_turn DESC);
    CREATE INDEX IF NOT EXISTS idx_topics_session ON chronicle_topics(last_session_uid);
    CREATE INDEX IF NOT EXISTS idx_topics_scope_session ON chronicle_topics(project_key, scope_session_uid);
    CREATE INDEX IF NOT EXISTS idx_sessions_native ON sessions(native_id);
  `);

  db.prepare(
    `INSERT INTO schema_meta(key, value) VALUES ('schema_version', ?)
     ON CONFLICT(key) DO UPDATE SET value = excluded.value`
  ).run(SCHEMA_VERSION);

  return db;
}

export function runInTransaction(db, fn) {
  db.exec('BEGIN IMMEDIATE');
  try {
    const res = fn();
    db.exec('COMMIT');
    return res;
  } catch (err) {
    try { db.exec('ROLLBACK'); } catch {}
    throw err;
  }
}

export function upsertProject(db, info, cfg = null) {
  const now = new Date().toISOString();
  const key = info?.projectKey || 'global-unassigned';
  const label = info?.label || 'Global / No Workspace';
  const remote = info?.gitRemoteNorm || '';
  const cpath = info?.canonicalPath || '';

  const existing = db.prepare('SELECT canonical_paths_json, isolated, linked_keys_json, label, git_remote_norm FROM projects WHERE project_key = ?').get(key);
  let paths = [];
  if (existing) {
    try { paths = JSON.parse(existing.canonical_paths_json || '[]'); } catch {}
  }
  if (cpath && !paths.includes(cpath)) paths.push(cpath);

  const isolatedFromCfg = Array.isArray(cfg?.isolatedProjects) && cfg.isolatedProjects.includes(key);
  const isolated = isolatedFromCfg ? 1 : (existing ? existing.isolated : 0);
  const linked = Array.isArray(cfg?.linkedProjects?.[key])
    ? JSON.stringify(cfg.linkedProjects[key])
    : (existing ? existing.linked_keys_json : '[]');

  db.prepare(`
    INSERT INTO projects(project_key, label, git_remote_norm, canonical_paths_json, isolated, linked_keys_json, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(project_key) DO UPDATE SET
      label = CASE WHEN excluded.label != '' AND excluded.label != 'Global / No Workspace' THEN excluded.label ELSE projects.label END,
      git_remote_norm = CASE WHEN excluded.git_remote_norm != '' THEN excluded.git_remote_norm ELSE projects.git_remote_norm END,
      canonical_paths_json = excluded.canonical_paths_json,
      isolated = excluded.isolated,
      linked_keys_json = excluded.linked_keys_json,
      updated_at = excluded.updated_at
  `).run(key, label, remote, JSON.stringify(paths), isolated, linked, now);

  return key;
}

export function getDatabaseStats(db, dbPath = '') {
  const bySource = db.prepare(
    `SELECT source, COUNT(*) AS sessions, COALESCE(SUM(turn_count), 0) AS turns,
            MAX(last_activity_at) AS latest
     FROM sessions GROUP BY source ORDER BY sessions DESC`
  ).all();
  const totals = db.prepare(`
    SELECT
      (SELECT COUNT(*) FROM projects) AS projects,
      (SELECT COUNT(*) FROM sessions) AS sessions,
      (SELECT COUNT(*) FROM messages) AS messages,
      (SELECT COUNT(*) FROM session_signals) AS signals,
      (SELECT COUNT(*) FROM chronicle_topics) AS topics,
      (SELECT COUNT(*) FROM chronicle_topics WHERE state IN ('foreground_active','active_defect_subtask','parked_needs_return','disputed_awaiting_proof','deferred_backlog')) AS open_topics,
      (SELECT COUNT(*) FROM media_index) AS media_items
  `).get();

  let fileSizeBytes = 0;
  if (dbPath && dbPath !== ':memory:' && fs.existsSync(dbPath)) {
    try { fileSizeBytes = fs.statSync(dbPath).size; } catch {}
  }

  return {
    schemaVersion: SCHEMA_VERSION,
    dbPath,
    fileSizeBytes,
    totals,
    bySource,
  };
}
