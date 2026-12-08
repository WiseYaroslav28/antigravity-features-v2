/**
 * Cross-IDE IDF-weighted Conversation Relation Graph.
 * Links sessions across AntiGravity, Codex, and Claude that share non-trivial files,
 * code entities, direct session citations, or close temporal proximity within the same project.
 */

const NOISY_FILES = new Set([
  'transcript.jsonl', 'transcript_full.jsonl', 'package.json', 'package-lock.json',
  'tsconfig.json', 'readme.md', 'license', '.gitignore', 'settings.json', 'mcp_config.json',
  'skill.md', 'index.html', 'styles.css', 'style.css', 'main.js', 'index.js', 'app.js',
  'index.ts', 'main.ts', 'app.ts', 'init.py', '__init__.py', 'requirements.txt',
  'dockerfile', 'docker-compose.yml', 'env.local', '.env', 'output.txt', 'gemini.md',
  'agents.md', 'claude.md', 'implementation_plan.md', 'walkthrough.md', 'task.md',
  'config.json', 'config.toml', 'node.js', 'version.json', 'session_index.jsonl',
]);

const NOISY_ENTITIES = new Set([
  'undefined', 'function', 'const_let', 'localhost', 'document', 'classname',
  'innerhtml', 'textcontent', 'addeventlistener', 'queryselector', 'queryselectorall',
  'localstorage', 'json_stringify', 'json_parse', 'console_log', 'child_process',
  'content_type', 'cache_control', 'application_json', 'utf8_encoding', 'node_modules',
  'run_command', 'read_file', 'write_file', 'edit_file', 'search_web', 'invoke_subagent',
  'send_message', 'update_steps', 'update_focus', 'manage_task', 'call_mcp_tool',
  'antigravity', 'conversation_id', 'step_index', 'created_at', 'transcript_jsonl',
  'cmd.exe', 'file_path', 'powershell.exe', 'pwsh.exe', 'node.exe', 'python.exe',
  'memory_search', 'memory_read_turns', 'memory_related', 'memory_showcase',
  'memory_save', 'memory_media', 'memory_pipeline', 'memory_status',
]);

