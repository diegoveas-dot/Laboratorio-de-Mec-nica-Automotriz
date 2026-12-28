import { jsPDF } from 'jspdf';
import { SCHOOL_CREST_DATA_URL } from '../data/crest';
import {
  DiagnosticFormData,
  DiagnosticNextChangeItem,
  DiagnosticRepairItem,
} from '../types/automotive';

export const STORAGE_DIAGNOSTIC_FORM_KEY = 'lcejc-diagnostic-form-v1';

export function createEmptyRepairRow(id: number): DiagnosticRepairItem {
  return {
    id,
    component: '',
    qty: '1',
    unitPrice: '',
    unitPriceIva: '',
    total: '',
  };
}

export function createEmptyNextChangeRow(id: number): DiagnosticNextChangeItem {
  return {
    id,
    component: '',
    currentKm: '',
    nextKm: '',
  };
}

export function createDefaultDiagnosticForm(): DiagnosticFormData {
  return {
    client: '',
    rut: '',
    email: '',
    phone: '',
    vehicle: '',
    plate: '',
    currentKm: '',
    year: '',
    vin: '',
    engineNumber: '',
    extraMeta: '',
    description: '',
    repairs: Array.from({ length: 6 }, (_, i) => createEmptyRepairRow(i + 1)),
    manualGrandTotal: '',
    nextChanges: Array.from({ length: 5 }, (_, i) => createEmptyNextChangeRow(i + 1)),
  };
}

export function parseNumericMoney(raw: string): number {
  const digits = String(raw || '').replace(/[^\d.-]/g, '');
  if (!digits) return 0;
  const parsed = Number(digits);
  return Number.isFinite(parsed) ? parsed : 0;
}

export function formatClp(amount: number): string {
  if (!Number.isFinite(amount) || amount === 0) return '';
  return `$ ${Math.round(amount).toLocaleString('es-CL')}`;
}

export function formatMoneyDisplay(raw: string): string {
  const trimmed = String(raw || '').trim();
  if (!trimmed) return '';
  const num = parseNumericMoney(trimmed);
  if (num > 0 && /^[\d.,\s$]+$/.test(trimmed)) {
    return `$ ${Math.round(num).toLocaleString('es-CL')}`;
  }
  return trimmed;
}

export function computeRepairGrandTotal(form: DiagnosticFormData): number {
  return form.repairs.reduce((sum, row) => sum + parseNumericMoney(row.total), 0);
}

export function formatComponentQtyLabel(row: DiagnosticRepairItem): string {
  const comp = row.component.trim();
  const qty = row.qty.trim();
  if (!comp) return '';
  if (!qty || qty === '1') return comp;
  return `${comp} (x${qty})`;
}

