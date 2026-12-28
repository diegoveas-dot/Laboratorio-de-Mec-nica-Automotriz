import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Disc,
  Droplets,
  Gauge,
  ShieldAlert,
  ShieldCheck,
  Sliders,
} from 'lucide-react';

interface BrakeFlowViewProps {
  boardBrakeActive?: boolean;
  boardAbsActive?: boolean;
}

interface BrakePartInfo {
  num: number;
  name: string;
  system: 'Ambos' | 'Solo Sin ABS' | 'Solo Con ABS';
  role: string;
  faultImpact: string;
  check: string;
}

const BRAKE_PARTS: BrakePartInfo[] = [
  {
    num: 1,
    name: 'Pedal de freno e interruptor STOP',
    system: 'Ambos',
    role: 'Multiplica mecánicamente la fuerza del pie del conductor y acciona el vástago del servofreno y las luces de freno.',
    faultImpact: 'Pedal esponjoso indica aire en las líneas; pedal hasta el fondo señala fuga hidráulica o falla del cilindro maestro.',
    check: 'Comprobar juego libre (3–6 mm) y hermeticidad manteniendo presión constante 30 segundos.',
  },
  {
    num: 2,
    name: 'Servofreno (Booster de vacío)',
    system: 'Ambos',
    role: 'Aprovecha el vacío del múltiple de admisión (o bomba de vacío) para multiplicar hasta 4 veces la fuerza sobre el cilindro maestro.',
    faultImpact: 'Diafragma roto o válvula unidireccional dañada deja el pedal duro y exige mucho esfuerzo para detener el vehículo.',
    check: 'Bombear pedal con motor apagado, mantener presionado y encender motor: el pedal debe descender suavemente.',
  },
  {
    num: 3,
    name: 'Depósito de líquido de frenos (DOT 3 / DOT 4)',
    system: 'Ambos',
    role: 'Almacena fluido hidráulico higroscópico y cuenta con flotador eléctrico que enciende la luz de advertencia ante bajo nivel.',
    faultImpact: 'Nivel bajo permite ingreso de aire al circuito; líquido contaminado con agua hierve y genera "vapor lock".',
    check: 'Medir porcentaje de humedad (< 2 %) y sustituir líquido DOT 4 cada 2 años.',
  },
  {
    num: 4,
    name: 'Cilindro maestro tándem',
    system: 'Ambos',
    role: 'Convierte la fuerza mecánica en presión hidráulica a través de dos cámaras independientes (circuito primario y secundario).',
    faultImpact: 'Copelas internas desgastadas provocan fuga interna: el pedal cede lentamente sin pérdidas externas visibles.',
    check: 'Inspeccionar ausencia de goteo entre cilindro y booster y purgar en cruz desde la rueda más lejana.',
  },
  {
    num: 5,
    name: 'Válvula repartidora / proporcionadora',
    system: 'Solo Sin ABS',
    role: 'Limita la presión hidráulica hacia el eje trasero durante frenadas intensas para evitar el bloqueo prematuro de los tambores.',
    faultImpact: 'Válvula trabada abierta provoca coleo trasero; trabada cerrada alarga la distancia de frenado.',
    check: 'Verificar distribución de presión delantero/trasero con manómetros hidráulicos.',
  },
  {
    num: 6,
    name: 'Modulador hidráulico y ECU ABS',
    system: 'Solo Con ABS',
    role: 'Modula la presión en cada rueda mediante electroválvulas (retención/descarga) y bomba de retorno para evitar el bloqueo.',
    faultImpact: 'Falla eléctrica enciende testigo ABS y desactiva la asistencia antibloqueo, quedando solo frenado convencional.',
    check: 'Escanear códigos DTC OBD-II y verificar fusibles de potencia y señal de los 4 sensores WSS.',
  },
  {
    num: 7,
    name: 'Líneas rígidas y mangueras flexibles',
    system: 'Ambos',
    role: 'Conducen el líquido presurizado (hasta ~120 bar) desde la unidad central hasta las mordazas y cilindros de rueda.',
    faultImpact: 'Manguera agrietada o dilatada bajo presión causa fuga súbita o retención del cáliper (freno pegado).',
    check: 'Revisar que no existan grietas, roces con la suspensión ni corrosión en cañerías metálicas.',
  },
  {
    num: 8,
    name: 'Mordaza (Cáliper) y disco delantero',
    system: 'Ambos',
    role: 'El pistón hidráulico presiona las pastillas interior y exterior contra el disco ventilado generando fricción térmica.',
    faultImpact: 'Pernos guía gripados desgastan una pastilla en exceso; disco alabeado produce vibración en el pedal.',
    check: 'Medir espesor mínimo de disco con micrómetro y lubricar pernos deslizantes con grasa siliconada.',
  },
  {
    num: 9,
    name: 'Purgador, pastillas y cubrepolvo',
    system: 'Ambos',
    role: 'Permite evacuar burbujas de aire en el punto más alto del cáliper; el cubrepolvo protege al pistón de suciedad y óxido.',
    faultImpact: 'Cubrepolvo roto agarrota el pistón; pastillas cristalizadas o < 3 mm pierden capacidad de frenado.',
    check: 'Medir espesor de material de fricción y purgar con manguera sumergida en líquido limpio.',
  },
  {
    num: 10,
    name: 'Tambor trasero y cilindro de rueda',
    system: 'Ambos',
    role: 'El cilindro de doble pistón separa las zapatas/balatas contra la pista interna del tambor; los resortes las retornan.',
    faultImpact: 'Retenes vencidos mojan las balatas con líquido de frenos anulando la fricción en esa rueda.',
    check: 'Levantar guardapolvos del cilindro para comprobar ausencia de humedad y medir diámetro interno del tambor.',
  },
  {
    num: 11,
    name: 'Freno de mano (palanca y chicote)',
    system: 'Ambos',
    role: 'Accionamiento mecánico independiente por piola/chicote hacia las zapatas traseras para inmovilizar el vehículo estacionado.',
    faultImpact: 'Chicote estirado o cortado impide bloquear el vehículo en pendiente; ajustador trabado aumenta recorrido.',
    check: 'Ajustar carrera de palanca entre 4 y 7 clics y verificar retorno libre al soltar.',
  },
  {
    num: 12,
    name: 'Sensores de velocidad (WSS) y anillo fónico',
    system: 'Solo Con ABS',
    role: 'Miden en tiempo real la desaceleración angular de cada rueda para detectar bloqueo inminente en milisegundos.',
    faultImpact: 'Entrehierro sucio o cable cortado genera lectura errónea y activa falsamente el ABS o enciende testigo.',
    check: 'Medir resistencia o señal con osciloscopio girando la rueda y limpiar virutas metálicas del sensor.',
  },
];

