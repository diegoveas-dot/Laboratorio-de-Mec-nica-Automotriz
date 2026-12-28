import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  Award,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clock,
  Cpu,
  Download,
  Edit3,
  FileSpreadsheet,
  Flame,
  Gauge,
  HelpCircle,
  Home,
  KeyRound,
  Lock,
  Play,
  Save,
  Search,
  ShieldCheck,
  Square,
  Star,
  Target,
  Trophy,
  Unlock,
  Upload,
  Users,
  Volume2,
  VolumeX,
  Wrench,
  X,
  Zap,
} from 'lucide-react';
import {
  ASSEMBLY_LEVELS,
  AUTO_SYSTEMS,
  DEFAULT_LAB_PROGRESS,
  DETECTIVE_ORDERS,
  getDailyChallengeOrder,
  getDailyDateLabel,
  getRankInfo,
  LAB_TROPHIES,
  LIBRARY_TOPICS,
  WORKSHOP_TOOLS,
} from '../data/engineLabData';
import {
  createFreshProgressForStudent,
  downloadStudentSaveFile,
  downloadTeacherSessionFile,
  exportStudentsToExcel,
  fetchServerStudentRecord,
  getLastActiveStudentName,
  getLocalSessionSnapshot,
  LabRealtimeClient,
  loadLocalStudentProgress,
  makeStudentKey,
  normalizeStudentName,
  parseStudentSaveFile,
  recordToProgress,
  saveLocalStudentProgress,
  setLastActiveStudentName,
} from '../engine/labSessionSync';
import { SessionAccount } from '../types/automotive';
import {
  AssemblyLevel,
  DetectiveDifficulty,
  DetectiveWorkOrder,
  EngineLabProgress,
  EngineLabTab,
  EngineSystemId,
  LabSessionMeta,
  LabSessionSnapshot,
  MultimeterLabMode,
  StudentSessionRecord,
} from '../types/engineLab';
import { DiplomaSection, getCourseLabel, REQUIRED_LEVELS_FOR_DIPLOMA, REQUIRED_ORDERS_FOR_DIPLOMA } from './engineLab/DiplomaSection';
import { AssemblyStageSchematic, DetectiveStageSchematic, PartVectorIcon } from './engineLab/LabSchematics';
import { TeacherDashboardView } from './engineLab/TeacherDashboardView';

interface EngineElectricalLabViewProps {
  account: SessionAccount;
  accountName: string;
}

function playWorkshopTone(enabled: boolean, kind: 'ok' | 'err' | 'win' | 'probe') {
  if (!enabled || typeof window === 'undefined') return;
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);
    const now = ctx.currentTime;

    if (kind === 'ok') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(520, now);
      osc.frequency.exponentialRampToValueAtTime(760, now + 0.08);
      gain.gain.setValueAtTime(0.06, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
      osc.start(now);
      osc.stop(now + 0.12);
    } else if (kind === 'err') {
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(190, now);
      osc.frequency.linearRampToValueAtTime(140, now + 0.14);
      gain.gain.setValueAtTime(0.05, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
      osc.start(now);
      osc.stop(now + 0.17);
    } else if (kind === 'probe') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(880, now);
      gain.gain.setValueAtTime(0.04, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
      osc.start(now);
      osc.stop(now + 0.07);
    } else {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(523.25, now);
      osc.frequency.setValueAtTime(659.25, now + 0.09);
      osc.frequency.setValueAtTime(783.99, now + 0.18);
      gain.gain.setValueAtTime(0.07, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.34);
      osc.start(now);
      osc.stop(now + 0.35);
    }
  } catch {
    // ignore audio restriction errors
  }
}

function computeUnlockedTrophies(p: EngineLabProgress): string[] {
  const unlocked = new Set(p.unlockedTrophies);
  const completedCount = p.completedLevels.length;
  const solvedValues = Object.values(p.solvedOrders);
  const solvedCount = solvedValues.length;

  if (p.completedLevels.includes('lvl-1')) unlocked.add('t-first-build');
  if (completedCount >= 3) unlocked.add('t-taller-marcha');
  if (solvedCount >= 1) unlocked.add('t-detective-novato');
  if (solvedValues.some((s) => s.stars === 3)) unlocked.add('t-ojo-clinico');
  if (p.completedLevels.includes('lvl-3') && p.completedLevels.includes('lvl-4')) {
    unlocked.add('t-carga-encendido');
  }
  if (solvedCount >= 6) unlocked.add('t-multimetro-pro');
  if (p.completedLevels.includes('lvl-8')) unlocked.add('t-examen-final');
  if (completedCount >= REQUIRED_LEVELS_FOR_DIPLOMA && solvedCount >= REQUIRED_ORDERS_FOR_DIPLOMA) {
    unlocked.add('t-certificado');
  }
  return Array.from(unlocked);
}

