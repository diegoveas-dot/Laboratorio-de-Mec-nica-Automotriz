import React, { useState } from 'react';
import { Eye, Lock, Moon, Sun, UserPlus } from 'lucide-react';
import { useTheme } from '../context/ThemeContext';
import { hashPasswordSha256 } from '../data/catalog';
import { AccountEntry, AccountId, SessionAccount } from '../types/automotive';
import { BrandEmblem, SchoolCrest } from './Header';

interface LoginViewProps {
  accounts: AccountEntry[];
  onLoginSuccess: (account: SessionAccount, name: string) => void;
}

export function LoginView({ accounts, onLoginSuccess }: LoginViewProps) {
  const { isLight, toggleTheme } = useTheme();
  const [selectedUser, setSelectedUser] = useState<AccountId>('tercero');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [checking, setChecking] = useState(false);

  const selectedEntry = accounts.find((a) => a.user === selectedUser) || accounts[0];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedEntry) return;
    setError('');
    setChecking(true);
    try {
      const digest = await hashPasswordSha256(password);
      if (digest === selectedEntry.hash) {
        onLoginSuccess(selectedEntry.user, selectedEntry.name);
      } else {
        setError('Contraseña incorrecta para la cuenta seleccionada.');
      }
    } finally {
      setChecking(false);
    }
  };

  return (
    <div
      className={`min-h-screen flex flex-col justify-between text-slate-900 dark:text-slate-100 transition-colors ${
        isLight ? 'workbench-grid-light' : 'workbench-grid'
      }`}
    >
      {/* Top Bar */}
      <header className="border-b border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-slate-950/95">
        <div className="max-w-[1600px] mx-auto px-4 lg:px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5 min-w-0">
            <BrandEmblem size="sm" />
            <SchoolCrest size="sm" />
            <div className="min-w-0 pl-0.5">
              <div className="font-display font-semibold text-sm sm:text-base text-slate-900 dark:text-slate-100 truncate">
                Liceo Complejo Educacional Javiera Carrera
              </div>
              <div className="text-xs font-medium text-sky-700 dark:text-sky-400 truncate">
                Mecánica Automotriz
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={toggleTheme}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {isLight ? <Moon className="w-3.5 h-3.5" /> : <Sun className="w-3.5 h-3.5" />}
            <span>{isLight ? 'Modo oscuro' : 'Modo claro'}</span>
          </button>
        </div>
      </header>

      {/* Main Split Card */}
      <main className="w-full max-w-4xl mx-auto px-4 sm:px-6 py-8 my-auto">
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-lg overflow-hidden grid grid-cols-1 lg:grid-cols-12">
          {/* Left Institutional Info Column */}
          <section className="lg:col-span-7 p-6 sm:p-8 bg-slate-50/60 dark:bg-slate-900/60 border-b lg:border-b-0 lg:border-r border-slate-200 dark:border-slate-800 flex flex-col justify-between gap-6">
            <div className="space-y-4">
              <div className="flex items-center gap-3">
                <BrandEmblem size="md" />
                <SchoolCrest size="md" />
                <div className="min-w-0">
                  <div className="text-[11px] font-mono font-semibold tracking-wider text-sky-700 dark:text-sky-400 uppercase">
                    Mecánica Automotriz
                  </div>
                  <div className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                    Liceo Complejo Educacional Javiera Carrera
                  </div>
                </div>
              </div>

              <div>
                <h2 className="font-display text-2xl sm:text-[26px] font-bold tracking-tight text-slate-900 dark:text-slate-100 leading-tight">
                  Laboratorio de Mecánica Automotriz
                  <br />
                  Conexión, medición y reconocimiento de piezas
                </h2>
                <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed mt-3">
                  Entrenamiento de electricidad automotriz: conecta baterías, fusibles, relés, luces y motores; mide, diagnostica y explora piezas en 3D.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950/70 p-3.5">
                  <div className="font-mono text-xs font-semibold text-sky-700 dark:text-sky-400 mb-1">
                    Electricidad del vehículo
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                    Baterías, fusibles, relés, luces, motores CC y piezas del motor Otto.
                  </p>
                </div>
                <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950/70 p-3.5">
                  <div className="font-mono text-xs font-semibold text-emerald-700 dark:text-emerald-400 mb-1">
                    Instrumentación y CAD
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                    Multímetro V/A/Ω/Continuidad, montaje automotriz y planos vectoriales.
                  </p>
                </div>
              </div>
            </div>

            <p className="font-mono text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
              Aplicación creada por Psicólogo PIE Diego Veas Álvarez · Uso formativo técnico-profesional
            </p>
          </section>

          {/* Right Form Column */}
          <section className="lg:col-span-5 p-6 sm:p-8 flex flex-col justify-center">
            <div className="mb-5">
              <h3 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100">
                Ingreso al laboratorio
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
                Selecciona tu curso o perfil docente para guardar y diagnosticar circuitos.
              </p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label
                  htmlFor="login-account-select"
                  className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5"
                >
                  Cuenta del curso
                </label>
                <select
                  id="login-account-select"
                  value={selectedUser}
                  onChange={(e) => {
                    setSelectedUser(e.target.value as AccountId);
                    setError('');
                  }}
                  className="w-full px-3 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-sky-500/40 focus:border-sky-500"
                >
                  {accounts.map((acc) => (
                    <option key={acc.user} value={acc.user}>
                      {acc.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="login-password"
                  className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5"
                >
                  Contraseña
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="login-password"
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Ingresa la clave asignada"
                    className="w-full pl-9 pr-3 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-500/40 focus:border-sky-500"
                  />
                </div>
              </div>

              {error && (
                <p className="text-xs font-medium text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900/60 rounded-lg px-3 py-2">
                  {error}
                </p>
              )}

              <button
                type="submit"
                disabled={checking}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-sm font-semibold bg-cyan-600 hover:bg-cyan-700 text-white transition-colors disabled:opacity-60 cursor-pointer"
              >
                <UserPlus className="w-4 h-4" />
                <span>{checking ? 'Verificando…' : 'Ingresar al tablero'}</span>
              </button>

              <button
                type="button"
                onClick={() => onLoginSuccess('guest', 'Estudiante Invitado')}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer leading-snug text-center"
              >
                <Eye className="w-4 h-4 shrink-0" />
                <span>Entrar como invitado para explorar y armar circuitos</span>
              </button>
            </form>
          </section>
        </div>
      </main>

      <div className="h-4" />
    </div>
  );
}
