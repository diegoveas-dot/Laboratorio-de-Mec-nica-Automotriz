import React, { useEffect, useRef } from 'react';
import { Activity, RotateCcw, X } from 'lucide-react';
import { getPartRef } from '../engine/circuitSolver';
import { BoardPart, MeterMode, MeterReading } from '../types/automotive';

interface MultimeterPanelProps {
  open: boolean;
  mode: MeterMode;
  activeProbe: 'red' | 'black';
  probes: { red: [number, string] | null; black: [number, string] | null };
  reading: MeterReading;
  parts: BoardPart[];
  onClose: () => void;
  onModeChange: (mode: MeterMode) => void;
  onActiveProbeChange: (probe: 'red' | 'black') => void;
  onClearProbes: () => void;
  onInsertTestPart: (type: 'testResistor' | 'testDiode' | 'testCap') => void;
}

const METER_MODES: { id: MeterMode; label: string; unit: string }[] = [
  { id: 'vdc', label: 'V CC', unit: 'Tensión continua' },
  { id: 'vac', label: 'V CA', unit: 'Tensión alterna' },
  { id: 'adc', label: 'A CC', unit: 'Corriente continua' },
  { id: 'ohm', label: 'Ω', unit: 'Resistencia' },
  { id: 'continuity', label: 'Cont.', unit: 'Continuidad + beep' },
  { id: 'diode', label: 'Diodo', unit: 'Caída directa' },
  { id: 'cap', label: 'µF', unit: 'Capacitancia' },
  { id: 'hz', label: 'Hz', unit: 'Frecuencia' },
];

export function MultimeterPanel({
  open,
  mode,
  activeProbe,
  probes,
  reading,
  parts,
  onClose,
  onModeChange,
  onActiveProbeChange,
  onClearProbes,
  onInsertTestPart,
}: MultimeterPanelProps) {
  const beepPlayedRef = useRef<string>('');

  useEffect(() => {
    if (!open || !reading.beep) {
      beepPlayedRef.current = '';
      return;
    }
    const key = `${probes.red?.join(':')}-${probes.black?.join(':')}`;
    if (beepPlayedRef.current === key) return;
    beepPlayedRef.current = key;
    try {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = 1250;
      gain.gain.value = 0.04;
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.14);
      setTimeout(() => {
        ctx.close().catch(() => undefined);
      }, 250);
    } catch {
      // Ignore autoplay restrictions
    }
  }, [open, reading.beep, probes.red, probes.black]);

  if (!open) return null;

  const formatProbe = (probe: [number, string] | null) => {
    if (!probe) return 'Sin asignar';
    const part = parts.find((p) => p.id === probe[0]);
    return `${part ? getPartRef(part) : `#${probe[0]}`}:${probe[1]}`;
  };

  return (
    <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-3">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Activity className="w-4 h-4 text-amber-500" />
          <h3 className="font-display font-semibold text-sm text-slate-900 dark:text-slate-100">
            Multímetro digital automotriz
          </h3>
        </div>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={onClearProbes}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <RotateCcw className="w-3 h-3" />
            <span>Limpiar puntas</span>
          </button>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            title="Cerrar multímetro"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* LCD Display */}
      <div className="rounded-xl bg-slate-950 border border-slate-800 px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <div className="text-[11px] text-slate-400">
            {METER_MODES.find((m) => m.id === mode)?.unit || 'Medición'}
          </div>
          <div className="font-mono text-2xl font-bold text-emerald-400 tabular-nums tracking-tight">
            {reading.value}
          </div>
        </div>
        <p className="text-xs text-slate-300 sm:text-right max-w-md">{reading.hint}</p>
      </div>

      {/* Selector dial + probe buttons */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5">
          {METER_MODES.map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => onModeChange(m.id)}
              className={`px-2.5 py-1.5 rounded-lg text-xs font-mono font-semibold border transition-colors cursor-pointer whitespace-nowrap ${
                mode === m.id
                  ? 'bg-amber-500 border-amber-500 text-slate-950'
                  : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700'
              }`}
            >
              {m.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => onActiveProbeChange('red')}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer tabular-nums ${
              activeProbe === 'red'
                ? 'bg-red-600 border-red-600 text-white'
                : 'border-red-300 dark:border-red-900 bg-red-50 dark:bg-red-950/40 text-red-700 dark:text-red-300'
            }`}
          >
            Punta Roja (+): {formatProbe(probes.red)}
          </button>
          <button
            type="button"
            onClick={() => onActiveProbeChange('black')}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer tabular-nums ${
              activeProbe === 'black'
                ? 'bg-slate-900 border-slate-700 text-white dark:bg-slate-100 dark:text-slate-900'
                : 'border-slate-300 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
            }`}
          >
            Punta Negra (COM): {formatProbe(probes.black)}
          </button>
        </div>
      </div>

      {/* Quick bench test components */}
      <div className="pt-2 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center gap-2 text-xs">
        <span className="text-slate-500 dark:text-slate-400">Banco de prueba Ω / diodo:</span>
        <button
          type="button"
          onClick={() => onInsertTestPart('testResistor')}
          className="px-2.5 py-1 rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 cursor-pointer"
        >
          + Resistencia
        </button>
        <button
          type="button"
          onClick={() => onInsertTestPart('testDiode')}
          className="px-2.5 py-1 rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 cursor-pointer"
        >
          + Diodo
        </button>
        <button
          type="button"
          onClick={() => onInsertTestPart('testCap')}
          className="px-2.5 py-1 rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 cursor-pointer"
        >
          + Condensador
        </button>
      </div>
    </section>
  );
}
