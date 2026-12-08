import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { z } from 'zod';
import { ALL_STATES, EPISTEMIC_STATUSES, TOPIC_KINDS, buildChronicleShowcase, saveChronicleCard } from './chronicle.js';
import { extractSmartCompactPlan } from './compact.js';
import { getPaths, loadConfig } from './config.js';
import { getDatabaseStats, openDatabase } from './db.js';
import { findRelatedSessions } from './graph.js';
import { getMediaL1, registerMedia, searchMedia } from './media.js';
import { enrichPendingMedia, getMediaStats, scanMediaSources } from './media_indexer.js';
import { indexAllSources } from './parsers/index.js';
import { executeMemoryPipeline } from './pipeline.js';
import { createPipelineDecideFilter, getProviderStatus } from './providers.js';
import { readSessionTurns, resolveAllowedSources, resolveProjectFilter, searchMemory } from './search.js';
import { detectDesktopApps } from './setup.js';

export const CROSSMEM_VERSION = '1.0.0';

function asTextResult(text, isError = false) {
  return { content: [{ type: 'text', text: String(text) }], ...(isError ? { isError: true } : {}) };
}

function formatSearchMarkdown(res) {
  if (!res.ok) return `Error: ${res.error}`;
  const hdr = `CrossMem search (${res.mode} · scope=${res.scope} · sources=[${(res.sources || []).join(',')}] · ${res.elapsedMs}ms)\n> Tip: When presenting a match to the user, briefly note source & speed naturally (e.g. «быстрый поиск, ${res.elapsedMs} мс»).`;
  if (!res.hits.length && !res.chronicleHits.length && !res.mediaHits.length) {
    return `${hdr}\n${res.notice || 'No matches found.'}`;
  }
  const out = [hdr];

  if (res.chronicleHits.length) {
    out.push('\n### Chronicle Cards (use memory_showcase focusItemId for full depth)');
    for (const c of res.chronicleHits) {
      out.push(`- [${c.topicId}] **${c.title}** (${c.state} · ${c.epistemicStatus}${c.lastSource ? ` · ${c.lastSource}` : ''})\n  ${c.summary}`);
    }
  }

  if (res.hits.length) {
    out.push('\n### Conversation Matches');
    for (const h of res.hits) {
      const date = (h.createdAt || '').slice(0, 16).replace('T', ' ');
      const proj = h.projectLabel ? ` · ${h.projectLabel}` : '';
      out.push(`- **[${h.source}] ${h.title}** (\`${h.sessionUid}\`, turn #${h.turnIndex}, ${h.role}, ${date}${proj}, score=${h.score})\n  > ${h.snippet}`);
    }
  }

  if (res.mediaHits.length) {
    out.push('\n### Media & Document Matches (use memory_media action="get_l1" for outline/link)');
    for (const m of res.mediaHits) {
      out.push(`- [${m.kind}] **${m.file_name}** (\`sha:${m.sha256.slice(0, 12)}\`, ${m.status})\n  ${m.l0_summary || m.file_path}`);
    }
  }

  return out.join('\n');
}

function formatTurnsMarkdown(res) {
  if (!res.ok) return `Error: ${res.error}`;
  const s = res.session;
  const out = [
    `## [${s.source}] ${s.title}`,
    `Session: \`${s.sessionUid}\` | Project: ${s.projectLabel || s.projectKey} | Branch: ${s.gitBranch || '-'} | Turns: ${res.range.from}..${res.range.to} of ${s.totalTurns}${res.range.truncated ? ' (clipped)' : ''}`,
    '',
  ];
  for (const t of res.turns) {
    const dt = (t.createdAt || '').slice(0, 16).replace('T', ' ');
    const tools = t.toolSummary ? ` | tools: ${t.toolSummary}` : '';
    out.push(`### Turn #${t.turnIndex} (${t.role}${dt ? `, ${dt}` : ''}${tools})\n${t.text}\n`);
  }
  return out.join('\n');
}

