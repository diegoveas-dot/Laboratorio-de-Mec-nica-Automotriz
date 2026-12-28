import React from 'react';
import {
  AssemblyLevel,
  DetectiveDifficulty,
  DetectiveWorkOrder,
  EngineSystemId,
  LabPartIconKind,
} from '../../types/engineLab';

export function PartVectorIcon({
  kind,
  dimmed = false,
  className = 'w-12 h-12',
}: {
  kind: LabPartIconKind;
  dimmed?: boolean;
  className?: string;
}) {
  const opacity = dimmed ? 'opacity-40 grayscale' : 'opacity-100';
  return (
    <svg
      viewBox="0 0 64 64"
      className={`${className} ${opacity} transition-all shrink-0`}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="metalGrad" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#e2e8f0" />
          <stop offset="55%" stopColor="#94a3b8" />
          <stop offset="100%" stopColor="#475569" />
        </linearGradient>
        <linearGradient id="copperGrad" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#fb923c" />
          <stop offset="100%" stopColor="#c2410c" />
        </linearGradient>
      </defs>

      {kind === 'battery' && (
        <g>
          <rect x="10" y="18" width="44" height="34" rx="4" fill="#1e293b" stroke="#64748b" strokeWidth="2" />
          <rect x="10" y="18" width="44" height="9" rx="3" fill="#334155" />
          <rect x="16" y="12" width="8" height="6" rx="1.5" fill="#ef4444" />
          <rect x="40" y="12" width="8" height="6" rx="1.5" fill="#94a3b8" />
          <text x="20" y="38" fill="#f8fafc" fontSize="9" fontWeight="700" fontFamily="monospace">
            12V
          </text>
          <path d="M18 44h6M21 41v6M39 44h6" stroke="#fb923c" strokeWidth="2" strokeLinecap="round" />
        </g>
      )}

      {kind === 'groundCable' && (
        <g>
          <path
            d="M14 20 C24 20, 26 44, 48 44"
            fill="none"
            stroke="#334155"
            strokeWidth="7"
            strokeLinecap="round"
          />
          <path
            d="M14 20 C24 20, 26 44, 48 44"
            fill="none"
            stroke="#94a3b8"
            strokeWidth="3"
            strokeDasharray="3 3"
            strokeLinecap="round"
          />
          <circle cx="14" cy="20" r="6" fill="url(#metalGrad)" stroke="#1e293b" strokeWidth="1.5" />
          <circle cx="14" cy="20" r="2.2" fill="#0f172a" />
          <circle cx="48" cy="44" r="6" fill="url(#metalGrad)" stroke="#1e293b" strokeWidth="1.5" />
          <circle cx="48" cy="44" r="2.2" fill="#0f172a" />
        </g>
      )}

      {kind === 'fuseBox' && (
        <g>
          <rect x="10" y="14" width="44" height="36" rx="4" fill="#1e293b" stroke="#64748b" strokeWidth="2" />
          <rect x="15" y="20" width="9" height="10" rx="1.5" fill="#ef4444" />
          <rect x="27" y="20" width="9" height="10" rx="1.5" fill="#eab308" />
          <rect x="39" y="20" width="9" height="10" rx="1.5" fill="#0ea5e9" />
          <rect x="15" y="34" width="14" height="11" rx="2" fill="#334155" stroke="#94a3b8" strokeWidth="1" />
          <rect x="34" y="34" width="14" height="11" rx="2" fill="#334155" stroke="#94a3b8" strokeWidth="1" />
        </g>
      )}

      {kind === 'maxiFuse' && (
        <g>
          <rect x="21" y="40" width="6" height="14" rx="1" fill="url(#metalGrad)" />
          <rect x="37" y="40" width="6" height="14" rx="1" fill="url(#metalGrad)" />
          <rect x="15" y="12" width="34" height="29" rx="4" fill="#f97316" stroke="#fb923c" strokeWidth="1.5" />
          <path d="M24 27 C28 19, 36 33, 40 25" fill="none" stroke="#fff7ed" strokeWidth="2.5" strokeLinecap="round" />
          <text x="23" y="21" fill="#fff" fontSize="8" fontWeight="700" fontFamily="monospace">
            FUSE
          </text>
        </g>
      )}

      {kind === 'ignitionSwitch' && (
        <g>
          <circle cx="32" cy="30" r="18" fill="url(#metalGrad)" stroke="#334155" strokeWidth="2" />
          <circle cx="32" cy="30" r="12" fill="#1e293b" />
          <rect x="29" y="20" width="6" height="20" rx="2" fill="#cbd5e1" transform="rotate(28 32 30)" />
          <text x="16" y="57" fill="#38bdf8" fontSize="7" fontWeight="700" fontFamily="monospace">
            15 · 50
          </text>
        </g>
      )}

      {kind === 'relay' && (
        <g>
          <rect x="16" y="10" width="32" height="32" rx="4" fill="#1e293b" stroke="#64748b" strokeWidth="2" />
          <rect x="21" y="15" width="22" height="14" rx="2" fill="#0f172a" />
          <path d="M24 22h5l3-4 4 4h4" fill="none" stroke="#38bdf8" strokeWidth="1.8" strokeLinecap="round" />
          <rect x="20" y="42" width="4" height="10" fill="url(#copperGrad)" />
          <rect x="30" y="42" width="4" height="10" fill="url(#metalGrad)" />
          <rect x="40" y="42" width="4" height="10" fill="url(#copperGrad)" />
          <text x="20" y="37" fill="#f8fafc" fontSize="6.5" fontFamily="monospace">
            30/87
          </text>
        </g>
      )}

      {kind === 'solenoid' && (
        <g>
          <rect x="12" y="18" width="34" height="26" rx="6" fill="url(#metalGrad)" stroke="#334155" strokeWidth="2" />
          <rect x="44" y="20" width="10" height="22" rx="2" fill="#1e293b" />
          <circle cx="51" cy="25" r="2.5" fill="url(#copperGrad)" />
          <circle cx="51" cy="37" r="2.5" fill="url(#copperGrad)" />
          <circle cx="46" cy="31" r="2" fill="#fb923c" />
          <rect x="6" y="28" width="8" height="6" rx="1" fill="#475569" />
        </g>
      )}

      {kind === 'starterMotor' && (
        <g>
          <rect x="10" y="24" width="36" height="26" rx="5" fill="#334155" stroke="#94a3b8" strokeWidth="2" />
          <rect x="16" y="12" width="24" height="14" rx="4" fill="url(#metalGrad)" stroke="#475569" strokeWidth="1.5" />
          <rect x="46" y="28" width="10" height="18" rx="2" fill="url(#metalGrad)" />
          <path d="M50 30v14M53 30v14" stroke="#334155" strokeWidth="1.5" />
          <circle cx="38" cy="18" r="2.5" fill="#fb923c" />
        </g>
      )}

      {kind === 'bendix' && (
        <g>
          <rect x="10" y="28" width="44" height="8" rx="2" fill="url(#metalGrad)" />
          <rect x="34" y="18" width="14" height="28" rx="3" fill="#475569" stroke="#cbd5e1" strokeWidth="1.5" />
          <path d="M36 22h10M36 27h10M36 32h10M36 37h10M36 42h10" stroke="#e2e8f0" strokeWidth="1.8" />
          <path d="M16 14 L28 32 L18 48" fill="none" stroke="#fb923c" strokeWidth="3.5" strokeLinecap="round" />
        </g>
      )}

      {kind === 'stator' && (
        <g>
          <circle cx="32" cy="32" r="20" fill="none" stroke="url(#metalGrad)" strokeWidth="7" />
          <circle cx="32" cy="32" r="14" fill="none" stroke="url(#copperGrad)" strokeWidth="5" strokeDasharray="5 3" />
          <circle cx="32" cy="32" r="7" fill="#0f172a" />
        </g>
      )}

      {kind === 'rectifier' && (
        <g>
          <path d="M14 44 A22 22 0 0 1 50 44 L42 44 A14 14 0 0 0 22 44 Z" fill="url(#metalGrad)" stroke="#475569" strokeWidth="1.5" />
          <circle cx="20" cy="32" r="3.5" fill="#ef4444" />
          <circle cx="32" cy="24" r="3.5" fill="#ef4444" />
          <circle cx="44" cy="32" r="3.5" fill="#ef4444" />
          <circle cx="26" cy="39" r="3" fill="#38bdf8" />
          <circle cx="38" cy="39" r="3" fill="#38bdf8" />
        </g>
      )}

      {kind === 'rotor' && (
        <g>
          <rect x="8" y="29" width="48" height="6" rx="2" fill="url(#metalGrad)" />
          <path d="M22 14 L30 24 L34 24 L42 14 L42 50 L34 40 L30 40 L22 50 Z" fill="#475569" stroke="#cbd5e1" strokeWidth="1.5" />
          <rect x="26" y="24" width="12" height="16" fill="url(#copperGrad)" />
          <rect x="48" y="27" width="4" height="10" fill="#fbbf24" />
        </g>
      )}

      {kind === 'regulator' && (
        <g>
          <rect x="14" y="16" width="36" height="24" rx="4" fill="#1e293b" stroke="#64748b" strokeWidth="2" />
          <rect x="24" y="40" width="5" height="12" fill="#475569" stroke="#94a3b8" strokeWidth="1" />
          <rect x="35" y="40" width="5" height="12" fill="#475569" stroke="#94a3b8" strokeWidth="1" />
          <text x="19" y="31" fill="#38bdf8" fontSize="8.5" fontWeight="700" fontFamily="monospace">
            14.2V
          </text>
        </g>
      )}

      {kind === 'pulleyBelt' && (
        <g>
          <circle cx="22" cy="26" r="11" fill="url(#metalGrad)" stroke="#334155" strokeWidth="2" />
          <circle cx="22" cy="26" r="4" fill="#0f172a" />
          <circle cx="44" cy="40" r="8" fill="url(#metalGrad)" stroke="#334155" strokeWidth="2" />
          <circle cx="44" cy="40" r="3" fill="#0f172a" />
          <path d="M16 17 L48 33 M14 33 L40 47" stroke="#1e293b" strokeWidth="3.5" strokeLinecap="round" />
        </g>
      )}

      {kind === 'phonicWheel' && (
        <g>
          <circle cx="32" cy="32" r="19" fill="none" stroke="#475569" strokeWidth="6" strokeDasharray="4 2.5" />
          <circle cx="32" cy="32" r="14" fill="url(#metalGrad)" stroke="#334155" strokeWidth="1.5" />
          <circle cx="32" cy="32" r="5" fill="#0f172a" />
        </g>
      )}

      {kind === 'ckpSensor' && (
        <g>
          <rect x="24" y="10" width="16" height="32" rx="4" fill="#1e293b" stroke="#64748b" strokeWidth="2" />
          <rect x="27" y="42" width="10" height="10" rx="2" fill="url(#metalGrad)" />
          <circle cx="32" cy="18" r="3" fill="#38bdf8" />
          <path d="M16 26h8" stroke="#fb923c" strokeWidth="3" strokeLinecap="round" />
        </g>
      )}

      {kind === 'ecu' && (
        <g>
          <rect x="10" y="14" width="44" height="36" rx="4" fill="url(#metalGrad)" stroke="#334155" strokeWidth="2" />
          <rect x="16" y="20" width="32" height="24" rx="2" fill="#0f172a" />
          <rect x="23" y="26" width="18" height="12" rx="1.5" fill="#1e293b" stroke="#38bdf8" strokeWidth="1.2" />
          <text x="25" y="34.5" fill="#38bdf8" fontSize="7" fontWeight="700" fontFamily="monospace">
            ECU
          </text>
        </g>
      )}

      {kind === 'ignitionCoil' && (
        <g>
          <rect x="18" y="12" width="28" height="28" rx="4" fill="#1e293b" stroke="#64748b" strokeWidth="2" />
          <rect x="27" y="40" width="10" height="14" rx="2" fill="#334155" />
          <path d="M30 20 L26 28 H32 L29 35 L37 26 H31 Z" fill="#fbbf24" />
        </g>
      )}

      {kind === 'sparkWire' && (
        <g>
          <path
            d="M14 44 C14 20, 48 16, 48 38"
            fill="none"
            stroke="#ef4444"
            strokeWidth="5.5"
            strokeLinecap="round"
          />
          <rect x="10" y="42" width="9" height="11" rx="2" fill="#1e293b" />
          <rect x="43" y="37" width="10" height="14" rx="2" fill="#1e293b" />
        </g>
      )}

      {kind === 'sparkPlug' && (
        <g>
          <rect x="28" y="8" width="8" height="7" rx="1" fill="url(#metalGrad)" />
          <rect x="26" y="15" width="12" height="18" rx="2" fill="#f8fafc" stroke="#cbd5e1" strokeWidth="1.5" />
          <rect x="23" y="33" width="18" height="7" rx="1" fill="url(#metalGrad)" stroke="#334155" strokeWidth="1" />
          <rect x="26" y="40" width="12" height="11" fill="#64748b" />
          <path d="M32 51v4h5v-3" fill="none" stroke="#e2e8f0" strokeWidth="2" />
        </g>
      )}

      {kind === 'headlamp' && (
        <g>
          <path d="M18 20 L38 12 L38 52 L18 44 Z" fill="#334155" stroke="#94a3b8" strokeWidth="2" />
          <ellipse cx="40" cy="32" rx="8" ry="20" fill="#fef08a" stroke="#eab308" strokeWidth="2" />
          <path d="M50 22l7-4M51 32h8M50 42l7 4" stroke="#facc15" strokeWidth="2.2" strokeLinecap="round" />
        </g>
      )}

      {kind === 'radiator' && (
        <g>
          <rect x="10" y="14" width="44" height="36" rx="3" fill="#1e293b" stroke="#64748b" strokeWidth="2" />
          <path d="M16 20h32M16 26h32M16 32h32M16 38h32M16 44h32" stroke="#94a3b8" strokeWidth="2" />
          <rect x="28" y="9" width="8" height="5" rx="1" fill="url(#metalGrad)" />
        </g>
      )}

      {kind === 'ectSensor' && (
        <g>
          <rect x="24" y="12" width="16" height="16" rx="2" fill="#0ea5e9" stroke="#38bdf8" strokeWidth="1.5" />
          <rect x="21" y="28" width="22" height="7" rx="1" fill="url(#metalGrad)" />
          <rect x="26" y="35" width="12" height="17" rx="3" fill="url(#copperGrad)" />
        </g>
      )}

      {kind === 'coolingFan' && (
        <g>
          <circle cx="32" cy="32" r="21" fill="none" stroke="#475569" strokeWidth="3" />
          <circle cx="32" cy="32" r="6" fill="#1e293b" stroke="#94a3b8" strokeWidth="1.5" />
          <path d="M32 26 C26 14, 38 14, 34 26 Z" fill="#38bdf8" />
          <path d="M38 32 C50 26, 50 38, 38 34 Z" fill="#38bdf8" />
          <path d="M32 38 C38 50, 26 50, 30 38 Z" fill="#38bdf8" />
          <path d="M26 32 C14 38, 14 26, 26 30 Z" fill="#38bdf8" />
        </g>
      )}

      {kind === 'warningLamp' && (
        <g>
          <circle cx="32" cy="32" r="18" fill="#1e293b" stroke="#64748b" strokeWidth="2" />
          <circle cx="32" cy="32" r="11" fill="#ef4444" fillOpacity="0.25" stroke="#ef4444" strokeWidth="2" />
          <path d="M32 25v8M32 37v2" stroke="#fca5a5" strokeWidth="3" strokeLinecap="round" />
        </g>
      )}

      {kind === 'fuelPump' && (
        <g>
          <rect x="20" y="14" width="24" height="36" rx="5" fill="url(#metalGrad)" stroke="#334155" strokeWidth="2" />
          <rect x="25" y="8" width="5" height="6" fill="#ef4444" />
          <rect x="34" y="8" width="5" height="6" fill="#0f172a" />
          <circle cx="32" cy="33" r="6" fill="#0284c7" />
        </g>
      )}

      {kind === 'fuelFilter' && (
        <g>
          <rect x="18" y="18" width="28" height="28" rx="4" fill="url(#metalGrad)" stroke="#334155" strokeWidth="2" />
          <rect x="10" y="29" width="8" height="6" fill="#64748b" />
          <rect x="46" y="29" width="8" height="6" fill="#64748b" />
          <path d="M25 32h14m-4-4 4 4-4 4" fill="none" stroke="#0f172a" strokeWidth="2.2" strokeLinecap="round" />
        </g>
      )}

      {kind === 'fuelRail' && (
        <g>
          <rect x="10" y="20" width="44" height="10" rx="3" fill="url(#metalGrad)" stroke="#334155" strokeWidth="1.5" />
          <rect x="16" y="30" width="6" height="14" rx="1" fill="#38bdf8" />
          <rect x="29" y="30" width="6" height="14" rx="1" fill="#38bdf8" />
          <rect x="42" y="30" width="6" height="14" rx="1" fill="#38bdf8" />
        </g>
      )}

      {kind === 'injector' && (
        <g>
          <rect x="26" y="10" width="12" height="10" rx="2" fill="#ef4444" />
          <rect x="23" y="20" width="18" height="18" rx="3" fill="#1e293b" stroke="#64748b" strokeWidth="1.5" />
          <rect x="28" y="38" width="8" height="12" rx="1.5" fill="url(#metalGrad)" />
          <path d="M27 54l5-4 5 4" fill="none" stroke="#38bdf8" strokeWidth="2" strokeLinecap="round" />
        </g>
      )}

      {kind === 'mafSensor' && (
        <g>
          <rect x="10" y="22" width="44" height="20" rx="4" fill="#1e293b" stroke="#64748b" strokeWidth="2" />
          <rect x="24" y="12" width="16" height="12" rx="2" fill="#334155" stroke="#38bdf8" strokeWidth="1.5" />
          <path d="M16 32h32" stroke="#38bdf8" strokeWidth="2" strokeDasharray="3 3" />
        </g>
      )}
    </svg>
  );
}

