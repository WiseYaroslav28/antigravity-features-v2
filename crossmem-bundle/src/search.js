import { expandLinkedTopics } from './chronicle.js';
import { getGraphBoostMap } from './graph.js';
import { resolveProjectKey } from './project_key.js';

const RU_SUFFIX_RE = /(?:иями|ями|ами|ого|ему|ому|ыми|ими|его|ей|ой|ий|ый|ое|ее|ые|ие|ов|ев|ом|ем|ам|ям|ах|ях|ую|юю|ия|ья|ие|ье|ть|ти|ся|сь|ет|ут|ют|ат|ят|ил|ал|ел|ла|ло|ли|а|я|о|е|у|ю|ы|и|ь)$/i;
const EN_SUFFIX_RE = /(?:ations|ation|ments|ment|ingly|edly|iness|ness|ities|ity|ings|ing|ers|ies|ied|es|ed|ly|s)$/i;

const STOP_WORDS = new Set([
  'the', 'and', 'for', 'with', 'that', 'this', 'from', 'have', 'are', 'was', 'were',
  'how', 'what', 'when', 'where', 'why', 'into', 'about', 'can', 'could', 'would',
  'как', 'что', 'где', 'когда', 'для', 'или', 'это', 'вот', 'там', 'тут', 'был',
  'была', 'были', 'есть', 'нет', 'при', 'про', 'над', 'под', 'без', 'уже', 'ещё', 'еще',
]);

function stemToken(raw) {
  const t = raw.toLowerCase();
  if (t.length <= 3) return t;
  if (/[а-яё]/i.test(t)) {
    const s = t.replace(RU_SUFFIX_RE, '');
    return s.length >= 3 ? s : t;
  }
  if (/^[a-z]+$/.test(t)) {
    const s = t.replace(EN_SUFFIX_RE, '');
    return s.length >= 3 ? s : t;
  }
  return t;
}

export function tokenizeQuery(query) {
  const tokens = String(query || '')
    .toLowerCase()
    .match(/[\p{L}\p{N}_.-]{2,}/gu) || [];
  const unique = [];
  const seen = new Set();
  for (const raw of tokens) {
    const clean = raw.replace(/^[._-]+|[._-]+$/g, '');
    if (clean.length < 2 || STOP_WORDS.has(clean)) continue;
    if (!seen.has(clean)) {
      seen.add(clean);
      unique.push(clean);
    }
    if (unique.length >= 12) break;
  }
  return unique;
}

function escapeFtsTerm(t) {
  return `"${t.replace(/"/g, '""')}"`;
}

function buildFtsExpr(tokens, joinOp = 'AND') {
  const parts = tokens.map((tok) => {
    const stem = stemToken(tok);
    const hasPunct = /[._-]/.test(tok);
    if (hasPunct) return escapeFtsTerm(tok);
    if (stem.length >= 3 && stem !== tok) {
      return `(${tok}* OR ${stem}*)`;
    }
    return tok.length >= 3 ? `${tok}*` : escapeFtsTerm(tok);
  });
  return parts.join(` ${joinOp} `);
}

function parseSinceIso(since) {
  if (!since || typeof since !== 'string') return '';
  const s = since.trim();
  const rel = s.match(/^(\d+)\s*([hdwmy])$/i);
  if (rel) {
    const n = Number(rel[1]);
    const unit = rel[2].toLowerCase();
    const mult = unit === 'h' ? 3600e3
      : unit === 'd' ? 86400e3
      : unit === 'w' ? 7 * 86400e3
      : unit === 'm' ? 30 * 86400e3
      : 365 * 86400e3;
    return new Date(Date.now() - n * mult).toISOString();
  }
  const ms = Date.parse(s);
  return Number.isFinite(ms) ? new Date(ms).toISOString() : '';
}

export function resolveAllowedSources(cfg, sources, excludeSources) {
  const enabled = new Set((cfg?.enabledSources || ['agy', 'codex', 'claude']).map((s) => String(s).toLowerCase()));
  let allowed;
  if (Array.isArray(sources) && sources.length && !sources.includes('all')) {
    allowed = new Set(sources.map((s) => String(s).toLowerCase()).filter((s) => enabled.has(s)));
  } else {
    allowed = new Set(enabled);
  }
  for (const ex of excludeSources || []) {
    allowed.delete(String(ex).toLowerCase());
  }
  return allowed;
}

