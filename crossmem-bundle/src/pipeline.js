import { buildChronicleShowcase } from './chronicle.js';
import { findRelatedSessions } from './graph.js';
import { searchMedia } from './media.js';
import { readSessionTurns, resolveAllowedSources, resolveProjectFilter, searchMemory } from './search.js';

const ALLOWED_OPS = new Set([
  'search',
  'related',
  'read_turns',
  'showcase',
  'media_search',
  'filter',
  'project_fields',
]);

function pickFields(obj, fields) {
  if (!obj || typeof obj !== 'object') return obj;
  const out = {};
  for (const f of fields) {
    if (Object.prototype.hasOwnProperty.call(obj, f)) out[f] = obj[f];
  }
  return out;
}

/**
 * Strictly declarative JSON pipeline executor (ZERO eval / new Function / node:vm!).
 * Runs multi-step chains (`search -> related -> read_turns -> filter -> project_fields`)
 * server-side in ONE tool call so intermediate megabytes of logs never enter LLM context.
 */
export async function executeMemoryPipeline(db, cfg, steps = [], opts = {}) {
  const t0 = Date.now();
  if (!Array.isArray(steps) || steps.length === 0) {
    return { ok: false, error: 'steps must be a non-empty array (1..10 operations).' };
  }
  if (steps.length > 10) {
    return { ok: false, error: 'Maximum 10 pipeline steps per call.' };
  }

  const trace = [];
  let state = { hits: [], turns: [], related: [], showcase: null, media: [] };
  const decideFilter = typeof opts.decideFilter === 'function' ? opts.decideFilter : null;

  for (let i = 0; i < steps.length; i++) {
    const step = steps[i];
    const op = String(step?.op || '').trim().toLowerCase();
    if (!ALLOWED_OPS.has(op)) {
      return { ok: false, error: `Step #${i}: unsupported op "${op}". Allowed: ${[...ALLOWED_OPS].join(', ')}` };
    }

    if (op === 'search') {
      const res = searchMemory(db, cfg, step);
      state.hits = res.hits || [];
      if (res.chronicleHits?.length) state.chronicleHits = res.chronicleHits;
      if (res.mediaHits?.length) state.media = res.mediaHits;
      trace.push({ step: i, op, hits: state.hits.length, ms: res.elapsedMs });
    } else if (op === 'related') {
      const seedUid = step.sessionUid || state.hits[0]?.sessionUid || '';
      const allowed = resolveAllowedSources(cfg, step.sources, step.excludeSources);
      const pf = resolveProjectFilter(db, cfg, step.workspace || step.projectKey, step.scope || 'all');
      const res = findRelatedSessions(db, {
        sessionUid: seedUid,
        files: step.files || [],
        allowedSources: allowed,
        isolatedKeys: pf.isolatedKeys,
        activeProjectKey: pf.activeKey,
        scope: pf.scope,
        limit: Number(step.limit || 6),
      });
      state.related = res.related;
      state.parallelActiveChats = res.parallelActiveChats;
      trace.push({ step: i, op, seed: seedUid || 'files', related: res.related.length });
    } else if (op === 'read_turns') {
      const topN = Math.max(1, Math.min(5, Number(step.topSessions || 2)));
      const windowRadius = Math.max(0, Math.min(6, Number(step.window ?? 1)));
      const maxCharsPerSession = Math.max(400, Math.min(8000, Number(step.maxChars || 2500)));

      const targets = step.sessionUid
        ? [{ sessionUid: step.sessionUid, turnIndex: Number(step.turnFrom ?? 0) }]
        : state.hits.slice(0, topN);

      const collected = [];
      for (const t of targets) {
        const from = step.turnFrom !== undefined ? Number(step.turnFrom) : Math.max(0, Number(t.turnIndex || 0) - windowRadius);
        const to = step.turnTo !== undefined ? Number(step.turnTo) : Number(t.turnIndex || 0) + windowRadius;
        const r = readSessionTurns(db, cfg, {
          sessionUid: t.sessionUid,
          turnFrom: from,
          turnTo: to,
          maxChars: maxCharsPerSession,
        });
        if (r.ok) {
          collected.push({
            sessionUid: r.session.sessionUid,
            source: r.session.source,
            title: r.session.title,
            turns: r.turns,
          });
        }
      }
      state.turns = collected;
      trace.push({ step: i, op, sessionsRead: collected.length });
    } else if (op === 'showcase') {
      const res = buildChronicleShowcase(db, cfg, step);
      state.showcase = res.ok ? { counts: res.counts, approxTokens: res.approxTokens, rendered: res.rendered } : { error: res.error };
      trace.push({ step: i, op, ok: res.ok });
    } else if (op === 'media_search') {
      const res = searchMedia(db, step);
      state.media = res.items || [];
      trace.push({ step: i, op, items: state.media.length });
    } else if (op === 'filter') {
      const minScore = step.minScore !== undefined ? Number(step.minScore) : null;
      const sourceSet = Array.isArray(step.sources) && step.sources.length ? new Set(step.sources) : null;
      const mustContain = step.mustContain ? String(step.mustContain).toLowerCase() : '';
      const before = state.hits.length;
      state.hits = state.hits.filter((h) => {
        if (minScore !== null && h.score < minScore) return false;
        if (sourceSet && !sourceSet.has(h.source)) return false;
        if (mustContain && !`${h.title} ${h.snippet}`.toLowerCase().includes(mustContain)) return false;
        return true;
      });
      if (step.question && decideFilter && state.hits.length > 0) {
        state.hits = await decideFilter(state.hits, String(step.question), Number(step.minConfidence ?? 0.55));
      }
      if (step.limit) state.hits = state.hits.slice(0, Math.max(1, Number(step.limit)));
      trace.push({ step: i, op, before, after: state.hits.length });
    } else if (op === 'project_fields') {
      const fields = Array.isArray(step.fields) ? step.fields.map(String) : [];
      if (fields.length) {
        state.hits = state.hits.map((h) => pickFields(h, fields));
        state.related = state.related.map((r) => pickFields(r, fields));
      }
      if (step.dropHits) delete state.hits;
      if (step.dropTurns) delete state.turns;
      trace.push({ step: i, op, fields });
    }
  }

  return {
    ok: true,
    elapsedMs: Date.now() - t0,
    trace,
    result: state,
  };
}
