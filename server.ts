import { execFile } from 'node:child_process';
import fs from 'node:fs';
import fsPromises from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import express from 'express';

const execFileAsync = promisify(execFile);

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const DATA_DIR = path.join(__dirname, 'data');
const ARTICLES_FILE = path.join(DATA_DIR, 'articles.json');
const STATUS_FILE = path.join(DATA_DIR, 'sync-status.json');
const CAPEX_FILE = path.join(DATA_DIR, 'capex-metrics.json');
const SYNC_SCRIPT = path.join(__dirname, 'scripts', 'sync.mjs');

const AUTO_SYNC_INTERVAL_MS = 12 * 60 * 60 * 1000; // 12 hours (matches GitHub Actions twice-daily schedule)
const STALE_THRESHOLD_MS = 11 * 60 * 60 * 1000;

interface RawSyncSourceStatus {
  id: string;
  firm: string;
  series: string;
  type: 'rss' | 'html' | 'sec_json' | string;
  url?: string;
  officialPageUrl?: string;
  status: 'ok' | 'error' | 'pending' | string;
  itemCount?: number;
  filteredOut?: number;
  retainedCount?: number;
  error?: string | null;
}

interface NormalizedSourceStatus {
  sourceId: string;
  firm: string;
  series: string;
  kind: 'rss' | 'html' | 'sec_edgar';
  category: string;
  status: 'ok' | 'error' | 'pending';
  itemCount: number;
  retainedCount: number;
  officialPageUrl?: string;
  lastFetchedAt: string | null;
  error?: string;
}

interface LocalFeedPayload {
  generatedAt: string | null;
  engineMode: 'capstack-local-engine';
  items: unknown[];
  sources: NormalizedSourceStatus[];
  summary?: Record<string, unknown>;
}

const SYNC_COOLDOWN_MS = 10 * 60 * 1000; // Prevent repeated retries if an upstream fails

let inFlightSync: Promise<LocalFeedPayload> | null = null;
let lastSyncAttemptMs = 0;

function mapSourceKind(rawType: string): 'rss' | 'html' | 'sec_edgar' {
  if (rawType === 'sec_json' || rawType === 'sec_edgar') return 'sec_edgar';
  if (rawType === 'html') return 'html';
  return 'rss';
}

function normalizeSourceList(
  rawSources: RawSyncSourceStatus[] | undefined,
  generatedAt: string | null
): NormalizedSourceStatus[] {
  if (!Array.isArray(rawSources)) return [];
  return rawSources.map((src) => ({
    sourceId: src.id,
    firm: src.firm,
    series: src.series,
    kind: mapSourceKind(src.type),
    category: src.type,
    status:
      src.status === 'ok' || src.status === 'error' ? src.status : 'pending',
    itemCount: typeof src.itemCount === 'number' ? src.itemCount : 0,
    retainedCount:
      typeof src.retainedCount === 'number' ? src.retainedCount : 0,
    officialPageUrl: src.officialPageUrl || src.url,
    lastFetchedAt: generatedAt,
    ...(src.error ? { error: String(src.error) } : {}),
  }));
}

