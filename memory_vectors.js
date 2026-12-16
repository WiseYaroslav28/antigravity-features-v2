import fs from 'fs';
import path from 'path';
import os from 'os';
import crypto from 'crypto';
import { spawn } from 'child_process';
import { pathToFileURL } from 'url';

const ANTIGRAVITY_SUMMARIES_DB = path.join(os.homedir(), '.gemini', 'antigravity', 'conversation_summaries.db');
const VECTOR_SCHEMA_VERSION = 1;
const IDLE_DISPOSE_MS = 3 * 60 * 1000;
const ONNX_LOCK_STALE_MS = 30 * 60 * 1000;

function isPidAliveSafe(pid) {
  const n = Number(pid);
  if (!Number.isInteger(n) || n <= 0) return false;
  try {
    process.kill(n, 0);
    return true;
  } catch (err) {
    return Boolean(err && err.code === 'EPERM');
  }
}

function getSharedOnnxLockPath() {
  const cmHome = (process.env.CROSSMEM_HOME || '').trim() || path.join(os.homedir(), '.crossmem');
  const locksDir = path.join(cmHome, 'locks');
  try { fs.mkdirSync(locksDir, { recursive: true }); } catch {}
  return path.join(locksDir, 'onnx-indexing.lock');
}

async function acquireSharedOnnxLock(modelProfile = '', waitMs = 90000) {
  const lockPath = getSharedOnnxLockPath();
  const token = `${process.pid}-${Date.now()}-${crypto.randomBytes(4).toString('hex')}`;
  const deadline = Date.now() + Math.max(0, Number(waitMs) || 0);
  while (true) {
    if (runtimeState.abortRequested) return { acquired: false, aborted: true, lockPath };
    const payload = JSON.stringify({ pid: process.pid, owner: 'antigravity-features', modelProfile, startedAt: Date.now(), token }) + '\n';
    try {
      const fd = fs.openSync(lockPath, 'wx', 0o600);
      try { fs.writeFileSync(fd, payload, 'utf8'); } finally { fs.closeSync(fd); }
      return { acquired: true, lockPath, token };
    } catch (err) {
      if (err?.code !== 'EEXIST') return { acquired: false, lockPath };
      let stale = false;
      let holderPid = 0;
      try {
        const raw = JSON.parse(fs.readFileSync(lockPath, 'utf8'));
        holderPid = Number(raw?.pid || 0);
        const ageMs = Date.now() - Number(raw?.startedAt || 0);
        if (!isPidAliveSafe(holderPid) || ageMs > ONNX_LOCK_STALE_MS) stale = true;
      } catch {
        try {
          if ((Date.now() - fs.statSync(lockPath).mtimeMs) > 10000) stale = true;
        } catch {
          stale = true;
        }
      }
      if (stale) {
        try { fs.unlinkSync(lockPath); } catch {}
        continue;
      }
      if (Date.now() >= deadline) return { acquired: false, deferred: true, lockPath, lockedByPid: holderPid };
      await new Promise((r) => setTimeout(r, 600));
    }
  }
}

function releaseSharedOnnxLock(handle) {
  if (!handle || !handle.acquired || !handle.lockPath) return;
  try {
    const raw = JSON.parse(fs.readFileSync(handle.lockPath, 'utf8'));
    if (raw?.token === handle.token) fs.unlinkSync(handle.lockPath);
  } catch {}
}

export const VECTOR_PROFILES = {
  'gemma-2': {
    id: 'gemma-2',
    label: 'EmbeddingGemma 2 (Gemma 4 · 8K)',
    repo: 'onnx-community/embeddinggemma-2-ONNX',
    dtype: 'q4',
    textOnlyModel: true,
    pooling: 'mean',
    dim: 768,
    approxMB: 180,
    minCosine: 0.61,
    strongCosine: 0.665,
    maxGapFromTop: 0.14,
    batchSize: 2,
    formatQuery: (q) => `task: search result | query: ${q}`,
    formatDoc: (title, body) => `title: ${title || 'none'} | text: ${body}`
  },
  'bge-m3': {
    id: 'bge-m3',
    label: 'BGE-M3 568M (1024d 8-bit · 8K)',
    repo: 'Xenova/bge-m3',
    dtype: 'q8',
    textOnlyModel: false,
    pooling: 'cls',
    dim: 1024,
    approxMB: 545,
    minCosine: 0.45,
    strongCosine: 0.52,
    maxGapFromTop: 0.16,
    batchSize: 2,
    formatQuery: (q) => String(q || ''),
    formatDoc: (title, body) => `${title ? title + '. ' : ''}${body}`
  }
};

export function normalizeVectorProfile(raw) {
  const key = String(raw || '').trim().toLowerCase();
  return VECTOR_PROFILES[key] ? key : 'gemma-2';
}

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

const runtimeState = {
  phase: 'idle', // 'idle' | 'installing_runtime' | 'downloading_model' | 'indexing' | 'ready' | 'error'
  activeProfile: 'gemma-2',
  downloadPct: 0,
  downloadFile: '',
  indexedDocs: 0,
  totalDocs: 0,
  indexPct: 0,
  lastError: null,
  lastSyncAt: 0,
  abortRequested: false
};

let __installPromise = null;
let __indexPromise = null;
let __loadedPipeline = null;
let __loadedProfileId = null;
let __idleDisposeTimer = null;
let __transformersMod = null;
let __vectorCache = {
  dbPath: '',
  modelId: '',
  mtimeMs: 0,
  rows: []
};

function getTransformersPkgPath(runtimeDir) {
  return path.join(runtimeDir, 'node_modules', '@huggingface', 'transformers', 'package.json');
}

export function isVectorRuntimeInstalled(runtimeDir) {
  try {
    const pkgPath = getTransformersPkgPath(runtimeDir);
    if (!fs.existsSync(pkgPath)) return false;
    const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf8'));
    const maj = parseInt(String(pkg?.version || '0').split('.')[0], 10);
    return Number.isFinite(maj) && maj >= 4;
  } catch (e) {
    return false;
  }
}

