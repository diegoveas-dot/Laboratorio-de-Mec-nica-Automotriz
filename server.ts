import express from 'express';
import fs from 'fs';
import http from 'http';
import path from 'path';
import { fileURLToPath } from 'url';
import { WebSocket, WebSocketServer } from 'ws';
import type {
  LabSessionMeta,
  LabSessionSnapshot,
  SolvedWorkOrderRecord,
  StudentSessionRecord,
} from './src/types/engineLab.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const STORE_PATH = path.resolve(__dirname, '.lab-session-store.json');
const DIST_DIR = path.resolve(__dirname, 'dist');
const PORT = Number(process.env.PORT) || 3005;

interface PersistedSessionFile {
  students: StudentSessionRecord[];
  sessionMeta: LabSessionMeta;
}

function nowIso(): string {
  return new Date().toISOString();
}

function defaultSessionMeta(): LabSessionMeta {
  const now = new Date();
  const dateStr = `${String(now.getDate()).padStart(2, '0')}/${String(now.getMonth() + 1).padStart(2, '0')}/${now.getFullYear()}`;
  return {
    sessionName: `Sesión Taller ${dateStr}`,
    startedAt: nowIso(),
    updatedAt: nowIso(),
  };
}

function sanitizeString(val: unknown, maxLen = 120): string {
  if (typeof val !== 'string') return '';
  return val.trim().slice(0, maxLen);
}

function sanitizeStringArray(val: unknown, maxItems = 50): string[] {
  if (!Array.isArray(val)) return [];
  return val
    .filter((item): item is string => typeof item === 'string' && item.trim().length > 0)
    .slice(0, maxItems);
}

function sanitizeSolvedOrders(val: unknown): Record<string, SolvedWorkOrderRecord> {
  if (!val || typeof val !== 'object' || Array.isArray(val)) return {};
  const out: Record<string, SolvedWorkOrderRecord> = {};
  for (const [k, raw] of Object.entries(val as Record<string, unknown>)) {
    if (!raw || typeof raw !== 'object') continue;
    const r = raw as Partial<SolvedWorkOrderRecord>;
    out[k.slice(0, 32)] = {
      stars: Math.max(1, Math.min(3, Number(r.stars) || 1)),
      attempts: Math.max(1, Number(r.attempts) || 1),
      difficulty: r.difficulty === 'mecanico' ? 'mecanico' : 'aprendiz',
      elapsedSec: Math.max(0, Number(r.elapsedSec) || 0),
      usedHint: Boolean(r.usedHint),
      solvedAt: sanitizeString(r.solvedAt, 32) || '',
    };
  }
  return out;
}

function normalizeStudentRecord(
  raw: Partial<StudentSessionRecord>,
  existing?: StudentSessionRecord
): StudentSessionRecord | null {
  const studentKey = sanitizeString(raw.studentKey, 140);
  const studentName = sanitizeString(raw.studentName, 100);
  if (!studentKey || !studentName) return null;

  const account =
    raw.account === 'cuarto' || raw.account === 'docente' ? raw.account : 'tercero';
  const courseLabel =
    sanitizeString(raw.courseLabel, 60) ||
    (account === 'cuarto'
      ? '4.º Medio · Mecánica Automotriz'
      : account === 'docente'
      ? 'Docente'
      : '3.º Medio · Mecánica Automotriz');

  const solvedOrders = sanitizeSolvedOrders(raw.solvedOrders);
  const totalStars = Object.values(solvedOrders).reduce((sum, s) => sum + s.stars, 0);

  return {
    studentKey,
    studentName,
    account,
    courseLabel,
    xp: Math.max(0, Number(raw.xp) || 0),
    rankLevel: Math.max(1, Math.min(5, Number(raw.rankLevel) || 1)),
    rankTitle: sanitizeString(raw.rankTitle, 60) || 'Aprendiz de Taller',
    completedLevels: sanitizeStringArray(raw.completedLevels, 20),
    solvedOrders,
    unlockedTrophies: sanitizeStringArray(raw.unlockedTrophies, 20),
    totalStars,
    currentActivity: sanitizeString(raw.currentActivity, 100) || 'En Inicio',
    online: Boolean(raw.online),
    joinedAt: existing?.joinedAt || sanitizeString(raw.joinedAt, 40) || nowIso(),
    lastActiveAt: sanitizeString(raw.lastActiveAt, 40) || nowIso(),
  };
}

