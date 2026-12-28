import React, { useMemo, useRef, useState } from 'react';
import {
  Activity,
  Award,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Download,
  FileSpreadsheet,
  Radio,
  RotateCcw,
  Search,
  Star,
  Trophy,
  Upload,
  Users,
  Wrench,
  X,
} from 'lucide-react';
import { ASSEMBLY_LEVELS, DETECTIVE_ORDERS, LAB_TROPHIES } from '../../data/engineLabData';
import { parseTeacherSessionFile } from '../../engine/labSessionSync';
import {
  LabSessionMeta,
  LabSessionSnapshot,
  StudentSessionRecord,
} from '../../types/engineLab';

interface TeacherDashboardViewProps {
  snapshot: LabSessionSnapshot;
  serverConnected: boolean;
  onExportExcel: () => string;
  onSaveSession: () => string;
  onRestoreSession: (
    students: StudentSessionRecord[],
    meta: LabSessionMeta,
    mode: 'replace' | 'merge'
  ) => Promise<void>;
  onResetSession: (sessionName?: string) => Promise<void>;
}

type CourseFilter = 'all' | 'tercero' | 'cuarto';
type OnlineFilter = 'all' | 'online';
type SortMode = 'xp' | 'recent' | 'progress' | 'name';

function formatShortTime(iso: string): string {
  try {
    return new Date(iso).toLocaleTimeString('es-CL', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
  } catch {
    return '-';
  }
}

function formatDateTime(iso: string): string {
  try {
    return new Date(iso).toLocaleString('es-CL', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return '-';
  }
}

export function TeacherDashboardView({
  snapshot,
  serverConnected,
  onExportExcel,
  onSaveSession,
  onRestoreSession,
  onResetSession,
}: TeacherDashboardViewProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [searchQuery, setSearchQuery] = useState('');
  const [courseFilter, setCourseFilter] = useState<CourseFilter>('all');
  const [onlineFilter, setOnlineFilter] = useState<OnlineFilter>('all');
  const [sortMode, setSortMode] = useState<SortMode>('xp');
  const [expandedKey, setExpandedKey] = useState<string | null>(null);

  const [notice, setNotice] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);

  // Restore session modal state
  const [pendingRestore, setPendingRestore] = useState<{
    filename: string;
    students: StudentSessionRecord[];
    sessionMeta: LabSessionMeta;
  } | null>(null);
  const [busyAction, setBusyAction] = useState(false);

  // Reset session modal state
  const [resetModalOpen, setResetModalOpen] = useState(false);
  const [newSessionName, setNewSessionName] = useState('');

  const totalTasks = ASSEMBLY_LEVELS.length + DETECTIVE_ORDERS.length;

  const stats = useMemo(() => {
    const list = snapshot.students;
    const onlineCount = list.filter((s) => s.online).length;
    const totalStudents = list.length;
    const totalOrdersSolved = list.reduce(
      (sum, s) => sum + Object.keys(s.solvedOrders).length,
      0
    );
    const totalStarsEarned = list.reduce((sum, s) => sum + s.totalStars, 0);
    const avgProgressPct =
      totalStudents === 0
        ? 0
        : Math.round(
            list.reduce((sum, s) => {
              const done = s.completedLevels.length + Object.keys(s.solvedOrders).length;
              return sum + (done / totalTasks) * 100;
            }, 0) / totalStudents
          );

    return {
      onlineCount,
      totalStudents,
      totalOrdersSolved,
      totalStarsEarned,
      avgProgressPct,
    };
  }, [snapshot.students, totalTasks]);

  const filteredStudents = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = snapshot.students.filter((s) => {
      if (courseFilter !== 'all' && s.account !== courseFilter) return false;
      if (onlineFilter === 'online' && !s.online) return false;
      if (q) {
        const hay = `${s.studentName} ${s.courseLabel} ${s.currentActivity}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    list.sort((a, b) => {
      if (sortMode === 'xp') {
        return (
          b.xp - a.xp ||
          b.totalStars - a.totalStars ||
          a.studentName.localeCompare(b.studentName)
        );
      }
      if (sortMode === 'recent') {
        return new Date(b.lastActiveAt).getTime() - new Date(a.lastActiveAt).getTime();
      }
      if (sortMode === 'progress') {
        const progA = a.completedLevels.length + Object.keys(a.solvedOrders).length;
        const progB = b.completedLevels.length + Object.keys(b.solvedOrders).length;
        return progB - progA || b.xp - a.xp;
      }
      return a.studentName.localeCompare(b.studentName);
    });

    return list;
  }, [snapshot.students, searchQuery, courseFilter, onlineFilter, sortMode]);

  const handleExcelClick = () => {
    try {
      const filename = onExportExcel();
      setNotice({
        kind: 'ok',
        text: `Archivo Excel "${filename}" generado con el resumen y detalle de ${snapshot.students.length} participantes.`,
      });
    } catch {
      setNotice({
        kind: 'err',
        text: 'No se pudo generar el archivo Excel. Verifica que el navegador permita descargas.',
      });
    }
  };

  const handleSaveSessionClick = () => {
    try {
      const filename = onSaveSession();
      setNotice({
        kind: 'ok',
        text: `Sesión del día guardada en "${filename}" (${snapshot.students.length} registros).`,
      });
    } catch {
      setNotice({
        kind: 'err',
        text: 'No se pudo descargar el archivo de respaldo de la sesión.',
      });
    }
  };

  const handleUploadSessionFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    try {
      const text = await file.text();
      const parsed = parseTeacherSessionFile(text);
      if (!parsed.ok) {
        setNotice({ kind: 'err', text: parsed.error });
        return;
      }
      setPendingRestore({
        filename: file.name,
        students: parsed.data.students,
        sessionMeta: parsed.data.sessionMeta,
      });
    } catch {
      setNotice({
        kind: 'err',
        text: 'Error al leer el archivo de sesión seleccionado.',
      });
    }
  };

  const confirmRestore = async (mode: 'replace' | 'merge') => {
    if (!pendingRestore) return;
    setBusyAction(true);
    try {
      await onRestoreSession(
        pendingRestore.students,
        pendingRestore.sessionMeta,
        mode
      );
      setNotice({
        kind: 'ok',
        text:
          mode === 'merge'
            ? `Sesión "${pendingRestore.filename}" combinada correctamente (${pendingRestore.students.length} registros procesados).`
            : `Sesión "${pendingRestore.filename}" cargada y restaurada (${pendingRestore.students.length} participantes).`,
      });
      setPendingRestore(null);
    } catch {
      setNotice({
        kind: 'err',
        text: 'Ocurrió un problema al restaurar la sesión en el servidor.',
      });
    } finally {
      setBusyAction(false);
    }
  };

  const confirmResetSession = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusyAction(true);
    try {
      await onResetSession(newSessionName.trim() || undefined);
      setNotice({
        kind: 'ok',
        text: 'Se inició una nueva sesión de taller en blanco.',
      });
      setResetModalOpen(false);
      setNewSessionName('');
      setExpandedKey(null);
    } catch {
      setNotice({
        kind: 'err',
        text: 'No se pudo reiniciar la sesión en el servidor.',
      });
    } finally {
      setBusyAction(false);
    }
  };

  return (
    <section className="space-y-5">
      <input
        ref={fileInputRef}
        type="file"
        accept=".json,application/json"
        className="hidden"
        onChange={handleUploadSessionFile}
      />

      {/* Restore Choice Modal */}
      {pendingRestore && (
        <div className="fixed inset-0 z-50 bg-slate-950/75 flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-6 shadow-2xl space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="font-mono text-[11px] font-bold text-sky-600 dark:text-sky-400 uppercase">
                  Cargar respaldo de sesión
                </div>
                <h3 className="font-display font-bold text-lg text-slate-900 dark:text-slate-100">
                  {pendingRestore.sessionMeta.sessionName}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setPendingRestore(null)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-3.5 text-xs space-y-1">
              <div>
                <strong>Archivo:</strong> {pendingRestore.filename}
              </div>
              <div>
                <strong>Participantes en el respaldo:</strong>{' '}
                <span className="font-mono font-bold tabular-nums">
                  {pendingRestore.students.length}
                </span>
              </div>
              <div className="text-slate-500 dark:text-slate-400">
                Última actualización: {formatDateTime(pendingRestore.sessionMeta.updatedAt)}
              </div>
            </div>

            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
              Elige cómo deseas aplicar este archivo sobre la sesión actual del taller:
            </p>

            <div className="space-y-2">
              <button
                type="button"
                disabled={busyAction}
                onClick={() => confirmRestore('merge')}
                className="w-full py-2.5 px-4 rounded-xl text-xs font-bold bg-sky-600 hover:bg-sky-700 text-white transition-colors cursor-pointer disabled:opacity-50"
              >
                Combinar con la sesión actual (mantiene el mayor puntaje XP)
              </button>
              <button
                type="button"
                disabled={busyAction}
                onClick={() => confirmRestore('replace')}
                className="w-full py-2.5 px-4 rounded-xl text-xs font-bold bg-orange-500 hover:bg-orange-600 text-slate-950 transition-colors cursor-pointer disabled:opacity-50"
              >
                Reemplazar toda la sesión actual con este archivo
              </button>
              <button
                type="button"
                disabled={busyAction}
                onClick={() => setPendingRestore(null)}
                className="w-full py-2 px-4 rounded-xl text-xs font-medium border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                Cancelar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* New Session Confirmation Modal */}
      {resetModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/75 flex items-center justify-center p-4">
          <form
            onSubmit={confirmResetSession}
            className="w-full max-w-md rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-6 shadow-2xl space-y-4"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="font-mono text-[11px] font-bold text-amber-600 dark:text-amber-400 uppercase">
                  Iniciar nueva sesión de clase
                </div>
                <h3 className="font-display font-bold text-lg text-slate-900 dark:text-slate-100">
                  Limpiar registro de participantes
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setResetModalOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
              Esta acción limpia la tabla actual del dashboard para comenzar una nueva clase o grupo. Si deseas conservar el historial del grupo anterior, descarga primero el Excel o usa <strong>Guardar sesión del día</strong>.
            </p>

            <div>
              <label
                htmlFor="teacher-new-session-name"
                className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
              >
                Nombre de la nueva sesión (opcional)
              </label>
              <input
                id="teacher-new-session-name"
                type="text"
                value={newSessionName}
                onChange={(e) => setNewSessionName(e.target.value)}
                placeholder="Ej. 3.º Medio A · Bloque Mañana"
                className="w-full px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-orange-500/40"
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setResetModalOpen(false)}
                className="px-3.5 py-2 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={busyAction}
                className="px-4 py-2 rounded-lg text-xs font-bold bg-red-600 hover:bg-red-700 text-white transition-colors cursor-pointer disabled:opacity-50"
              >
                Confirmar nueva sesión
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Header & Teacher Toolbar */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2.5">
              <h3 className="font-display font-bold text-lg sm:text-xl text-slate-900 dark:text-slate-100">
                Dashboard Docente · Seguimiento en Tiempo Real
              </h3>
              <span
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-mono font-semibold border ${
                  serverConnected
                    ? 'border-emerald-500/50 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                    : 'border-amber-500/50 bg-amber-500/10 text-amber-700 dark:text-amber-300'
                }`}
              >
                <Radio className="w-3.5 h-3.5" />
                <span>
                  {serverConnected
                    ? '● Servidor en tiempo real'
                    : '○ Modo local (pestañas del equipo)'}
                </span>
              </span>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Sesión activa: <strong className="text-slate-800 dark:text-slate-200">{snapshot.sessionMeta.sessionName}</strong> · Actualizado: {formatDateTime(snapshot.sessionMeta.updatedAt)}
            </p>
          </div>

          {/* Action Buttons */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleExcelClick}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white transition-colors cursor-pointer whitespace-nowrap"
            >
              <FileSpreadsheet className="w-4 h-4" />
              <span>Exportar Excel (.xlsx)</span>
            </button>

            <button
              type="button"
              onClick={handleSaveSessionClick}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-bold bg-sky-600 hover:bg-sky-700 text-white transition-colors cursor-pointer whitespace-nowrap"
            >
              <Download className="w-4 h-4" />
              <span>Guardar sesión del día</span>
            </button>

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer whitespace-nowrap"
            >
              <Upload className="w-4 h-4" />
              <span>Cargar sesión</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setNewSessionName('');
                setResetModalOpen(true);
              }}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold border border-red-300 dark:border-red-900/70 text-red-700 dark:text-red-300 hover:bg-red-50 dark:hover:bg-red-950/40 transition-colors cursor-pointer whitespace-nowrap"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Nueva sesión</span>
            </button>
          </div>
        </div>

        {notice && (
          <div
            className={`rounded-xl border px-3.5 py-2.5 flex items-center justify-between gap-3 text-xs ${
              notice.kind === 'ok'
                ? 'border-emerald-400/60 bg-emerald-50 dark:bg-emerald-950/35 text-emerald-800 dark:text-emerald-200'
                : 'border-red-400/60 bg-red-50 dark:bg-red-950/35 text-red-800 dark:text-red-200'
            }`}
          >
            <span>{notice.text}</span>
            <button
              type="button"
              onClick={() => setNotice(null)}
              className="p-0.5 rounded hover:bg-black/10 dark:hover:bg-white/10 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}
      </div>

      {/* KPI Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 font-mono">
            <span>EN LÍNEA AHORA</span>
            <Activity className="w-4 h-4 text-emerald-500" />
          </div>
          <div className="font-display font-bold text-2xl text-emerald-600 dark:text-emerald-400 tabular-nums mt-1">
            {stats.onlineCount}
          </div>
          <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
            Estudiantes conectados activamente
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 font-mono">
            <span>TOTAL PARTICIPANTES</span>
            <Users className="w-4 h-4 text-sky-500" />
          </div>
          <div className="font-display font-bold text-2xl text-slate-900 dark:text-slate-100 tabular-nums mt-1">
            {stats.totalStudents}
          </div>
          <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
            Registrados en la sesión del día
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 font-mono">
            <span>PROMEDIO AVANCE</span>
            <Wrench className="w-4 h-4 text-orange-500" />
          </div>
          <div className="font-display font-bold text-2xl text-orange-600 dark:text-orange-400 tabular-nums mt-1">
            {stats.avgProgressPct}%
          </div>
          <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
            Entre Montaje ({ASSEMBLY_LEVELS.length}) y Detective ({DETECTIVE_ORDERS.length})
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 font-mono">
            <span>AVERÍAS RESUELTAS</span>
            <Award className="w-4 h-4 text-amber-500" />
          </div>
          <div className="font-display font-bold text-2xl text-slate-900 dark:text-slate-100 tabular-nums mt-1">
            {stats.totalOrdersSolved}{' '}
            <span className="text-xs font-mono font-semibold text-amber-500">
              · {stats.totalStarsEarned} ★
            </span>
          </div>
          <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
            Órdenes de trabajo completadas
          </div>
        </div>
      </div>

      {/* Filters & Search */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3.5 flex flex-wrap items-center justify-between gap-3">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Buscar por nombre del estudiante o actividad..."
            className="w-full pl-9 pr-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-orange-500/40"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-lg border border-slate-200 dark:border-slate-700 p-0.5 bg-slate-50 dark:bg-slate-950">
            {(
              [
                ['all', 'Todos'],
                ['tercero', '3.º Medio'],
                ['cuarto', '4.º Medio'],
              ] as Array<[CourseFilter, string]>
            ).map(([val, label]) => (
              <button
                key={val}
                type="button"
                onClick={() => setCourseFilter(val)}
                className={`px-2.5 py-1 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                  courseFilter === val
                    ? 'bg-orange-500 text-slate-950'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-slate-200/60 dark:hover:bg-slate-800'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() =>
              setOnlineFilter((prev) => (prev === 'all' ? 'online' : 'all'))
            }
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
              onlineFilter === 'online'
                ? 'border-emerald-500 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-600 dark:text-slate-300'
            }`}
          >
            {onlineFilter === 'online' ? '● Solo en línea' : 'Todos los estados'}
          </button>

          <select
            value={sortMode}
            onChange={(e) => setSortMode(e.target.value as SortMode)}
            aria-label="Ordenar estudiantes"
            className="px-3 py-1.5 rounded-lg text-xs font-semibold border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-700 dark:text-slate-200 focus:outline-none cursor-pointer"
          >
            <option value="xp">Orden: Mayor puntaje XP</option>
            <option value="progress">Orden: Mayor avance</option>
            <option value="recent">Orden: Más reciente</option>
            <option value="name">Orden: Nombre A–Z</option>
          </select>
        </div>
      </div>

      {/* Live Student Leaderboard Table */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
        {filteredStudents.length === 0 ? (
          <div className="p-10 text-center space-y-2">
            <Users className="w-8 h-8 text-slate-400 mx-auto" />
            <div className="font-display font-bold text-sm text-slate-800 dark:text-slate-200">
              {snapshot.students.length === 0
                ? 'Aún no hay estudiantes conectados en esta sesión'
                : 'Ningún estudiante coincide con el filtro aplicado'}
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">
              Cuando los estudiantes ingresen su nombre en el módulo de Diagnóstico de Fallas (3.º o 4.º Medio), aparecerán automáticamente aquí con su progreso en vivo.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/70 font-mono text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase">
                  <th className="py-3 px-3.5 w-10">#</th>
                  <th className="py-3 px-3">Estado</th>
                  <th className="py-3 px-3">Estudiante</th>
                  <th className="py-3 px-3">Actividad actual</th>
                  <th className="py-3 px-3">Rango y XP</th>
                  <th className="py-3 px-3">Montaje</th>
                  <th className="py-3 px-3">Detective OT</th>
                  <th className="py-3 px-3">Última actividad</th>
                  <th className="py-3 px-3 text-right">Detalle</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-xs">
                {filteredStudents.map((s, idx) => {
                  const solvedEntries = Object.entries(s.solvedOrders);
                  const isExpanded = expandedKey === s.studentKey;
                  const pctMount = Math.round(
                    (s.completedLevels.length / ASSEMBLY_LEVELS.length) * 100
                  );

                  return (
                    <React.Fragment key={s.studentKey}>
                      <tr className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors">
                        <td className="py-3 px-3.5 font-mono font-bold text-slate-500 dark:text-slate-400 tabular-nums">
                          {idx + 1}
                        </td>
                        <td className="py-3 px-3 whitespace-nowrap">
                          <span
                            className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md font-mono text-[11px] font-semibold ${
                              s.online
                                ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                                : 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400'
                            }`}
                          >
                            <span>{s.online ? '● En línea' : '○ Inactivo'}</span>
                          </span>
                        </td>
                        <td className="py-3 px-3">
                          <div className="font-display font-bold text-slate-900 dark:text-slate-100">
                            {s.studentName}
                          </div>
                          <div className="text-[11px] text-slate-500 dark:text-slate-400">
                            {s.courseLabel}
                          </div>
                        </td>
                        <td className="py-3 px-3 text-slate-700 dark:text-slate-300 max-w-[230px]">
                          <div className="truncate font-medium" title={s.currentActivity}>
                            {s.currentActivity}
                          </div>
                        </td>
                        <td className="py-3 px-3 whitespace-nowrap">
                          <div className="font-mono font-bold text-orange-600 dark:text-orange-400 tabular-nums">
                            {s.xp} XP
                          </div>
                          <div className="text-[11px] text-slate-500 dark:text-slate-400">
                            Nvl {s.rankLevel} · {s.rankTitle}
                          </div>
                        </td>
                        <td className="py-3 px-3 min-w-[125px]">
                          <div className="flex items-center justify-between font-mono text-[11px] tabular-nums mb-1">
                            <span className="font-semibold text-slate-800 dark:text-slate-200">
                              {s.completedLevels.length}/{ASSEMBLY_LEVELS.length}
                            </span>
                            <span className="text-slate-500">{pctMount}%</span>
                          </div>
                          <div className="h-1.5 rounded-sm bg-slate-200 dark:bg-slate-800 overflow-hidden">
                            <div
                              className="h-full bg-emerald-500 transition-all"
                              style={{ width: `${pctMount}%` }}
                            />
                          </div>
                        </td>
                        <td className="py-3 px-3 whitespace-nowrap font-mono tabular-nums">
                          <span className="font-semibold text-sky-600 dark:text-sky-400">
                            {solvedEntries.length}/{DETECTIVE_ORDERS.length}
                          </span>
                          <span className="text-amber-500 ml-2 font-semibold">
                            {s.totalStars} ★
                          </span>
                        </td>
                        <td className="py-3 px-3 whitespace-nowrap font-mono text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                          <span className="inline-flex items-center gap-1">
                            <Clock className="w-3 h-3" />
                            {formatShortTime(s.lastActiveAt)}
                          </span>
                        </td>
                        <td className="py-3 px-3 text-right">
                          <button
                            type="button"
                            onClick={() =>
                              setExpandedKey(isExpanded ? null : s.studentKey)
                            }
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-[11px] font-semibold text-slate-700 dark:text-slate-200 cursor-pointer"
                          >
                            <span>{isExpanded ? 'Ocultar' : 'Ver'}</span>
                            {isExpanded ? (
                              <ChevronUp className="w-3.5 h-3.5" />
                            ) : (
                              <ChevronDown className="w-3.5 h-3.5" />
                            )}
                          </button>
                        </td>
                      </tr>

                      {isExpanded && (
                        <tr className="bg-slate-50/70 dark:bg-slate-950/60">
                          <td colSpan={9} className="p-4">
                            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
                              {/* Left: Montaje & Trophies */}
                              <div className="lg:col-span-5 space-y-3">
                                <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500 dark:text-slate-400 font-mono">
                                  <span>Ingreso: {formatDateTime(s.joinedAt)}</span>
                                  <span className="inline-flex items-center gap-1 text-amber-600 dark:text-amber-400 font-semibold">
                                    <Trophy className="w-3.5 h-3.5" />
                                    Trofeos: {s.unlockedTrophies.length}/{LAB_TROPHIES.length}
                                  </span>
                                </div>

                                <div className="space-y-1.5">
                                  <div className="font-mono text-[11px] font-bold text-slate-700 dark:text-slate-300 uppercase">
                                    Niveles de Montaje Completados
                                  </div>
                                  <div className="grid grid-cols-2 gap-1.5">
                                    {ASSEMBLY_LEVELS.map((lvl) => {
                                      const ok = s.completedLevels.includes(lvl.id);
                                      return (
                                        <div
                                          key={lvl.id}
                                          className={`px-2.5 py-1.5 rounded-md border text-[11px] flex items-center gap-1.5 ${
                                            ok
                                              ? 'border-emerald-400/50 bg-emerald-500/10 text-emerald-800 dark:text-emerald-300'
                                              : 'border-slate-200 dark:border-slate-800 text-slate-400'
                                          }`}
                                        >
                                          <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                                          <span className="truncate">
                                            N{lvl.number}. {lvl.title}
                                          </span>
                                        </div>
                                      );
                                    })}
                                  </div>
                                </div>
                              </div>

                              {/* Right: Solved Detective Orders */}
                              <div className="lg:col-span-7 space-y-1.5">
                                <div className="font-mono text-[11px] font-bold text-slate-700 dark:text-slate-300 uppercase">
                                  Detalle de Órdenes de Diagnóstico (Detective)
                                </div>
                                {solvedEntries.length === 0 ? (
                                  <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3 text-xs text-slate-500">
                                    Este estudiante aún no ha resuelto órdenes de diagnóstico Detective.
                                  </div>
                                ) : (
                                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                    {solvedEntries.map(([otId, rec]) => {
                                      const order = DETECTIVE_ORDERS.find(
                                        (o) => o.id === otId
                                      );
                                      return (
                                        <div
                                          key={otId}
                                          className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 py-2 flex items-center justify-between gap-2"
                                        >
                                          <div className="min-w-0">
                                            <div className="font-mono text-[11px] font-bold text-orange-600 dark:text-orange-400">
                                              {order?.code || otId.toUpperCase()} ·{' '}
                                              {order?.systemLabel || ''}
                                            </div>
                                            <div className="text-[11px] text-slate-600 dark:text-slate-300 truncate">
                                              {rec.difficulty === 'mecanico'
                                                ? 'Mecánico'
                                                : 'Aprendiz'}{' '}
                                              · {rec.elapsedSec}s · {rec.attempts} int.
                                            </div>
                                          </div>
                                          <div className="flex items-center gap-0.5 text-amber-500 shrink-0">
                                            {[1, 2, 3].map((n) => (
                                              <Star
                                                key={n}
                                                className={`w-3.5 h-3.5 ${
                                                  n <= rec.stars
                                                    ? 'fill-amber-400'
                                                    : 'opacity-25'
                                                }`}
                                              />
                                            ))}
                                          </div>
                                        </div>
                                      );
                                    })}
                                  </div>
                                )}
                              </div>
                            </div>
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </section>
  );
}