export function isModelCachedLocally(runtimeDir, profileId) {
  const prof = VECTOR_PROFILES[normalizeVectorProfile(profileId)];
  try {
    const modelDir = path.join(runtimeDir, 'models', ...prof.repo.split('/'));
    const onnxDir = path.join(modelDir, 'onnx');
    if (!fs.existsSync(onnxDir)) return false;
    const files = fs.readdirSync(onnxDir);
    return files.some((f) => f.endsWith('.onnx'));
  } catch (e) {
    return false;
  }
}

function pruneForeignOnnxBinaries(runtimeDir) {
  try {
    const binRoot = path.join(runtimeDir, 'node_modules', 'onnxruntime-node', 'bin');
    if (!fs.existsSync(binRoot)) return;
    const keepPlatform = process.platform;
    const keepArch = process.arch;
    for (const napiDir of fs.readdirSync(binRoot)) {
      const napiPath = path.join(binRoot, napiDir);
      if (!fs.statSync(napiPath).isDirectory()) continue;
      for (const platDir of fs.readdirSync(napiPath)) {
        const platPath = path.join(napiPath, platDir);
        if (!fs.statSync(platPath).isDirectory()) continue;
        if (platDir !== keepPlatform) {
          fs.rmSync(platPath, { recursive: true, force: true });
        } else {
          for (const archDir of fs.readdirSync(platPath)) {
            if (archDir !== keepArch) {
              fs.rmSync(path.join(platPath, archDir), { recursive: true, force: true });
            }
          }
        }
      }
    }
  } catch (e) {}
}

async function loadTransformersModule(runtimeDir) {
  if (__transformersMod) return __transformersMod;
  const pkgPath = getTransformersPkgPath(runtimeDir);
  if (!fs.existsSync(pkgPath)) {
    throw new Error('Vector runtime is not installed');
  }
  const directNodeEntry = path.join(runtimeDir, 'node_modules', '@huggingface', 'transformers', 'dist', 'transformers.node.mjs');
  let entryPath = directNodeEntry;
  if (!fs.existsSync(entryPath)) {
    const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf8'));
    const exp = pkg.exports && pkg.exports['.'];
    const rel = (typeof exp === 'string'
      ? exp
      : (exp && (exp.node?.import || exp.import || exp.default))) || pkg.main || 'dist/transformers.node.mjs';
    entryPath = path.join(runtimeDir, 'node_modules', '@huggingface', 'transformers', rel);
  }
  __transformersMod = await import(pathToFileURL(entryPath).href);
  return __transformersMod;
}

function bumpIdleDisposeTimer() {
  if (__idleDisposeTimer) clearTimeout(__idleDisposeTimer);
  __idleDisposeTimer = setTimeout(() => {
    void disposeLoadedPipeline();
  }, IDLE_DISPOSE_MS);
  if (typeof __idleDisposeTimer.unref === 'function') __idleDisposeTimer.unref();
}

export async function disposeLoadedPipeline() {
  if (__idleDisposeTimer) {
    clearTimeout(__idleDisposeTimer);
    __idleDisposeTimer = null;
  }
  const pipe = __loadedPipeline;
  __loadedPipeline = null;
  __loadedProfileId = null;
  if (pipe && typeof pipe.dispose === 'function') {
    try { await pipe.dispose(); } catch (e) {}
  }
}

function l2NormalizeFloat32(arr) {
  const out = new Float32Array(arr.length);
  let sumSq = 0;
  for (let i = 0; i < arr.length; i++) {
    const v = Number(arr[i]) || 0;
    out[i] = v;
    sumSq += v * v;
  }
  const norm = Math.sqrt(sumSq);
  if (norm > 1e-8) {
    for (let i = 0; i < out.length; i++) out[i] /= norm;
  }
  return out;
}

async function createOnnxFeatureExtractor(tf, prof, progressCb) {
  if (prof.textOnlyModel && tf.AutoConfig && tf.AutoTokenizer && tf.AutoModel) {
    const commonOpts = progressCb ? { progress_callback: progressCb } : {};
    const config = await tf.AutoConfig.from_pretrained(prof.repo, commonOpts);
    config.vision_config = null;
    config.audio_config = null;
    const tokenizer = await tf.AutoTokenizer.from_pretrained(prof.repo, commonOpts);
    const model = await tf.AutoModel.from_pretrained(prof.repo, {
      ...commonOpts,
      config,
      dtype: prof.dtype
    });
    const fn = async (textOrList) => {
      const list = Array.isArray(textOrList) ? textOrList.map((s) => String(s || '')) : [String(textOrList || '')];
      const inputs = await tokenizer(list, { padding: true, truncation: true });
      const out = await model(inputs);
      const emb = out?.sentence_embedding || out?.pooler_output || out?.last_hidden_state;
      const rawData = emb?.data || new Float32Array(0);
      const n = list.length;
      const dim = n > 0 ? Math.floor(rawData.length / n) : (prof.dim || 768);
      if (n <= 1) {
        return { data: l2NormalizeFloat32(rawData), dims: [1, dim] };
      }
      const flat = new Float32Array(n * dim);
      for (let k = 0; k < n; k++) {
        flat.set(l2NormalizeFloat32(rawData.subarray(k * dim, (k + 1) * dim)), k * dim);
      }
      return { data: flat, dims: [n, dim] };
    };
    fn.dispose = async () => {
      try { await model.dispose?.(); } catch (e) {}
    };
    return fn;
  }
  const pipe = await tf.pipeline('feature-extraction', prof.repo, {
    dtype: prof.dtype,
    ...(progressCb ? { progress_callback: progressCb } : {})
  });
  const pooling = prof.pooling || 'mean';
  const fn = async (textOrList, callOpts = {}) => pipe(
    Array.isArray(textOrList) ? textOrList.map((s) => String(s || '')) : String(textOrList || ''),
    {
      pooling: callOpts.pooling || pooling,
      normalize: callOpts.normalize !== false,
      truncation: callOpts.truncation !== false,
      ...(callOpts.padding !== undefined ? { padding: callOpts.padding } : {})
    }
  );
  fn.dispose = async () => {
    try { await pipe.dispose?.(); } catch (e) {}
  };
  return fn;
}

