import React, { useMemo } from 'react';
import { FileDown, PenLine, Printer } from 'lucide-react';
import { formatChileDate } from '../data/catalog';
import { buildSchematicPrimitives, generateVectorPdf } from '../engine/cadPdf';
import { BoardPart, CabinetConfig, WireRecord } from '../types/automotive';

interface PlanViewProps {
  parts: BoardPart[];
  wires: WireRecord[];
  title: string;
  student: string;
  authorName: string;
  onChangeAuthorName: (name: string) => void;
  area: string;
  cabinet: CabinetConfig;
}

export function PlanView({
  parts,
  wires,
  title,
  student,
  authorName,
  onChangeAuthorName,
  area,
  cabinet,
}: PlanViewProps) {
  const dateStr = formatChileDate();
  const primitives = useMemo(
    () =>
      buildSchematicPrimitives({
        parts,
        wires,
        title,
        student,
        authorName,
        area,
        cabinet,
        dateStr,
      }),
    [parts, wires, title, student, authorName, area, cabinet, dateStr]
  );

  const handleDownloadPdf = () => {
    const blob = generateVectorPdf(primitives);
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${(title || 'plano-automotriz')
      .toLowerCase()
      .replace(/[^a-z0-9]+/gi, '-')}.pdf`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display font-semibold text-lg text-slate-900 dark:text-slate-100">
            Plano eléctrico CAD · Formato A4 horizontal
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Esquema vectorial con cajetín institucional, referencias de bornes y listado de materiales
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <label className="flex items-center gap-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-1.5 text-xs">
            <PenLine className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400 shrink-0" />
            <span className="font-medium text-slate-600 dark:text-slate-300 whitespace-nowrap">
              Autoría didáctica:
            </span>
            <input
              type="text"
              value={authorName}
              onChange={(e) => onChangeAuthorName(e.target.value)}
              placeholder="Escribe tu nombre completo..."
              aria-label="Autoría didáctica (nombre del estudiante)"
              className="w-52 bg-transparent text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none font-medium"
            />
          </label>

          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors cursor-pointer whitespace-nowrap"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>Imprimir</span>
          </button>
          <button
            type="button"
            onClick={handleDownloadPdf}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold bg-sky-600 hover:bg-sky-700 text-white transition-colors cursor-pointer whitespace-nowrap"
          >
            <FileDown className="w-3.5 h-3.5" />
            <span>Descargar PDF A4</span>
          </button>
        </div>
      </div>

      {/* A4 Vector Preview */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-900 p-3 sm:p-5 overflow-x-auto">
        <svg
          viewBox="0 0 842 595"
          className="w-full max-w-[1060px] mx-auto rounded-lg shadow-md workbench-grid-plan border border-slate-300"
        >
          {primitives.map((prim, idx) => {
            if (prim.kind === 'rect') {
              return (
                <rect
                  key={idx}
                  x={prim.x}
                  y={prim.y}
                  width={prim.w}
                  height={prim.h}
                  fill={prim.fill || 'none'}
                  stroke={prim.stroke || 'none'}
                  strokeWidth={prim.lw || 1}
                />
              );
            }
            if (prim.kind === 'line') {
              return (
                <line
                  key={idx}
                  x1={prim.x1}
                  y1={prim.y1}
                  x2={prim.x2}
                  y2={prim.y2}
                  stroke={prim.color || '#0f172a'}
                  strokeWidth={prim.w || 1}
                  strokeDasharray={prim.dash?.join(' ')}
                />
              );
            }
            if (prim.kind === 'circle') {
              return (
                <circle
                  key={idx}
                  cx={prim.cx}
                  cy={prim.cy}
                  r={prim.r}
                  fill={prim.fill || 'none'}
                  stroke={prim.stroke || 'none'}
                  strokeWidth={prim.lw || 1}
                />
              );
            }
            return (
              <text
                key={idx}
                x={prim.x}
                y={prim.y}
                fontSize={prim.size}
                fontWeight={prim.bold ? 700 : 400}
                textAnchor={prim.align || 'start'}
                fill={prim.color || '#0f172a'}
                fontFamily="system-ui, sans-serif"
              >
                {prim.text}
              </text>
            );
          })}
        </svg>
      </div>
    </div>
  );
}