export function BrakeFlowView({
  boardBrakeActive = false,
  boardAbsActive = false,
}: BrakeFlowViewProps) {
  const [hasAbs, setHasAbs] = useState<boolean>(true);
  const [pedalPct, setPedalPct] = useState<number>(35);
  const [roadSurface, setRoadSurface] = useState<'dry' | 'wet'>('wet');
  const [handbrake, setHandbrake] = useState<boolean>(false);
  const [selectedNum, setSelectedNum] = useState<number>(hasAbs ? 6 : 5);

  const frontWheelSpokesRef = useRef<SVGGElement | null>(null);
  const rearWheelSpokesRef = useRef<SVGGElement | null>(null);
  const frontDiscRotorRef = useRef<SVGGElement | null>(null);
  const rearDrumHubRef = useRef<SVGGElement | null>(null);

  const effectivePedal = boardBrakeActive ? Math.max(pedalPct, 75) : pedalPct;
  const effectiveAbsSystem = boardAbsActive ? true : hasAbs;

  const sim = useMemo(() => {
    const mu = roadSurface === 'dry' ? 0.85 : 0.28;
    const rawPressureBar = Math.round((effectivePedal / 100) * 120);
    // Dry asphalt locks near >=80% pedal (96 bar); wet road locks near >=60% pedal (72 bar)
    // so "Frenada suave (40% = 48 bar)" remains progressive and visibly slows wheels on both surfaces
    const lockThresholdBar = roadSurface === 'dry' ? 96 : 72;
    const wheelLockRisk = rawPressureBar >= lockThresholdBar && effectivePedal > 10;

    const absModulating = effectiveAbsSystem && wheelLockRisk;
    const wheelsLocked = !effectiveAbsSystem && wheelLockRisk;

    // Without ABS, proportioning valve caps rear at ~65%; with ABS, EBD/ABS modulates per axle
    const frontPressureBar = absModulating
      ? Math.round(lockThresholdBar * 0.94)
      : rawPressureBar;
    const rearPressureBar = absModulating
      ? Math.round(lockThresholdBar * 0.72)
      : Math.min(rawPressureBar, Math.round(rawPressureBar * 0.65));

    const caliperClampMm = Number(((frontPressureBar / 120) * 7).toFixed(1));
    const shoeExpandMm = Number(
      (Math.max(handbrake ? 5.2 : 0, (rearPressureBar / 120) * 6.5)).toFixed(1)
    );

    const stoppingDistM =
      effectivePedal === 0
        ? 0
        : Number(
            (
              (100 / Math.max(18, effectivePedal)) *
              (roadSurface === 'dry' ? 18 : 34) *
              (wheelsLocked ? 1.38 : absModulating ? 0.88 : 1.0)
            ).toFixed(1)
          );

    const fluidFlowActive = effectivePedal > 4;
    const flowDuration = `${Math.max(0.35, 1.8 - (effectivePedal / 100) * 1.35).toFixed(2)}s`;

    // Wheel angular speed (deg/s) for live smooth animation: 420 deg/s = free rolling (60 km/h ref)
    const baseDegPerSec = 420;
    const brakingRatio = Math.min(1, Math.max(0, effectivePedal / 100));
    const progressiveFactor =
      effectivePedal === 0 ? 1 : Math.max(0.12, Math.pow(1 - brakingRatio, 1.35));

    let frontTargetDegPerSec = baseDegPerSec * progressiveFactor;
    let rearTargetDegPerSec = baseDegPerSec * progressiveFactor;

    if (handbrake) {
      frontTargetDegPerSec = 0;
      rearTargetDegPerSec = 0;
    } else if (wheelsLocked) {
      frontTargetDegPerSec = 0;
      rearTargetDegPerSec = 0;
    } else if (absModulating) {
      // ABS prevents lockup while strongly decelerating with 15 Hz pulsation
      const absCreepFactor = Math.max(0.11, 0.22 - brakingRatio * 0.08);
      frontTargetDegPerSec = baseDegPerSec * absCreepFactor;
      rearTargetDegPerSec = baseDegPerSec * absCreepFactor;
    } else if (effectivePedal >= 97) {
      frontTargetDegPerSec = 0;
      rearTargetDegPerSec = 0;
    }

    const frontSpeedKmh = Math.round((frontTargetDegPerSec / baseDegPerSec) * 60);
    const rearSpeedKmh = Math.round((rearTargetDegPerSec / baseDegPerSec) * 60);

    return {
      mu,
      rawPressureBar,
      frontPressureBar,
      rearPressureBar,
      wheelLockRisk,
      absModulating,
      wheelsLocked,
      caliperClampMm,
      shoeExpandMm,
      stoppingDistM,
      fluidFlowActive,
      flowDuration,
      frontTargetDegPerSec,
      rearTargetDegPerSec,
      frontSpeedKmh,
      rearSpeedKmh,
      wheelsSpinning: frontTargetDegPerSec > 0 || rearTargetDegPerSec > 0,
    };
  }, [effectivePedal, roadSurface, effectiveAbsSystem, handbrake]);

  const wheelKinematicsRef = useRef({
    targetFront: sim.frontTargetDegPerSec,
    targetRear: sim.rearTargetDegPerSec,
    absModulating: sim.absModulating,
  });
  wheelKinematicsRef.current = {
    targetFront: sim.frontTargetDegPerSec,
    targetRear: sim.rearTargetDegPerSec,
    absModulating: sim.absModulating,
  };

  useEffect(() => {
    let rafId = 0;
    let angleFront = 0;
    let angleRear = 0;
    let velFront = wheelKinematicsRef.current.targetFront;
    let velRear = wheelKinematicsRef.current.targetRear;
    let lastTime = performance.now();

    const step = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;

      const { targetFront, targetRear, absModulating } = wheelKinematicsRef.current;
      const dampFront = targetFront < velFront ? 9.5 : 5.0;
      const dampRear = targetRear < velRear ? 9.5 : 5.0;

      velFront += (targetFront - velFront) * (1 - Math.exp(-dampFront * dt));
      velRear += (targetRear - velRear) * (1 - Math.exp(-dampRear * dt));

      if (targetFront === 0 && velFront < 2) velFront = 0;
      if (targetRear === 0 && velRear < 2) velRear = 0;

      // Visible ABS valve release-hold cadence while rotating slowly
      const pulse = absModulating ? 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(now * 0.048)) : 1;

      angleFront = (angleFront + velFront * pulse * dt) % 360;
      angleRear = (angleRear + velRear * pulse * dt) % 360;

      const rotF = `rotate(${angleFront.toFixed(1)})`;
      const rotR = `rotate(${angleRear.toFixed(1)})`;
      frontWheelSpokesRef.current?.setAttribute('transform', rotF);
      frontDiscRotorRef.current?.setAttribute('transform', rotF);
      rearWheelSpokesRef.current?.setAttribute('transform', rotR);
      rearDrumHubRef.current?.setAttribute('transform', rotR);

      rafId = window.requestAnimationFrame(step);
    };

    rafId = window.requestAnimationFrame(step);
    return () => window.cancelAnimationFrame(rafId);
  }, []);

  const selectedInfo =
    BRAKE_PARTS.find((p) => p.num === selectedNum) || BRAKE_PARTS[0];

  const fluidColor =
    sim.rawPressureBar >= 75
      ? '#ef4444'
      : sim.rawPressureBar >= 30
      ? '#f59e0b'
      : '#38bdf8';

  const statusMeta = sim.absModulating
    ? {
        label: 'ABS Modulando · Ruedas sin bloqueo y con dirección',
        tone: 'sky' as const,
      }
    : sim.wheelsLocked
    ? {
        label: 'Ruedas bloqueadas (Sin ABS) · Derrape y pérdida direccional',
        tone: 'red' as const,
      }
    : effectivePedal > 0
    ? {
        label: effectiveAbsSystem
          ? 'Frenada progresiva asistida por ABS (en espera)'
          : 'Frenada hidráulica convencional (Sin ABS)',
        tone: 'emerald' as const,
      }
    : {
        label: handbrake
          ? 'Vehículo detenido · Freno de estacionamiento aplicado'
          : 'Reposo hidráulico (0 bar)',
        tone: 'slate' as const,
      };

  return (
    <div className="space-y-4">
      {/* Control Strip */}
      <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="font-display font-semibold text-sm text-slate-900 dark:text-slate-100 flex items-center gap-2">
              <Disc className="w-4 h-4 text-red-600 dark:text-red-400" />
              <span>Sistema de frenos hidráulicos · Comparativa Sin ABS vs Con ABS</span>
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Cambia entre freno convencional y sistema antibloqueo ABS, presiona el pedal y observa el movimiento del líquido DOT 4 en líneas, mordaza y tambor.
            </p>
          </div>

          {/* System Mode Switcher: Sin ABS vs Con ABS */}
          <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
            <button
              type="button"
              onClick={() => {
                setHasAbs(false);
                if (selectedNum === 6 || selectedNum === 12) setSelectedNum(5);
              }}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                !effectiveAbsSystem
                  ? 'bg-amber-600 text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <ShieldAlert className="w-3.5 h-3.5" />
              <span>Sin ABS (Convencional)</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setHasAbs(true);
                if (selectedNum === 5) setSelectedNum(6);
              }}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                effectiveAbsSystem
                  ? 'bg-sky-600 text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>Con ABS (Antibloqueo)</span>
            </button>
          </div>
        </div>

        {/* Sliders & Road Controls */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2 border-t border-slate-200 dark:border-slate-800 items-center">
          <label className="space-y-1 text-xs">
            <div className="flex items-center justify-between">
              <span className="font-medium text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                <Gauge className="w-3.5 h-3.5 text-red-500" />
                Presión pedal de freno
              </span>
              <span className="font-mono font-bold tabular-nums text-slate-900 dark:text-slate-100">
                {effectivePedal}% ({sim.rawPressureBar} bar)
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={100}
              step={1}
              value={effectivePedal}
              onChange={(e) => setPedalPct(Number(e.target.value))}
              className="w-full accent-red-600"
            />
          </label>

          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setPedalPct(0)}
              className="px-2.5 py-1.5 rounded-lg text-[11px] font-medium border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 cursor-pointer"
            >
              Reposo (0%)
            </button>
            <button
              type="button"
              onClick={() => setPedalPct(40)}
              className="px-2.5 py-1.5 rounded-lg text-[11px] font-medium border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 cursor-pointer"
            >
              Frenada suave (40%)
            </button>
            <button
              type="button"
              onClick={() => setPedalPct(92)}
              className="px-2.5 py-1.5 rounded-lg text-[11px] font-semibold border border-red-300 dark:border-red-800 bg-red-50 dark:bg-red-950/40 text-red-700 dark:text-red-300 cursor-pointer"
            >
              Emergencia (92%)
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2 justify-start md:justify-end">
            <button
              type="button"
              onClick={() => setRoadSurface((r) => (r === 'dry' ? 'wet' : 'dry'))}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[11px] font-semibold border cursor-pointer ${
                roadSurface === 'wet'
                  ? 'border-sky-300 dark:border-sky-800 bg-sky-50 dark:bg-sky-950/50 text-sky-700 dark:text-sky-300'
                  : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200'
              }`}
            >
              <Droplets className="w-3.5 h-3.5" />
              <span>{roadSurface === 'wet' ? 'Calzada mojada (μ=0.28)' : 'Asfalto seco (μ=0.85)'}</span>
            </button>

            <button
              type="button"
              onClick={() => setHandbrake((h) => !h)}
              className={`px-2.5 py-1.5 rounded-lg text-[11px] font-semibold border cursor-pointer ${
                handbrake
                  ? 'border-red-500 bg-red-600 text-white'
                  : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-700 dark:text-slate-300'
              }`}
            >
              {handbrake ? 'Freno mano: ON (P)' : 'Freno mano: OFF'}
            </button>
          </div>
        </div>

        {/* Status Banner */}
        <div
          className={`rounded-lg px-3 py-2 text-xs font-semibold border flex flex-wrap items-center justify-between gap-2 ${
            statusMeta.tone === 'red'
              ? 'border-red-300 dark:border-red-800 bg-red-50 dark:bg-red-950/50 text-red-700 dark:text-red-300'
              : statusMeta.tone === 'sky'
              ? 'border-sky-300 dark:border-sky-800 bg-sky-50 dark:bg-sky-950/50 text-sky-700 dark:text-sky-300'
              : statusMeta.tone === 'emerald'
              ? 'border-emerald-300 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300'
              : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-slate-600 dark:text-slate-300'
          }`}
        >
          <span className="flex items-center gap-1.5">
            {statusMeta.tone === 'red' ? (
              <AlertTriangle className="w-4 h-4 shrink-0" />
            ) : (
              <CheckCircle2 className="w-4 h-4 shrink-0" />
            )}
            <span>{statusMeta.label}</span>
          </span>
          <span className="font-mono text-[11px]">
            {effectiveAbsSystem
              ? 'Arquitectura: 4 canales ABS + Sensores WSS'
              : 'Arquitectura: Circuito directo + Válvula repartidora'}
          </span>
        </div>
      </section>

      {/* Main Split: Hydraulic Visual Diagram + Telemetry & Component Inspector */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        <section className="lg:col-span-8 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-200 dark:border-slate-800 text-xs">
            <div className="flex flex-wrap items-center gap-4">
              <span className="inline-flex items-center gap-1.5 font-medium text-slate-700 dark:text-slate-300">
                <span className="w-3 h-1.5 rounded bg-amber-500" />
                Presión media / Reposo
              </span>
              <span className="inline-flex items-center gap-1.5 font-medium text-slate-700 dark:text-slate-300">
                <span className="w-3 h-1.5 rounded bg-red-500" />
                Alta presión hidráulica DOT 4
              </span>
              {effectiveAbsSystem && (
                <span className="inline-flex items-center gap-1.5 font-medium text-slate-700 dark:text-slate-300">
                  <span className="w-3 h-1.5 rounded bg-sky-500" />
                  Retorno / señal sensores WSS
                </span>
              )}
            </div>
            <span className="font-mono text-[11px] text-slate-500 dark:text-slate-400">
              Haz clic en cualquier pieza (1–12)
            </span>
          </div>

          <div className="w-full overflow-x-auto">
            <svg viewBox="0 0 940 540" className="w-full min-w-[700px] h-auto select-none">
              <defs>
                <marker id="brk-arrow-red" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse">
                  <path d="M 0 1 L 10 5 L 0 9 z" fill="#ef4444" />
                </marker>
                <marker id="brk-arrow-amber" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse">
                  <path d="M 0 1 L 10 5 L 0 9 z" fill="#f59e0b" />
                </marker>
                <marker id="brk-arrow-sky" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse">
                  <path d="M 0 1 L 10 5 L 0 9 z" fill="#0ea5e9" />
                </marker>
              </defs>

              <rect x="0" y="0" width="940" height="540" rx="12" className="fill-slate-50 dark:fill-slate-950" />

              {/* Subtle Car Chassis Silhouette */}
              <path
                d="M 70 235 Q 90 175 185 162 L 295 100 L 635 95 L 775 152 Q 860 168 872 225 L 872 272 L 70 272 Z"
                fill="#fef3c7"
                fillOpacity="0.16"
                stroke="#94a3b8"
                strokeOpacity="0.35"
                strokeWidth="2"
              />

              {/* HYDRAULIC LINES CASINGS */}
              {/* Master Cylinder -> Proportioning Valve or ABS Modulator */}
              <path d="M 412 178 L 490 178" fill="none" stroke="#334155" strokeWidth="11" strokeLinecap="round" />
              {/* Front Brake Line (Left/Front Disc) */}
              <path
                d="M 525 198 L 525 228 L 222 228 L 195 256"
                fill="none"
                stroke="#334155"
                strokeWidth="10"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              {/* Front Right Branch */}
              <path
                d="M 380 228 L 380 256"
                fill="none"
                stroke="#334155"
                strokeWidth="9"
                strokeLinecap="round"
              />
              {/* Rear Brake Line (To Rear Drums) */}
              <path
                d="M 555 198 L 555 228 L 760 228 L 760 256"
                fill="none"
                stroke="#334155"
                strokeWidth="10"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              {/* Parking Brake Mechanical Cable (Chicote) */}
              <path
                d="M 605 248 L 668 248 L 724 270"
                fill="none"
                stroke={handbrake ? '#ef4444' : '#64748b'}
                strokeWidth="4"
                strokeDasharray="6 3"
              />

              {/* ANIMATED HYDRAULIC FLUID FLOW (DOT 4) */}
              {sim.fluidFlowActive && (
                <>
                  <path
                    d="M 412 178 L 490 178"
                    fill="none"
                    stroke={fluidColor}
                    strokeWidth="6"
                    strokeDasharray="10 8"
                    markerEnd={sim.rawPressureBar >= 75 ? 'url(#brk-arrow-red)' : 'url(#brk-arrow-amber)'}
                    style={{ animation: `flow-dash ${sim.flowDuration} linear infinite` }}
                  />
                  <path
                    d="M 525 198 L 525 228 L 222 228 L 195 256"
                    fill="none"
                    stroke={sim.absModulating ? '#0ea5e9' : fluidColor}
                    strokeWidth="5.5"
                    strokeDasharray={sim.absModulating ? '6 10' : '12 8'}
                    markerEnd={sim.absModulating ? 'url(#brk-arrow-sky)' : 'url(#brk-arrow-red)'}
                    style={{ animation: `flow-dash ${sim.absModulating ? '0.32s' : sim.flowDuration} linear infinite` }}
                  />
                  <path
                    d="M 555 198 L 555 228 L 760 228 L 760 256"
                    fill="none"
                    stroke={sim.absModulating ? '#0ea5e9' : fluidColor}
                    strokeWidth="5.5"
                    strokeDasharray={sim.absModulating ? '6 10' : '12 8'}
                    markerEnd={sim.absModulating ? 'url(#brk-arrow-sky)' : 'url(#brk-arrow-red)'}
                    style={{ animation: `flow-dash ${sim.absModulating ? '0.32s' : sim.flowDuration} linear infinite` }}
                  />
                  {/* ABS Return Pump Loop back to Master Cylinder Reservoir */}
                  {sim.absModulating && (
                    <path
                      d="M 518 148 C 480 118, 410 118, 378 144"
                      fill="none"
                      stroke="#38bdf8"
                      strokeWidth="4.5"
                      strokeDasharray="7 7"
                      markerEnd="url(#brk-arrow-sky)"
                      style={{ animation: 'flow-dash 0.4s linear infinite' }}
                    />
                  )}
                </>
              )}

              {/* ABS WHEEL SPEED SENSOR WIRING (Only in Con ABS mode) */}
              {effectiveAbsSystem && (
                <>
                  <path
                    d="M 195 292 L 195 316 L 525 316 L 525 204"
                    fill="none"
                    stroke="#0ea5e9"
                    strokeWidth="2.5"
                    strokeDasharray="4 4"
                    strokeOpacity="0.8"
                  />
                  <path
                    d="M 760 292 L 760 316 L 545 316 L 545 204"
                    fill="none"
                    stroke="#0ea5e9"
                    strokeWidth="2.5"
                    strokeDasharray="4 4"
                    strokeOpacity="0.8"
                  />
                </>
              )}

              {/* 1. BRAKE PEDAL */}
              <g onClick={() => setSelectedNum(1)} className="cursor-pointer">
                <g transform={`rotate(${(effectivePedal / 100) * -22} 288 168)`}>
                  <rect x="282" y="168" width="12" height="58" rx="4" fill="#475569" stroke="#1e293b" strokeWidth="1.5" />
                  <rect x="272" y="218" width="28" height="12" rx="3" fill="#0f172a" />
                </g>
                <line
                  x1={290 + (effectivePedal / 100) * 14}
                  y1="178"
                  x2="328"
                  y2="178"
                  stroke="#94a3b8"
                  strokeWidth="6"
                />
                <text x="274" y="246" textAnchor="middle" fontSize="10" fontWeight="700" className="fill-slate-800 dark:fill-slate-200">
                  Pedal
                </text>
                <circle cx="268" cy="198" r="10" fill="#0284c7" />
                <text x="268" y="202" textAnchor="middle" fontSize="10" fontWeight="700" fill="#fff">1</text>
              </g>

              {/* 2. VACUUM BOOSTER */}
              <g onClick={() => setSelectedNum(2)} className="cursor-pointer">
                <ellipse
                  cx="338"
                  cy="178"
                  rx="24"
                  ry="32"
                  fill={selectedNum === 2 ? '#bae6fd' : '#334155'}
                  stroke={selectedNum === 2 ? '#0284c7' : '#0f172a'}
                  strokeWidth="2"
                />
                <text x="338" y="138" textAnchor="middle" fontSize="10" fontWeight="700" className="fill-slate-800 dark:fill-slate-200">
                  Booster
                </text>
                <circle cx="318" cy="148" r="10" fill="#0284c7" />
                <text x="318" y="152" textAnchor="middle" fontSize="10" fontWeight="700" fill="#fff">2</text>
              </g>

              {/* 3. RESERVOIR & 4. MASTER CYLINDER */}
              <g onClick={() => setSelectedNum(3)} className="cursor-pointer">
                <rect x="366" y="130" width="44" height="30" rx="5" fill="#f8fafc" stroke={selectedNum === 3 ? '#0284c7' : '#64748b'} strokeWidth="2" />
                <rect x="370" y="144" width="36" height="13" rx="3" fill="#f59e0b" fillOpacity="0.85" />
                <text x="388" y="123" textAnchor="middle" fontSize="9.5" fontWeight="700" className="fill-slate-800 dark:fill-slate-200">
                  Depósito DOT 4
                </text>
                <circle cx="412" cy="132" r="10" fill="#0284c7" />
                <text x="412" y="136" textAnchor="middle" fontSize="10" fontWeight="700" fill="#fff">3</text>
              </g>

              <g onClick={() => setSelectedNum(4)} className="cursor-pointer">
                <rect
                  x="362"
                  y="164"
                  width="54"
                  height="28"
                  rx="5"
                  fill={selectedNum === 4 ? '#e0f2fe' : '#cbd5e1'}
                  stroke={selectedNum === 4 ? '#0284c7' : '#475569'}
                  strokeWidth="2"
                />
                {/* Moving internal primary/secondary pistons */}
                <rect x={368 + (effectivePedal / 100) * 10} y="170" width="12" height="16" rx="2" fill="#dc2626" />
                <rect x={388 + (effectivePedal / 100) * 10} y="170" width="12" height="16" rx="2" fill="#f59e0b" />
                <text x="389" y="206" textAnchor="middle" fontSize="9.5" fontWeight="700" className="fill-slate-800 dark:fill-slate-200">
                  Cil. Maestro
                </text>
                <circle cx="364" cy="196" r="10" fill="#0284c7" />
                <text x="364" y="200" textAnchor="middle" fontSize="10" fontWeight="700" fill="#fff">4</text>
              </g>

              {/* 5. PROPORTIONING VALVE (SIN ABS) OR 6. ABS MODULATOR + ECU (CON ABS) */}
              {effectiveAbsSystem ? (
                <g onClick={() => setSelectedNum(6)} className="cursor-pointer">
                  <rect
                    x="490"
                    y="142"
                    width="96"
                    height="62"
                    rx="9"
                    fill={sim.absModulating ? '#0c4a6e' : '#1e293b'}
                    stroke={selectedNum === 6 || sim.absModulating ? '#38bdf8' : '#475569'}
                    strokeWidth={sim.absModulating ? 3 : 2}
                  />
                  {/* Solenoid valves 4x */}
                  {[504, 524, 544, 564].map((vx, i) => (
                    <rect
                      key={i}
                      x={vx}
                      y="152"
                      width="12"
                      height="18"
                      rx="2"
                      fill={sim.absModulating ? (i % 2 === 0 ? '#38bdf8' : '#f59e0b') : '#94a3b8'}
                    />
                  ))}
                  <text x="538" y="184" textAnchor="middle" fontSize="10" fontWeight="700" fill="#f8fafc">
                    MODULADOR ABS
                  </text>
                  <text x="538" y="196" textAnchor="middle" fontSize="8.5" fontFamily="monospace" fill={sim.absModulating ? '#38bdf8' : '#94a3b8'}>
                    {sim.absModulating ? 'CICLANDO 15 Hz' : 'ECU ACTIVA'}
                  </text>
                  <circle cx="586" cy="142" r="10" fill="#0284c7" />
                  <text x="586" y="146" textAnchor="middle" fontSize="10" fontWeight="700" fill="#fff">6</text>
                </g>
              ) : (
                <g onClick={() => setSelectedNum(5)} className="cursor-pointer">
                  <rect
                    x="492"
                    y="156"
                    width="82"
                    height="44"
                    rx="8"
                    fill={selectedNum === 5 ? '#fef3c7' : '#e2e8f0'}
                    stroke={selectedNum === 5 ? '#d97706' : '#475569'}
                    strokeWidth="2"
                  />
                  <text x="533" y="176" textAnchor="middle" fontSize="9.5" fontWeight="700" fill="#0f172a">
                    Válvula
                  </text>
                  <text x="533" y="189" textAnchor="middle" fontSize="9.5" fontWeight="700" fill="#0f172a">
                    Repartidora
                  </text>
                  <circle cx="574" cy="156" r="10" fill="#d97706" />
                  <text x="574" y="160" textAnchor="middle" fontSize="10" fontWeight="700" fill="#fff">5</text>
                </g>
              )}

              {/* 11. HANDBRAKE LEVER */}
              <g onClick={() => setSelectedNum(11)} className="cursor-pointer">
                <rect x="578" y="242" width="44" height="12" rx="4" fill="#334155" />
                <line
                  x1="598"
                  y1="248"
                  x2={handbrake ? 574 : 562}
                  y2={handbrake ? 222 : 244}
                  stroke={handbrake ? '#ef4444' : '#0f172a'}
                  strokeWidth="6"
                  strokeLinecap="round"
                />
                <text x="605" y="268" textAnchor="middle" fontSize="9" fontWeight="700" className="fill-slate-700 dark:fill-slate-300">
                  Freno mano
                </text>
                <circle cx="624" cy="248" r="10" fill="#0284c7" />
                <text x="624" y="252" textAnchor="middle" fontSize="10" fontWeight="700" fill="#fff">11</text>
              </g>

              {/* FRONT & REAR WHEELS ON CAR */}
              {[
                { cx: 195, cy: 274, label: 'Delantero · Disco', skid: sim.wheelsLocked },
                { cx: 760, cy: 274, label: 'Trasero · Tambor', skid: sim.wheelsLocked || handbrake },
              ].map((w, idx) => (
                <g key={idx}>
                  <circle
                    cx={w.cx}
                    cy={w.cy}
                    r="38"
                    fill="#1e293b"
                    stroke={w.skid ? '#ef4444' : sim.absModulating ? '#38bdf8' : '#475569'}
                    strokeWidth="3"
                  />
                  <g transform={`translate(${w.cx},${w.cy})`}>
                    <g ref={idx === 0 ? frontWheelSpokesRef : rearWheelSpokesRef}>
                      <circle cx="0" cy="0" r="22" fill="#cbd5e1" />
                      {[0, 72, 144, 216, 288].map((deg) => (
                        <line
                          key={deg}
                          transform={`rotate(${deg})`}
                          x1="0"
                          y1="0"
                          x2="0"
                          y2="-20"
                          stroke="#334155"
                          strokeWidth="3"
                        />
                      ))}
                    </g>
                  </g>
                  {/* WSS Tone Ring Sensor Badge */}
                  {effectiveAbsSystem && (
                    <g onClick={() => setSelectedNum(12)} className="cursor-pointer">
                      <rect x={w.cx - 18} y={w.cy + 26} width="36" height="14" rx="3" fill="#0284c7" />
                      <text x={w.cx} y={w.cy + 36} textAnchor="middle" fontSize="8" fontWeight="700" fill="#fff">
                        WSS
                      </text>
                    </g>
                  )}
                  {w.skid && (
                    <text x={w.cx} y={w.cy - 44} textAnchor="middle" fontSize="9.5" fontWeight="700" fill="#ef4444">
                      {handbrake && idx === 1 ? 'TRABADA (P)' : 'BLOQUEADA'}
                    </text>
                  )}
                </g>
              ))}

              {/* Component 7 Callout on Lines */}
              <g onClick={() => setSelectedNum(7)} className="cursor-pointer">
                <circle cx="452" cy="228" r="10" fill="#0284c7" />
                <text x="452" y="232" textAnchor="middle" fontSize="10" fontWeight="700" fill="#fff">7</text>
                <text x="452" y="248" textAnchor="middle" fontSize="9" fontWeight="700" className="fill-slate-700 dark:fill-slate-300">
                  Líneas DOT 4
                </text>
              </g>

              {/* MAGNIFIED INSET A: FRONT DISC & CALIPER (Bottom Left) */}
              <g onClick={() => setSelectedNum(8)} className="cursor-pointer">
                <rect x="34" y="334" width="388" height="186" rx="14" fill="#ffffff" fillOpacity="0.92" className="dark:fill-slate-900" stroke="#94a3b8" strokeWidth="1.5" />
                <text x="50" y="356" fontSize="11" fontWeight="700" className="fill-slate-800 dark:fill-slate-100">
                  Detalle freno delantero · Disco y mordaza ({sim.frontPressureBar} bar)
                </text>

                {/* Ventilated Disc Rotor */}
                <g transform="translate(155,435)">
                  <g ref={frontDiscRotorRef}>
                    <circle cx="0" cy="0" r="62" fill="#cbd5e1" stroke="#475569" strokeWidth="2.5" />
                    <circle cx="0" cy="0" r="30" fill="#64748b" />
                    {[0, 72, 144, 216, 288].map((deg) => (
                      <circle
                        key={deg}
                        transform={`rotate(${deg})`}
                        cx="0"
                        cy="-18"
                        r="4"
                        fill="#e2e8f0"
                      />
                    ))}
                  </g>
                </g>

                {/* Caliper Housing + Animated Clamping Pads */}
                <path
                  d="M 185 385 L 245 385 Q 258 385 258 400 L 258 468 Q 258 482 245 482 L 185 482 Z"
                  fill="#b45309"
                  stroke="#78350f"
                  strokeWidth="2"
                />
                {/* Inner/Outer Brake Pads moving toward disc center */}
                <rect
                  x={198 - sim.caliperClampMm * 0.6}
                  y="398"
                  width="12"
                  height="70"
                  rx="2"
                  fill="#dc2626"
                />
                {/* Hydraulic Piston pushing pad */}
                <rect
                  x={216 - sim.caliperClampMm * 0.6}
                  y="416"
                  width="24"
                  height="34"
                  rx="3"
                  fill={fluidColor}
                  stroke="#0f172a"
                  strokeWidth="1.5"
                />
                {/* Bleeder screw (Purgador) */}
                <rect x="230" y="372" width="12" height="14" rx="2" fill="#e2e8f0" stroke="#334155" />

                <text x="276" y="404" fontSize="9.5" fontWeight="600" className="fill-slate-700 dark:fill-slate-300">
                  · Mordaza (Cáliper)
                </text>
                <text x="276" y="424" fontSize="9.5" fontWeight="600" className="fill-slate-700 dark:fill-slate-300">
                  · Pastillas ({sim.caliperClampMm} mm)
                </text>
                <text x="276" y="444" fontSize="9.5" fontWeight="600" className="fill-slate-700 dark:fill-slate-300">
                  · Pistón hidráulico
                </text>
                <text x="276" y="464" fontSize="9.5" fontWeight="600" className="fill-slate-700 dark:fill-slate-300">
                  · Purgador y birlos
                </text>

                <circle cx="48" cy="348" r="10" fill="#0284c7" />
                <text x="48" y="352" textAnchor="middle" fontSize="10" fontWeight="700" fill="#fff">8</text>
                <g onClick={(e) => { e.stopPropagation(); setSelectedNum(9); }}>
                  <circle cx="248" cy="378" r="10" fill="#0284c7" />
                  <text x="248" y="382" textAnchor="middle" fontSize="10" fontWeight="700" fill="#fff">9</text>
                </g>
              </g>

              {/* MAGNIFIED INSET B: REAR DRUM & WHEEL CYLINDER (Bottom Right) */}
              <g onClick={() => setSelectedNum(10)} className="cursor-pointer">
                <rect x="518" y="334" width="388" height="186" rx="14" fill="#ffffff" fillOpacity="0.92" className="dark:fill-slate-900" stroke="#94a3b8" strokeWidth="1.5" />
                <text x="534" y="356" fontSize="11" fontWeight="700" className="fill-slate-800 dark:fill-slate-100">
                  Detalle freno trasero · Tambor y cilindro ({sim.rearPressureBar} bar)
                </text>

                {/* Backing Plate + Outer Drum Ring */}
                <circle cx="635" cy="436" r="64" fill="#e2e8f0" stroke="#475569" strokeWidth="4" />
                <circle cx="635" cy="436" r="56" fill="#334155" />

                {/* Wheel Cylinder at Top */}
                <rect x="613" y="388" width="44" height="16" rx="4" fill="#94a3b8" stroke="#0f172a" strokeWidth="1.5" />
                <rect x={604 - sim.shoeExpandMm} y="391" width="12" height="10" rx="2" fill={fluidColor} />
                <rect x={654 + sim.shoeExpandMm} y="391" width="12" height="10" rx="2" fill={fluidColor} />

                {/* Left & Right Brake Shoes expanding outward */}
                <path
                  transform={`translate(${-sim.shoeExpandMm}, 0)`}
                  d="M 610 398 A 42 42 0 0 0 610 474 L 619 468 A 32 32 0 0 1 619 404 Z"
                  fill="#ef4444"
                  stroke="#fee2e2"
                  strokeWidth="1.5"
                />
                <path
                  transform={`translate(${sim.shoeExpandMm}, 0)`}
                  d="M 660 398 A 42 42 0 0 1 660 474 L 651 468 A 32 32 0 0 0 651 404 Z"
                  fill="#22c55e"
                  stroke="#dcfce7"
                  strokeWidth="1.5"
                />
                {/* Return Springs + Star Adjuster */}
                <line x1="612" y1="420" x2="658" y2="420" stroke="#cbd5e1" strokeWidth="3" strokeDasharray="3 2" />
                <rect x="622" y="468" width="26" height="8" rx="2" fill="#eab308" />

                {/* Rotating Axle Hub Center inside Drum */}
                <g transform="translate(635,436)">
                  <g ref={rearDrumHubRef}>
                    <circle cx="0" cy="0" r="14" fill="#94a3b8" stroke="#1e293b" strokeWidth="1.5" />
                    {[0, 90, 180, 270].map((deg) => (
                      <circle
                        key={deg}
                        transform={`rotate(${deg})`}
                        cx="0"
                        cy="-8"
                        r="2.2"
                        fill="#0f172a"
                      />
                    ))}
                  </g>
                </g>

                <text x="720" y="404" fontSize="9.5" fontWeight="600" className="fill-slate-700 dark:fill-slate-300">
                  · Cilindro de rueda
                </text>
                <text x="720" y="424" fontSize="9.5" fontWeight="600" className="fill-slate-700 dark:fill-slate-300">
                  · Zapatas / Balatas
                </text>
                <text x="720" y="444" fontSize="9.5" fontWeight="600" className="fill-slate-700 dark:fill-slate-300">
                  · Resortes de retorno
                </text>
                <text x="720" y="464" fontSize="9.5" fontWeight="600" className="fill-slate-700 dark:fill-slate-300">
                  · Ajustador y ancla
                </text>

                <circle cx="532" cy="348" r="10" fill="#0284c7" />
                <text x="532" y="352" textAnchor="middle" fontSize="10" fontWeight="700" fill="#fff">10</text>
              </g>
            </svg>
          </div>
        </section>

        {/* Right Telemetry + 12-Part Guide */}
        <aside className="lg:col-span-4 space-y-4">
          <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-2.5">
            <h4 className="font-display font-semibold text-sm text-slate-900 dark:text-slate-100 flex items-center gap-2">
              <Sliders className="w-4 h-4 text-sky-600 dark:text-sky-400" />
              <span>Telemetría hidráulica y dinámica</span>
            </h4>
            <div className="divide-y divide-slate-200 dark:divide-slate-800 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-xs">
              <div className="px-3 py-2 flex items-center justify-between">
                <span className="text-slate-600 dark:text-slate-400">Presión eje delantero</span>
                <span className="font-mono font-bold tabular-nums text-red-600 dark:text-red-400">
                  {sim.frontPressureBar} bar
                </span>
              </div>
              <div className="px-3 py-2 flex items-center justify-between">
                <span className="text-slate-600 dark:text-slate-400">Presión eje trasero</span>
                <span className="font-mono font-bold tabular-nums text-amber-600 dark:text-amber-400">
                  {sim.rearPressureBar} bar
                </span>
              </div>
              <div className="px-3 py-2 flex items-center justify-between">
                <span className="text-slate-600 dark:text-slate-400">Regulación ABS</span>
                <span
                  className={`font-mono font-bold ${
                    sim.absModulating
                      ? 'text-sky-600 dark:text-sky-400'
                      : effectiveAbsSystem
                      ? 'text-emerald-600 dark:text-emerald-400'
                      : 'text-slate-500'
                  }`}
                >
                  {sim.absModulating
                    ? 'MODULANDO (15 ciclos/s)'
                    : effectiveAbsSystem
                    ? 'EN ESPERA'
                    : 'NO EQUIPADO'}
                </span>
              </div>
              <div className="px-3 py-2 flex items-center justify-between">
                <span className="text-slate-600 dark:text-slate-400">Distancia estimada (60 km/h)</span>
                <span className="font-mono font-bold tabular-nums">
                  {sim.stoppingDistM > 0 ? `${sim.stoppingDistM} m` : 'Sin frenado'}
                </span>
              </div>
              <div className="px-3 py-2 flex items-center justify-between">
                <span className="text-slate-600 dark:text-slate-400">Velocidad angular ruedas</span>
                <span
                  className={`font-mono font-bold tabular-nums ${
                    sim.wheelsLocked || handbrake
                      ? 'text-red-600 dark:text-red-400'
                      : sim.absModulating
                      ? 'text-sky-600 dark:text-sky-400'
                      : effectivePedal > 0
                      ? 'text-amber-600 dark:text-amber-400'
                      : 'text-emerald-600 dark:text-emerald-400'
                  }`}
                >
                  {sim.wheelsLocked || handbrake
                    ? '0 km/h (Bloqueadas)'
                    : sim.absModulating
                    ? `${sim.frontSpeedKmh} km/h (Pulsando ABS)`
                    : `${sim.frontSpeedKmh} km/h (${Math.round((sim.frontTargetDegPerSec / 420) * 100)}%)`}
                </span>
              </div>
              <div className="px-3 py-2 flex items-center justify-between">
                <span className="text-slate-600 dark:text-slate-400">Control direccional</span>
                <span
                  className={`font-mono font-bold ${
                    sim.wheelsLocked ? 'text-red-600 dark:text-red-400' : 'text-emerald-600 dark:text-emerald-400'
                  }`}
                >
                  {sim.wheelsLocked ? 'PERDIDO (DERRAPE)' : 'ESTABLE'}
                </span>
              </div>
            </div>
          </section>

          <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-3">
            <div className="grid grid-cols-3 gap-1.5">
              {BRAKE_PARTS.map((item) => (
                <button
                  key={item.num}
                  type="button"
                  onClick={() => setSelectedNum(item.num)}
                  className={`px-2 py-1.5 rounded-lg text-[11px] font-medium border text-left truncate cursor-pointer transition-colors ${
                    selectedNum === item.num
                      ? 'bg-sky-600 border-sky-600 text-white'
                      : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-slate-700 dark:text-slate-300 hover:border-sky-400'
                  }`}
                >
                  {item.num}. {item.name.split(' ')[0]}
                </button>
              ))}
            </div>

            <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-3 space-y-2 text-xs">
              <div className="flex items-center justify-between gap-2">
                <span className="font-display font-semibold text-slate-900 dark:text-slate-100">
                  {selectedInfo.num}. {selectedInfo.name}
                </span>
                <span className="text-[10px] font-mono text-sky-700 dark:text-sky-400 shrink-0">
                  {selectedInfo.system}
                </span>
              </div>
              <p className="text-slate-600 dark:text-slate-300 leading-relaxed">
                {selectedInfo.role}
              </p>
              <div className="pt-1.5 border-t border-slate-200 dark:border-slate-800 space-y-1">
                <div className="text-[11px] font-medium text-red-700 dark:text-red-400">
                  Falla: {selectedInfo.faultImpact}
                </div>
                <div className="text-[11px] font-medium text-emerald-700 dark:text-emerald-400">
                  Revisión: {selectedInfo.check}
                </div>
              </div>
            </div>
          </section>
        </aside>
      </div>
    </div>
  );
}