async function ensurePipelineLoaded(runtimeDir, profileId, onProgress) {
  const pid = normalizeVectorProfile(profileId);
  const prof = VECTOR_PROFILES[pid];
  if (__loadedPipeline && __loadedProfileId === pid) {
    bumpIdleDisposeTimer();
    return __loadedPipeline;
  }
  await disposeLoadedPipeline();
  const transformers = await loadTransformersModule(runtimeDir);
  const { env } = transformers;
  const cacheDir = path.join(runtimeDir, 'models');
  fs.mkdirSync(cacheDir, { recursive: true });
  env.cacheDir = cacheDir;
  env.allowLocalModels = true;
  env.allowRemoteModels = true;

  const progressCb = (info) => {
    if (!info || typeof info !== 'object') return;
    if (typeof info.progress === 'number' && Number.isFinite(info.progress)) {
      runtimeState.downloadPct = Math.max(0, Math.min(100, Math.round(info.progress)));
    }
    if (info.file) runtimeState.downloadFile = String(info.file);
    if (typeof onProgress === 'function') onProgress(info);
  };

  const loadWithHost = async (remoteHost) => {
    if (remoteHost) env.remoteHost = remoteHost;
    else if (env.remoteHost && env.remoteHost.includes('hf-mirror.com')) {
      env.remoteHost = 'https://huggingface.co/';
    }
    return await createOnnxFeatureExtractor(transformers, prof, progressCb);
  };

  let extractor;
  try {
    extractor = await loadWithHost(null);
  } catch (primaryErr) {
    if (isModelCachedLocally(runtimeDir, pid)) throw primaryErr;
    // Automatic mirror fallback for regions where huggingface.co is throttled/blocked
    extractor = await loadWithHost('https://hf-mirror.com/');
  }

  __loadedPipeline = extractor;
  __loadedProfileId = pid;
  bumpIdleDisposeTimer();
  return extractor;
}

function openVectorDb(sqlite, dbPath, readOnly = false) {
  if (!readOnly) fs.mkdirSync(path.dirname(dbPath), { recursive: true });
  const db = readOnly
    ? new sqlite.DatabaseSync(dbPath, { readOnly: true })
    : new sqlite.DatabaseSync(dbPath);
  if (!readOnly) {
    db.exec(`
      PRAGMA journal_mode = WAL;
      PRAGMA synchronous = NORMAL;
      PRAGMA temp_store = MEMORY;
      CREATE TABLE IF NOT EXISTS vector_meta (
        key TEXT PRIMARY KEY,
        value TEXT NOT NULL
      );
      CREATE TABLE IF NOT EXISTS vector_docs (
        doc_id TEXT PRIMARY KEY,
        conv_id TEXT NOT NULL,
        step_first INTEGER NOT NULL DEFAULT 0,
        step_last INTEGER NOT NULL DEFAULT 0,
        role TEXT NOT NULL DEFAULT 'agent',
        title TEXT NOT NULL DEFAULT '',
        workspace TEXT NOT NULL DEFAULT '',
        updated_at TEXT NOT NULL DEFAULT '',
        mtime_epoch INTEGER NOT NULL DEFAULT 0,
        is_subagent INTEGER NOT NULL DEFAULT 0,
        snippet TEXT NOT NULL DEFAULT '',
        text_hash TEXT NOT NULL DEFAULT '',
        model_id TEXT NOT NULL,
        dim INTEGER NOT NULL,
        vec BLOB NOT NULL
      );
      CREATE INDEX IF NOT EXISTS idx_vdocs_conv ON vector_docs(conv_id);
      CREATE INDEX IF NOT EXISTS idx_vdocs_model ON vector_docs(model_id);
    `);
  }
  return db;
}

function cleanChunkText(raw) {
  if (!raw || typeof raw !== 'string') return '';
  let t = raw;
  const reqM = t.match(/<USER_REQUEST>([\s\S]*?)<\/USER_REQUEST>/i);
  if (reqM) {
    t = reqM[1];
  } else {
    t = t.replace(/<ADDITIONAL_METADATA>[\s\S]*?<\/ADDITIONAL_METADATA>/gi, ' ');
    t = t.replace(/<CONTEXT_SUMMARY>[\s\S]*?<\/CONTEXT_SUMMARY>/gi, ' ');
  }
  t = t.replace(/```[\s\S]*?```/g, ' [code] ');
  t = t.replace(/https?:\/\/\S+/g, ' ');
  return t.replace(/\s+/g, ' ').trim();
}

function parseWorkspaceLabel(workspaceUrisRaw) {
  if (!workspaceUrisRaw || typeof workspaceUrisRaw !== 'string') return '';
  try {
    const arr = JSON.parse(workspaceUrisRaw);
    if (Array.isArray(arr) && arr.length > 0) {
      const norm = decodeURIComponent(String(arr[0] || ''))
        .replace(/^file:\/\/\/?/i, '')
        .replace(/\\/g, '/')
        .replace(/\/+$/, '');
      const segs = norm.split('/').filter(Boolean);
      return segs.length ? segs[segs.length - 1] : '';
    }
  } catch (e) {}
  return '';
}

function parseTimestampEpoch(raw) {
  if (!raw) return 0;
  const dt = new Date(String(raw).trim().replace(' ', 'T'));
  const ms = dt.getTime();
  return Number.isFinite(ms) ? Math.floor(ms / 1000) : 0;
}

function quantizeUnitVectorInt16(floatArr) {
  const len = floatArr.length;
  const i16 = new Int16Array(len);
  for (let i = 0; i < len; i++) {
    let v = Math.round(floatArr[i] * 32767);
    if (v > 32767) v = 32767;
    else if (v < -32767) v = -32767;
    i16[i] = v;
  }
  return Buffer.from(i16.buffer, i16.byteOffset, i16.byteLength);
}

