import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Droplets,
  Fan,
  Flame,
  Gauge,
  Thermometer,
  Wind,
} from 'lucide-react';

interface CoolingFlowViewProps {
  boardFanActive: boolean;
  boardThermostatTemp?: number;
}

interface CoolingComponentInfo {
  num: number;
  id: string;
  name: string;
  role: string;
  faultImpact: string;
  check: string;
}

const COOLING_PARTS: CoolingComponentInfo[] = [
  {
    num: 1,
    id: 'reservoir',
    name: 'Depósito de refrigerante',
    role: 'Almacena la expansión térmica del líquido refrigerante y purga burbujas de aire del circuito presurizado.',
    faultImpact: 'Pérdida de nivel o ingreso de aire genera bolsas de vapor y cavitación en la bomba.',
    check: 'Verificar nivel entre MIN y MAX en frío cada 2 semanas.',
  },
  {
    num: 2,
    id: 'pump',
    name: 'Bomba de agua centrífuga',
    role: 'Impulsa la circulación continua del refrigerante desde la manguera inferior hacia las camisas del bloque motor.',
    faultImpact: 'Rodamiento dañado o turbina corroída anula el caudal y provoca sobrecalentamiento rápido.',
    check: 'Inspeccionar fugas por orificio testigo y tensión de correa de accesorios.',
  },
  {
    num: 3,
    id: 'thermostat',
    name: 'Termostato (88 °C) y Bypass',
    role: 'Mantiene cerrado el paso al radiador en frío (derivación Bypass) y abre desde 88 °C para estabilizar la temperatura ideal.',
    faultImpact: 'Trabado cerrado causa recalentamiento severo; trabado abierto retrasa el calentamiento y sube consumo.',
    check: 'Comprobar apertura gradual en banco térmico entre 88 °C y 96 °C.',
  },
  {
    num: 4,
    id: 'cap',
    name: 'Tapa del radiador (1,1 bar)',
    role: 'Presuriza el circuito elevando el punto de ebullición del refrigerante por sobre los 120 °C.',
    faultImpact: 'Válvula de presión vencida provoca ebullición prematura y expulsión de líquido al depósito.',
    check: 'Probar hermeticidad con bomba manual de presión a 1,1 bar (16 psi).',
  },
  {
    num: 5,
    id: 'radiator',
    name: 'Radiador aluminio flujo cruzado',
    role: 'Disipa hacia el aire exterior el calor absorbido en las camisas del motor mediante tubos y aletas.',
    faultImpact: 'Celdas obstruidas por sarro o suciedad externa reducen drásticamente la transferencia térmica.',
    check: 'Limpiar aletas con aire a baja presión y medir ΔT entre manguera superior e inferior.',
  },
  {
    num: 6,
    id: 'fan',
    name: 'Electroventilador (comandado por relé)',
    role: 'Fuerza el paso de aire frío por el radiador cuando el vehículo está detenido o supera los 95 °C.',
    faultImpact: 'Falla del termocontacto, fusible o relé eleva la temperatura en ralentí o tráfico lento.',
    check: 'Verificar activación automática al alcanzar la temperatura umbral y consumo en amperios.',
  },
  {
    num: 7,
    id: 'hoses',
    name: 'Mangueras superior, inferior y calefactor',
    role: 'Conducen refrigerante caliente hacia el radiador (rojo) y refrigerante enfriado de retorno a la bomba (azul).',
    faultImpact: 'Abrazaderas flojas o goma agrietada provocan fugas bajo presión y pérdida de refrigerante.',
    check: 'Palpar elasticidad en frío y revisar abrazaderas por filtraciones blancas o verdes.',
  },
  {
    num: 8,
    id: 'jackets',
    name: 'Camisas de agua (bloque y culata)',
    role: 'Galerías internas que rodean cilindros y cámaras de combustión extrayendo el calor excesivo.',
    faultImpact: 'Sin refrigerante adecuado se deforma la culata, se quema la junta o se mezcla aceite con agua.',
    check: 'Usar mezcla etilenglicol 50/50 anticorrosiva; nunca solo agua corriente.',
  },
  {
    num: 9,
    id: 'heater',
    name: 'Núcleo del calefactor (cabina)',
    role: 'Pequeño radiador paralelo que aprovecha el calor del refrigerante del motor para calefaccionar el habitáculo.',
    faultImpact: 'Obstrucción interna elimina la calefacción de cabina o genera humedad bajo el tablero.',
    check: 'Verificar temperatura pareja en mangueras de entrada y retorno hacia el cortafuegos.',
  },
];