export function resolveProjectFilter(db, cfg, workspaceOrKey, scope) {
  const effScope = scope || (cfg?.strictWorkspace && workspaceOrKey ? 'project' : 'all');
  let activeKey = '';
  if (workspaceOrKey) {
    // Allow direct project_key, exact label (case-insensitive), or filesystem path
    const direct = db.prepare('SELECT project_key, linked_keys_json FROM projects WHERE project_key = ? OR LOWER(label) = LOWER(?) LIMIT 1').get(workspaceOrKey, workspaceOrKey);
    if (direct) {
      activeKey = direct.project_key;
    } else {
      const resolved = resolveProjectKey(workspaceOrKey, { skipGit: false });
      const byResolved = db.prepare('SELECT project_key FROM projects WHERE project_key = ? LIMIT 1').get(resolved.projectKey);
      if (byResolved) {
        activeKey = byResolved.project_key;
      } else {
        const fuzzy = db.prepare('SELECT project_key FROM projects WHERE LOWER(label) LIKE LOWER(?) LIMIT 1').get(`%${workspaceOrKey}%`);
        activeKey = fuzzy ? fuzzy.project_key : resolved.projectKey;
      }
    }
  }

  const allowedKeys = new Set();
  if (effScope === 'project' && activeKey) {
    allowedKeys.add(activeKey);
  } else if (effScope === 'linked' && activeKey) {
    allowedKeys.add(activeKey);
    const row = db.prepare('SELECT linked_keys_json FROM projects WHERE project_key = ?').get(activeKey);
    if (row) {
      try {
        for (const k of JSON.parse(row.linked_keys_json || '[]')) allowedKeys.add(k);
      } catch {}
    }
    for (const k of cfg?.linkedProjects?.[activeKey] || []) allowedKeys.add(k);
  }

  const isolatedKeys = new Set(cfg?.isolatedProjects || []);
  for (const r of db.prepare('SELECT project_key FROM projects WHERE isolated = 1').all()) {
    isolatedKeys.add(r.project_key);
  }

  return { scope: effScope, activeKey, allowedKeys, isolatedKeys };
}

function makeSnippet(text, tokens, maxLen = 280) {
  const flat = String(text || '').replace(/\s+/g, ' ').trim();
  if (flat.length <= maxLen) return flat;
  const lw = flat.toLowerCase();
  let bestIdx = -1;
  for (const tok of tokens) {
    const idx = lw.indexOf(stemToken(tok));
    if (idx !== -1 && (bestIdx === -1 || idx < bestIdx)) bestIdx = idx;
  }
  if (bestIdx === -1) return flat.slice(0, maxLen) + '…';
  const start = Math.max(0, bestIdx - Math.floor(maxLen * 0.35));
  const end = Math.min(flat.length, start + maxLen);
  return (start > 0 ? '…' : '') + flat.slice(start, end) + (end < flat.length ? '…' : '');
}

function recencyMultiplier(iso, halfLifeDays = 30) {
  if (!iso) return 0.9;
  const ms = Date.parse(iso);
  if (!Number.isFinite(ms)) return 0.9;
  const ageDays = Math.max(0, (Date.now() - ms) / 86400e3);
  // Bounded mild decay: fresh = 1.18, 30d = 1.04, 180d+ = 0.90 (never buries exact old canon!)
  return 0.90 + 0.28 * Math.exp((-Math.LN2 * ageDays) / Math.max(1, halfLifeDays));
}

/**
 * Cross-IDE 4-layer hybrid search (Layer 1 FTS5 BM25+ with RU/EN stemming & AND->OR,
 * Layer 2 IDF Relation Graph boost, optional Chronicle cards & media_index hits,
 * strictWorkspace & 2-tier source/NDA isolation, recency decay, and min_score anti-noise cutoff).
 */