function bufferToInt16Array(buf, dim) {
  if (!buf || buf.byteLength < dim * 2) return null;
  const copy = new Uint8Array(dim * 2);
  copy.set(new Uint8Array(buf.buffer, buf.byteOffset, dim * 2));
  return new Int16Array(copy.buffer);
}

function invalidateVectorCache() {
  __vectorCache = { dbPath: '', modelId: '', mtimeMs: 0, rows: [] };
}

export function resolveNpmInvocation(npmArgs, opts = {}) {
  const platform = opts.platform || process.platform;
  const execPath = opts.execPath || process.execPath;
  const env = opts.env || process.env;
  const exists = opts.existsSync || fs.existsSync;
  const pathMod = platform === 'win32' ? path.win32 : path.posix;
  const execDir = execPath ? pathMod.dirname(execPath) : '';
  const pathSep = platform === 'win32' ? ';' : ':';
  const rawPath = String(env.PATH || env.Path || '');
  const pathDirs = rawPath.split(pathSep).map((s) => s.trim()).filter(Boolean);

  const candidateDirs = [];
  const pushDir = (d) => {
    const clean = String(d || '').trim().replace(/^"+|"+$/g, '');
    if (clean && !candidateDirs.includes(clean)) candidateDirs.push(clean);
  };
  pushDir(execDir);
  if (platform === 'win32') {
    pushDir(env.NVM_SYMLINK);
    if (env.ProgramFiles) pushDir(pathMod.join(env.ProgramFiles, 'nodejs'));
    if (env['ProgramFiles(x86)']) pushDir(pathMod.join(env['ProgramFiles(x86)'], 'nodejs'));
    if (env.LOCALAPPDATA) {
      pushDir(pathMod.join(env.LOCALAPPDATA, 'Programs', 'nodejs'));
      pushDir(pathMod.join(env.LOCALAPPDATA, 'Volta', 'bin'));
    }
    if (env.APPDATA) pushDir(pathMod.join(env.APPDATA, 'npm'));
    if (env.USERPROFILE) pushDir(pathMod.join(env.USERPROFILE, 'scoop', 'shims'));
  } else {
    pushDir('/opt/homebrew/bin');
    pushDir('/usr/local/bin');
    pushDir('/usr/bin');
  }
  for (const d of pathDirs) pushDir(d);

  const buildEnv = (extraDir) => {
    const merged = [extraDir, execDir, ...pathDirs].filter(Boolean);
    const dedup = [...new Set(merged)].join(pathSep);
    const out = { ...env };
    if (platform === 'win32') {
      for (const k of Object.keys(out)) {
        if (k.toLowerCase() === 'path' && k !== 'PATH') delete out[k];
      }
    }
    out.PATH = dedup;
    return out;
  };

  const execIsNode = /^node(?:\.exe)?$/i.test(pathMod.basename(execPath || ''));

  for (const dir of candidateDirs) {
    const cliCandidates = platform === 'win32'
      ? [pathMod.join(dir, 'node_modules', 'npm', 'bin', 'npm-cli.js')]
      : [
          pathMod.join(dir, '..', 'lib', 'node_modules', 'npm', 'bin', 'npm-cli.js'),
          pathMod.join(dir, 'node_modules', 'npm', 'bin', 'npm-cli.js'),
        ];
    for (const cliPath of cliCandidates) {
      if (exists(cliPath)) {
        const siblingNode = pathMod.join(dir, platform === 'win32' ? 'node.exe' : 'node');
        const nodeBin = execIsNode ? execPath : (exists(siblingNode) ? siblingNode : execPath);
        return {
          command: nodeBin,
          args: [cliPath, ...npmArgs],
          shell: false,
          env: buildEnv(dir),
          strategy: 'node-npm-cli',
        };
      }
    }
  }

  const binName = platform === 'win32' ? 'npm.cmd' : 'npm';
  for (const dir of candidateDirs) {
    const binPath = pathMod.join(dir, binName);
    if (exists(binPath)) {
      if (platform === 'win32') {
        const comspec = env.ComSpec || env.COMSPEC || 'cmd.exe';
        const quoteWin = (s) => `"${String(s).replace(/"/g, '""')}"`;
        const cmdLine = `"chcp 65001>nul & ${[binPath, ...npmArgs].map(quoteWin).join(' ')}"`;
        return {
          command: comspec,
          args: ['/d', '/s', '/c', cmdLine],
          shell: false,
          windowsVerbatimArguments: true,
          env: buildEnv(dir),
          strategy: 'win-cmd-path',
        };
      }
      return {
        command: binPath,
        args: [...npmArgs],
        shell: false,
        env: buildEnv(dir),
        strategy: 'posix-bin-path',
      };
    }
  }

  return {
    command: binName,
    args: [...npmArgs],
    shell: platform === 'win32',
    env: buildEnv(''),
    strategy: 'bare-fallback',
  };
}

function formatNpmStderr(raw, strategy) {
  const cleaned = String(raw || '').replace(/\r\n/g, '\n').trim();
  if (!cleaned) return strategy === 'bare-fallback' ? 'npm not found alongside Node.js' : 'unknown error';
  if (cleaned.includes('\uFFFD') && /npm\.cmd/i.test(cleaned)) {
    return 'npm.cmd not found in PATH (install Node.js with npm or restart IDE)';
  }
  return cleaned.replace(/\uFFFD+/g, '?').slice(0, 260);
}

