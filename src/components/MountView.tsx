import React, { useMemo, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  Car,
  CheckCircle2,
  Eye,
  EyeOff,
  Flame,
  Play,
  ShieldAlert,
  Square,
  Zap,
} from 'lucide-react';
import { AUTO_CATALOG, MODULE_CONFIGS } from '../data/catalog';
import { computeMountLayout, getPartPins, getPartRef } from '../engine/circuitSolver';
import {
  AutomotiveModule,
  BoardPart,
  SimulationNet,
  WireRecord,
} from '../types/automotive';

interface MountViewProps {
  parts: BoardPart[];
  wires: WireRecord[];
  running: boolean;
  sim: SimulationNet | null;
  coils: Record<number, boolean>;
  inputs: Record<number, boolean | string | number>;
  trips: Record<number, string>;
  activeModule: AutomotiveModule;
  onToggleRunning: () => void;
  onToggleControl: (part: BoardPart) => void;
  onSelectControlValue: (part: BoardPart, value: string) => void;
  onMomentary: (part: BoardPart, pressed: boolean) => void;
}

type ZoneFilter = 'all' | 'engine' | 'fusebox' | 'dash' | 'front';

type LampCategory = 'blinker' | 'brake' | 'warning' | 'headlight';
type BlinkerSide = 'left' | 'right' | 'both';

interface ClassifiedLamp {
  part: BoardPart;
  category: LampCategory;
  side: BlinkerSide;
  voltage: number | null;
  on: boolean;
  color: string;
}

function getLampColorHex(colorName: string): string {
  if (colorName === 'Rojo') return '#ef4444';
  if (colorName === 'Verde') return '#22c55e';
  if (colorName === 'Azul') return '#38bdf8';
  return '#f59e0b';
}

function classifyLamps(
  parts: BoardPart[],
  wires: WireRecord[],
  running: boolean,
  sim: SimulationNet | null
): ClassifiedLamp[] {
  const signalParts = new Set(
    parts
      .filter(
        (p) =>
          p.type === 'turnLever' ||
          p.type === 'hazardSwitch' ||
          p.type === 'flasherRelay'
      )
      .map((p) => p.id)
  );
  const partMap = new Map(parts.map((p) => [p.id, p]));

  return parts
    .filter((p) => p.type === 'lamp')
    .map((p) => {
      const role = String(p.params?.role || 'Faro');
      const roleLower = role.toLowerCase();
      const refUpper = getPartRef(p).toUpperCase();
      const colorName = String(p.params?.color || 'Ámbar');

      const connectedWires = wires.filter((w) => w[0] === p.id || w[2] === p.id);
      const wiredToSignal = connectedWires.some(
        (w) => signalParts.has(w[0]) || signalParts.has(w[2])
      );

      let category: LampCategory = 'headlight';
      if (roleLower.includes('testigo') || roleLower.includes('freno mano')) {
        category = 'warning';
      } else if (roleLower.includes('freno') || roleLower.includes('stop')) {
        category = 'brake';
      } else if (roleLower.includes('intermitente') || wiredToSignal) {
        category = 'blinker';
      }

      let side: BlinkerSide = 'both';
      if (category === 'blinker') {
        const hasLeftWire = connectedWires.some((w) => {
          const otherId = w[0] === p.id ? w[2] : w[0];
          const otherPin = w[0] === p.id ? w[3] : w[1];
          const other = partMap.get(otherId);
          return (
            (other?.type === 'turnLever' || other?.type === 'hazardSwitch') &&
            otherPin === 'L'
          );
        });
        const hasRightWire = connectedWires.some((w) => {
          const otherId = w[0] === p.id ? w[2] : w[0];
          const otherPin = w[0] === p.id ? w[3] : w[1];
          const other = partMap.get(otherId);
          return (
            (other?.type === 'turnLever' || other?.type === 'hazardSwitch') &&
            otherPin === 'R'
          );
        });

        if (
          /IZQ|LEFT|_L\b|\bL\b/.test(refUpper) ||
          (hasLeftWire && !hasRightWire)
        ) {
          side = 'left';
        } else if (
          /DER|RIGHT|_R\b|\bR\b/.test(refUpper) ||
          (hasRightWire && !hasLeftWire)
        ) {
          side = 'right';
        }
      }

      const v =
        running && sim && !sim.error ? sim.voltage(p.id, '56', '31') : null;
      const on = v !== null && Math.abs(v) >= 2;

      return {
        part: p,
        category,
        side,
        voltage: v,
        on,
        color: getLampColorHex(colorName),
      };
    });
}

function getZoneForPart(part: BoardPart): Exclude<ZoneFilter, 'all'> {
  if (
    part.type === 'source' ||
    part.type === 'starterSolenoid' ||
    part.type === 'contactor' ||
    part.type === 'motor' ||
    part.type === 'thermostat'
  ) {
    return 'engine';
  }
  if (
    part.type === 'breaker' ||
    part.type === 'flasherRelay' ||
    part.type === 'terminal'
  ) {
    return 'fusebox';
  }
  if (
    part.type === 'switch' ||
    part.type === 'turnLever' ||
    part.type === 'hazardSwitch' ||
    part.type === 'start' ||
    part.type === 'stop' ||
    part.type === 'volt'
  ) {
    return 'dash';
  }
  return 'front';
}

interface PlacementCoord {
  x: number;
  y: number;
  label: string;
}

function getPlanPlacement(
  part: BoardPart,
  indexWithinType: number,
  lampClass?: ClassifiedLamp
): PlacementCoord {
  const ref = getPartRef(part);
  switch (part.type) {
    case 'source':
      return { x: 482, y: 822, label: `${ref} Batería` };
    case 'breaker':
      return { x: 422, y: 806 + (indexWithinType % 2) * 18, label: `${ref} Fusible` };
    case 'flasherRelay':
      return { x: 416, y: 842, label: `${ref} Destellador` };
    case 'terminal':
      return { x: 424, y: 866, label: `${ref} Masa 31` };
    case 'contactor':
      return { x: 444, y: 834 + (indexWithinType % 2) * 20, label: `${ref} Relé` };
    case 'switch':
      return { x: 356, y: 816, label: `${ref} Llave / Mando` };
    case 'turnLever':
      return { x: 344, y: 836, label: `${ref} Palanca` };
    case 'hazardSwitch':
      return { x: 332, y: 885, label: `${ref} Emergencia` };
    case 'start':
      return { x: 326, y: 854, label: `${ref} Pulsador` };
    case 'stop':
      return { x: 312, y: 854, label: `${ref} Corte NC` };
    case 'volt':
      return { x: 374, y: 830, label: `${ref} Voltímetro` };
    case 'thermostat':
      return { x: 204, y: 852, label: `${ref} Termocontacto` };
    case 'starterSolenoid':
      return { x: 186, y: 906, label: `${ref} Solenoide 50` };
    case 'motor': {
      const role = String(part.params?.role || '');
      if (role.includes('arranque')) {
        return { x: 152, y: 906, label: `${ref} Arranque` };
      }
      if (role.includes('ABS')) {
        return { x: 478, y: 932, label: `${ref} Bomba ABS` };
      }
      if (role.includes('Limpia')) {
        return { x: 422, y: 885, label: `${ref} Limpiaparab.` };
      }
      return { x: 534, y: 885, label: `${ref} Electrovent.` };
    }
    case 'lamp': {
      if (lampClass?.category === 'brake') {
        return { x: 46, y: 885, label: `${ref} Luz STOP` };
      }
      if (lampClass?.category === 'warning') {
        return { x: 374, y: 852, label: `${ref} Testigo` };
      }
      if (lampClass?.category === 'blinker') {
        if (lampClass.side === 'left') {
          return { x: 554, y: 798, label: `${ref} Interm. IZQ` };
        }
        if (lampClass.side === 'right') {
          return { x: 554, y: 972, label: `${ref} Interm. DER` };
        }
        return { x: 554, y: 885, label: `${ref} Interm.` };
      }
      return {
        x: 560,
        y: indexWithinType % 2 === 0 ? 816 : 954,
        label: `${ref} Faro`,
      };
    }
    default:
      return {
        x: 458,
        y: 912 + (indexWithinType % 2) * 18,
        label: ref,
      };
  }
}

