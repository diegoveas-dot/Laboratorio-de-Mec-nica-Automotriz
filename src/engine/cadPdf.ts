import { AUTO_CATALOG } from '../data/catalog';
import { BoardPart, CabinetConfig, WirePoint, WireRecord } from '../types/automotive';
import {
  findBestLabelAnchor,
  getPartRef,
  getPinRows,
  ObstacleBox,
  routeAllWiresOrthogonal,
  wireLabelText,
} from './circuitSolver';

export interface CadLine {
  kind: 'line';
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  w?: number;
  color?: string;
  dash?: number[];
}

export interface CadRect {
  kind: 'rect';
  x: number;
  y: number;
  w: number;
  h: number;
  stroke?: string;
  fill?: string;
  lw?: number;
}

export interface CadCircle {
  kind: 'circle';
  cx: number;
  cy: number;
  r: number;
  stroke?: string;
  fill?: string;
  lw?: number;
}

export interface CadText {
  kind: 'text';
  x: number;
  y: number;
  text: string;
  size: number;
  bold?: boolean;
  align?: 'start' | 'middle' | 'end';
  color?: string;
}

export type CadPrimitive = CadLine | CadRect | CadCircle | CadText;

export function fitSchematicText(text: string, maxChars: number): string {
  const clean = text.trim();
  if (clean.length <= maxChars) return clean;
  return `${clean.slice(0, Math.max(1, maxChars - 1))}…`;
}