function installRuntimePackage(runtimeDir) {
  return new Promise((resolve, reject) => {
    try {
      fs.mkdirSync(runtimeDir, { recursive: true });
      const pkgPath = path.join(runtimeDir, 'package.json');
      if (!fs.existsSync(pkgPath)) {
        fs.writeFileSync(pkgPath, JSON.stringify({
          name: 'agy-vector-runtime',
          private: true,
          type: 'module'
        }, null, 2) + '\n', 'utf8');
      }
    } catch (e) {
      return reject(e);
    }

    const inv = resolveNpmInvocation(['install', '--no-audit', '--no-fund', '--loglevel=error', '@huggingface/transformers@^4.3.2']);
    const child = spawn(inv.command, inv.args, {
      cwd: runtimeDir,
      env: inv.env,
      windowsHide: true,
      shell: inv.shell,
      ...(inv.windowsVerbatimArguments ? { windowsVerbatimArguments: true } : {}),
      stdio: ['ignore', 'pipe', 'pipe']
    });

    let errBuf = '';
    child.stderr.on('data', (chunk) => {
      errBuf += String(chunk || '');
      if (errBuf.length > 1200) errBuf = errBuf.slice(-1200);
    });
    child.on('error', (err) => reject(err));
    child.on('close', (code) => {
      if (code === 0 && isVectorRuntimeInstalled(runtimeDir)) {
        pruneForeignOnnxBinaries(runtimeDir);
        resolve(true);
      } else {
        reject(new Error(`npm install exited with code ${code}: ${formatNpmStderr(errBuf, inv.strategy)}`));
      }
    });
  });
}

export async function getVectorStatus(runtimeDir, dbPath, preferredProfile = 'gemma-2') {
  const pid = normalizeVectorProfile(preferredProfile || runtimeState.activeProfile);
  const prof = VECTOR_PROFILES[pid];
  const runtimeInstalled = isVectorRuntimeInstalled(runtimeDir);
  const modelCached = runtimeInstalled && isModelCachedLocally(runtimeDir, pid);

  let indexedDocs = 0;
  let dbSizeKB = 0;
  let storedModelId = '';
  if (fs.existsSync(dbPath)) {
    try { dbSizeKB = Math.round(fs.statSync(dbPath).size / 1024); } catch (e) {}
    const sqlite = await getSqlite();
    if (sqlite) {
      let db = null;
      try {
        db = openVectorDb(sqlite, dbPath, true);
        const row = db.prepare('SELECT COUNT(*) AS cnt FROM vector_docs WHERE model_id = ?').get(pid);
        indexedDocs = Number(row?.cnt || 0);
        const mRow = db.prepare("SELECT value FROM vector_meta WHERE key = 'active_model'").get();
        if (mRow && mRow.value) storedModelId = String(mRow.value);
      } catch (e) {
      } finally {
        if (db) try { db.close(); } catch (e) {}
      }
    }
  }

  let totalFtsDocs = runtimeState.totalDocs;
  if (!totalFtsDocs && fs.existsSync(ANTIGRAVITY_SUMMARIES_DB)) {
    const sqlite = await getSqlite();
    if (sqlite) {
      let sdb = null;
      try {
        sdb = new sqlite.DatabaseSync(ANTIGRAVITY_SUMMARIES_DB, { readOnly: true });
        const r = sdb.prepare('SELECT COUNT(*) AS cnt FROM conversations_fts').get();
        totalFtsDocs = Number(r?.cnt || 0);
      } catch (e) {
      } finally {
        if (sdb) try { sdb.close(); } catch (e) {}
      }
    }
  }

  const isBusy = runtimeState.phase === 'installing_runtime' ||
    runtimeState.phase === 'downloading_model' ||
    runtimeState.phase === 'indexing';
  let phase = runtimeState.phase;
  if (!isBusy) {
    if (runtimeInstalled && modelCached && indexedDocs > 0) phase = 'ready';
    else if (runtimeState.phase === 'error') phase = 'error';
    else phase = 'idle';
  }

  const effectiveTotal = Math.max(indexedDocs, totalFtsDocs || 0);
  const indexPct = isBusy && runtimeState.phase === 'indexing'
    ? runtimeState.indexPct
    : (effectiveTotal > 0 ? Math.min(100, Math.round((indexedDocs / effectiveTotal) * 100)) : 0);

  return {
    ok: true,
    phase,
    busy: isBusy,
    runtimeInstalled,
    modelProfile: pid,
    modelRepo: prof.repo,
    modelApproxMB: prof.approxMB,
    modelCached,
    modelReady: runtimeInstalled && modelCached && indexedDocs > 0,
    storedModelId,
    downloadPct: runtimeState.downloadPct,
    downloadFile: runtimeState.downloadFile,
    indexedDocs: isBusy && runtimeState.phase === 'indexing' ? Math.max(indexedDocs, runtimeState.indexedDocs) : indexedDocs,
    totalDocs: effectiveTotal,
    indexPct,
    dbSizeKB,
    lastError: runtimeState.lastError,
    profiles: Object.values(VECTOR_PROFILES).map((p) => ({
      id: p.id,
      label: p.label,
      repo: p.repo,
      dim: p.dim,
      approxMB: p.approxMB,
      cached: runtimeInstalled && isModelCachedLocally(runtimeDir, p.id)
    }))
  };
}