export function downloadDiagnosticFormPdf(form: DiagnosticFormData): void {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const left = 12;
  const pageW = 210;
  const contentW = pageW - left * 2; // 186 mm
  const navy: [number, number, number] = [11, 57, 107];
  const ink: [number, number, number] = [15, 23, 42];
  const muted: [number, number, number] = [51, 65, 85];

  let y = 10;

  // 1. Top Title Box
  const titleH = 12.5;
  doc.setDrawColor(...ink);
  doc.setLineWidth(0.35);
  doc.rect(left, y, contentW, titleH);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(...navy);
  doc.text('LICEO COMPLEJO EDUCACIONAL JAVIERA CARRERA', left + contentW / 2, y + 5, {
    align: 'center',
  });

  doc.setFontSize(8);
  doc.setTextColor(...ink);
  doc.text('DIAGNÓSTICO Y REPARACIÓN - MECÁNICA AUTOMOTRIZ', left + contentW / 2, y + 9.8, {
    align: 'center',
  });
  y += titleH;

  // 2. Customer & Vehicle Header Table (left 144mm) + Crest (right 42mm)
  const infoLeftW = 144;
  const crestBoxW = contentW - infoLeftW; // 42mm
  const colHalfW = infoLeftW / 2; // 72mm
  const rowH = 6.2;

  const twoColRows: Array<[string, string, string, string]> = [
    ['CLIENTE:', form.client, 'RUT:', form.rut],
    ['CORREO:', form.email, 'TELÉFONO:', form.phone],
    ['VEHÍCULO:', form.vehicle, 'PATENTE:', form.plate],
    ['KM ACTUAL:', form.currentKm, 'AÑO:', form.year],
  ];

  // Outer frame for crest + 5 rows
  doc.rect(left + infoLeftW, y, crestBoxW, rowH * 5);
  try {
    // Crest PNG aspect ~114x144 (0.79)
    doc.addImage(SCHOOL_CREST_DATA_URL, 'PNG', left + infoLeftW + 9.5, y + 2, 22, 27.5);
  } catch {
    // Fallback text if image fails
    doc.setFontSize(6.5);
    doc.text('LCEJC', left + infoLeftW + crestBoxW / 2, y + 16, { align: 'center' });
  }

  for (let r = 0; r < twoColRows.length; r += 1) {
    const [lblL, valL, lblR, valR] = twoColRows[r];
    doc.rect(left, y, colHalfW, rowH);
    doc.rect(left + colHalfW, y, colHalfW, rowH);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(6.8);
    doc.setTextColor(...navy);
    doc.text(lblL, left + 1.5, y + 4.2);
    doc.text(lblR, left + colHalfW + 1.5, y + 4.2);

    const lblLW = doc.getTextWidth(lblL) + 3;
    const lblRW = doc.getTextWidth(lblR) + 3;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(...ink);
    if (valL) {
      doc.text(doc.splitTextToSize(valL.trim(), colHalfW - lblLW - 2)[0] || '', left + lblLW, y + 4.2);
    }
    if (valR) {
      doc.text(
        doc.splitTextToSize(valR.trim(), colHalfW - lblRW - 2)[0] || '',
        left + colHalfW + lblRW,
        y + 4.2
      );
    }
    y += rowH;
  }

  // Row 5: N° VIN (spans left 144mm)
  doc.rect(left, y, infoLeftW, rowH);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(6.8);
  doc.setTextColor(...navy);
  doc.text('N° VIN:', left + 1.5, y + 4.2);
  if (form.vin.trim()) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(...ink);
    doc.text(form.vin.trim().slice(0, 62), left + 14, y + 4.2);
  }
  y += rowH;

  // Row 6: N° MOTOR (full width split in 2)
  const fullHalfW = contentW / 2;
  doc.rect(left, y, fullHalfW, rowH);
  doc.rect(left + fullHalfW, y, fullHalfW, rowH);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(6.8);
  doc.setTextColor(...navy);
  doc.text('N° MOTOR:', left + 1.5, y + 4.2);
  if (form.engineNumber.trim()) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(...ink);
    doc.text(form.engineNumber.trim().slice(0, 42), left + 17.5, y + 4.2);
  }
  if (form.extraMeta.trim()) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(...muted);
    doc.text(form.extraMeta.trim().slice(0, 46), left + fullHalfW + 2, y + 4.2);
  }
  y += rowH;

  // 3. DIAGNÓSTICO Section
  const secBarH = 5.5;
  doc.rect(left, y, contentW, secBarH);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(...ink);
  doc.text('DIAGNÓSTICO', left + contentW / 2, y + 3.9, { align: 'center' });
  y += secBarH;

  doc.setFillColor(...navy);
  doc.rect(left, y, contentW, secBarH, 'FD');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.5);
  doc.setTextColor(255, 255, 255);
  doc.text('Descripción del Diagnóstico', left + 2, y + 3.9);
  y += secBarH;

  const descLines = form.description.trim()
    ? doc.splitTextToSize(form.description.trim(), contentW - 5)
    : [];
  const descBoxH = Math.max(52, Math.min(82, descLines.length * 4.2 + 6));
  doc.rect(left, y, contentW, descBoxH);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.2);
  doc.setTextColor(...ink);
  if (descLines.length > 0) {
    const maxPrintableLines = Math.floor((descBoxH - 4) / 4.2);
    doc.text(descLines.slice(0, maxPrintableLines), left + 2.5, y + 5.2);
  }
  y += descBoxH;

  // 4. REPARACIÓN Section
  doc.rect(left, y, contentW, secBarH);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(...ink);
  doc.text('REPARACIÓN', left + contentW / 2, y + 3.9, { align: 'center' });
  y += secBarH;

  const repWidths = [74, 38, 40, 34]; // sum = 186
  const repHeaders = [
    'Componente y Cantidad',
    'Precio Unitario',
    'Precio Unitario + IVA',
    'TOTAL',
  ];

  let rx = left;
  for (let c = 0; c < repWidths.length; c += 1) {
    doc.setFillColor(...navy);
    doc.rect(rx, y, repWidths[c], secBarH, 'FD');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.4);
    doc.setTextColor(255, 255, 255);
    doc.text(repHeaders[c], rx + repWidths[c] / 2, y + 3.9, { align: 'center' });
    rx += repWidths[c];
  }
  y += secBarH;

  const repairRows = form.repairs.length > 0 ? form.repairs : createDefaultDiagnosticForm().repairs;
  const nextRows =
    form.nextChanges.length > 0 ? form.nextChanges : createDefaultDiagnosticForm().nextChanges;

  // Compute remaining vertical budget so everything fits cleanly above footer (y <= 281mm)
  const footerReservedY = 282;
  const fixedBelowRepair = secBarH + secBarH + secBarH + 6.5; // PRECIO TOTAL + CONTROL header + col headers
  const availableForRows = Math.max(58, footerReservedY - y - fixedBelowRepair);
  const totalRowCount = repairRows.length + nextRows.length;
  const dynamicRowH = Math.max(5.4, Math.min(7.8, availableForRows / Math.max(1, totalRowCount)));

  for (const row of repairRows) {
    rx = left;
    const compText = formatComponentQtyLabel(row);
    const vals = [
      compText,
      formatMoneyDisplay(row.unitPrice),
      formatMoneyDisplay(row.unitPriceIva),
      formatMoneyDisplay(row.total),
    ];
    for (let c = 0; c < repWidths.length; c += 1) {
      doc.rect(rx, y, repWidths[c], dynamicRowH);
      if (vals[c]) {
        doc.setFont('helvetica', c === 3 ? 'bold' : 'normal');
        doc.setFontSize(7.5);
        doc.setTextColor(...ink);
        const clipped = doc.splitTextToSize(vals[c], repWidths[c] - 3)[0] || '';
        if (c === 0) {
          doc.text(clipped, rx + 2, y + dynamicRowH * 0.65);
        } else {
          doc.text(clipped, rx + repWidths[c] - 2, y + dynamicRowH * 0.65, { align: 'right' });
        }
      }
      rx += repWidths[c];
    }
    y += dynamicRowH;
  }

  // PRECIO TOTAL row
  const totalLabelW = repWidths[0] + repWidths[1] + repWidths[2];
  const totalCellH = 6.5;
  doc.rect(left, y, totalLabelW, totalCellH);
  doc.rect(left + totalLabelW, y, repWidths[3], totalCellH);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.8);
  doc.setTextColor(...ink);
  doc.text('PRECIO TOTAL', left + totalLabelW - 2, y + 4.4, { align: 'right' });

  const autoTotal = computeRepairGrandTotal(form);
  const grandTotalText = form.manualGrandTotal.trim()
    ? formatMoneyDisplay(form.manualGrandTotal)
    : formatClp(autoTotal);
  if (grandTotalText) {
    doc.text(grandTotalText, left + totalLabelW + repWidths[3] - 2, y + 4.4, { align: 'right' });
  }
  y += totalCellH;

  // 5. CONTROL DE PRÓXIMOS CAMBIOS Section
  doc.rect(left, y, contentW, secBarH);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(...ink);
  doc.text('CONTROL DE PRÓXIMOS CAMBIOS', left + contentW / 2, y + 3.9, { align: 'center' });
  y += secBarH;

  const nextWidths = [64, 52, 70]; // sum = 186
  const nextHeaders = ['Componente', 'KM Actual', 'KM Próximo Cambio'];
  rx = left;
  for (let c = 0; c < nextWidths.length; c += 1) {
    doc.setFillColor(...navy);
    doc.rect(rx, y, nextWidths[c], secBarH, 'FD');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.4);
    doc.setTextColor(255, 255, 255);
    doc.text(nextHeaders[c], rx + nextWidths[c] / 2, y + 3.9, { align: 'center' });
    rx += nextWidths[c];
  }
  y += secBarH;

  for (const row of nextRows) {
    rx = left;
    const vals = [row.component.trim(), row.currentKm.trim(), row.nextKm.trim()];
    for (let c = 0; c < nextWidths.length; c += 1) {
      doc.rect(rx, y, nextWidths[c], dynamicRowH);
      if (vals[c]) {
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(7.5);
        doc.setTextColor(...ink);
        const clipped = doc.splitTextToSize(vals[c], nextWidths[c] - 3)[0] || '';
        if (c === 0) {
          doc.text(clipped, rx + 2, y + dynamicRowH * 0.65);
        } else {
          doc.text(clipped, rx + nextWidths[c] / 2, y + dynamicRowH * 0.65, { align: 'center' });
        }
      }
      rx += nextWidths[c];
    }
    y += dynamicRowH;
  }

  // 6. Bottom Footer Credit
  const creditY = Math.max(y + 5.5, 287);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(6.5);
  doc.setTextColor(...navy);
  doc.text(
    'MATERIAL DISEÑADO POR DIEGO VEAS Y CONSTANZA RODRIGUEZ · PROGRAMA DE INTEGRACIÓN ESCOLAR',
    left + contentW / 2,
    Math.min(creditY, 290),
    { align: 'center' }
  );

  const slug = (form.plate || form.client || 'ficha-taller')
    .toLowerCase()
    .replace(/[^a-z0-9]+/gi, '-')
    .replace(/^-|-$/g, '');
  doc.save(`diagnostico-${slug || 'taller'}.pdf`);
}