export function buildSchematicPrimitives(options: {
  parts: BoardPart[];
  wires: WireRecord[];
  title: string;
  student: string;
  authorName?: string;
  area: string;
  cabinet: CabinetConfig;
  dateStr: string;
}): CadPrimitive[] {
  const { parts, wires, title, student, authorName, area, cabinet, dateStr } = options;
  const out: CadPrimitive[] = [];

  // A4 Landscape frame: 842 x 595 pt
  out.push({ kind: 'rect', x: 18, y: 18, w: 806, h: 559, stroke: '#0f172a', fill: '#ffffff', lw: 1.4 });
  out.push({ kind: 'rect', x: 24, y: 24, w: 794, h: 547, stroke: '#334155', lw: 0.7 });

  // Column & Row grid indices around border
  for (let i = 0; i < 8; i += 1) {
    const cx = 24 + (i + 0.5) * (794 / 8);
    out.push({ kind: 'text', x: cx, y: 34, text: String(i + 1), size: 7, align: 'middle', color: '#64748b' });
    if (i > 0) {
      out.push({ kind: 'line', x1: 24 + i * (794 / 8), y1: 24, x2: 24 + i * (794 / 8), y2: 36, w: 0.4, color: '#94a3b8' });
    }
  }

  // Title block bottom-right (cajetin)
  const tx = 482;
  const ty = 486;
  const tw = 336;
  const th = 85;
  out.push({ kind: 'rect', x: tx, y: ty, w: tw, h: th, stroke: '#0f172a', fill: '#f8fafc', lw: 1.1 });
  out.push({ kind: 'line', x1: tx, y1: ty + 24, x2: tx + tw, y2: ty + 24, w: 0.7, color: '#0f172a' });
  out.push({ kind: 'line', x1: tx, y1: ty + 48, x2: tx + tw, y2: ty + 48, w: 0.7, color: '#0f172a' });
  out.push({ kind: 'line', x1: tx + 215, y1: ty + 48, x2: tx + 215, y2: ty + th, w: 0.7, color: '#0f172a' });

  out.push({
    kind: 'text',
    x: tx + 8,
    y: ty + 15,
    text: fitSchematicText(title || 'Plano eléctrico automotriz', 46),
    size: 10,
    bold: true,
    color: '#0f172a',
  });
  out.push({
    kind: 'text',
    x: tx + 8,
    y: ty + 39,
    text: 'Liceo Complejo Educacional Javiera Carrera · Mecánica Automotriz',
    size: 8,
    bold: true,
    color: '#1e3a5f',
  });
  out.push({
    kind: 'text',
    x: tx + 8,
    y: ty + 62,
    text: `Área: ${fitSchematicText(area || 'Sistema eléctrico', 28)}`,
    size: 7.5,
    color: '#334155',
  });
  out.push({
    kind: 'text',
    x: tx + 8,
    y: ty + 76,
    text: `Estudiante: ${fitSchematicText(student || 'Laboratorio', 28)}`,
    size: 7.5,
    color: '#334155',
  });
  out.push({
    kind: 'text',
    x: tx + 223,
    y: ty + 62,
    text: `Tablero: ${cabinet.dimensions.join('×')} mm`,
    size: 7.2,
    color: '#334155',
  });
  out.push({
    kind: 'text',
    x: tx + 223,
    y: ty + 76,
    text: `Fecha: ${dateStr} · Hoja 1/1`,
    size: 7.2,
    color: '#334155',
  });

  // Compute scale to fit board components inside drawing zone (40..796, 52..470)
  const drawLeft = 56;
  const drawTop = 62;
  const drawW = 730;
  const drawH = 398;

  if (parts.length === 0) {
    out.push({
      kind: 'text',
      x: 421,
      y: 250,
      text: 'Sin componentes en el tablero. Agrega baterías, fusibles o relés para generar el plano.',
      size: 10,
      align: 'middle',
      color: '#64748b',
    });
    return out;
  }

  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const p of parts) {
    minX = Math.min(minX, p.x);
    minY = Math.min(minY, p.y);
    maxX = Math.max(maxX, p.x + 178);
    maxY = Math.max(maxY, p.y + 124);
  }
  const spanX = Math.max(240, maxX - minX);
  const spanY = Math.max(180, maxY - minY);
  const scale = Math.min(drawW / spanX, drawH / spanY, 0.88);
  const offsetX = drawLeft + (drawW - spanX * scale) / 2 - minX * scale;
  const offsetY = drawTop + (drawH - spanY * scale) / 2 - minY * scale;

  const pinCoords: Record<string, [number, number]> = {};
  const pinSides: Record<string, 'top' | 'bottom'> = {};
  const cadObstacles: ObstacleBox[] = [];

  for (const p of parts) {
    const px = offsetX + p.x * scale;
    const py = offsetY + p.y * scale;
    const pw = 176 * scale;
    const ph = 104 * scale;

    cadObstacles.push({ id: p.id, x: px, y: py, w: pw, h: ph });

    out.push({
      kind: 'rect',
      x: px,
      y: py,
      w: pw,
      h: ph,
      stroke: '#0f172a',
      fill: '#f8fafc',
      lw: 0.9,
    });
    out.push({
      kind: 'text',
      x: px + pw / 2,
      y: py + ph * 0.43,
      text: `${getPartRef(p)} · ${fitSchematicText(AUTO_CATALOG[p.type]?.name || p.type, 22)}`,
      size: Math.max(6.0, 8.0 * scale),
      bold: true,
      align: 'middle',
      color: '#0f172a',
    });

    const symbolLine = (AUTO_CATALOG[p.type]?.symbol || '').split('\n')[0];
    out.push({
      kind: 'text',
      x: px + pw / 2,
      y: py + ph * 0.62,
      text: symbolLine,
      size: Math.max(5.8, 7.4 * scale),
      align: 'middle',
      color: '#334155',
    });

    const [topPins, bottomPins] = getPinRows(p);
    topPins.forEach((pin, rowIdx) => {
      const cx = px + ((rowIdx + 1) / (topPins.length + 1)) * pw;
      const cy = py;
      pinCoords[`${p.id}:${pin}`] = [cx, cy];
      pinSides[`${p.id}:${pin}`] = 'top';
      out.push({
        kind: 'circle',
        cx,
        cy,
        r: Math.max(2.1, 2.7 * scale),
        stroke: '#0f172a',
        fill: '#ffffff',
        lw: 0.75,
      });
      out.push({
        kind: 'text',
        x: cx,
        y: cy + 10.5 * scale,
        text: pin,
        size: Math.max(5.4, 6.6 * scale),
        bold: true,
        align: 'middle',
        color: '#0369a1',
      });
    });

    bottomPins.forEach((pin, rowIdx) => {
      const cx = px + ((rowIdx + 1) / (bottomPins.length + 1)) * pw;
      const cy = py + ph;
      pinCoords[`${p.id}:${pin}`] = [cx, cy];
      pinSides[`${p.id}:${pin}`] = 'bottom';
      out.push({
        kind: 'circle',
        cx,
        cy,
        r: Math.max(2.1, 2.7 * scale),
        stroke: '#0f172a',
        fill: '#ffffff',
        lw: 0.75,
      });
      out.push({
        kind: 'text',
        x: cx,
        y: cy - 4.5 * scale,
        text: pin,
        size: Math.max(5.4, 6.6 * scale),
        bold: true,
        align: 'middle',
        color: '#0369a1',
      });
    });
  }

  const cadWireRequests: {
    wireIdx: number;
    a: WirePoint;
    b: WirePoint;
    aSide: 'top' | 'bottom';
    bSide: 'top' | 'bottom';
    aPartId: number;
    bPartId: number;
  }[] = [];

  wires.forEach((w, idx) => {
    const a = pinCoords[`${w[0]}:${w[1]}`];
    const b = pinCoords[`${w[2]}:${w[3]}`];
    if (!a || !b) return;
    cadWireRequests.push({
      wireIdx: idx,
      a,
      b,
      aSide: pinSides[`${w[0]}:${w[1]}`] || 'bottom',
      bSide: pinSides[`${w[2]}:${w[3]}`] || 'top',
      aPartId: w[0],
      bPartId: w[2],
    });
  });

  const cadRouted = routeAllWiresOrthogonal(cadWireRequests, cadObstacles, {
    pad: Math.max(8, 12 * scale),
    stem: Math.max(10, 14 * scale),
    bounds: { minX: 34, minY: 42, maxX: 808, maxY: 476 },
  });

  cadWireRequests.forEach((req, rIdx) => {
    const w = wires[req.wireIdx];
    const pts = cadRouted[rIdx] || [req.a, req.b];
    const color = w[4] || '#0f172a';
    for (let i = 0; i < pts.length - 1; i += 1) {
      out.push({
        kind: 'line',
        x1: pts[i][0],
        y1: pts[i][1],
        x2: pts[i + 1][0],
        y2: pts[i + 1][1],
        w: 1.2,
        color,
      });
    }

    const lbl = wireLabelText(w);
    const anchor = findBestLabelAnchor(pts);
    if (lbl && anchor) {
      const cleanLbl = fitSchematicText(lbl, 22);
      const pillW = Math.min(92, cleanLbl.length * 3.7 + 8);
      out.push({
        kind: 'rect',
        x: anchor[0] - pillW / 2,
        y: anchor[1] - 9.5,
        w: pillW,
        h: 8.5,
        fill: '#ffffff',
        stroke: color,
        lw: 0.4,
      });
      out.push({
        kind: 'text',
        x: anchor[0],
        y: anchor[1] - 3.3,
        text: cleanLbl,
        size: 5.8,
        align: 'middle',
        color: '#334155',
      });
    }
  });

  // Compact BOM table on bottom left
  out.push({ kind: 'rect', x: 24, y: 486, w: 452, h: 85, stroke: '#0f172a', fill: '#ffffff', lw: 0.8 });
  out.push({
    kind: 'text',
    x: 32,
    y: 499,
    text: 'Listado de componentes y conductores',
    size: 8,
    bold: true,
    color: '#0f172a',
  });
  parts.slice(0, 5).forEach((p, idx) => {
    out.push({
      kind: 'text',
      x: 32,
      y: 513 + idx * 11,
      text: `${getPartRef(p)} — ${fitSchematicText(AUTO_CATALOG[p.type]?.name || p.type, 34)}`,
      size: 7,
      color: '#334155',
    });
  });
  out.push({
    kind: 'text',
    x: 256,
    y: 513,
    text: `Componentes: ${parts.length} · Conductores: ${wires.length}`,
    size: 7,
    bold: true,
    color: '#0f172a',
  });
  const displayAuthor =
    authorName && authorName.trim()
      ? fitSchematicText(authorName, 34)
      : '_________________________';
  out.push({
    kind: 'text',
    x: 256,
    y: 528,
    text: `Autoría didáctica: ${displayAuthor}`,
    size: 7,
    bold: !!(authorName && authorName.trim()),
    color: '#0f172a',
  });

  return out;
}

