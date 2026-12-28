import React from 'react';
import { Award, CheckCircle2, FileDown, Lock, Printer } from 'lucide-react';
import { jsPDF } from 'jspdf';
import { SCHOOL_CREST_DATA_URL } from '../../data/crest';
import { ASSEMBLY_LEVELS, DETECTIVE_ORDERS } from '../../data/engineLabData';
import { SessionAccount } from '../../types/automotive';
import { EngineLabProgress } from '../../types/engineLab';

interface DiplomaSectionProps {
  progress: EngineLabProgress;
  account: SessionAccount;
  accountName: string;
  teacherUnlocked?: boolean;
}

export const REQUIRED_LEVELS_FOR_DIPLOMA = 4;
export const REQUIRED_ORDERS_FOR_DIPLOMA = 4;

export function getCourseLabel(account: SessionAccount, accountName: string): string {
  if (account === 'tercero') return '3.º Medio · Mecánica Automotriz';
  if (account === 'cuarto') return '4.º Medio · Mecánica Automotriz';
  if (account === 'docente') return 'Especialidad Mecánica Automotriz · Docente';
  return accountName || 'Mecánica Automotriz';
}

export function downloadLabDiplomaPdf(
  studentName: string,
  courseLabel: string,
  completedLevels: number,
  solvedOrders: number,
  totalStars: number,
  xp: number,
  dateStr: string
) {
  const doc = new jsPDF({
    orientation: 'landscape',
    unit: 'mm',
    format: 'a4',
  });

  // Outer frame
  doc.setFillColor(248, 250, 252);
  doc.rect(0, 0, 297, 210, 'F');
  doc.setDrawColor(15, 23, 42);
  doc.setLineWidth(1.5);
  doc.rect(10, 10, 277, 190);
  doc.setDrawColor(2, 132, 199);
  doc.setLineWidth(0.7);
  doc.rect(14, 14, 269, 182);

  try {
    doc.addImage(SCHOOL_CREST_DATA_URL, 'PNG', 24, 22, 22, 24);
  } catch {
    // ignore if image fails
  }

  doc.setTextColor(15, 23, 42);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.text('LICEO COMPLEJO EDUCACIONAL JAVIERA CARRERA', 148.5, 28, { align: 'center' });

  doc.setTextColor(2, 132, 199);
  doc.setFontSize(10);
  doc.text('ESPECIALIDAD DE MECÁNICA AUTOMOTRIZ · LABORATORIO ELÉCTRICO Y DE MOTORES', 148.5, 35, {
    align: 'center',
  });

  doc.setTextColor(15, 23, 42);
  doc.setFontSize(24);
  doc.text('CERTIFICADO DE CAPACITACIÓN TÉCNICA', 148.5, 56, { align: 'center' });

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(12);
  doc.setTextColor(71, 85, 105);
  doc.text('Se otorga el presente reconocimiento formativo al estudiante:', 148.5, 70, {
    align: 'center',
  });

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(22);
  doc.setTextColor(15, 23, 42);
  doc.text((studentName || 'Estudiante de Taller').toUpperCase(), 148.5, 84, {
    align: 'center',
  });

  doc.setDrawColor(203, 213, 225);
  doc.setLineWidth(0.4);
  doc.line(70, 88, 227, 88);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(11);
  doc.setTextColor(51, 65, 85);
  doc.text(
    `Curso / Perfil: ${courseLabel}`,
    148.5,
    97,
    { align: 'center' }
  );

  doc.text(
    'Por haber completado satisfactoriamente las prácticas interactivas de Montaje y Diagnóstico de Fallas',
    148.5,
    110,
    { align: 'center' }
  );
  doc.text(
    'en Motores y Sistemas Eléctricos Automotrices mediante instrumentación con multímetro virtual.',
    148.5,
    117,
    { align: 'center' }
  );

  // Metrics Box
  doc.setFillColor(241, 245, 249);
  doc.setDrawColor(203, 213, 225);
  doc.roundedRect(42, 128, 213, 24, 3, 3, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(15, 23, 42);
  doc.text(`Sistemas Armados: ${completedLevels} / ${ASSEMBLY_LEVELS.length}`, 70, 142, { align: 'center' });
  doc.text(`Averías Resueltas: ${solvedOrders} / ${DETECTIVE_ORDERS.length}`, 124, 142, { align: 'center' });
  doc.text(`Estrellas: ${totalStars}`, 174, 142, { align: 'center' });
  doc.text(`Puntaje: ${xp} XP`, 222, 142, { align: 'center' });

  // Signatures & Date
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.setTextColor(71, 85, 105);
  doc.line(48, 174, 118, 174);
  doc.text('Docente Especialidad Mecánica Automotriz', 83, 180, { align: 'center' });

  doc.line(179, 174, 249, 174);
  doc.text(`Fecha de emisión: ${dateStr}`, 214, 180, { align: 'center' });

  const safeName = (studentName || 'estudiante')
    .toLowerCase()
    .replace(/[^a-z0-9]+/gi, '-');
  doc.save(`diploma-diagnostico-automotriz-${safeName}.pdf`);
}

export function DiplomaSection({
  progress,
  account,
  accountName,
  teacherUnlocked = false,
}: DiplomaSectionProps) {
  const completedCount = progress.completedLevels.length;
  const solvedCount = Object.keys(progress.solvedOrders).length;
  const totalStars = Object.values(progress.solvedOrders).reduce((sum, r) => sum + r.stars, 0);
  const unlocked =
    teacherUnlocked ||
    (completedCount >= REQUIRED_LEVELS_FOR_DIPLOMA && solvedCount >= REQUIRED_ORDERS_FOR_DIPLOMA);

  const courseLabel = getCourseLabel(account, accountName);
  const today = new Date();
  const dateStr =
    progress.diplomaDate ||
    `${String(today.getDate()).padStart(2, '0')}/${String(today.getMonth() + 1).padStart(
      2,
      '0'
    )}/${today.getFullYear()}`;

  const missingLevels = Math.max(0, REQUIRED_LEVELS_FOR_DIPLOMA - completedCount);
  const missingOrders = Math.max(0, REQUIRED_ORDERS_FOR_DIPLOMA - solvedCount);

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="font-display font-semibold text-base text-slate-900 dark:text-slate-100">
            Diploma de Capacitación en Taller
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Se habilita al completar al menos {REQUIRED_LEVELS_FOR_DIPLOMA} sistemas de montaje y{' '}
            {REQUIRED_ORDERS_FOR_DIPLOMA} órdenes de diagnóstico Detective.
          </p>
        </div>

        {unlocked && (
          <div className="flex flex-wrap items-center gap-2 print:hidden">
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Imprimir diploma</span>
            </button>
            <button
              type="button"
              onClick={() =>
                downloadLabDiplomaPdf(
                  progress.studentName || accountName,
                  courseLabel,
                  completedCount,
                  solvedCount,
                  totalStars,
                  progress.xp,
                  dateStr
                )
              }
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold bg-amber-500 hover:bg-amber-600 text-slate-950 transition-colors cursor-pointer"
            >
              <FileDown className="w-3.5 h-3.5" />
              <span>Descargar Diploma PDF</span>
            </button>
          </div>
        )}
      </div>

      {!unlocked ? (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <div className="w-11 h-11 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 flex items-center justify-center text-slate-400 shrink-0">
              <Lock className="w-5 h-5" />
            </div>
            <div className="space-y-1">
              <div className="font-display font-semibold text-sm text-slate-900 dark:text-slate-100">
                Diploma en progreso
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-300">
                {missingLevels > 0 && `Faltan ${missingLevels} niveles de montaje`}
                {missingLevels > 0 && missingOrders > 0 && ' · '}
                {missingOrders > 0 && `Faltan ${missingOrders} órdenes de diagnóstico`}
                {' '}para liberar tu certificado oficial descargable.
              </p>
            </div>
          </div>

          <div className="font-mono text-xs font-semibold text-amber-600 dark:text-amber-400 tabular-nums whitespace-nowrap">
            {completedCount}/{REQUIRED_LEVELS_FOR_DIPLOMA} Montajes · {solvedCount}/{REQUIRED_ORDERS_FOR_DIPLOMA} OTs
          </div>
        </div>
      ) : (
        <div className="diagnostic-sheet-shell rounded-2xl border-2 border-slate-800 dark:border-amber-500/40 bg-white text-slate-900 p-6 sm:p-8 shadow-lg">
          <div className="border border-sky-600/40 rounded-xl p-5 sm:p-7 space-y-5">
            <div className="flex items-center justify-between gap-4 border-b border-slate-200 pb-4">
              <div className="flex items-center gap-3">
                <img
                  src={SCHOOL_CREST_DATA_URL}
                  alt="Insignia Liceo"
                  className="w-12 h-14 object-contain rounded-lg bg-[#040d2e] p-1"
                />
                <div>
                  <div className="font-display font-bold text-sm sm:text-base text-slate-900">
                    Liceo Complejo Educacional Javiera Carrera
                  </div>
                  <div className="text-xs font-semibold text-sky-700">
                    Especialidad de Mecánica Automotriz · Simulador de Diagnóstico Eléctrico y Motores
                  </div>
                </div>
              </div>
              <div className="hidden sm:flex items-center gap-1.5 text-emerald-700 font-mono text-xs font-bold">
                <CheckCircle2 className="w-4 h-4" />
                <span>CERTIFICADO</span>
              </div>
            </div>

            <div className="text-center space-y-2 py-2">
              <div className="inline-flex items-center gap-1.5 text-amber-600 font-mono text-xs font-bold uppercase tracking-wider">
                <Award className="w-4 h-4" />
                <span>Diploma de Aprobación Práctica</span>
              </div>
              <h4 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
                {(progress.studentName || accountName).toUpperCase()}
              </h4>
              <p className="text-xs font-medium text-slate-600">{courseLabel}</p>
              <p className="text-xs sm:text-sm text-slate-700 max-w-2xl mx-auto pt-1 leading-relaxed">
                Completó satisfactoriamente los módulos interactivos de montaje paso a paso y diagnóstico de averías automotrices con instrumentación de multímetro digital.
              </p>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-slate-50 border border-slate-200 rounded-xl p-3.5 text-center">
              <div>
                <div className="text-[11px] text-slate-500">Montajes</div>
                <div className="font-mono text-sm font-bold text-slate-900 tabular-nums">
                  {completedCount} / {ASSEMBLY_LEVELS.length}
                </div>
              </div>
              <div>
                <div className="text-[11px] text-slate-500">Averías (OT)</div>
                <div className="font-mono text-sm font-bold text-slate-900 tabular-nums">
                  {solvedCount} / {DETECTIVE_ORDERS.length}
                </div>
              </div>
              <div>
                <div className="text-[11px] text-slate-500">Estrellas</div>
                <div className="font-mono text-sm font-bold text-amber-600 tabular-nums">
                  {totalStars} ★
                </div>
              </div>
              <div>
                <div className="text-[11px] text-slate-500">Puntaje XP</div>
                <div className="font-mono text-sm font-bold text-sky-700 tabular-nums">
                  {progress.xp} XP
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-4 pt-3 text-xs text-slate-600">
              <div>Fecha de emisión: {dateStr}</div>
              <div className="font-mono">Folio: LCEJC-{completedCount}{solvedCount}-{progress.xp}</div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