export function searchMemory(db, cfg, params = {}) {
  const t0 = Date.now();
  const query = String(params.query || '').trim();
  if (!query) {
    return { ok: true, elapsedMs: 0, mode: 'empty', hits: [], chronicleHits: [], mediaHits: [], notice: 'Empty query.' };
  }

  const tokens = tokenizeQuery(query);
  if (!tokens.length) {
    return { ok: true, elapsedMs: Date.now() - t0, mode: 'empty', hits: [], chronicleHits: [], mediaHits: [], notice: 'Query contained only stop-words or single characters.' };
  }

  const limit = Math.max(1, Math.min(30, Number(params.limit || cfg?.search?.defaultLimit || 8)));
  const minScore = params.minScore !== undefined ? Number(params.minScore) : Number(cfg?.search?.minScore ?? 0.12);
  const role = params.role && params.role !== 'all' ? String(params.role) : '';
  const includeSubagents = params.includeSubagents !== undefined
    ? Boolean(params.includeSubagents)
    : Boolean(cfg?.search?.includeSubagents);
  const sinceIso = parseSinceIso(params.since);
  const allowedSources = resolveAllowedSources(cfg, params.sources, params.excludeSources);

  if (allowedSources.size === 0) {
    return {
      ok: true,
      elapsedMs: Date.now() - t0,
      mode: 'blocked_sources',
      hits: [],
      chronicleHits: [],
      mediaHits: [],
      notice: 'All requested sources are disabled or excluded by config/filter.',
    };
  }

  const projFilter = resolveProjectFilter(db, cfg, params.workspace || params.projectKey, params.scope);
  const sessionFilter = params.sessionUid ? String(params.sessionUid).trim() : '';
  const graphBoost = params.activeSessionUid ? getGraphBoostMap(db, params.activeSessionUid) : new Map();

  const sourceList = [...allowedSources];
  const srcPlaceholders = sourceList.map(() => '?').join(',');

  const runFts = (expr, fetchLimit) => {
    const where = [`messages_fts MATCH ?`, `s.source IN (${srcPlaceholders})`];
    const args = [expr, ...sourceList];

    if (sessionFilter) {
      where.push('m.session_uid = ?');
      args.push(sessionFilter);
    }
    if (!includeSubagents) {
      where.push('s.is_subagent = 0');
    }
    if (role) {
      where.push('m.role = ?');
      args.push(role);
    }
    if (sinceIso) {
      where.push('m.created_at >= ?');
      args.push(sinceIso);
    }
    if ((projFilter.scope === 'project' || projFilter.scope === 'linked') && projFilter.allowedKeys.size > 0) {
      const keys = [...projFilter.allowedKeys];
      where.push(`s.project_key IN (${keys.map(() => '?').join(',')})`);
      args.push(...keys);
    }

    args.push(fetchLimit);
    const sql = `
      SELECT m.id, m.session_uid, m.turn_index, m.native_step, m.role, m.text, m.tool_summary, m.created_at,
             s.source, s.native_id, s.title, s.project_key, s.git_branch, s.last_activity_at,
             COALESCE(p.label, '') AS project_label, COALESCE(p.isolated, 0) AS isolated,
             bm25(messages_fts, 1.0, 2.2, 0.8) AS raw_bm25
      FROM messages_fts
      JOIN messages m ON m.id = messages_fts.rowid
      JOIN sessions s ON s.session_uid = m.session_uid
      LEFT JOIN projects p ON p.project_key = s.project_key
      WHERE ${where.join(' AND ')}
      ORDER BY raw_bm25 ASC
      LIMIT ?
    `;
    try {
      return db.prepare(sql).all(...args);
    } catch {
      return [];
    }
  };

  let mode = 'fts5_and';
  let rows = runFts(buildFtsExpr(tokens, 'AND'), limit * 5);
  if (rows.length < Math.min(3, limit) && tokens.length > 1) {
    const orRows = runFts(buildFtsExpr(tokens, 'OR'), limit * 6);
    const seenIds = new Set(rows.map((r) => r.id));
    for (const r of orRows) {
      if (!seenIds.has(r.id)) {
        seenIds.add(r.id);
        rows.push(r);
      }
    }
    mode = rows.length ? 'fts5_and_or' : 'fts5_none';
  }

  // Filter isolated NDA projects when scope="all"
  rows = rows.filter((r) => {
    if (projFilter.scope === 'all' && (r.isolated === 1 || projFilter.isolatedKeys.has(r.project_key))) {
      return projFilter.activeKey && r.project_key === projFilter.activeKey;
    }
    return true;
  });

  const halfLife = Number(cfg?.search?.recencyHalfLifeDays || 30);
  const scored = [];
  for (const r of rows) {
    // SQLite bm25() returns negative numbers (more negative = better match).
    // Note: in tiny corpora (e.g. a brand-new DB or single-session search where df > N/2),
    // FTS5 BM25 magnitude collapses toward 0 — preserve rank via token coverage floor.
    const mag = Math.max(0, -Number(r.raw_bm25 || 0));
    const bm25Norm = mag > 0 ? mag / (mag + 2.5) : 0;

    // Token coverage bonus so multi-word OR partial hits don't outrank strong hits
    const hay = `${r.title} ${r.text} ${r.tool_summary || ''}`.toLowerCase();
    let matched = 0;
    for (const tok of tokens) {
      if (hay.includes(tok) || hay.includes(stemToken(tok))) matched++;
    }
    const coverage = matched / tokens.length;
    let score = Math.max(bm25Norm, coverage * 0.32) * (0.45 + 0.55 * coverage);

    // Recency mild decay + same-project boost + graph boost
    score *= recencyMultiplier(r.created_at || r.last_activity_at, halfLife);
    if (projFilter.activeKey && r.project_key === projFilter.activeKey) score *= 1.15;
    const gBoost = graphBoost.get(r.session_uid) || 1.0;
    score *= gBoost;

    if (score < minScore) continue;
    scored.push({
      sessionUid: r.session_uid,
      source: r.source,
      nativeId: r.native_id,
      title: r.title || r.native_id,
      projectKey: r.project_key || '',
      projectLabel: r.project_label || '',
      gitBranch: r.git_branch || '',
      turnIndex: r.turn_index,
      nativeStep: r.native_step,
      role: r.role,
      createdAt: r.created_at || r.last_activity_at || '',
      toolSummary: r.tool_summary || '',
      snippet: makeSnippet(r.text, tokens, 280),
      score: Number(score.toFixed(3)),
      coverage: Number(coverage.toFixed(2)),
    });
  }

  scored.sort((a, b) => b.score - a.score);

  // Deduplicate excessive hits from the same session (max 2 turns/session unless searching 1 session)
  const hits = [];
  const perSess = new Map();
  const maxPerSess = sessionFilter ? limit : 2;
  for (const h of scored) {
    const c = perSess.get(h.sessionUid) || 0;
    if (c >= maxPerSess) continue;
    perSess.set(h.sessionUid, c + 1);
    hits.push(h);
    if (hits.length >= limit) break;
  }

  // Optional Chronicle card search
  let chronicleHits = [];
  if (params.includeChronicle !== false) {
    try {
      const cExpr = buildFtsExpr(tokens, tokens.length > 2 ? 'OR' : 'AND');
      const callerSess = String(params.sessionUid || '').trim();
      const cRows = db.prepare(`
        SELECT t.topic_id, t.project_key, t.kind, t.module_tag, t.title, t.state,
               t.epistemic_status, t.layer2_summary, t.last_source, t.scope_session_uid, t.updated_at,
               COALESCE(p.isolated, 0) AS isolated,
               bm25(chronicle_fts, 2.5, 1.5, 1.0, 0.8) AS raw_bm25
        FROM chronicle_fts
        JOIN chronicle_topics t ON t.rowid = chronicle_fts.rowid
        LEFT JOIN projects p ON p.project_key = t.project_key
        WHERE chronicle_fts MATCH ?
        ORDER BY raw_bm25 ASC
        LIMIT 16
      `).all(cExpr);
      chronicleHits = cRows
        .filter((c) => {
          const cs = String(c.scope_session_uid || '').trim();
          if (cs && cs !== callerSess) return false;
          if ((projFilter.scope === 'project' || projFilter.scope === 'linked') && projFilter.allowedKeys.size) {
            return projFilter.allowedKeys.has(c.project_key);
          }
          if (projFilter.scope === 'all' && (c.isolated === 1 || projFilter.isolatedKeys.has(c.project_key))) {
            return projFilter.activeKey && c.project_key === projFilter.activeKey;
          }
          return true;
        })
        .slice(0, 4)
        .map((c) => ({
          topicId: c.topic_id,
          projectKey: c.project_key,
          kind: c.kind,
          moduleTag: c.module_tag,
          title: c.title,
          state: c.state,
          epistemicStatus: c.epistemic_status,
          summary: c.layer2_summary.slice(0, 220),
          lastSource: c.last_source,
          updatedAt: c.updated_at,
          linkedTopics: [],
        }));
      if (chronicleHits.length) {
        const allowed = (projFilter.scope === 'project' || projFilter.scope === 'linked') && projFilter.allowedKeys.size
          ? projFilter.allowedKeys
          : null;
        const exp = expandLinkedTopics(db, chronicleHits.map((h) => h.topicId), { allowedKeys: allowed });
        const scopeCheckStmt = db.prepare('SELECT scope_session_uid FROM chronicle_topics WHERE topic_id = ?');
        for (const h of chronicleHits) {
          const rels = (exp.bySeed.get(h.topicId) || [])
            .filter((x) => {
              const sr = scopeCheckStmt.get(x.topicId);
              const rs = String(sr?.scope_session_uid || '').trim();
              return !rs || rs === callerSess;
            })
            .slice(0, 3);
          h.linkedTopics = rels.map((x) => ({ topicId: x.topicId, title: x.title, relation: x.relation, state: x.state }));
          const supBy = rels.find((x) => x.relation === 'supersedes' && x.direction === 'in');
          if (supBy) h.supersededByActive = { topicId: supBy.topicId, title: supBy.title };
        }
      }
    } catch {}
  }

  // Optional lazy media L0 search
  let mediaHits = [];
  if (params.includeMedia !== false) {
    const like = `%${tokens[0]}%`;
    try {
      const mRows = db.prepare(`
        SELECT sha256, kind, file_name, file_path, l0_summary, status, project_key, updated_at
        FROM media_index
        WHERE LOWER(file_name) LIKE LOWER(?) OR LOWER(l0_summary) LIKE LOWER(?)
        ORDER BY updated_at DESC
        LIMIT 4
      `).all(like, like);
      mediaHits = mRows.filter((m) => {
        if ((projFilter.scope === 'project' || projFilter.scope === 'linked') && projFilter.allowedKeys.size) {
          return !m.project_key || projFilter.allowedKeys.has(m.project_key);
        }
        return true;
      });
    } catch {}
  }

  return {
    ok: true,
    elapsedMs: Date.now() - t0,
    mode,
    scope: projFilter.scope,
    activeProjectKey: projFilter.activeKey,
    sources: sourceList,
    hits,
    chronicleHits,
    mediaHits,
    notice: hits.length === 0 && chronicleHits.length === 0 && mediaHits.length === 0
      ? `No confident matches above minScore=${minScore}. Try scope="all" or broaden query/sources.`
      : '',
  };
}