function hexToPdfRgb(hex = '#0f172a'): [number, number, number] {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return [0.06, 0.09, 0.16];
  const r = parseInt(clean.slice(0, 2), 16) / 255;
  const g = parseInt(clean.slice(2, 4), 16) / 255;
  const b = parseInt(clean.slice(4, 6), 16) / 255;
  return [
    Number.isFinite(r) ? r : 0,
    Number.isFinite(g) ? g : 0,
    Number.isFinite(b) ? b : 0,
  ];
}

function escapePdfText(text: string): string {
  // Replace unsupported glyphs outside Latin-1 with safe ASCII equivalents for WinAnsiEncoding
  const normalized = text
    .replace(/−/g, '-')
    .replace(/′/g, "'")
    .replace(/─/g, '-')
    .replace(/┃/g, '|')
    .replace(/●/g, '*')
    .replace(/▷/g, '>')
    .replace(/×/g, 'x')
    .replace(/²/g, '2')
    .replace(/…/g, '...');
  let out = '';
  for (let i = 0; i < normalized.length; i += 1) {
    const code = normalized.charCodeAt(i);
    if (normalized[i] === '(' || normalized[i] === ')' || normalized[i] === '\\') {
      out += `\\${normalized[i]}`;
    } else if (code >= 32 && code <= 255) {
      out += normalized[i];
    } else {
      out += ' ';
    }
  }
  return out;
}

