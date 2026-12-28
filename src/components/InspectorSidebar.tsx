import React from 'react';
import { PanelRightClose, Sliders, Trash2, Wrench } from 'lucide-react';
import {
  AUTO_CATALOG,
  CHALLENGE_SPECS,
  PART_PARAMS,
} from '../data/catalog';
import { getPartRef, wireLabelText } from '../engine/circuitSolver';
import {
  BoardPart,
  ChallengeId,
  DiagnosisReport,
  WireRecord,
  WorkspaceMode,
} from '../types/automotive';

interface InspectorSidebarProps {
  selectedPart: BoardPart | null;
  selectedWire: WireRecord | null;
  selectedWireIdx: number | null;
  parts: BoardPart[];
  wires: WireRecord[];
  mode: WorkspaceMode;
  challengeId: ChallengeId;
  challengeStatus: 'pending' | 'solved' | 'retry';
  report: DiagnosisReport;
  onUpdatePartRef: (id: number, ref: string) => void;
  onUpdatePartParam: (id: number, key: string, value: string | number) => void;
  onDeletePart: (id: number) => void;
  onOpenWireSpec: (idx: number) => void;
  onDeleteWire: (idx: number) => void;
  onVerifyChallenge: () => void;
  onUpdateReport: (patch: Partial<DiagnosisReport>) => void;
  onCollapse?: () => void;
}

