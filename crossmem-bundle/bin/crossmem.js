#!/usr/bin/env node
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildChronicleShowcase, buildDeltaShowcase, buildLocalPreTurnRadar } from '../src/chronicle.js';
import { resolveProjectKey } from '../src/project_key.js';
import { extractSmartCompactPlan, prepareCompactDigest } from '../src/compact.js';
import { getPaths, loadConfig } from '../src/config.js';
import { getDatabaseStats, openDatabase } from '../src/db.js';
import { CROSSMEM_VERSION, startStdioMcpServer } from '../src/mcp_server.js';
import { enrichPendingMedia, getMediaStats, scanMediaSources } from '../src/media_indexer.js';
import { indexAllSources } from '../src/parsers/index.js';
import { getProviderStatus, importKeysFromToolkit, refinePreTurnRadarWithDecisions, runAsyncCrystallizer, runPreTurnRadar } from '../src/providers.js';
import { searchMemory } from '../src/search.js';
import { configureDesktopApps, detectDesktopApps } from '../src/setup.js';
import { DEFAULT_WEBUI_PORT, startWebUiServer } from '../src/webui.js';
import { DEFAULT_HUD_PORT, getHudStatus, spawnWindowsHudCompanion, startHudServer, stopHudInstance } from '../src/hud.js';

const __filename = fileURLToPath(import.meta.url);
const args = process.argv.slice(2);
const cmd = (args[0] || '').toLowerCase();

function getFlag(name, fallback = '') {
  const idx = args.indexOf(name);
  if (idx !== -1 && idx + 1 < args.length) return args[idx + 1];
  return fallback;
}

function hasFlag(name) {
  return args.includes(name);
}

async function readStdinText() {
  if (process.stdin.isTTY) return '';
  const chunks = [];
  for await (const c of process.stdin) chunks.push(c);
  return Buffer.concat(chunks).toString('utf8');
}