export function CoolingFlowView({
  boardFanActive,
  boardThermostatTemp,
}: CoolingFlowViewProps) {
  const [tempC, setTempC] = useState<number>(boardThermostatTemp ?? 92);
  const [rpm, setRpm] = useState<number>(1800);
  const [selectedNum, setSelectedNum] = useState<number>(3);
  const [fanOverride, setFanOverride] = useState<'auto' | 'on' | 'off'>('auto');

  const thermostatOpenPct = useMemo(() => {
    if (tempC < 86) return 0;
    if (tempC >= 98) return 100;
    return Math.round(((tempC - 86) / 12) * 100);
  }, [tempC]);

  const fanRunning = useMemo(() => {
    if (fanOverride === 'on') return true;
    if (fanOverride === 'off') return false;
    return boardFanActive || tempC >= 95;
  }, [fanOverride, boardFanActive, tempC]);

  const pumpFlowLpm = rpm === 0 ? 0 : Number((12 + (rpm / 1000) * 18.5).toFixed(1));
  const systemPressureBar =
    tempC < 50 ? 0.05 : Number(Math.min(1.15, ((tempC - 45) / 65) * 1.1).toFixed(2));
  const deltaTRadiator = thermostatOpenPct > 0 ? (fanRunning ? 14 : 7) : 0;

  const isRunning = rpm > 0;
  const radiatorActive = isRunning && thermostatOpenPct > 0;
  const flowDuration = rpm === 0 ? '0s' : `${Math.max(0.45, 2.4 - (rpm / 5000) * 1.8).toFixed(2)}s`;

  const selectedInfo = COOLING_PARTS.find((p) => p.num === selectedNum) || COOLING_PARTS[0];

  const stateBadge =
    tempC >= 106
      ? { label: 'Sobrecalentamiento (> 106 °C)', tone: 'red' as const }
      : fanRunning
      ? { label: 'Electroventilador enfriando', tone: 'sky' as const }
      : thermostatOpenPct > 0
      ? { label: 'Circuito abierto al radiador', tone: 'emerald' as const }
      : { label: 'Calentamiento · Circuito Bypass', tone: 'amber' as const };

  return (
    <div className="space-y-4">
      {/* Control Strip */}
      <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="font-display font-semibold text-sm text-slate-900 dark:text-slate-100 flex items-center gap-2">
              <Droplets className="w-4 h-4 text-sky-600 dark:text-sky-400" />
              <span>Circuito hidráulico de refrigeración y dirección de flujo</span>
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Visualiza el recorrido del refrigerante caliente (rojo), retorno enfriado (azul) y derivación Bypass según la temperatura del motor.
            </p>
          </div>

          <div
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold border flex items-center gap-1.5 ${
              stateBadge.tone === 'red'
                ? 'border-red-300 dark:border-red-800 bg-red-50 dark:bg-red-950/50 text-red-700 dark:text-red-300'
                : stateBadge.tone === 'sky'
                ? 'border-sky-300 dark:border-sky-800 bg-sky-50 dark:bg-sky-950/50 text-sky-700 dark:text-sky-300'
                : stateBadge.tone === 'emerald'
                ? 'border-emerald-300 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300'
                : 'border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/50 text-amber-700 dark:text-amber-300'
            }`}
          >
            {stateBadge.tone === 'red' ? (
              <AlertTriangle className="w-3.5 h-3.5" />
            ) : (
              <CheckCircle2 className="w-3.5 h-3.5" />
            )}
            <span>{stateBadge.label}</span>
          </div>
        </div>

        {/* Sliders & Presets */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2 border-t border-slate-200 dark:border-slate-800">
          <label className="space-y-1 text-xs">
            <div className="flex items-center justify-between">
              <span className="font-medium text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                <Thermometer className="w-3.5 h-3.5 text-amber-500" />
                Temperatura refrigerante
              </span>
              <span className="font-mono font-bold tabular-nums text-slate-900 dark:text-slate-100">
                {tempC} °C
              </span>
            </div>
            <input
              type="range"
              min={30}
              max={115}
              step={1}
              value={tempC}
              onChange={(e) => setTempC(Number(e.target.value))}
              className="w-full accent-amber-500"
            />
          </label>

          <label className="space-y-1 text-xs">
            <div className="flex items-center justify-between">
              <span className="font-medium text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                <Gauge className="w-3.5 h-3.5 text-sky-500" />
                Régimen motor (bomba de agua)
              </span>
              <span className="font-mono font-bold tabular-nums text-slate-900 dark:text-slate-100">
                {rpm} RPM
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={5000}
              step={100}
              value={rpm}
              onChange={(e) => setRpm(Number(e.target.value))}
              className="w-full accent-sky-600"
            />
          </label>

          <div className="flex flex-wrap items-center gap-1.5 justify-start md:justify-end">
            <button
              type="button"
              onClick={() => {
                setTempC(62);
                setRpm(1100);
                setFanOverride('auto');
              }}
              className="px-2.5 py-1.5 rounded-lg text-[11px] font-medium border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 cursor-pointer"
            >
              Frío (Bypass)
            </button>
            <button
              type="button"
              onClick={() => {
                setTempC(91);
                setRpm(2200);
                setFanOverride('auto');
              }}
              className="px-2.5 py-1.5 rounded-lg text-[11px] font-medium border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 cursor-pointer"
            >
              Ideal 91 °C
            </button>
            <button
              type="button"
              onClick={() => {
                setTempC(99);
                setRpm(2800);
                setFanOverride('auto');
              }}
              className="px-2.5 py-1.5 rounded-lg text-[11px] font-medium border border-sky-300 dark:border-sky-800 bg-sky-50 dark:bg-sky-950/40 text-sky-700 dark:text-sky-300 cursor-pointer"
            >
              Ventilador 99 °C
            </button>
            <button
              type="button"
              onClick={() =>
                setFanOverride((cur) => (cur === 'auto' ? 'on' : cur === 'on' ? 'off' : 'auto'))
              }
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-semibold border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 cursor-pointer"
              title="Alternar control del electroventilador"
            >
              <Fan className={`w-3.5 h-3.5 ${fanRunning ? 'text-sky-500 animate-rotor-spin' : 'text-slate-400'}`} />
              <span>
                {fanOverride === 'auto'
                  ? 'Vent: Auto'
                  : fanOverride === 'on'
                  ? 'Vent: Forzado ON'
                  : 'Vent: OFF'}
              </span>
            </button>
          </div>
        </div>
      </section>

      {/* Main Split: Animated Diagram + Component Guide & Telemetry */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        {/* Interactive Flow Diagram */}
        <section className="lg:col-span-8 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 mb-3 border-b border-slate-200 dark:border-slate-800 text-xs">
            <div className="flex flex-wrap items-center gap-4">
              <span className="inline-flex items-center gap-1.5 font-medium text-slate-700 dark:text-slate-300">
                <span className="w-3 h-1.5 rounded bg-red-500" />
                Refrigerante caliente (salida motor)
              </span>
              <span className="inline-flex items-center gap-1.5 font-medium text-slate-700 dark:text-slate-300">
                <span className="w-3 h-1.5 rounded bg-sky-500" />
                Retorno enfriado (hacia bomba)
              </span>
              <span className="inline-flex items-center gap-1.5 font-medium text-slate-700 dark:text-slate-300">
                <span className="w-3 h-1.5 rounded bg-amber-500" />
                Derivación Bypass (&lt; 88 °C)
              </span>
            </div>
            <span className="font-mono text-[11px] text-slate-500 dark:text-slate-400">
              Haz clic en cualquier pieza (1–9)
            </span>
          </div>

          <div className="w-full overflow-x-auto">
            <svg viewBox="0 0 920 500" className="w-full min-w-[680px] h-auto select-none">
              <defs>
                <marker id="arrow-red" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse">
                  <path d="M 0 1 L 10 5 L 0 9 z" fill="#ef4444" />
                </marker>
                <marker id="arrow-blue" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse">
                  <path d="M 0 1 L 10 5 L 0 9 z" fill="#0ea5e9" />
                </marker>
                <marker id="arrow-amber" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse">
                  <path d="M 0 1 L 10 5 L 0 9 z" fill="#f59e0b" />
                </marker>
              </defs>

              {/* Soft Technical Background Grid */}
              <rect x="0" y="0" width="920" height="500" rx="12" className="fill-slate-50 dark:fill-slate-950" />

              {/* HOSES & PIPING CASINGS */}
              {/* Upper Radiator Hose (Thermostat -> Radiator Top) */}
              <path
                d="M 480 120 C 520 68, 635 68, 685 112"
                fill="none"
                stroke="#334155"
                strokeWidth="16"
                strokeLinecap="round"
              />
              {/* Lower Radiator Hose (Radiator Bottom -> Water Pump) */}
              <path
                d="M 695 340 L 695 408 C 695 432, 675 436, 630 436 L 245 436 C 210 436, 198 418, 198 378 L 198 320"
                fill="none"
                stroke="#334155"
                strokeWidth="16"
                strokeLinecap="round"
              />
              {/* Bypass Hose (Thermostat -> Water Pump when cold) */}
              <path
                d="M 418 148 L 350 148 C 315 148, 305 168, 305 205 L 232 252"
                fill="none"
                stroke="#475569"
                strokeWidth="12"
                strokeLinecap="round"
              />
              {/* Engine Jacket Feed (Water Pump -> Block) */}
              <path
                d="M 235 280 L 320 280"
                fill="none"
                stroke="#334155"
                strokeWidth="14"
                strokeLinecap="round"
              />
              {/* Reservoir Overflow & Return Hose */}
              <path
                d="M 672 95 C 580 42, 320 42, 165 88"
                fill="none"
                stroke="#475569"
                strokeWidth="6"
                strokeLinecap="round"
              />
              <path
                d="M 118 142 L 118 278 L 165 278"
                fill="none"
                stroke="#475569"
                strokeWidth="8"
                strokeLinecap="round"
              />
              {/* Cabin Heater Core Loop (from Cylinder Head -> Heater Core -> Return to Pump) */}
              <path
                d="M 555 210 L 605 210 C 625 210, 632 224, 632 255 L 632 365"
                fill="none"
                stroke="#475569"
                strokeWidth="9"
                strokeLinecap="round"
              />
              <path
                d="M 548 410 L 420 410 C 375 410, 290 410, 215 316"
                fill="none"
                stroke="#475569"
                strokeWidth="9"
                strokeLinecap="round"
              />

              {/* ANIMATED COOLANT STREAMS */}
              {/* 1. Pump -> Block Water Jackets (Always blue/cool intake when RPM > 0) */}
              <path
                d="M 235 280 L 320 280"
                fill="none"
                stroke="#0ea5e9"
                strokeWidth="7"
                strokeDasharray="10 10"
                markerEnd="url(#arrow-blue)"
                style={isRunning ? { animation: `flow-dash ${flowDuration} linear infinite` } : undefined}
              />

              {/* 2. Reservoir feed to pump suction */}
              <path
                d="M 118 142 L 118 278 L 165 278"
                fill="none"
                stroke="#38bdf8"
                strokeWidth="4"
                strokeOpacity={0.75}
                strokeDasharray="8 10"
                style={isRunning ? { animation: `flow-dash ${flowDuration} linear infinite` } : undefined}
              />

              {/* 3. Bypass Flow (Active when thermostat is closed or partially open) */}
              {thermostatOpenPct < 90 && (
                <path
                  d="M 418 148 L 350 148 C 315 148, 305 168, 305 205 L 232 252"
                  fill="none"
                  stroke="#f59e0b"
                  strokeWidth="6"
                  strokeDasharray="10 10"
                  markerEnd="url(#arrow-amber)"
                  style={isRunning ? { animation: `flow-dash ${flowDuration} linear infinite` } : undefined}
                />
              )}

              {/* 4. Upper Hose Hot Flow (Active when thermostat opens >= 86 °C) */}
              {radiatorActive && (
                <path
                  d="M 480 120 C 520 68, 635 68, 685 112"
                  fill="none"
                  stroke="#ef4444"
                  strokeWidth="8"
                  strokeDasharray="12 10"
                  markerEnd="url(#arrow-red)"
                  style={{ animation: `flow-dash ${flowDuration} linear infinite` }}
                />
              )}

              {/* 5. Lower Hose Cooled Return Flow */}
              {radiatorActive && (
                <path
                  d="M 695 340 L 695 408 C 695 432, 675 436, 630 436 L 245 436 C 210 436, 198 418, 198 378 L 198 320"
                  fill="none"
                  stroke="#0ea5e9"
                  strokeWidth="8"
                  strokeDasharray="12 10"
                  markerEnd="url(#arrow-blue)"
                  style={{ animation: `flow-dash ${flowDuration} linear infinite` }}
                />
              )}

              {/* 6. Cabin Heater Flow */}
              {isRunning && (
                <>
                  <path
                    d="M 555 210 L 605 210 C 625 210, 632 224, 632 255 L 632 365"
                    fill="none"
                    stroke={tempC >= 70 ? '#ef4444' : '#f59e0b'}
                    strokeWidth="4.5"
                    strokeDasharray="8 10"
                    style={{ animation: `flow-dash ${flowDuration} linear infinite` }}
                  />
                  <path
                    d="M 548 410 L 420 410 C 375 410, 290 410, 215 316"
                    fill="none"
                    stroke="#38bdf8"
                    strokeWidth="4.5"
                    strokeDasharray="8 10"
                    style={{ animation: `flow-dash ${flowDuration} linear infinite` }}
                  />
                </>
              )}

              {/* COMPONENT 1: EXPANSION RESERVOIR */}
              <g onClick={() => setSelectedNum(1)} className="cursor-pointer">
                <rect
                  x="62"
                  y="54"
                  width="110"
                  height="88"
                  rx="12"
                  fill={selectedNum === 1 ? '#e0f2fe' : '#f8fafc'}
                  stroke={selectedNum === 1 ? '#0284c7' : '#64748b'}
                  strokeWidth={selectedNum === 1 ? 3 : 2}
                />
                <rect x="70" y="96" width="94" height="38" rx="6" fill="#22c55e" fillOpacity="0.65" />
                <rect x="98" y="42" width="38" height="14" rx="4" fill="#1e293b" />
                <text x="117" y="79" textAnchor="middle" fontSize="10" fontWeight="700" fill="#0f172a">
                  Depósito
                </text>
                <text x="117" y="120" textAnchor="middle" fontSize="9" fontFamily="monospace" fill="#064e3b">
                  NIVEL OK
                </text>
                <circle cx="62" cy="54" r="11" fill="#0284c7" />
                <text x="62" y="58" textAnchor="middle" fontSize="11" fontWeight="700" fill="#fff">
                  1
                </text>
              </g>

              {/* COMPONENT 2: WATER PUMP */}
              <g onClick={() => setSelectedNum(2)} className="cursor-pointer">
                <circle
                  cx="198"
                  cy="280"
                  r="40"
                  fill={selectedNum === 2 ? '#e0f2fe' : '#cbd5e1'}
                  stroke={selectedNum === 2 ? '#0284c7' : '#475569'}
                  strokeWidth={selectedNum === 2 ? 3 : 2}
                />
                <g transform="translate(198,280)">
                  <g className={isRunning ? 'animate-rotor-spin' : ''} style={{ transformBox: 'view-box', transformOrigin: '0px 0px' }}>
                    <path
                      d="M 0 -26 L 6 -6 L 26 0 L 6 6 L 0 26 L -6 6 L -26 0 L -6 -6 Z"
                      fill="#0284c7"
                    />
                  </g>
                </g>
                <circle cx="198" cy="280" r="7" fill="#0f172a" />
                <text x="198" y="336" textAnchor="middle" fontSize="11" fontWeight="700" className="fill-slate-800 dark:fill-slate-200">
                  Bomba de agua
                </text>
                <circle cx="164" cy="248" r="11" fill="#0284c7" />
                <text x="164" y="252" textAnchor="middle" fontSize="11" fontWeight="700" fill="#fff">
                  2
                </text>
              </g>

              {/* COMPONENT 8: ENGINE BLOCK + CYLINDER HEAD + WATER JACKETS */}
              <g onClick={() => setSelectedNum(8)} className="cursor-pointer">
                <rect
                  x="320"
                  y="182"
                  width="238"
                  height="168"
                  rx="12"
                  fill={selectedNum === 8 ? '#e2e8f0' : '#cbd5e1'}
                  stroke={selectedNum === 8 ? '#0284c7' : '#475569'}
                  strokeWidth={selectedNum === 8 ? 3 : 2}
                />
                {/* Water jacket channels */}
                <rect
                  x="332"
                  y="196"
                  width="214"
                  height="140"
                  rx="8"
                  fill={tempC >= 95 ? '#fca5a5' : tempC >= 80 ? '#fde68a' : '#bae6fd'}
                  stroke="#0284c7"
                  strokeWidth="1.5"
                />
                {/* 4 Cylinders */}
                {[360, 412, 464, 516].map((cx, idx) => (
                  <g key={idx}>
                    <rect x={cx - 18} y="216" width="36" height="96" rx="4" fill="#334155" stroke="#0f172a" strokeWidth="1.5" />
                    <rect x={cx - 14} y="242" width="28" height="34" rx="2" fill="#94a3b8" />
                  </g>
                ))}
                {/* Internal flow arrows inside jackets */}
                <text x="439" y="209" textAnchor="middle" fontSize="10" fontWeight="700" fill="#0f172a">
                  Camisas de agua (4 cilindros · {tempC} °C)
                </text>
                <circle cx="320" cy="182" r="11" fill="#0284c7" />
                <text x="320" y="186" textAnchor="middle" fontSize="11" fontWeight="700" fill="#fff">
                  8
                </text>
              </g>

              {/* COMPONENT 3: THERMOSTAT HOUSING */}
              <g onClick={() => setSelectedNum(3)} className="cursor-pointer">
                <rect
                  x="412"
                  y="102"
                  width="76"
                  height="64"
                  rx="10"
                  fill={thermostatOpenPct > 0 ? '#fee2e2' : '#fef3c7'}
                  stroke={selectedNum === 3 ? '#0284c7' : thermostatOpenPct > 0 ? '#dc2626' : '#d97706'}
                  strokeWidth={selectedNum === 3 ? 3 : 2}
                />
                {/* Valve disc indicator */}
                <line
                  x1="432"
                  y1={thermostatOpenPct > 0 ? 116 : 132}
                  x2="468"
                  y2={thermostatOpenPct > 0 ? 116 : 132}
                  stroke="#0f172a"
                  strokeWidth="4"
                  strokeLinecap="round"
                />
                <text x="450" y="148" textAnchor="middle" fontSize="10" fontWeight="700" fill="#0f172a">
                  Termostato
                </text>
                <text x="450" y="160" textAnchor="middle" fontSize="9" fontFamily="monospace" fill={thermostatOpenPct > 0 ? '#b91c1c' : '#92400e'}>
                  {thermostatOpenPct > 0 ? `ABIERTO ${thermostatOpenPct}%` : 'CERRADO (Bypass)'}
                </text>
                <circle cx="412" cy="102" r="11" fill="#0284c7" />
                <text x="412" y="106" textAnchor="middle" fontSize="11" fontWeight="700" fill="#fff">
                  3
                </text>
              </g>

              {/* COMPONENT 5: RADIATOR */}
              <g onClick={() => setSelectedNum(5)} className="cursor-pointer">
                <defs>
                  <linearGradient id="rad-grad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor={radiatorActive ? '#ef4444' : '#64748b'} stopOpacity="0.85" />
                    <stop offset="50%" stopColor={radiatorActive ? '#f59e0b' : '#64748b'} stopOpacity="0.55" />
                    <stop offset="100%" stopColor={radiatorActive ? '#0ea5e9' : '#64748b'} stopOpacity="0.85" />
                  </linearGradient>
                </defs>
                {/* Radiator Core */}
                <rect
                  x="685"
                  y="108"
                  width="115"
                  height="236"
                  rx="8"
                  fill="url(#rad-grad)"
                  stroke={selectedNum === 5 ? '#0284c7' : '#334155'}
                  strokeWidth={selectedNum === 5 ? 3 : 2}
                />
                {/* Radiator fins */}
                {[136, 162, 188, 214, 240, 266, 292, 318].map((ry) => (
                  <line key={ry} x1="695" y1={ry} x2="790" y2={ry} stroke="#0f172a" strokeOpacity="0.35" strokeWidth="2" />
                ))}
                <text x="742" y="96" textAnchor="middle" fontSize="11" fontWeight="700" className="fill-slate-800 dark:fill-slate-200">
                  Radiador
                </text>
                <circle cx="800" cy="108" r="11" fill="#0284c7" />
                <text x="800" y="112" textAnchor="middle" fontSize="11" fontWeight="700" fill="#fff">
                  5
                </text>
              </g>

              {/* COMPONENT 4: RADIATOR CAP */}
              <g onClick={() => setSelectedNum(4)} className="cursor-pointer">
                <rect
                  x="662"
                  y="84"
                  width="38"
                  height="20"
                  rx="4"
                  fill="#e2e8f0"
                  stroke={selectedNum === 4 ? '#0284c7' : '#334155'}
                  strokeWidth={selectedNum === 4 ? 3 : 2}
                />
                <text x="681" y="98" textAnchor="middle" fontSize="8" fontFamily="monospace" fontWeight="700" fill="#dc2626">
                  1.1b
                </text>
                <circle cx="655" cy="84" r="10" fill="#0284c7" />
                <text x="655" y="88" textAnchor="middle" fontSize="10" fontWeight="700" fill="#fff">
                  4
                </text>
              </g>

              {/* COMPONENT 6: ELECTROVENTILADOR + AIRFLOW ARROWS */}
              <g onClick={() => setSelectedNum(6)} className="cursor-pointer">
                <circle
                  cx="742"
                  cy="226"
                  r="48"
                  fill="#0f172a"
                  fillOpacity="0.88"
                  stroke={selectedNum === 6 ? '#38bdf8' : fanRunning ? '#0ea5e9' : '#475569'}
                  strokeWidth={selectedNum === 6 ? 3 : 2}
                />
                <g transform="translate(742,226)">
                  <g
                    className={fanRunning ? 'animate-rotor-spin' : ''}
                    style={{ transformBox: 'view-box', transformOrigin: '0px 0px' }}
                  >
                    {[0, 60, 120, 180, 240, 300].map((deg) => (
                      <path
                        key={deg}
                        transform={`rotate(${deg})`}
                        d="M 0 -6 C 12 -18, 18 -34, 4 -40 C -8 -36, -6 -16, 0 -6 Z"
                        fill={fanRunning ? '#38bdf8' : '#94a3b8'}
                      />
                    ))}
                  </g>
                </g>
                <circle cx="742" cy="226" r="9" fill="#e2e8f0" />
                <rect x="688" y="282" width="108" height="19" rx="5" fill="#0f172a" fillOpacity="0.9" />
                <text x="742" y="295" textAnchor="middle" fontSize="9.5" fontWeight="700" fill={fanRunning ? '#38bdf8' : '#cbd5e1'}>
                  {fanRunning ? 'VENTILADOR ON' : 'VENTILADOR OFF'}
                </text>

                {/* Airflow Arrows pulling ambient air across radiator when fan is active */}
                {fanRunning && (
                  <g>
                    {[182, 226, 270].map((ay) => (
                      <line
                        key={ay}
                        x1="806"
                        y1={ay}
                        x2="894"
                        y2={ay}
                        stroke="#38bdf8"
                        strokeWidth="4"
                        strokeDasharray="8 6"
                        markerEnd="url(#arrow-blue)"
                        style={{ animation: 'flow-dash 0.7s linear infinite' }}
                      />
                    ))}
                    <text x="854" y="162" textAnchor="middle" fontSize="10" fontWeight="700" className="fill-sky-600 dark:fill-sky-400">
                      Flujo de aire
                    </text>
                  </g>
                )}

                <circle cx="792" cy="264" r="11" fill="#0284c7" />
                <text x="792" y="268" textAnchor="middle" fontSize="11" fontWeight="700" fill="#fff">
                  6
                </text>
              </g>

              {/* COMPONENT 9: CABIN HEATER CORE */}
              <g onClick={() => setSelectedNum(9)} className="cursor-pointer">
                <rect
                  x="550"
                  y="366"
                  width="112"
                  height="52"
                  rx="8"
                  fill="#fed7aa"
                  stroke={selectedNum === 9 ? '#0284c7' : '#ea580c'}
                  strokeWidth={selectedNum === 9 ? 3 : 2}
                />
                <text x="606" y="390" textAnchor="middle" fontSize="10" fontWeight="700" fill="#7c2d12">
                  Núcleo Calefactor
                </text>
                <text x="606" y="405" textAnchor="middle" fontSize="9" fill="#9a3412">
                  Calor de cabina
                </text>
                <circle cx="550" cy="366" r="11" fill="#0284c7" />
                <text x="550" y="370" textAnchor="middle" fontSize="11" fontWeight="700" fill="#fff">
                  9
                </text>
              </g>

              {/* COMPONENT 7 CALLOUT ON HOSES */}
              <g onClick={() => setSelectedNum(7)} className="cursor-pointer">
                <circle cx="585" cy="88" r="11" fill="#0284c7" />
                <text x="585" y="92" textAnchor="middle" fontSize="11" fontWeight="700" fill="#fff">
                  7
                </text>
                <text x="585" y="68" textAnchor="middle" fontSize="10" fontWeight="600" className="fill-slate-700 dark:fill-slate-300">
                  Mangueras
                </text>
              </g>
            </svg>
          </div>
        </section>

        {/* Right Column: Live Hydraulic Telemetry & Component Selector */}
        <aside className="lg:col-span-4 space-y-4">
          <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-2.5">
            <h4 className="font-display font-semibold text-sm text-slate-900 dark:text-slate-100 flex items-center gap-2">
              <Flame className="w-4 h-4 text-amber-500" />
              <span>Parámetros hidráulicos en vivo</span>
            </h4>
            <div className="divide-y divide-slate-200 dark:divide-slate-800 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-xs">
              <div className="px-3 py-2 flex items-center justify-between">
                <span className="text-slate-600 dark:text-slate-400">Caudal bomba de agua</span>
                <span className="font-mono font-bold tabular-nums">{pumpFlowLpm} L/min</span>
              </div>
              <div className="px-3 py-2 flex items-center justify-between">
                <span className="text-slate-600 dark:text-slate-400">Apertura termostato</span>
                <span className="font-mono font-bold tabular-nums text-amber-600 dark:text-amber-400">
                  {thermostatOpenPct}% ({thermostatOpenPct > 0 ? 'Radiador' : 'Bypass'})
                </span>
              </div>
              <div className="px-3 py-2 flex items-center justify-between">
                <span className="text-slate-600 dark:text-slate-400">Presión tapa radiador</span>
                <span className="font-mono font-bold tabular-nums">{systemPressureBar} bar</span>
              </div>
              <div className="px-3 py-2 flex items-center justify-between">
                <span className="text-slate-600 dark:text-slate-400">Salto térmico ΔT radiador</span>
                <span className="font-mono font-bold tabular-nums text-sky-600 dark:text-sky-400">
                  {deltaTRadiator} °C
                </span>
              </div>
              <div className="px-3 py-2 flex items-center justify-between">
                <span className="text-slate-600 dark:text-slate-400">Electroventilador</span>
                <span className={`font-mono font-bold ${fanRunning ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-500'}`}>
                  {fanRunning ? 'ACTIVO' : 'DETENIDO'}
                </span>
              </div>
            </div>
          </section>

          {/* Clickable 9-part list + Details */}
          <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-3">
            <div className="grid grid-cols-3 gap-1.5">
              {COOLING_PARTS.map((item) => (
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
              <div className="font-display font-semibold text-slate-900 dark:text-slate-100">
                {selectedInfo.num}. {selectedInfo.name}
              </div>
              <p className="text-slate-600 dark:text-slate-300 leading-relaxed">
                {selectedInfo.role}
              </p>
              <div className="pt-1.5 border-t border-slate-200 dark:border-slate-800 space-y-1">
                <div className="text-[11px] font-medium text-red-700 dark:text-red-400 flex items-start gap-1.5">
                  <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                  <span>Falla: {selectedInfo.faultImpact}</span>
                </div>
                <div className="text-[11px] font-medium text-emerald-700 dark:text-emerald-400 flex items-start gap-1.5">
                  <Wind className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                  <span>Mantención: {selectedInfo.check}</span>
                </div>
              </div>
            </div>
          </section>
        </aside>
      </div>
    </div>
  );
}