export function InspectorSidebar({
  selectedPart,
  selectedWire,
  selectedWireIdx,
  parts,
  wires,
  mode,
  challengeId,
  challengeStatus,
  report,
  onUpdatePartRef,
  onUpdatePartParam,
  onDeletePart,
  onOpenWireSpec,
  onDeleteWire,
  onVerifyChallenge,
  onUpdateReport,
  onCollapse,
}: InspectorSidebarProps) {
  const paramDefs = selectedPart ? PART_PARAMS[selectedPart.type] || {} : {};
  const spec = selectedPart ? AUTO_CATALOG[selectedPart.type] : null;
  const chSpec = CHALLENGE_SPECS[challengeId];

  return (
    <aside className="space-y-4">
      {/* Selected Component or Wire Inspector */}
      <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-3">
        <div className="flex items-center justify-between gap-2 border-b border-slate-200 dark:border-slate-800 pb-2.5">
          <div className="flex items-center gap-2">
            <Sliders className="w-4 h-4 text-sky-600 dark:text-sky-400" />
            <h3 className="font-display font-semibold text-sm text-slate-900 dark:text-slate-100">
              Inspector técnico
            </h3>
          </div>
          {onCollapse && (
            <button
              type="button"
              onClick={onCollapse}
              title="Ocultar inspector"
              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            >
              <PanelRightClose className="w-4 h-4" />
            </button>
          )}
        </div>

        {selectedPart && spec ? (
          <div className="space-y-3">
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  {spec.name}
                </div>
                <div className="text-xs text-slate-500 dark:text-slate-400">
                  {spec.system} · {spec.pins.length} bornes
                </div>
              </div>
              <button
                type="button"
                onClick={() => onDeletePart(selectedPart.id)}
                className="p-1.5 rounded-lg text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 cursor-pointer"
                title="Eliminar componente"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                Designador / referencia
              </label>
              <input
                type="text"
                value={selectedPart.ref ?? getPartRef(selectedPart)}
                onChange={(e) => onUpdatePartRef(selectedPart.id, e.target.value)}
                className="w-full px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs font-mono text-slate-900 dark:text-slate-100"
              />
            </div>

            {Object.entries(paramDefs).map(([key, def]) => {
              const current = selectedPart.params?.[key] ?? def.initial;
              return (
                <div key={key} className="space-y-1.5">
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
                    {def.label}
                  </label>

                  {def.options ? (
                    <select
                      value={String(current)}
                      onChange={(e) => onUpdatePartParam(selectedPart.id, key, e.target.value)}
                      className="w-full px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs text-slate-900 dark:text-slate-100"
                    >
                      {def.options.map((opt) => (
                        <option key={opt} value={opt}>
                          {opt}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <>
                      <input
                        type="number"
                        min={def.min}
                        max={def.max}
                        step={def.integer ? 1 : 'any'}
                        value={Number(current)}
                        onChange={(e) => {
                          const v = Number(e.target.value);
                          if (!Number.isNaN(v)) {
                            onUpdatePartParam(selectedPart.id, key, v);
                          }
                        }}
                        className="w-full px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs font-mono tabular-nums text-slate-900 dark:text-slate-100"
                      />
                      {def.quick && (
                        <div className="flex flex-wrap gap-1">
                          {def.quick.map((q) => (
                            <button
                              key={q}
                              type="button"
                              onClick={() => onUpdatePartParam(selectedPart.id, key, q)}
                              className={`px-2 py-0.5 rounded text-[11px] font-mono border cursor-pointer tabular-nums ${
                                Number(current) === q
                                  ? 'bg-sky-600 border-sky-600 text-white'
                                  : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700'
                              }`}
                            >
                              {q}
                            </button>
                          ))}
                        </div>
                      )}
                    </>
                  )}
                </div>
              );
            })}
          </div>
        ) : selectedWire && selectedWireIdx !== null ? (
          <div className="space-y-3">
            <div className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Conductor seleccionado
            </div>
            <div className="text-xs text-slate-600 dark:text-slate-300 font-mono">
              {(() => {
                const a = parts.find((p) => p.id === selectedWire[0]);
                const b = parts.find((p) => p.id === selectedWire[2]);
                return `${a ? getPartRef(a) : selectedWire[0]}:${selectedWire[1]} → ${
                  b ? getPartRef(b) : selectedWire[2]
                }:${selectedWire[3]}`;
              })()}
            </div>
            <div className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-400">
              <span
                className="w-4 h-4 rounded border border-slate-400 shrink-0"
                style={{ backgroundColor: selectedWire[4] }}
              />
              <span>{wireLabelText(selectedWire) || 'Sin función asignada'}</span>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => onOpenWireSpec(selectedWireIdx)}
                className="px-3 py-1.5 rounded-lg text-xs font-medium bg-sky-600 hover:bg-sky-700 text-white cursor-pointer"
              >
                Editar propiedades
              </button>
              <button
                type="button"
                onClick={() => onDeleteWire(selectedWireIdx)}
                className="px-3 py-1.5 rounded-lg text-xs font-medium border border-red-300 dark:border-red-900 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 cursor-pointer"
              >
                Eliminar cable
              </button>
            </div>
          </div>
        ) : (
          <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
            Selecciona un componente o haz clic sobre un cable del tablero para ajustar tensión nominal, calibre de fusible, temperatura o función del conductor.
          </p>
        )}
      </section>

      {/* Active Wires Summary */}
      <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-2.5">
        <div className="flex items-center justify-between text-xs">
          <span className="font-semibold text-slate-800 dark:text-slate-200">
            Resumen del mazo
          </span>
          <span className="font-mono text-slate-500 dark:text-slate-400 tabular-nums">
            {parts.length} comp. · {wires.length} cables
          </span>
        </div>
        {wires.length === 0 ? (
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Sin conductores trazados todavía.
          </p>
        ) : (
          <div className="max-h-44 overflow-y-auto space-y-1 pr-1">
            {wires.map((w, idx) => {
              const a = parts.find((p) => p.id === w[0]);
              const b = parts.find((p) => p.id === w[2]);
              return (
                <button
                  key={`${w[0]}-${w[1]}-${w[2]}-${w[3]}-${idx}`}
                  type="button"
                  onClick={() => onOpenWireSpec(idx)}
                  className={`w-full text-left px-2.5 py-1.5 rounded-lg text-[11px] flex items-center justify-between gap-2 border transition-colors cursor-pointer ${
                    selectedWireIdx === idx
                      ? 'border-sky-500 bg-sky-50 dark:bg-sky-950/40'
                      : 'border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/60'
                  }`}
                >
                  <span className="flex items-center gap-2 min-w-0 font-mono truncate text-slate-700 dark:text-slate-200">
                    <span
                      className="w-2.5 h-2.5 rounded-full shrink-0 border border-slate-400"
                      style={{ backgroundColor: w[4] }}
                    />
                    <span className="truncate">
                      {a ? getPartRef(a) : w[0]}:{w[1]} → {b ? getPartRef(b) : w[2]}:{w[3]}
                    </span>
                  </span>
                  <span className="text-slate-400 shrink-0">{wireLabelText(w) || 'Editar'}</span>
                </button>
              );
            })}
          </div>
        )}
      </section>

      {/* Diagnosis Challenge Panel */}
      {mode === 'diagnosis' && (
        <section className="rounded-xl border border-amber-300 dark:border-amber-800 bg-amber-50/70 dark:bg-amber-950/30 p-4 space-y-3">
          <div className="flex items-center gap-2">
            <Wrench className="w-4 h-4 text-amber-600 dark:text-amber-400" />
            <h3 className="font-display font-semibold text-sm text-slate-900 dark:text-slate-100">
              {chSpec.name}
            </h3>
          </div>
          <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
            {chSpec.symptom}
          </p>

          <button
            type="button"
            onClick={onVerifyChallenge}
            className="w-full py-2 px-3 rounded-lg text-xs font-semibold bg-amber-600 hover:bg-amber-700 text-white transition-colors cursor-pointer"
          >
            Verificar reparación eléctrica
          </button>

          {challengeStatus === 'solved' && (
            <div className="text-xs font-medium text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-300 dark:border-emerald-800 rounded-lg p-2.5">
              {chSpec.success}
            </div>
          )}
          {challengeStatus === 'retry' && (
            <div className="text-xs font-medium text-red-700 dark:text-red-300 bg-red-50 dark:bg-red-950/60 border border-red-300 dark:border-red-800 rounded-lg p-2.5">
              {chSpec.retry}
            </div>
          )}

          <div className="space-y-2 pt-2 border-t border-amber-200 dark:border-amber-800/60">
            <div className="text-xs font-medium text-slate-700 dark:text-slate-300">
              Bitácora de diagnóstico
            </div>
            <input
              type="text"
              placeholder="Causa detectada..."
              value={report.cause}
              onChange={(e) => onUpdateReport({ cause: e.target.value })}
              className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs text-slate-900 dark:text-slate-100"
            />
            <input
              type="text"
              placeholder="Lectura del multímetro..."
              value={report.evidence}
              onChange={(e) => onUpdateReport({ evidence: e.target.value })}
              className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs text-slate-900 dark:text-slate-100"
            />
            <input
              type="text"
              placeholder="Corrección aplicada..."
              value={report.repair}
              onChange={(e) => onUpdateReport({ repair: e.target.value })}
              className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs text-slate-900 dark:text-slate-100"
            />
          </div>
        </section>
      )}
    </aside>
  );
}