export async function syncVectorIndex(runtimeDir, dbPath, opts = {}) {
  if (__indexPromise) return await __indexPromise;
  const pid = normalizeVectorProfile(opts.modelProfile || runtimeState.activeProfile);
  const prof = VECTOR_PROFILES[pid];
  const maxChunks = Number(opts.maxChunks || 0); // 0 = index all pending chunks
  const yieldMs = opts.yieldMs !== undefined ? Number(opts.yieldMs) : 25;

  if (!isVectorRuntimeInstalled(runtimeDir)) {
    return { ok: false, reason: 'runtime_not_installed' };
  }
  const sqlite = await getSqlite();
  if (!sqlite || !fs.existsSync(ANTIGRAVITY_SUMMARIES_DB)) {
    return { ok: false, reason: 'sqlite_or_summaries_unavailable' };
  }

  runtimeState.abortRequested = false;
  runtimeState.activeProfile = pid;
  runtimeState.lastError = null;

  __indexPromise = (async () => {
    const t0 = Date.now();
    let srcDb = null;
    let vDb = null;
    let onnxLock = null;
    try {
      onnxLock = await acquireSharedOnnxLock(pid, opts.lockWaitMs ?? 90000);
      if (!onnxLock.acquired) {
        runtimeState.phase = runtimeState.indexedDocs > 0 ? 'ready' : 'idle';
        return {
          ok: false,
          deferred: Boolean(onnxLock.deferred),
          aborted: Boolean(onnxLock.aborted),
          lockedByPid: onnxLock.lockedByPid || 0,
          reason: onnxLock.aborted ? 'aborted' : 'onnx_busy_in_other_ide',
          elapsedMs: Date.now() - t0
        };
      }
      const extractor = await ensurePipelineLoaded(runtimeDir, pid);
      srcDb = new sqlite.DatabaseSync(ANTIGRAVITY_SUMMARIES_DB, { readOnly: true });
      vDb = openVectorDb(sqlite, dbPath, false);

      const verRow = vDb.prepare("SELECT value FROM vector_meta WHERE key = 'schema_version'").get();
      if (!verRow || Number(verRow.value) !== VECTOR_SCHEMA_VERSION) {
        vDb.exec('DELETE FROM vector_docs;');
        vDb.prepare("INSERT OR REPLACE INTO vector_meta(key, value) VALUES('schema_version', ?)").run(String(VECTOR_SCHEMA_VERSION));
      }
      vDb.prepare("INSERT OR REPLACE INTO vector_meta(key, value) VALUES('active_model', ?)").run(pid);

      // Load existing indexed chunks for this model
      const existingMap = new Map();
      for (const row of vDb.prepare('SELECT doc_id, mtime_epoch, text_hash FROM vector_docs WHERE model_id = ?').all(pid)) {
        existingMap.set(row.doc_id, { mtime: Number(row.mtime_epoch || 0), hash: String(row.text_hash || '') });
      }

      // Load conversation metadata in memory (fast single scan)
      const metaMap = new Map();
      for (const row of srcDb.prepare(`
        SELECT conversation_id, title, preview, workspace_uris, last_modified_time, parent_conversation_id
        FROM conversation_summaries
      `).all()) {
        const cid = String(row.conversation_id || '');
        if (!cid) continue;
        const cleanTitle = String(row.title || '').trim()
          || cleanChunkText(String(row.preview || '')).slice(0, 76)
          || cid.slice(0, 8);
        metaMap.set(cid, {
          title: cleanTitle,
          workspace: parseWorkspaceLabel(row.workspace_uris),
          updatedAt: String(row.last_modified_time || ''),
          mtimeEpoch: parseTimestampEpoch(row.last_modified_time),
          isSubagent: row.parent_conversation_id ? 1 : 0
        });
      }

      // Single linear pass over conversations_fts (NEVER WHERE conversation_id = ? inside a loop!)
      const pending = [];
      let totalEligible = 0;
      const seenDocIds = new Set();
      const ftsIter = srcDb.prepare(`
        SELECT conversation_id, chunk_first_step, chunk_last_step, user_body, agent_body
        FROM conversations_fts
      `).iterate();

      for (const row of ftsIter) {
        const cid = String(row.conversation_id || '');
        const meta = metaMap.get(cid);
        if (!meta) continue;
        // Skip subagent chunks to keep vector index ultra-clean & fast
        if (meta.isSubagent) continue;

        const stepFirst = Number(row.chunk_first_step || 0);
        const stepLast = Number(row.chunk_last_step || stepFirst);
        const docId = `${pid}:${cid}:${stepFirst}:${stepLast}`;
        if (seenDocIds.has(docId)) continue;
        seenDocIds.add(docId);
        totalEligible++;

        const prev = existingMap.get(docId);
        if (prev && prev.mtime >= meta.mtimeEpoch && prev.mtime > 0) {
          continue;
        }

        const uClean = cleanChunkText(String(row.user_body || ''));
        const aClean = cleanChunkText(String(row.agent_body || ''));
        if (!uClean && !aClean && !meta.title) continue;

        const uPart = uClean.slice(0, 1300);
        const aPart = aClean.slice(0, 950);
        const wsPrefix = meta.workspace ? `[${meta.workspace}] ` : '';
        const bodyForEmbed = `${wsPrefix}${uPart}${aPart ? ' ' + aPart : ''}`.trim().slice(0, 2400);
        const textHash = crypto.createHash('md5').update(meta.title + '|' + bodyForEmbed).digest('hex').slice(0, 12);

        if (prev && prev.hash === textHash) {
          // Update mtime only without re-embedding
          vDb.prepare('UPDATE vector_docs SET mtime_epoch = ?, updated_at = ? WHERE doc_id = ?').run(meta.mtimeEpoch, meta.updatedAt, docId);
          continue;
        }

        const snippetSource = uPart || aPart || meta.title;
        const snippet = snippetSource.length > 210 ? (snippetSource.slice(0, 210) + '…') : snippetSource;
        const hitRole = uPart.length >= 24 ? 'user' : 'agent';

        pending.push({
          docId,
          convId: cid,
          stepFirst,
          stepLast,
          role: hitRole,
          title: meta.title,
          workspace: meta.workspace,
          updatedAt: meta.updatedAt,
          mtimeEpoch: meta.mtimeEpoch,
          isSubagent: 0,
          snippet,
          textHash,
          embedInput: prof.formatDoc(meta.title, bodyForEmbed)
        });
      }

      // Close read-only source DB immediately — we have all pending payloads in memory!
      try { srcDb.close(); } catch (e) {}
      srcDb = null;

      // Round-robin sort by (chunkRankInConv ASC, mtimeEpoch DESC) so newest chats get 1st chunk indexed FIRST
      // (a single giant 60-chunk chat never blocks other recent chats from becoming semantically searchable!)
      pending.sort((a, b) => (b.mtimeEpoch - a.mtimeEpoch) || (b.stepFirst - a.stepFirst));
      const convSeenCount = new Map();
      for (const item of pending) {
        const tier = convSeenCount.get(item.convId) || 0;
        item._tier = tier;
        convSeenCount.set(item.convId, tier + 1);
      }
      pending.sort((a, b) => (a._tier - b._tier) || (b.mtimeEpoch - a.mtimeEpoch));
      const toProcess = maxChunks > 0 ? pending.slice(0, maxChunks) : pending;

      const alreadyIndexed = Math.max(0, totalEligible - pending.length);
      runtimeState.totalDocs = totalEligible;
      runtimeState.indexedDocs = alreadyIndexed;
      runtimeState.indexPct = totalEligible > 0 ? Math.min(100, Math.round((alreadyIndexed / totalEligible) * 100)) : 100;

      if (toProcess.length === 0) {
        runtimeState.phase = alreadyIndexed > 0 ? 'ready' : 'idle';
        runtimeState.lastSyncAt = Date.now();
        return {
          ok: true,
          modelId: pid,
          added: 0,
          indexedDocs: alreadyIndexed,
          totalDocs: totalEligible,
          elapsedMs: Date.now() - t0
        };
      }

      runtimeState.phase = 'indexing';
      const insStmt = vDb.prepare(`
        INSERT OR REPLACE INTO vector_docs(
          doc_id, conv_id, step_first, step_last, role, title, workspace,
          updated_at, mtime_epoch, is_subagent, snippet, text_hash, model_id, dim, vec
        ) VALUES(?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `);

      const batchSize = prof.batchSize || 4;
      let added = 0;

      for (let i = 0; i < toProcess.length; i += batchSize) {
        if (runtimeState.abortRequested) break;
        const batch = toProcess.slice(i, i + batchSize);
        const inputs = batch.map((b) => b.embedInput);

        const out = await extractor(inputs, { pooling: prof.pooling || 'mean', normalize: true, truncation: true, padding: true });
        const dims = out.dims || [batch.length, prof.dim];
        const dim = dims[dims.length - 1] || prof.dim;
        const flat = out.data;

        vDb.exec('BEGIN');
        try {
          for (let j = 0; j < batch.length; j++) {
            const item = batch[j];
            const slice = flat.subarray(j * dim, (j + 1) * dim);
            const blob = quantizeUnitVectorInt16(slice);
            insStmt.run(
              item.docId,
              item.convId,
              item.stepFirst,
              item.stepLast,
              item.role,
              item.title,
              item.workspace,
              item.updatedAt,
              item.mtimeEpoch,
              item.isSubagent,
              item.snippet,
              item.textHash,
              pid,
              dim,
              blob
            );
            added++;
          }
          vDb.exec('COMMIT');
        } catch (txErr) {
          try { vDb.exec('ROLLBACK'); } catch (e) {}
          throw txErr;
        }

        runtimeState.indexedDocs = alreadyIndexed + added;
        runtimeState.indexPct = totalEligible > 0
          ? Math.min(100, Math.round((runtimeState.indexedDocs / totalEligible) * 100))
          : 100;

        // Refresh in-memory cache periodically so newly indexed chats are searchable right away
        if (added % (batchSize * 8) === 0) {
          invalidateVectorCache();
        }

        if (yieldMs > 0 && i + batchSize < toProcess.length) {
          await new Promise((r) => setTimeout(r, yieldMs));
        }
      }

      invalidateVectorCache();
      runtimeState.lastSyncAt = Date.now();
      runtimeState.phase = runtimeState.indexedDocs > 0 ? 'ready' : 'idle';
      return {
        ok: true,
        modelId: pid,
        added,
        indexedDocs: runtimeState.indexedDocs,
        totalDocs: totalEligible,
        aborted: runtimeState.abortRequested,
        elapsedMs: Date.now() - t0
      };
    } catch (err) {
      runtimeState.lastError = err.message;
      runtimeState.phase = 'error';
      return { ok: false, error: err.message };
    } finally {
      if (srcDb) try { srcDb.close(); } catch (e) {}
      if (vDb) try { vDb.close(); } catch (e) {}
      try { releaseSharedOnnxLock(onnxLock); } catch (e) {}
      __indexPromise = null;
    }
  })();

  return await __indexPromise;
}