async function main() {
  // Default (no subcommand or `serve`): stdio MCP server for AntiGravity, Codex, Claude Desktop
  if (!cmd || cmd === 'serve') {
    await startStdioMcpServer();
    return;
  }

  if (cmd === '--version' || cmd === '-v' || cmd === 'version') {
    console.log(`crossmem v${CROSSMEM_VERSION}`);
    return;
  }

  if (cmd === '--help' || cmd === '-h' || cmd === 'help') {
    console.log(`crossmem v${CROSSMEM_VERSION} — One local brain for all your AI coding apps

Usage:
  crossmem                         Start stdio MCP server (8 tools)
  crossmem index [--force] [--sources agy,codex,claude] [--skip-git]
  crossmem search "<query>" [--sources codex] [--scope all|project] [--workspace <name>] [--limit 8]
  crossmem showcase [--workspace <name>] [--preset compact|balanced|deep]
  crossmem compact-prep [--session <uid>] [--workspace <name>] [--full] [--no-media-enrich] [--offline] [--json]
  crossmem media <scan|enrich|stats> [--sources agy,codex] [--limit 10] [--since 7d] [--kinds image,pdf,audio] [--dry-run]
  crossmem ui [--port 39229]       Start local Web UI dashboard on 127.0.0.1
  crossmem hud [on|off|status] [--pin] [--terminals] [--port 39230]   Floating Overlay HUD for Codex / Claude
  crossmem import-keys --from <path/to/byok-secrets.json> [--dry-run]
  crossmem status                  Show DB stats, detected Desktop apps & provider status
  crossmem setup [--dry-run] [--npx] [--targets antigravity,codex,claude]
  crossmem hook --event <UserPromptSubmit|Stop>   Lightweight non-blocking IDE hook router
`);
    return;
  }

  const cfg = loadConfig();
  const { dbPath } = getPaths();

  if (cmd === 'setup') {
    const dryRun = hasFlag('--dry-run');
    const useNpx = hasFlag('--npx');
    const rawTargets = getFlag('--targets');
    const targets = rawTargets ? rawTargets.split(',').map((s) => s.trim()).filter(Boolean) : [];
    const res = configureDesktopApps({ dryRun, useNpx, targets, binScript: path.resolve(__filename) });
    console.log(JSON.stringify(res, null, 2));
    return;
  }

  if (cmd === 'import-keys') {
    const fromPath = getFlag('--from');
    const res = importKeysFromToolkit({ sourcePath: fromPath, dryRun: hasFlag('--dry-run') });
    console.log(JSON.stringify(res, null, 2));
    if (!res.ok) process.exitCode = 1;
    return;
  }

  if (cmd === 'hud') {
    const sub = (args[1] && !args[1].startsWith('--') ? args[1] : 'on').toLowerCase();
    const port = Number(getFlag('--port', String(DEFAULT_HUD_PORT)));
    if (sub === 'status') {
      const st = await getHudStatus(port);
      console.log(JSON.stringify(st, null, 2));
      return;
    }
    if (sub === 'off' || sub === 'stop') {
      const res = await stopHudInstance(port);
      console.log(JSON.stringify(res, null, 2));
      return;
    }
    const existing = await getHudStatus(port);
    if (existing.running) {
      let respawned = null;
      if (!hasFlag('--no-window') && process.platform === 'win32' && !existing.companionAlive) {
        respawned = spawnWindowsHudCompanion({
          port: existing.port,
          pin: hasFlag('--pin') || existing.pinned,
          includeTerminals: hasFlag('--terminals'),
        });
      }
      console.log(JSON.stringify({ ok: true, alreadyRunning: true, ...(respawned ? { respawned } : {}), ...existing }, null, 2));
      return;
    }
    const pin = hasFlag('--pin');
    const includeTerminals = hasFlag('--terminals');
    const noWindow = hasFlag('--no-window');
    const started = await startHudServer({ port, pin });
    started.setShutdownCallback(() => process.exit(0));
    let companion = null;
    if (!noWindow && process.platform === 'win32') {
      companion = spawnWindowsHudCompanion({ port: started.port, pin, includeTerminals });
    }
    console.log(JSON.stringify({ ok: true, url: started.url, port: started.port, pin, companion }, null, 2));
    const onSig = () => {
      try { started.server.close(); } catch {}
      started.cleanup();
      process.exit(0);
    };
    process.on('SIGINT', onSig);
    process.on('SIGTERM', onSig);
    return;
  }

  if (cmd === 'ui' || cmd === 'dashboard') {
    const port = Number(getFlag('--port', String(DEFAULT_WEBUI_PORT)));
    const started = await startWebUiServer({ port, version: CROSSMEM_VERSION });
    console.log(`CrossMem Web UI running locally at ${started.url} (127.0.0.1 only, press Ctrl+C to stop)`);
    const stop = () => {
      started.server.close(() => process.exit(0));
    };
    process.on('SIGINT', stop);
    process.on('SIGTERM', stop);
    return;
  }

  const db = openDatabase(dbPath);
  try {
    if (cmd === 'index') {
      const force = hasFlag('--force');
      const skipGit = hasFlag('--skip-git');
      const rawSrc = getFlag('--sources');
      const sources = rawSrc ? rawSrc.split(',').map((s) => s.trim()).filter(Boolean) : undefined;
      const res = indexAllSources(db, cfg, { force, skipGit, sources });
      console.log(JSON.stringify({
        ok: res.ok,
        elapsedMs: res.elapsedMs,
        totals: res.totals,
        bySource: res.bySource,
      }, null, 2));
      return;
    }

    if (cmd === 'status') {
      console.log(JSON.stringify({
        ok: true,
        version: CROSSMEM_VERSION,
        database: getDatabaseStats(db, dbPath),
        media: getMediaStats(db),
        provider: getProviderStatus(cfg),
        desktopApps: detectDesktopApps(cfg),
      }, null, 2));
      return;
    }

    if (cmd === 'media') {
      const sub = (args[1] || 'stats').toLowerCase();
      if (sub === 'scan') {
        const rawSrc = getFlag('--sources');
        const sources = rawSrc ? rawSrc.split(',').map((s) => s.trim()).filter(Boolean) : undefined;
        const res = scanMediaSources(db, cfg, {
          sources,
          force: hasFlag('--force'),
          includeAgyArtifacts: hasFlag('--artifacts'),
          includeBrowserEvidence: hasFlag('--browser-evidence'),
        });
        console.log(JSON.stringify(res, null, 2));
        return;
      }
      if (sub === 'enrich') {
        const limit = Number(getFlag('--limit', '10'));
        const onlySince = getFlag('--since') || getFlag('--only-since') || '';
        const rawKinds = getFlag('--kinds');
        const kinds = rawKinds ? rawKinds.split(',').map((s) => s.trim()).filter(Boolean) : undefined;
        const workspace = getFlag('--workspace') || undefined;
        const res = await enrichPendingMedia(db, cfg, {
          limit,
          onlySince,
          kinds,
          workspace,
          dryRun: hasFlag('--dry-run'),
        });
        console.log(JSON.stringify(res, null, 2));
        if (!res.ok) process.exitCode = 1;
        return;
      }
      if (sub === 'stats') {
        console.log(JSON.stringify({ ok: true, media: getMediaStats(db) }, null, 2));
        return;
      }
      console.error(`Unknown media subcommand: ${sub}. Use scan | enrich | stats.`);
      process.exitCode = 1;
      return;
    }

    if (cmd === 'compact-prep') {
      const sessionUid = getFlag('--session') || getFlag('--session-uid') || undefined;
      const workspace = getFlag('--workspace') || undefined;
      if (hasFlag('--offline')) {
        const recentTurnsKeep = Number(getFlag('--recent', '4'));
        const res = prepareCompactDigest(db, cfg, { sessionUid, workspace, recentTurnsKeep });
        if (!res.ok) {
          console.error(`Error: ${res.error}`);
          process.exitCode = 1;
          return;
        }
        console.log(hasFlag('--json') ? JSON.stringify(res, null, 2) : res.rendered);
        return;
      }
      const res = await extractSmartCompactPlan(db, cfg, {
        sessionUid,
        workspace,
        fullSession: hasFlag('--full'),
        autoDescribeMedia: !hasFlag('--no-media-enrich'),
        mediaEnrichLimit: Number(getFlag('--media-limit', '6')),
      });
      if (!res.ok) {
        console.error(`Error: ${res.error}`);
        process.exitCode = 1;
        return;
      }
      console.log(hasFlag('--json') ? JSON.stringify(res, null, 2) : res.rendered);
      return;
    }

    if (cmd === 'search') {
      const query = args[1] && !args[1].startsWith('--') ? args[1] : getFlag('--query');
      const rawSrc = getFlag('--sources');
      const sources = rawSrc ? rawSrc.split(',').map((s) => s.trim()).filter(Boolean) : undefined;
      const scope = getFlag('--scope') || undefined;
      const workspace = getFlag('--workspace') || undefined;
      const limit = Number(getFlag('--limit', '8'));
      const res = searchMemory(db, cfg, { query, sources, scope, workspace, limit });
      console.log(JSON.stringify(res, null, 2));
      return;
    }

    if (cmd === 'showcase') {
      const workspace = getFlag('--workspace') || undefined;
      const preset = getFlag('--preset') || undefined;
      const res = buildChronicleShowcase(db, cfg, { workspace, preset, includeArchived: hasFlag('--archived') });
      console.log(res.ok ? res.rendered : `Error: ${res.error}`);
      return;
    }

    if (cmd === 'hook') {
      if (process.env.CROSSMEM_INTERNAL_CALL === '1') {
        console.log('{}');
        return;
      }
      const event = getFlag('--event', 'PreInvocation');
      const rawIn = await readStdinText();
      let payload = {};
      if (rawIn.trim()) {
        try { payload = JSON.parse(rawIn); } catch {}
      }
      const injectMode = String(cfg.chronicle?.injectMode || 'on_demand');
      const convId = String(payload.conversationId || payload.sessionUid || '').trim();
      const sessionUid = convId && !convId.includes(':') ? `agy:${convId}` : convId;
      const wsPath = (Array.isArray(payload.workspacePaths) && payload.workspacePaths[0])
        ? String(payload.workspacePaths[0])
        : String(payload.projectKey || payload.workspace || payload.cwd || '').trim();
      let projectKey = '';
      if (sessionUid) {
        const sr = db.prepare('SELECT project_key FROM sessions WHERE session_uid = ? LIMIT 1').get(sessionUid);
        if (sr?.project_key && sr.project_key !== 'global-unassigned') projectKey = sr.project_key;
      }
      if (!projectKey && wsPath) {
        try {
          projectKey = resolveProjectKey(wsPath).projectKey;
        } catch {
          projectKey = resolveProjectKey(wsPath, { skipGit: true }).projectKey;
        }
      }
      if (!projectKey && sessionUid) {
        const sr = db.prepare('SELECT project_key FROM sessions WHERE session_uid = ? LIMIT 1').get(sessionUid);
        projectKey = sr?.project_key || 'global-unassigned';
      }
      if (!projectKey) projectKey = 'global-unassigned';

      const emitAgyInject = (msg) => {
        if (!msg) { console.log('{}'); return; }
        console.log(JSON.stringify({
          injectSteps: [{ systemMessage: { systemMessage: msg } }],
          terminationBehavior: '',
        }));
      };

      const computeMaterialSig = (renderedText) => {
        const stripCosmetic = String(renderedText || '')
          .replace(/\[шаги?\s+#[0-9,\s#]+\]/gi, '')
          .replace(/^Lineage:.*обновлено\s*\([^)]*\)\s*$/gm, '')
          .replace(/\s+/g, ' ')
          .trim();
        return crypto.createHash('sha256').update(stripCosmetic).digest('hex').slice(0, 16);
      };

      const recordHookTelemetry = (evName, scObj, optsMeta = {}) => {
        try {
          const locksDir = getPaths().locksDir;
          fs.mkdirSync(locksDir, { recursive: true });
          const sp = path.join(locksDir, 'hook-radar-state.json');
          let hs = {};
          if (fs.existsSync(sp)) hs = JSON.parse(fs.readFileSync(sp, 'utf8')) || {};
          const nowMs = Date.now();
          const stateKey = sessionUid || projectKey;
          const prevMeta = hs[stateKey] || {};
          const skipped = Boolean(optsMeta.skippedUnchanged);
          const rInfo = optsMeta.radarInfo || null;
          const qPrev = String(optsMeta.queryPreview || '').replace(/\s+/g, ' ').trim().slice(0, 140);
          const writeJsonAtomic = (filePath, obj) => {
            const tmpPath = `${filePath}.tmp-${process.pid}-${Math.random().toString(16).slice(2, 8)}`;
            try {
              fs.writeFileSync(tmpPath, JSON.stringify(obj), 'utf8');
              fs.renameSync(tmpPath, filePath);
            } catch {
              try { fs.unlinkSync(tmpPath); } catch {}
              fs.writeFileSync(filePath, JSON.stringify(obj), 'utf8');
            }
          };
          const pruneLruMap = (obj, maxKeys, ttlMs = 14 * 86400_000) => {
            const entries = Object.keys(obj)
              .filter((k) => k !== '_latest')
              .map((k) => [k, Number(obj[k]?.lastCheckedTs || obj[k]?.ts || 0)]);
            for (const [k, tsVal] of entries) {
              if (ttlMs > 0 && tsVal > 0 && (nowMs - tsVal) > ttlMs) delete obj[k];
            }
            const alive = Object.keys(obj)
              .filter((k) => k !== '_latest')
              .sort((a, b) => Number(obj[b]?.lastCheckedTs || obj[b]?.ts || 0) - Number(obj[a]?.lastCheckedTs || obj[a]?.ts || 0));
            for (const k of alive.slice(maxKeys)) delete obj[k];
          };
          const isFullBaseline = Boolean(!skipped && !optsMeta.deltaMode);
          const prevSinceFull = Number(prevMeta.turnsSinceFullBaseline || 0);
          const isIsolatedChat = Boolean(scObj?.memoryPolicy?.isChatIsolated);
          const telemetryMeta = {
            // Preserve the LAST ACTUALLY INJECTED digest/materialSig when skipping unchanged delta turns
            digest: skipped ? String(prevMeta.digest || '') : (optsMeta.digest !== undefined ? String(optsMeta.digest) : String(prevMeta.digest || '')),
            lastQueryHash: optsMeta.queryHash || String(prevMeta.lastQueryHash || ''),
            ts: skipped ? Number(prevMeta.ts || nowMs) : nowMs,
            lastCheckedTs: nowMs,
            event: evName,
            projectKey,
            sessionUid: sessionUid || '',
            p1: Number(scObj?.counts?.plane1 || 0) + Number(scObj?.counts?.handoffs || 0),
            p2: Number(scObj?.counts?.plane2 || 0),
            p3: Number(scObj?.counts?.plane3 || 0),
            revived: Number(rInfo?.revivedCount || 0),
            approxTokens: Number(scObj?.approxTokens || 0),
            queryPreview: qPrev || String(prevMeta.queryPreview || ''),
            skippedUnchanged: skipped,
            activated: Array.isArray(rInfo?.activated) ? rInfo.activated.slice(0, 8) : [],
            revivedIds: Array.isArray(rInfo?.revivedIds) ? rInfo.revivedIds.slice(0, 8) : [],
            excluded: Array.isArray(rInfo?.excluded) ? rInfo.excluded.slice(0, 8) : [],
            semanticUsed: Boolean(rInfo?.semanticUsed),
            semanticMs: Number(rInfo?.semanticMs || 0),
            materialSig: skipped ? String(prevMeta.materialSig || '') : (optsMeta.materialSig !== undefined ? String(optsMeta.materialSig) : String(prevMeta.materialSig || '')),
            turnsSinceInject: skipped ? (Number(prevMeta.turnsSinceInject || 0) + 1) : 0,
            turnsSinceFullBaseline: isFullBaseline ? 0 : (prevSinceFull + 1),
            lastCheckpointSig: optsMeta.checkpointSig !== undefined ? String(optsMeta.checkpointSig) : String(prevMeta.lastCheckpointSig || ''),
            policySig: optsMeta.policySig !== undefined ? String(optsMeta.policySig) : String(prevMeta.policySig || ''),
            isChatIsolated: isIsolatedChat,
            deltaMode: Boolean(optsMeta.deltaMode),
          };
          // Store delta baseline maps ONLY on session-scoped entries; NEVER mirror isolated chats onto projectKey/_latest!
          if (stateKey) {
            hs[stateKey] = sessionUid
              ? {
                  ...telemetryMeta,
                  injectedVersions: skipped ? (prevMeta.injectedVersions || {}) : (optsMeta.injectedVersions || prevMeta.injectedVersions || {}),
                  tocMap: skipped ? (prevMeta.tocMap || {}) : (optsMeta.tocMap || prevMeta.tocMap || {}),
                }
              : telemetryMeta;
          }
          if (!isIsolatedChat) {
            if (projectKey && projectKey !== stateKey) hs[projectKey] = telemetryMeta;
            hs._latest = telemetryMeta;
          }
          pruneLruMap(hs, 80);
          writeJsonAtomic(sp, hs);

          // Save exact last injected Markdown snapshot for transparent "What the agent sees" inspection
          const snapPath = path.join(locksDir, 'hook-last-context.json');
          let snaps = {};
          if (fs.existsSync(snapPath)) {
            try { snaps = JSON.parse(fs.readFileSync(snapPath, 'utf8')) || {}; } catch { snaps = {}; }
          }
          const prevSnap = snaps[stateKey] || {};
          const clearEmpty = Boolean(optsMeta.clearSnapshot);
          const snap = skipped && prevSnap.rendered
            ? { ...prevSnap, lastCheckedTs: nowMs, skippedUnchanged: true, queryPreview: qPrev || prevSnap.queryPreview || '' }
            : { ...telemetryMeta, rendered: clearEmpty ? '' : String(scObj?.rendered || '').slice(0, 28_000) };
          if (snap.rendered || clearEmpty) {
            if (stateKey) snaps[stateKey] = snap;
            if (!isIsolatedChat) {
              if (projectKey && projectKey !== stateKey) snaps[projectKey] = snap;
              snaps._latest = snap;
            }
            pruneLruMap(snaps, 24);
            writeJsonAtomic(snapPath, snaps);
          }
        } catch {}
      };

      const getSessionCheckpointSig = (sUid) => {
        if (!sUid) return '';
        let dbMax = 0;
        let liveTailMark = '';
        try {
          const row = db.prepare(
            `SELECT COALESCE(MAX(turn_index), 0) AS m FROM messages WHERE session_uid = ? AND role = 'checkpoint'`
          ).get(sUid);
          dbMax = Number(row?.m || 0);
        } catch {}
        // Also scan tail (max 96 KB) of live AGY transcript.jsonl to catch auto-compaction immediately
        // before background indexing has run!
        try {
          let tPath = '';
          const sRow = db.prepare('SELECT file_path FROM sessions WHERE session_uid = ?').get(sUid);
          if (sRow?.file_path && String(sRow.file_path).endsWith('transcript.jsonl')) {
            tPath = String(sRow.file_path);
          } else if (String(sUid).startsWith('agy:')) {
            const cid = String(sUid).slice(4);
            if (/^[0-9a-f-]{32,40}$/i.test(cid)) {
              tPath = path.join(os.homedir(), '.gemini', 'antigravity', 'brain', cid, '.system_generated', 'logs', 'transcript.jsonl');
            }
          }
          if (tPath && fs.existsSync(tPath)) {
            const st = fs.statSync(tPath);
            const readLen = Math.min(st.size, 98_304);
            if (readLen > 0) {
              const fd = fs.openSync(tPath, 'r');
              try {
                const buf = Buffer.alloc(readLen);
                fs.readSync(fd, buf, 0, readLen, st.size - readLen);
                const lines = buf.toString('utf8').split(/\r?\n/);
                for (let i = lines.length - 1; i >= 0; i--) {
                  const ln = lines[i];
                  if (!ln || !ln.includes('"CHECKPOINT"')) continue;
                  try {
                    const obj = JSON.parse(ln);
                    if (obj?.type === 'CHECKPOINT') {
                      const mark = obj.step_index ?? obj.step ?? obj.timestamp ?? obj.created_at ?? '';
                      if (mark !== '') liveTailMark = String(mark);
                      break;
                    }
                  } catch {}
                }
              } finally {
                fs.closeSync(fd);
              }
            }
          }
        } catch {}
        return `${dbMax}|${liveTailMark}`;
      };

      if (event === 'SessionStart') {
        if (injectMode === 'on_demand' || !projectKey) { console.log('{}'); return; }
        if (sessionUid) {
          try {
            const subRow = db.prepare('SELECT is_subagent FROM sessions WHERE session_uid = ? LIMIT 1').get(sessionUid);
            if (subRow && Number(subRow.is_subagent) === 1) { console.log('{}'); return; }
          } catch {}
        }
        const sc = buildChronicleShowcase(db, cfg, { workspace: projectKey, sessionUid, preset: 'compact', stablePrefix: true });
        const totalOpen = (sc.counts?.plane1 || 0) + (sc.counts?.plane2 || 0) + (sc.counts?.plane3 || 0) + (sc.counts?.handoffs || 0);
        if (sc.ok && totalOpen > 0) {
          const digest = crypto.createHash('sha256').update(sc.rendered).digest('hex').slice(0, 16);
          const materialSig = computeMaterialSig(sc.rendered);
          recordHookTelemetry('SessionStart', sc, {
            digest,
            materialSig,
            injectedVersions: sc.injectedVersions || {},
            tocMap: sc.tocMap || {},
            checkpointSig: getSessionCheckpointSig(sessionUid),
            policySig: String(sc.policySig || ''),
            deltaMode: false,
          });
          emitAgyInject(sc.rendered);
        } else {
          console.log('{}');
        }
        return;
      }

      if (event === 'UserPromptSubmit' || event === 'PreInvocation') {
        if (injectMode !== 'every_turn' || !projectKey) { console.log('{}'); return; }
        // Skip subagent sessions so helper subagents never eat main-project memory tokens!
        if (sessionUid) {
          try {
            const subRow = db.prepare('SELECT is_subagent FROM sessions WHERE session_uid = ? LIMIT 1').get(sessionUid);
            if (subRow && Number(subRow.is_subagent) === 1) { console.log('{}'); return; }
          } catch {}
        }
        const queryText = String(payload.lastUserInput || payload.prompt || '').trim();
        const queryHash = queryText
          ? crypto.createHash('sha256').update(queryText).digest('hex').slice(0, 16)
          : '';
        const statePath = path.join(getPaths().locksDir, 'hook-radar-state.json');
        let hState = {};
        try { if (fs.existsSync(statePath)) hState = JSON.parse(fs.readFileSync(statePath, 'utf8')) || {}; } catch {}
        const stateKey = sessionUid || projectKey;
        const prev = hState[stateKey];

        // Avoid re-running inside multi-tool loops AND on subagent/background system wakeups
        // where no new user message arrived (even if invocationNum resets to 1!),
        // while ALWAYS firing on a genuinely new user prompt!
        const invNum = Number(payload.invocationNum || 1);
        const isSameUserTurn = Boolean(queryHash && prev && prev.lastQueryHash === queryHash);
        const isInternalWakeup = Boolean(!queryHash && prev && (prev.lastCheckedTs || prev.ts || prev.digest));
        if (isSameUserTurn || isInternalWakeup || (invNum > 1 && !queryHash)) {
          console.log('{}');
          return;
        }

        let prevAsst = String(payload.prevAssistantText || '').trim();
        if (!prevAsst && sessionUid) {
          try {
            const lastA = db.prepare(
              `SELECT text FROM messages WHERE session_uid = ? AND role = 'assistant' ORDER BY turn_index DESC LIMIT 1`
            ).get(sessionUid);
            if (lastA?.text) prevAsst = String(lastA.text).slice(-1000);
          } catch {}
        }

        // Ultra-fast synchronous local Graph + FTS5 Pre-Turn Radar (<25ms, 0 API latency!)
        let radarInfo = null;
        if (cfg.chronicle?.radarEnabled !== false && queryText) {
          radarInfo = buildLocalPreTurnRadar(db, cfg, {
            projectKey,
            sessionUid: sessionUid || `agy:hook-${projectKey}`,
            queryText,
            prevAssistantText: prevAsst,
            persist: true,
          });
          // Optional fast semantic refinement via gemini-decision-1 (~200-400ms, 0 output tokens):
          // catches pure synonyms AND filters out false keyword/archive revivals!
          if (
            process.env.CROSSMEM_SKIP_SEMANTIC_RADAR !== '1'
            && cfg.chronicle?.radarSemantic !== false
            && cfg.chronicle?.provider === 'byok-gemini'
          ) {
            try {
              const refined = await refinePreTurnRadarWithDecisions(db, cfg, {
                projectKey,
                sessionUid: sessionUid || `agy:hook-${projectKey}`,
                queryText,
                prevAssistantText: prevAsst,
                localReport: radarInfo,
                timeoutMs: Number(cfg.chronicle?.radarSemanticTimeoutMs || 1200),
                persist: true,
              });
              if (refined && refined.ok) radarInfo = refined;
            } catch {}
          }
        }

        const sc = buildChronicleShowcase(db, cfg, {
          workspace: projectKey,
          sessionUid: sessionUid || `agy:hook-${projectKey}`,
          preset: 'compact',
          stablePrefix: true,
        });
        const totalOpen = (sc.counts?.plane1 || 0) + (sc.counts?.plane2 || 0) + (sc.counts?.plane3 || 0) + (sc.counts?.handoffs || 0);
        const curCheckpointSig = getSessionCheckpointSig(sessionUid);
        const prevCheckpointSig = String(prev?.lastCheckpointSig || '');
        const checkpointAdvanced = Boolean(
          sessionUid && prevCheckpointSig && curCheckpointSig && curCheckpointSig !== prevCheckpointSig
          && (
            Number(curCheckpointSig.split('|')[0] || 0) > Number(prevCheckpointSig.split('|')[0] || 0)
            || (curCheckpointSig.split('|')[1] && curCheckpointSig.split('|')[1] !== prevCheckpointSig.split('|')[1])
          )
        );
        const periodicRefreshDue = Number(prev?.turnsSinceFullBaseline || 0) >= 25;
        const curPolicySig = String(sc.policySig || '');
        const prevPolicySig = String(prev?.policySig || '');
        const policyChanged = Boolean(sessionUid && prevPolicySig && curPolicySig && curPolicySig !== prevPolicySig);
        // 2-Tier Lossless Delta-Only PreInvocation:
        // - First turn of session, post-compaction (flag OR new CHECKPOINT), memory scope/sources switch,
        //   or 25-turn safety refresh: emit full L1 Map + whole lossless L3 focus.
        // - Subsequent turns: emit ONLY delta (newly radar-lifted/revived or updated cards in FULL lossless L3
        //   + added/closed L1 TOC lines). Unchanged turn -> {} (0 prompt tokens, 0 cache churn!).
        const isCompactionReset = Boolean(payload.compacted || payload.isPostCompaction || checkpointAdvanced || periodicRefreshDue || policyChanged);
        const prevHasToc = Boolean(sessionUid && prev && prev.tocMap && typeof prev.tocMap === 'object' && !Array.isArray(prev.tocMap) && Object.keys(prev.tocMap).length > 0);
        if (!sc.ok || (totalOpen === 0 && !prevHasToc && !policyChanged)) { console.log('{}'); return; }
        const hasBaseline = Boolean(!isCompactionReset && prevHasToc);
        if (totalOpen === 0 && !hasBaseline) {
          if (policyChanged) {
            recordHookTelemetry(event, { ...sc, rendered: '', approxTokens: 0 }, {
              digest: '',
              materialSig: '',
              queryHash,
              queryPreview: queryText,
              radarInfo,
              skippedUnchanged: false,
              injectedVersions: {},
              tocMap: {},
              checkpointSig: curCheckpointSig,
              policySig: curPolicySig,
              clearSnapshot: true,
              deltaMode: false,
            });
          }
          console.log('{}');
          return;
        }
        const digest = crypto.createHash('sha256').update(sc.rendered).digest('hex').slice(0, 16);
        const materialSig = computeMaterialSig(sc.rendered);

        let outRendered = sc.rendered;
        let outTokens = sc.approxTokens;
        let nextVers = sc.injectedVersions || {};
        let nextToc = sc.tocMap || {};
        let isDelta = false;

        if (hasBaseline) {
          const delta = buildDeltaShowcase(sc, prev.injectedVersions || {}, prev.tocMap || {});
          if (delta.unchanged) {
            recordHookTelemetry(event, { ...sc, approxTokens: 0 }, {
              digest,
              materialSig,
              queryHash,
              queryPreview: queryText,
              radarInfo,
              checkpointSig: curCheckpointSig,
              policySig: curPolicySig,
              deltaMode: true,
              skippedUnchanged: true,
            });
            console.log('{}');
            return;
          }
          outRendered = delta.rendered;
          outTokens = delta.approxTokens;
          nextVers = delta.injectedVersions;
          nextToc = delta.tocMap;
          isDelta = true;
        }

        const outObj = { ...sc, rendered: outRendered, approxTokens: outTokens };
        recordHookTelemetry(event, outObj, {
          digest,
          materialSig,
          queryHash,
          queryPreview: queryText,
          radarInfo,
          skippedUnchanged: false,
          injectedVersions: nextVers,
          tocMap: nextToc,
          checkpointSig: curCheckpointSig,
          policySig: curPolicySig,
          deltaMode: isDelta,
        });

        if (event === 'UserPromptSubmit') {
          console.log(JSON.stringify({ additionalContext: outRendered }));
        } else {
          emitAgyInject(outRendered);
        }
        return;
      }

      if (event === 'Stop' || event === 'PostInvocation') {
        indexAllSources(db, cfg, { skipGit: true });
        if (cfg.chronicle?.provider !== 'off' && cfg.chronicle?.recordEnabled !== false && projectKey && (payload.userText || payload.assistantText)) {
          await runAsyncCrystallizer(db, cfg, {
            projectKey,
            sessionUid,
            source: payload.source || 'agy',
            prevAssistantText: String(payload.prevAssistantText || ''),
            userText: String(payload.userText || ''),
            assistantText: String(payload.assistantText || ''),
            turnIndex: Number(payload.turnIndex || 0),
          });
        }
        console.log('{}');
      }
      return;
    }

    console.error(`Unknown command: ${cmd}. Run "crossmem --help".`);
    process.exitCode = 1;
  } finally {
    db.close();
  }
}

main().catch((err) => {
  console.error(err?.message || err);
  process.exit(1);
});