interface AssemblyStageSchematicProps {
  level: AssemblyLevel;
  mountedIds: string[];
  isRunning: boolean;
}

export function AssemblyStageSchematic({
  level,
  mountedIds,
  isRunning,
}: AssemblyStageSchematicProps) {
  const has = (id: string) => mountedIds.includes(id);

  const renderSlotBox = (
    id: string,
    x: number,
    y: number,
    w: number,
    h: number,
    label: string,
    icon: LabPartIconKind,
    accent = '#0284c7'
  ) => {
    const mounted = has(id);
    return (
      <g key={id}>
        <rect
          x={x}
          y={y}
          width={w}
          height={h}
          rx={10}
          fill={mounted ? (isRunning ? '#0f2942' : '#132033') : 'rgba(15,23,42,0.45)'}
          stroke={mounted ? (isRunning ? '#38bdf8' : accent) : '#475569'}
          strokeWidth={mounted ? 2 : 1.5}
          strokeDasharray={mounted ? undefined : '5 4'}
        />
        {mounted ? (
          <>
            <g transform={`translate(${x + w / 2 - 22}, ${y + 6})`}>
              <svg width="44" height="44" viewBox="0 0 64 64">
                <PartVectorIcon kind={icon} className="w-16 h-16" />
              </svg>
            </g>
            <text
              x={x + w / 2}
              y={y + h - 8}
              textAnchor="middle"
              fill="#f8fafc"
              fontSize="10"
              fontWeight="600"
              fontFamily="DM Sans, sans-serif"
            >
              {label}
            </text>
          </>
        ) : (
          <text
            x={x + w / 2}
            y={y + h / 2 + 3}
            textAnchor="middle"
            fill="#94a3b8"
            fontSize="10"
            fontFamily="JetBrains Mono, monospace"
          >
            {label}
          </text>
        )}
      </g>
    );
  };

  // Layout coordinates per schematicKind
  const slotLayouts: Record<
    EngineSystemId,
    Array<{ x: number; y: number; w: number; h: number; wiresTo?: number[] }>
  > = {
    battery: [
      { x: 40, y: 120, w: 120, h: 74 },
      { x: 205, y: 50, w: 118, h: 70 },
      { x: 355, y: 50, w: 115, h: 70 },
      { x: 205, y: 205, w: 122, h: 70 },
      { x: 355, y: 205, w: 115, h: 70 },
    ],
    starter: [
      { x: 355, y: 195, w: 122, h: 74 },
      { x: 215, y: 195, w: 115, h: 74 },
      { x: 295, y: 105, w: 125, h: 72 },
      { x: 160, y: 40, w: 118, h: 68 },
      { x: 35, y: 40, w: 105, h: 68 },
      { x: 35, y: 165, w: 122, h: 74 },
    ],
    charging: [
      { x: 195, y: 42, w: 116, h: 70 },
      { x: 340, y: 42, w: 122, h: 70 },
      { x: 195, y: 132, w: 116, h: 70 },
      { x: 340, y: 132, w: 122, h: 70 },
      { x: 42, y: 132, w: 118, h: 70 },
      { x: 265, y: 220, w: 130, h: 66 },
    ],
    ignition: [
      { x: 38, y: 190, w: 116, h: 72 },
      { x: 38, y: 78, w: 116, h: 72 },
      { x: 190, y: 78, w: 124, h: 72 },
      { x: 190, y: 190, w: 124, h: 72 },
      { x: 350, y: 78, w: 122, h: 72 },
      { x: 350, y: 190, w: 122, h: 72 },
    ],
    lighting: [
      { x: 40, y: 55, w: 115, h: 70 },
      { x: 195, y: 55, w: 118, h: 70 },
      { x: 195, y: 175, w: 122, h: 74 },
      { x: 358, y: 55, w: 118, h: 74 },
      { x: 358, y: 180, w: 118, h: 70 },
    ],
    cooling: [
      { x: 40, y: 120, w: 120, h: 80 },
      { x: 195, y: 48, w: 118, h: 70 },
      { x: 350, y: 48, w: 118, h: 70 },
      { x: 195, y: 185, w: 118, h: 74 },
      { x: 350, y: 132, w: 122, h: 74 },
      { x: 350, y: 218, w: 122, h: 66 },
    ],
    efi: [
      { x: 32, y: 195, w: 115, h: 72 },
      { x: 32, y: 70, w: 115, h: 70 },
      { x: 175, y: 48, w: 116, h: 70 },
      { x: 332, y: 48, w: 136, h: 70 },
      { x: 175, y: 136, w: 116, h: 70 },
      { x: 342, y: 142, w: 120, h: 70 },
      { x: 195, y: 220, w: 132, h: 66 },
    ],
    integrated: [
      { x: 30, y: 42, w: 120, h: 68 },
      { x: 185, y: 42, w: 125, h: 68 },
      { x: 345, y: 42, w: 125, h: 68 },
      { x: 30, y: 134, w: 120, h: 68 },
      { x: 185, y: 134, w: 125, h: 68 },
      { x: 345, y: 134, w: 125, h: 68 },
      { x: 185, y: 222, w: 155, h: 66 },
    ],
  };

  const slots = slotLayouts[level.schematicKind] || slotLayouts.battery;

  return (
    <div className="relative rounded-xl border border-slate-700/80 bg-[#0b1320] overflow-hidden">
      <svg viewBox="0 0 510 305" className="w-full h-auto block">
        <defs>
          <pattern id="labGrid" width="20" height="20" patternUnits="userSpaceOnUse">
            <path d="M 20 0 L 0 0 0 20" fill="none" stroke="rgba(56,189,248,0.08)" strokeWidth="1" />
          </pattern>
        </defs>
        <rect width="510" height="305" fill="url(#labGrid)" />

        {/* Connecting schematic harness lines between sequential slots */}
        {level.parts.map((part, idx) => {
          if (idx === 0) return null;
          const prevSlot = slots[idx - 1];
          const curSlot = slots[idx];
          if (!prevSlot || !curSlot) return null;
          const x1 = prevSlot.x + prevSlot.w / 2;
          const y1 = prevSlot.y + prevSlot.h / 2;
          const x2 = curSlot.x + curSlot.w / 2;
          const y2 = curSlot.y + curSlot.h / 2;
          const bothMounted = has(level.parts[idx - 1].id) && has(part.id);
          return (
            <g key={`wire-${part.id}`}>
              <path
                d={`M ${x1} ${y1} L ${x2} ${y1} L ${x2} ${y2}`}
                fill="none"
                stroke={
                  !bothMounted
                    ? 'rgba(100,116,139,0.28)'
                    : isRunning
                    ? '#f97316'
                    : '#38bdf8'
                }
                strokeWidth={bothMounted ? 2.8 : 1.5}
                strokeDasharray={isRunning ? '8 6' : bothMounted ? undefined : '4 4'}
              >
                {isRunning && (
                  <animate
                    attributeName="stroke-dashoffset"
                    from="28"
                    to="0"
                    dur="0.7s"
                    repeatCount="indefinite"
                  />
                )}
              </path>
            </g>
          );
        })}

        {/* Render Slots + Mounted Parts */}
        {level.parts.map((part, idx) => {
          const box = slots[idx];
          if (!box) return null;
          return renderSlotBox(part.id, box.x, box.y, box.w, box.h, part.slotLabel, part.icon);
        })}

        {/* Live Running Telemetry Callout Inside Stage */}
        {isRunning && (
          <g>
            <rect
              x="16"
              y="10"
              width="226"
              height="24"
              rx="6"
              fill="rgba(5, 150, 105, 0.2)"
              stroke="#10b981"
              strokeWidth="1.2"
            />
            <circle cx="28" cy="22" r="4" fill="#10b981" />
            <text
              x="38"
              y="26"
              fill="#6ee7b7"
              fontSize="10.5"
              fontWeight="700"
              fontFamily="JetBrains Mono, monospace"
            >
              {level.schematicKind === 'charging'
                ? 'CARGA ACTIVA · 14,20 V CC'
                : level.schematicKind === 'ignition'
                ? 'CHISPA 25 kV · CKP SINCRONIZADO'
                : level.schematicKind === 'cooling'
                ? 'ELECTROVENTILADOR ON · 98°C'
                : level.schematicKind === 'efi'
                ? 'RIEL 3,5 BAR · PULSO 3,2 ms'
                : 'CIRCUITO OPERATIVO · 12,6 V'}
            </text>
          </g>
        )}
      </svg>
    </div>
  );
}

