import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  Box,
  Cpu,
  Disc,
  Droplets,
  FileText,
  Gauge,
  Layers,
  PanelRightClose,
  PanelRightOpen,
  Play,
  Plus,
  Route,
  SlidersHorizontal,
  Square,
  Trash2,
  Wrench,
  Zap,
} from 'lucide-react';
import { BrakeFlowView } from './components/BrakeFlowView';
import { CoolingFlowView } from './components/CoolingFlowView';
import { DiagnosticFormView } from './components/DiagnosticFormView';
import { EngineElectricalLabView } from './components/EngineElectricalLabView';
import { Header } from './components/Header';
import { HomeView } from './components/HomeView';
import { InspectorSidebar } from './components/InspectorSidebar';
import { LoginView } from './components/LoginView';
import { ConfirmModal, PasswordManagerModal, WireSpecModal } from './components/Modals';
import { MountView } from './components/MountView';
import { MultimeterPanel } from './components/MultimeterPanel';
import { PlanView } from './components/PlanView';
import { ThreeViewerModal } from './components/ThreeViewerModal';
import { Workbench } from './components/Workbench';
import { ThemeProvider } from './context/ThemeContext';
import {
  AUTO_CATALOG,
  buildAutomotiveChallenge,
  buildAutomotiveTemplate,
  createPartDefaults,
  DEFAULT_ACCOUNTS,
  getModuleForTemplate,
  GRID_STEP,
  MODULE_CONFIGS,
  REF_PREFIXES,
  STORAGE_ACCOUNTS_KEY,
} from './data/catalog';
import {
  buildManualRoute,
  evaluateCircuit,
  getPinRows,
  normalizeWireMeta,
  readMultimeter,
  validateProjectJson,
  verifyAutomotiveChallenge,
} from './engine/circuitSolver';
import {
  createDefaultDiagnosticForm,
  downloadDiagnosticFormPdf,
  STORAGE_DIAGNOSTIC_FORM_KEY,
} from './engine/diagnosticPdf';
import {
  AccountEntry,
  AccountId,
  AutomotiveModule,
  AutoPartType,
  BoardPart,
  BoardViewTab,
  CabinetConfig,
  ChallengeId,
  CircuitProjectData,
  DiagnosisReport,
  DiagnosticFormData,
  MeterMode,
  SavedWorkSnapshot,
  SessionAccount,
  TemplateId,
  WireMeta,
  WirePoint,
  WireRecord,
  WorkspaceMode,
} from './types/automotive';

declare global {
  interface Window {
    google?: {
      script?: {
        run?: {
          withSuccessHandler?: (cb: (res: unknown) => void) => {
            gasGetAccounts?: () => void;
            gasSaveAccounts?: (json: string) => void;
          };
          gasGetAccounts?: () => void;
          gasSaveAccounts?: (json: string) => void;
        };
      };
    };
  }
}

const DEFAULT_CABINET: CabinetConfig = { preset: 'medium', dimensions: [800, 600, 150] };