export function startVectorInstallAndIndex(runtimeDir, dbPath, opts = {}) {
  const pid = normalizeVectorProfile(opts.modelProfile || runtimeState.activeProfile);
  runtimeState.lastError = null;

  if (__installPromise) {
    if (runtimeState.activeProfile === pid) return __installPromise;
    runtimeState.abortRequested = true;
  } else if (__indexPromise) {
    if (runtimeState.activeProfile === pid) return __indexPromise;
    runtimeState.abortRequested = true;
  }

  const prevPromise = __installPromise || __indexPromise;
  runtimeState.activeProfile = pid;

  __installPromise = (async () => {
    try {
      if (prevPromise) {
        try { await prevPromise; } catch (e) {}
      }
      runtimeState.abortRequested = false;
      if (!isVectorRuntimeInstalled(runtimeDir)) {
        runtimeState.phase = 'installing_runtime';
        runtimeState.downloadPct = 0;
        runtimeState.downloadFile = '@huggingface/transformers';
        await installRuntimePackage(runtimeDir);
      }

      runtimeState.phase = 'downloading_model';
      runtimeState.downloadPct = isModelCachedLocally(runtimeDir, pid) ? 100 : 0;
      await ensurePipelineLoaded(runtimeDir, pid);
      runtimeState.downloadPct = 100;

      // Kick off cooperative background indexing
      await syncVectorIndex(runtimeDir, dbPath, {
        modelProfile: pid,
        yieldMs: opts.yieldMs !== undefined ? opts.yieldMs : 25
      });
      return { ok: true, modelProfile: pid };
    } catch (err) {
      runtimeState.lastError = err.message;
      runtimeState.phase = 'error';
      return { ok: false, error: err.message };
    } finally {
      __installPromise = null;
    }
  })();

  return __installPromise;
}

