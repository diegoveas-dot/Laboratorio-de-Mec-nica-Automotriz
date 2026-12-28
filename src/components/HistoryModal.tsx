import React from 'react';
import { ExternalLink, History, Play, X } from 'lucide-react';
import { AUTO_HISTORY } from '../data/catalog';
import { TemplateId } from '../types/automotive';

interface HistoryModalProps {
  open: boolean;
  onClose: () => void;
  onLoadTemplate: (template: TemplateId, volts: number) => void;
}

export function HistoryModal({
  open,
  onClose,
  onLoadTemplate,
}: HistoryModalProps) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/70 flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-4xl max-h-[88vh] rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-2xl flex flex-col overflow-hidden"
      >
        <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-indigo-50 dark:bg-indigo-950/60 border border-indigo-200 dark:border-indigo-800 flex items-center justify-center text-indigo-700 dark:text-indigo-300">
              <History className="w-4 h-4" />
            </div>
            <div>
              <h2 className="font-display font-semibold text-base text-slate-900 dark:text-slate-100">
                Evolución del sistema eléctrico automotriz (1940–2020)
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Carga cualquiera de las arquitecturas históricas directamente en el tablero de pruebas
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 overflow-y-auto grid grid-cols-1 md:grid-cols-2 gap-4">
          {AUTO_HISTORY.map((era) => (
            <article
              key={era.year}
              className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60 p-5 flex flex-col justify-between gap-4"
            >
              <div className="space-y-2.5">
                <div className="flex items-baseline justify-between gap-2">
                  <span className="font-mono text-lg font-bold text-sky-700 dark:text-sky-400 tabular-nums">
                    {era.year}
                  </span>
                  <span className="text-xs text-slate-500 dark:text-slate-400">
                    {era.status}
                  </span>
                </div>

                <h3 className="font-display font-semibold text-base text-slate-900 dark:text-slate-100">
                  {era.title}
                </h3>
                <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                  {era.desc}
                </p>

                <ul className="space-y-1 pt-1 text-xs text-slate-600 dark:text-slate-300">
                  {era.items.map((item) => (
                    <li key={item} className="flex items-center gap-2">
                      <span className="text-sky-600 dark:text-sky-400 font-bold">·</span>
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-slate-200 dark:border-slate-800">
                <a
                  href={era.url}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-xs font-medium text-slate-600 dark:text-slate-400 hover:text-sky-600 dark:hover:text-sky-400"
                >
                  <span>Referencia técnica</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
                <button
                  type="button"
                  onClick={() => {
                    onLoadTemplate(era.template, era.volts);
                    onClose();
                  }}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-sky-600 hover:bg-sky-700 text-white transition-colors cursor-pointer"
                >
                  <Play className="w-3.5 h-3.5" />
                  <span>Cargar en tablero</span>
                </button>
              </div>
            </article>
          ))}
        </div>
      </div>
    </div>
  );
}