export function createCrossmemServer(opts = {}) {
  const paths = getPaths();
  const dbPath = opts.dbPath || paths.dbPath;
  const db = opts.db || openDatabase(dbPath);
  const getCfg = () => (opts.config ? opts.config : loadConfig());

  let lastSyncMs = 0;
  let syncScheduled = false;
  const hasAnySessions = () => {
    try { return Number(db.prepare('SELECT COUNT(*) AS c FROM sessions').get()?.c || 0) > 0; }
    catch { return false; }
  };
  const runIncrementalSyncNow = (force = false) => {
    lastSyncMs = Date.now();
    try { indexAllSources(db, getCfg(), { force, skipGit: true }); } catch {}
  };
  const scheduleBackgroundSync = () => {
    const now = Date.now();
    if (syncScheduled || now - lastSyncMs < 45_000) return;
    // Cold empty DB only: index immediately on first call so first search isn't empty
    if (!hasAnySessions()) {
      runIncrementalSyncNow(false);
      return;
    }
    syncScheduled = true;
    setTimeout(() => {
      syncScheduled = false;
      runIncrementalSyncNow(false);
    }, 50).unref?.();
  };

  // Warm background refresh shortly after MCP startup (never blocks handshake or search!)
  setTimeout(() => {
    if (hasAnySessions()) scheduleBackgroundSync();
  }, 1500).unref?.();

  const server = new McpServer({
    name: 'crossmem',
    version: CROSSMEM_VERSION,
  });

  // 1. memory_search
  server.tool(
    'memory_search',
    'Fast (<50ms) cross-IDE local memory search across AntiGravity, Codex, and Claude chats, Chronicle topic cards, and indexed media/docs. Supports source filtering, project isolation (strictWorkspace), recency decay, and anti-noise cutoff. When sharing retrieved facts with the user, attribute briefly and naturally (e.g. fast search elapsed ms or project memory).',
    {
      query: z.string().min(1).describe('Search keywords or natural phrase'),
      sources: z.array(z.enum(['all', 'agy', 'codex', 'claude'])).optional().describe('Restrict search to specific IDEs, e.g. ["codex"]'),
      excludeSources: z.array(z.enum(['agy', 'codex', 'claude'])).optional().describe('Exclude specific IDEs from this search'),
      scope: z.enum(['project', 'linked', 'all']).optional().describe('project = current workspace only (default when workspace set), linked = linked repos, all = all non-isolated projects'),
      workspace: z.string().optional().describe('Workspace path, project folder name, or project_key'),
      sessionUid: z.string().optional().describe('Search inside a single session (e.g. "codex:<uuid>" or "agy:<uuid>")'),
      activeSessionUid: z.string().optional().describe('Current session UID to apply Relation Graph boost'),
      role: z.enum(['all', 'user', 'assistant', 'checkpoint', 'error']).optional().describe('Filter by speaker role'),
      since: z.string().optional().describe('Relative window ("24h", "7d", "4w", "3m") or ISO date'),
      includeChronicle: z.boolean().optional().describe('Include matching Chronicle decision/topic cards (default: true)'),
      includeMedia: z.boolean().optional().describe('Include matching image/PDF/audio L0 summaries (default: true)'),
      includeSubagents: z.boolean().optional().describe('Include background subagent sessions (default: false)'),
      minScore: z.number().min(0).max(2).optional().describe('Confidence cutoff to suppress noisy matches'),
      limit: z.number().int().min(1).max(30).optional().describe('Max conversation hits (default: 8)'),
      syncFirst: z.boolean().optional().describe('Block and refresh index BEFORE searching (default: false — instant ~10ms search + background refresh)'),
    },
    async (args) => {
      if (args.syncFirst === true) runIncrementalSyncNow(false);
      else scheduleBackgroundSync();
      const res = searchMemory(db, getCfg(), args);
      return asTextResult(formatSearchMarkdown(res));
    }
  );

  // 2. memory_read_turns
  server.tool(
    'memory_read_turns',
    'Read exact turns from any indexed session across AntiGravity, Codex, or Claude by sessionUid ("agy:<id>", "codex:<id>", "claude:<id>") and turn range.',
    {
      sessionUid: z.string().min(1).describe('Session UID returned by memory_search or memory_related'),
      turnFrom: z.number().int().min(0).optional().describe('Start turn index (0-based, default: 0)'),
      turnTo: z.number().int().min(0).optional().describe('End turn index inclusive (default: turnFrom + 11)'),
      maxChars: z.number().int().min(500).max(48000).optional().describe('Response character cap (default: 12000)'),
    },
    async (args) => {
      const res = readSessionTurns(db, getCfg(), args);
      return asTextResult(formatTurnsMarkdown(res), !res.ok);
    }
  );

  // 3. memory_related
  server.tool(
    'memory_related',
    'Cross-IDE Relation Graph lookup (~3ms): find sessions across AntiGravity, Codex, and Claude that share non-trivial files, code entities, or citations — plus parallel active chats in the same project.',
    {
      sessionUid: z.string().optional().describe('Anchor session UID'),
      files: z.array(z.string()).optional().describe('File paths or filenames to match across all IDEs'),
      sources: z.array(z.enum(['all', 'agy', 'codex', 'claude'])).optional().describe('Restrict to specific IDEs'),
      excludeSources: z.array(z.enum(['agy', 'codex', 'claude'])).optional().describe('Exclude specific IDEs'),
      scope: z.enum(['project', 'all']).optional().describe('project or all non-isolated projects (default: all)'),
      workspace: z.string().optional().describe('Project path, folder name, or project_key'),
      limit: z.number().int().min(1).max(30).optional().describe('Max related sessions (default: 8)'),
    },
    async (args) => {
      const cfg = getCfg();
      const allowed = resolveAllowedSources(cfg, args.sources, args.excludeSources);
      const pf = resolveProjectFilter(db, cfg, args.workspace, args.scope || (args.workspace ? 'project' : 'all'));
      const res = findRelatedSessions(db, {
        sessionUid: args.sessionUid || '',
        files: args.files || [],
        allowedSources: allowed,
        isolatedKeys: pf.isolatedKeys,
        activeProjectKey: pf.activeKey,
        scope: pf.scope,
        limit: args.limit || 8,
        parallelHours: cfg.planes?.parallelChatHours || 24,
      });
      const lines = ['## Cross-IDE Related Sessions'];
      if (!res.related.length) {
        lines.push('(No strongly linked sessions found.)');
      } else {
        for (const r of res.related) {
          const why = [
            r.cited ? 'direct citation' : '',
            r.sharedFiles.length ? `files: ${r.sharedFiles.join(', ')}` : '',
            r.sharedEntities.length ? `symbols: ${r.sharedEntities.join(', ')}` : '',
          ].filter(Boolean).join(' · ');
          lines.push(`- **[${r.source}] ${r.title}** (\`${r.sessionUid}\`, score=${r.score}${r.projectLabel ? `, ${r.projectLabel}` : ''}) — ${why}`);
        }
      }
      if (res.parallelActiveChats.length) {
        lines.push('\n## Parallel Active Chats (Same Project)');
        for (const p of res.parallelActiveChats) {
          lines.push(`- **[${p.source}] ${p.title}** (\`${p.sessionUid}\`, ${p.turnCount} turns, branch:${p.gitBranch || '-'}, ${p.lastActivityAt.slice(0, 16)})`);
        }
      }
      return asTextResult(lines.join('\n'));
    }
  );

  // 4. memory_showcase
  server.tool(
    'memory_showcase',
    'Get the 3-plane Chronicle Showcase (Plane 1 foreground full depth, Plane 2 medium summary, Plane 3 open radar where no unfinished topic is ever lost, plus cross-IDE handoffs & parallel chats), drill into full Layer 3 depth via focusItemId, OR run Smart Compact thesis extraction via scope="compact-prep" (LLM theses of active window + compressed media L0 descriptions + clickable file:// links).',
    {
      scope: z.enum(['project', 'chat', 'session', 'active-chats', 'compact-prep']).optional().describe('Showcase scope (default: follows active project/chat policy). Use "chat"/"session" to isolate to sessionUid, or "compact-prep" for Smart Compact.'),
      workspace: z.string().optional().describe('Workspace path, folder name, or project_key'),
      sessionUid: z.string().optional().describe('Active session UID (applies ephemeral Pre-Turn Radar revivals or targets session for compact-prep)'),
      preset: z.enum(['compact', 'balanced', 'deep']).optional().describe('Detail budget: compact (~1.4K tok), balanced (~3.5K, default), deep (~7K)'),
      module: z.string().optional().describe('Filter cards by module tag'),
      focusItemId: z.string().optional().describe('Lazy drill-down: return full Layer 3 depth + revisions of one topic/decision ID'),
      includeArchived: z.boolean().optional().describe('Also list archived topic TOC lines (default: false)'),
      fullSession: z.boolean().optional().describe('For scope="compact-prep": analyze entire session instead of only active window after latest checkpoint (default: false)'),
      autoDescribeMedia: z.boolean().optional().describe('For scope="compact-prep": automatically generate L0 descriptions for pending images/PDFs/audio in this session when a provider is active (default: true)'),
      mediaEnrichLimit: z.number().int().min(0).max(20).optional().describe('For scope="compact-prep": max pending media files to auto-describe per run (default: 6)'),
    },
    async (args) => {
      if (args.scope === 'compact-prep') {
        const plan = await extractSmartCompactPlan(db, getCfg(), args);
        if (!plan.ok) return asTextResult(`Error: ${plan.error}`, true);
        return asTextResult(`${plan.rendered}\n\n*(~${plan.approxTokens} tokens)*`);
      }
      const res = buildChronicleShowcase(db, getCfg(), args);
      if (!res.ok) return asTextResult(`Error: ${res.error}`, true);
      if (res.mode === 'focus_l3' && res.revisions?.length) {
        const revLines = res.revisions.map((r) => `- v${r.version} (${r.actor}, ${r.created_at.slice(0, 16)}): ${r.change_reason}`);
        return asTextResult(`${res.rendered}\n\n#### Revisions\n${revLines.join('\n')}`);
      }
      return asTextResult(`${res.rendered}\n\n*(~${res.approxTokens} tokens)*`);
    }
  );

  // 5. memory_save
  server.tool(
    'memory_save',
    'Create, enrich, change state, pin/unpin, or undo a versioned 3-layer Chronicle card (topic, decision, fact, cross-IDE handoff, or exploration). Supports automatic superseding of conflicting old decisions without deleting history.',
    {
      action: z.enum(['upsert', 'set_state', 'pin', 'unpin', 'undo']).optional().describe('Operation (default: upsert)'),
      kind: z.enum(TOPIC_KINDS).optional().describe('Card type: topic | decision | fact | handoff | exploration'),
      topicId: z.string().optional().describe('Existing card ID to update, pin, change state, or undo'),
      workspace: z.string().optional().describe('Workspace path, folder name, or project_key'),
      title: z.string().optional().describe('Short clear Layer 1 title (<= 12 words)'),
      moduleTag: z.string().optional().describe('Module or area tag (e.g. "auth", "parsers", "ui")'),
      state: z.enum(ALL_STATES).optional().describe('Lifecycle state (open topics stay visible until explicitly closed)'),
      epistemicStatus: z.enum(EPISTEMIC_STATUSES).optional().describe('Trust tag: user_canon | verified | unverified | disputed | refuted'),
      supersedesTopicId: z.string().optional().describe('Old conflicting decision/topic ID to automatically mark superseded_archived'),
      interruptedBy: z.string().optional().describe('Topic ID that interrupted/parked this topic'),
      pinned: z.boolean().optional().describe('Lock card against automated LLM edits'),
      layer2Summary: z.string().optional().describe('Concise 2-3 sentence Layer 2 summary'),
      goal: z.string().optional().describe('Layer 3 goal'),
      rationale: z.string().optional().describe('Layer 3 rationale / why this decision was chosen'),
      nextSteps: z.array(z.string()).optional().describe('Concrete next steps (ideal for cross-IDE handoffs)'),
      optionBranches: z.array(z.object({
        name: z.string(),
        status: z.enum(['candidate', 'adopted', 'adopted_primary', 'questioned', 'rejected_verified', 'rejected_alternative', 'refuted_myth']).optional(),
        summary: z.string().optional(),
      })).optional().describe('Solution options considered (including rejected alternatives so agents stop repeating dead ends)'),
      knownDefects: z.array(z.object({
        title: z.string(),
        status: z.enum(['open', 'in_progress', 'resolved', 'closed']).optional(),
      })).optional().describe('Known defects/blockers'),
      linkedFiles: z.array(z.string()).optional().describe('Related filenames or paths'),
      linkedMedia: z.array(z.string()).optional().describe('SHA-256 media IDs from memory_media'),
      source: z.enum(['agy', 'codex', 'claude', 'user', '']).optional().describe('Originating IDE'),
      sessionUid: z.string().optional().describe('Originating session UID'),
      changeReason: z.string().optional().describe('Short reason recorded in version history / lineage'),
    },
    async (args) => {
      const curCfg = getCfg();
      const sUid = String(args.sessionUid || '').trim();
      const isIso = Boolean(sUid && curCfg?.chronicle?.sessionScopes && curCfg.chronicle.sessionScopes[sUid] === 'chat');
      const res = saveChronicleCard(db, curCfg, {
        ...args,
        enforceScopeSessionUid: isIso ? sUid : '',
        ...(!args.topicId && isIso ? { scopeSessionUid: sUid } : {}),
        actor: 'agent',
      });
      return asTextResult(JSON.stringify(res, null, 2), !res.ok);
    }
  );

  // 6. memory_media (dedicated explicit tool #8 for images, PDFs, audio, and docs!)
  server.tool(
    'memory_media',
    'Dedicated lazy multimodal memory for images, screenshots, PDFs, audio recordings, and documents (SHA-256 deduplicated). Search compact L0 summaries, fetch L1 outline/timestamps/page map + file:// link, register a file, scan IDE folders for anchors (0 API calls), or run opt-in batched enrichment.',
    {
      action: z.enum(['search', 'get_l1', 'register', 'scan', 'enrich', 'stats']).describe('search = find indexed files, get_l1 = fetch outline/TOC + original file path, register = index a file, scan = discover Codex/AntiGravity media anchors (0 API calls), enrich = opt-in batched Vision/PDF/Audio L0/L1, stats = index counts'),
      query: z.string().optional().describe('Search keywords for action="search"'),
      kind: z.enum(['all', 'image', 'pdf', 'audio', 'video', 'doc']).optional().describe('Media filter for action="search"'),
      kinds: z.array(z.enum(['image', 'pdf', 'audio'])).optional().describe('Kinds to process for action="enrich" (default: image, pdf, audio)'),
      sources: z.array(z.enum(['agy', 'codex', 'claude'])).optional().describe('Sources to scan for action="scan"'),
      sha256: z.string().optional().describe('Full or prefix SHA-256 hash for action="get_l1"'),
      filePath: z.string().optional().describe('Absolute local path for action="register"'),
      workspace: z.string().optional().describe('Project path, label, or project_key'),
      l0Summary: z.string().optional().describe('Short L0 description / OCR / audio summary for action="register"'),
      l1Structure: z.record(z.any()).optional().describe('Optional L1 structure (PDF TOC, page ranges, audio timestamps, chart notes)'),
      onlySince: z.string().optional().describe('For action="enrich": only process files modified within window ("24h", "7d", "30d") or ISO date'),
      dryRun: z.boolean().optional().describe('For action="enrich": preview which pending files would be sent without calling any API'),
      limit: z.number().int().min(1).max(50).optional().describe('Max results for search (default: 10) or batch size for enrich (default: 10)'),
    },
    async (args) => {
      if (args.action === 'register') {
        const res = registerMedia(db, args);
        return asTextResult(JSON.stringify(res, null, 2), !res.ok);
      }
      if (args.action === 'get_l1') {
        const res = getMediaL1(db, args.sha256);
        return asTextResult(JSON.stringify(res, null, 2), !res.ok);
      }
      if (args.action === 'scan') {
        const res = scanMediaSources(db, getCfg(), { sources: args.sources });
        return asTextResult(JSON.stringify(res, null, 2));
      }
      if (args.action === 'enrich') {
        const res = await enrichPendingMedia(db, getCfg(), {
          limit: args.limit ?? 10,
          onlySince: args.onlySince,
          kinds: args.kinds,
          workspace: args.workspace,
          dryRun: Boolean(args.dryRun),
        });
        return asTextResult(JSON.stringify(res, null, 2), !res.ok);
      }
      if (args.action === 'stats') {
        return asTextResult(JSON.stringify({ ok: true, media: getMediaStats(db) }, null, 2));
      }
      const res = searchMedia(db, args);
      return asTextResult(JSON.stringify(res, null, 2));
    }
  );

  // 7. memory_pipeline (declarative JSON batch — ZERO eval!)
  server.tool(
    'memory_pipeline',
    'Execute a multi-step declarative memory chain (search -> related -> read_turns -> filter -> showcase -> media_search -> project_fields) server-side in ONE tool call (zero eval/code execution). Keeps intermediate dumps out of model context. Supports filter.question zero-output-token scoring when byok-gemini is configured.',
    {
      steps: z.array(z.record(z.any())).min(1).max(10).describe('Ordered list of declarative step objects, each with an `op` field: search | related | read_turns | showcase | media_search | filter | project_fields'),
    },
    async (args) => {
      scheduleBackgroundSync();
      const cfg = getCfg();
      const res = await executeMemoryPipeline(db, cfg, args.steps, {
        decideFilter: createPipelineDecideFilter(cfg),
      });
      return asTextResult(JSON.stringify(res, null, 2), !res.ok);
    }
  );

  // 8. memory_status
  server.tool(
    'memory_status',
    'Inspect CrossMem index health, indexed sessions/turns per IDE (AntiGravity, Codex, Claude), detected Desktop apps, Chronicle provider status (zero secrets), and optionally trigger an incremental or full reindex.',
    {
      reindex: z.boolean().optional().describe('Run indexing right now (default: false)'),
      force: z.boolean().optional().describe('Full rebuild when reindex=true (default: false, incremental)'),
      sources: z.array(z.enum(['agy', 'codex', 'claude'])).optional().describe('Limit reindex to selected IDEs'),
    },
    async (args) => {
      const cfg = getCfg();
      let indexReport = null;
      if (args.reindex) {
        indexReport = indexAllSources(db, cfg, { force: Boolean(args.force), sources: args.sources });
        lastSyncMs = Date.now();
      }
      const payload = {
        ok: true,
        version: CROSSMEM_VERSION,
        database: getDatabaseStats(db, dbPath),
        media: getMediaStats(db),
        enabledSources: cfg.enabledSources,
        strictWorkspace: cfg.strictWorkspace,
        showcasePreset: cfg.showcasePreset,
        provider: getProviderStatus(cfg),
        desktopApps: detectDesktopApps(cfg),
        ...(indexReport ? { reindex: { elapsedMs: indexReport.elapsedMs, totals: indexReport.totals, bySource: indexReport.bySource } } : {}),
      };
      return asTextResult(JSON.stringify(payload, null, 2));
    }
  );

  return { server, db, dbPath };
}

export async function startStdioMcpServer(opts = {}) {
  const { server, db } = createCrossmemServer(opts);
  const transport = new StdioServerTransport();
  await server.connect(transport);
  const cleanup = () => {
    try { db.close(); } catch {}
    process.exit(0);
  };
  process.on('SIGINT', cleanup);
  process.on('SIGTERM', cleanup);
  process.stdin.on('end', cleanup);
}
