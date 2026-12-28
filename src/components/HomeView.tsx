import React from 'react';
import {
  ArrowRight,
  Box,
  ClipboardList,
  Cpu,
  Disc,
  Gauge,
  Lightbulb,
  RotateCcw,
  Search,
  Thermometer,
  Zap,
} from 'lucide-react';
import { useTheme } from '../context/ThemeContext';
import {
  AutomotiveModule,
  ChallengeId,
  SavedWorkSnapshot,
  SessionAccount,
  TemplateId,
} from '../types/automotive';

interface HomeViewProps {
  account: SessionAccount;
  accountName: string;
  savedWork: SavedWorkSnapshot | null;
  onStartBuild: (template?: TemplateId, volts?: number) => void;
  onStartBlankModule: (title: string, area: string, module: AutomotiveModule) => void;
  onStartDiagnosis: (challengeId: ChallengeId) => void;
  onOpenDiagnosticForm: () => void;
  onOpenEngineLab: () => void;
  onOpenThree: () => void;
  onResumeSaved: () => void;
}

export function HomeView({
  account,
  savedWork,
  onStartBlankModule,
  onStartDiagnosis,
  onOpenDiagnosticForm,
  onOpenEngineLab,
  onOpenThree,
  onResumeSaved,
}: HomeViewProps) {
  const { isLight } = useTheme();
  const canAccessEngineLab =
    account === 'tercero' || account === 'cuarto' || account === 'docente';

  return (
    <div
      className={`min-h-[calc(100vh-4rem)] text-slate-900 dark:text-slate-100 transition-colors flex flex-col justify-between ${
        isLight ? 'workbench-grid-light' : 'workbench-grid'
      }`}
    >
      <div className="max-w-5xl w-full mx-auto px-4 sm:px-6 py-10 space-y-7">
        {/* Heading Block */}
        <header className="space-y-2">
          <div className="font-mono text-xs font-semibold tracking-wider text-sky-700 dark:text-sky-400">
            MÓDULOS DE ENTRENAMIENTO · MECÁNICA AUTOMOTRIZ
          </div>
          <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
            Selecciona una estación de trabajo
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-300 max-w-3xl leading-relaxed">
            Todos los módulos de armado comienzan con el lienzo en blanco para diseñar desde cero o cargar modelos funcionales desde la barra superior.
          </p>
        </header>

        {/* Resume Previous Board Banner */}
        {savedWork && (
          <div className="rounded-xl border border-sky-300 dark:border-sky-800 bg-white/95 dark:bg-slate-900/95 px-5 py-3.5 shadow-sm flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3 min-w-0">
              <RotateCcw className="w-4 h-4 text-sky-600 dark:text-sky-400 shrink-0" />
              <div className="min-w-0">
                <div className="text-xs font-semibold text-slate-900 dark:text-slate-100 truncate">
                  Práctica anterior: {savedWork.title || 'Tablero en curso'}
                </div>
                <div className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                  {savedWork.parts.length} componentes · {savedWork.wires.length} conductores
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={onResumeSaved}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold bg-sky-600 hover:bg-sky-700 text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span>Continuar práctica</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* Two Main Station Columns matching reference layout */}
        <section className="grid grid-cols-1 md:grid-cols-2 gap-6 items-stretch">
          {/* Left Card: Armar un circuito */}
          <article className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm p-6 flex flex-col gap-4">
            <div className="flex items-center gap-3.5">
              <div className="w-11 h-11 rounded-xl border border-cyan-300 dark:border-cyan-800 bg-cyan-50 dark:bg-cyan-950/50 flex items-center justify-center text-cyan-700 dark:text-cyan-300 shrink-0">
                <Cpu className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-display font-semibold text-base text-slate-900 dark:text-slate-100">
                  Armar un circuito
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Lienzo en blanco · Tablero, montaje automotriz y plano PDF
                </p>
              </div>
            </div>

            <div className="space-y-3 flex-1">
              <button
                type="button"
                onClick={() =>
                  onStartBlankModule(
                    'Alumbrado Automotriz · Luces 6 V y 12 V con relé',
                    'Alumbrado exterior',
                    'lighting'
                  )
                }
                className="w-full text-left rounded-xl border border-cyan-400/80 dark:border-cyan-700 bg-cyan-50/35 dark:bg-cyan-950/25 hover:bg-cyan-50/80 dark:hover:bg-cyan-950/45 p-3.5 flex items-center justify-between gap-3 transition-colors cursor-pointer group"
              >
                <div className="flex items-start gap-3 min-w-0">
                  <Lightbulb className="w-4 h-4 text-cyan-600 dark:text-cyan-400 mt-0.5 shrink-0" />
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                      Alumbrado y Señalización Automotriz
                    </div>
                    <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5 line-clamp-1">
                      Lienzo en blanco · Plantillas exclusivas: Luces 6 V, Relé 12 V y Freno/Intermitentes
                    </p>
                  </div>
                </div>
                <ArrowRight className="w-4 h-4 text-cyan-600 dark:text-cyan-400 shrink-0 group-hover:translate-x-0.5 transition-transform" />
              </button>

              <button
                type="button"
                onClick={() =>
                  onStartBlankModule(
                    'Refrigeración de Motor · Electroventilador y Flujo',
                    'Refrigeración de motor',
                    'cooling'
                  )
                }
                className="w-full text-left rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/50 hover:border-slate-300 dark:hover:border-slate-700 hover:bg-slate-100/70 dark:hover:bg-slate-800/60 p-3.5 flex items-center justify-between gap-3 transition-colors cursor-pointer group"
              >
                <div className="flex items-start gap-3 min-w-0">
                  <Thermometer className="w-4 h-4 text-slate-600 dark:text-slate-300 mt-0.5 shrink-0" />
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                      Refrigeración · Electroventilador y Circuito Hidráulico
                    </div>
                    <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5 line-clamp-1">
                      Lienzo en blanco · Flujo animado del refrigerante, termostato 95 °C y electroventilador
                    </p>
                  </div>
                </div>
                <ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-slate-700 dark:group-hover:text-slate-200 shrink-0 group-hover:translate-x-0.5 transition-transform" />
              </button>

              <button
                type="button"
                onClick={() =>
                  onStartBlankModule(
                    'Sistema de Arranque · Batería, Relé y Solenoide 50',
                    'Sistema de arranque',
                    'starter'
                  )
                }
                className="w-full text-left rounded-xl border border-amber-400/80 dark:border-amber-700 bg-amber-50/35 dark:bg-amber-950/25 hover:bg-amber-50/80 dark:hover:bg-amber-950/45 p-3.5 flex items-center justify-between gap-3 transition-colors cursor-pointer group"
              >
                <div className="flex items-start gap-3 min-w-0">
                  <Zap className="w-4 h-4 text-amber-600 dark:text-amber-400 mt-0.5 shrink-0" />
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                      Sistema de Arranque · Batería y Solenoide 50
                    </div>
                    <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5 line-clamp-1">
                      Lienzo en blanco para armar desde cero o cargar circuitos 6 V, 12 V y 24 V CC
                    </p>
                  </div>
                </div>
                <ArrowRight className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 group-hover:translate-x-0.5 transition-transform" />
              </button>

              <button
                type="button"
                onClick={() =>
                  onStartBlankModule(
                    'Sistema de Frenos · Hidráulico y ABS / Sin ABS',
                    'Sistema de frenos automotriz',
                    'brakes'
                  )
                }
                className="w-full text-left rounded-xl border border-red-400/80 dark:border-red-800 bg-red-50/35 dark:bg-red-950/25 hover:bg-red-50/80 dark:hover:bg-red-950/45 p-3.5 flex items-center justify-between gap-3 transition-colors cursor-pointer group"
              >
                <div className="flex items-start gap-3 min-w-0">
                  <Disc className="w-4 h-4 text-red-600 dark:text-red-400 mt-0.5 shrink-0" />
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                      Sistema de Frenos · Hidráulico (Sin ABS y Con ABS)
                    </div>
                    <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5 line-clamp-1">
                      Flujo de líquido DOT 4 en conductos, mordaza, tambor y comparativa con modulador ABS
                    </p>
                  </div>
                </div>
                <ArrowRight className="w-4 h-4 text-red-600 dark:text-red-400 shrink-0 group-hover:translate-x-0.5 transition-transform" />
              </button>

              {canAccessEngineLab && (
                <button
                  type="button"
                  onClick={onOpenEngineLab}
                  className="w-full text-left rounded-xl border border-orange-400/80 dark:border-orange-600/80 bg-orange-50/40 dark:bg-orange-950/25 hover:bg-orange-50/90 dark:hover:bg-orange-950/45 p-3.5 flex items-center justify-between gap-3 transition-colors cursor-pointer group"
                >
                  <div className="flex items-start gap-3 min-w-0">
                    <Gauge className="w-4 h-4 text-orange-600 dark:text-orange-400 mt-0.5 shrink-0" />
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                        Diagnóstico de Fallas en Motores y Sistemas Eléctricos
                      </div>
                      <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5 line-clamp-1">
                        Montaje interactivo por niveles, modo Detective con multímetro (OT), XP y Diploma
                      </p>
                    </div>
                  </div>
                  <ArrowRight className="w-4 h-4 text-orange-600 dark:text-orange-400 shrink-0 group-hover:translate-x-0.5 transition-transform" />
                </button>
              )}
            </div>
          </article>

          {/* Right Card: Diagnóstico técnico */}
          <article className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm p-6 flex flex-col gap-4">
            <div className="flex items-center gap-3.5">
              <div className="w-11 h-11 rounded-xl border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/50 flex items-center justify-center text-amber-700 dark:text-amber-300 shrink-0">
                <Search className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-display font-semibold text-base text-slate-900 dark:text-slate-100">
                  Diagnóstico técnico
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Localiza averías con multímetro o explora motores y piezas en 3D
                </p>
              </div>
            </div>

            <div className="space-y-3 flex-1">
              <button
                type="button"
                onClick={onOpenDiagnosticForm}
                className="w-full text-left rounded-xl border border-sky-400/80 dark:border-sky-700 bg-sky-50/45 dark:bg-sky-950/30 hover:bg-sky-50/90 dark:hover:bg-sky-950/50 p-3.5 flex items-center justify-between gap-3 transition-colors cursor-pointer group"
              >
                <div className="flex items-start gap-3 min-w-0">
                  <ClipboardList className="w-4 h-4 text-sky-600 dark:text-sky-400 mt-0.5 shrink-0" />
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                      Formato de Diagnóstico y Reparación · Ficha Taller
                    </div>
                    <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5 line-clamp-1">
                      Formulario editable de clientes, reparaciones con IVA, próximos cambios, imprimir y PDF
                    </p>
                  </div>
                </div>
                <ArrowRight className="w-4 h-4 text-sky-600 dark:text-sky-400 shrink-0 group-hover:translate-x-0.5 transition-transform" />
              </button>

              <button
                type="button"
                onClick={() => onStartDiagnosis('compressor')}
                className="w-full text-left rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/50 hover:border-amber-400 dark:hover:border-amber-700 hover:bg-amber-50/40 dark:hover:bg-amber-950/30 p-3.5 flex items-center justify-between gap-3 transition-colors cursor-pointer group"
              >
                <div className="min-w-0">
                  <div className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                    Relé de luces · Mando de 12 V CC
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5 line-clamp-1">
                    Al cerrar S1 el relé K1 no conmuta y el faro H1 sigue apagado. Localiza la falla.
                  </p>
                </div>
                <ArrowRight className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 group-hover:translate-x-0.5 transition-transform" />
              </button>

              <button
                type="button"
                onClick={() => onStartDiagnosis('motor')}
                className="w-full text-left rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/50 hover:border-amber-400 dark:hover:border-amber-700 hover:bg-amber-50/40 dark:hover:bg-amber-950/30 p-3.5 flex items-center justify-between gap-3 transition-colors cursor-pointer group"
              >
                <div className="min-w-0">
                  <div className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                    Electroventilador · Salida de relé 87/87a
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5 line-clamp-1">
                    Al superar 95 °C el relé K1 se activa, pero el motor M1 no gira. Revisa el circuito.
                  </p>
                </div>
                <ArrowRight className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 group-hover:translate-x-0.5 transition-transform" />
              </button>

              <button
                type="button"
                onClick={() => onStartDiagnosis('lighting')}
                className="w-full text-left rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/50 hover:border-amber-400 dark:hover:border-amber-700 hover:bg-amber-50/40 dark:hover:bg-amber-950/30 p-3.5 flex items-center justify-between gap-3 transition-colors cursor-pointer group"
              >
                <div className="min-w-0">
                  <div className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                    Alumbrado · Fusible F1 puenteado
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5 line-clamp-1">
                    La luz enciende incluso con el fusible F1 abierto. Corrige el puente en la línea.
                  </p>
                </div>
                <ArrowRight className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 group-hover:translate-x-0.5 transition-transform" />
              </button>

              <button
                type="button"
                onClick={onOpenThree}
                className="w-full text-left rounded-xl border border-emerald-400/80 dark:border-emerald-700 bg-emerald-50/40 dark:bg-emerald-950/25 hover:bg-emerald-50/80 dark:hover:bg-emerald-950/45 p-3.5 flex items-center justify-between gap-3 transition-colors cursor-pointer group"
              >
                <div className="flex items-start gap-3 min-w-0">
                  <Box className="w-4 h-4 text-emerald-600 dark:text-emerald-400 mt-0.5 shrink-0" />
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                      Explorador 3D · Otto 4T, Motor de Arranque y Piezas
                    </div>
                    <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5 line-clamp-1">
                      Motor Otto 4T, Motor de arranque en corte (Bendix/Solenoide), relé, suspensión e encendido
                    </p>
                  </div>
                </div>
                <ArrowRight className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 group-hover:translate-x-0.5 transition-transform" />
              </button>
            </div>
          </article>
        </section>
      </div>

      {/* Institutional Footer */}
      <footer className="max-w-5xl w-full mx-auto px-4 sm:px-6 pb-6 pt-4 border-t border-slate-200/80 dark:border-slate-800/80 text-center text-xs text-slate-500 dark:text-slate-400">
        Liceo Complejo Educacional Javiera Carrera · Especialidad de Mecánica Automotriz · Aplicación creada por Psicólogo PIE Diego Veas Álvarez
      </footer>
    </div>
  );
}
