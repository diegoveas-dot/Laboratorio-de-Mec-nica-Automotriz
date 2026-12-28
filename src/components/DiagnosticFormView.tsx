import React, { useState } from 'react';
import { Calculator, Plus, RotateCcw, Trash2 } from 'lucide-react';
import { SCHOOL_CREST_DATA_URL } from '../data/crest';
import {
  computeRepairGrandTotal,
  createDefaultDiagnosticForm,
  createEmptyNextChangeRow,
  createEmptyRepairRow,
  formatClp,
  parseNumericMoney,
} from '../engine/diagnosticPdf';
import {
  DiagnosticFormData,
  DiagnosticNextChangeItem,
  DiagnosticRepairItem,
} from '../types/automotive';

interface DiagnosticFormViewProps {
  form: DiagnosticFormData;
  onChange: (next: DiagnosticFormData) => void;
}

export function DiagnosticFormView({ form, onChange }: DiagnosticFormViewProps) {
  const [autoIva, setAutoIva] = useState(true);

  const updateField = <K extends keyof DiagnosticFormData>(
    key: K,
    value: DiagnosticFormData[K]
  ) => {
    onChange({ ...form, [key]: value });
  };

  const handleRepairChange = (
    id: number,
    field: keyof DiagnosticRepairItem,
    value: string
  ) => {
    const nextRepairs = form.repairs.map((row) => {
      if (row.id !== id) return row;
      const updated: DiagnosticRepairItem = { ...row, [field]: value };

      if (autoIva) {
        const qtyNum = Math.max(1, parseNumericMoney(updated.qty) || 1);
        if (field === 'unitPrice' || field === 'qty') {
          const unitNum = parseNumericMoney(updated.unitPrice);
          if (unitNum > 0) {
            const ivaUnit = Math.round(unitNum * 1.19);
            updated.unitPriceIva = String(ivaUnit);
            updated.total = String(Math.round(ivaUnit * qtyNum));
          } else if (field === 'unitPrice' && !value.trim()) {
            updated.unitPriceIva = '';
            updated.total = '';
          }
        } else if (field === 'unitPriceIva') {
          const ivaUnit = parseNumericMoney(updated.unitPriceIva);
          if (ivaUnit > 0) {
            updated.total = String(Math.round(ivaUnit * qtyNum));
          } else if (!value.trim()) {
            updated.total = '';
          }
        }
      }

      return updated;
    });

    onChange({
      ...form,
      repairs: nextRepairs,
      manualGrandTotal: autoIva ? '' : form.manualGrandTotal,
    });
  };

  const handleAddRepairRow = () => {
    const maxId = form.repairs.reduce((m, r) => Math.max(m, r.id), 0);
    onChange({
      ...form,
      repairs: [...form.repairs, createEmptyRepairRow(maxId + 1)],
    });
  };

  const handleDeleteRepairRow = (id: number) => {
    if (form.repairs.length <= 1) return;
    onChange({
      ...form,
      repairs: form.repairs.filter((r) => r.id !== id),
    });
  };

  const handleNextChangeEdit = (
    id: number,
    field: keyof DiagnosticNextChangeItem,
    value: string
  ) => {
    onChange({
      ...form,
      nextChanges: form.nextChanges.map((row) =>
        row.id === id ? { ...row, [field]: value } : row
      ),
    });
  };

  const handleAddNextChangeRow = () => {
    const maxId = form.nextChanges.reduce((m, r) => Math.max(m, r.id), 0);
    onChange({
      ...form,
      nextChanges: [...form.nextChanges, createEmptyNextChangeRow(maxId + 1)],
    });
  };

  const handleDeleteNextChangeRow = (id: number) => {
    if (form.nextChanges.length <= 1) return;
    onChange({
      ...form,
      nextChanges: form.nextChanges.filter((r) => r.id !== id),
    });
  };

  const handleClearAll = () => {
    onChange(createDefaultDiagnosticForm());
  };

  const computedGrandTotal = computeRepairGrandTotal(form);
  const grandTotalDisplay = form.manualGrandTotal
    ? form.manualGrandTotal
    : formatClp(computedGrandTotal);

  const cellInputClass =
    'w-full bg-transparent text-xs sm:text-[13px] text-slate-900 placeholder:text-slate-400 print:placeholder:text-transparent focus:outline-none focus:bg-sky-50/70 px-1.5 py-0.5 rounded-sm';

  return (
    <div className="max-w-[920px] mx-auto space-y-3 print:space-y-0 print:max-w-none">
      {/* Compact Form Controls Bar (hidden on print) */}
      <div className="print:hidden rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-4 py-2.5 flex flex-wrap items-center justify-between gap-2.5">
        <div className="min-w-0">
          <div className="text-xs font-semibold text-slate-900 dark:text-slate-100">
            Ficha editable de Diagnóstico y Reparación
          </div>
          <div className="text-[11px] text-slate-500 dark:text-slate-400">
            Completa todos los campos del cliente y vehículo; luego usa Guardar en PDF o Imprimir en la barra superior.
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setAutoIva((v) => !v)}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
              autoIva
                ? 'border-sky-600 bg-sky-50 dark:bg-sky-950/60 text-sky-700 dark:text-sky-300'
                : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300'
            }`}
            title="Calcula automáticamente +19% IVA y totales al ingresar Precio Unitario"
          >
            <Calculator className="w-3.5 h-3.5" />
            <span>Auto IVA 19%: {autoIva ? 'Sí' : 'No'}</span>
          </button>

          <button
            type="button"
            onClick={handleAddRepairRow}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Fila reparación</span>
          </button>

          <button
            type="button"
            onClick={handleAddNextChangeRow}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Fila cambio</span>
          </button>

          <button
            type="button"
            onClick={handleClearAll}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 cursor-pointer"
            title="Vaciar todos los campos de la ficha"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Limpiar ficha</span>
          </button>
        </div>
      </div>

      {/* Printable Workshop Document Sheet */}
      <div className="diagnostic-sheet-shell bg-white text-slate-900 border-[1.5px] border-slate-900 shadow-sm">
        {/* Institutional Title Header */}
        <div className="border-b border-slate-900 px-4 py-2.5 text-center">
          <div className="font-display font-bold text-sm sm:text-base tracking-wide text-[#0b396b]">
            LICEO COMPLEJO EDUCACIONAL JAVIERA CARRERA
          </div>
          <div className="font-display font-bold text-xs sm:text-[13px] tracking-wide text-slate-900 mt-0.5">
            DIAGNÓSTICO Y REPARACIÓN - MECÁNICA AUTOMOTRIZ
          </div>
        </div>

        {/* Customer & Vehicle Identification Grid + School Crest */}
        <div className="grid grid-cols-12 border-b border-slate-900">
          <div className="col-span-9 sm:col-span-10 border-r border-slate-900">
            {/* Row 1: CLIENTE / RUT */}
            <div className="grid grid-cols-2 border-b border-slate-900">
              <div className="flex items-center gap-1 px-2 py-1 border-r border-slate-900">
                <span className="text-[11px] font-bold text-[#0b396b] shrink-0">CLIENTE:</span>
                <input
                  type="text"
                  value={form.client}
                  onChange={(e) => updateField('client', e.target.value)}
                  placeholder="Nombre completo"
                  aria-label="Cliente"
                  className={cellInputClass}
                />
              </div>
              <div className="flex items-center gap-1 px-2 py-1">
                <span className="text-[11px] font-bold text-[#0b396b] shrink-0">RUT:</span>
                <input
                  type="text"
                  value={form.rut}
                  onChange={(e) => updateField('rut', e.target.value)}
                  placeholder="12.345.678-9"
                  aria-label="RUT"
                  className={`${cellInputClass} font-mono`}
                />
              </div>
            </div>

            {/* Row 2: CORREO / TELÉFONO */}
            <div className="grid grid-cols-2 border-b border-slate-900">
              <div className="flex items-center gap-1 px-2 py-1 border-r border-slate-900">
                <span className="text-[11px] font-bold text-[#0b396b] shrink-0">CORREO:</span>
                <input
                  type="email"
                  value={form.email}
                  onChange={(e) => updateField('email', e.target.value)}
                  placeholder="correo@ejemplo.cl"
                  aria-label="Correo"
                  className={cellInputClass}
                />
              </div>
              <div className="flex items-center gap-1 px-2 py-1">
                <span className="text-[11px] font-bold text-[#0b396b] shrink-0">TELÉFONO:</span>
                <input
                  type="tel"
                  value={form.phone}
                  onChange={(e) => updateField('phone', e.target.value)}
                  placeholder="+56 9 ..."
                  aria-label="Teléfono"
                  className={`${cellInputClass} font-mono`}
                />
              </div>
            </div>

            {/* Row 3: VEHÍCULO / PATENTE */}
            <div className="grid grid-cols-2 border-b border-slate-900">
              <div className="flex items-center gap-1 px-2 py-1 border-r border-slate-900">
                <span className="text-[11px] font-bold text-[#0b396b] shrink-0">VEHÍCULO:</span>
                <input
                  type="text"
                  value={form.vehicle}
                  onChange={(e) => updateField('vehicle', e.target.value)}
                  placeholder="Marca y modelo"
                  aria-label="Vehículo"
                  className={cellInputClass}
                />
              </div>
              <div className="flex items-center gap-1 px-2 py-1">
                <span className="text-[11px] font-bold text-[#0b396b] shrink-0">PATENTE:</span>
                <input
                  type="text"
                  value={form.plate}
                  onChange={(e) => updateField('plate', e.target.value.toUpperCase())}
                  placeholder="AA-BB-11"
                  aria-label="Patente"
                  className={`${cellInputClass} font-mono uppercase`}
                />
              </div>
            </div>

            {/* Row 4: KM ACTUAL / AÑO */}
            <div className="grid grid-cols-2 border-b border-slate-900">
              <div className="flex items-center gap-1 px-2 py-1 border-r border-slate-900">
                <span className="text-[11px] font-bold text-[#0b396b] shrink-0">KM ACTUAL:</span>
                <input
                  type="text"
                  value={form.currentKm}
                  onChange={(e) => updateField('currentKm', e.target.value)}
                  placeholder="Ej. 124.500"
                  aria-label="KM Actual"
                  className={`${cellInputClass} font-mono tabular-nums`}
                />
              </div>
              <div className="flex items-center gap-1 px-2 py-1">
                <span className="text-[11px] font-bold text-[#0b396b] shrink-0">AÑO:</span>
                <input
                  type="text"
                  value={form.year}
                  onChange={(e) => updateField('year', e.target.value)}
                  placeholder="Ej. 2019"
                  aria-label="Año"
                  className={`${cellInputClass} font-mono tabular-nums`}
                />
              </div>
            </div>

            {/* Row 5: N° VIN */}
            <div className="flex items-center gap-1 px-2 py-1">
              <span className="text-[11px] font-bold text-[#0b396b] shrink-0">N° VIN:</span>
              <input
                type="text"
                value={form.vin}
                onChange={(e) => updateField('vin', e.target.value.toUpperCase())}
                placeholder="17 caracteres del chasis"
                aria-label="Número VIN"
                className={`${cellInputClass} font-mono uppercase`}
              />
            </div>
          </div>

          {/* Right Crest Box spanning Rows 1-5 */}
          <div className="col-span-3 sm:col-span-2 flex items-center justify-center p-2 bg-white">
            <img
              src={SCHOOL_CREST_DATA_URL}
              alt="Insignia Liceo Complejo Educacional Javiera Carrera"
              className="w-20 h-24 sm:w-24 sm:h-28 object-contain"
            />
          </div>
        </div>

        {/* Row 6: Full-width N° MOTOR + optional Fecha/Técnico */}
        <div className="grid grid-cols-2 border-b border-slate-900">
          <div className="flex items-center gap-1 px-2 py-1 border-r border-slate-900">
            <span className="text-[11px] font-bold text-[#0b396b] shrink-0">N° MOTOR:</span>
            <input
              type="text"
              value={form.engineNumber}
              onChange={(e) => updateField('engineNumber', e.target.value.toUpperCase())}
              placeholder="Código / serie de motor"
              aria-label="Número de motor"
              className={`${cellInputClass} font-mono uppercase`}
            />
          </div>
          <div className="flex items-center gap-1 px-2 py-1">
            <input
              type="text"
              value={form.extraMeta}
              onChange={(e) => updateField('extraMeta', e.target.value)}
              placeholder="Fecha / Técnico responsable (opcional)"
              aria-label="Fecha o técnico responsable"
              className={cellInputClass}
            />
          </div>
        </div>

        {/* DIAGNÓSTICO Section */}
        <div className="border-b border-slate-900 py-1 text-center font-display font-bold text-xs tracking-wider text-slate-900">
          DIAGNÓSTICO
        </div>
        <div className="bg-[#0b396b] text-white font-bold text-xs px-2.5 py-1 border-b border-slate-900">
          Descripción del Diagnóstico
        </div>
        <div className="border-b border-slate-900 p-2">
          <textarea
            value={form.description}
            onChange={(e) => updateField('description', e.target.value)}
            rows={7}
            placeholder="Describe síntomas reportados por el cliente, inspecciones realizadas, mediciones y causa de la falla..."
            aria-label="Descripción del Diagnóstico"
            className="w-full min-h-[155px] resize-y bg-transparent text-xs sm:text-[13px] leading-relaxed text-slate-900 placeholder:text-slate-400 print:placeholder:text-transparent focus:outline-none focus:bg-sky-50/50 p-1"
          />
        </div>

        {/* REPARACIÓN Section */}
        <div className="border-b border-slate-900 py-1 text-center font-display font-bold text-xs tracking-wider text-slate-900">
          REPARACIÓN
        </div>

        <table className="w-full border-collapse table-fixed">
          <thead>
            <tr className="bg-[#0b396b] text-white text-[11px] sm:text-xs font-bold">
              <th className="w-[41%] py-1.5 px-2 border-b border-r border-slate-900 text-center">
                Componente y Cantidad
              </th>
              <th className="w-[19%] py-1.5 px-2 border-b border-r border-slate-900 text-center">
                Precio Unitario
              </th>
              <th className="w-[21%] py-1.5 px-2 border-b border-r border-slate-900 text-center">
                Precio Unitario + IVA
              </th>
              <th className="w-[19%] py-1.5 px-2 border-b border-slate-900 text-center">
                TOTAL
              </th>
            </tr>
          </thead>
          <tbody>
            {form.repairs.map((row, idx) => (
              <tr key={row.id} className="border-b border-slate-900 group">
                <td className="border-r border-slate-900 px-1.5 py-1 align-middle">
                  <div className="flex items-center gap-1">
                    <input
                      type="text"
                      value={row.component}
                      onChange={(e) => handleRepairChange(row.id, 'component', e.target.value)}
                      placeholder={idx === 0 ? 'Ej. Pastillas de freno delanteras' : ''}
                      aria-label={`Componente reparación ${idx + 1}`}
                      className={`${cellInputClass} flex-1 min-w-0`}
                    />
                    <div className="flex items-center gap-0.5 shrink-0 print:hidden">
                      <span className="text-[10px] text-slate-400">Cant.</span>
                      <input
                        type="text"
                        value={row.qty}
                        onChange={(e) => handleRepairChange(row.id, 'qty', e.target.value)}
                        aria-label={`Cantidad reparación ${idx + 1}`}
                        className="w-10 text-center text-xs font-mono tabular-nums border border-slate-200 rounded px-1 py-0.5 text-slate-800 focus:outline-none focus:border-sky-500"
                      />
                    </div>
                  </div>
                </td>
                <td className="border-r border-slate-900 px-1.5 py-1 align-middle">
                  <input
                    type="text"
                    value={row.unitPrice}
                    onChange={(e) => handleRepairChange(row.id, 'unitPrice', e.target.value)}
                    placeholder={idx === 0 ? '25000' : ''}
                    aria-label={`Precio unitario ${idx + 1}`}
                    className={`${cellInputClass} text-right font-mono tabular-nums`}
                  />
                </td>
                <td className="border-r border-slate-900 px-1.5 py-1 align-middle">
                  <input
                    type="text"
                    value={row.unitPriceIva}
                    onChange={(e) => handleRepairChange(row.id, 'unitPriceIva', e.target.value)}
                    placeholder={idx === 0 ? '29750' : ''}
                    aria-label={`Precio unitario más IVA ${idx + 1}`}
                    className={`${cellInputClass} text-right font-mono tabular-nums`}
                  />
                </td>
                <td className="px-1.5 py-1 align-middle">
                  <div className="flex items-center gap-1">
                    <input
                      type="text"
                      value={row.total}
                      onChange={(e) => handleRepairChange(row.id, 'total', e.target.value)}
                      placeholder={idx === 0 ? '29750' : ''}
                      aria-label={`Total fila ${idx + 1}`}
                      className={`${cellInputClass} text-right font-mono font-semibold tabular-nums flex-1 min-w-0`}
                    />
                    {form.repairs.length > 1 && (
                      <button
                        type="button"
                        onClick={() => handleDeleteRepairRow(row.id)}
                        title="Eliminar fila"
                        className="print:hidden opacity-0 group-hover:opacity-100 focus:opacity-100 p-0.5 text-slate-400 hover:text-red-600 cursor-pointer shrink-0 transition-opacity"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
            {/* PRECIO TOTAL Row */}
            <tr className="border-b border-slate-900 bg-slate-50/70">
              <td
                colSpan={3}
                className="border-r border-slate-900 px-2.5 py-1.5 text-right text-xs font-bold tracking-wide text-slate-900"
              >
                PRECIO TOTAL
              </td>
              <td className="px-1.5 py-1">
                <input
                  type="text"
                  value={grandTotalDisplay}
                  onChange={(e) => updateField('manualGrandTotal', e.target.value)}
                  placeholder="$ 0"
                  aria-label="Precio Total"
                  className={`${cellInputClass} text-right font-mono font-bold tabular-nums`}
                />
              </td>
            </tr>
          </tbody>
        </table>

        {/* CONTROL DE PRÓXIMOS CAMBIOS Section */}
        <div className="border-b border-slate-900 py-1 text-center font-display font-bold text-xs tracking-wider text-slate-900">
          CONTROL DE PRÓXIMOS CAMBIOS
        </div>

        <table className="w-full border-collapse table-fixed">
          <thead>
            <tr className="bg-[#0b396b] text-white text-[11px] sm:text-xs font-bold">
              <th className="w-[34%] py-1.5 px-2 border-b border-r border-slate-900 text-center">
                Componente
              </th>
              <th className="w-[28%] py-1.5 px-2 border-b border-r border-slate-900 text-center">
                KM Actual
              </th>
              <th className="w-[38%] py-1.5 px-2 border-b border-slate-900 text-center">
                KM Próximo Cambio
              </th>
            </tr>
          </thead>
          <tbody>
            {form.nextChanges.map((row, idx) => (
              <tr
                key={row.id}
                className={`${
                  idx < form.nextChanges.length - 1 ? 'border-b border-slate-900' : ''
                } group`}
              >
                <td className="border-r border-slate-900 px-1.5 py-1 align-middle">
                  <input
                    type="text"
                    value={row.component}
                    onChange={(e) => handleNextChangeEdit(row.id, 'component', e.target.value)}
                    placeholder={idx === 0 ? 'Ej. Aceite motor + filtro' : ''}
                    aria-label={`Componente próximo cambio ${idx + 1}`}
                    className={cellInputClass}
                  />
                </td>
                <td className="border-r border-slate-900 px-1.5 py-1 align-middle">
                  <input
                    type="text"
                    value={row.currentKm}
                    onChange={(e) => handleNextChangeEdit(row.id, 'currentKm', e.target.value)}
                    placeholder={idx === 0 ? '124.500 km' : ''}
                    aria-label={`Kilometraje actual ${idx + 1}`}
                    className={`${cellInputClass} text-center font-mono tabular-nums`}
                  />
                </td>
                <td className="px-1.5 py-1 align-middle">
                  <div className="flex items-center gap-1">
                    <input
                      type="text"
                      value={row.nextKm}
                      onChange={(e) => handleNextChangeEdit(row.id, 'nextKm', e.target.value)}
                      placeholder={idx === 0 ? '134.500 km' : ''}
                      aria-label={`Kilometraje próximo cambio ${idx + 1}`}
                      className={`${cellInputClass} text-center font-mono tabular-nums flex-1 min-w-0`}
                    />
                    {form.nextChanges.length > 1 && (
                      <button
                        type="button"
                        onClick={() => handleDeleteNextChangeRow(row.id)}
                        title="Eliminar fila"
                        className="print:hidden opacity-0 group-hover:opacity-100 focus:opacity-100 p-0.5 text-slate-400 hover:text-red-600 cursor-pointer shrink-0 transition-opacity"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Bottom Institutional Attribution matching the reference sheet */}
      <div className="text-center text-[10px] sm:text-[11px] font-semibold tracking-wide text-[#0b396b] dark:text-sky-300 print:text-[#0b396b] pt-1 pb-3">
        MATERIAL DISEÑADO POR DIEGO VEAS Y CONSTANZA RODRIGUEZ · PROGRAMA DE INTEGRACIÓN ESCOLAR
      </div>
    </div>
  );
}