export function readSessionTurns(db, cfg, params = {}) {
  const sessionUid = String(params.sessionUid || '').trim();
  if (!sessionUid) return { ok: false, error: 'sessionUid is required (e.g. "agy:<uuid>" or "codex:<uuid>").' };

  const sess = db.prepare(`
    SELECT s.*, COALESCE(p.label, '') AS project_label
    FROM sessions s LEFT JOIN projects p ON p.project_key = s.project_key
    WHERE s.session_uid = ? OR s.native_id = ?
    LIMIT 1
  `).get(sessionUid, sessionUid);

  if (!sess) return { ok: false, error: `Session not found: ${sessionUid}` };

  const enabled = new Set((cfg?.enabledSources || ['agy', 'codex', 'claude']).map((s) => s.toLowerCase()));
  if (!enabled.has(sess.source)) {
    return { ok: false, error: `Source "${sess.source}" is disabled in crossmem config.` };
  }

  const from = Math.max(0, Number(params.turnFrom ?? 0));
  const to = params.turnTo !== undefined ? Math.max(from, Number(params.turnTo)) : from + 11;
  const maxChars = Math.max(500, Math.min(48000, Number(params.maxChars || 12000)));

  const rows = db.prepare(`
    SELECT turn_index, native_step, role, text, tool_summary, created_at
    FROM messages
    WHERE session_uid = ? AND turn_index >= ? AND turn_index <= ?
    ORDER BY turn_index ASC
    LIMIT 60
  `).all(sess.session_uid, from, to);

  let used = 0;
  let truncated = false;
  const turns = [];
  for (const r of rows) {
    const budget = maxChars - used;
    if (budget <= 80) { truncated = true; break; }
    let text = r.text;
    if (text.length > budget) {
      text = text.slice(0, budget) + '… [clipped]';
      truncated = true;
    }
    used += text.length;
    turns.push({
      turnIndex: r.turn_index,
      nativeStep: r.native_step,
      role: r.role,
      createdAt: r.created_at,
      toolSummary: r.tool_summary || '',
      text,
    });
  }

  return {
    ok: true,
    session: {
      sessionUid: sess.session_uid,
      source: sess.source,
      title: sess.title,
      projectKey: sess.project_key,
      projectLabel: sess.project_label,
      gitBranch: sess.git_branch,
      totalTurns: sess.turn_count,
      lastActivityAt: sess.last_activity_at,
    },
    range: { from, to, returned: turns.length, truncated },
    turns,
  };
}