function AppContent() {
  const [accounts, setAccounts] = useState<AccountEntry[]>(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_ACCOUNTS_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {
      // ignore
    }
    return DEFAULT_ACCOUNTS;
  });

  const [account, setAccount] = useState<SessionAccount>(null);
  const [accountName, setAccountName] = useState('');

  const [workspaceMode, setWorkspaceMode] = useState<WorkspaceMode>(null);
  const [activeModule, setActiveModule] = useState<AutomotiveModule>('lighting');
  const [activeTab, setActiveTab] = useState<BoardViewTab>('board');
  const [inspectorOpen, setInspectorOpen] = useState(true);

  const [parts, setParts] = useState<BoardPart[]>([]);
  const [wires, setWires] = useState<WireRecord[]>([]);
  const [nextId, setNextId] = useState(1);
  const [title, setTitle] = useState('Tablero eléctrico automotriz');
  const [student, setStudent] = useState('');
  const [didacticAuthor, setDidacticAuthor] = useState('');
  const [area, setArea] = useState('Sistema eléctrico automotriz');
  const [cabinet, setCabinet] = useState<CabinetConfig>(DEFAULT_CABINET);
  const [challengeId, setChallengeId] = useState<ChallengeId>('compressor');
  const [challengeStatus, setChallengeStatus] = useState<'pending' | 'solved' | 'retry'>('pending');
  const [report, setReport] = useState<DiagnosisReport>({ cause: '', evidence: '', repair: '' });

  const [running, setRunning] = useState(false);
  const [flashPulse, setFlashPulse] = useState(true);
  const [inputs, setInputs] = useState<Record<number, boolean | string | number>>({});
  const [trips, setTrips] = useState<Record<number, string>>({});
  const [selectedPartId, setSelectedPartId] = useState<number | null>(null);
  const [selectedWireIdx, setSelectedWireIdx] = useState<number | null>(null);
  const [pendingWirePin, setPendingWirePin] = useState<[number, string] | null>(null);
  const [routeMode, setRouteMode] = useState(false);
  const [wireRoutingMode, setWireRoutingMode] = useState<'auto' | 'manual'>('auto');
  const [manualElbows, setManualElbows] = useState<WirePoint[]>([]);

  const [meterOpen, setMeterOpen] = useState(false);
  const [meterMode, setMeterMode] = useState<MeterMode>('vdc');
  const [activeProbe, setActiveProbe] = useState<'red' | 'black'>('red');
  const [probes, setProbes] = useState<{
    red: [number, string] | null;
    black: [number, string] | null;
  }>({ red: null, black: null });

  const [threeOpen, setThreeOpen] = useState(false);
  const [wireModalIdx, setWireModalIdx] = useState<number | null>(null);
  const [passwordsOpen, setPasswordsOpen] = useState(false);
  const [confirmClearOpen, setConfirmClearOpen] = useState(false);
  const [statusNotice, setStatusNotice] = useState('');

  const [savedWork, setSavedWork] = useState<SavedWorkSnapshot | null>(null);
  const [diagnosticForm, setDiagnosticForm] = useState<DiagnosticFormData>(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_DIAGNOSTIC_FORM_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed && typeof parsed === 'object' && Array.isArray(parsed.repairs)) {
          return { ...createDefaultDiagnosticForm(), ...parsed };
        }
      }
    } catch {
      // ignore
    }
    return createDefaultDiagnosticForm();
  });
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_DIAGNOSTIC_FORM_KEY, JSON.stringify(diagnosticForm));
    } catch {
      // ignore
    }
  }, [diagnosticForm]);

  // Sync accounts from Google Apps Script bridge if hosted there
  useEffect(() => {
    const gas = window.google?.script?.run;
    if (!gas) return;
    try {
      gas.withSuccessHandler?.((raw) => {
        if (typeof raw === 'string' && raw.trim()) {
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed) && parsed.length > 0) {
            setAccounts(parsed);
            window.localStorage.setItem(STORAGE_ACCOUNTS_KEY, raw);
          }
        }
      })?.gasGetAccounts?.();
    } catch {
      // ignore outside GAS
    }
  }, []);

  // Keep snapshot of active board
  useEffect(() => {
    if (!workspaceMode || workspaceMode === 'diagnosticForm' || workspaceMode === 'engineElectricalLab') return;
    setSavedWork({
      parts,
      wires,
      next: nextId,
      cabinet,
      area,
      module: activeModule,
      challenge: workspaceMode === 'diagnosis',
      challengeId,
      report,
      title,
      student,
    });
  }, [workspaceMode, activeModule, parts, wires, nextId, cabinet, area, challengeId, report, title, student]);

  const flasherRate = useMemo(() => {
    const fl = parts.find((p) => p.type === 'flasherRelay');
    if (!fl) return 0;
    return Math.max(30, Math.min(180, Number(fl.params?.rate ?? 90) || 90));
  }, [parts]);

  useEffect(() => {
    if (!running || flasherRate <= 0) {
      setFlashPulse(true);
      return;
    }
    const halfPeriodMs = Math.max(160, Math.min(1000, Math.round(30000 / flasherRate)));
    const timer = window.setInterval(() => {
      setFlashPulse((p) => !p);
    }, halfPeriodMs);
    return () => window.clearInterval(timer);
  }, [running, flasherRate]);

  const simEval = useMemo(() => {
    if (!running) return null;
    return evaluateCircuit(parts, wires, inputs, trips, flashPulse);
  }, [running, parts, wires, inputs, trips, flashPulse]);

  useEffect(() => {
    if (!simEval) return;
    const tripKeys = Object.keys(simEval.nextTrips);
    const curKeys = Object.keys(trips);
    if (
      tripKeys.length !== curKeys.length ||
      tripKeys.some((k) => simEval.nextTrips[Number(k)] !== trips[Number(k)])
    ) {
      setTrips(simEval.nextTrips);
    }
  }, [simEval, trips]);

  const meterReading = useMemo(
    () =>
      readMultimeter(
        meterMode,
        probes,
        parts,
        wires,
        running,
        simEval?.result || null,
        simEval?.nextInputs || inputs,
        simEval?.coils || {},
        simEval?.nextTrips || trips
      ),
    [meterMode, probes, parts, wires, running, simEval, inputs, trips]
  );

  const boardFanActive = useMemo(() => {
    if (!running || !simEval || simEval.result.error) return false;
    return parts.some(
      (p) =>
        p.type === 'motor' &&
        Math.abs(simEval.result.voltage(p.id, '+', '−') ?? 0) >= 4
    );
  }, [running, simEval, parts]);

  const boardThermostatTemp = useMemo(() => {
    const th = parts.find((p) => p.type === 'thermostat');
    return th ? Number(th.params?.sample ?? 88) : undefined;
  }, [parts]);

  const boardBrakeActive = useMemo(() => {
    if (!running || !simEval || simEval.result.error || activeModule !== 'brakes') return false;
    return parts.some(
      (p) =>
        p.type === 'lamp' &&
        Math.abs(simEval.result.voltage(p.id, '56', '31') ?? 0) >= 4
    );
  }, [running, simEval, parts, activeModule]);

  const boardAbsActive = useMemo(() => {
    if (!running || !simEval || simEval.result.error || activeModule !== 'brakes') return false;
    return parts.some(
      (p) =>
        p.type === 'motor' &&
        Math.abs(simEval.result.voltage(p.id, '+', '−') ?? 0) >= 4
    );
  }, [running, simEval, parts, activeModule]);

  const loadProjectData = useCallback(
    (proj: CircuitProjectData, mode: WorkspaceMode) => {
      const lowerArea = (proj.area || '').toLowerCase();
      const inferredModule: AutomotiveModule =
        proj.module ||
        (lowerArea.includes('refrigeraci')
          ? 'cooling'
          : lowerArea.includes('arranque')
          ? 'starter'
          : lowerArea.includes('freno')
          ? 'brakes'
          : lowerArea.includes('alumbrado')
          ? 'lighting'
          : 'general');
      setActiveModule(inferredModule);
      setParts(proj.parts);
      setWires(proj.wires);
      setNextId(proj.next);
      setTitle(proj.title);
      setArea(proj.area || 'Sistema eléctrico automotriz');
      setCabinet(proj.cabinet || DEFAULT_CABINET);
      setChallengeId(proj.challengeId || 'compressor');
      setChallengeStatus('pending');
      setReport(proj.report || { cause: '', evidence: '', repair: '' });
      setRunning(false);
      setInputs({});
      setTrips({});
      setSelectedPartId(null);
      setSelectedWireIdx(null);
      setPendingWirePin(null);
      setManualElbows([]);
      setWorkspaceMode(mode);
      setActiveTab(inferredModule === 'brakes' && proj.parts.length === 0 ? 'brakes' : 'board');
      setStatusNotice('');
    },
    []
  );

  const handleStartTemplate = (tpl: TemplateId = 'relay', volts = 12) => {
    const proj = buildAutomotiveTemplate(tpl, volts);
    if (!proj.module) {
      proj.module = getModuleForTemplate(tpl);
    }
    loadProjectData(proj, 'build');
  };

  const handleStartBlankModule = (
    moduleTitle: string,
    moduleArea: string,
    mod: AutomotiveModule = 'general'
  ) => {
    loadProjectData(
      {
        version: 1,
        edition: 'automotriz-v0.1',
        title: moduleTitle,
        area: moduleArea,
        module: mod,
        cabinet: DEFAULT_CABINET,
        parts: [],
        wires: [],
        next: 1,
      },
      'build'
    );
  };

  const handleStartDiagnosis = (cId: ChallengeId) => {
    loadProjectData(buildAutomotiveChallenge(cId), 'diagnosis');
  };

  const handleResumeSaved = () => {
    if (!savedWork) return;
    setActiveModule(savedWork.module || 'general');
    setParts(savedWork.parts);
    setWires(savedWork.wires);
    setNextId(savedWork.next);
    setCabinet(savedWork.cabinet);
    setArea(savedWork.area);
    setChallengeId(savedWork.challengeId);
    setReport(savedWork.report);
    setTitle(savedWork.title);
    setStudent(savedWork.student);
    setWorkspaceMode(savedWork.challenge ? 'diagnosis' : 'build');
    setActiveTab('board');
  };

  const handleAddPart = (type: AutoPartType, x?: number, y?: number) => {
    const existingCount = parts.filter((p) => p.type === type).length;
    const col = parts.length % 4;
    const row = Math.floor(parts.length / 4);
    const px = x ?? 80 + col * 224;
    const py = y ?? 80 + row * 176;
    const newPart = createPartDefaults(
      nextId,
      type,
      Math.round(px / GRID_STEP) * GRID_STEP,
      Math.round(py / GRID_STEP) * GRID_STEP,
      existingCount + 1
    );
    setParts((prev) => [...prev, newPart]);
    setNextId((n) => n + 1);
    setSelectedPartId(newPart.id);
    setSelectedWireIdx(null);
  };

  const handleDeletePart = (id: number) => {
    setParts((prev) => prev.filter((p) => p.id !== id));
    setWires((prev) => prev.filter((w) => w[0] !== id && w[2] !== id));
    if (selectedPartId === id) setSelectedPartId(null);
    if (pendingWirePin?.[0] === id) {
      setPendingWirePin(null);
      setManualElbows([]);
    }
  };

  const handleMovePart = useCallback((id: number, x: number, y: number) => {
    setParts((prev) => prev.map((p) => (p.id === id ? { ...p, x, y } : p)));
    setWires((prev) =>
      prev.map((w) => {
        if ((w[0] === id || w[2] === id) && w[5]?.route) {
          const meta = { ...normalizeWireMeta(w[5]), route: undefined };
          return [w[0], w[1], w[2], w[3], w[4], meta];
        }
        return w;
      })
    );
  }, []);

  const handleUpdateWireRoute = useCallback((idx: number, route: WirePoint[]) => {
    setWires((prev) =>
      prev.map((w, i) =>
        i === idx ? [w[0], w[1], w[2], w[3], w[4], { ...normalizeWireMeta(w[5]), route }] : w
      )
    );
  }, []);

  const handlePinClick = (partId: number, pin: string) => {
    if (meterOpen) {
      setProbes((prev) => ({
        ...prev,
        [activeProbe]: [partId, pin],
      }));
      setActiveProbe((cur) => (cur === 'red' ? 'black' : 'red'));
      return;
    }

    if (!pendingWirePin) {
      setPendingWirePin([partId, pin]);
      setManualElbows([]);
      return;
    }

    if (pendingWirePin[0] === partId && pendingWirePin[1] === pin) {
      setPendingWirePin(null);
      setManualElbows([]);
      return;
    }

    const fromPart = parts.find((p) => p.id === pendingWirePin[0]);
    const toPart = parts.find((p) => p.id === partId);
    const defaultColor =
      pendingWirePin[1] === 'B−' ||
      pendingWirePin[1] === '31' ||
      pendingWirePin[1] === '85' ||
      pin === 'B−' ||
      pin === '31' ||
      pin === '85'
        ? '#171b21'
        : fromPart?.type === 'source' || toPart?.type === 'source'
        ? '#ef4444'
        : '#f97316';

    const defaultRole =
      defaultColor === '#171b21'
        ? 'Masa 31'
        : defaultColor === '#ef4444'
        ? 'Batería +'
        : 'Bajo llave 15';

    let meta: WireMeta = normalizeWireMeta({ role: defaultRole });
    if (wireRoutingMode === 'manual' && manualElbows.length > 0) {
      const aEl = document.getElementById(`pin-${pendingWirePin[0]}:${pendingWirePin[1]}`);
      const bEl = document.getElementById(`pin-${partId}:${pin}`);
      const boardRect = aEl?.closest('[data-workbench-canvas="true"]')?.getBoundingClientRect();
      if (aEl && bEl && boardRect) {
        const aR = aEl.getBoundingClientRect();
        const bR = bEl.getBoundingClientRect();
        const startPt: WirePoint = [
          Math.round(aR.left - boardRect.left + aR.width / 2),
          Math.round(aR.top - boardRect.top + aR.height / 2),
        ];
        const endPt: WirePoint = [
          Math.round(bR.left - boardRect.left + bR.width / 2),
          Math.round(bR.top - boardRect.top + bR.height / 2),
        ];
        const startSide = fromPart && getPinRows(fromPart)[0].includes(pendingWirePin[1]) ? 'top' : 'bottom';
        const endSide = toPart && getPinRows(toPart)[0].includes(pin) ? 'top' : 'bottom';
        meta = normalizeWireMeta({
          role: defaultRole,
          route: buildManualRoute(startPt, manualElbows, endPt, startSide, endSide),
        });
      }
    }

    setWires((prev) => [
      ...prev,
      [pendingWirePin[0], pendingWirePin[1], partId, pin, defaultColor, meta],
    ]);
    setPendingWirePin(null);
    setManualElbows([]);
  };

  const handleToggleControl = (part: BoardPart) => {
    if (part.type === 'breaker') {
      if (trips[part.id]) {
        setTrips((prev) => {
          const next = { ...prev };
          delete next[part.id];
          return next;
        });
        setInputs((prev) => ({ ...prev, [part.id]: true }));
        return;
      }
      const currentlyClosed =
        inputs[part.id] === undefined
          ? part.params?.position !== 'Abierto'
          : !!inputs[part.id];
      setInputs((prev) => ({ ...prev, [part.id]: !currentlyClosed }));
      return;
    }

    if (part.type === 'switch') {
      const currentlyClosed =
        inputs[part.id] === undefined
          ? part.params?.position === 'Cerrado'
          : !!inputs[part.id];
      const nextClosed = !currentlyClosed;
      setInputs((prev) => ({ ...prev, [part.id]: nextClosed }));
      setParts((prev) =>
        prev.map((p) =>
          p.id === part.id
            ? { ...p, params: { ...p.params, position: nextClosed ? 'Cerrado' : 'Abierto' } }
            : p
        )
      );
      return;
    }

    if (part.type === 'hazardSwitch') {
      const currentlyActive =
        inputs[part.id] === undefined
          ? part.params?.position === 'Encendido'
          : typeof inputs[part.id] === 'string'
          ? inputs[part.id] === 'Encendido'
          : !!inputs[part.id];
      const nextActive = !currentlyActive;
      setInputs((prev) => ({ ...prev, [part.id]: nextActive }));
      setParts((prev) =>
        prev.map((p) =>
          p.id === part.id
            ? { ...p, params: { ...p.params, position: nextActive ? 'Encendido' : 'Apagado' } }
            : p
        )
      );
      return;
    }

    if (part.type === 'thermostat') {
      const current =
        inputs[part.id] !== undefined
          ? !!inputs[part.id]
          : Number(part.params?.sample ?? 80) >= Number(part.params?.setting ?? 95);
      const nextClosed = !current;
      const setting = Number(part.params?.setting ?? 95);
      setInputs((prev) => ({ ...prev, [part.id]: nextClosed }));
      setParts((prev) =>
        prev.map((p) =>
          p.id === part.id
            ? {
                ...p,
                params: {
                  ...p.params,
                  sample: nextClosed ? Math.max(setting + 5, 100) : Math.max(20, setting - 15),
                },
              }
            : p
        )
      );
    }
  };

  const handleSelectControlValue = (part: BoardPart, value: string) => {
    setInputs((prev) => ({ ...prev, [part.id]: value }));
    setParts((prev) =>
      prev.map((p) =>
        p.id === part.id ? { ...p, params: { ...p.params, position: value } } : p
      )
    );
  };

  const handleMomentary = (part: BoardPart, down: boolean) => {
    setInputs((prev) => ({ ...prev, [part.id]: down }));
  };

  const handleSaveProject = () => {
    const payload: CircuitProjectData = {
      version: 1,
      edition: 'automotriz-v0.1',
      title,
      student: student || accountName,
      area,
      module: activeModule,
      cabinet,
      parts,
      wires,
      next: nextId,
      challenge: workspaceMode === 'diagnosis',
      challengeId,
      report,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${(title || 'practica-automotriz')
      .toLowerCase()
      .replace(/[^a-z0-9]+/gi, '-')}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    setStatusNotice('Proyecto guardado en formato JSON.');
  };

  const handleOpenProjectFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result || '{}'));
        const validated = validateProjectJson(parsed);
        if (!validated.ok) {
          setStatusNotice(validated.error);
          return;
        }
        loadProjectData(
          {
            version: 1,
            edition: 'automotriz-v0.1',
            ...validated.data,
          },
          validated.data.challenge ? 'diagnosis' : 'build'
        );
        setStatusNotice(`Archivo "${file.name}" cargado correctamente.`);
      } catch {
        setStatusNotice('No se pudo leer el archivo JSON seleccionado.');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleSaveAccountHash = (user: AccountId, newHash: string) => {
    const next = accounts.map((a) => (a.user === user ? { ...a, hash: newHash } : a));
    setAccounts(next);
    const json = JSON.stringify(next);
    try {
      window.localStorage.setItem(STORAGE_ACCOUNTS_KEY, json);
    } catch {
      // ignore
    }
    try {
      window.google?.script?.run?.gasSaveAccounts?.(json);
    } catch {
      // ignore
    }
  };

  // Standardized Top Workbench Toolbar Button styling
  const toolBtnBase =
    'inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors whitespace-nowrap shrink-0 cursor-pointer';
  const toolBtnIdle =
    'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800';
  const toolBtnActive =
    'border-sky-600 bg-sky-600 text-white hover:bg-sky-700';

  if (!account) {
    return (
      <LoginView
        accounts={accounts}
        onLoginSuccess={(acc, name) => {
          setAccount(acc);
          setAccountName(name);
          setStudent(name);
        }}
      />
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 transition-colors">
      <input
        ref={fileInputRef}
        type="file"
        accept=".json,application/json"
        className="hidden"
        onChange={handleOpenProjectFile}
      />

      <Header
        account={account}
        accountName={accountName}
        showWorkspaceActions={workspaceMode !== null}
        diagnosticFormMode={workspaceMode === 'diagnosticForm'}
        labMode={workspaceMode === 'engineElectricalLab'}
        onGoHome={() => {
          setRunning(false);
          setWorkspaceMode(null);
        }}
        onSaveProject={handleSaveProject}
        onOpenProject={() => fileInputRef.current?.click()}
        onDownloadDiagnosticPdf={() => downloadDiagnosticFormPdf(diagnosticForm)}
        onPrintDiagnosticForm={() => window.print()}
        onOpenPasswords={() => setPasswordsOpen(true)}
        onLogout={() => {
          setRunning(false);
          setWorkspaceMode(null);
          setAccount(null);
        }}
      />

      {workspaceMode === null ? (
        <HomeView
          account={account}
          accountName={accountName}
          savedWork={savedWork}
          onStartBuild={(tpl, v) => handleStartTemplate(tpl, v)}
          onStartBlankModule={handleStartBlankModule}
          onStartDiagnosis={handleStartDiagnosis}
          onOpenDiagnosticForm={() => {
            setRunning(false);
            setWorkspaceMode('diagnosticForm');
          }}
          onOpenEngineLab={() => {
            setRunning(false);
            setWorkspaceMode('engineElectricalLab');
          }}
          onOpenThree={() => setThreeOpen(true)}
          onResumeSaved={handleResumeSaved}
        />
      ) : workspaceMode === 'diagnosticForm' ? (
        <main className="max-w-[1600px] mx-auto px-4 lg:px-6 py-4 print:p-0">
          <DiagnosticFormView
            form={diagnosticForm}
            onChange={setDiagnosticForm}
          />
        </main>
      ) : workspaceMode === 'engineElectricalLab' ? (
        <main className="min-h-[calc(100vh-4rem)] pb-8">
          <EngineElectricalLabView account={account} accountName={accountName} />
        </main>
      ) : (
        <main className="max-w-[1600px] mx-auto px-4 lg:px-6 py-4 space-y-4">
          {/* Standardized Unified Workbench Toolbar */}
          <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              {/* Primary Mode & View Navigation */}
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setActiveTab('board')}
                  className={`${toolBtnBase} ${
                    activeTab === 'board' ? toolBtnActive : toolBtnIdle
                  }`}
                >
                  <Cpu className="w-3.5 h-3.5" />
                  <span>Tablero</span>
                </button>
                {activeModule === 'cooling' && (
                  <button
                    type="button"
                    onClick={() => setActiveTab('cooling')}
                    className={`${toolBtnBase} ${
                      activeTab === 'cooling' ? toolBtnActive : toolBtnIdle
                    }`}
                  >
                    <Droplets className="w-3.5 h-3.5" />
                    <span>Circuito refrigerante</span>
                  </button>
                )}
                {activeModule === 'brakes' && (
                  <button
                    type="button"
                    onClick={() => setActiveTab('brakes')}
                    className={`${toolBtnBase} ${
                      activeTab === 'brakes' ? toolBtnActive : toolBtnIdle
                    }`}
                  >
                    <Disc className="w-3.5 h-3.5" />
                    <span>Circuito de frenos</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setActiveTab('mount')}
                  className={`${toolBtnBase} ${
                    activeTab === 'mount' ? toolBtnActive : toolBtnIdle
                  }`}
                >
                  <Layers className="w-3.5 h-3.5" />
                  <span>Montaje automotriz</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('plan')}
                  className={`${toolBtnBase} ${
                    activeTab === 'plan' ? toolBtnActive : toolBtnIdle
                  }`}
                >
                  <FileText className="w-3.5 h-3.5" />
                  <span>Plano CAD</span>
                </button>
              </div>

              {/* Standardized Simulation, Meter & Automotive Quick Presets */}
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setRunning((r) => !r)}
                  className={`${toolBtnBase} ${
                    running
                      ? 'border-red-600 bg-red-600 hover:bg-red-700 text-white'
                      : 'border-emerald-600 bg-emerald-600 hover:bg-emerald-700 text-white'
                  }`}
                >
                  {running ? <Square className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                  <span>{running ? 'Detener' : 'Simular'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setMeterOpen((m) => !m);
                    setPendingWirePin(null);
                  }}
                  className={`${toolBtnBase} ${
                    meterOpen
                      ? 'border-amber-500 bg-amber-500 text-slate-950 hover:bg-amber-600'
                      : toolBtnIdle
                  }`}
                >
                  <Activity className="w-3.5 h-3.5" />
                  <span>Multímetro</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setWireRoutingMode((m) => (m === 'auto' ? 'manual' : 'auto'));
                    setManualElbows([]);
                  }}
                  className={`${toolBtnBase} ${
                    wireRoutingMode === 'manual' ? toolBtnActive : toolBtnIdle
                  }`}
                  title="Alternar entre trazado ortogonal automático y manual por clics"
                >
                  <Route className="w-3.5 h-3.5" />
                  <span>{wireRoutingMode === 'manual' ? 'Trazado manual' : 'Trazado auto'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => setRouteMode((r) => !r)}
                  className={`${toolBtnBase} ${routeMode ? toolBtnActive : toolBtnIdle}`}
                  title="Arrastrar segmentos de cables existentes"
                >
                  <SlidersHorizontal className="w-3.5 h-3.5" />
                  <span>Editar rutas</span>
                </button>

                {(account === 'tercero' || account === 'cuarto' || account === 'docente') && (
                  <button
                    type="button"
                    onClick={() => {
                      setRunning(false);
                      setWorkspaceMode('engineElectricalLab');
                    }}
                    className={`${toolBtnBase} ${toolBtnIdle}`}
                    title="Abrir módulo interactivo de diagnóstico de fallas en motores y sistemas eléctricos"
                  >
                    <Gauge className="w-3.5 h-3.5 text-orange-500" />
                    <span>Taller Fallas</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => setThreeOpen(true)}
                  className={`${toolBtnBase} ${toolBtnIdle}`}
                >
                  <Box className="w-3.5 h-3.5" />
                  <span>Piezas 3D</span>
                </button>

                {activeTab === 'board' && (
                  <button
                    type="button"
                    onClick={() => setInspectorOpen((v) => !v)}
                    className={`${toolBtnBase} ${inspectorOpen ? toolBtnActive : toolBtnIdle}`}
                    title={inspectorOpen ? 'Ocultar panel de inspector' : 'Mostrar panel de inspector'}
                  >
                    {inspectorOpen ? (
                      <PanelRightClose className="w-3.5 h-3.5" />
                    ) : (
                      <PanelRightOpen className="w-3.5 h-3.5" />
                    )}
                    <span>Inspector</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => setConfirmClearOpen(true)}
                  className={`${toolBtnBase} border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40`}
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Limpiar</span>
                </button>
              </div>
            </div>

            {/* Project Title + Module-Exclusive Quick Automotive Circuit Presets */}
            <div className="pt-2 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  aria-label="Título de práctica"
                  className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs font-medium text-slate-900 dark:text-slate-100 w-60"
                />
                <input
                  type="text"
                  value={student}
                  onChange={(e) => setStudent(e.target.value)}
                  placeholder="Estudiante"
                  aria-label="Estudiante"
                  className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs text-slate-700 dark:text-slate-300 w-44"
                />
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-xs text-slate-500 dark:text-slate-400 mr-1">
                  Plantillas · {MODULE_CONFIGS[activeModule].label}:
                </span>
                {MODULE_CONFIGS[activeModule].templates.map((tpl) => {
                  const iconColor =
                    tpl.accent === 'amber'
                      ? 'text-amber-500'
                      : tpl.accent === 'emerald'
                      ? 'text-emerald-500'
                      : tpl.accent === 'indigo'
                      ? 'text-indigo-500'
                      : 'text-sky-500';
                  return (
                    <button
                      key={tpl.id}
                      type="button"
                      onClick={() => handleStartTemplate(tpl.id, tpl.volts)}
                      className={`${toolBtnBase} ${toolBtnIdle}`}
                    >
                      {tpl.accent === 'emerald' ? (
                        <Wrench className={`w-3.5 h-3.5 ${iconColor}`} />
                      ) : tpl.accent === 'indigo' ? (
                        <Play className={`w-3.5 h-3.5 ${iconColor}`} />
                      ) : (
                        <Zap className={`w-3.5 h-3.5 ${iconColor}`} />
                      )}
                      <span>{tpl.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Live Status & Error Banner */}
            {(simEval?.homeMessage || statusNotice || pendingWirePin) && (
              <div
                className={`rounded-lg px-3 py-2 text-xs font-medium flex flex-wrap items-center justify-between gap-2 ${
                  simEval?.homeMessage
                    ? 'bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-900 text-red-700 dark:text-red-300'
                    : 'bg-sky-50 dark:bg-sky-950/50 border border-sky-200 dark:border-sky-900 text-sky-800 dark:text-sky-200'
                }`}
              >
                <span>
                  {simEval?.homeMessage ||
                    (pendingWirePin
                      ? `Cableado activo desde borne ${pendingWirePin[1]}. Haz clic en el borne de destino${
                          wireRoutingMode === 'manual' ? ' (o en el lienzo para agregar codos)' : ''
                        }.`
                      : statusNotice)}
                </span>
                {pendingWirePin && (
                  <div className="flex items-center gap-3">
                    {wireRoutingMode === 'manual' && manualElbows.length > 0 && (
                      <button
                        type="button"
                        onClick={() => setManualElbows((prev) => prev.slice(0, -1))}
                        className="underline cursor-pointer"
                      >
                        Deshacer último codo ({manualElbows.length})
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        setPendingWirePin(null);
                        setManualElbows([]);
                      }}
                      className="underline cursor-pointer"
                    >
                      Cancelar cable
                    </button>
                  </div>
                )}
              </div>
            )}
          </section>

          {activeTab === 'board' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
              {/* Left Module-Scoped Component Catalog */}
              <aside className="lg:col-span-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3 space-y-2">
                <div className="font-display font-semibold text-xs text-slate-800 dark:text-slate-200 pb-1.5 border-b border-slate-200 dark:border-slate-800">
                  Catálogo · {MODULE_CONFIGS[activeModule].label}
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-1 gap-1.5">
                  {MODULE_CONFIGS[activeModule].catalogParts.map((type) => {
                    const spec = AUTO_CATALOG[type];
                    return (
                      <button
                        key={type}
                        type="button"
                        draggable
                        onDragStart={(e) => {
                          e.dataTransfer.setData('text/auto-part', type);
                        }}
                        onClick={() => handleAddPart(type)}
                        className="text-left px-2.5 py-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60 hover:border-sky-500 dark:hover:border-sky-500 transition-colors cursor-pointer group"
                      >
                        <div className="flex items-center justify-between gap-1">
                          <span className="text-[11px] font-medium text-slate-900 dark:text-slate-100 truncate">
                            {spec.name}
                          </span>
                          <Plus className="w-3 h-3 text-slate-400 group-hover:text-sky-500 shrink-0" />
                        </div>
                        <div className="text-[10px] text-slate-500 dark:text-slate-400 truncate">
                          {REF_PREFIXES[type]} · {spec.system}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </aside>

              {/* Center Workbench + Multimeter */}
              <div className={`${inspectorOpen ? 'lg:col-span-7' : 'lg:col-span-10'} space-y-4`}>
                <MultimeterPanel
                  open={meterOpen}
                  mode={meterMode}
                  activeProbe={activeProbe}
                  probes={probes}
                  reading={meterReading}
                  parts={parts}
                  onClose={() => setMeterOpen(false)}
                  onModeChange={setMeterMode}
                  onActiveProbeChange={setActiveProbe}
                  onClearProbes={() => setProbes({ red: null, black: null })}
                  onInsertTestPart={(type) => handleAddPart(type)}
                />

                <Workbench
                  parts={parts}
                  wires={wires}
                  running={running}
                  sim={simEval?.result || null}
                  coils={simEval?.coils || {}}
                  inputs={simEval?.nextInputs || inputs}
                  trips={simEval?.nextTrips || trips}
                  selectedPartId={selectedPartId}
                  selectedWireIdx={selectedWireIdx}
                  pendingWirePin={pendingWirePin}
                  meterOpen={meterOpen}
                  probes={probes}
                  routeMode={routeMode}
                  wireRoutingMode={wireRoutingMode}
                  manualElbows={manualElbows}
                  onSelectPart={(id) => {
                    setSelectedPartId(id);
                    if (id !== null) setSelectedWireIdx(null);
                  }}
                  onSelectWire={(idx) => {
                    setSelectedWireIdx(idx);
                    if (idx !== null) setSelectedPartId(null);
                  }}
                  onMovePart={handleMovePart}
                  onDeletePart={handleDeletePart}
                  onPinClick={handlePinClick}
                  onToggleControl={handleToggleControl}
                  onSelectControlValue={handleSelectControlValue}
                  onMomentary={handleMomentary}
                  onOpenWireSpec={(idx) => setWireModalIdx(idx)}
                  onUpdateWireRoute={handleUpdateWireRoute}
                  onAddManualElbow={(pt) => setManualElbows((prev) => [...prev, pt])}
                  onDropCatalogPart={(type, x, y) => handleAddPart(type, x, y)}
                />
              </div>

              {/* Collapsible Right Inspector */}
              {inspectorOpen && (
                <div className="lg:col-span-3">
                  <InspectorSidebar
                    selectedPart={parts.find((p) => p.id === selectedPartId) || null}
                    selectedWire={selectedWireIdx !== null ? wires[selectedWireIdx] || null : null}
                    selectedWireIdx={selectedWireIdx}
                    parts={parts}
                    wires={wires}
                    mode={workspaceMode}
                    challengeId={challengeId}
                    challengeStatus={challengeStatus}
                    report={report}
                    onCollapse={() => setInspectorOpen(false)}
                    onUpdatePartRef={(id, ref) =>
                      setParts((prev) => prev.map((p) => (p.id === id ? { ...p, ref } : p)))
                    }
                    onUpdatePartParam={(id, key, val) => {
                      setParts((prev) =>
                        prev.map((p) =>
                          p.id === id ? { ...p, params: { ...p.params, [key]: val } } : p
                        )
                      );
                      if (key === 'position') {
                        const target = parts.find((p) => p.id === id);
                        if (target?.type === 'turnLever') {
                          setInputs((prev) => ({ ...prev, [id]: String(val) }));
                        } else if (target?.type === 'hazardSwitch') {
                          setInputs((prev) => ({ ...prev, [id]: val === 'Encendido' }));
                        } else if (target?.type === 'switch' || target?.type === 'breaker') {
                          setInputs((prev) => ({ ...prev, [id]: val === 'Cerrado' }));
                        }
                      }
                    }}
                    onDeletePart={handleDeletePart}
                    onOpenWireSpec={(idx) => setWireModalIdx(idx)}
                    onDeleteWire={(idx) => {
                      setWires((prev) => prev.filter((_, i) => i !== idx));
                      if (selectedWireIdx === idx) setSelectedWireIdx(null);
                    }}
                    onVerifyChallenge={() => {
                      const ok = verifyAutomotiveChallenge(challengeId, parts, wires);
                      setChallengeStatus(ok ? 'solved' : 'retry');
                    }}
                    onUpdateReport={(patch) => setReport((prev) => ({ ...prev, ...patch }))}
                  />
                </div>
              )}
            </div>
          )}

          {activeTab === 'cooling' && (
            <CoolingFlowView
              boardFanActive={boardFanActive}
              boardThermostatTemp={boardThermostatTemp}
            />
          )}

          {activeTab === 'brakes' && (
            <BrakeFlowView
              boardBrakeActive={boardBrakeActive}
              boardAbsActive={boardAbsActive}
            />
          )}

          {activeTab === 'mount' && (
            <MountView
              parts={parts}
              wires={wires}
              running={running}
              sim={simEval?.result || null}
              coils={simEval?.coils || {}}
              inputs={simEval?.nextInputs || inputs}
              trips={simEval?.nextTrips || trips}
              activeModule={activeModule}
              onToggleRunning={() => setRunning((r) => !r)}
              onToggleControl={handleToggleControl}
              onSelectControlValue={handleSelectControlValue}
              onMomentary={handleMomentary}
            />
          )}

          {activeTab === 'plan' && (
            <PlanView
              parts={parts}
              wires={wires}
              title={title}
              student={student || accountName}
              authorName={didacticAuthor}
              onChangeAuthorName={setDidacticAuthor}
              area={area}
              cabinet={cabinet}
            />
          )}
        </main>
      )}

      {/* Modals */}
      <ThreeViewerModal open={threeOpen} onClose={() => setThreeOpen(false)} />

      <WireSpecModal
        open={wireModalIdx !== null}
        wire={wireModalIdx !== null ? wires[wireModalIdx] || null : null}
        onClose={() => setWireModalIdx(null)}
        onSave={(color, meta) => {
          if (wireModalIdx === null) return;
          setWires((prev) =>
            prev.map((w, i) => (i === wireModalIdx ? [w[0], w[1], w[2], w[3], color, meta] : w))
          );
        }}
        onDelete={() => {
          if (wireModalIdx === null) return;
          setWires((prev) => prev.filter((_, i) => i !== wireModalIdx));
          setSelectedWireIdx(null);
        }}
      />

      <PasswordManagerModal
        open={passwordsOpen}
        accounts={accounts}
        onClose={() => setPasswordsOpen(false)}
        onSaveAccountHash={handleSaveAccountHash}
      />

      <ConfirmModal
        open={confirmClearOpen}
        title="Limpiar tablero actual"
        message="Se eliminarán todos los componentes y conductores del tablero actual. Podrás volver a cargar una plantilla cuando quieras."
        confirmLabel="Limpiar tablero"
        onConfirm={() => {
          setParts([]);
          setWires([]);
          setRunning(false);
          setInputs({});
          setTrips({});
          setSelectedPartId(null);
          setSelectedWireIdx(null);
          setPendingWirePin(null);
          setConfirmClearOpen(false);
        }}
        onCancel={() => setConfirmClearOpen(false)}
      />
    </div>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <AppContent />
    </ThemeProvider>
  );
}