export function EngineElectricalLabView({
  account,
  accountName,
}: EngineElectricalLabViewProps) {
  const isTeacher = account === 'docente';

  const [progress, setProgress] = useState<EngineLabProgress>(() => {
    const lastName = getLastActiveStudentName(account);
    if (lastName) {
      const saved = loadLocalStudentProgress(account, lastName);
      if (saved) return saved;
      return createFreshProgressForStudent(lastName, true);
    }
    if (isTeacher) {
      return createFreshProgressForStudent('Docente de Taller', true);
    }
    return {
      ...DEFAULT_LAB_PROGRESS,
      studentName: '',
    };
  });

  // Student name onboarding / switching modal
  const [nameInput, setNameInput] = useState(progress.studentName || '');
  const [editingName, setEditingName] = useState(() => !progress.studentName && !isTeacher);
  const [startFreshOnRename, setStartFreshOnRename] = useState(false);
  const [loadingProfile, setLoadingProfile] = useState(false);

  // Save/load feedback banner
  const [labNotice, setLabNotice] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);
  const studentSaveInputRef = useRef<HTMLInputElement | null>(null);

  // Real-time multi-student session state
  const realtimeRef = useRef<LabRealtimeClient | null>(null);
  const [sessionSnapshot, setSessionSnapshot] = useState<LabSessionSnapshot>(() =>
    getLocalSessionSnapshot()
  );
  const [serverConnected, setServerConnected] = useState(false);

  // Teacher utility mode
  const [teacherModeActive, setTeacherModeActive] = useState(false);

  // Navigation
  const [activeTab, setActiveTab] = useState<EngineLabTab>('inicio');

  // Montaje state
  const [selectedLevelId, setSelectedLevelId] = useState<string | null>(null);
  const [mountedIds, setMountedIds] = useState<string[]>([]);
  const [mountFeedback, setMountFeedback] = useState<{
    kind: 'info' | 'ok' | 'err';
    text: string;
  } | null>(null);
  const [levelRunning, setLevelRunning] = useState(false);
  const [levelSuccessBanner, setLevelSuccessBanner] = useState(false);
  const [theoryModalOpen, setTheoryModalOpen] = useState(false);

  // Detective state
  const [difficulty, setDifficulty] = useState<DetectiveDifficulty>('aprendiz');
  const [systemFilter, setSystemFilter] = useState<EngineSystemId | 'all'>('all');
  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(null);
  const [meterMode, setMeterMode] = useState<MultimeterLabMode>('vdc');
  const [ignitionOn, setIgnitionOn] = useState(true);
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const [measuredNodes, setMeasuredNodes] = useState<string[]>([]);
  const [selectedHypothesis, setSelectedHypothesis] = useState<string>('');
  const [selectedRepair, setSelectedRepair] = useState<string>('');
  const [detectiveFeedback, setDetectiveFeedback] = useState<string>('');
  const [wrongAttempts, setWrongAttempts] = useState(0);
  const [usedHint, setUsedHint] = useState(false);
  const [orderRepaired, setOrderRepaired] = useState(false);
  const [elapsedSec, setElapsedSec] = useState(0);

  // Biblioteca accordion
  const [openTopicId, setOpenTopicId] = useState<string>(LIBRARY_TOPICS[0].id);

  const activeLevel: AssemblyLevel | null = useMemo(
    () => ASSEMBLY_LEVELS.find((l) => l.id === selectedLevelId) || null,
    [selectedLevelId]
  );

  const activeOrder: DetectiveWorkOrder | null = useMemo(
    () => DETECTIVE_ORDERS.find((o) => o.id === selectedOrderId) || null,
    [selectedOrderId]
  );

  const rank = useMemo(() => getRankInfo(progress.xp), [progress.xp]);
  const rankPct = useMemo(() => {
    const span = Math.max(1, rank.nextXp - rank.minXp);
    return Math.min(100, Math.round(((progress.xp - rank.minXp) / span) * 100));
  }, [progress.xp, rank]);

  const totalStars = useMemo(
    () => Object.values(progress.solvedOrders).reduce((acc, r) => acc + r.stars, 0),
    [progress.solvedOrders]
  );

  const dailyOrder = useMemo(() => getDailyChallengeOrder(), []);

  const currentActivityLabel = useMemo(() => {
    if (activeTab === 'docente') return 'Dashboard Docente';
    if (activeTab === 'montaje') {
      return activeLevel
        ? `Montaje · Nvl ${activeLevel.number}: ${activeLevel.title}`
        : 'Montaje · Selección de niveles';
    }
    if (activeTab === 'detective') {
      if (activeOrder) {
        return `Detective · ${activeOrder.code}${orderRepaired ? ' (Resuelto)' : ''}`;
      }
      return 'Detective · Lista de averías';
    }
    if (activeTab === 'garaje') return 'Garaje y Diploma';
    if (activeTab === 'biblioteca') return 'Biblioteca Técnica';
    return 'En Inicio';
  }, [activeTab, activeLevel, activeOrder, orderRepaired]);

  // Connect real-time WebSocket / session client
  useEffect(() => {
    const client = new LabRealtimeClient((snap, connected) => {
      setSessionSnapshot(snap);
      setServerConnected(connected);
    });
    realtimeRef.current = client;
    client.connect();

    fetch('/api/lab/session')
      .then((res) => (res.ok ? res.json() : null))
      .then((data: LabSessionSnapshot | null) => {
        if (data && Array.isArray(data.students)) {
          setSessionSnapshot(data);
        }
      })
      .catch(() => {
        // local mode fallback already initialized
      });

    return () => {
      client.destroy();
      realtimeRef.current = null;
    };
  }, []);

  // Isolate and sync current student progress locally and to the real-time server
  useEffect(() => {
    const cleanName = progress.studentName.trim();
    if (!cleanName) return;

    const isIdleDefaultTeacher =
      isTeacher &&
      cleanName === 'Docente de Taller' &&
      progress.xp === 0 &&
      progress.completedLevels.length === 0 &&
      Object.keys(progress.solvedOrders).length === 0 &&
      activeTab === 'docente';

    setLastActiveStudentName(account, cleanName);

    if (
      isTeacher &&
      cleanName === 'Docente de Taller' &&
      progress.xp === 0 &&
      progress.completedLevels.length === 0 &&
      Object.keys(progress.solvedOrders).length === 0
    ) {
      return;
    }
    if (isIdleDefaultTeacher) return;

    const rec = saveLocalStudentProgress(account, progress, currentActivityLabel);
    if (rec) {
      realtimeRef.current?.syncStudent(rec);
    }
  }, [account, isTeacher, progress, currentActivityLabel, activeTab]);

  // Stopwatch in Mechanic mode
  useEffect(() => {
    if (activeTab !== 'detective' || !activeOrder || orderRepaired) return;
    const timer = window.setInterval(() => {
      setElapsedSec((s) => s + 1);
    }, 1000);
    return () => window.clearInterval(timer);
  }, [activeTab, activeOrder, orderRepaired]);

  const openAssemblyLevel = useCallback((level: AssemblyLevel) => {
    setSelectedLevelId(level.id);
    setMountedIds([]);
    setMountFeedback({
      kind: 'info',
      text: level.startHint,
    });
    setLevelRunning(false);
    setLevelSuccessBanner(false);
    setTheoryModalOpen(false);
    setActiveTab('montaje');
  }, []);

  const openDetectiveOrder = useCallback((order: DetectiveWorkOrder) => {
    setSelectedOrderId(order.id);
    setMeterMode('vdc');
    setIgnitionOn(true);
    setSelectedNodeId(order.testNodes[0]?.id || null);
    setMeasuredNodes(order.testNodes[0] ? [order.testNodes[0].id] : []);
    setSelectedHypothesis('');
    setSelectedRepair('');
    setDetectiveFeedback('');
    setWrongAttempts(0);
    setUsedHint(false);
    setOrderRepaired(false);
    setElapsedSec(0);
    setActiveTab('detective');
  }, []);

  // Montaje part placement
  const handleMountPart = (partId: string) => {
    if (!activeLevel || levelRunning) return;
    if (mountedIds.includes(partId)) return;

    const expectedPart = activeLevel.parts[mountedIds.length];
    if (!expectedPart) return;

    if (partId === expectedPart.id) {
      const nextMounted = [...mountedIds, partId];
      setMountedIds(nextMounted);
      playWorkshopTone(progress.soundEnabled, 'ok');
      const remaining = activeLevel.parts.length - nextMounted.length;
      setMountFeedback({
        kind: 'ok',
        text:
          remaining > 0
            ? `Bien montada (${expectedPart.name}). Sigue con: ${activeLevel.parts[nextMounted.length].name}.`
            : `Todas las piezas montadas. Presiona "${activeLevel.testButtonLabel}" para probar el circuito.`,
      });
    } else {
      const clicked = activeLevel.parts.find((p) => p.id === partId);
      playWorkshopTone(progress.soundEnabled, 'err');
      setMountFeedback({
        kind: 'err',
        text:
          clicked?.wrongOrderFeedback ||
          `Todavía no corresponde montar ${clicked?.name || 'esta pieza'}. Sigue el orden técnico.`,
      });
    }
  };

  const handleTestAssembly = () => {
    if (!activeLevel) return;
    if (levelRunning) {
      setLevelRunning(false);
      return;
    }

    if (mountedIds.length < activeLevel.parts.length) {
      const missing = activeLevel.parts[mountedIds.length];
      playWorkshopTone(progress.soundEnabled, 'err');
      setMountFeedback({
        kind: 'err',
        text: `Faltan ${activeLevel.parts.length - mountedIds.length} piezas por montar. Continúa por: ${missing.name}.`,
      });
      return;
    }

    setLevelRunning(true);
    setLevelSuccessBanner(true);
    playWorkshopTone(progress.soundEnabled, 'win');

    setProgress((prev) => {
      const alreadyDone = prev.completedLevels.includes(activeLevel.id);
      const nextCompleted = alreadyDone
        ? prev.completedLevels
        : [...prev.completedLevels, activeLevel.id];
      const nextXp = prev.xp + (alreadyDone ? 25 : activeLevel.xpReward);
      const draft: EngineLabProgress = {
        ...prev,
        completedLevels: nextCompleted,
        xp: nextXp,
      };
      return {
        ...draft,
        unlockedTrophies: computeUnlockedTrophies(draft),
      };
    });
  };

  const handleSelectTestNode = (nodeId: string) => {
    setSelectedNodeId(nodeId);
    playWorkshopTone(progress.soundEnabled, 'probe');
    setMeasuredNodes((prev) => (prev.includes(nodeId) ? prev : [...prev, nodeId]));
  };

  const handleVerifyDiagnosis = () => {
    if (!activeOrder || orderRepaired) return;

    if (!selectedHypothesis) {
      setDetectiveFeedback('Selecciona primero la causa raíz identificada según tus mediciones.');
      playWorkshopTone(progress.soundEnabled, 'err');
      return;
    }

    if (selectedHypothesis !== activeOrder.correctHypothesisId) {
      const wrongOpt = activeOrder.hypotheses.find((h) => h.id === selectedHypothesis);
      setWrongAttempts((w) => w + 1);
      setDetectiveFeedback(
        wrongOpt?.wrongFeedback ||
          'Esa hipótesis no coincide con las lecturas del multímetro. Mide los puntos sospechosos nuevamente.'
      );
      playWorkshopTone(progress.soundEnabled, 'err');
      return;
    }

    if (!selectedRepair) {
      setDetectiveFeedback('Causa raíz correcta. Ahora elige la reparación técnica recomendada.');
      playWorkshopTone(progress.soundEnabled, 'ok');
      return;
    }

    if (selectedRepair !== activeOrder.correctRepairId) {
      const wrongRep = activeOrder.repairs.find((r) => r.id === selectedRepair);
      setWrongAttempts((w) => w + 1);
      setDetectiveFeedback(
        wrongRep?.wrongFeedback ||
          'Esa acción no corrige la falla eléctrica detectada. Elige la reparación definitiva.'
      );
      playWorkshopTone(progress.soundEnabled, 'err');
      return;
    }

    // Success!
    const penalty = wrongAttempts + (usedHint ? 1 : 0);
    const earnedStars = Math.max(1, Math.min(3, 3 - penalty));
    setOrderRepaired(true);
    setDetectiveFeedback('');
    playWorkshopTone(progress.soundEnabled, 'win');

    setProgress((prev) => {
      const existing = prev.solvedOrders[activeOrder.id];
      const bestStars = existing ? Math.max(existing.stars, earnedStars) : earnedStars;
      const bonusXp = existing
        ? 30
        : activeOrder.xpReward + (difficulty === 'mecanico' ? 40 : 0) + earnedStars * 15;
      const draft: EngineLabProgress = {
        ...prev,
        xp: prev.xp + bonusXp,
        solvedOrders: {
          ...prev.solvedOrders,
          [activeOrder.id]: {
            stars: bestStars,
            attempts: wrongAttempts + 1,
            difficulty,
            elapsedSec,
            usedHint,
            solvedAt: new Date().toLocaleDateString('es-CL'),
          },
        },
      };
      return {
        ...draft,
        unlockedTrophies: computeUnlockedTrophies(draft),
      };
    });
  };

  const isOrderUnlocked = useCallback(
    (idx: number) => {
      if (teacherModeActive || isTeacher) return true;
      if (idx < 4) return true; // First 4 orders open across Starter, Charging, Lighting, Ignition
      const prevOrder = DETECTIVE_ORDERS[idx - 1];
      return Boolean(progress.solvedOrders[prevOrder.id]);
    },
    [progress.solvedOrders, teacherModeActive, isTeacher]
  );

  const selectedNode = useMemo(() => {
    if (!activeOrder || !selectedNodeId) return null;
    return activeOrder.testNodes.find((n) => n.id === selectedNodeId) || null;
  }, [activeOrder, selectedNodeId]);

  const currentMeterReading = useMemo(() => {
    if (!selectedNode) return '---';
    if (orderRepaired && activeOrder) return activeOrder.fixedReadingNote;
    if (meterMode === 'vdc') return ignitionOn ? selectedNode.readings.vdcOn : selectedNode.readings.vdcOff;
    if (meterMode === 'ohm') return selectedNode.readings.ohm;
    if (meterMode === 'continuity') return selectedNode.readings.continuity;
    return selectedNode.readings.functional;
  }, [selectedNode, meterMode, ignitionOn, orderRepaired, activeOrder]);

  const filteredOrders = useMemo(() => {
    return DETECTIVE_ORDERS.filter((o) =>
      systemFilter === 'all' ? true : o.systemId === systemFilter
    );
  }, [systemFilter]);

  const courseLabel = getCourseLabel(account, accountName);

  const resetSandboxStates = useCallback(() => {
    setSelectedLevelId(null);
    setMountedIds([]);
    setMountFeedback(null);
    setLevelRunning(false);
    setLevelSuccessBanner(false);
    setTheoryModalOpen(false);
    setSelectedOrderId(null);
    setDetectiveFeedback('');
    setOrderRepaired(false);
    setWrongAttempts(0);
    setUsedHint(false);
    setElapsedSec(0);
  }, []);

  const saveStudentName = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = nameInput.trim().replace(/\s+/g, ' ');
    if (!cleaned) return;

    const prevNorm = normalizeStudentName(progress.studentName);
    const nextNorm = normalizeStudentName(cleaned);
    const switchingStudent = prevNorm !== nextNorm;

    setLoadingProfile(true);
    try {
      if (switchingStudent && progress.studentName.trim()) {
        realtimeRef.current?.leaveStudent(makeStudentKey(account, progress.studentName));
      }

      let nextProgress: EngineLabProgress;
      let noticeText: string;

      if (startFreshOnRename) {
        nextProgress = createFreshProgressForStudent(cleaned, progress.soundEnabled);
        noticeText = `Perfil iniciado desde 0 XP para "${cleaned}".`;
      } else if (!switchingStudent) {
        nextProgress = { ...progress, studentName: cleaned };
        noticeText = `Nombre actualizado a "${cleaned}".`;
      } else {
        const localSaved = loadLocalStudentProgress(account, cleaned, progress.soundEnabled);
        const serverRec = localSaved ? null : await fetchServerStudentRecord(account, cleaned);

        if (localSaved) {
          nextProgress = localSaved;
          noticeText = `Bienvenido de vuelta, ${cleaned}. Se cargó tu progreso (${localSaved.xp} XP).`;
        } else if (serverRec) {
          nextProgress = recordToProgress(serverRec, progress.soundEnabled);
          noticeText = `Bienvenido de vuelta, ${cleaned}. Progreso recuperado del servidor (${serverRec.xp} XP).`;
        } else {
          nextProgress = createFreshProgressForStudent(cleaned, progress.soundEnabled);
          noticeText = `Nuevo estudiante registrado: ${cleaned} (0 XP).`;
        }
      }

      setProgress(nextProgress);
      setLastActiveStudentName(account, cleaned);
      if (switchingStudent || startFreshOnRename) {
        resetSandboxStates();
      }
      setEditingName(false);
      setStartFreshOnRename(false);
      setLabNotice({ kind: 'ok', text: noticeText });
    } finally {
      setLoadingProfile(false);
    }
  };

  const handleSaveStudentGame = () => {
    if (!progress.studentName.trim()) {
      setNameInput('');
      setEditingName(true);
      setLabNotice({
        kind: 'err',
        text: 'Ingresa primero tu nombre antes de guardar el archivo de tu partida.',
      });
      return;
    }
    const filename = downloadStudentSaveFile(account, progress);
    setLabNotice({
      kind: 'ok',
      text: `Progreso guardado en "${filename}" (${progress.xp} XP · ${progress.completedLevels.length} montajes · ${Object.keys(progress.solvedOrders).length} OTs).`,
    });
  };

  const handleLoadStudentGame = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    try {
      const raw = await file.text();
      const parsed = parseStudentSaveFile(raw);
      if (!parsed.ok) {
        setLabNotice({ kind: 'err', text: parsed.error });
        return;
      }

      const loaded = parsed.data.progress;
      const oldKey = progress.studentName.trim()
        ? makeStudentKey(account, progress.studentName)
        : '';
      const newKey = makeStudentKey(account, loaded.studentName);
      if (oldKey && oldKey !== newKey) {
        realtimeRef.current?.leaveStudent(oldKey);
      }

      setProgress(loaded);
      setNameInput(loaded.studentName);
      setLastActiveStudentName(account, loaded.studentName);
      resetSandboxStates();
      setEditingName(false);

      const rec = saveLocalStudentProgress(account, loaded, currentActivityLabel);
      if (rec) {
        realtimeRef.current?.syncStudent(rec);
      }

      setLabNotice({
        kind: 'ok',
        text: `Partida de "${loaded.studentName}" cargada correctamente (${loaded.xp} XP · ${loaded.completedLevels.length} montajes · ${Object.keys(loaded.solvedOrders).length} OTs).`,
      });
    } catch {
      setLabNotice({
        kind: 'err',
        text: 'No se pudo cargar el archivo de partida seleccionado.',
      });
    }
  };

  const handleTeacherExportExcel = useCallback(() => {
    const filename = exportStudentsToExcel(sessionSnapshot);
    setLabNotice({
      kind: 'ok',
      text: `Planilla Excel "${filename}" descargada (${sessionSnapshot.students.length} participantes).`,
    });
    return filename;
  }, [sessionSnapshot]);

  const handleTeacherSaveSession = useCallback(() => {
    const filename = downloadTeacherSessionFile(sessionSnapshot);
    setLabNotice({
      kind: 'ok',
      text: `Sesión docente respaldada en "${filename}".`,
    });
    return filename;
  }, [sessionSnapshot]);

  const handleTeacherRestoreSession = useCallback(
    async (
      students: StudentSessionRecord[],
      meta: LabSessionMeta,
      mode: 'replace' | 'merge'
    ) => {
      if (realtimeRef.current) {
        const snap = await realtimeRef.current.restoreTeacherSession(students, meta, mode);
        setSessionSnapshot(snap);
      }
    },
    []
  );

  const handleTeacherResetSession = useCallback(async (sessionName?: string) => {
    if (realtimeRef.current) {
      const snap = await realtimeRef.current.resetTeacherSession(sessionName);
      setSessionSnapshot(snap);
    }
  }, []);

  const resetProgressForDemo = () => {
    setProgress(createFreshProgressForStudent(progress.studentName, progress.soundEnabled));
    resetSandboxStates();
  };

  const navBtn = (tab: EngineLabTab, label: string, Icon: React.ElementType, badgeCount?: number) => {
    const active = activeTab === tab;
    return (
      <button
        type="button"
        onClick={() => setActiveTab(tab)}
        className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
          active
            ? 'bg-orange-500 text-slate-950 shadow-sm'
            : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
        }`}
      >
        <Icon className="w-3.5 h-3.5" />
        <span>{label}</span>
        {typeof badgeCount === 'number' && (
          <span
            className={`ml-0.5 px-1.5 py-0.5 rounded font-mono text-[10px] font-bold tabular-nums ${
              active
                ? 'bg-slate-950/20 text-slate-950'
                : 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
            }`}
          >
            {badgeCount}
          </span>
        )}
      </button>
    );
  };

  const existingProfileMatch = useMemo(() => {
    const trimmed = nameInput.trim();
    if (!trimmed) return null;
    if (normalizeStudentName(trimmed) === normalizeStudentName(progress.studentName)) return null;
    return loadLocalStudentProgress(account, trimmed);
  }, [account, nameInput, progress.studentName]);

  const onlineStudentsCount = useMemo(
    () => sessionSnapshot.students.filter((s) => s.online).length,
    [sessionSnapshot.students]
  );

  return (
    <div className="max-w-[1520px] mx-auto px-4 lg:px-6 py-4 space-y-5">
      <input
        ref={studentSaveInputRef}
        type="file"
        accept=".json,application/json"
        className="hidden"
        onChange={handleLoadStudentGame}
      />

      {/* Student Onboarding / Rename Modal */}
      {editingName && (
        <div className="fixed inset-0 z-50 bg-slate-950/75 flex items-center justify-center p-4">
          <form
            onSubmit={saveStudentName}
            className="w-full max-w-md rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-6 shadow-2xl space-y-4"
          >
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-orange-500/15 border border-orange-500/40 flex items-center justify-center text-orange-500 shrink-0">
                <Wrench className="w-5 h-5" />
              </div>
              <div>
                <div className="font-mono text-[11px] font-semibold text-orange-600 dark:text-orange-400 uppercase tracking-wider">
                  {courseLabel}
                </div>
                <h3 className="font-display font-bold text-lg text-slate-900 dark:text-slate-100">
                  {progress.studentName ? 'Cambiar o Registrar Estudiante' : 'Bienvenido al Taller de Diagnóstico'}
                </h3>
              </div>
            </div>

            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
              Ingresa tu nombre y apellido. Cada estudiante tiene su propio puntaje independiente: un nombre nuevo inicia en <strong>0 XP</strong>, mientras que un nombre ya registrado recupera su avance.
            </p>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label
                  htmlFor="lab-student-name"
                  className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
                >
                  Nombre completo del estudiante
                </label>
                {nameInput && (
                  <button
                    type="button"
                    onClick={() => {
                      setNameInput('');
                      setStartFreshOnRename(false);
                    }}
                    className="text-[11px] font-semibold text-orange-600 dark:text-orange-400 hover:underline cursor-pointer"
                  >
                    Nuevo estudiante (limpiar)
                  </button>
                )}
              </div>
              <input
                id="lab-student-name"
                type="text"
                autoFocus
                required
                value={nameInput}
                onChange={(e) => setNameInput(e.target.value)}
                placeholder="Ej. Matías Rojas González"
                className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-orange-500/40 focus:border-orange-500"
              />
            </div>

            {existingProfileMatch && (
              <div className="rounded-xl border border-sky-300 dark:border-sky-800 bg-sky-50 dark:bg-sky-950/40 p-3 text-xs text-sky-900 dark:text-sky-200">
                Se encontró progreso guardado para <strong>{existingProfileMatch.studentName}</strong> ({existingProfileMatch.xp} XP). Al entrar se cargará automáticamente su avance.
              </div>
            )}

            {progress.studentName && (
              <label className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={startFreshOnRename}
                  onChange={(e) => setStartFreshOnRename(e.target.checked)}
                  className="rounded border-slate-300 dark:border-slate-600 text-orange-500 focus:ring-orange-500"
                />
                <span>Iniciar este estudiante desde 0 XP (reiniciar su partida)</span>
              </label>
            )}

            <div className="flex items-center justify-end gap-2 pt-1">
              {progress.studentName && (
                <button
                  type="button"
                  onClick={() => {
                    setEditingName(false);
                    setStartFreshOnRename(false);
                  }}
                  className="px-3.5 py-2 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                >
                  Cancelar
                </button>
              )}
              <button
                type="submit"
                disabled={loadingProfile}
                className="px-5 py-2.5 rounded-lg text-xs font-bold bg-orange-500 hover:bg-orange-600 text-slate-950 transition-colors cursor-pointer disabled:opacity-50"
              >
                {loadingProfile ? 'Cargando...' : 'Entrar al taller'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Theory Modal for Montaje */}
      {theoryModalOpen && activeLevel && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/75 flex items-center justify-center p-4"
          onClick={() => setTheoryModalOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-xl max-h-[88vh] rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-2xl flex flex-col overflow-hidden"
          >
            <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-start justify-between gap-4">
              <div>
                <div className="font-mono text-[11px] font-bold text-orange-600 dark:text-orange-400 uppercase tracking-wider">
                  Cómo funciona · Nivel {activeLevel.number}
                </div>
                <h3 className="font-display font-bold text-lg">{activeLevel.title}</h3>
              </div>
              <button
                type="button"
                onClick={() => setTheoryModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 overflow-y-auto space-y-5 text-sm">
              <p className="text-slate-600 dark:text-slate-300 leading-relaxed">
                {activeLevel.theory.intro}
              </p>

              <div className="space-y-2">
                <div className="flex items-center gap-2 font-mono text-xs font-bold text-emerald-700 dark:text-emerald-400 uppercase">
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Claves técnicas</span>
                </div>
                <ul className="space-y-1.5 text-xs text-slate-700 dark:text-slate-300">
                  {activeLevel.theory.keys.map((k) => (
                    <li key={k} className="flex items-start gap-2">
                      <span className="text-emerald-500 font-bold mt-0.5">•</span>
                      <span>{k}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="space-y-2">
                <div className="flex items-center gap-2 font-mono text-xs font-bold text-amber-600 dark:text-amber-400 uppercase">
                  <AlertTriangle className="w-4 h-4" />
                  <span>Errores comunes en el taller</span>
                </div>
                <ul className="space-y-1.5 text-xs text-slate-700 dark:text-slate-300">
                  {activeLevel.theory.commonErrors.map((err) => (
                    <li key={err} className="flex items-start gap-2">
                      <span className="text-orange-500 font-bold mt-0.5">•</span>
                      <span>{err}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="px-6 py-4 border-t border-slate-200 dark:border-slate-800">
              <button
                type="button"
                onClick={() => setTheoryModalOpen(false)}
                className="w-full py-2.5 rounded-xl font-display font-bold text-sm bg-orange-500 hover:bg-orange-600 text-slate-950 transition-colors cursor-pointer"
              >
                Empezar a armar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Top Simulator Control Header */}
      <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3.5 sm:p-4 space-y-3 print:hidden">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-orange-500/15 border border-orange-500/40 flex items-center justify-center text-orange-600 dark:text-orange-400 shrink-0">
              <Zap className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2 className="font-display font-bold text-sm sm:text-base text-slate-900 dark:text-slate-100 truncate">
                Diagnóstico de Fallas en Motores y Sistemas Eléctricos
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                {courseLabel} · Montaje guiado, Detective con multímetro y Certificación
              </p>
            </div>
          </div>

          {/* Rank, XP & Sound Controls */}
          <div className="flex flex-wrap items-center gap-2.5">
            {isTeacher && (
              <button
                type="button"
                onClick={() => setTeacherModeActive((t) => !t)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  teacherModeActive
                    ? 'border-amber-500 bg-amber-500 text-slate-950'
                    : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200'
                }`}
                title="Desbloquea todas las OTs, pauta de soluciones y vista de diploma"
              >
                <KeyRound className="w-3.5 h-3.5" />
                <span>{teacherModeActive ? 'Vista Docente: ACTIVA' : 'Vista Docente'}</span>
              </button>
            )}

            <div className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-1.5 min-w-[180px]">
              <div className="flex items-center justify-between gap-2 text-[11px]">
                <span className="font-semibold text-slate-800 dark:text-slate-200">
                  Nvl {rank.level} · {rank.title}
                </span>
                <span className="font-mono font-bold text-orange-600 dark:text-orange-400 tabular-nums">
                  {progress.xp} XP
                </span>
              </div>
              <div className="mt-1 h-1.5 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                <div
                  className="h-full bg-orange-500 transition-all duration-300"
                  style={{ width: `${rankPct}%` }}
                />
              </div>
            </div>

            <button
              type="button"
              onClick={() =>
                setProgress((prev) => ({ ...prev, soundEnabled: !prev.soundEnabled }))
              }
              className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              title={progress.soundEnabled ? 'Silenciar sonidos' : 'Activar sonidos'}
            >
              {progress.soundEnabled ? (
                <Volume2 className="w-4 h-4" />
              ) : (
                <VolumeX className="w-4 h-4" />
              )}
            </button>
          </div>
        </div>

        {/* Navigation Strip */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-200 dark:border-slate-800">
          <nav className="flex flex-wrap items-center gap-1.5">
            {navBtn('inicio', 'Inicio', Home)}
            {navBtn('montaje', 'Montaje', Wrench)}
            {navBtn('detective', 'Detective', Search)}
            {navBtn('garaje', 'Garaje y Diploma', Trophy)}
            {navBtn('biblioteca', 'Biblioteca', BookOpen)}

            <span className="hidden sm:inline-block h-5 w-px bg-slate-200 dark:bg-slate-700 mx-1" />

            <button
              type="button"
              onClick={handleSaveStudentGame}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold border border-emerald-500/50 bg-emerald-50/70 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-100 dark:hover:bg-emerald-900/50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              title="Descarga un archivo con tu partida para continuar después sin perder puntaje"
            >
              <Save className="w-3.5 h-3.5" />
              <span>Guardar progreso</span>
            </button>

            <button
              type="button"
              onClick={() => studentSaveInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold border border-sky-500/50 bg-sky-50/70 dark:bg-sky-950/40 text-sky-700 dark:text-sky-300 hover:bg-sky-100 dark:hover:bg-sky-900/50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              title="Carga un archivo de partida guardado previamente"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>Cargar partida</span>
            </button>

            {isTeacher && navBtn('docente', 'Dashboard Docente', Users, onlineStudentsCount)}
          </nav>

          <div className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-400">
            <span>
              Estudiante:{' '}
              <strong className="text-slate-900 dark:text-slate-100">
                {progress.studentName || accountName}
              </strong>
            </span>
            <button
              type="button"
              onClick={() => {
                setNameInput(progress.studentName || '');
                setStartFreshOnRename(false);
                setEditingName(true);
              }}
              className="inline-flex items-center gap-1 px-2 py-1 rounded-md border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-[11px] font-medium cursor-pointer"
            >
              <Edit3 className="w-3 h-3" />
              <span>Cambiar</span>
            </button>
          </div>
        </div>

        {labNotice && (
          <div
            className={`rounded-xl border px-3.5 py-2 flex items-center justify-between gap-3 text-xs ${
              labNotice.kind === 'ok'
                ? 'border-emerald-400/60 bg-emerald-50 dark:bg-emerald-950/35 text-emerald-800 dark:text-emerald-200'
                : 'border-red-400/60 bg-red-50 dark:bg-red-950/35 text-red-800 dark:text-red-200'
            }`}
          >
            <span>{labNotice.text}</span>
            <button
              type="button"
              onClick={() => setLabNotice(null)}
              className="p-0.5 rounded hover:bg-black/10 dark:hover:bg-white/10 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}
      </section>

      {/* ==================== TAB 1: INICIO ==================== */}
      {activeTab === 'inicio' && (
        <div className="space-y-6">
          {/* Teacher Live Monitoring Quick Strip */}
          {isTeacher && (
            <div className="rounded-xl border border-sky-400/60 bg-sky-50/70 dark:bg-sky-950/30 p-4 flex flex-wrap items-center justify-between gap-3 text-xs">
              <div className="space-y-0.5">
                <div className="font-semibold text-sky-900 dark:text-sky-200 flex items-center gap-2">
                  <Users className="w-4 h-4 text-sky-600 dark:text-sky-400" />
                  <span>
                    Seguimiento Docente en Tiempo Real · {onlineStudentsCount} en línea / {sessionSnapshot.students.length} registrados
                  </span>
                </div>
                <div className="text-sky-800 dark:text-sky-300">
                  Visualiza en vivo quién inició sesión, su avance por nivel y exporta el registro completo a Excel o respaldo de sesión.
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setActiveTab('docente')}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg font-bold bg-sky-600 hover:bg-sky-700 text-white transition-colors cursor-pointer"
                >
                  <Users className="w-3.5 h-3.5" />
                  <span>Abrir Dashboard Docente</span>
                </button>
                <button
                  type="button"
                  onClick={handleTeacherExportExcel}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg font-bold bg-emerald-600 hover:bg-emerald-700 text-white transition-colors cursor-pointer"
                >
                  <FileSpreadsheet className="w-3.5 h-3.5" />
                  <span>Exportar Excel</span>
                </button>
                <button
                  type="button"
                  onClick={handleTeacherSaveSession}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg font-semibold border border-sky-400/60 bg-white dark:bg-slate-900 text-sky-800 dark:text-sky-200 hover:bg-sky-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Guardar sesión</span>
                </button>
              </div>
            </div>
          )}

          {/* Teacher Banner when active */}
          {isTeacher && teacherModeActive && (
            <div className="rounded-xl border border-amber-400/60 bg-amber-50 dark:bg-amber-950/30 p-4 flex flex-wrap items-center justify-between gap-3 text-xs">
              <div className="space-y-0.5">
                <div className="font-semibold text-amber-900 dark:text-amber-200">
                  Panel de Evaluación Docente Activo
                </div>
                <div className="text-amber-800 dark:text-amber-300">
                  Todas las órdenes de trabajo (OT-001 a OT-016), la pauta de respuestas correctas en Detective y la vista previa del Diploma están habilitadas.
                </div>
              </div>
              <button
                type="button"
                onClick={resetProgressForDemo}
                className="px-3 py-1.5 rounded-lg border border-amber-500/50 bg-white dark:bg-slate-900 text-amber-800 dark:text-amber-300 font-semibold hover:bg-amber-100 cursor-pointer"
              >
                Reiniciar progreso demo
              </button>
            </div>
          )}

          {/* 4 Quick Mode Cards */}
          <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <button
              type="button"
              onClick={() => {
                setSelectedLevelId(null);
                setActiveTab('montaje');
              }}
              className="text-left rounded-xl border border-orange-400/70 dark:border-orange-500/40 bg-white dark:bg-slate-900 hover:bg-orange-50/40 dark:hover:bg-slate-800/80 p-5 transition-colors cursor-pointer group"
            >
              <div className="flex items-center justify-between mb-3">
                <Wrench className="w-5 h-5 text-orange-500" />
                <span className="font-mono text-xs font-bold text-orange-600 dark:text-orange-400 tabular-nums">
                  {progress.completedLevels.length}/{ASSEMBLY_LEVELS.length}
                </span>
              </div>
              <div className="font-display font-bold text-sm text-slate-900 dark:text-slate-100">
                MONTAJE
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                Arma cada circuito y subsistema del motor paso a paso
              </p>
            </button>

            <button
              type="button"
              onClick={() => {
                setSelectedOrderId(null);
                setActiveTab('detective');
              }}
              className="text-left rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-sky-400 dark:hover:border-sky-600 p-5 transition-colors cursor-pointer group"
            >
              <div className="flex items-center justify-between mb-3">
                <Search className="w-5 h-5 text-sky-500" />
                <span className="font-mono text-xs font-bold text-sky-600 dark:text-sky-400 tabular-nums">
                  {Object.keys(progress.solvedOrders).length}/{DETECTIVE_ORDERS.length}
                </span>
              </div>
              <div className="font-display font-bold text-sm text-slate-900 dark:text-slate-100">
                DETECTIVE
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                Diagnostica y repara averías con multímetro virtual
              </p>
            </button>

            <button
              type="button"
              onClick={() => openDetectiveOrder(dailyOrder)}
              className="text-left rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-emerald-400 dark:hover:border-emerald-600 p-5 transition-colors cursor-pointer group"
            >
              <div className="flex items-center justify-between mb-3">
                <Target className="w-5 h-5 text-emerald-500" />
                <span className="font-mono text-xs font-semibold text-emerald-600 dark:text-emerald-400 tabular-nums">
                  {getDailyDateLabel()}
                </span>
              </div>
              <div className="font-display font-bold text-sm text-slate-900 dark:text-slate-100">
                MISIONES
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                Reto diario: {dailyOrder.code} · {dailyOrder.systemLabel}
              </p>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('garaje')}
              className="text-left rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-amber-400 dark:hover:border-amber-600 p-5 transition-colors cursor-pointer group"
            >
              <div className="flex items-center justify-between mb-3">
                <Award className="w-5 h-5 text-amber-500" />
                <span className="font-mono text-xs font-bold text-amber-600 dark:text-amber-400 tabular-nums">
                  {totalStars} ★
                </span>
              </div>
              <div className="font-display font-bold text-sm text-slate-900 dark:text-slate-100">
                DIPLOMAS
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                Completa módulos, gana trofeos y descarga tu certificado
              </p>
            </button>
          </section>

          {/* Systems Grid ("MIS SISTEMAS AUTOMOTRICES") */}
          <section className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-display font-bold text-sm tracking-wide text-slate-900 dark:text-slate-100 uppercase">
                Sistemas Eléctricos y de Motor
              </h3>
              <button
                type="button"
                onClick={() => {
                  setSelectedLevelId(null);
                  setActiveTab('montaje');
                }}
                className="text-xs font-semibold text-orange-600 dark:text-orange-400 hover:underline cursor-pointer"
              >
                Ver los {ASSEMBLY_LEVELS.length} niveles →
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {AUTO_SYSTEMS.map((sys) => {
                const sysLevels = ASSEMBLY_LEVELS.filter((l) => sys.levelNumbers.includes(l.number));
                const doneLevels = sysLevels.filter((l) =>
                  progress.completedLevels.includes(l.id)
                ).length;
                const pct =
                  sysLevels.length > 0 ? Math.round((doneLevels / sysLevels.length) * 100) : 0;

                return (
                  <article
                    key={sys.id}
                    className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 flex flex-col justify-between gap-4"
                  >
                    <div className="space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-[11px] font-semibold text-sky-700 dark:text-sky-400">
                          {sys.voltageNominal}
                        </span>
                        <span className="font-mono text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                          {sys.otCount} OTs diagnóstico
                        </span>
                      </div>
                      <h4 className="font-display font-bold text-base text-slate-900 dark:text-slate-100">
                        {sys.name}
                      </h4>
                      <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                        {sys.shortDesc}
                      </p>
                    </div>

                    <div className="space-y-3">
                      <div className="space-y-1">
                        <div className="flex justify-between text-[11px] font-mono tabular-nums">
                          <span className="text-slate-500 dark:text-slate-400">Progreso montaje</span>
                          <span className="font-semibold text-emerald-600 dark:text-emerald-400">
                            {pct}%
                          </span>
                        </div>
                        <div className="h-1.5 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                          <div
                            className="h-full bg-emerald-500 transition-all"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            if (sysLevels[0]) openAssemblyLevel(sysLevels[0]);
                          }}
                          className="flex-1 py-2 px-3 rounded-lg text-xs font-semibold bg-orange-500 hover:bg-orange-600 text-slate-950 transition-colors cursor-pointer whitespace-nowrap"
                        >
                          Armar Nivel {sysLevels[0]?.number}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setSystemFilter(sys.id);
                            setSelectedOrderId(null);
                            setActiveTab('detective');
                          }}
                          className="py-2 px-3 rounded-lg text-xs font-semibold border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 transition-colors cursor-pointer whitespace-nowrap"
                        >
                          Ver fallas
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          </section>
        </div>
      )}

      {/* ==================== TAB 2: MONTAJE ==================== */}
      {activeTab === 'montaje' && !activeLevel && (
        <section className="space-y-4">
          <div className="space-y-1">
            <h3 className="font-display font-bold text-xl text-slate-900 dark:text-slate-100">
              MONTAJE · SISTEMAS ELÉCTRICOS Y MOTOR
            </h3>
            <p className="text-xs text-slate-600 dark:text-slate-400">
              Arma cada sistema pieza por pieza en el orden técnico correcto y pruébalo en funcionamiento. Todos los niveles son practicables.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {ASSEMBLY_LEVELS.map((lvl) => {
              const completed = progress.completedLevels.includes(lvl.id);
              return (
                <button
                  key={lvl.id}
                  type="button"
                  onClick={() => openAssemblyLevel(lvl)}
                  className={`text-left rounded-xl border p-4 flex items-center justify-between gap-3 transition-colors cursor-pointer ${
                    completed
                      ? 'border-emerald-400/70 dark:border-emerald-700 bg-emerald-50/30 dark:bg-emerald-950/20'
                      : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-orange-400 dark:hover:border-orange-500'
                  }`}
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    <div className="w-12 h-12 rounded-xl bg-slate-900 border border-slate-700 flex items-center justify-center shrink-0">
                      <PartVectorIcon kind={lvl.parts[0]?.icon || 'battery'} className="w-9 h-9" />
                    </div>
                    <div className="min-w-0 space-y-1">
                      <div className="font-mono text-[11px] font-bold text-orange-600 dark:text-orange-400">
                        NIVEL {lvl.number} · {lvl.parts.length} PIEZAS
                      </div>
                      <div className="font-display font-bold text-sm text-slate-900 dark:text-slate-100 truncate">
                        {lvl.title}
                      </div>
                      <div className="flex items-center gap-1">
                        {lvl.parts.map((pt, i) => (
                          <span
                            key={pt.id}
                            className={`h-1.5 w-3 rounded-sm ${
                              completed
                                ? 'bg-emerald-500'
                                : i < Math.ceil(lvl.number / 2)
                                ? 'bg-orange-500'
                                : 'bg-slate-300 dark:bg-slate-700'
                            }`}
                          />
                        ))}
                      </div>
                    </div>
                  </div>
                  <span className="font-mono text-xs font-bold text-orange-600 dark:text-orange-400 shrink-0">
                    {completed ? '✓ LISTO' : 'ARMAR'}
                  </span>
                </button>
              );
            })}
          </div>
        </section>
      )}

      {activeTab === 'montaje' && activeLevel && (
        <section className="space-y-4">
          {/* Active Level Top Bar */}
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="flex items-start gap-3">
              <button
                type="button"
                onClick={() => {
                  setLevelRunning(false);
                  setSelectedLevelId(null);
                }}
                className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer shrink-0"
                title="Volver a la lista de niveles"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <div>
                <div className="font-mono text-[11px] font-bold text-orange-600 dark:text-orange-400">
                  MONTAJE · NIVEL {activeLevel.number} · +{activeLevel.xpReward} XP
                </div>
                <h3 className="font-display font-bold text-lg text-slate-900 dark:text-slate-100">
                  {activeLevel.title}
                </h3>
                <p className="text-xs text-slate-600 dark:text-slate-400">{activeLevel.subtitle}</p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setTheoryModalOpen(true)}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold border border-amber-500/50 bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300 hover:bg-amber-100 dark:hover:bg-amber-900/50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <BookOpen className="w-4 h-4" />
              <span>Teoría del sistema</span>
            </button>
          </div>

          {/* Two-Zone Assembly Sandbox */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            {/* Left Stage (60% -> 7 cols) */}
            <div className="lg:col-span-7 space-y-3">
              <div className="flex items-center justify-between text-xs font-mono">
                <span className="px-2.5 py-1 rounded-md bg-slate-900 text-slate-100 font-semibold tabular-nums">
                  Piezas montadas: {mountedIds.length} de {activeLevel.parts.length}
                </span>
                <span className="text-slate-500 dark:text-slate-400">
                  {mountedIds.length < activeLevel.parts.length
                    ? `Siguiente: ${activeLevel.parts[mountedIds.length].name}`
                    : 'Listo para prueba de funcionamiento'}
                </span>
              </div>

              <div
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault();
                  const droppedId = e.dataTransfer.getData('text/lab-part-id');
                  if (droppedId) handleMountPart(droppedId);
                }}
              >
                <AssemblyStageSchematic
                  level={activeLevel}
                  mountedIds={mountedIds}
                  isRunning={levelRunning}
                />
              </div>
            </div>

            {/* Right Workbench (40% -> 5 cols) */}
            <div className="lg:col-span-5 space-y-3">
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-3">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-mono font-bold text-slate-700 dark:text-slate-200 tracking-wider">
                    MESA DE TRABAJO
                  </span>
                  <span className="text-slate-500 dark:text-slate-400">
                    Toca una pieza o arrástrala
                  </span>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                  {activeLevel.parts.map((part) => {
                    const isMounted = mountedIds.includes(part.id);
                    return (
                      <button
                        key={part.id}
                        type="button"
                        disabled={isMounted || levelRunning}
                        draggable={!isMounted && !levelRunning}
                        onDragStart={(e) => {
                          e.dataTransfer.setData('text/lab-part-id', part.id);
                        }}
                        onClick={() => handleMountPart(part.id)}
                        className={`rounded-xl border p-2.5 flex flex-col items-center text-center gap-1.5 transition-all ${
                          isMounted
                            ? 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 opacity-50 cursor-default'
                            : 'border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-950 hover:border-orange-500 cursor-pointer'
                        }`}
                      >
                        <PartVectorIcon kind={part.icon} dimmed={isMounted} className="w-11 h-11" />
                        <div className="text-[11px] font-bold text-slate-900 dark:text-slate-100 leading-tight">
                          {part.name}
                        </div>
                        <div className="text-[10px] text-slate-500 dark:text-slate-400 leading-tight">
                          {isMounted ? 'Montada' : part.hint}
                        </div>
                      </button>
                    );
                  })}
                </div>

                {/* Live Placement Feedback */}
                {mountFeedback && (
                  <div
                    className={`rounded-lg px-3 py-2 text-xs font-medium border ${
                      mountFeedback.kind === 'err'
                        ? 'border-red-300 dark:border-red-900 bg-red-50 dark:bg-red-950/40 text-red-700 dark:text-red-300'
                        : mountFeedback.kind === 'ok'
                        ? 'border-emerald-300 dark:border-emerald-900 bg-emerald-50 dark:bg-emerald-950/30 text-emerald-800 dark:text-emerald-300'
                        : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    {mountFeedback.text}
                  </div>
                )}
              </div>

              {/* Action Controls */}
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleTestAssembly}
                  className={`flex-1 py-2.5 px-4 rounded-xl font-display font-bold text-xs sm:text-sm inline-flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap ${
                    levelRunning
                      ? 'bg-red-600 hover:bg-red-700 text-white'
                      : 'bg-orange-500 hover:bg-orange-600 text-slate-950'
                  }`}
                >
                  {levelRunning ? <Square className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                  <span>
                    {levelRunning ? activeLevel.runningButtonLabel : activeLevel.testButtonLabel}
                  </span>
                </button>

                <button
                  type="button"
                  disabled={mountedIds.length === 0 || levelRunning}
                  onClick={() => {
                    setMountedIds((prev) => prev.slice(0, -1));
                    setLevelSuccessBanner(false);
                  }}
                  className="py-2.5 px-3 rounded-xl text-xs font-semibold border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40 cursor-pointer whitespace-nowrap"
                >
                  Sacar última
                </button>

                <button
                  type="button"
                  disabled={mountedIds.length === 0}
                  onClick={() => {
                    setMountedIds([]);
                    setLevelRunning(false);
                    setLevelSuccessBanner(false);
                    setMountFeedback({ kind: 'info', text: activeLevel.startHint });
                  }}
                  className="py-2.5 px-3 rounded-xl text-xs font-semibold border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40 cursor-pointer whitespace-nowrap"
                >
                  Desarmar todo
                </button>
              </div>

              {/* Success Banner */}
              {levelSuccessBanner && (
                <div className="rounded-xl border border-emerald-500/60 bg-emerald-50 dark:bg-emerald-950/40 p-4 space-y-3">
                  <div className="font-display font-bold text-base text-emerald-800 dark:text-emerald-300">
                    {activeLevel.successTitle}
                  </div>
                  <p className="text-xs text-emerald-900/90 dark:text-emerald-200 leading-relaxed">
                    {activeLevel.successMessage}
                  </p>
                  <div className="flex flex-wrap items-center gap-2">
                    {(() => {
                      const nextIdx = ASSEMBLY_LEVELS.findIndex((l) => l.id === activeLevel.id) + 1;
                      const nextLevel = ASSEMBLY_LEVELS[nextIdx];
                      if (!nextLevel) {
                        return (
                          <button
                            type="button"
                            onClick={() => setActiveTab('garaje')}
                            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-bold bg-orange-500 hover:bg-orange-600 text-slate-950 cursor-pointer"
                          >
                            <span>Ver Garaje y Diploma</span>
                            <ChevronRight className="w-4 h-4" />
                          </button>
                        );
                      }
                      return (
                        <button
                          type="button"
                          onClick={() => openAssemblyLevel(nextLevel)}
                          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-bold bg-orange-500 hover:bg-orange-600 text-slate-950 cursor-pointer"
                        >
                          <span>Siguiente nivel</span>
                          <ChevronRight className="w-4 h-4" />
                        </button>
                      );
                    })()}
                  </div>
                </div>
              )}
            </div>
          </div>
        </section>
      )}

      {/* ==================== TAB 3: DETECTIVE ==================== */}
      {activeTab === 'detective' && !activeOrder && (
        <section className="space-y-5">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <h3 className="font-display font-bold text-xl text-slate-900 dark:text-slate-100">
                DETECTIVE ELÉCTRICO Y DE MOTORES
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-400">
                Inspecciona los puntos de prueba con el multímetro virtual, identifica la causa raíz y aplica la reparación técnica.
              </p>
            </div>

            {/* Difficulty Toggle */}
            <div className="flex items-center gap-2">
              <span className="font-mono text-[11px] font-semibold text-slate-500 dark:text-slate-400 uppercase">
                Dificultad:
              </span>
              <button
                type="button"
                onClick={() => setDifficulty('aprendiz')}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                  difficulty === 'aprendiz'
                    ? 'border-orange-500 bg-orange-500 text-slate-950'
                    : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300'
                }`}
              >
                Aprendiz · Con pistas
              </button>
              <button
                type="button"
                onClick={() => setDifficulty('mecanico')}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                  difficulty === 'mecanico'
                    ? 'border-orange-500 bg-orange-500 text-slate-950'
                    : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300'
                }`}
              >
                Mecánico · Contra reloj
              </button>
            </div>
          </div>

          {/* Reto del Día Banner */}
          <button
            type="button"
            onClick={() => openDetectiveOrder(dailyOrder)}
            className="w-full text-left rounded-xl border border-emerald-500/60 bg-emerald-50/40 dark:bg-emerald-950/30 hover:bg-emerald-50 dark:hover:bg-emerald-950/50 p-4 flex items-center justify-between gap-4 transition-colors cursor-pointer"
          >
            <div className="flex items-center gap-3.5 min-w-0">
              <div className="w-10 h-10 rounded-xl bg-emerald-500/20 border border-emerald-500/50 flex items-center justify-center text-emerald-600 dark:text-emerald-400 shrink-0">
                <Flame className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <div className="font-mono text-[11px] font-bold text-emerald-700 dark:text-emerald-400">
                  RETO DEL DÍA · {getDailyDateLabel()} · {dailyOrder.code}
                </div>
                <div className="font-display font-bold text-sm text-slate-900 dark:text-slate-100 truncate">
                  {dailyOrder.title} ({dailyOrder.systemLabel})
                </div>
                <div className="text-xs text-slate-600 dark:text-slate-400 truncate">
                  Una falla seleccionada para práctica diaria del taller. El reloj inicia al abrir la orden.
                </div>
              </div>
            </div>
            <ChevronRight className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0" />
          </button>

          {/* System Filter */}
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setSystemFilter('all')}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
                systemFilter === 'all'
                  ? 'border-sky-600 bg-sky-600 text-white'
                  : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300'
              }`}
            >
              Todos ({DETECTIVE_ORDERS.length})
            </button>
            {AUTO_SYSTEMS.map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => setSystemFilter(s.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
                  systemFilter === s.id
                    ? 'border-sky-600 bg-sky-600 text-white'
                    : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300'
                }`}
              >
                {s.name}
              </button>
            ))}
          </div>

          {/* Work Orders Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
            {filteredOrders.map((order) => {
              const globalIdx = DETECTIVE_ORDERS.findIndex((x) => x.id === order.id);
              const unlocked = isOrderUnlocked(globalIdx);
              const solved = progress.solvedOrders[order.id];

              return (
                <button
                  key={order.id}
                  type="button"
                  disabled={!unlocked}
                  onClick={() => openDetectiveOrder(order)}
                  className={`text-left rounded-xl border p-4 flex items-center justify-between gap-3 transition-colors ${
                    !unlocked
                      ? 'border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60 opacity-60 cursor-not-allowed'
                      : solved
                      ? 'border-emerald-400/70 dark:border-emerald-700 bg-emerald-50/25 dark:bg-emerald-950/20 cursor-pointer'
                      : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-orange-500 cursor-pointer'
                  }`}
                >
                  <div className="flex items-start gap-3 min-w-0">
                    <div className="w-9 h-9 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-950 flex items-center justify-center shrink-0 mt-0.5">
                      {!unlocked ? (
                        <Lock className="w-4 h-4 text-slate-400" />
                      ) : solved ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                      ) : (
                        <Unlock className="w-4 h-4 text-orange-500" />
                      )}
                    </div>
                    <div className="min-w-0 space-y-1">
                      <div className="font-mono text-[11px] font-bold text-orange-600 dark:text-orange-400">
                        {order.code} · {order.systemLabel}
                      </div>
                      <div className="font-display font-bold text-sm text-slate-900 dark:text-slate-100 leading-snug">
                        {order.title}
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400">
                        {!unlocked
                          ? 'Resuelve la orden anterior para habilitarla.'
                          : solved
                          ? `Resuelta · ${solved.stars} ★ · ${solved.elapsedSec}s`
                          : order.vehicle}
                      </div>
                    </div>
                  </div>
                  {unlocked && (
                    <span className="font-mono text-xs font-bold text-slate-500 dark:text-slate-300 shrink-0">
                      {solved ? 'REPASAR' : 'ABRIR'}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </section>
      )}

      {activeTab === 'detective' && activeOrder && (
        <section className="space-y-4">
          {/* Case Header */}
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="flex items-start gap-3">
              <button
                type="button"
                onClick={() => setSelectedOrderId(null)}
                className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer shrink-0"
                title="Volver a órdenes de trabajo"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <div>
                <div className="font-mono text-[11px] font-bold text-orange-600 dark:text-orange-400">
                  {activeOrder.code} · {activeOrder.systemLabel} · {activeOrder.vehicle}
                </div>
                <h3 className="font-display font-bold text-lg text-slate-900 dark:text-slate-100">
                  {activeOrder.title}
                </h3>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono text-xs tabular-nums">
                <Clock className="w-3.5 h-3.5 text-sky-500" />
                <span>{elapsedSec} s</span>
              </div>
              <button
                type="button"
                onClick={() => setUsedHint(true)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border border-amber-400/60 bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300 hover:bg-amber-100 cursor-pointer"
              >
                <HelpCircle className="w-3.5 h-3.5" />
                <span>Pista Jefe Taller</span>
              </button>
            </div>
          </div>

          {/* Symptom Report */}
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-1.5">
            <div className="text-xs font-semibold text-slate-900 dark:text-slate-100">
              Reporte del cliente: <span className="font-normal text-slate-600 dark:text-slate-300">{activeOrder.symptom}</span>
            </div>
            <div className="text-xs font-mono text-sky-700 dark:text-sky-400">
              Condiciones iniciales: {activeOrder.conditions}
            </div>
            {(usedHint || difficulty === 'aprendiz') && (
              <div className="text-xs text-amber-700 dark:text-amber-300 pt-1">
                <strong>Guía técnica:</strong>{' '}
                {usedHint ? activeOrder.workshopTip : activeOrder.apprenticeHint}
              </div>
            )}
            {isTeacher && teacherModeActive && (
              <div className="text-xs text-emerald-700 dark:text-emerald-300 pt-1 font-mono">
                [Pauta Docente] Causa: {activeOrder.hypotheses.find((h) => h.id === activeOrder.correctHypothesisId)?.label}
              </div>
            )}
          </div>

          {/* Two-Column Detective Workspace */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            {/* Left: Interactive Schematic + Virtual Multimeter */}
            <div className="lg:col-span-7 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="text-slate-600 dark:text-slate-300 font-medium">
                  Haz clic en los puntos <strong className="font-mono">TP1–TP4</strong> del esquema para conectar la punta roja del multímetro:
                </span>
                <button
                  type="button"
                  onClick={() => setIgnitionOn((v) => !v)}
                  className={`px-3 py-1.5 rounded-lg font-mono text-xs font-bold border transition-colors cursor-pointer ${
                    ignitionOn
                      ? 'border-emerald-500 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                      : 'border-slate-300 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {ignitionOn ? 'LLAVE: ON / PRUEBA' : 'LLAVE: OFF (REPOSO)'}
                </button>
              </div>

              <DetectiveStageSchematic
                order={activeOrder}
                selectedNodeId={selectedNodeId}
                measuredNodeIds={measuredNodes}
                difficulty={difficulty}
                repaired={orderRepaired}
                ignitionOn={ignitionOn}
                onSelectNode={handleSelectTestNode}
              />

              {/* Virtual Digital Multimeter */}
              <div className="rounded-xl border border-slate-700 bg-[#111827] text-slate-100 p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Activity className="w-4 h-4 text-amber-400" />
                    <span className="font-mono text-xs font-bold tracking-wider text-amber-300">
                      MULTÍMETRO DIGITAL AUTOMOTRIZ
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {(
                      [
                        ['vdc', 'V CC'],
                        ['ohm', 'Ω Resist.'],
                        ['continuity', 'Continuidad'],
                        ['test', 'Interpretación'],
                      ] as Array<[MultimeterLabMode, string]>
                    ).map(([m, label]) => (
                      <button
                        key={m}
                        type="button"
                        onClick={() => setMeterMode(m)}
                        className={`px-2.5 py-1 rounded-md text-[11px] font-mono font-semibold cursor-pointer transition-colors ${
                          meterMode === m
                            ? 'bg-amber-400 text-slate-950'
                            : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* LCD Screen */}
                <div className="rounded-lg bg-[#0d1f16] border border-emerald-800/70 p-3.5 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <div className="font-mono text-[11px] text-emerald-400/80">
                      {selectedNode
                        ? `PUNTA ROJA → ${selectedNode.code}: ${selectedNode.label}`
                        : 'Selecciona un punto TP en el esquema'}
                    </div>
                    <div className="font-mono text-lg sm:text-xl font-bold text-emerald-300 tabular-nums mt-0.5">
                      {currentMeterReading}
                    </div>
                  </div>
                  <div className="text-[11px] font-mono text-slate-300 max-w-xs">
                    {selectedNode?.note}
                  </div>
                </div>
              </div>
            </div>

            {/* Right: Diagnosis Hypothesis + Repair + Summary */}
            <div className="lg:col-span-5 space-y-4">
              {!orderRepaired ? (
                <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-4">
                  <div className="flex items-center justify-between text-xs border-b border-slate-200 dark:border-slate-800 pb-2">
                    <span className="font-display font-bold text-slate-900 dark:text-slate-100">
                      Informe de Diagnóstico Técnico
                    </span>
                    <span className="font-mono text-slate-500 dark:text-slate-400 tabular-nums">
                      Puntos medidos: {measuredNodes.length}/{activeOrder.testNodes.length}
                    </span>
                  </div>

                  {/* Step 1: Root Cause */}
                  <div className="space-y-2">
                    <div className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                      1. ¿Cuál es la causa raíz de la falla?
                    </div>
                    <div className="space-y-1.5">
                      {activeOrder.hypotheses.map((hyp) => (
                        <button
                          key={hyp.id}
                          type="button"
                          onClick={() => {
                            setSelectedHypothesis(hyp.id);
                            setDetectiveFeedback('');
                          }}
                          className={`w-full text-left px-3 py-2.5 rounded-lg border text-xs transition-colors cursor-pointer ${
                            selectedHypothesis === hyp.id
                              ? 'border-orange-500 bg-orange-50/70 dark:bg-orange-950/30 font-semibold text-slate-900 dark:text-slate-100'
                              : 'border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-950/50 text-slate-700 dark:text-slate-300 hover:border-slate-400'
                          }`}
                        >
                          {hyp.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Step 2: Repair Action */}
                  <div className="space-y-2">
                    <div className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                      2. Selecciona la reparación técnica adecuada:
                    </div>
                    <div className="space-y-1.5">
                      {activeOrder.repairs.map((rep) => (
                        <button
                          key={rep.id}
                          type="button"
                          onClick={() => {
                            setSelectedRepair(rep.id);
                            setDetectiveFeedback('');
                          }}
                          className={`w-full text-left px-3 py-2.5 rounded-lg border text-xs transition-colors cursor-pointer ${
                            selectedRepair === rep.id
                              ? 'border-sky-500 bg-sky-50/70 dark:bg-sky-950/30 font-semibold text-slate-900 dark:text-slate-100'
                              : 'border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-950/50 text-slate-700 dark:text-slate-300 hover:border-slate-400'
                          }`}
                        >
                          {rep.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {detectiveFeedback && (
                    <div className="rounded-lg border border-red-300 dark:border-red-900 bg-red-50 dark:bg-red-950/40 p-3 text-xs text-red-700 dark:text-red-300">
                      {detectiveFeedback}
                    </div>
                  )}

                  <button
                    type="button"
                    onClick={handleVerifyDiagnosis}
                    className="w-full py-3 px-4 rounded-xl font-display font-bold text-sm bg-orange-500 hover:bg-orange-600 text-slate-950 transition-colors cursor-pointer"
                  >
                    Aplicar reparación y probar
                  </button>
                </div>
              ) : (
                <div className="rounded-xl border border-emerald-500/70 bg-emerald-50 dark:bg-emerald-950/35 p-5 space-y-4">
                  <div className="flex items-center justify-between">
                    <div className="font-display font-bold text-base text-emerald-800 dark:text-emerald-300">
                      ¡Avería Resuelta! · Resumen Final
                    </div>
                    <div className="flex items-center gap-0.5 text-amber-500">
                      {[1, 2, 3].map((n) => {
                        const stars = progress.solvedOrders[activeOrder.id]?.stars || 3;
                        return (
                          <Star
                            key={n}
                            className={`w-4 h-4 ${n <= stars ? 'fill-amber-400' : 'opacity-30'}`}
                          />
                        );
                      })}
                    </div>
                  </div>

                  <p className="text-xs text-slate-700 dark:text-slate-200 leading-relaxed">
                    {activeOrder.resolutionSummary}
                  </p>

                  <div className="space-y-1.5">
                    <div className="font-mono text-[11px] font-bold text-emerald-700 dark:text-emerald-400 uppercase">
                      Lecturas clave confirmadas
                    </div>
                    <ul className="space-y-1 text-xs font-mono text-slate-700 dark:text-slate-300">
                      {activeOrder.keyMeasurements.map((m) => (
                        <li key={m}>• {m}</li>
                      ))}
                    </ul>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    {(() => {
                      const nextIdx = DETECTIVE_ORDERS.findIndex((x) => x.id === activeOrder.id) + 1;
                      const nextOrder = DETECTIVE_ORDERS[nextIdx];
                      if (!nextOrder) {
                        return (
                          <button
                            type="button"
                            onClick={() => setActiveTab('garaje')}
                            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-bold bg-orange-500 hover:bg-orange-600 text-slate-950 cursor-pointer"
                          >
                            <span>Ir a Garaje y Diploma</span>
                            <ChevronRight className="w-4 h-4" />
                          </button>
                        );
                      }
                      return (
                        <button
                          type="button"
                          onClick={() => openDetectiveOrder(nextOrder)}
                          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-bold bg-orange-500 hover:bg-orange-600 text-slate-950 cursor-pointer"
                        >
                          <span>Siguiente orden ({nextOrder.code})</span>
                          <ChevronRight className="w-4 h-4" />
                        </button>
                      );
                    })()}
                    <button
                      type="button"
                      onClick={() => setSelectedOrderId(null)}
                      className="px-3.5 py-2 rounded-lg text-xs font-semibold border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 cursor-pointer"
                    >
                      Listado OTs
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </section>
      )}

      {/* ==================== TAB 4: GARAJE Y DIPLOMA ==================== */}
      {activeTab === 'garaje' && (
        <div className="space-y-6">
          {/* Summary KPI Row */}
          <section className="grid grid-cols-2 lg:grid-cols-4 gap-4 print:hidden">
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
              <div className="font-mono text-[11px] text-slate-500 dark:text-slate-400">
                SISTEMAS ARMADOS
              </div>
              <div className="font-display font-bold text-2xl text-slate-900 dark:text-slate-100 tabular-nums mt-1">
                {progress.completedLevels.length}{' '}
                <span className="text-sm font-normal text-slate-400">/ {ASSEMBLY_LEVELS.length}</span>
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
              <div className="font-mono text-[11px] text-slate-500 dark:text-slate-400">
                AVERÍAS RESUELTAS
              </div>
              <div className="font-display font-bold text-2xl text-slate-900 dark:text-slate-100 tabular-nums mt-1">
                {Object.keys(progress.solvedOrders).length}{' '}
                <span className="text-sm font-normal text-slate-400">/ {DETECTIVE_ORDERS.length}</span>
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
              <div className="font-mono text-[11px] text-slate-500 dark:text-slate-400">
                ESTRELLAS GANADAS
              </div>
              <div className="font-display font-bold text-2xl text-amber-500 tabular-nums mt-1">
                {totalStars}{' '}
                <span className="text-sm font-normal text-slate-400">/ {DETECTIVE_ORDERS.length * 3}</span>
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
              <div className="font-mono text-[11px] text-slate-500 dark:text-slate-400">
                TROFEOS DESBLOQUEADOS
              </div>
              <div className="font-display font-bold text-2xl text-emerald-500 tabular-nums mt-1">
                {progress.unlockedTrophies.length}{' '}
                <span className="text-sm font-normal text-slate-400">/ {LAB_TROPHIES.length}</span>
              </div>
            </div>
          </section>

          {/* Diploma Section (Printable + PDF) */}
          <DiplomaSection
            progress={progress}
            account={account}
            accountName={accountName}
            teacherUnlocked={isTeacher && teacherModeActive}
          />

          {/* Completed Assembly Levels */}
          <section className="space-y-3 print:hidden">
            <h3 className="font-mono text-xs font-bold text-slate-600 dark:text-slate-400 uppercase tracking-wider">
              Sistemas de Montaje Completados
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {ASSEMBLY_LEVELS.map((lvl) => {
                const done = progress.completedLevels.includes(lvl.id);
                return (
                  <button
                    key={lvl.id}
                    type="button"
                    onClick={() => openAssemblyLevel(lvl)}
                    className={`text-left rounded-xl border p-3.5 flex items-center gap-3 cursor-pointer transition-colors ${
                      done
                        ? 'border-emerald-400/60 dark:border-emerald-700 bg-emerald-50/30 dark:bg-emerald-950/25'
                        : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-slate-400'
                    }`}
                  >
                    <PartVectorIcon kind={lvl.parts[0]?.icon || 'battery'} dimmed={!done} className="w-10 h-10" />
                    <div className="min-w-0">
                      <div className="font-display font-bold text-xs text-slate-900 dark:text-slate-100 truncate">
                        {lvl.number}. {lvl.title}
                      </div>
                      <div
                        className={`text-[11px] font-mono ${
                          done ? 'text-emerald-600 dark:text-emerald-400 font-semibold' : 'text-slate-500'
                        }`}
                      >
                        {done ? '● Completado' : 'Pendiente'}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Trophies */}
          <section className="space-y-3 print:hidden">
            <h3 className="font-mono text-xs font-bold text-slate-600 dark:text-slate-400 uppercase tracking-wider">
              Trofeos del Taller
            </h3>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {LAB_TROPHIES.map((tr) => {
                const unlocked = progress.unlockedTrophies.includes(tr.id);
                const IconComp =
                  tr.icon === 'zap'
                    ? Zap
                    : tr.icon === 'wrench'
                    ? Wrench
                    : tr.icon === 'search'
                    ? Search
                    : tr.icon === 'star'
                    ? Star
                    : tr.icon === 'cpu'
                    ? Cpu
                    : tr.icon === 'gauge'
                    ? Gauge
                    : tr.icon === 'shield'
                    ? ShieldCheck
                    : Award;
                return (
                  <div
                    key={tr.id}
                    className={`rounded-xl border p-4 text-center space-y-2 ${
                      unlocked
                        ? 'border-amber-400/70 bg-amber-50/40 dark:bg-amber-950/25'
                        : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 opacity-55'
                    }`}
                  >
                    <div
                      className={`w-10 h-10 mx-auto rounded-xl flex items-center justify-center ${
                        unlocked
                          ? 'bg-amber-500 text-slate-950'
                          : 'bg-slate-100 dark:bg-slate-800 text-slate-400'
                      }`}
                    >
                      <IconComp className="w-5 h-5" />
                    </div>
                    <div className="font-display font-bold text-xs text-slate-900 dark:text-slate-100">
                      {tr.title}
                    </div>
                    <p className="text-[11px] text-slate-600 dark:text-slate-400 leading-snug">
                      {tr.description}
                    </p>
                  </div>
                );
              })}
            </div>
          </section>
        </div>
      )}

      {/* ==================== TAB 5: BIBLIOTECA ==================== */}
      {activeTab === 'biblioteca' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <section className="lg:col-span-7 space-y-3">
            <h3 className="font-display font-bold text-base text-slate-900 dark:text-slate-100">
              Manual Técnico · Electricidad y Diagnóstico de Motor
            </h3>
            <div className="space-y-2.5">
              {LIBRARY_TOPICS.map((topic) => {
                const open = openTopicId === topic.id;
                return (
                  <div
                    key={topic.id}
                    className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden"
                  >
                    <button
                      type="button"
                      onClick={() => setOpenTopicId(open ? '' : topic.id)}
                      className="w-full px-4 py-3.5 text-left flex items-center justify-between gap-3 cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800/50"
                    >
                      <div>
                        <div className="font-mono text-[10px] font-bold text-sky-600 dark:text-sky-400 uppercase">
                          {topic.category}
                        </div>
                        <div className="font-display font-bold text-sm text-slate-900 dark:text-slate-100">
                          {topic.title}
                        </div>
                      </div>
                      <ChevronDown
                        className={`w-4 h-4 text-slate-400 transition-transform ${
                          open ? 'rotate-180' : ''
                        }`}
                      />
                    </button>

                    {open && (
                      <div className="px-4 pb-4 pt-1 border-t border-slate-100 dark:border-slate-800 space-y-3 text-xs">
                        <p className="text-slate-600 dark:text-slate-300 leading-relaxed">
                          {topic.summary}
                        </p>
                        <ul className="space-y-1.5 text-slate-700 dark:text-slate-200">
                          {topic.steps.map((st) => (
                            <li key={st} className="flex items-start gap-2">
                              <span className="text-orange-500 font-bold">›</span>
                              <span>{st}</span>
                            </li>
                          ))}
                        </ul>
                        <div className="rounded-lg bg-sky-50 dark:bg-sky-950/40 border border-sky-200 dark:border-sky-900 p-2.5 text-sky-800 dark:text-sky-200">
                          <strong>Dato de taller:</strong> {topic.proTip}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </section>

          <section className="lg:col-span-5 space-y-3">
            <h3 className="font-display font-bold text-base text-slate-900 dark:text-slate-100">
              Herramientas del Taller
            </h3>
            <div className="space-y-2.5">
              {WORKSHOP_TOOLS.map((tool) => (
                <div
                  key={tool.id}
                  className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-1.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="font-display font-bold text-sm text-slate-900 dark:text-slate-100">
                      {tool.name}
                    </div>
                    <span className="font-mono text-[11px] font-semibold text-orange-600 dark:text-orange-400">
                      {tool.range}
                    </span>
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-300">{tool.usage}</p>
                  <div className="text-[11px] text-amber-700 dark:text-amber-300">
                    Seguridad: {tool.safetyNote}
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}

      {/* ==================== TAB 6: DASHBOARD DOCENTE ==================== */}
      {isTeacher && activeTab === 'docente' && (
        <TeacherDashboardView
          snapshot={sessionSnapshot}
          serverConnected={serverConnected}
          onExportExcel={handleTeacherExportExcel}
          onSaveSession={handleTeacherSaveSession}
          onRestoreSession={handleTeacherRestoreSession}
          onResetSession={handleTeacherResetSession}
        />
      )}
    </div>
  );
}
