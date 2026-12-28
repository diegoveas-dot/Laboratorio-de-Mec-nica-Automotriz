import React from 'react';
import {
  getControlActionLabel,
  getTurnLeverPosition,
  isBreakerClosed,
  isControlClosed,
} from '../engine/circuitSolver';
import { BoardPart, SimulationNet } from '../types/automotive';

interface PartArtworkProps {
  part: BoardPart;
  running: boolean;
  sim: SimulationNet | null;
  coils: Record<number, boolean>;
  inputs: Record<number, boolean | string | number>;
  trips: Record<number, string>;
  onToggleControl?: (part: BoardPart) => void;
  onSelectControlValue?: (part: BoardPart, value: string) => void;
  onMomentary?: (part: BoardPart, down: boolean) => void;
}

export function PartArtwork({
  part,
  running,
  sim,
  coils,
  inputs,
  trips,
  onToggleControl,
  onSelectControlValue,
  onMomentary,
}: PartArtworkProps) {
  const stopProp = (e: React.SyntheticEvent) => e.stopPropagation();

  if (part.type === 'source') {
    const volts = Number(part.params?.output ?? 12);
    const ah = Number(part.params?.capacity ?? 60);
    const shorted = running && !!sim?.short;
    return (
      <div className="flex flex-col items-center py-1 select-none">
        <svg viewBox="0 0 120 68" className="w-32 h-15 pointer-events-none">
          <rect x="22" y="6" width="14" height="9" rx="2" fill="#dc2626" />
          <rect x="84" y="6" width="14" height="9" rx="2" fill="#334155" />
          <rect x="10" y="14" width="100" height="9" rx="2.5" fill="#1e293b" />
          {[38, 48, 58, 68, 78].map((cx) => (
            <rect key={cx} x={cx - 3} y="12" width="6" height="3" rx="1" fill="#475569" />
          ))}
          <rect
            x="12"
            y="22"
            width="96"
            height="40"
            rx="5"
            className="fill-slate-800 dark:fill-slate-950 stroke-slate-500 dark:stroke-slate-600"
            strokeWidth="1.8"
          />
          <text x="29" y="37" fill="#f87171" fontSize="11" fontWeight="800" textAnchor="middle">
            +
          </text>
          <text x="91" y="37" fill="#94a3b8" fontSize="12" fontWeight="800" textAnchor="middle">
            −
          </text>
          <rect x="38" y="30" width="44" height="22" rx="3" fill="#0f172a" stroke="#334155" strokeWidth="1" />
          <text
            x="60"
            y="41"
            fill={shorted ? '#f87171' : '#38bdf8'}
            fontSize="10"
            fontFamily="monospace"
            fontWeight="700"
            textAnchor="middle"
          >
            {volts} V
          </text>
          <text
            x="60"
            y="50"
            fill="#94a3b8"
            fontSize="7.5"
            fontFamily="monospace"
            textAnchor="middle"
          >
            {ah} Ah CC
          </text>
        </svg>
      </div>
    );
  }

  if (part.type === 'breaker') {
    const blown = !!trips[part.id];
    const closed = isBreakerClosed(part, inputs[part.id], trips[part.id]);
    const amp = Number(part.params?.amperes ?? 15);
    const fuseColor =
      amp <= 7.5
        ? '#92400e'
        : amp <= 10
        ? '#dc2626'
        : amp <= 15
        ? '#2563eb'
        : amp <= 20
        ? '#eab308'
        : amp <= 30
        ? '#16a34a'
        : '#f97316';

    return (
      <div className="flex flex-col items-center gap-1.5 py-1 select-none">
        <svg viewBox="0 0 116 58" className="w-28 h-13 pointer-events-none">
          <rect x="33" y="36" width="11" height="16" rx="1.5" fill="#cbd5e1" stroke="#475569" strokeWidth="1" />
          <rect x="72" y="36" width="11" height="16" rx="1.5" fill="#cbd5e1" stroke="#475569" strokeWidth="1" />
          <rect
            x="22"
            y="7"
            width="72"
            height="31"
            rx="5"
            fill={fuseColor}
            fillOpacity="0.92"
            stroke="#0f172a"
            strokeWidth="1.5"
          />
          <rect x="34" y="18" width="48" height="14" rx="2" fill="#0f172a" fillOpacity="0.28" />
          {blown ? (
            <path
              d="M38 29 L51 22 M64 25 L77 29"
              stroke="#fef08a"
              strokeWidth="2.6"
              strokeLinecap="round"
            />
          ) : closed ? (
            <path
              d="M38 29 Q58 17 78 29"
              fill="none"
              stroke="#ffffff"
              strokeWidth="2.4"
              strokeLinecap="round"
            />
          ) : (
            <text x="58" y="28" fill="#ffffff" fontSize="8" fontWeight="700" textAnchor="middle">
              RETIRADO
            </text>
          )}
          <text
            x="58"
            y="16"
            fill="#ffffff"
            fontSize="9"
            fontFamily="monospace"
            fontWeight="700"
            textAnchor="middle"
          >
            {amp} A
          </text>
        </svg>
        {onToggleControl && (
          <button
            type="button"
            onPointerDown={stopProp}
            onClick={(e) => {
              e.stopPropagation();
              onToggleControl(part);
            }}
            className={`px-2.5 py-1 rounded-md text-[11px] font-medium border transition-colors cursor-pointer ${
              blown
                ? 'border-red-400 bg-red-50 dark:bg-red-950/60 text-red-700 dark:text-red-300'
                : 'border-slate-300 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700'
            }`}
          >
            {getControlActionLabel(part, inputs, trips)}
          </button>
        )}
      </div>
    );
  }

  if (part.type === 'switch') {
    const closed = isControlClosed(part, inputs);
    return (
      <div className="flex flex-col items-center gap-1.5 py-1 select-none">
        <svg viewBox="0 0 116 48" className="w-28 h-11 pointer-events-none">
          <rect
            x="10"
            y="8"
            width="96"
            height="32"
            rx="6"
            className="fill-slate-100 dark:fill-slate-800 stroke-slate-300 dark:stroke-slate-700"
            strokeWidth="1.4"
          />
          <line x1="20" y1="26" x2="40" y2="26" className="stroke-slate-700 dark:stroke-slate-300" strokeWidth="2.5" />
          <line x1="76" y1="26" x2="96" y2="26" className="stroke-slate-700 dark:stroke-slate-300" strokeWidth="2.5" />
          <circle cx="40" cy="26" r="3.5" className="fill-sky-600 dark:fill-sky-400" />
          <circle cx="76" cy="26" r="3.5" className="fill-sky-600 dark:fill-sky-400" />
          <line
            x1="40"
            y1="26"
            x2={closed ? 76 : 69}
            y2={closed ? 26 : 13}
            stroke={closed ? '#16a34a' : '#f59e0b'}
            strokeWidth="3.2"
            strokeLinecap="round"
          />
        </svg>
        {onToggleControl && (
          <button
            type="button"
            onPointerDown={stopProp}
            onClick={(e) => {
              e.stopPropagation();
              onToggleControl(part);
            }}
            className={`px-2.5 py-1 rounded-md text-[11px] font-medium border transition-colors cursor-pointer ${
              closed
                ? 'border-emerald-500/50 bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300'
                : 'border-slate-300 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700'
            }`}
          >
            {closed ? 'Llave cerrada (ON)' : 'Llave abierta (OFF)'}
          </button>
        )}
      </div>
    );
  }

  if (part.type === 'flasherRelay') {
    const armed = running && !!sim && !sim.error && !!sim.flasherArmed?.[part.id];
    const pulsing = armed && !!coils[part.id];

    return (
      <div className="flex flex-col items-center py-1 select-none">
        <svg viewBox="0 0 120 62" className="w-30 h-14 pointer-events-none">
          <rect
            x="16"
            y="8"
            width="88"
            height="46"
            rx="6"
            className="fill-slate-800 dark:fill-slate-950 stroke-slate-500 dark:stroke-slate-600"
            strokeWidth="1.8"
          />
          <text
            x="38"
            y="22"
            fill="#cbd5e1"
            fontSize="7.5"
            fontFamily="monospace"
            fontWeight="700"
          >
            CF13
          </text>
          <text
            x="38"
            y="31"
            fill="#94a3b8"
            fontSize="6"
            fontFamily="monospace"
          >
            DESTELLADOR
          </text>
          {/* LED indicator: only blinks when a directional/hazard load closes 49a */}
          <circle
            cx="26"
            cy="24"
            r="5"
            fill={pulsing ? '#f59e0b' : armed ? '#78350f' : '#334155'}
            stroke={pulsing ? '#fef08a' : '#475569'}
            strokeWidth="1.5"
          />
          {/* Contact visual 49 -> 49a */}
          <line x1="28" y1="43" x2="48" y2="43" stroke="#94a3b8" strokeWidth="2" />
          <line x1="74" y1="43" x2="94" y2="43" stroke="#94a3b8" strokeWidth="2" />
          <circle cx="48" cy="43" r="2.5" fill="#f8fafc" />
          <circle cx="74" cy="43" r="2.5" fill="#f8fafc" />
          <line
            x1="48"
            y1="43"
            x2={pulsing ? 74 : 68}
            y2={pulsing ? 43 : 35}
            stroke={pulsing ? '#22c55e' : '#eab308'}
            strokeWidth="2.6"
            strokeLinecap="round"
          />
          <text x="27" y="45" fill="#94a3b8" fontSize="6" fontFamily="monospace" textAnchor="end">
            49
          </text>
          <text x="96" y="45" fill="#94a3b8" fontSize="6" fontFamily="monospace">
            49a
          </text>
        </svg>
      </div>
    );
  }

  if (part.type === 'turnLever') {
    const pos = getTurnLeverPosition(part, inputs);
    const vIn = running && sim && !sim.error ? sim.rail(part.id, '49a') : 0;
    const energized = vIn !== 0;
    const tiltDeg = pos === 'Izquierda' ? -24 : pos === 'Derecha' ? 24 : 0;

    return (
      <div className="flex flex-col items-center gap-1.5 py-1 select-none">
        <svg viewBox="0 0 120 46" className="w-30 h-11 pointer-events-none">
          <rect
            x="10"
            y="5"
            width="100"
            height="36"
            rx="6"
            className="fill-slate-100 dark:fill-slate-800 stroke-slate-300 dark:stroke-slate-700"
            strokeWidth="1.4"
          />
          {/* Left arrow */}
          <path
            d="M28 23 L36 17 V29 Z"
            fill={pos === 'Izquierda' ? (energized ? '#22c55e' : '#f59e0b') : '#64748b'}
          />
          {/* Right arrow */}
          <path
            d="M92 23 L84 17 V29 Z"
            fill={pos === 'Derecha' ? (energized ? '#22c55e' : '#f59e0b') : '#64748b'}
          />
          {/* Column hub & rotating stalk */}
          <g transform={`translate(60, 29) rotate(${tiltDeg})`}>
            <rect x="-3" y="-20" width="6" height="20" rx="2.5" fill="#334155" />
            <circle cx="0" cy="-20" r="4.5" fill="#f59e0b" stroke="#0f172a" strokeWidth="1" />
          </g>
          <circle cx="60" cy="29" r="6" fill="#1e293b" stroke="#64748b" strokeWidth="1.5" />
        </svg>
        <div
          className="inline-flex rounded-md border border-slate-300 dark:border-slate-700 overflow-hidden bg-slate-100 dark:bg-slate-800"
          onPointerDown={stopProp}
        >
          {(['Izquierda', 'Neutro', 'Derecha'] as const).map((opt) => {
            const active = pos === opt;
            const shortLabel = opt === 'Izquierda' ? 'IZQ' : opt === 'Neutro' ? 'N' : 'DER';
            return (
              <button
                key={opt}
                type="button"
                onPointerDown={stopProp}
                onClick={(e) => {
                  e.stopPropagation();
                  onSelectControlValue?.(part, opt);
                }}
                className={`px-2.5 py-0.5 text-[11px] font-semibold transition-colors cursor-pointer ${
                  active
                    ? opt === 'Neutro'
                      ? 'bg-slate-700 text-white dark:bg-slate-200 dark:text-slate-950'
                      : 'bg-amber-500 text-slate-950'
                    : 'text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                }`}
              >
                {shortLabel}
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  if (part.type === 'hazardSwitch') {
    const active = isControlClosed(part, inputs);
    const energized = running && sim && !sim.error && sim.rail(part.id, '49a') !== 0;
    const glowing = active && energized;

    return (
      <div className="flex flex-col items-center gap-1.5 py-1 select-none">
        <svg viewBox="0 0 116 46" className="w-28 h-11 pointer-events-none">
          <rect
            x="22"
            y="4"
            width="72"
            height="38"
            rx="7"
            fill="#1e293b"
            stroke="#475569"
            strokeWidth="1.6"
          />
          <rect
            x="33"
            y="8"
            width="50"
            height="30"
            rx="5"
            fill={glowing ? '#ef4444' : active ? '#dc2626' : '#991b1b'}
            stroke={glowing ? '#fde047' : '#7f1d1d'}
            strokeWidth={glowing ? 2 : 1.4}
          />
          {/* Concentric hazard warning triangles */}
          <polygon
            points="58,13 69,32 47,32"
            fill="none"
            stroke="#ffffff"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <polygon
            points="58,19 64,29 52,29"
            fill="none"
            stroke={glowing ? '#fef08a' : '#fecaca'}
            strokeWidth="1.3"
            strokeLinejoin="round"
          />
        </svg>
        {onToggleControl && (
          <button
            type="button"
            onPointerDown={stopProp}
            onClick={(e) => {
              e.stopPropagation();
              onToggleControl(part);
            }}
            className={`px-2.5 py-1 rounded-md text-[11px] font-semibold border transition-colors cursor-pointer ${
              active
                ? 'border-red-500 bg-red-600 text-white hover:bg-red-700'
                : 'border-slate-300 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700'
            }`}
          >
            {active ? 'Emergencia ON △' : 'Emergencia OFF'}
          </button>
        )}
      </div>
    );
  }

  if (part.type === 'start' || part.type === 'stop') {
    const isStart = part.type === 'start';
    const pressed = !!inputs[part.id];
    const conducting = isStart ? pressed : !pressed;
    return (
      <div className="flex flex-col items-center gap-1.5 py-1 select-none">
        <svg viewBox="0 0 116 46" className="w-28 h-10 pointer-events-none">
          <line x1="16" y1="25" x2="42" y2="25" className="stroke-slate-700 dark:stroke-slate-300" strokeWidth="2.5" />
          <line x1="74" y1="25" x2="100" y2="25" className="stroke-slate-700 dark:stroke-slate-300" strokeWidth="2.5" />
          <circle cx="42" cy="25" r="3" className="fill-slate-500 dark:fill-slate-300" />
          <circle cx="74" cy="25" r="3" className="fill-slate-500 dark:fill-slate-300" />
          <line
            x1="42"
            y1={conducting ? 25 : 14}
            x2="74"
            y2={conducting ? 25 : 14}
            stroke={conducting ? '#16a34a' : '#ef4444'}
            strokeWidth="3"
            strokeLinecap="round"
          />
          <line x1="58" y1="6" x2="58" y2={conducting ? 22 : 14} stroke="#94a3b8" strokeWidth="2" />
          <rect x="49" y="4" width="18" height="4" rx="1.5" fill={isStart ? '#16a34a' : '#dc2626'} />
        </svg>
        {onMomentary && (
          <button
            type="button"
            onPointerDown={(e) => {
              e.stopPropagation();
              onMomentary(part, true);
            }}
            onPointerUp={(e) => {
              e.stopPropagation();
              onMomentary(part, false);
            }}
            onPointerLeave={() => onMomentary(part, false)}
            className={`px-3 py-1 rounded-md text-[11px] font-semibold text-white transition-colors cursor-pointer ${
              isStart
                ? pressed
                  ? 'bg-emerald-700'
                  : 'bg-emerald-600 hover:bg-emerald-700'
                : pressed
                ? 'bg-red-700'
                : 'bg-red-600 hover:bg-red-700'
            }`}
          >
            {isStart ? 'Mantener arranque 50' : 'Pulsar corte NC'}
          </button>
        )}
      </div>
    );
  }

  if (part.type === 'contactor') {
    const active = running && !!coils[part.id];
    return (
      <div className="flex flex-col items-center py-1 select-none">
        <svg viewBox="0 0 120 62" className="w-30 h-14 pointer-events-none">
          <rect
            x="12"
            y="6"
            width="96"
            height="50"
            rx="6"
            className="fill-slate-200 dark:fill-slate-800 stroke-slate-400 dark:stroke-slate-600"
            strokeWidth="1.8"
          />
          <rect
            x="20"
            y="16"
            width="28"
            height="30"
            rx="3"
            fill={active ? '#0284c7' : '#475569'}
          />
          <path d="M24 22 H44 M24 28 H44 M24 34 H44 M24 40 H44" stroke="#f59e0b" strokeWidth="1.5" />
          <text x="34" y="13" className="fill-slate-700 dark:fill-slate-300" fontSize="6.5" fontFamily="monospace" textAnchor="middle">
            86–85
          </text>
          <line
            x1="58"
            y1="31"
            x2="86"
            y2={active ? 19 : 43}
            stroke={active ? '#22c55e' : '#eab308'}
            strokeWidth="2.8"
            strokeLinecap="round"
          />
          <circle cx="58" cy="31" r="3" fill="#e2e8f0" stroke="#334155" strokeWidth="1" />
          <circle cx="86" cy="19" r="3" fill={active ? '#22c55e' : '#64748b'} />
          <circle cx="86" cy="43" r="3" fill={!active ? '#eab308' : '#64748b'} />
          <text x="94" y="21" className="fill-slate-700 dark:fill-slate-300" fontSize="7" fontFamily="monospace">
            87
          </text>
          <text x="94" y="45" className="fill-slate-700 dark:fill-slate-300" fontSize="7" fontFamily="monospace">
            87a
          </text>
        </svg>
      </div>
    );
  }

  if (part.type === 'starterSolenoid') {
    const active = running && !!coils[part.id];
    return (
      <div className="flex flex-col items-center py-1 select-none">
        <svg viewBox="0 0 120 58" className="w-30 h-13 pointer-events-none">
          <rect
            x="12"
            y="14"
            width="68"
            height="30"
            rx="8"
            className="fill-slate-300 dark:fill-slate-800 stroke-slate-500 dark:stroke-slate-600"
            strokeWidth="1.8"
          />
          <rect x="20" y="20" width="38" height="18" rx="3" fill={active ? '#dc2626' : '#475569'} />
          <text x="39" y="32" fill="#ffffff" fontSize="8" fontWeight="700" textAnchor="middle">
            SOL 50
          </text>
          <rect x={active ? 82 : 70} y="24" width="22" height="10" rx="2" fill={active ? '#f59e0b' : '#64748b'} />
          <rect x={active ? 98 : 88} y="19" width="10" height="20" rx="2" fill="#94a3b8" />
        </svg>
      </div>
    );
  }

  if (part.type === 'lamp') {
    const v = running && sim && !sim.error ? sim.voltage(part.id, '56', '31') : null;
    const on = v !== null && v !== 0;
    const colorMap: Record<string, string> = {
      Verde: '#22c55e',
      Rojo: '#ef4444',
      Ámbar: '#f59e0b',
      Azul: '#38bdf8',
    };
    const beam = colorMap[String(part.params?.color || 'Ámbar')] || '#f59e0b';
    return (
      <div className="flex flex-col items-center py-1 select-none">
        <svg viewBox="0 0 116 58" className="w-28 h-13 pointer-events-none">
          <path
            d="M24 14 Q42 10 56 12 L62 46 Q42 48 24 44 Z"
            className="fill-slate-700 dark:fill-slate-800 stroke-slate-500"
            strokeWidth="1.5"
          />
          <ellipse
            cx="62"
            cy="29"
            rx="10"
            ry="18"
            fill={on ? beam : '#334155'}
            fillOpacity={on ? 0.95 : 0.45}
            stroke={on ? beam : '#64748b'}
            strokeWidth="2"
          />
          {on && (
            <g stroke={beam} strokeWidth="2.4" strokeLinecap="round">
              <line x1="76" y1="20" x2="104" y2="12" />
              <line x1="78" y1="29" x2="108" y2="29" />
              <line x1="76" y1="38" x2="104" y2="46" />
            </g>
          )}
        </svg>
      </div>
    );
  }

  if (part.type === 'motor') {
    const v = running && sim && !sim.error ? sim.voltage(part.id, '+', '−') : null;
    const spinning = v !== null && v !== 0;
    const isStarter = part.params?.role === 'Motor de arranque';

    if (isStarter) {
      return (
        <div className="flex flex-col items-center py-1 select-none">
          <svg viewBox="0 0 124 62" className="w-30 h-14 pointer-events-none">
            {/* Motor frame */}
            <rect
              x="16"
              y="18"
              width="66"
              height="30"
              rx="6"
              className="fill-slate-700 dark:fill-slate-800 stroke-slate-500"
              strokeWidth="1.8"
            />
            <rect x="26" y="23" width="44" height="20" rx="2" fill={spinning ? '#b45309' : '#334155'} />
            <text x="48" y="36" fill="#f8fafc" fontSize="7.5" fontFamily="monospace" fontWeight="700" textAnchor="middle">
              M ARRANQ.
            </text>
            {/* Drive end nose cone + shaft + pinion */}
            <path d="M82 22 L98 26 L98 40 L82 44 Z" fill="#94a3b8" stroke="#475569" strokeWidth="1.2" />
            <rect x="98" y="30" width="14" height="6" fill="#cbd5e1" />
            <g className={spinning ? 'animate-rotor-spin' : ''}>
              <circle cx="107" cy="33" r="8" fill={spinning ? '#38bdf8' : '#64748b'} stroke="#0f172a" strokeWidth="1.4" />
              <line x1="107" y1="25" x2="107" y2="41" stroke="#0f172a" strokeWidth="1.5" />
              <line x1="99" y1="33" x2="115" y2="33" stroke="#0f172a" strokeWidth="1.5" />
            </g>
          </svg>
        </div>
      );
    }

    return (
      <div className="flex flex-col items-center py-1 select-none">
        <svg viewBox="0 0 116 60" className="w-28 h-14 pointer-events-none">
          <circle
            cx="58"
            cy="30"
            r="23"
            className="fill-slate-200 dark:fill-slate-800 stroke-slate-500 dark:stroke-slate-500"
            strokeWidth="2.2"
          />
          <g className={spinning ? 'animate-rotor-spin' : ''}>
            <path
              d="M58 11 C65 18 65 24 58 30 C51 24 51 18 58 11 Z M58 49 C51 42 51 36 58 30 C65 36 65 42 58 49 Z M39 30 C46 23 52 23 58 30 C52 37 46 37 39 30 Z M77 30 C70 37 64 37 58 30 C64 23 70 23 77 30 Z"
              fill={spinning ? '#0ea5e9' : '#64748b'}
            />
          </g>
          <circle cx="58" cy="30" r="5" className="fill-slate-900 dark:fill-slate-200" />
        </svg>
      </div>
    );
  }

  if (part.type === 'thermostat') {
    const closed = isControlClosed(part, inputs);
    const sample = Number(part.params?.sample ?? 80);
    const setting = Number(part.params?.setting ?? 95);
    return (
      <div className="flex flex-col items-center gap-1.5 py-1 select-none">
        <div className="flex items-center gap-2 font-mono text-xs tabular-nums">
          <span
            className={`px-2 py-0.5 rounded font-semibold ${
              closed
                ? 'bg-red-100 dark:bg-red-950/60 text-red-700 dark:text-red-300'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
            }`}
          >
            {sample} °C
          </span>
          <span className="text-slate-500 dark:text-slate-400">/ {setting} °C</span>
        </div>
        {onToggleControl && (
          <button
            type="button"
            onPointerDown={stopProp}
            onClick={(e) => {
              e.stopPropagation();
              onToggleControl(part);
            }}
            className={`px-2.5 py-1 rounded-md text-[11px] font-medium border transition-colors cursor-pointer ${
              closed
                ? 'border-amber-500/50 bg-amber-50 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300'
                : 'border-slate-300 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700'
            }`}
          >
            {closed ? 'Enfriar (< umbral)' : 'Calentar (≥ umbral)'}
          </button>
        )}
      </div>
    );
  }

  if (part.type === 'volt') {
    const v = running && sim && !sim.error ? sim.voltage(part.id, 'V', 'COM') : null;
    return (
      <div className="flex flex-col items-center py-1.5 select-none">
        <div className="px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-700 font-mono text-sm font-bold text-emerald-400 tabular-nums">
          {v === null ? '0.0 V' : `${v.toFixed(1)} V`}
        </div>
      </div>
    );
  }

  if (part.type === 'terminal') {
    return (
      <div className="flex flex-col items-center py-1.5 select-none">
        <div className="w-32 h-7 rounded-md bg-slate-200 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 flex items-center justify-between px-2.5">
          <span className="text-[10px] font-mono font-bold text-slate-700 dark:text-slate-200">
            ⏚ MASA 31
          </span>
          <div className="flex items-center gap-1">
            {[0, 1, 2].map((idx) => (
              <span key={idx} className="w-2 h-2 rounded-full bg-amber-500 border border-slate-800" />
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="py-2 text-center font-mono text-xs text-slate-600 dark:text-slate-300">
      {part.type}
    </div>
  );
}