async function loadVectorCache(dbPath, modelId) {
  if (!fs.existsSync(dbPath)) return [];
  let mtimeMs = 0;
  try { mtimeMs = fs.statSync(dbPath).mtimeMs; } catch (e) { return []; }
  if (
    __vectorCache.dbPath === dbPath &&
    __vectorCache.modelId === modelId &&
    __vectorCache.mtimeMs === mtimeMs &&
    __vectorCache.rows.length > 0
  ) {
    return __vectorCache.rows;
  }

  const sqlite = await getSqlite();
  if (!sqlite) return [];
  let db = null;
  try {
    db = openVectorDb(sqlite, dbPath, true);
    const rawRows = db.prepare(`
      SELECT doc_id, conv_id, step_first, step_last, role, title, workspace, updated_at, is_subagent, snippet, dim, vec
      FROM vector_docs
      WHERE model_id = ?
    `).all(modelId);
    const parsed = [];
    for (const r of rawRows) {
      const dim = Number(r.dim || 0);
      const vec = bufferToInt16Array(r.vec, dim);
      if (!vec) continue;
      parsed.push({
        docId: r.doc_id,
        convId: r.conv_id,
        stepFirst: Number(r.step_first || 0),
        stepLast: Number(r.step_last || 0),
        role: r.role || 'agent',
        title: r.title || '',
        workspace: r.workspace || '',
        updatedAt: r.updated_at || '',
        isSubagent: Number(r.is_subagent || 0),
        snippet: r.snippet || '',
        dim,
        vec
      });
    }
    __vectorCache = { dbPath, modelId, mtimeMs, rows: parsed };
    return parsed;
  } catch (e) {
    return [];
  } finally {
    if (db) try { db.close(); } catch (e) {}
  }
}

export async function searchVectorsLocal(runtimeDir, dbPath, opts = {}) {
  const t0 = Date.now();
  const query = String(opts.query || '').trim();
  const pid = normalizeVectorProfile(opts.modelProfile || runtimeState.activeProfile);
  const prof = VECTOR_PROFILES[pid];
  const scope = opts.scope === 'current' ? 'current' : 'all';
  const convId = String(opts.convId || '').trim();
  const role = (opts.role === 'user' || opts.role === 'agent') ? opts.role : 'all';
  const includeSubagents = !!opts.includeSubagents;
  const limit = Math.max(1, Math.min(40, parseInt(opts.limit, 10) || 20));

  if (!query || !isVectorRuntimeInstalled(runtimeDir) || !isModelCachedLocally(runtimeDir, pid) || !fs.existsSync(dbPath)) {
    return { ok: false, available: false, results: [], elapsedMs: Date.now() - t0 };
  }

  const rows = await loadVectorCache(dbPath, pid);
  if (!rows.length) {
    return { ok: false, available: false, results: [], elapsedMs: Date.now() - t0 };
  }

  try {
    const extractor = await ensurePipelineLoaded(runtimeDir, pid);
    const out = await extractor(prof.formatQuery(query), { pooling: prof.pooling || 'mean', normalize: true, truncation: true });
    const qFloat = out.data;
    const dim = qFloat.length;

    const scored = [];
    const invScale = 1 / 32767;

    for (let i = 0; i < rows.length; i++) {
      const r = rows[i];
      if (r.dim !== dim) continue;
      if (scope === 'current' && convId && r.convId !== convId) continue;
      if (!includeSubagents && r.isSubagent) continue;
      if (role !== 'all' && r.role !== role) continue;

      const v = r.vec;
      let dot = 0;
      for (let k = 0; k < dim; k++) {
        dot += qFloat[k] * v[k];
      }
      const cosine = dot * invScale;
      if (cosine >= prof.minCosine) {
        scored.push({ cosine, row: r });
      }
    }

    if (!scored.length) {
      return {
        ok: true,
        available: true,
        modelId: pid,
        indexedDocs: rows.length,
        results: [],
        elapsedMs: Date.now() - t0
      };
    }

    scored.sort((a, b) => b.cosine - a.cosine);
    const topCos = scored[0].cosine;
    const adaptiveFloor = Math.max(prof.minCosine, topCos - prof.maxGapFromTop);

    const perConv = new Map();
    const maxPerConv = scope === 'current' ? limit : 1;
    const results = [];

    for (const s of scored) {
      if (s.cosine < adaptiveFloor) break;
      const cid = s.row.convId;
      const cnt = perConv.get(cid) || 0;
      if (cnt >= maxPerConv) continue;
      perConv.set(cid, cnt + 1);
      results.push({
        convId: cid,
        title: s.row.title || cid.slice(0, 8),
        updatedAt: s.row.updatedAt,
        role: s.row.role,
        stepIndex: s.row.stepFirst,
        stepEnd: s.row.stepLast,
        snippet: s.row.snippet,
        matchAnchor: s.row.snippet.slice(0, 72),
        isCurrent: !!(convId && cid === convId),
        isSubagent: !!s.row.isSubagent,
        workspace: s.row.workspace,
        cosine: Number(s.cosine.toFixed(4)),
        isStrongSemantic: s.cosine >= prof.strongCosine
      });
      if (results.length >= limit) break;
    }

    return {
      ok: true,
      available: true,
      modelId: pid,
      indexedDocs: rows.length,
      minCosine: prof.minCosine,
      topCosine: Number(topCos.toFixed(4)),
      results,
      elapsedMs: Date.now() - t0
    };
  } catch (err) {
    return { ok: false, available: false, error: err.message, results: [], elapsedMs: Date.now() - t0 };
  }
}

export async function uninstallVectorRuntime(runtimeDir, dbPath) {
  runtimeState.abortRequested = true;
  if (__indexPromise) {
    try { await __indexPromise; } catch (e) {}
  }
  await disposeLoadedPipeline();
  __transformersMod = null;
  invalidateVectorCache();

  const targets = [
    runtimeDir,
    dbPath,
    dbPath + '-wal',
    dbPath + '-shm'
  ];
  for (const t of targets) {
    try {
      if (fs.existsSync(t)) fs.rmSync(t, { recursive: true, force: true });
    } catch (e) {}
  }

  runtimeState.phase = 'idle';
  runtimeState.downloadPct = 0;
  runtimeState.downloadFile = '';
  runtimeState.indexedDocs = 0;
  runtimeState.totalDocs = 0;
  runtimeState.indexPct = 0;
  runtimeState.lastError = null;
  runtimeState.abortRequested = false;

  return { ok: true, freed: true };
}
