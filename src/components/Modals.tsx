import React, { useEffect, useState } from 'react';
import { KeyRound, X } from 'lucide-react';
import {
  hashPasswordSha256,
  TERMINAL_SLEEVES,
  TERMINAL_TIPS,
  WIRE_COLORS,
  WIRE_GAUGES,
  WIRE_ROLE_COLORS,
} from '../data/catalog';
import { normalizeWireMeta } from '../engine/circuitSolver';
import {
  AccountEntry,
  AccountId,
  WireMeta,
  WireRecord,
} from '../types/automotive';

interface WireSpecModalProps {
  open: boolean;
  wire: WireRecord | null;
  onClose: () => void;
  onSave: (color: string, meta: WireMeta) => void;
  onDelete: () => void;
}

export function WireSpecModal({
  open,
  wire,
  onClose,
  onSave,
  onDelete,
}: WireSpecModalProps) {
  const [color, setColor] = useState('#ef4444');
  const [meta, setMeta] = useState<WireMeta>(() => normalizeWireMeta());

  useEffect(() => {
    if (!wire) return;
    setColor(wire[4] || '#ef4444');
    setMeta(normalizeWireMeta(wire[5]));
  }, [wire]);

  if (!open || !wire) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/70 flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-lg rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-2xl overflow-hidden"
      >
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <h3 className="font-display font-semibold text-base">
            Especificación del conductor
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4 max-h-[75vh] overflow-y-auto text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-medium text-slate-600 dark:text-slate-400 mb-1">
                Función en circuito
              </label>
              <select
                value={meta.role}
                onChange={(e) => {
                  const role = e.target.value;
                  const roleCol = WIRE_ROLE_COLORS[role]?.[1];
                  setMeta((prev) => ({ ...prev, role }));
                  if (roleCol) setColor(roleCol);
                }}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
              >
                {Object.keys(WIRE_ROLE_COLORS).map((role) => (
                  <option key={role} value={role}>
                    {role}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block font-medium text-slate-600 dark:text-slate-400 mb-1">
                Sección / calibre
              </label>
              <div className="flex gap-1.5">
                <select
                  value={meta.unit}
                  onChange={(e) =>
                    setMeta((prev) => ({
                      ...prev,
                      unit: e.target.value === 'AWG' ? 'AWG' : 'mm²',
                    }))
                  }
                  className="px-2 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                >
                  <option value="mm²">mm²</option>
                  <option value="AWG">AWG</option>
                </select>
                <select
                  value={meta.gauge}
                  onChange={(e) => setMeta((prev) => ({ ...prev, gauge: e.target.value }))}
                  className="flex-1 px-2.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono text-slate-900 dark:text-slate-100"
                >
                  <option value="">Sin especificar</option>
                  {WIRE_GAUGES[meta.unit].map((g) => (
                    <option key={g} value={g}>
                      {g} {meta.unit}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          <div>
            <label className="block font-medium text-slate-600 dark:text-slate-400 mb-1.5">
              Color del aislante
            </label>
            <div className="flex flex-wrap gap-2">
              {WIRE_COLORS.map(([label, hex]) => (
                <button
                  key={hex}
                  type="button"
                  onClick={() => setColor(hex)}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs cursor-pointer ${
                    color === hex
                      ? 'border-sky-500 ring-2 ring-sky-500/40 bg-sky-50 dark:bg-sky-950/40 font-semibold'
                      : 'border-slate-200 dark:border-slate-700'
                  }`}
                >
                  <span
                    className="w-3 h-3 rounded-full border border-slate-400"
                    style={{ backgroundColor: hex }}
                  />
                  <span>{label}</span>
                </button>
              ))}
            </div>
          </div>

          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={meta.stripe}
              onChange={(e) => setMeta((prev) => ({ ...prev, stripe: e.target.checked }))}
              className="rounded"
            />
            <span>Conductor trazado / bicolor (línea segmentada en plano)</span>
          </label>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-slate-200 dark:border-slate-800">
            {(['a', 'b'] as const).map((endKey) => (
              <div key={endKey} className="space-y-2">
                <div className="font-semibold text-slate-700 dark:text-slate-300">
                  Terminal extremo {endKey.toUpperCase()}
                </div>
                <select
                  value={meta[endKey].tip}
                  onChange={(e) =>
                    setMeta((prev) => ({
                      ...prev,
                      [endKey]: { ...prev[endKey], tip: e.target.value },
                    }))
                  }
                  className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                >
                  {TERMINAL_TIPS.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
                <select
                  value={meta[endKey].sleeve}
                  onChange={(e) =>
                    setMeta((prev) => ({
                      ...prev,
                      [endKey]: { ...prev[endKey], sleeve: e.target.value },
                    }))
                  }
                  className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                >
                  {TERMINAL_SLEEVES.map(([s]) => (
                    <option key={s} value={s}>
                      Funda: {s}
                    </option>
                  ))}
                </select>
              </div>
            ))}
          </div>
        </div>

        <div className="px-5 py-3.5 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2 bg-slate-50 dark:bg-slate-950/60">
          <button
            type="button"
            onClick={() => {
              onDelete();
              onClose();
            }}
            className="px-3 py-1.5 rounded-lg text-xs font-medium text-red-600 dark:text-red-400 border border-red-300 dark:border-red-900 hover:bg-red-50 dark:hover:bg-red-950/40 cursor-pointer"
          >
            Eliminar cable
          </button>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-3 py-1.5 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="button"
              onClick={() => {
                onSave(color, meta);
                onClose();
              }}
              className="px-4 py-1.5 rounded-lg text-xs font-semibold bg-sky-600 hover:bg-sky-700 text-white cursor-pointer"
            >
              Guardar cambios
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

interface PasswordManagerModalProps {
  open: boolean;
  accounts: AccountEntry[];
  onClose: () => void;
  onSaveAccountHash: (user: AccountId, newHash: string) => void;
}

export function PasswordManagerModal({
  open,
  accounts,
  onClose,
  onSaveAccountHash,
}: PasswordManagerModalProps) {
  const [targetUser, setTargetUser] = useState<AccountId>('tercero');
  const [newPass, setNewPass] = useState('');
  const [status, setStatus] = useState('');

  if (!open) return null;

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPass.trim().length < 4) {
      setStatus('La nueva clave debe tener al menos 4 caracteres.');
      return;
    }
    const digest = await hashPasswordSha256(newPass.trim());
    onSaveAccountHash(targetUser, digest);
    setNewPass('');
    setStatus('Clave actualizada correctamente.');
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/70 flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-2xl overflow-hidden"
      >
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <KeyRound className="w-4 h-4 text-amber-500" />
            <h3 className="font-display font-semibold text-base">
              Gestión de claves docentes
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSave} className="p-5 space-y-4 text-xs">
          <div>
            <label className="block font-medium text-slate-600 dark:text-slate-400 mb-1">
              Cuenta a actualizar
            </label>
            <select
              value={targetUser}
              onChange={(e) => {
                setTargetUser(e.target.value as AccountId);
                setStatus('');
              }}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
            >
              {accounts.map((acc) => (
                <option key={acc.user} value={acc.user}>
                  {acc.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block font-medium text-slate-600 dark:text-slate-400 mb-1">
              Nueva contraseña
            </label>
            <input
              type="password"
              value={newPass}
              onChange={(e) => setNewPass(e.target.value)}
              placeholder="Mínimo 4 caracteres"
              className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
            />
          </div>

          {status && (
            <p className="text-xs font-medium text-sky-700 dark:text-sky-300">
              {status}
            </p>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 cursor-pointer"
            >
              Cerrar
            </button>
            <button
              type="submit"
              className="px-4 py-1.5 rounded-lg font-semibold bg-amber-600 hover:bg-amber-700 text-white cursor-pointer"
            >
              Actualizar clave
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

interface ConfirmModalProps {
  open: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmModal({
  open,
  title,
  message,
  confirmLabel = 'Confirmar',
  onConfirm,
  onCancel,
}: ConfirmModalProps) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/70 flex items-center justify-center p-4"
      onClick={onCancel}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-sm rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-2xl p-5 space-y-4"
      >
        <div>
          <h3 className="font-display font-semibold text-base mb-1">{title}</h3>
          <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
            {message}
          </p>
        </div>
        <div className="flex justify-end gap-2">
          <button
            type="button"
            onClick={onCancel}
            className="px-3.5 py-1.5 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-700 cursor-pointer"
          >
            Cancelar
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="px-4 py-1.5 rounded-lg text-xs font-semibold bg-red-600 hover:bg-red-700 text-white cursor-pointer"
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