const studentsMap = new Map<string, StudentSessionRecord>();
let sessionMeta: LabSessionMeta = defaultSessionMeta();
const activeSocketsByStudent = new Map<string, Set<WebSocket>>();

function loadStoreFromDisk() {
  try {
    if (!fs.existsSync(STORE_PATH)) return;
    const raw = fs.readFileSync(STORE_PATH, 'utf-8');
    const parsed = JSON.parse(raw) as Partial<PersistedSessionFile>;
    if (parsed.sessionMeta && typeof parsed.sessionMeta === 'object') {
      sessionMeta = {
        sessionName: sanitizeString(parsed.sessionMeta.sessionName, 80) || defaultSessionMeta().sessionName,
        startedAt: sanitizeString(parsed.sessionMeta.startedAt, 40) || nowIso(),
        updatedAt: sanitizeString(parsed.sessionMeta.updatedAt, 40) || nowIso(),
      };
    }
    if (Array.isArray(parsed.students)) {
      for (const item of parsed.students) {
        const rec = normalizeStudentRecord({ ...item, online: false });
        if (rec) studentsMap.set(rec.studentKey, rec);
      }
    }
  } catch {
    // ignore corrupt disk cache on boot
  }
}

let saveTimer: NodeJS.Timeout | null = null;
function scheduleSaveToDisk() {
  if (saveTimer) clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    try {
      const payload: PersistedSessionFile = {
        sessionMeta,
        students: Array.from(studentsMap.values()).map((s) => ({ ...s, online: false })),
      };
      fs.writeFileSync(STORE_PATH, JSON.stringify(payload, null, 2), 'utf-8');
    } catch {
      // ignore write error
    }
  }, 250);
}

function getSnapshot(): LabSessionSnapshot {
  const students = Array.from(studentsMap.values()).map((s) => ({
    ...s,
    online: (activeSocketsByStudent.get(s.studentKey)?.size ?? 0) > 0,
  }));
  students.sort((a, b) => b.xp - a.xp || b.totalStars - a.totalStars || a.studentName.localeCompare(b.studentName));
  return {
    students,
    sessionMeta,
  };
}