export function generateVectorPdf(primitives: CadPrimitive[]): Blob {
  const pageW = 842;
  const pageH = 595;
  const cmds: string[] = [];

  for (const prim of primitives) {
    if (prim.kind === 'rect') {
      const py = pageH - prim.y - prim.h;
      if (prim.fill) {
        const [r, g, b] = hexToPdfRgb(prim.fill);
        cmds.push(`${r.toFixed(3)} ${g.toFixed(3)} ${b.toFixed(3)} rg`);
        cmds.push(`${prim.x.toFixed(2)} ${py.toFixed(2)} ${prim.w.toFixed(2)} ${prim.h.toFixed(2)} re f`);
      }
      if (prim.stroke) {
        const [r, g, b] = hexToPdfRgb(prim.stroke);
        cmds.push(`${(prim.lw ?? 1).toFixed(2)} w`);
        cmds.push(`${r.toFixed(3)} ${g.toFixed(3)} ${b.toFixed(3)} RG`);
        cmds.push(`${prim.x.toFixed(2)} ${py.toFixed(2)} ${prim.w.toFixed(2)} ${prim.h.toFixed(2)} re S`);
      }
    } else if (prim.kind === 'line') {
      const [r, g, b] = hexToPdfRgb(prim.color || '#0f172a');
      cmds.push(`${(prim.w ?? 1).toFixed(2)} w`);
      cmds.push(`${r.toFixed(3)} ${g.toFixed(3)} ${b.toFixed(3)} RG`);
      cmds.push(
        `${prim.x1.toFixed(2)} ${(pageH - prim.y1).toFixed(2)} m ${prim.x2.toFixed(2)} ${(
          pageH - prim.y2
        ).toFixed(2)} l S`
      );
    } else if (prim.kind === 'circle') {
      const cy = pageH - prim.cy;
      const r = prim.r;
      const k = 0.55228475 * r;
      if (prim.fill) {
        const [cr, cg, cb] = hexToPdfRgb(prim.fill);
        cmds.push(`${cr.toFixed(3)} ${cg.toFixed(3)} ${cb.toFixed(3)} rg`);
      }
      if (prim.stroke) {
        const [sr, sg, sb] = hexToPdfRgb(prim.stroke);
        cmds.push(`${(prim.lw ?? 0.8).toFixed(2)} w`);
        cmds.push(`${sr.toFixed(3)} ${sg.toFixed(3)} ${sb.toFixed(3)} RG`);
      }
      cmds.push(
        `${(prim.cx + r).toFixed(2)} ${cy.toFixed(2)} m ` +
          `${(prim.cx + r).toFixed(2)} ${(cy + k).toFixed(2)} ${(prim.cx + k).toFixed(2)} ${(cy + r).toFixed(2)} ${prim.cx.toFixed(2)} ${(cy + r).toFixed(2)} c ` +
          `${(prim.cx - k).toFixed(2)} ${(cy + r).toFixed(2)} ${(prim.cx - r).toFixed(2)} ${(cy + k).toFixed(2)} ${(prim.cx - r).toFixed(2)} ${cy.toFixed(2)} c ` +
          `${(prim.cx - r).toFixed(2)} ${(cy - k).toFixed(2)} ${(prim.cx - k).toFixed(2)} ${(cy - r).toFixed(2)} ${prim.cx.toFixed(2)} ${(cy - r).toFixed(2)} c ` +
          `${(prim.cx + k).toFixed(2)} ${(cy - r).toFixed(2)} ${(prim.cx + r).toFixed(2)} ${(cy - k).toFixed(2)} ${(prim.cx + r).toFixed(2)} ${cy.toFixed(2)} c ${
            prim.fill && prim.stroke ? 'B' : prim.fill ? 'f' : 'S'
          }`
      );
    } else if (prim.kind === 'text') {
      const [r, g, b] = hexToPdfRgb(prim.color || '#0f172a');
      const font = prim.bold ? '/F2' : '/F1';
      const approxW = prim.text.length * prim.size * 0.48;
      let tx = prim.x;
      if (prim.align === 'middle') tx -= approxW / 2;
      else if (prim.align === 'end') tx -= approxW;
      const ty = pageH - prim.y;
      cmds.push(
        `BT ${r.toFixed(3)} ${g.toFixed(3)} ${b.toFixed(3)} rg ${font} ${prim.size.toFixed(
          2
        )} Tf 1 0 0 1 ${tx.toFixed(2)} ${ty.toFixed(2)} Tm (${escapePdfText(prim.text)}) Tj ET`
      );
    }
  }

  const streamStr = cmds.join('\n');
  const objects = [
    '1 0 obj << /Type /Catalog /Pages 2 0 R >> endobj\n',
    '2 0 obj << /Type /Pages /Kids [3 0 R] /Count 1 >> endobj\n',
    `3 0 obj << /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pageW} ${pageH}] /Resources << /Font << /F1 4 0 R /F2 5 0 R >> >> /Contents 6 0 R >> endobj\n`,
    '4 0 obj << /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >> endobj\n',
    '5 0 obj << /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >> endobj\n',
    `6 0 obj << /Length ${streamStr.length} >>\nstream\n${streamStr}\nendstream\nendobj\n`,
  ];

  // Encode byte-safe Latin-1 PDF
  let pdf = '%PDF-1.4\n';
  const offsets: number[] = [0];
  for (const obj of objects) {
    offsets.push(pdf.length);
    pdf += obj;
  }
  const xrefPos = pdf.length;
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  for (let i = 1; i <= objects.length; i += 1) {
    pdf += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`;
  }
  pdf += `trailer << /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefPos}\n%%EOF`;

  const bytes = new Uint8Array(pdf.length);
  for (let i = 0; i < pdf.length; i += 1) {
    bytes[i] = pdf.charCodeAt(i) & 0xff;
  }
  return new Blob([bytes], { type: 'application/pdf' });
}
