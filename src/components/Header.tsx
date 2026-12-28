import React, { useState } from 'react';
import {
  FileDown,
  FolderOpen,
  Home,
  KeyRound,
  LogOut,
  Moon,
  Printer,
  Save,
  Sun,
  Wrench,
} from 'lucide-react';
import { useTheme } from '../context/ThemeContext';
import { AUTOMOTIVE_EMBLEM_SRC } from '../data/catalog';
import { SCHOOL_CREST_DATA_URL } from '../data/crest';
import { SessionAccount } from '../types/automotive';

interface HeaderProps {
  account: SessionAccount;
  accountName: string;
  showWorkspaceActions: boolean;
  diagnosticFormMode?: boolean;
  labMode?: boolean;
  onGoHome: () => void;
  onSaveProject: () => void;
  onOpenProject: () => void;
  onDownloadDiagnosticPdf?: () => void;
  onPrintDiagnosticForm?: () => void;
  onOpenPasswords: () => void;
  onLogout: () => void;
}

export function BrandEmblem({ size = 'md' }: { size?: 'sm' | 'md' | 'lg' }) {
  const [failed, setFailed] = useState(false);
  const dim =
    size === 'lg'
      ? 'w-16 h-16 p-1'
      : size === 'md'
      ? 'w-11 h-11 p-0.5'
      : 'w-10 h-10 p-0.5';

  if (failed) {
    return (
      <div
        className={`${dim} rounded-xl bg-gradient-to-br from-[#0b2545] to-[#133b6e] border border-amber-400/70 flex items-center justify-center shrink-0 text-amber-300 shadow-sm`}
      >
        <Wrench className={size === 'lg' ? 'w-7 h-7' : 'w-4 h-4'} />
      </div>
    );
  }

  return (
    <div
      className={`${dim} rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 flex items-center justify-center shrink-0 shadow-sm overflow-hidden`}
    >
      <img
        src={AUTOMOTIVE_EMBLEM_SRC}
        alt="Insignia Mecánica Automotriz"
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className="w-full h-full object-contain rounded-lg"
      />
    </div>
  );
}

export function SchoolCrest({ size = 'md' }: { size?: 'sm' | 'md' | 'lg' }) {
  const dim =
    size === 'lg'
      ? 'w-14 h-16 p-1'
      : size === 'md'
      ? 'w-10 h-11 p-0.5'
      : 'w-9 h-10 p-0.5';

  return (
    <div
      className={`${dim} rounded-xl bg-[#040d2e] border border-slate-200 dark:border-slate-700 flex items-center justify-center shrink-0 shadow-sm overflow-hidden`}
    >
      <img
        src={SCHOOL_CREST_DATA_URL}
        alt="Insignia Liceo Complejo Educacional Javiera Carrera"
        referrerPolicy="no-referrer"
        className="w-full h-full object-contain rounded-lg"
      />
    </div>
  );
}

export function Header({
  account,
  accountName,
  showWorkspaceActions,
  diagnosticFormMode = false,
  labMode = false,
  onGoHome,
  onSaveProject,
  onOpenProject,
  onDownloadDiagnosticPdf,
  onPrintDiagnosticForm,
  onOpenPasswords,
  onLogout,
}: HeaderProps) {
  const { isLight, toggleTheme } = useTheme();

  return (
    <header className="print:hidden sticky top-0 z-30 border-b border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-slate-950/95 transition-colors">
      <div className="max-w-[1600px] mx-auto px-4 lg:px-6 h-16 flex items-center justify-between gap-4">
        <div className="flex items-center gap-2.5 min-w-0">
          <BrandEmblem size="sm" />
          <SchoolCrest size="sm" />
          <div className="min-w-0 pl-0.5">
            <h1 className="font-display font-semibold text-sm sm:text-base tracking-tight text-slate-900 dark:text-slate-100 truncate">
              Liceo Complejo Educacional Javiera Carrera
            </h1>
            <p className="text-xs font-medium text-sky-700 dark:text-sky-400 truncate">
              Mecánica Automotriz
            </p>
          </div>
        </div>

        {accountName && (
          <div className="hidden xl:block text-xs font-mono text-slate-600 dark:text-slate-300 truncate">
            {accountName}
          </div>
        )}

        <div className="flex items-center gap-2 shrink-0">
          {showWorkspaceActions && (
            <>
              <button
                type="button"
                onClick={onGoHome}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                title="Volver a estaciones de trabajo"
              >
                <Home className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Inicio</span>
              </button>
              {diagnosticFormMode ? (
                <>
                  <button
                    type="button"
                    onClick={onPrintDiagnosticForm}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    title="Imprimir ficha directamente desde la página"
                  >
                    <Printer className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">Imprimir</span>
                  </button>
                  <button
                    type="button"
                    onClick={onDownloadDiagnosticPdf}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold border border-sky-600/30 dark:border-sky-500/30 bg-sky-600 hover:bg-sky-700 text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    title="Descargar ficha completa en PDF"
                  >
                    <FileDown className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">Guardar en PDF</span>
                  </button>
                </>
              ) : labMode ? null : (
                <>
                  <button
                    type="button"
                    onClick={onOpenProject}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    title="Abrir archivo de práctica (.json)"
                  >
                    <FolderOpen className="w-3.5 h-3.5" />
                    <span className="hidden md:inline">Abrir JSON</span>
                  </button>
                  <button
                    type="button"
                    onClick={onSaveProject}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium border border-sky-600/30 dark:border-sky-500/30 bg-sky-50 dark:bg-sky-950/60 text-sky-700 dark:text-sky-300 hover:bg-sky-100 dark:hover:bg-sky-900/60 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    title="Guardar práctica actual en JSON"
                  >
                    <Save className="w-3.5 h-3.5" />
                    <span className="hidden md:inline">Guardar JSON</span>
                  </button>
                </>
              )}
            </>
          )}

          {account === 'docente' && (
            <button
              type="button"
              onClick={onOpenPasswords}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium border border-amber-500/40 bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300 hover:bg-amber-100 dark:hover:bg-amber-900/50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              title="Administrar claves de curso"
            >
              <KeyRound className="w-3.5 h-3.5" />
              <span className="hidden lg:inline">Claves</span>
            </button>
          )}

          <button
            type="button"
            onClick={toggleTheme}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            title={isLight ? 'Cambiar a modo oscuro' : 'Cambiar a modo claro'}
          >
            {isLight ? <Moon className="w-3.5 h-3.5" /> : <Sun className="w-3.5 h-3.5" />}
            <span className="hidden sm:inline">{isLight ? 'Modo oscuro' : 'Modo claro'}</span>
          </button>

          {account && (
            <button
              type="button"
              onClick={onLogout}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:text-red-600 dark:hover:text-red-400 hover:border-red-300 dark:hover:border-red-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              title="Cerrar sesión"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span className="hidden lg:inline">Cerrar sesión</span>
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