const FILE_EXT_RE = /(?:^|[\s"'`(\[\\/])([a-zA-Z0-9][a-zA-Z0-9._-]{1,56}\.(?:js|cjs|mjs|ts|tsx|jsx|py|go|rs|java|kt|cs|cpp|c|h|hpp|sql|db|json|yaml|yml|toml|md|sh|ps1|bat|css|scss|html|vue|svelte|proto|pbtxt|vbs))\b/g;
const CONV_LINK_RE = /conversation:\/\/([a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12})/gi;
const BACKTICK_ENTITY_RE = /`([a-zA-Z][a-zA-Z0-9_.-]{5,44})`/g;

export function extractSignalsFromText(text, extraFiles = []) {
  const files = new Set();
  const entities = new Set();
  const citations = new Set();

  for (const rawFile of extraFiles) {
    if (!rawFile || typeof rawFile !== 'string') continue;
    const base = rawFile.replace(/\\/g, '/').split('/').pop()?.toLowerCase() || '';
    if (base.length >= 3 && base.includes('.') && !NOISY_FILES.has(base)) {
      files.add(base);
    }
  }

  if (typeof text === 'string' && text.length > 0) {
    // Cap scan length per turn for deterministic sub-millisecond performance
    const sample = text.length > 24000 ? text.slice(0, 24000) : text;

    FILE_EXT_RE.lastIndex = 0;
    let m;
    while ((m = FILE_EXT_RE.exec(sample)) !== null) {
      const base = m[1].toLowerCase();
      if (!NOISY_FILES.has(base) && !/^\d+\.\d+\./.test(base)) {
        files.add(base);
        if (files.size >= 40) break;
      }
    }

    CONV_LINK_RE.lastIndex = 0;
    while ((m = CONV_LINK_RE.exec(sample)) !== null) {
      citations.add(m[1].toLowerCase());
      if (citations.size >= 16) break;
    }

    BACKTICK_ENTITY_RE.lastIndex = 0;
    while ((m = BACKTICK_ENTITY_RE.exec(sample)) !== null) {
      const sym = m[1].toLowerCase();
      if (!NOISY_ENTITIES.has(sym) && !files.has(sym) && /[a-z]/.test(sym) && !/^https?:/.test(sym)) {
        entities.add(sym);
        if (entities.size >= 40) break;
      }
    }
  }

  return { files, entities, citations };
}

export function upsertSessionSignals(db, sessionUid, signals) {
  const stmt = db.prepare(`
    INSERT INTO session_signals(session_uid, signal_type, signal_key, weight)
    VALUES (?, ?, ?, ?)
    ON CONFLICT(session_uid, signal_type, signal_key) DO UPDATE SET
      weight = MIN(20.0, session_signals.weight + excluded.weight)
  `);
  for (const f of signals.files || []) stmt.run(sessionUid, 'file', f, 1.0);
  for (const e of signals.entities || []) stmt.run(sessionUid, 'entity', e, 1.0);
  for (const c of signals.citations || []) stmt.run(sessionUid, 'citation', c, 1.0);
}

/**
 * Find related sessions across all allowed IDEs using IDF-weighted file/entity overlap,
 * direct citations (+12.0), and 48h same-project temporal neighbor bonus (+1.4).
 */
export function findRelatedSessions(db, opts = {}) {
  const {
    sessionUid = '',
    files = [],
    allowedSources = null,
    isolatedKeys = new Set(),
    activeProjectKey = '',
    scope = 'all',
    limit = 8,
    parallelHours = 24,
  } = opts;

  const totalSessionsRow = db.prepare('SELECT COUNT(*) AS cnt FROM sessions').get();
  const totalSessions = Math.max(1, Number(totalSessionsRow?.cnt || 1));
  const maxDocFreq = Math.max(12, Math.floor(totalSessions * 0.25));

  let anchor = null;
  let querySignals = [];

  if (sessionUid) {
    anchor = db.prepare(
      'SELECT session_uid, source, native_id, project_key, last_activity_at FROM sessions WHERE session_uid = ?'
    ).get(sessionUid);
    if (anchor) {
      querySignals = db.prepare(
        'SELECT signal_type, signal_key, weight FROM session_signals WHERE session_uid = ?'
      ).all(sessionUid);
    }
  }

  for (const raw of files || []) {
    const base = String(raw || '').replace(/\\/g, '/').split('/').pop()?.toLowerCase() || '';
    if (base && !NOISY_FILES.has(base)) {
      querySignals.push({ signal_type: 'file', signal_key: base, weight: 1.5 });
    }
  }

  const dfStmt = db.prepare(
    'SELECT COUNT(*) AS df FROM session_signals WHERE signal_type = ? AND signal_key = ?'
  );
  const peerStmt = db.prepare(`
    SELECT ss.session_uid, s.source, s.native_id, s.title, s.project_key, p.label AS project_label,
           s.last_activity_at, s.turn_count, s.git_branch, p.isolated
    FROM session_signals ss
    JOIN sessions s ON s.session_uid = ss.session_uid
    LEFT JOIN projects p ON p.project_key = s.project_key
    WHERE ss.signal_type = ? AND ss.signal_key = ?
    LIMIT 120
  `);

  const scores = new Map();
  const addScore = (row, pts, reason) => {
    if (!row || row.session_uid === sessionUid) return;
    if (allowedSources && !allowedSources.has(row.source)) return;
    if (scope === 'project' && activeProjectKey && row.project_key !== activeProjectKey) return;
    if (scope === 'all' && (row.isolated === 1 || isolatedKeys.has(row.project_key)) && row.project_key !== activeProjectKey) return;

    let entry = scores.get(row.session_uid);
    if (!entry) {
      entry = {
        sessionUid: row.session_uid,
        source: row.source,
        nativeId: row.native_id,
        title: row.title || row.native_id,
        projectKey: row.project_key || '',
        projectLabel: row.project_label || '',
        gitBranch: row.git_branch || '',
        lastActivityAt: row.last_activity_at || '',
        turnCount: Number(row.turn_count || 0),
        score: 0,
        sharedFiles: [],
        sharedEntities: [],
        cited: false,
      };
      scores.set(row.session_uid, entry);
    }
    entry.score += pts;
    if (reason.type === 'file' && !entry.sharedFiles.includes(reason.key) && entry.sharedFiles.length < 6) {
      entry.sharedFiles.push(reason.key);
    } else if (reason.type === 'entity' && !entry.sharedEntities.includes(reason.key) && entry.sharedEntities.length < 6) {
      entry.sharedEntities.push(reason.key);
    } else if (reason.type === 'citation') {
      entry.cited = true;
    }
  };

  for (const sig of querySignals) {
    if (sig.signal_type === 'citation') {
      const target = db.prepare(`
        SELECT s.session_uid, s.source, s.native_id, s.title, s.project_key, p.label AS project_label,
               s.last_activity_at, s.turn_count, s.git_branch, p.isolated
        FROM sessions s LEFT JOIN projects p ON p.project_key = s.project_key
        WHERE LOWER(s.native_id) = ?
        LIMIT 3
      `).all(sig.signal_key);
      for (const r of target) addScore(r, 12.0, { type: 'citation', key: sig.signal_key });
      continue;
    }

    const df = Number(dfStmt.get(sig.signal_type, sig.signal_key)?.df || 0);
    if (df <= 1 || df > maxDocFreq) continue;
    const idf = Math.log(1 + totalSessions / df);
    const baseWeight = sig.signal_type === 'file' ? 1.55 : 1.05;
    const pts = baseWeight * idf;

    for (const peer of peerStmt.all(sig.signal_type, sig.signal_key)) {
      addScore(peer, pts, { type: sig.signal_type, key: sig.signal_key });
    }
  }

  // Incoming citations pointing at anchor
  if (anchor?.native_id) {
    const incoming = peerStmt.all('citation', anchor.native_id.toLowerCase());
    for (const peer of incoming) addScore(peer, 12.0, { type: 'citation', key: anchor.native_id });
  }

  // Temporal 48h neighbor bonus within the same project
  if (anchor?.project_key && anchor?.last_activity_at) {
    const anchorMs = Date.parse(anchor.last_activity_at);
    if (Number.isFinite(anchorMs)) {
      for (const entry of scores.values()) {
        if (entry.projectKey === anchor.project_key && entry.lastActivityAt) {
          const dt = Math.abs(anchorMs - Date.parse(entry.lastActivityAt));
          if (Number.isFinite(dt) && dt <= 48 * 3600 * 1000) {
            entry.score += 1.4;
          }
        }
      }
    }
  }

  const related = [...scores.values()]
    .sort((a, b) => b.score - a.score)
    .slice(0, Math.max(1, Math.min(30, limit)))
    .map((e) => ({ ...e, score: Number(e.score.toFixed(2)) }));

  // Parallel active chats in the same project (including across OTHER IDEs!)
  const parallelKey = activeProjectKey || anchor?.project_key || '';
  let parallelActiveChats = [];
  if (parallelKey && parallelKey !== 'global-unassigned') {
    const cutoffIso = new Date(Date.now() - parallelHours * 3600 * 1000).toISOString();
    const rows = db.prepare(`
      SELECT session_uid, source, native_id, title, git_branch, originator, last_activity_at, turn_count
      FROM sessions
      WHERE project_key = ? AND is_subagent = 0 AND last_activity_at >= ? AND session_uid != ?
      ORDER BY last_activity_at DESC
      LIMIT 12
    `).all(parallelKey, cutoffIso, sessionUid || '');
    parallelActiveChats = rows
      .filter((r) => !allowedSources || allowedSources.has(r.source))
      .map((r) => ({
        sessionUid: r.session_uid,
        source: r.source,
        title: r.title || r.native_id,
        gitBranch: r.git_branch || '',
        originator: r.originator || '',
        lastActivityAt: r.last_activity_at,
        turnCount: Number(r.turn_count || 0),
      }));
  }

  return { related, parallelActiveChats };
}

export function getGraphBoostMap(db, activeSessionUid) {
  const boost = new Map();
  if (!activeSessionUid) return boost;
  const { related } = findRelatedSessions(db, { sessionUid: activeSessionUid, limit: 20 });
  for (const r of related) {
    boost.set(r.sessionUid, Math.min(1.6, 1.0 + Math.min(0.6, Math.log1p(r.score) * 0.18)));
  }
  return boost;
}