loadStoreFromDisk();

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '2mb' }));

  const httpServer = http.createServer(app);
  const wss = new WebSocketServer({ noServer: true });

  const broadcastSnapshot = () => {
    const payload = JSON.stringify({
      type: 'session:snapshot',
      ...getSnapshot(),
    });
    for (const client of wss.clients) {
      if (client.readyState === WebSocket.OPEN) {
        client.send(payload);
      }
    }
  };

  const upsertStudent = (raw: Partial<StudentSessionRecord>, ws?: WebSocket) => {
    const existing = raw.studentKey ? studentsMap.get(raw.studentKey) : undefined;
    const normalized = normalizeStudentRecord(
      {
        ...raw,
        lastActiveAt: nowIso(),
        online: true,
      },
      existing
    );
    if (!normalized) return null;

    studentsMap.set(normalized.studentKey, normalized);
    sessionMeta = { ...sessionMeta, updatedAt: nowIso() };

    if (ws) {
      // Detach socket from any previous studentKey if the user switched student in the same tab
      for (const [key, set] of activeSocketsByStudent.entries()) {
        if (key !== normalized.studentKey && set.has(ws)) {
          set.delete(ws);
          if (set.size === 0) activeSocketsByStudent.delete(key);
        }
      }
      let sockSet = activeSocketsByStudent.get(normalized.studentKey);
      if (!sockSet) {
        sockSet = new Set();
        activeSocketsByStudent.set(normalized.studentKey, sockSet);
      }
      sockSet.add(ws);
    }

    scheduleSaveToDisk();
    broadcastSnapshot();
    return normalized;
  };

  httpServer.on('upgrade', (request, socket, head) => {
    const urlPath = request.url || '';
    if (urlPath.startsWith('/ws/lab')) {
      wss.handleUpgrade(request, socket, head, (ws) => {
        wss.emit('connection', ws, request);
      });
    } else {
      socket.destroy();
    }
  });

  wss.on('connection', (ws) => {
    ws.send(
      JSON.stringify({
        type: 'session:snapshot',
        ...getSnapshot(),
      })
    );

    ws.on('message', (rawMsg) => {
      try {
        const data = JSON.parse(String(rawMsg || '{}'));
        if (!data || typeof data !== 'object') return;

        if (data.type === 'student:sync' && data.payload) {
          upsertStudent(data.payload as Partial<StudentSessionRecord>, ws);
        } else if (data.type === 'student:leave' && typeof data.studentKey === 'string') {
          const set = activeSocketsByStudent.get(data.studentKey);
          if (set) {
            set.delete(ws);
            if (set.size === 0) activeSocketsByStudent.delete(data.studentKey);
            broadcastSnapshot();
          }
        } else if (data.type === 'session:request_snapshot') {
          ws.send(JSON.stringify({ type: 'session:snapshot', ...getSnapshot() }));
        }
      } catch {
        // ignore invalid messages
      }
    });

    ws.on('close', () => {
      let changed = false;
      for (const [key, set] of activeSocketsByStudent.entries()) {
        if (set.delete(ws)) {
          changed = true;
          if (set.size === 0) activeSocketsByStudent.delete(key);
        }
      }
      if (changed) broadcastSnapshot();
    });
  });

  // REST API Routes
  app.get('/api/lab/session', (_req, res) => {
    res.json(getSnapshot());
  });

  app.get('/api/lab/student/:key', (req, res) => {
    const key = sanitizeString(decodeURIComponent(req.params.key || ''), 140);
    const rec = studentsMap.get(key);
    if (!rec) {
      res.status(404).json({ found: false });
      return;
    }
    res.json({ found: true, student: rec });
  });

  app.post('/api/lab/sync', (req, res) => {
    const rec = upsertStudent(req.body as Partial<StudentSessionRecord>);
    if (!rec) {
      res.status(400).json({ ok: false, error: 'Datos de estudiante inválidos.' });
      return;
    }
    res.json({ ok: true, student: rec });
  });

  app.post('/api/lab/session/restore', (req, res) => {
    const body = req.body as {
      mode?: 'replace' | 'merge';
      students?: Partial<StudentSessionRecord>[];
      sessionMeta?: Partial<LabSessionMeta>;
    };

    if (!body || !Array.isArray(body.students)) {
      res.status(400).json({ ok: false, error: 'Archivo de sesión inválido.' });
      return;
    }

    if (body.mode !== 'merge') {
      studentsMap.clear();
    }

    for (const raw of body.students) {
      const existing = raw.studentKey ? studentsMap.get(raw.studentKey) : undefined;
      const rec = normalizeStudentRecord({ ...raw, online: false }, existing);
      if (rec) {
        if (existing && body.mode === 'merge') {
          // Keep whichever record has higher XP when merging
          studentsMap.set(rec.studentKey, existing.xp >= rec.xp ? existing : rec);
        } else {
          studentsMap.set(rec.studentKey, rec);
        }
      }
    }

    if (body.sessionMeta?.sessionName) {
      sessionMeta = {
        sessionName: sanitizeString(body.sessionMeta.sessionName, 80) || sessionMeta.sessionName,
        startedAt: sanitizeString(body.sessionMeta.startedAt, 40) || sessionMeta.startedAt,
        updatedAt: nowIso(),
      };
    } else {
      sessionMeta = { ...sessionMeta, updatedAt: nowIso() };
    }

    scheduleSaveToDisk();
    broadcastSnapshot();
    res.json({ ok: true, ...getSnapshot() });
  });

  app.post('/api/lab/session/reset', (req, res) => {
    const body = req.body as { sessionName?: string } | undefined;
    studentsMap.clear();
    const base = defaultSessionMeta();
    sessionMeta = {
      sessionName: sanitizeString(body?.sessionName, 80) || base.sessionName,
      startedAt: nowIso(),
      updatedAt: nowIso(),
    };
    scheduleSaveToDisk();
    broadcastSnapshot();
    res.json({ ok: true, ...getSnapshot() });
  });

  const isDev =
    process.env.NODE_ENV !== 'production' &&
    (process.env.npm_lifecycle_event === 'dev' ||
      process.argv.some((a) => a.includes('tsx')) ||
      !fs.existsSync(path.join(DIST_DIR, 'index.html')));

  if (isDev) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(DIST_DIR));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(DIST_DIR, 'index.html'));
    });
  }

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`Servidor Laboratorio Automotriz activo en http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Error al iniciar servidor:', err);
  process.exit(1);
});