interface DetectiveStageSchematicProps {
  order: DetectiveWorkOrder;
  selectedNodeId: string | null;
  measuredNodeIds: string[];
  difficulty: DetectiveDifficulty;
  repaired: boolean;
  ignitionOn: boolean;
  onSelectNode: (nodeId: string) => void;
}

export function DetectiveStageSchematic({
  order,
  selectedNodeId,
  measuredNodeIds,
  difficulty,
  repaired,
  ignitionOn,
  onSelectNode,
}: DetectiveStageSchematicProps) {
  return (
    <div className="relative rounded-xl border border-slate-700/80 bg-[#09111d] overflow-hidden">
      <svg viewBox="0 0 510 295" className="w-full h-auto block">
        <defs>
          <pattern id="detectiveGrid" width="20" height="20" patternUnits="userSpaceOnUse">
            <path d="M 20 0 L 0 0 0 20" fill="none" stroke="rgba(56,189,248,0.07)" strokeWidth="1" />
          </pattern>
        </defs>
        <rect width="510" height="295" fill="url(#detectiveGrid)" />

        {/* Schematic Context Banner */}
        <text
          x="18"
          y="24"
          fill="#94a3b8"
          fontSize="10"
          fontWeight="700"
          fontFamily="JetBrains Mono, monospace"
        >
          ESQUEMA DE PRUEBA · {order.code} · {order.systemLabel.toUpperCase()}
        </text>

        {/* Simplified schematic backbone connecting the test nodes */}
        <rect x="44" y="54" width="422" height="218" rx="14" fill="rgba(15,23,42,0.65)" stroke="#1e293b" strokeWidth="1.5" />

        {/* Power rail 30 / 15 */}
        <line
          x1="75"
          y1="108"
          x2="430"
          y2="108"
          stroke={repaired ? '#10b981' : ignitionOn ? '#ef4444' : '#64748b'}
          strokeWidth="3"
          strokeDasharray={repaired ? '8 5' : undefined}
        >
          {repaired && (
            <animate attributeName="stroke-dashoffset" from="26" to="0" dur="0.7s" repeatCount="indefinite" />
          )}
        </line>

        {/* Control & Signal mid-bus */}
        <line
          x1="95"
          y1="185"
          x2="415"
          y2="185"
          stroke={repaired ? '#38bdf8' : ignitionOn ? '#f59e0b' : '#475569'}
          strokeWidth="2.5"
        />

        {/* Ground bus 31 */}
        <line x1="75" y1="248" x2="430" y2="248" stroke="#475569" strokeWidth="3" />
        <text x="82" y="264" fill="#94a3b8" fontSize="9.5" fontFamily="JetBrains Mono, monospace">
          LÍNEA 31 · MASA CHASIS / BLOQUE MOTOR
        </text>
        <text x="82" y="96" fill="#fca5a5" fontSize="9.5" fontFamily="JetBrains Mono, monospace">
          LÍNEA 30 / 15 · ALIMENTACIÓN +12 V
        </text>

        {/* Center Subsystem Block */}
        <rect
          x="195"
          y="135"
          width="125"
          height="52"
          rx="8"
          fill="#0f172a"
          stroke={repaired ? '#10b981' : '#334155'}
          strokeWidth="1.5"
        />
        <text
          x="257"
          y="157"
          textAnchor="middle"
          fill="#f8fafc"
          fontSize="10"
          fontWeight="700"
          fontFamily="Plus Jakarta Sans, sans-serif"
        >
          {order.systemLabel}
        </text>
        <text
          x="257"
          y="173"
          textAnchor="middle"
          fill={repaired ? '#34d399' : '#fb923c'}
          fontSize="9"
          fontFamily="JetBrains Mono, monospace"
        >
          {repaired ? '● REPARADO OK' : ignitionOn ? '▲ LLAVE ON / PRUEBA' : '○ REPOSO OFF'}
        </text>

        {/* Interactive Clickable Test Points */}
        {order.testNodes.map((node) => {
          const isSelected = selectedNodeId === node.id;
          const isMeasured = measuredNodeIds.includes(node.id);
          const showApprenticeHint = difficulty === 'aprendiz' && node.isSuspect && !repaired;

          return (
            <g
              key={node.id}
              onClick={() => onSelectNode(node.id)}
              className="cursor-pointer group"
            >
              {/* Apprentice soft highlight ring */}
              {showApprenticeHint && (
                <circle
                  cx={node.x}
                  cy={node.y}
                  r="23"
                  fill="none"
                  stroke="#f59e0b"
                  strokeWidth="1.5"
                  strokeDasharray="4 3"
                />
              )}

              {/* Active probe pulse */}
              {isSelected && (
                <circle
                  cx={node.x}
                  cy={node.y}
                  r="20"
                  fill="rgba(239, 68, 68, 0.18)"
                  stroke="#ef4444"
                  strokeWidth="2"
                />
              )}

              {/* Node Pin Circle */}
              <circle
                cx={node.x}
                cy={node.y}
                r="13"
                fill={isSelected ? '#dc2626' : isMeasured ? '#0284c7' : '#1e293b'}
                stroke={isSelected ? '#fecaca' : isMeasured ? '#7dd3fc' : '#94a3b8'}
                strokeWidth="2"
              />
              <text
                x={node.x}
                y={node.y + 3.5}
                textAnchor="middle"
                fill="#ffffff"
                fontSize="9"
                fontWeight="700"
                fontFamily="JetBrains Mono, monospace"
              >
                {node.code}
              </text>

              {/* Node Short Label */}
              <rect
                x={node.x - 62}
                y={node.y + 17}
                width="124"
                height="16"
                rx="4"
                fill="rgba(15, 23, 42, 0.9)"
                stroke={isSelected ? '#ef4444' : '#334155'}
                strokeWidth="0.8"
              />
              <text
                x={node.x}
                y={node.y + 28}
                textAnchor="middle"
                fill="#e2e8f0"
                fontSize="8.3"
                fontFamily="DM Sans, sans-serif"
              >
                {node.label.length > 23 ? `${node.label.slice(0, 22)}…` : node.label}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}
