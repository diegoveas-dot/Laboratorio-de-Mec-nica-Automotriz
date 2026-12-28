import * as XLSX from 'xlsx';
import {
  ASSEMBLY_LEVELS,
  DEFAULT_LAB_PROGRESS,
  DETECTIVE_ORDERS,
  getRankInfo,
} from '../data/engineLabData';
import { SessionAccount } from '../types/automotive';
import {
  EngineLabProgress,
  LabSessionMeta,
  LabSessionSnapshot,
  SolvedWorkOrderRecord,
  StudentSaveFile,
  StudentSessionRecord,
  TeacherSessionFile,
} from '../types/engineLab';
import { getCourseLabel } from '../components/engineLab/DiplomaSection';

// ==================== CONFIGURACIÓN SUPABASE ====================
const SUPABASE_URL = 'https://' + 'lqimvztfsculufrjpkog' + '.supabase.co';
const SUPABASE_ANON_KEY =
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImxxaW12enRmc2N1bHVmcmpwa29nIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTg0NTY1MDEsImV4cCI6MjExNDAzMjUwMX0.VX0d42CRugUAWWewAY5alHcbOfJbMVtFQ4bvbCzUM9o';

const REST_ENDPOINT = SUPABASE_URL + '/rest/v1/app_storage';
const CLOUD_LAB_STUDENTS_KEY = 'mecanica_lab:students';
const CLOUD_LAB_META_KEY = 'mecanica_lab:meta';

const SUPABASE_HEADERS = {
  apikey: SUPABASE_ANON_KEY,
  Authorization: 'Bearer ' + SUPABASE_ANON_KEY,
  'Content-Type': 'application/json',
};

const LOCAL_STUDENTS_KEY = 'lcejc-lab-students-registry-v1';
const LOCAL_LAST_STUDENT_PREFIX = 'lcejc-lab-last-student-v1';
const LOCAL_SESSION_META_KEY = 'lcejc-lab-session-meta-v1';
const BROADCAST_CHANNEL_NAME = 'lcejc-lab-realtime-v1';
const ONLINE_TIMEOUT_MS = 45_000;

export type LabAccountRole = 'tercero' | 'cuarto' | 'docente';

export function toLabAccount(account: SessionAccount): LabAccountRole {
  if (account === 'cuarto' || account === 'docente') return account;
  return 'tercero';
}

export function normalizeStudentName(name: string): string {
  return name.trim().replace(/\s+/g, ' ').toLowerCase();
}

export function makeStudentKey(account: SessionAccount, studentName: string): string {
  const role = toLabAccount(account);
  const norm = normalizeStudentName(studentName);
  return role + '::' + norm;
}

export function getLastActiveStudentName(account: SessionAccount): string {
  try {
    return window.localStorage.getItem(LOCAL_LAST_STUDENT_PREFIX + '-' + toLabAccount(account)) || '';
  } catch {
    return '';
  }
}

export function setLastActiveStudentName(account: SessionAccount, studentName: string): void {
  try {
    const key = LOCAL_LAST_STUDENT_PREFIX + '-' + toLabAccount(account);
    if (studentName.trim()) {
      window.localStorage.setItem(key, studentName.trim());
    } else {
      window.localStorage.removeItem(key);
    }
  } catch {
    // ignore
  }
}