async function readJsonSafe<T>(filePath: string): Promise<T | null> {
  try {
    const raw = await fsPromises.readFile(filePath, 'utf8');
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

async function readLocalCapStackData(): Promise<LocalFeedPayload> {
  const [articlesData, statusData] = await Promise.all([
    readJsonSafe<{
      generatedAt?: string;
      items?: unknown[];
      summary?: Record<string, unknown>;
    }>(ARTICLES_FILE),
    readJsonSafe<{
      generatedAt?: string;
      summary?: Record<string, unknown>;
      sourceStatus?: RawSyncSourceStatus[];
    }>(STATUS_FILE),
  ]);

  const generatedAt =
    articlesData?.generatedAt ?? statusData?.generatedAt ?? null;
  const items = Array.isArray(articlesData?.items) ? articlesData.items : [];
  const sources = normalizeSourceList(statusData?.sourceStatus, generatedAt);

  return {
    generatedAt,
    engineMode: 'capstack-local-engine',
    items,
    sources,
    summary: statusData?.summary ?? articlesData?.summary,
  };
}

function runCapStackSync(options?: {
  summarize?: boolean;
}): Promise<LocalFeedPayload> {
  if (inFlightSync) {
    return inFlightSync;
  }

  inFlightSync = (async () => {
    const args = [SYNC_SCRIPT];
    if (options?.summarize && process.env.GEMINI_API_KEY) {
      args.push('--summarize');
    }

    await execFileAsync(process.execPath, args, {
      cwd: __dirname,
      timeout: 180_000,
      maxBuffer: 8 * 1024 * 1024,
      env: process.env,
    });

    return readLocalCapStackData();
  })().finally(() => {
    inFlightSync = null;
  });

  return inFlightSync;
}

function maybeTriggerBackgroundStaleRefresh(
  generatedAt: string | null
): boolean {
  if (inFlightSync) {
    return true;
  }
  const lastTs = generatedAt ? Date.parse(generatedAt) : 0;
  const isStale = !lastTs || Date.now() - lastTs >= STALE_THRESHOLD_MS;
  if (!isStale) {
    return false;
  }
  if (Date.now() - lastSyncAttemptMs < SYNC_COOLDOWN_MS) {
    return false;
  }
  lastSyncAttemptMs = Date.now();
  console.log(
    '[CapStack SWR] Cache is stale (>11h); serving cached data immediately and refreshing in background...'
  );
  // Keep in-server SWR refresh fast & zero-cost (no --summarize loop on web server)
  void runCapStackSync({ summarize: false })
    .then(() => {
      console.log('[CapStack SWR] Background refresh completed.');
    })
    .catch((err) => {
      const msg = err instanceof Error ? err.message.split('\n')[0] : String(err);
      console.warn(`[CapStack SWR] Background refresh skipped: ${msg}`);
    });
  return true;
}

function scheduleBackgroundDailySync() {
  // Never run during cold startup; check every 12h while server stays live.
  const timer = setInterval(async () => {
    try {
      const current = await readLocalCapStackData();
      maybeTriggerBackgroundStaleRefresh(current.generatedAt);
    } catch (err) {
      console.error('[CapStack Scheduler] Scheduled check error:', err);
    }
  }, AUTO_SYNC_INTERVAL_MS);

  timer.unref();
}

function getCliArg(flag: string): string | undefined {
  const idx = process.argv.indexOf(flag);
  if (idx !== -1 && idx + 1 < process.argv.length) {
    return process.argv[idx + 1];
  }
  const prefix = `${flag}=`;
  const inline = process.argv.find((a) => a.startsWith(prefix));
  return inline ? inline.slice(prefix.length) : undefined;
}

const PORT = Number(getCliArg('--port') || process.env.PORT) || 3000;
const HOST = getCliArg('--host') || '0.0.0.0';

async function startServer() {
  const app = express();
  app.use(express.json());

  // Enforce strictly read-only HTTP API (updates happen only via scheduled background sync / GitHub Actions)
  app.use('/api', (req, res, next) => {
    if (req.method !== 'GET' && req.method !== 'HEAD') {
      res.setHeader('Allow', 'GET, HEAD');
      res.status(405).json({ error: 'This API is read-only.' });
      return;
    }
    next();
  });

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, readOnly: true });
  });

  // Read-only local feed (instant cache + non-blocking stale-while-revalidate refresh)
  app.get('/api/capstack/feed', async (_req, res) => {
    try {
      const data = await readLocalCapStackData();
      const refreshingInBackground = maybeTriggerBackgroundStaleRefresh(
        data.generatedAt
      );
      res.setHeader(
        'Cache-Control',
        refreshingInBackground ? 'no-store' : 'public, max-age=60'
      );
      res.json({
        ...data,
        refreshingInBackground,
      });
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'Unable to load CapStack data';
      res.status(502).json({
        error: 'Unable to load unified CapStack feed',
        detail: message,
      });
    }
  });

  // Read-only 50-source status registry from data/sync-status.json
  app.get('/api/capstack/sources', async (_req, res) => {
    try {
      const data = await readLocalCapStackData();
      res.json({
        generatedAt: data.generatedAt,
        engineMode: data.engineMode,
        totalConfigured: data.sources.length,
        summary: data.summary ?? null,
        sources: data.sources,
      });
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'Unable to read source status';
      res.status(500).json({ error: message });
    }
  });

  // Read-only SEC EDGAR XBRL CapEx & Revenue ledger from data/capex-metrics.json
  app.get('/api/capstack/capex', async (_req, res) => {
    try {
      const data = await readJsonSafe<Record<string, unknown>>(CAPEX_FILE);
      if (!data) {
        res.status(404).json({ error: 'CapEx metrics not synced yet.' });
        return;
      }
      res.setHeader('Cache-Control', 'public, max-age=300');
      res.json(data);
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'Unable to read XBRL CapEx metrics';
      res.status(500).json({ error: message });
    }
  });

  const isProduction = process.env.NODE_ENV === 'production';
  const distDir = path.resolve(__dirname, 'dist');

  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else if (fs.existsSync(distDir)) {
    app.use(express.static(distDir));
    app.use((req, res, next) => {
      if (req.method === 'GET' && !req.path.startsWith('/api/')) {
        res.sendFile(path.join(distDir, 'index.html'));
        return;
      }
      next();
    });
  }

  app.listen(PORT, HOST, () => {
    console.log(`Server running at http://${HOST}:${PORT}`);
    scheduleBackgroundDailySync();
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