export function MountView({
  parts,
  wires,
  running,
  sim,
  coils,
  inputs,
  trips,
  activeModule,
  onToggleRunning,
  onToggleControl,
  onSelectControlValue,
  onMomentary,
}: MountViewProps) {
  const [zoneFilter, setZoneFilter] = useState<ZoneFilter>('all');
  const [showGhostLayer, setShowGhostLayer] = useState(true);
  const [hoveredPartId, setHoveredPartId] = useState<number | null>(null);

  const { zones: baseZones } = computeMountLayout(parts);
  const zones = useMemo(
    () =>
      baseZones.map((z) =>
        z.id === 'front'
          ? {
              ...z,
              label: 'Frontal, trasera y frenos',
              subtitle:
                'Faros delanteros, pilotos STOP, intermitentes laterales/traseros y mordazas de freno',
            }
          : z
      ),
    [baseZones]
  );

  const classifiedLamps = useMemo(
    () => classifyLamps(parts, wires, running, sim),
    [parts, wires, running, sim]
  );

  const lampById = useMemo(
    () => new Map(classifiedLamps.map((c) => [c.part.id, c])),
    [classifiedLamps]
  );

  const turnLeverPart = parts.find((p) => p.type === 'turnLever');
  const hazardPart = parts.find((p) => p.type === 'hazardSwitch');
  const switchParts = parts.filter((p) => p.type === 'switch');
  const startParts = parts.filter((p) => p.type === 'start');
  const thermostatPart = parts.find((p) => p.type === 'thermostat');

  const leverPos = turnLeverPart
    ? String(inputs[turnLeverPart.id] ?? turnLeverPart.params?.position ?? 'Neutro')
    : 'Neutro';
  const hazardActive = hazardPart
    ? typeof inputs[hazardPart.id] === 'string'
      ? inputs[hazardPart.id] === 'Encendido'
      : inputs[hazardPart.id] !== undefined
      ? !!inputs[hazardPart.id]
      : hazardPart.params?.position === 'Encendido'
    : false;

  const leftBlinkerOn = classifiedLamps.some(
    (c) => c.category === 'blinker' && c.on && (c.side === 'left' || c.side === 'both')
  );
  const rightBlinkerOn = classifiedLamps.some(
    (c) => c.category === 'blinker' && c.on && (c.side === 'right' || c.side === 'both')
  );
  const brakeLightOn = classifiedLamps.some((c) => c.category === 'brake' && c.on);
  const warningLampOn = classifiedLamps.some((c) => c.category === 'warning' && c.on);
  const activeHeadlight = classifiedLamps.find((c) => c.category === 'headlight' && c.on);

  const motorStates = useMemo(() => {
    return parts
      .filter((p) => p.type === 'motor')
      .map((p) => {
        const v = running && sim && !sim.error ? sim.voltage(p.id, '+', '−') : null;
        const on = v !== null && Math.abs(v) >= 2;
        return {
          part: p,
          role: String(p.params?.role || 'Electroventilador'),
          on,
          voltage: v,
        };
      });
  }, [parts, running, sim]);

  const fanMotorOn = motorStates.some(
    (m) =>
      m.on &&
      (m.role.includes('Electroventilador') || m.role.includes('Bomba de agua'))
  );
  const starterMotorOn = motorStates.some((m) => m.on && m.role.includes('arranque'));
  const absPumpOn = motorStates.some((m) => m.on && m.role.includes('ABS'));
  const wiperMotorOn = motorStates.some((m) => m.on && m.role.includes('Limpia'));

  const hasCoolingSystem =
    activeModule === 'cooling' ||
    parts.some((p) => p.type === 'thermostat') ||
    motorStates.some((m) => m.role.includes('Electroventilador'));
  const hasBrakeSystem =
    activeModule === 'brakes' ||
    classifiedLamps.some((c) => c.category === 'brake') ||
    motorStates.some((m) => m.role.includes('ABS'));
  const hasAbsSystem =
    parts.some((p) => p.type === 'motor' && String(p.params?.role || '').includes('ABS')) ||
    parts.some((p) => p.type === 'lamp' && String(p.params?.role || '').includes('ABS'));
  const hasStarterSystem =
    activeModule === 'starter' ||
    parts.some((p) => p.type === 'starterSolenoid') ||
    motorStates.some((m) => m.role.includes('arranque'));
  const hasBlinkerSystem =
    classifiedLamps.some((c) => c.category === 'blinker') ||
    Boolean(turnLeverPart || hazardPart || parts.some((p) => p.type === 'flasherRelay'));

  const flasherPart = parts.find((p) => p.type === 'flasherRelay');
  const flasherArmed = flasherPart ? !!sim?.flasherArmed?.[flasherPart.id] : false;

  const voltPart = parts.find((p) => p.type === 'volt');
  const voltReading =
    voltPart && running && sim && !sim.error
      ? sim.voltage(voltPart.id, 'V', 'COM')
      : null;

  const placedCoords = useMemo(() => {
    const typeCounts: Record<string, number> = {};
    return parts.map((p) => {
      const idx = typeCounts[p.type] || 0;
      typeCounts[p.type] = idx + 1;
      const coord = getPlanPlacement(p, idx, lampById.get(p.id));
      const zone = getZoneForPart(p);
      return { part: p, zone, ...coord };
    });
  }, [parts, lampById]);

  const isPartActive = (p: BoardPart): boolean => {
    if (!running || !sim || sim.error) return false;
    if (p.type === 'lamp') return !!lampById.get(p.id)?.on;
    if (p.type === 'motor') {
      const v = sim.voltage(p.id, '+', '−');
      return v !== null && Math.abs(v) >= 2;
    }
    if (p.type === 'contactor' || p.type === 'starterSolenoid') {
      return !!coils[p.id];
    }
    if (p.type === 'flasherRelay') {
      return !!sim.flasherArmed?.[p.id];
    }
    if (p.type === 'source') return true;
    if (p.type === 'breaker') {
      const closed =
        inputs[p.id] === undefined
          ? p.params?.position !== 'Abierto'
          : !!inputs[p.id];
      return closed && !trips[p.id];
    }
    if (p.type === 'switch') {
      return inputs[p.id] === undefined
        ? p.params?.position === 'Cerrado'
        : !!inputs[p.id];
    }
    if (p.type === 'turnLever') {
      const pos = String(inputs[p.id] ?? p.params?.position ?? 'Neutro');
      return pos === 'Izquierda' || pos === 'Derecha';
    }
    if (p.type === 'hazardSwitch') {
      return typeof inputs[p.id] === 'string'
        ? inputs[p.id] === 'Encendido'
        : inputs[p.id] !== undefined
        ? !!inputs[p.id]
        : p.params?.position === 'Encendido';
    }
    if (p.type === 'thermostat') {
      return inputs[p.id] !== undefined
        ? !!inputs[p.id]
        : Number(p.params?.sample ?? 80) >= Number(p.params?.setting ?? 95);
    }
    return false;
  };

  const visibleZones = useMemo(
    () => (zoneFilter === 'all' ? zones : zones.filter((z) => z.id === zoneFilter)),
    [zones, zoneFilter]
  );

  const filteredParts = useMemo(
    () =>
      zoneFilter === 'all'
        ? parts
        : parts.filter((p) => getZoneForPart(p) === zoneFilter),
    [parts, zoneFilter]
  );

  const zoneButtons: { id: ZoneFilter; label: string; count: number }[] = [
    { id: 'all', label: 'Todas las zonas', count: parts.length },
    ...zones.map((z) => ({
      id: z.id as ZoneFilter,
      label:
        z.id === 'engine'
          ? 'Vano motor'
          : z.id === 'fusebox'
          ? 'Fusibles y relés'
          : z.id === 'dash'
          ? 'Tablero y cabina'
          : 'Exterior y frenos',
      count: z.items.length,
    })),
  ];

  // Helper to render radiating amber turn signal on vehicle blueprint
  const renderBlinkerGlow = (cx: number, cy: number, r = 9, keyId?: string) => (
    <g key={keyId}>
      <circle cx={cx} cy={cy} r={r * 2.1} fill="#f59e0b" opacity={0.32} />
      <circle cx={cx} cy={cy} r={r * 1.45} fill="#fbbf24" opacity={0.62} />
      <circle
        cx={cx}
        cy={cy}
        r={r}
        fill="#fde047"
        stroke="#ea580c"
        strokeWidth={1.8}
      />
      <g stroke="#f59e0b" strokeWidth={1.8} strokeLinecap="round">
        <line x1={cx - r - 6} y1={cy} x2={cx - r - 2} y2={cy} />
        <line x1={cx + r + 2} y1={cy} x2={cx + r + 6} y2={cy} />
        <line x1={cx} y1={cy - r - 6} x2={cx} y2={cy - r - 2} />
        <line x1={cx} y1={cy + r + 2} x2={cx} y2={cy + r + 6} />
      </g>
    </g>
  );

  // Helper to render brake lamp glow
  const renderBrakeGlow = (cx: number, cy: number, rx = 10, ry = 6, keyId?: string) => (
    <g key={keyId}>
      <ellipse cx={cx} cy={cy} rx={rx * 1.8} ry={ry * 1.8} fill="#ef4444" opacity={0.35} />
      <ellipse
        cx={cx}
        cy={cy}
        rx={rx}
        ry={ry}
        fill="#fca5a5"
        stroke="#dc2626"
        strokeWidth={1.8}
      />
    </g>
  );

  // Helper for wheel brake caliper / ABS sensor markers
  const renderWheelBrake = (
    cx: number,
    cy: number,
    r: number,
    activeBrake: boolean,
    activeAbs: boolean,
    showAbs: boolean,
    keyId: string
  ) => (
    <g key={keyId}>
      {/* 50% translucent rotor / brake assembly footprint */}
      <circle
        cx={cx}
        cy={cy}
        r={r}
        fill={activeBrake ? 'rgba(239, 68, 68, 0.35)' : 'rgba(16, 185, 129, 0.22)'}
        stroke={activeBrake ? '#dc2626' : '#059669'}
        strokeWidth={activeBrake ? 2 : 1.4}
        opacity={activeBrake || activeAbs ? 0.95 : 0.5}
      />
      {/* Caliper arc */}
      <path
        d={`M ${cx + r * 0.45} ${cy - r * 0.72} A ${r} ${r} 0 0 1 ${cx + r * 0.45} ${
          cy + r * 0.72
        }`}
        fill="none"
        stroke={activeBrake ? '#ef4444' : '#0f766e'}
        strokeWidth={activeBrake ? 4 : 2.8}
        strokeLinecap="round"
        opacity={activeBrake ? 1 : 0.55}
      />
      {showAbs && (
        <circle
          cx={cx - r * 0.45}
          cy={cy - r * 0.45}
          r={4.2}
          fill={activeAbs ? '#38bdf8' : '#0284c7'}
          stroke="#ffffff"
          strokeWidth={1.2}
          opacity={activeAbs ? 1 : 0.6}
        />
      )}
    </g>
  );

  return (
    <div className="space-y-5">
      {/* Header + Zone Filter Bar (Direct Vehicle Zones view, no DIN/Panel format) */}
      <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-lg bg-sky-50 dark:bg-sky-950/60 border border-sky-200 dark:border-sky-800 flex items-center justify-center shrink-0">
              <Car className="w-5 h-5 text-sky-600 dark:text-sky-400" />
            </div>
            <div>
              <h2 className="font-display font-semibold text-lg text-slate-900 dark:text-slate-100">
                Zonas del vehículo · Ubicación real de componentes
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Módulo activo: <span className="font-medium text-slate-700 dark:text-slate-200">{MODULE_CONFIGS[activeModule].label}</span> · Plantillas transparentes al 50 % y animación en vivo al simular.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setShowGhostLayer((v) => !v)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-medium transition-colors cursor-pointer ${
                showGhostLayer
                  ? 'border-sky-500 bg-sky-50 dark:bg-sky-950/50 text-sky-700 dark:text-sky-300'
                  : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
              }`}
            >
              {showGhostLayer ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
              <span>Capa 50 % {showGhostLayer ? 'visible' : 'oculta'}</span>
            </button>

            <button
              type="button"
              onClick={onToggleRunning}
              className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg border text-xs font-semibold transition-colors cursor-pointer ${
                running
                  ? 'border-red-600 bg-red-600 hover:bg-red-700 text-white'
                  : 'border-emerald-600 bg-emerald-600 hover:bg-emerald-700 text-white'
              }`}
            >
              {running ? <Square className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
              <span>{running ? 'Detener simulación' : 'Simular en vehículo'}</span>
            </button>
          </div>
        </div>

        {/* Zone Filters */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-200 dark:border-slate-800">
          <div className="flex flex-wrap items-center gap-1.5">
            {zoneButtons.map((btn) => (
              <button
                key={btn.id}
                type="button"
                onClick={() => setZoneFilter(btn.id)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-medium transition-colors cursor-pointer ${
                  zoneFilter === btn.id
                    ? 'border-sky-600 bg-sky-600 text-white'
                    : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700'
                }`}
              >
                <span>{btn.label}</span>
                <span
                  className={`font-mono text-[11px] tabular-nums px-1.5 py-0.5 rounded ${
                    zoneFilter === btn.id
                      ? 'bg-sky-700/80 text-white'
                      : 'bg-slate-200/80 dark:bg-slate-900 text-slate-600 dark:text-slate-400'
                  }`}
                >
                  {btn.count}
                </span>
              </button>
            ))}
          </div>

          <div className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
            {parts.length} componentes · {wires.length} conductores
          </div>
        </div>
      </section>

      {/* Main Vehicle Blueprint + Sticky Live Cockpit Controls */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <div className="lg:col-span-8 space-y-5">
        {/* Standard 5-View Vehicle Blueprint with 50% Zone Overlays & 100% Live Animations */}
        <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="font-display font-semibold text-slate-900 dark:text-slate-100">
              Plano multivista estándar (Frontal · Trasera · Laterales · Planta rayos X)
            </div>
            <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-600 dark:text-slate-300">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-sm bg-sky-500/50 border border-sky-600 inline-block" />
                Vano motor
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-sm bg-purple-500/50 border border-purple-600 inline-block" />
                Fusibles / relés
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-sm bg-amber-500/50 border border-amber-600 inline-block" />
                Tablero / mando
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-sm bg-emerald-500/50 border border-emerald-600 inline-block" />
                Luces y frenos
              </span>
            </div>
          </div>

          <div className="relative w-full max-w-[640px] mx-auto aspect-[591/1020] rounded-xl border border-slate-200 dark:border-slate-700 bg-white overflow-hidden shadow-inner">
            <img
              src="/assets/aistudio/image_a0f26366.png"
              alt="Plano estándar multivista de vehículo automotriz"
              className="w-full h-full object-fill select-none pointer-events-none"
            />

            <svg
              viewBox="0 0 591 1020"
              className="absolute inset-0 w-full h-full pointer-events-none"
            >
              {/* View Orientation Titles positioned cleanly in gaps */}
              <g fontFamily="JetBrains Mono, monospace" fontSize="9.5" fontWeight="700" fill="#475569">
                <text x="145" y="282" textAnchor="middle">VISTA FRONTAL (DER ◄ ─ ► IZQ)</text>
                <text x="463" y="282" textAnchor="middle">VISTA TRASERA (IZQ ◄ ─ ► DER)</text>
                <text x="304" y="313" textAnchor="middle">LATERAL IZQUIERDO (FRENTE ◄)</text>
                <text x="304" y="530" textAnchor="middle">LATERAL DERECHO (► FRENTE)</text>
                <text x="304" y="758" textAnchor="middle">PLANTA SUPERIOR X-RAY (► FRENTE)</text>
              </g>

              {/* ================= 50% TRANSLUCENT ZONE & SYSTEM LAYER ================= */}
              {showGhostLayer && (
                <g opacity={0.5}>
                  {/* Zone 1: Engine Bay (Mid-rear V8 + Front technical bay) */}
                  {(zoneFilter === 'all' || zoneFilter === 'engine') && (
                    <g>
                      {/* Top Plan Mid-Rear Engine Bay */}
                      <rect
                        x={106}
                        y={810}
                        width={116}
                        height={150}
                        rx={10}
                        fill="rgba(14, 165, 233, 0.24)"
                        stroke="#0284c7"
                        strokeWidth={1.6}
                        strokeDasharray="5 3"
                      />
                      {/* Top Plan Front Bay (Battery / Radiator / ABS) */}
                      <rect
                        x={458}
                        y={806}
                        width={92}
                        height={158}
                        rx={10}
                        fill="rgba(14, 165, 233, 0.2)"
                        stroke="#0284c7"
                        strokeWidth={1.5}
                        strokeDasharray="5 3"
                      />
                      {/* Left Side Engine & Front Cooling */}
                      <rect
                        x={384}
                        y={366}
                        width={126}
                        height={58}
                        rx={8}
                        fill="rgba(14, 165, 233, 0.22)"
                        stroke="#0284c7"
                        strokeWidth={1.4}
                        strokeDasharray="5 3"
                      />
                      <rect
                        x={62}
                        y={386}
                        width={124}
                        height={46}
                        rx={8}
                        fill="rgba(14, 165, 233, 0.18)"
                        stroke="#0284c7"
                        strokeWidth={1.3}
                        strokeDasharray="4 3"
                      />
                      {/* Right Side Engine & Front Cooling */}
                      <rect
                        x={96}
                        y={583}
                        width={126}
                        height={58}
                        rx={8}
                        fill="rgba(14, 165, 233, 0.22)"
                        stroke="#0284c7"
                        strokeWidth={1.4}
                        strokeDasharray="5 3"
                      />
                      <rect
                        x={420}
                        y={603}
                        width={124}
                        height={46}
                        rx={8}
                        fill="rgba(14, 165, 233, 0.18)"
                        stroke="#0284c7"
                        strokeWidth={1.3}
                        strokeDasharray="4 3"
                      />
                    </g>
                  )}

                  {/* Zone 2: Fuse & Relay Box */}
                  {(zoneFilter === 'all' || zoneFilter === 'fusebox') && (
                    <g>
                      <rect
                        x={400}
                        y={794}
                        width={46}
                        height={92}
                        rx={6}
                        fill="rgba(168, 85, 247, 0.28)"
                        stroke="#9333ea"
                        strokeWidth={1.6}
                        strokeDasharray="4 3"
                      />
                      <rect
                        x={206}
                        y={376}
                        width={34}
                        height={36}
                        rx={5}
                        fill="rgba(168, 85, 247, 0.24)"
                        stroke="#9333ea"
                        strokeWidth={1.3}
                      />
                    </g>
                  )}

                  {/* Zone 3: Dashboard, Steering Column & Cabin Controls */}
                  {(zoneFilter === 'all' || zoneFilter === 'dash') && (
                    <g>
                      {/* Top Plan Dash & Console */}
                      <rect
                        x={288}
                        y={788}
                        width={96}
                        height={194}
                        rx={8}
                        fill="rgba(245, 158, 11, 0.24)"
                        stroke="#d97706"
                        strokeWidth={1.6}
                        strokeDasharray="5 3"
                      />
                      {/* Steering Wheel translucent outline in Top Plan */}
                      <ellipse
                        cx={350}
                        cy={832}
                        rx={8}
                        ry={18}
                        fill="none"
                        stroke="#b45309"
                        strokeWidth={2.5}
                      />
                      {/* Left Side Cabin Dash */}
                      <rect
                        x={244}
                        y={346}
                        width={72}
                        height={58}
                        rx={6}
                        fill="rgba(245, 158, 11, 0.22)"
                        stroke="#d97706"
                        strokeWidth={1.4}
                        strokeDasharray="4 3"
                      />
                      {/* Right Side Cabin Dash */}
                      <rect
                        x={292}
                        y={563}
                        width={72}
                        height={58}
                        rx={6}
                        fill="rgba(245, 158, 11, 0.22)"
                        stroke="#d97706"
                        strokeWidth={1.4}
                        strokeDasharray="4 3"
                      />
                    </g>
                  )}

                  {/* Zone 4: Exterior Lighting & Brake Corner Footprints */}
                  {(zoneFilter === 'all' || zoneFilter === 'front') && (
                    <g>
                      {/* Front & Rear lighting strips on Top Plan */}
                      <rect
                        x={546}
                        y={786}
                        width={28}
                        height={198}
                        rx={8}
                        fill="rgba(16, 185, 129, 0.16)"
                        stroke="#059669"
                        strokeWidth={1.4}
                        strokeDasharray="4 3"
                      />
                      <rect
                        x={32}
                        y={784}
                        width={26}
                        height={202}
                        rx={8}
                        fill="rgba(16, 185, 129, 0.16)"
                        stroke="#059669"
                        strokeWidth={1.4}
                        strokeDasharray="4 3"
                      />
                    </g>
                  )}

                  {/* System-Specific 50% Translucent Schematic Routing in Top Plan */}
                  {parts.length > 0 && (
                    <g fill="none" stroke="#334155" strokeWidth={2.2} strokeDasharray="6 4">
                      <path d="M 482 822 L 422 822 L 350 832" />
                      <path d="M 422 822 L 422 885 L 534 885" />
                      <path d="M 350 832 L 332 885" />
                      <path d="M 422 822 L 204 885" />
                      {hasBlinkerSystem && (
                        <>
                          <path d="M 350 832 L 554 798" stroke="#d97706" />
                          <path d="M 350 832 L 422 972 L 554 972" stroke="#d97706" />
                          <path d="M 332 885 L 44 796" stroke="#d97706" />
                          <path d="M 332 885 L 44 974" stroke="#d97706" />
                        </>
                      )}
                    </g>
                  )}

                  {/* Cooling 50% Footprint: Front Radiator, Fan Shroud, Coolant Pipes, Engine Jacket */}
                  {hasCoolingSystem && (
                    <g>
                      <rect
                        x={542}
                        y={840}
                        width={12}
                        height={90}
                        rx={3}
                        fill="#0284c7"
                        stroke="#0369a1"
                        strokeWidth={1.4}
                      />
                      <circle
                        cx={530}
                        cy={885}
                        r={18}
                        fill="rgba(56, 189, 248, 0.35)"
                        stroke="#0284c7"
                        strokeWidth={1.5}
                      />
                      <path
                        d="M 542 854 L 204 854 M 542 916 L 204 916"
                        stroke="#ef4444"
                        strokeWidth={2.8}
                        fill="none"
                      />
                      <rect
                        x={140}
                        y={850}
                        width={68}
                        height={70}
                        rx={6}
                        fill="rgba(14, 165, 233, 0.25)"
                        stroke="#0284c7"
                        strokeWidth={1.4}
                      />
                    </g>
                  )}

                  {/* Starter 50% Footprint: Front Battery -> Mid-Engine Solenoid -> Starter Motor */}
                  {hasStarterSystem && (
                    <g>
                      <path
                        d="M 482 822 L 482 906 L 152 906"
                        fill="none"
                        stroke="#dc2626"
                        strokeWidth={3.5}
                      />
                      <path
                        d="M 350 832 L 416 842 L 186 906"
                        fill="none"
                        stroke="#eab308"
                        strokeWidth={2.2}
                        strokeDasharray="4 3"
                      />
                    </g>
                  )}

                  {/* Hydraulic Brakes & ABS 50% Lines in Top Plan */}
                  {hasBrakeSystem && (
                    <g>
                      {/* Master Cylinder & Booster at front firewall left */}
                      <rect
                        x={412}
                        y={818}
                        width={22}
                        height={16}
                        rx={4}
                        fill="#f97316"
                        stroke="#c2410c"
                        strokeWidth={1.3}
                      />
                      {hasAbsSystem && (
                        <rect
                          x={464}
                          y={918}
                          width={28}
                          height={24}
                          rx={4}
                          fill="#0ea5e9"
                          stroke="#0369a1"
                          strokeWidth={1.5}
                        />
                      )}
                      {/* Hydraulic lines to 4 wheels */}
                      <g
                        fill="none"
                        stroke={hasAbsSystem ? '#0284c7' : '#ea580c'}
                        strokeWidth={2.3}
                      >
                        <path d="M 434 826 L 458 826 L 458 782" />
                        <path d="M 434 826 L 458 826 L 458 988" />
                        <path d="M 412 826 L 124 826 L 124 782" />
                        <path d="M 412 826 L 124 940 L 124 988" />
                      </g>
                    </g>
                  )}
                </g>
              )}

              {/* ================= WHEEL BRAKES (TOP + SIDE VIEWS) ================= */}
              {(hasBrakeSystem || zoneFilter === 'front') && (
                <g>
                  {/* Top Plan 4 wheels */}
                  {renderWheelBrake(458, 782, 16, brakeLightOn, absPumpOn, hasAbsSystem, 'tp-fl')}
                  {renderWheelBrake(458, 988, 16, brakeLightOn, absPumpOn, hasAbsSystem, 'tp-fr')}
                  {renderWheelBrake(124, 782, 16, brakeLightOn, absPumpOn, hasAbsSystem, 'tp-rl')}
                  {renderWheelBrake(124, 988, 16, brakeLightOn, absPumpOn, hasAbsSystem, 'tp-rr')}
                  {/* Left Side 2 wheels */}
                  {renderWheelBrake(150, 434, 25, brakeLightOn, absPumpOn, hasAbsSystem, 'ls-fl')}
                  {renderWheelBrake(484, 434, 25, brakeLightOn, absPumpOn, hasAbsSystem, 'ls-rl')}
                  {/* Right Side 2 wheels */}
                  {renderWheelBrake(458, 651, 25, brakeLightOn, absPumpOn, hasAbsSystem, 'rs-fr')}
                  {renderWheelBrake(124, 651, 25, brakeLightOn, absPumpOn, hasAbsSystem, 'rs-rr')}
                </g>
              )}

              {/* ================= 50% TRANSLUCENT BOARD PART MARKERS ================= */}
              {showGhostLayer &&
                placedCoords
                  .filter((item) => zoneFilter === 'all' || item.zone === zoneFilter)
                  .map((item) => {
                    const active = isPartActive(item.part);
                    const hovered = hoveredPartId === item.part.id;
                    const tripped = !!trips[item.part.id];
                    const opacity = hovered || active ? 0.95 : 0.5;
                    const badgeFill = tripped
                      ? '#dc2626'
                      : active
                      ? '#0284c7'
                      : '#1e293b';
                    return (
                      <g key={`ghost-${item.part.id}`} opacity={opacity}>
                        <circle
                          cx={item.x}
                          cy={item.y}
                          r={hovered ? 9 : 6.5}
                          fill={badgeFill}
                          stroke="#ffffff"
                          strokeWidth={1.4}
                        />
                        <rect
                          x={item.x - 38}
                          y={item.y - 21}
                          width={76}
                          height={12.5}
                          rx={3}
                          fill={badgeFill}
                        />
                        <text
                          x={item.x}
                          y={item.y - 12}
                          textAnchor="middle"
                          fontFamily="JetBrains Mono, monospace"
                          fontSize="7.5"
                          fontWeight="700"
                          fill="#ffffff"
                        >
                          {item.label.slice(0, 14)}
                        </text>
                      </g>
                    );
                  })}

              {/* ================= 100% CRISP LIVE ANIMATIONS ================= */}

              {/* 1. LEFT TURN SIGNAL BLINKERS across all 5 views */}
              {leftBlinkerOn && (
                <g>
                  {/* Front View (Car Left = viewer right) */}
                  {renderBlinkerGlow(240, 178, 7, 'bl-f-l')}
                  {renderBlinkerGlow(260, 149, 4, 'bl-fm-l')}
                  {/* Rear View (Car Left = viewer left) */}
                  {renderBlinkerGlow(372, 169, 7, 'bl-r-l')}
                  {renderBlinkerGlow(348, 149, 4, 'bl-rm-l')}
                  {/* Left Side Profile */}
                  {renderBlinkerGlow(46, 397, 6.5, 'bl-ls-f')}
                  {renderBlinkerGlow(225, 368, 4, 'bl-ls-m')}
                  {renderBlinkerGlow(558, 396, 6.5, 'bl-ls-r')}
                  {/* Top Plan (Top edge = Car Left) */}
                  {renderBlinkerGlow(554, 798, 6.5, 'bl-tp-fl')}
                  {renderBlinkerGlow(383, 768, 4, 'bl-tp-ml')}
                  {renderBlinkerGlow(44, 796, 6.5, 'bl-tp-rl')}
                </g>
              )}

              {/* 2. RIGHT TURN SIGNAL BLINKERS across all 5 views */}
              {rightBlinkerOn && (
                <g>
                  {/* Front View (Car Right = viewer left) */}
                  {renderBlinkerGlow(49, 178, 7, 'bl-f-r')}
                  {renderBlinkerGlow(29, 149, 4, 'bl-fm-r')}
                  {/* Rear View (Car Right = viewer right) */}
                  {renderBlinkerGlow(554, 169, 7, 'bl-r-r')}
                  {renderBlinkerGlow(577, 149, 4, 'bl-rm-r')}
                  {/* Right Side Profile */}
                  {renderBlinkerGlow(562, 614, 6.5, 'bl-rs-f')}
                  {renderBlinkerGlow(383, 585, 4, 'bl-rs-m')}
                  {renderBlinkerGlow(50, 613, 6.5, 'bl-rs-r')}
                  {/* Top Plan (Bottom edge = Car Right) */}
                  {renderBlinkerGlow(554, 972, 6.5, 'bl-tp-fr')}
                  {renderBlinkerGlow(383, 1002, 4, 'bl-tp-mr')}
                  {renderBlinkerGlow(44, 974, 6.5, 'bl-tp-rr')}
                </g>
              )}

              {/* 3. BRAKE LIGHTS (Rear Left, Rear Right, 3rd Center Brake Light, Side & Top) */}
              {brakeLightOn && (
                <g>
                  {renderBrakeGlow(392, 169, 10, 5.5, 'br-r-l')}
                  {renderBrakeGlow(534, 169, 10, 5.5, 'br-r-r')}
                  {renderBrakeGlow(463, 121, 18, 3.5, 'br-r-3rd')}
                  {renderBrakeGlow(558, 404, 6.5, 5, 'br-ls')}
                  {renderBrakeGlow(50, 621, 6.5, 5, 'br-rs')}
                  {renderBrakeGlow(44, 812, 6.5, 5, 'br-tp-l')}
                  {renderBrakeGlow(44, 958, 6.5, 5, 'br-tp-r')}
                </g>
              )}

              {/* 4. MAIN HEADLIGHTS (Faro) across Front, Side, Top */}
              {activeHeadlight && (
                <g>
                  {/* Front View */}
                  <circle cx={63} cy={179} r={14} fill={activeHeadlight.color} opacity={0.38} />
                  <circle cx={63} cy={179} r={7.5} fill="#fef9c3" stroke={activeHeadlight.color} strokeWidth={1.8} />
                  <circle cx={226} cy={179} r={14} fill={activeHeadlight.color} opacity={0.38} />
                  <circle cx={226} cy={179} r={7.5} fill="#fef9c3" stroke={activeHeadlight.color} strokeWidth={1.8} />
                  {/* Left Side beam */}
                  <polygon points="46,397 4,376 4,418" fill={activeHeadlight.color} opacity={0.28} />
                  {/* Right Side beam */}
                  <polygon points="562,614 591,593 591,635" fill={activeHeadlight.color} opacity={0.28} />
                  {/* Top Plan dual beams */}
                  <polygon points="562,816 591,796 591,836" fill={activeHeadlight.color} opacity={0.26} />
                  <polygon points="562,954 591,934 591,974" fill={activeHeadlight.color} opacity={0.26} />
                </g>
              )}

              {/* 5. COOLING ELECTROVENTILADOR LIVE SPIN */}
              {fanMotorOn && (
                <g>
                  {/* Top Plan Front Radiator Fan */}
                  <g transform="translate(530, 885)">
                    <circle cx={0} cy={0} r={18} fill="rgba(14, 165, 233, 0.2)" stroke="#0284c7" strokeWidth={1.8} />
                    <g className="animate-rotor-spin">
                      {[0, 60, 120, 180, 240, 300].map((deg) => (
                        <path
                          key={deg}
                          d="M 0 0 L 3.5 -14 A 13 13 0 0 1 9 -9 Z"
                          fill="#0284c7"
                          transform={`rotate(${deg})`}
                        />
                      ))}
                      <circle cx={0} cy={0} r={4} fill="#0f172a" />
                    </g>
                  </g>
                  {/* Front Grille Spinning Fan */}
                  <g transform="translate(145, 200)">
                    <circle cx={0} cy={0} r={16} fill="rgba(14, 165, 233, 0.18)" stroke="#0284c7" strokeWidth={1.6} />
                    <g className="animate-rotor-spin">
                      {[0, 90, 180, 270].map((deg) => (
                        <rect
                          key={deg}
                          x={-2}
                          y={-13}
                          width={4}
                          height={11}
                          rx={2}
                          fill="#0284c7"
                          transform={`rotate(${deg})`}
                        />
                      ))}
                      <circle cx={0} cy={0} r={3.5} fill="#0f172a" />
                    </g>
                  </g>
                </g>
              )}

              {/* 6. STARTER MOTOR & SOLENOID LIVE ENGAGEMENT */}
              {starterMotorOn && (
                <g>
                  <g transform="translate(152, 906)">
                    <circle cx={0} cy={0} r={15} fill="rgba(249, 115, 22, 0.25)" stroke="#ea580c" strokeWidth={1.8} />
                    <g className="animate-rotor-spin">
                      {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => (
                        <rect
                          key={deg}
                          x={-1.8}
                          y={-11.5}
                          width={3.6}
                          height={5.5}
                          fill="#ea580c"
                          transform={`rotate(${deg})`}
                        />
                      ))}
                      <circle cx={0} cy={0} r={5} fill="#f59e0b" />
                    </g>
                  </g>
                  <path
                    d="M 482 822 L 482 906 L 152 906"
                    fill="none"
                    stroke="#ef4444"
                    strokeWidth={3}
                    strokeDasharray="8 6"
                  />
                </g>
              )}

              {/* 7. ABS HYDRAULIC MODULATION PULSE */}
              {absPumpOn && (
                <g>
                  <rect
                    x={464}
                    y={918}
                    width={28}
                    height={24}
                    rx={4}
                    fill="rgba(56, 189, 248, 0.4)"
                    stroke="#0284c7"
                    strokeWidth={2}
                  />
                  <g
                    fill="none"
                    stroke="#0284c7"
                    strokeWidth={2.2}
                    strokeDasharray="6 6"
                    style={{ animation: 'flow-dash 0.7s linear infinite' }}
                  >
                    <path d="M 464 930 L 458 782" />
                    <path d="M 464 930 L 458 988" />
                    <path d="M 464 930 L 124 782" />
                    <path d="M 464 930 L 124 988" />
                  </g>
                </g>
              )}

              {/* 8. WINDSHIELD WIPER SWEEP */}
              {wiperMotorOn && (
                <g stroke="#0284c7" strokeWidth={2.8} strokeLinecap="round">
                  <line x1={115} y1={152} x2={145} y2={125} />
                  <line x1={165} y1={152} x2={195} y2={125} />
                </g>
              )}

              {/* 9. LIVE COCKPIT DASHBOARD HUD OVERLAY (Top-Right clean margin) */}
              <g transform="translate(405, 8)">
                <rect
                  x={0}
                  y={0}
                  width={176}
                  height={90}
                  rx={8}
                  fill="#0f172a"
                  stroke="#334155"
                  strokeWidth={1.4}
                />
                <text
                  x={88}
                  y={15}
                  textAnchor="middle"
                  fontFamily="JetBrains Mono, monospace"
                  fontSize="8.5"
                  fontWeight="700"
                  fill="#94a3b8"
                >
                  TABLERO EN VIVO
                </text>
                {/* Left arrow indicator */}
                <polygon
                  points="40,26 24,35 40,44"
                  fill={leftBlinkerOn ? '#fbbf24' : '#334155'}
                />
                {/* Hazard triangle */}
                <polygon
                  points="88,24 76,44 100,44"
                  fill={hazardActive && running ? '#ef4444' : '#334155'}
                  stroke={hazardActive ? '#f87171' : '#475569'}
                  strokeWidth={1.3}
                />
                {/* Right arrow indicator */}
                <polygon
                  points="136,26 152,35 136,44"
                  fill={rightBlinkerOn ? '#fbbf24' : '#334155'}
                />
                {/* Status text */}
                <text
                  x={88}
                  y={61}
                  textAnchor="middle"
                  fontFamily="JetBrains Mono, monospace"
                  fontSize="8.5"
                  fontWeight="700"
                  fill={running ? '#e2e8f0' : '#64748b'}
                >
                  {!running
                    ? 'SIMULACIÓN DETENIDA'
                    : brakeLightOn
                    ? 'FRENO STOP ACTIVO'
                    : leftBlinkerOn && rightBlinkerOn
                    ? 'BALIZAS EMERGENCIA'
                    : leftBlinkerOn
                    ? 'GIRO IZQUIERDA'
                    : rightBlinkerOn
                    ? 'GIRO DERECHA'
                    : fanMotorOn
                    ? 'VENTILADOR ACTIVO'
                    : starterMotorOn
                    ? 'ARRANQUE ACTIVO'
                    : absPumpOn
                    ? 'BOMBA ABS ACTIVA'
                    : activeHeadlight
                    ? 'FAROS ENCENDIDOS'
                    : 'SISTEMA EN ESPERA'}
                </text>
                {/* Warning / Volt readout */}
                <text
                  x={88}
                  y={77}
                  textAnchor="middle"
                  fontFamily="JetBrains Mono, monospace"
                  fontSize="8"
                  fill={warningLampOn ? '#f87171' : '#38bdf8'}
                >
                  {warningLampOn
                    ? 'ALERTA TESTIGO ACTIVA'
                    : voltReading !== null
                    ? `TENSIÓN: ${voltReading.toFixed(1)} V`
                    : flasherPart
                    ? flasherArmed
                      ? 'DESTELLADOR OSCILANDO'
                      : 'DESTELLADOR EN ESPERA'
                    : `MODO: ${MODULE_CONFIGS[activeModule].label.slice(0, 18).toUpperCase()}`}
                </text>
              </g>
            </svg>
          </div>
        </section>

        {/* 4 Vehicle Zones Breakdown */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {visibleZones.map((zone) => (
            <section
              key={zone.id}
              className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-3"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="font-display font-semibold text-sm text-slate-900 dark:text-slate-100">
                    {zone.label}
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">{zone.subtitle}</p>
                </div>
                <span className="font-mono text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                  {zone.items.length} ítems
                </span>
              </div>

              {zone.items.length === 0 ? (
                <div className="rounded-lg border border-dashed border-slate-200 dark:border-slate-800 px-3 py-4 text-xs text-slate-500 dark:text-slate-400">
                  Sin componentes asignados en esta zona del vehículo.
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {zone.items.map((p) => {
                    const active = isPartActive(p);
                    const tripped = !!trips[p.id];
                    return (
                      <div
                        key={p.id}
                        onMouseEnter={() => setHoveredPartId(p.id)}
                        onMouseLeave={() => setHoveredPartId(null)}
                        className={`rounded-lg border px-3 py-2.5 transition-colors cursor-default ${
                          hoveredPartId === p.id
                            ? 'border-sky-500 bg-sky-50/70 dark:bg-sky-950/40'
                            : tripped
                            ? 'border-red-300 dark:border-red-800 bg-red-50/50 dark:bg-red-950/30'
                            : active
                            ? 'border-emerald-300 dark:border-emerald-800 bg-emerald-50/50 dark:bg-emerald-950/30'
                            : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-1.5">
                          <div className="text-xs font-semibold text-slate-900 dark:text-slate-100 truncate">
                            {getPartRef(p)} · {AUTO_CATALOG[p.type].name}
                          </div>
                          {running &&
                            (tripped ? (
                              <AlertTriangle className="w-3.5 h-3.5 text-red-500 shrink-0" />
                            ) : active ? (
                              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                            ) : (
                              <Zap className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                            ))}
                        </div>
                        <div className="text-[11px] font-mono text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
                          Bornes: {getPartPins(p).join(', ')}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          ))}
        </div>

        {/* Component Inventory Table */}
        <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
            <h3 className="font-display font-semibold text-sm text-slate-900 dark:text-slate-100">
              Lista de materiales instalados en el vehículo
            </h3>
            <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
              {filteredParts.length} ítems
            </span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 dark:bg-slate-950 text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-slate-800">
                <tr>
                  <th className="px-4 py-2.5 font-medium">Ref.</th>
                  <th className="px-4 py-2.5 font-medium">Componente</th>
                  <th className="px-4 py-2.5 font-medium">Zona del vehículo</th>
                  <th className="px-4 py-2.5 font-medium">Sistema</th>
                  <th className="px-4 py-2.5 font-medium">Bornes</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                {filteredParts.length === 0 ? (
                  <tr>
                    <td
                      colSpan={5}
                      className="px-4 py-6 text-center text-slate-500 dark:text-slate-400"
                    >
                      Agrega componentes en el tablero para ver su ubicación y detalle en el vehículo.
                    </td>
                  </tr>
                ) : (
                  filteredParts.map((p) => {
                    const zoneId = getZoneForPart(p);
                    const zoneLabel =
                      zoneId === 'engine'
                        ? 'Vano motor'
                        : zoneId === 'fusebox'
                        ? 'Caja fusibles / relés'
                        : zoneId === 'dash'
                        ? 'Tablero y cabina'
                        : 'Frontal, trasera y frenos';
                    return (
                      <tr
                        key={p.id}
                        onMouseEnter={() => setHoveredPartId(p.id)}
                        onMouseLeave={() => setHoveredPartId(null)}
                        className="hover:bg-slate-50 dark:hover:bg-slate-800/40"
                      >
                        <td className="px-4 py-2.5 font-mono font-semibold text-sky-700 dark:text-sky-400">
                          {getPartRef(p)}
                        </td>
                        <td className="px-4 py-2.5 text-slate-900 dark:text-slate-100 font-medium">
                          {AUTO_CATALOG[p.type].name}
                        </td>
                        <td className="px-4 py-2.5 text-slate-600 dark:text-slate-300">
                          {zoneLabel}
                        </td>
                        <td className="px-4 py-2.5 text-slate-600 dark:text-slate-300">
                          {AUTO_CATALOG[p.type].system}
                        </td>
                        <td className="px-4 py-2.5 font-mono text-slate-500 dark:text-slate-400 tabular-nums">
                          {getPartPins(p).join(' · ')}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </section>
        </div>

        {/* Right Side: Sticky Live Vehicle Control Deck + System Telemetry */}
        <aside className="lg:col-span-4 space-y-4 lg:sticky lg:top-20 lg:max-h-[calc(100vh-6rem)] lg:overflow-y-auto pr-0.5">
          {/* Interactive Vehicle Controls */}
          <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-3 shadow-sm">
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-display font-semibold text-sm text-slate-900 dark:text-slate-100">
                Mandos rápidos en cabina
              </h3>
              <button
                type="button"
                onClick={onToggleRunning}
                className={`inline-flex items-center gap-1 text-[11px] font-mono font-semibold px-2.5 py-1 rounded-md border transition-colors cursor-pointer ${
                  running
                    ? 'border-emerald-300 dark:border-emerald-800 bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-200/70'
                    : 'border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                }`}
                title={running ? 'Detener simulación' : 'Iniciar simulación'}
              >
                {running ? <Square className="w-2.5 h-2.5" /> : <Play className="w-2.5 h-2.5" />}
                <span>{running ? 'EN MARCHA' : 'DETENIDO'}</span>
              </button>
            </div>

            {sim?.error && (
              <div className="rounded-lg border border-red-200 dark:border-red-900 bg-red-50 dark:bg-red-950/50 px-3 py-2 text-xs text-red-700 dark:text-red-300 flex items-center gap-2">
                <ShieldAlert className="w-4 h-4 shrink-0" />
                <span>{sim.error}</span>
              </div>
            )}

            {parts.length === 0 ? (
              <div className="rounded-lg border border-dashed border-slate-200 dark:border-slate-800 p-4 text-xs text-slate-500 dark:text-slate-400">
                Carga una plantilla o agrega componentes en la pestaña Tablero para visualizar su montaje en el vehículo.
              </div>
            ) : (
              <div className="space-y-2.5">
                {/* Turn Lever Steering Column */}
                {turnLeverPart && (
                  <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-3 space-y-2">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-slate-800 dark:text-slate-200">
                        {getPartRef(turnLeverPart)} · Palanca direccional
                      </span>
                      <span className="font-mono text-amber-600 dark:text-amber-400 font-semibold">
                        {leverPos}
                      </span>
                    </div>
                    <div className="grid grid-cols-3 gap-1.5">
                      {(['Izquierda', 'Neutro', 'Derecha'] as const).map((pos) => (
                        <button
                          key={pos}
                          type="button"
                          onClick={() => onSelectControlValue(turnLeverPart, pos)}
                          className={`py-1.5 px-2 rounded-md border text-xs font-medium transition-colors cursor-pointer ${
                            leverPos === pos
                              ? 'border-amber-500 bg-amber-500 text-slate-950 font-semibold'
                              : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                          }`}
                        >
                          {pos === 'Izquierda' ? '◄ IZQ' : pos === 'Derecha' ? 'DER ►' : 'Neutro'}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* Hazard Emergency Switch */}
                {hazardPart && (
                  <button
                    type="button"
                    onClick={() => onToggleControl(hazardPart)}
                    className={`w-full flex items-center justify-between px-3 py-2.5 rounded-lg border text-xs font-semibold transition-colors cursor-pointer ${
                      hazardActive
                        ? 'border-red-600 bg-red-600 text-white'
                        : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-800 dark:text-slate-200 hover:border-red-400'
                    }`}
                  >
                    <span>{getPartRef(hazardPart)} · Balizas de emergencia (△)</span>
                    <span className="font-mono">{hazardActive ? 'ACTIVADO' : 'APAGADO'}</span>
                  </button>
                )}

                {/* Ignition / Control Switches */}
                {switchParts.map((sw) => {
                  const closed =
                    inputs[sw.id] === undefined
                      ? sw.params?.position === 'Cerrado'
                      : !!inputs[sw.id];
                  return (
                    <button
                      key={sw.id}
                      type="button"
                      onClick={() => onToggleControl(sw)}
                      className={`w-full flex items-center justify-between px-3 py-2 rounded-lg border text-xs font-medium transition-colors cursor-pointer ${
                        closed
                          ? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/50 text-emerald-800 dark:text-emerald-200'
                          : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-700 dark:text-slate-300'
                      }`}
                    >
                      <span>{getPartRef(sw)} · {AUTO_CATALOG[sw.type].name}</span>
                      <span className="font-mono font-semibold">
                        {closed ? 'CERRADO (ON)' : 'ABIERTO (OFF)'}
                      </span>
                    </button>
                  );
                })}

                {/* Momentary Pedals / Start 50 / WSS */}
                {startParts.map((st) => {
                  const pressed = !!inputs[st.id];
                  const ref = getPartRef(st);
                  const isBrakePedal = ref.toUpperCase().includes('PED');
                  return (
                    <button
                      key={st.id}
                      type="button"
                      onMouseDown={() => onMomentary(st, true)}
                      onMouseUp={() => onMomentary(st, false)}
                      onMouseLeave={() => pressed && onMomentary(st, false)}
                      onTouchStart={() => onMomentary(st, true)}
                      onTouchEnd={() => onMomentary(st, false)}
                      className={`w-full flex items-center justify-between px-3 py-2.5 rounded-lg border text-xs font-semibold transition-colors cursor-pointer select-none ${
                        pressed
                          ? 'border-sky-600 bg-sky-600 text-white'
                          : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-800 dark:text-slate-200 hover:border-sky-400'
                      }`}
                    >
                      <span>
                        {ref} · {isBrakePedal ? 'Mantener pedal de freno' : 'Mantener pulsador 50'}
                      </span>
                      <span className="font-mono">{pressed ? 'PULSADO' : 'SOLTADO'}</span>
                    </button>
                  );
                })}

                {/* Thermostat Toggle */}
                {thermostatPart && (
                  <button
                    type="button"
                    onClick={() => onToggleControl(thermostatPart)}
                    className={`w-full flex items-center justify-between px-3 py-2 rounded-lg border text-xs font-medium transition-colors cursor-pointer ${
                      isPartActive(thermostatPart)
                        ? 'border-amber-500 bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-200'
                        : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    <span className="inline-flex items-center gap-1.5">
                      <Flame className="w-3.5 h-3.5" />
                      {getPartRef(thermostatPart)} · Termocontacto ({thermostatPart.params?.sample ?? 80} °C)
                    </span>
                    <span className="font-mono font-semibold">
                      {isPartActive(thermostatPart) ? 'CERRADO' : 'FRÍO'}
                    </span>
                  </button>
                )}
              </div>
            )}
          </section>

          {/* Active Vehicle Subsystems Summary */}
          <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-2.5">
            <h3 className="font-display font-semibold text-sm text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
              <Activity className="w-4 h-4 text-sky-500" />
              <span>Verificación por sistema en el vehículo</span>
            </h3>
            <div className="space-y-2 text-xs">
              <div className="flex items-center justify-between rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 px-3 py-2">
                <span className="text-slate-700 dark:text-slate-300">Intermitentes izq. / der.</span>
                <span className={`font-mono font-semibold ${leftBlinkerOn || rightBlinkerOn ? 'text-amber-600 dark:text-amber-400' : 'text-slate-400'}`}>
                  {leftBlinkerOn && rightBlinkerOn
                    ? 'AMBOS (HAZARD)'
                    : leftBlinkerOn
                    ? 'IZQUIERDA'
                    : rightBlinkerOn
                    ? 'DERECHA'
                    : 'INACTIVO'}
                </span>
              </div>
              <div className="flex items-center justify-between rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 px-3 py-2">
                <span className="text-slate-700 dark:text-slate-300">Frenos y luces STOP</span>
                <span className={`font-mono font-semibold ${brakeLightOn || absPumpOn ? 'text-red-600 dark:text-red-400' : 'text-slate-400'}`}>
                  {brakeLightOn && absPumpOn
                    ? 'STOP + ABS'
                    : brakeLightOn
                    ? 'LUCES STOP'
                    : absPumpOn
                    ? 'BOMBA ABS'
                    : 'EN REPOSO'}
                </span>
              </div>
              <div className="flex items-center justify-between rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 px-3 py-2">
                <span className="text-slate-700 dark:text-slate-300">Electroventilador / Arranque</span>
                <span className={`font-mono font-semibold ${fanMotorOn || starterMotorOn ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-400'}`}>
                  {starterMotorOn
                    ? 'ARRANQUE GIRANDO'
                    : fanMotorOn
                    ? 'VENTILADOR GIRANDO'
                    : 'DETENIDO'}
                </span>
              </div>
            </div>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Pasa el cursor sobre cualquier componente abajo para resaltar su posición exacta en el plano del vehículo.
            </p>
          </section>
        </aside>
      </div>
    </div>
  );
}