function readLocalRegistry(): Record<string, StudentSessionRecord> {
  try {
    const raw = window.localStorage.getItem(LOCAL_STUDENTS_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : {};
  } catch {
    return {};
  }
}

function writeLocalRegistry(reg: Record<string, StudentSessionRecord>): void {
  try {
    window.localStorage.setItem(LOCAL_STUDENTS_KEY, JSON.stringify(reg));
  } catch {
    // ignore
  }
}

function formatTodayDate(): string {
  const now = new Date();
  const dd = String(now.getDate()).padStart(2, '0');
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  const yyyy = String(now.getFullYear());
  return dd + '/' + mm + '/' + yyyy;
}

function readLocalSessionMeta(): LabSessionMeta {
  try {
    const raw = window.localStorage.getItem(LOCAL_SESSION_META_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object') return parsed as LabSessionMeta;
    }
  } catch {
    // ignore
  }
  const now = new Date();
  return {
    sessionName: 'Sesión Taller ' + formatTodayDate(),
    startedAt: now.toISOString(),
    updatedAt: now.toISOString(),
  };
}

function computeOnlineStatus(rec: StudentSessionRecord): StudentSessionRecord {
  if (!rec.online) return rec;
  const lastTs = Date.parse(rec.lastActiveAt || '');
  if (Number.isNaN(lastTs)) return { ...rec, online: false };
  const isFresh = Date.now() - lastTs <= ONLINE_TIMEOUT_MS;
  return { ...rec, online: isFresh };
}

async function fetchCloudKey<T>(clave: string): Promise<T | null> {
  try {
    const res = await fetch(
      REST_ENDPOINT + '?select=valor&clave=eq.' + encodeURIComponent(clave),
      { method: 'GET', headers: SUPABASE_HEADERS }
    );
    if (!res.ok) return null;
    const rows = (await res.json()) as Array<{ valor: T }>;
    return rows[0]?.valor ?? null;
  } catch {
    return null;
  }
}

async function upsertCloudKey(clave: string, valor: unknown): Promise<boolean> {
  try {
    const res = await fetch(REST_ENDPOINT + '?on_conflict=clave', {
      method: 'POST',
      headers: {
        ...SUPABASE_HEADERS,
        Prefer: 'resolution=merge-duplicates,return=representation',
      },
      body: JSON.stringify([
        {
          clave,
          valor,
          actualizado_en: new Date().toISOString(),
        },
      ]),
    });
    return res.ok;
  } catch {
    return false;
  }
}

export function buildStudentSessionRecord(
  account: SessionAccount,
  progress: EngineLabProgress,
  currentActivity: string,
  online = true
): StudentSessionRecord | null {
  const cleanName = progress.studentName.trim();
  if (!cleanName) return null;
  const role = toLabAccount(account);
  const rank = getRankInfo(progress.xp);
  const totalStars = Object.values(progress.solvedOrders).reduce((s, o) => s + o.stars, 0);
  const now = new Date().toISOString();
  const key = makeStudentKey(role, cleanName);
  const existing = readLocalRegistry()[key];

  return {
    studentKey: key,
    studentName: cleanName,
    account: role,
    courseLabel: getCourseLabel(role, cleanName),
    xp: progress.xp,
    rankLevel: rank.level,
    rankTitle: rank.title,
    completedLevels: progress.completedLevels,
    solvedOrders: progress.solvedOrders,
    unlockedTrophies: progress.unlockedTrophies,
    totalStars,
    currentActivity,
    online,
    joinedAt: existing?.joinedAt || now,
    lastActiveAt: now,
  };
}

export function recordToProgress(
  rec: StudentSessionRecord,
  soundEnabled = true
): EngineLabProgress {
  return {
    studentName: rec.studentName,
    xp: rec.xp,
    completedLevels: Array.isArray(rec.completedLevels) ? rec.completedLevels : [],
    solvedOrders: rec.solvedOrders && typeof rec.solvedOrders === 'object' ? rec.solvedOrders : {},
    unlockedTrophies: Array.isArray(rec.unlockedTrophies) ? rec.unlockedTrophies : [],
    soundEnabled,
  };
}

export function loadLocalStudentProgress(
  account: SessionAccount,
  studentName: string,
  soundEnabled = true
): EngineLabProgress | null {
  const key = makeStudentKey(account, studentName);
  const reg = readLocalRegistry();
  const found = reg[key];
  if (!found) return null;
  return recordToProgress(found, soundEnabled);
}

export function saveLocalStudentProgress(
  account: SessionAccount,
  progress: EngineLabProgress,
  currentActivity: string
): StudentSessionRecord | null {
  const rec = buildStudentSessionRecord(account, progress, currentActivity, true);
  if (!rec) return null;
  const reg = readLocalRegistry();
  reg[rec.studentKey] = rec;
  writeLocalRegistry(reg);
  return rec;
}

export function getLocalSessionSnapshot(): LabSessionSnapshot {
  const reg = readLocalRegistry();
  const students = Object.values(reg)
    .map(computeOnlineStatus)
    .sort(
      (a, b) => b.xp - a.xp || b.totalStars - a.totalStars || a.studentName.localeCompare(b.studentName)
    );
  return {
    students,
    sessionMeta: readLocalSessionMeta(),
  };
}

export function replaceLocalRegistryFromSnapshot(snapshot: LabSessionSnapshot): void {
  const next: Record<string, StudentSessionRecord> = {};
  for (const s of snapshot.students) {
    next[s.studentKey] = s;
  }
  writeLocalRegistry(next);
  try {
    window.localStorage.setItem(LOCAL_SESSION_META_KEY, JSON.stringify(snapshot.sessionMeta));
  } catch {
    // ignore
  }
}

export function createFreshProgressForStudent(
  studentName: string,
  soundEnabled = true
): EngineLabProgress {
  return {
    ...DEFAULT_LAB_PROGRESS,
    studentName: studentName.trim(),
    soundEnabled,
  };
}

export async function fetchServerStudentRecord(
  account: SessionAccount,
  studentName: string
): Promise<StudentSessionRecord | null> {
  const key = makeStudentKey(account, studentName);
  const cloudReg = await fetchCloudKey<Record<string, StudentSessionRecord>>(CLOUD_LAB_STUDENTS_KEY);
  if (cloudReg && typeof cloudReg === 'object' && cloudReg[key]) {
    const localReg = readLocalRegistry();
    localReg[key] = cloudReg[key];
    writeLocalRegistry(localReg);
    return cloudReg[key];
  }
  return null;
}
export class LabRealtimeClient {
  private pollTimer: number | null = null;
  private heartbeatTimer: number | null = null;
  private closed = false;
  private connected = false;
  private onSnapshot: (snap: LabSessionSnapshot, serverConnected: boolean) => void;
  private bc: BroadcastChannel | null = null;
  private pendingSync: StudentSessionRecord | null = null;

  constructor(onSnapshot: (snap: LabSessionSnapshot, serverConnected: boolean) => void) {
    this.onSnapshot = onSnapshot;
    if (typeof BroadcastChannel !== 'undefined') {
      try {
        this.bc = new BroadcastChannel(BROADCAST_CHANNEL_NAME);
        this.bc.onmessage = (ev) => {
          if (ev.data?.type === 'local:snapshot') {
            this.onSnapshot(getLocalSessionSnapshot(), this.connected);
          }
        };
      } catch {
        this.bc = null;
      }
    }
  }

  isWsOpen(): boolean {
    return this.connected;
  }

  private async pullFromCloud(): Promise<void> {
    if (this.closed) return;
    const [cloudReg, cloudMeta] = await Promise.all([
      fetchCloudKey<Record<string, StudentSessionRecord>>(CLOUD_LAB_STUDENTS_KEY),
      fetchCloudKey<LabSessionMeta>(CLOUD_LAB_META_KEY),
    ]);

    if (cloudReg !== null || cloudMeta !== null) {
      this.connected = true;
      const studentsMap = cloudReg && typeof cloudReg === 'object' ? cloudReg : {};
      const students = Object.values(studentsMap)
        .map(computeOnlineStatus)
        .sort(
          (a, b) =>
            b.xp - a.xp || b.totalStars - a.totalStars || a.studentName.localeCompare(b.studentName)
        );
      const snap: LabSessionSnapshot = {
        students,
        sessionMeta: cloudMeta || readLocalSessionMeta(),
      };
      replaceLocalRegistryFromSnapshot(snap);
      this.onSnapshot(snap, true);
    } else {
      this.connected = false;
      this.onSnapshot(getLocalSessionSnapshot(), false);
    }
  }

  connect(): void {
    if (this.closed || typeof window === 'undefined') return;
    if (this.pollTimer !== null) return;

    void this.pullFromCloud();

    this.pollTimer = window.setInterval(() => {
      void this.pullFromCloud();
    }, 3000);

    this.heartbeatTimer = window.setInterval(() => {
      if (this.pendingSync && this.pendingSync.online) {
        const refreshed: StudentSessionRecord = {
          ...this.pendingSync,
          lastActiveAt: new Date().toISOString(),
        };
        this.syncStudent(refreshed);
      }
    }, 15_000);
  }

  syncStudent(rec: StudentSessionRecord): void {
    this.pendingSync = rec;
    const localReg = readLocalRegistry();
    localReg[rec.studentKey] = rec;
    writeLocalRegistry(localReg);
    this.bc?.postMessage({ type: 'local:snapshot' });

    void (async () => {
      const cloudReg =
        (await fetchCloudKey<Record<string, StudentSessionRecord>>(CLOUD_LAB_STUDENTS_KEY)) || {};
      const existing = cloudReg[rec.studentKey];

      const mergedRec: StudentSessionRecord =
        existing && existing.xp > rec.xp
          ? {
              ...rec,
              xp: existing.xp,
              rankLevel: existing.rankLevel,
              rankTitle: existing.rankTitle,
              completedLevels:
                existing.completedLevels.length >= rec.completedLevels.length
                  ? existing.completedLevels
                  : rec.completedLevels,
              solvedOrders: { ...existing.solvedOrders, ...rec.solvedOrders },
              unlockedTrophies: Array.from(
                new Set([...existing.unlockedTrophies, ...rec.unlockedTrophies])
              ),
              totalStars: Math.max(existing.totalStars, rec.totalStars),
              joinedAt: existing.joinedAt || rec.joinedAt,
            }
          : {
              ...rec,
              joinedAt: existing?.joinedAt || rec.joinedAt,
            };

      cloudReg[rec.studentKey] = mergedRec;
      const ok = await upsertCloudKey(CLOUD_LAB_STUDENTS_KEY, cloudReg);
      if (ok) {
        this.connected = true;
        await this.pullFromCloud();
      }
    })();
  }

  leaveStudent(studentKey: string): void {
    if (this.pendingSync?.studentKey === studentKey) {
      this.pendingSync = null;
    }
    const localReg = readLocalRegistry();
    if (localReg[studentKey]) {
      localReg[studentKey] = {
        ...localReg[studentKey],
        online: false,
        lastActiveAt: new Date().toISOString(),
      };
      writeLocalRegistry(localReg);
    }

    void (async () => {
      const cloudReg = await fetchCloudKey<Record<string, StudentSessionRecord>>(
        CLOUD_LAB_STUDENTS_KEY
      );
      if (cloudReg && cloudReg[studentKey]) {
        cloudReg[studentKey] = {
          ...cloudReg[studentKey],
          online: false,
          lastActiveAt: new Date().toISOString(),
        };
        await upsertCloudKey(CLOUD_LAB_STUDENTS_KEY, cloudReg);
        await this.pullFromCloud();
      }
    })();
  }

  async restoreTeacherSession(
    students: StudentSessionRecord[],
    sessionMeta: LabSessionMeta,
    mode: 'replace' | 'merge'
  ): Promise<LabSessionSnapshot> {
    const cloudReg =
      mode === 'merge'
        ? (await fetchCloudKey<Record<string, StudentSessionRecord>>(CLOUD_LAB_STUDENTS_KEY)) ||
          readLocalRegistry()
        : {};

    const nextMap: Record<string, StudentSessionRecord> = mode === 'merge' ? { ...cloudReg } : {};
    for (const s of students) {
      const existing = nextMap[s.studentKey];
      if (existing && mode === 'merge') {
        nextMap[s.studentKey] = existing.xp >= s.xp ? existing : { ...s, online: false };
      } else {
        nextMap[s.studentKey] = { ...s, online: false };
      }
    }

    const nextMeta: LabSessionMeta = {
      ...sessionMeta,
      updatedAt: new Date().toISOString(),
    };

    const [okStudents, okMeta] = await Promise.all([
      upsertCloudKey(CLOUD_LAB_STUDENTS_KEY, nextMap),
      upsertCloudKey(CLOUD_LAB_META_KEY, nextMeta),
    ]);

    const snap: LabSessionSnapshot = {
      students: Object.values(nextMap)
        .map(computeOnlineStatus)
        .sort(
          (a, b) =>
            b.xp - a.xp || b.totalStars - a.totalStars || a.studentName.localeCompare(b.studentName)
        ),
      sessionMeta: nextMeta,
    };

    replaceLocalRegistryFromSnapshot(snap);
    this.bc?.postMessage({ type: 'local:snapshot' });
    this.connected = okStudents && okMeta;
    this.onSnapshot(snap, this.connected);
    return snap;
  }

  async resetTeacherSession(sessionName?: string): Promise<LabSessionSnapshot> {
    const now = new Date();
    const nextMeta: LabSessionMeta = {
      sessionName: sessionName || 'Sesión Taller ' + formatTodayDate(),
      startedAt: now.toISOString(),
      updatedAt: now.toISOString(),
    };

    const [okStudents, okMeta] = await Promise.all([
      upsertCloudKey(CLOUD_LAB_STUDENTS_KEY, {}),
      upsertCloudKey(CLOUD_LAB_META_KEY, nextMeta),
    ]);

    const snap: LabSessionSnapshot = {
      students: [],
      sessionMeta: nextMeta,
    };

    replaceLocalRegistryFromSnapshot(snap);
    this.bc?.postMessage({ type: 'local:snapshot' });
    this.connected = okStudents && okMeta;
    this.onSnapshot(snap, this.connected);
    return snap;
  }

  destroy(): void {
    this.closed = true;
    if (this.pollTimer !== null) window.clearInterval(this.pollTimer);
    if (this.heartbeatTimer !== null) window.clearInterval(this.heartbeatTimer);
    this.pollTimer = null;
    this.heartbeatTimer = null;
    this.bc?.close();
  }
}
// ==================== SAVE / LOAD FILES ====================

function triggerJsonDownload(filename: string, data: unknown): void {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function downloadStudentSaveFile(
  account: SessionAccount,
  progress: EngineLabProgress
): string {
  const role = toLabAccount(account);
  const payload: StudentSaveFile = {
    format: 'lcejc-lab-save-v1',
    exportedAt: new Date().toISOString(),
    account: role,
    progress,
  };
  const safeName = (progress.studentName || 'estudiante')
    .toLowerCase()
    .replace(/[^a-z0-9]+/gi, '-')
    .replace(/^-|-$/g, '');
  const dateTag = new Date().toISOString().slice(0, 10);
  const filename = 'partida-taller-' + (safeName || 'estudiante') + '-' + dateTag + '.json';
  triggerJsonDownload(filename, payload);
  return filename;
}

export function parseStudentSaveFile(
  rawText: string
): { ok: true; data: StudentSaveFile } | { ok: false; error: string } {
  try {
    const parsed = JSON.parse(rawText) as Partial<StudentSaveFile>;
    if (!parsed || parsed.format !== 'lcejc-lab-save-v1' || !parsed.progress) {
      return {
        ok: false,
        error: 'El archivo seleccionado no corresponde a una partida guardada válida del taller.',
      };
    }
    const p = parsed.progress as Partial<EngineLabProgress>;
    const cleanName = typeof p.studentName === 'string' ? p.studentName.trim() : '';
    if (!cleanName) {
      return { ok: false, error: 'El archivo de partida no contiene un nombre de estudiante válido.' };
    }
    const normalizedProgress: EngineLabProgress = {
      studentName: cleanName,
      xp: Math.max(0, Number(p.xp) || 0),
      completedLevels: Array.isArray(p.completedLevels) ? p.completedLevels : [],
      solvedOrders:
        p.solvedOrders && typeof p.solvedOrders === 'object'
          ? (p.solvedOrders as Record<string, SolvedWorkOrderRecord>)
          : {},
      unlockedTrophies: Array.isArray(p.unlockedTrophies) ? p.unlockedTrophies : [],
      soundEnabled: p.soundEnabled !== false,
      diplomaDate: p.diplomaDate,
    };
    return {
      ok: true,
      data: {
        format: 'lcejc-lab-save-v1',
        exportedAt: parsed.exportedAt || new Date().toISOString(),
        account: toLabAccount(parsed.account || 'tercero'),
        progress: normalizedProgress,
      },
    };
  } catch {
    return { ok: false, error: 'No se pudo leer el archivo JSON de partida.' };
  }
}

export function downloadTeacherSessionFile(snapshot: LabSessionSnapshot): string {
  const payload: TeacherSessionFile = {
    format: 'lcejc-teacher-session-v1',
    exportedAt: new Date().toISOString(),
    sessionMeta: snapshot.sessionMeta,
    students: snapshot.students,
  };
  const dateTag = new Date().toISOString().slice(0, 10);
  const filename = 'sesion-docente-taller-' + dateTag + '.json';
  triggerJsonDownload(filename, payload);
  return filename;
}

export function parseTeacherSessionFile(
  rawText: string
): { ok: true; data: TeacherSessionFile } | { ok: false; error: string } {
  try {
    const parsed = JSON.parse(rawText) as Partial<TeacherSessionFile>;
    if (!parsed || parsed.format !== 'lcejc-teacher-session-v1' || !Array.isArray(parsed.students)) {
      return {
        ok: false,
        error: 'El archivo seleccionado no es un respaldo de sesión docente válido.',
      };
    }
    return {
      ok: true,
      data: {
        format: 'lcejc-teacher-session-v1',
        exportedAt: parsed.exportedAt || new Date().toISOString(),
        sessionMeta: parsed.sessionMeta || readLocalSessionMeta(),
        students: parsed.students,
      },
    };
  } catch {
    return { ok: false, error: 'No se pudo leer el archivo JSON de la sesión.' };
  }
}

export function exportStudentsToExcel(snapshot: LabSessionSnapshot): string {
  const summaryRows = snapshot.students.map((s, idx) => {
    const solvedList = Object.keys(s.solvedOrders);
    const levelLabels = s.completedLevels
      .map((id) => ASSEMBLY_LEVELS.find((l) => l.id === id)?.number)
      .filter(Boolean)
      .map((n) => 'N' + String(n))
      .join(', ');

    const pctTotal = Math.round(
      ((s.completedLevels.length + solvedList.length) /
        (ASSEMBLY_LEVELS.length + DETECTIVE_ORDERS.length)) *
        100
    );

    return {
      '#': idx + 1,
      Estudiante: s.studentName,
      Curso: s.courseLabel,
      Estado: s.online ? 'En línea' : 'Desconectado',
      'Actividad actual': s.currentActivity,
      Rango: 'Nvl ' + s.rankLevel + ' · ' + s.rankTitle,
      'Puntaje XP': s.xp,
      'Avance General (%)': pctTotal,
      'Montajes Completados': s.completedLevels.length + ' / ' + ASSEMBLY_LEVELS.length,
      'Detalle Montajes': levelLabels || 'Ninguno',
      'Averías Resueltas (OT)': solvedList.length + ' / ' + DETECTIVE_ORDERS.length,
      'Estrellas Totales': s.totalStars,
      Trofeos: s.unlockedTrophies.length + ' / 8',
      'Hora Ingreso': new Date(s.joinedAt).toLocaleString('es-CL'),
      'Última Actividad': new Date(s.lastActiveAt).toLocaleString('es-CL'),
    };
  });

  const detailRows: Array<Record<string, string | number>> = [];
  for (const s of snapshot.students) {
    const entries = Object.entries(s.solvedOrders);
    if (entries.length === 0) {
      detailRows.push({
        Estudiante: s.studentName,
        Curso: s.courseLabel,
        'Código OT': 'Sin órdenes resueltas',
        Sistema: '-',
        Dificultad: '-',
        Estrellas: 0,
        'Tiempo (seg)': 0,
        Intentos: 0,
        'Usó Pista': '-',
        Fecha: '-',
      });
    } else {
      for (const [otId, rec] of entries) {
        const order = DETECTIVE_ORDERS.find((o) => o.id === otId);
        detailRows.push({
          Estudiante: s.studentName,
          Curso: s.courseLabel,
          'Código OT': order?.code || otId.toUpperCase(),
          Sistema: order?.systemLabel || '-',
          Dificultad: rec.difficulty === 'mecanico' ? 'Mecánico' : 'Aprendiz',
          Estrellas: rec.stars,
          'Tiempo (seg)': rec.elapsedSec,
          Intentos: rec.attempts,
          'Usó Pista': rec.usedHint ? 'Sí' : 'No',
          Fecha: rec.solvedAt || '-',
        });
      }
    }
  }

  const wb = XLSX.utils.book_new();
  const wsSummary = XLSX.utils.json_to_sheet(
    summaryRows.length > 0
      ? summaryRows
      : [
          {
            Mensaje: 'No hay estudiantes registrados en esta sesión todavía.',
          },
        ]
  );
  wsSummary['!cols'] = [
    { wch: 4 },
    { wch: 26 },
    { wch: 26 },
    { wch: 13 },
    { wch: 30 },
    { wch: 26 },
    { wch: 12 },
    { wch: 16 },
    { wch: 18 },
    { wch: 22 },
    { wch: 20 },
    { wch: 15 },
    { wch: 12 },
    { wch: 20 },
    { wch: 20 },
  ];
  XLSX.utils.book_append_sheet(wb, wsSummary, 'Resumen Estudiantes');

  const wsDetails = XLSX.utils.json_to_sheet(
    detailRows.length > 0
      ? detailRows
      : [{ Mensaje: 'Sin registros detallados de órdenes OT.' }]
  );
  wsDetails['!cols'] = [
    { wch: 26 },
    { wch: 24 },
    { wch: 14 },
    { wch: 22 },
    { wch: 14 },
    { wch: 10 },
    { wch: 12 },
    { wch: 10 },
    { wch: 10 },
    { wch: 14 },
  ];
  XLSX.utils.book_append_sheet(wb, wsDetails, 'Detalle Averías OT');

  const dateTag = new Date().toISOString().slice(0, 10);
  const filename = 'registro-estudiantes-taller-' + dateTag + '.xlsx';
  XLSX.writeFile(wb, filename);
  return filename;
}
