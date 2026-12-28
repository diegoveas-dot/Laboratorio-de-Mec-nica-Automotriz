import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Trash2 } from 'lucide-react';
import { useTheme } from '../context/ThemeContext';
import { AUTO_CATALOG, GRID_STEP, PART_WIDTH } from '../data/catalog';
import {
  autoRouteOrthogonal,
  buildManualRoute,
  findBestLabelAnchor,
  findSegmentNearPoint,
  getPartPins,
  getPartRef,
  getPartStateText,
  getPinRows,
  normalizeWireMeta,
  ObstacleBox,
  pinKey,
  routeAllWiresOrthogonal,
  shiftSegment,
  wireLabelText,
} from '../engine/circuitSolver';
import {
  BoardPart,
  SimulationNet,
  WirePoint,
  WireRecord,
} from '../types/automotive';
import { PartArtwork } from './PartArtwork';

interface WorkbenchProps {
  parts: BoardPart[];
  wires: WireRecord[];
  running: boolean;
  sim: SimulationNet | null;
  coils: Record<number, boolean>;
  inputs: Record<number, boolean | string | number>;
  trips: Record<number, string>;
  selectedPartId: number | null;
  selectedWireIdx: number | null;
  pendingWirePin: [number, string] | null;
  meterOpen: boolean;
  probes: { red: [number, string] | null; black: [number, string] | null };
  routeMode: boolean;
  wireRoutingMode: 'auto' | 'manual';
  manualElbows: WirePoint[];
  onSelectPart: (id: number | null) => void;
  onSelectWire: (idx: number | null) => void;
  onMovePart: (id: number, x: number, y: number) => void;
  onDeletePart: (id: number) => void;
  onPinClick: (partId: number, pin: string) => void;
  onToggleControl: (part: BoardPart) => void;
  onSelectControlValue?: (part: BoardPart, value: string) => void;
  onMomentary: (part: BoardPart, down: boolean) => void;
  onOpenWireSpec: (idx: number) => void;
  onUpdateWireRoute: (idx: number, route: WirePoint[]) => void;
  onAddManualElbow: (pt: WirePoint) => void;
  onDropCatalogPart: (type: BoardPart['type'], x: number, y: number) => void;
}

function getPinSide(part: BoardPart | undefined, pin: string): 'top' | 'bottom' {
  if (!part) return 'top';
  const [topPins] = getPinRows(part);
  return topPins.includes(pin) ? 'top' : 'bottom';
}

function getPinSocketFill(pin: string): string {
  if (pin === 'B+') return 'bg-red-600 text-white';
  if (pin === 'B−' || pin === '31' || pin === '85' || pin === '−' || pin === 'COM') {
    return 'bg-slate-100 dark:bg-slate-700 text-slate-900 dark:text-slate-100';
  }
  if (
    pin === '87' ||
    pin === '87a' ||
    pin === 'C' ||
    pin === '14' ||
    pin === 'L′' ||
    pin === '2' ||
    pin === 'NA' ||
    pin === '49a' ||
    pin === 'R'
  ) {
    return 'bg-amber-600 text-white';
  }
  return 'bg-sky-600 text-white';
}

export function Workbench({
  parts,
  wires,
  running,
  sim,
  coils,
  inputs,
  trips,
  selectedPartId,
  selectedWireIdx,
  pendingWirePin,
  meterOpen,
  probes,
  routeMode,
  wireRoutingMode,
  manualElbows,
  onSelectPart,
  onSelectWire,
  onMovePart,
  onDeletePart,
  onPinClick,
  onToggleControl,
  onSelectControlValue,
  onMomentary,
  onOpenWireSpec,
  onUpdateWireRoute,
  onAddManualElbow,
  onDropCatalogPart,
}: WorkbenchProps) {
  const { isLight } = useTheme();
  const boardRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLDivElement | null>(null);
  const [pinCenters, setPinCenters] = useState<Record<string, WirePoint>>({});
  const [partBoxes, setPartBoxes] = useState<Record<number, ObstacleBox>>({});
  const [hoverPoint, setHoverPoint] = useState<WirePoint | null>(null);

  // Refs for immediate single-click-and-hold drag without waiting for React state commit
  const justDraggedAtRef = useRef<number>(0);
  const onMovePartRef = useRef(onMovePart);
  onMovePartRef.current = onMovePart;
  const onUpdateWireRouteRef = useRef(onUpdateWireRoute);
  onUpdateWireRouteRef.current = onUpdateWireRoute;

  const [dragWireSeg, setDragWireSeg] = useState<{
    wireIdx: number;
    segIdx: number;
    pts: WirePoint[];
  } | null>(null);

  const measurePins = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const next: Record<string, WirePoint> = {};
    const els = canvas.querySelectorAll<HTMLElement>('[data-pin-key]');
    els.forEach((el) => {
      const key = el.dataset.pinKey;
      if (!key) return;
      const r = el.getBoundingClientRect();
      next[key] = [
        Math.round(r.left - rect.left + r.width / 2),
        Math.round(r.top - rect.top + r.height / 2),
      ];
    });
    const nextBoxes: Record<number, ObstacleBox> = {};
    const cardEls = canvas.querySelectorAll<HTMLElement>('[data-part-id]');
    cardEls.forEach((el) => {
      const id = Number(el.dataset.partId);
      if (!Number.isFinite(id)) return;
      const r = el.getBoundingClientRect();
      nextBoxes[id] = {
        id,
        x: Math.round(r.left - rect.left),
        y: Math.round(r.top - rect.top),
        w: Math.round(r.width),
        h: Math.round(r.height),
      };
    });
    setPinCenters(next);
    setPartBoxes(nextBoxes);
  }, []);

  useLayoutEffect(() => {
    measurePins();
  }, [parts, measurePins]);

  useEffect(() => {
    const onResize = () => measurePins();
    window.addEventListener('resize', onResize);

    const observer =
      typeof ResizeObserver !== 'undefined' && boardRef.current
        ? new ResizeObserver(() => measurePins())
        : null;
    if (observer && boardRef.current) {
      observer.observe(boardRef.current);
    }

    return () => {
      window.removeEventListener('resize', onResize);
      observer?.disconnect();
    };
  }, [measurePins]);

  const toCanvasCoords = (clientX: number, clientY: number): WirePoint => {
    const rect = canvasRef.current?.getBoundingClientRect();
    if (!rect) return [0, 0];
    return [
      Math.round(clientX - rect.left),
      Math.round(clientY - rect.top),
    ];
  };

  useEffect(() => {
    if (!dragWireSeg) return;
    const handleMove = (e: PointerEvent) => {
      const [bx, by] = toCanvasCoords(e.clientX, e.clientY);
      const updated = shiftSegment(dragWireSeg.pts, dragWireSeg.segIdx, bx, by);
      onUpdateWireRouteRef.current(dragWireSeg.wireIdx, updated);
    };
    const handleUp = () => setDragWireSeg(null);
    window.addEventListener('pointermove', handleMove);
    window.addEventListener('pointerup', handleUp);
    window.addEventListener('pointercancel', handleUp);
    return () => {
      window.removeEventListener('pointermove', handleMove);
      window.removeEventListener('pointerup', handleUp);
      window.removeEventListener('pointercancel', handleUp);
    };
  }, [dragWireSeg]);

  const startSingleClickPartDrag = (part: BoardPart, e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    if ((e.target as HTMLElement).closest('button, input, select')) return;

    e.preventDefault();
    e.stopPropagation();

    onSelectPart(part.id);

    const startX = e.clientX;
    const startY = e.clientY;
    const origX = part.x;
    const origY = part.y;
    let moved = false;

    const handleMove = (moveEv: PointerEvent) => {
      const dx = moveEv.clientX - startX;
      const dy = moveEv.clientY - startY;
      if (!moved && Math.hypot(dx, dy) < 4) return;
      moved = true;
      const nx = Math.max(16, Math.round((origX + dx) / GRID_STEP) * GRID_STEP);
      const ny = Math.max(24, Math.round((origY + dy) / GRID_STEP) * GRID_STEP);
      onMovePartRef.current(part.id, nx, ny);
    };

    const handleUp = () => {
      if (moved) {
        justDraggedAtRef.current = Date.now();
      }
      window.removeEventListener('pointermove', handleMove);
      window.removeEventListener('pointerup', handleUp);
      window.removeEventListener('pointercancel', handleUp);
    };

    window.addEventListener('pointermove', handleMove);
    window.addEventListener('pointerup', handleUp);
    window.addEventListener('pointercancel', handleUp);
  };

  const measuredObstacles: ObstacleBox[] = parts.map(
    (p) =>
      partBoxes[p.id] || {
        id: p.id,
        x: p.x,
        y: p.y,
        w: PART_WIDTH,
        h: 152,
      }
  );

  const autoWireInputs: {
    wireIdx: number;
    a: WirePoint;
    b: WirePoint;
    aSide: 'top' | 'bottom';
    bSide: 'top' | 'bottom';
    aPartId: number;
    bPartId: number;
  }[] = [];

  const resolvedRoutes: WirePoint[][] = wires.map((w, idx) => {
    const a = pinCenters[pinKey(w[0], w[1])];
    const b = pinCenters[pinKey(w[2], w[3])];
    if (!a || !b) return [];
    const meta = w[5] ? normalizeWireMeta(w[5]) : undefined;
    if (meta?.route && meta.route.length >= 2) {
      const r = meta.route;
      if (
        Math.hypot(r[0][0] - a[0], r[0][1] - a[1]) <= 4 &&
        Math.hypot(r[r.length - 1][0] - b[0], r[r.length - 1][1]) <= 4
      ) {
        return [a, ...r.slice(1, -1), b];
      }
      return r;
    }
    const partA = parts.find((p) => p.id === w[0]);
    const partB = parts.find((p) => p.id === w[2]);
    autoWireInputs.push({
      wireIdx: idx,
      a,
      b,
      aSide: getPinSide(partA, w[1]),
      bSide: getPinSide(partB, w[3]),
      aPartId: w[0],
      bPartId: w[2],
    });
    return [];
  });

  if (autoWireInputs.length > 0) {
    const routedAuto = routeAllWiresOrthogonal(autoWireInputs, measuredObstacles, {
      pad: 14,
      stem: 18,
      bounds: { minX: 12, minY: 12, maxX: 1800, maxY: 1200 },
    });
    autoWireInputs.forEach((item, i) => {
      resolvedRoutes[item.wireIdx] = routedAuto[i] || [item.a, item.b];
    });
  }

  const handleBoardClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (Date.now() - justDraggedAtRef.current < 150) return;
    const [bx, by] = toCanvasCoords(e.clientX, e.clientY);
    if (pendingWirePin && wireRoutingMode === 'manual') {
      onAddManualElbow([
        Math.round(bx / GRID_STEP) * GRID_STEP,
        Math.round(by / GRID_STEP) * GRID_STEP,
      ]);
      return;
    }
    onSelectPart(null);
    onSelectWire(null);
  };

  const pendingStart = pendingWirePin
    ? pinCenters[pinKey(pendingWirePin[0], pendingWirePin[1])]
    : null;
  const pendingPart = pendingWirePin
    ? parts.find((p) => p.id === pendingWirePin[0])
    : undefined;
  const pendingSide = pendingWirePin ? getPinSide(pendingPart, pendingWirePin[1]) : 'bottom';
  const previewPoints: WirePoint[] =
    pendingStart && hoverPoint
      ? wireRoutingMode === 'manual'
        ? buildManualRoute(
            pendingStart,
            manualElbows,
            hoverPoint,
            pendingSide,
            hoverPoint[1] >= pendingStart[1] ? 'top' : 'bottom'
          )
        : autoRouteOrthogonal(
            pendingStart,
            hoverPoint,
            parts,
            0,
            pendingSide,
            hoverPoint[1] >= pendingStart[1] ? 'top' : 'bottom'
          )
      : [];

  return (
    <div
      ref={boardRef}
      onClick={handleBoardClick}
      onPointerMove={(e) => {
        if (pendingWirePin) {
          setHoverPoint(toCanvasCoords(e.clientX, e.clientY));
        } else if (hoverPoint) {
          setHoverPoint(null);
        }
      }}
      onDragOver={(e) => e.preventDefault()}
      onDrop={(e) => {
        e.preventDefault();
        const type = e.dataTransfer.getData('text/auto-part') as BoardPart['type'];
        if (!type || !AUTO_CATALOG[type]) return;
        const [bx, by] = toCanvasCoords(e.clientX, e.clientY);
        onDropCatalogPart(
          type,
          Math.max(16, Math.round((bx - PART_WIDTH / 2) / GRID_STEP) * GRID_STEP),
          Math.max(24, Math.round((by - 48) / GRID_STEP) * GRID_STEP)
        );
      }}
      className={`relative w-full h-[680px] min-h-[560px] rounded-xl border border-slate-200 dark:border-slate-800 overflow-auto ${
        isLight ? 'workbench-grid-light' : 'workbench-grid'
      }`}
    >
      <div
        ref={canvasRef}
        data-workbench-canvas="true"
        className="relative min-w-[1160px] min-h-[680px] w-full h-full"
      >
        {/* Orthogonal Wire Layer */}
        <svg className="absolute inset-0 w-full h-full pointer-events-none z-10">
          {resolvedRoutes.map((pts, idx) => {
            if (pts.length < 2) return null;
            const w = wires[idx];
            const color = w[4] || '#ef4444';
            const meta = normalizeWireMeta(w[5]);
            const selected = selectedWireIdx === idx;
            const pathD = pts.map((p, i) => `${i === 0 ? 'M' : 'L'}${p[0]},${p[1]}`).join(' ');
            const midPt = findBestLabelAnchor(pts);
            const label = wireLabelText(w);

            return (
              <g key={`${w[0]}-${w[1]}-${w[2]}-${w[3]}-${idx}`} className="pointer-events-auto">
                {/* Wide hit area */}
                <path
                  d={pathD}
                  fill="none"
                  stroke="transparent"
                  strokeWidth={16}
                  className="cursor-pointer"
                  onClick={(e) => {
                    e.stopPropagation();
                    onSelectWire(idx);
                    if (routeMode) {
                      const [bx, by] = toCanvasCoords(e.clientX, e.clientY);
                      const segIdx = findSegmentNearPoint(pts, bx, by);
                      if (segIdx >= 0) {
                        onUpdateWireRoute(idx, shiftSegment(pts, segIdx, bx, by));
                      }
                    }
                  }}
                  onDoubleClick={(e) => {
                    e.stopPropagation();
                    onOpenWireSpec(idx);
                  }}
                  onPointerDown={(e) => {
                    if (!routeMode) return;
                    e.stopPropagation();
                    const [bx, by] = toCanvasCoords(e.clientX, e.clientY);
                    const segIdx = findSegmentNearPoint(pts, bx, by);
                    if (segIdx >= 0) {
                      setDragWireSeg({ wireIdx: idx, segIdx, pts });
                    }
                  }}
                />
                {/* Selection highlight */}
                {selected && (
                  <path
                    d={pathD}
                    fill="none"
                    stroke="#38bdf8"
                    strokeWidth={9}
                    strokeOpacity={0.5}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                )}
                {/* Dark insulation casing (for contrast on light & dark grids) */}
                <path
                  d={pathD}
                  fill="none"
                  stroke={isLight ? '#1e293b' : '#020617'}
                  strokeWidth={selected ? 6.4 : 5.4}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                {/* Core colored wire */}
                <path
                  d={pathD}
                  fill="none"
                  stroke={color}
                  strokeWidth={selected ? 4 : 3.2}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeDasharray={meta.stripe ? '8 5' : undefined}
                />
                {/* Subtle specular sheen */}
                <path
                  d={pathD}
                  fill="none"
                  stroke="#ffffff"
                  strokeOpacity={0.22}
                  strokeWidth={1}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                {/* Wire tag */}
                {label && midPt && (
                  <g transform={`translate(${midPt[0]}, ${midPt[1] - 11})`}>
                    <rect
                      x={-Math.min(72, label.length * 3.2 + 8)}
                      y={-10}
                      width={Math.min(144, label.length * 6.4 + 16)}
                      height={15}
                      rx={4}
                      fill={isLight ? '#ffffff' : '#0f172a'}
                      stroke={color}
                      strokeWidth={1}
                    />
                    <text
                      x={0}
                      y={1}
                      textAnchor="middle"
                      fontSize="9"
                      fontFamily="monospace"
                      fill={isLight ? '#0f172a' : '#e2e8f0'}
                    >
                      {label}
                    </text>
                  </g>
                )}
                {/* Route handle */}
                {routeMode &&
                  pts.slice(0, -1).map((p, sIdx) => {
                    const q = pts[sIdx + 1];
                    const mx = (p[0] + q[0]) / 2;
                    const my = (p[1] + q[1]) / 2;
                    return (
                      <circle
                        key={sIdx}
                        cx={mx}
                        cy={my}
                        r={5}
                        fill="#38bdf8"
                        stroke="#0f172a"
                        strokeWidth={1.5}
                        className="cursor-move"
                        onPointerDown={(e) => {
                          e.stopPropagation();
                          setDragWireSeg({ wireIdx: idx, segIdx: sIdx, pts });
                        }}
                      />
                    );
                  })}
              </g>
            );
          })}

          {/* Pending wire rubberband preview */}
          {previewPoints.length >= 2 && (
            <path
              d={previewPoints.map((p, i) => `${i === 0 ? 'M' : 'L'}${p[0]},${p[1]}`).join(' ')}
              fill="none"
              stroke="#38bdf8"
              strokeWidth={3}
              strokeDasharray="6 4"
            />
          )}
          {pendingWirePin &&
            wireRoutingMode === 'manual' &&
            manualElbows.map((pt, eIdx) => (
              <circle
                key={`elbow-${eIdx}`}
                cx={pt[0]}
                cy={pt[1]}
                r={4.5}
                fill="#0ea5e9"
                stroke="#ffffff"
                strokeWidth={1.5}
              />
            ))}
        </svg>

        {/* Empty State Hint */}
        {parts.length === 0 && (
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none p-6">
            <div className="max-w-md text-center rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 bg-white/90 dark:bg-slate-900/90 px-6 py-5 shadow-sm">
              <p className="font-display font-semibold text-sm text-slate-800 dark:text-slate-100 mb-1">
                Tablero vacío listo para cablear
              </p>
              <p className="text-xs text-slate-600 dark:text-slate-400">
                Haz clic o arrastra componentes desde el catálogo, mueve cada módulo con un clic sostenido y une los bornes circulares para tender conductores.
              </p>
            </div>
          </div>
        )}

        {/* Component Cards with Edge Circular Terminal Sockets */}
        {parts.map((part) => {
          const spec = AUTO_CATALOG[part.type];
          const [topPins, bottomPins] = getPinRows(part);
          const selected = selectedPartId === part.id;
          const stateText = getPartStateText(part, running, sim, coils, inputs, trips);

          const renderEdgePin = (pin: string, side: 'top' | 'bottom') => {
            const isPending =
              pendingWirePin?.[0] === part.id && pendingWirePin?.[1] === pin;
            const isRedProbe =
              meterOpen && probes.red?.[0] === part.id && probes.red?.[1] === pin;
            const isBlackProbe =
              meterOpen && probes.black?.[0] === part.id && probes.black?.[1] === pin;
            const pinName = pinKey(part.id, pin);

            return (
              <div
                key={pin}
                className={`flex flex-col items-center pointer-events-auto ${
                  side === 'top' ? 'flex-col' : 'flex-col-reverse'
                }`}
              >
                <button
                  id={`pin-${part.id}:${pin}`}
                  data-pin-key={pinName}
                  type="button"
                  onPointerDown={(e) => e.stopPropagation()}
                  onClick={(e) => {
                    e.stopPropagation();
                    onPinClick(part.id, pin);
                  }}
                  title={`Borne ${getPartRef(part)}:${pin}`}
                  className={`w-4 h-4 rounded-full border-2 transition-transform cursor-crosshair shadow-sm flex items-center justify-center ${
                    isPending
                      ? 'bg-sky-400 border-white ring-4 ring-sky-400/60 scale-125'
                      : isRedProbe
                      ? 'bg-red-600 border-white ring-4 ring-red-400/60 scale-115'
                      : isBlackProbe
                      ? 'bg-slate-900 border-white ring-4 ring-slate-400/60 scale-115'
                      : `${getPinSocketFill(pin)} border-slate-900 dark:border-slate-200 hover:scale-125 hover:ring-2 hover:ring-sky-400`
                  }`}
                >
                  <span className="w-1.5 h-1.5 rounded-full bg-current opacity-65 pointer-events-none" />
                </button>
                <span
                  className={`text-[10px] font-mono font-bold leading-none select-none pointer-events-none ${
                    isPending
                      ? 'text-sky-600 dark:text-sky-400'
                      : 'text-slate-700 dark:text-slate-200'
                  } ${side === 'top' ? 'mt-0.5' : 'mb-0.5'}`}
                >
                  {pin}
                </span>
              </div>
            );
          };

          return (
            <div
              key={part.id}
              data-part-id={part.id}
              style={{ left: part.x, top: part.y, width: PART_WIDTH }}
              onClick={(e) => {
                e.stopPropagation();
                onSelectPart(part.id);
              }}
              onPointerDown={(e) => startSingleClickPartDrag(part, e)}
              className={`absolute z-20 rounded-xl border transition-shadow select-none cursor-grab active:cursor-grabbing ${
                selected
                  ? 'border-sky-500 ring-2 ring-sky-500/35 bg-white dark:bg-slate-900 shadow-lg'
                  : 'border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-sm hover:border-slate-400 dark:hover:border-slate-600'
              }`}
            >
              {/* Top Edge Circular Terminals */}
              {topPins.length > 0 && (
                <div className="relative -mt-2 px-2 flex items-start justify-around gap-1 z-30 pointer-events-none">
                  {topPins.map((pin) => renderEdgePin(pin, 'top'))}
                </div>
              )}

              {/* Header */}
              <div
                className={`px-2.5 ${
                  topPins.length > 0 ? 'pt-0.5 pb-1' : 'py-1.5'
                } border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-1`}
              >
                <div className="min-w-0">
                  <div className="text-[11px] font-semibold text-slate-900 dark:text-slate-100 truncate">
                    {getPartRef(part)} · {spec.name}
                  </div>
                </div>
                <button
                  type="button"
                  onPointerDown={(e) => e.stopPropagation()}
                  onClick={(e) => {
                    e.stopPropagation();
                    onDeletePart(part.id);
                  }}
                  title="Eliminar componente"
                  className="p-1 rounded text-slate-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-950/50 transition-colors cursor-pointer shrink-0"
                >
                  <Trash2 className="w-3 h-3" />
                </button>
              </div>

              {/* Artwork */}
              <div className="px-2">
                <PartArtwork
                  part={part}
                  running={running}
                  sim={sim}
                  coils={coils}
                  inputs={inputs}
                  trips={trips}
                  onToggleControl={onToggleControl}
                  onSelectControlValue={onSelectControlValue}
                  onMomentary={onMomentary}
                />
              </div>

              {/* Footer State */}
              <div
                className={`px-2.5 pt-1 ${
                  bottomPins.length > 0 ? 'pb-1.5' : 'pb-1.5 rounded-b-xl'
                } border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 text-[10px] font-medium text-slate-600 dark:text-slate-400 truncate tabular-nums`}
              >
                {stateText || `${getPartPins(part).length} bornes`}
              </div>

              {/* Bottom Edge Circular Terminals */}
              {bottomPins.length > 0 && (
                <div className="relative -mb-2 px-2 flex items-end justify-around gap-1 z-30 pointer-events-none">
                  {bottomPins.map((pin) => renderEdgePin(pin, 'bottom'))}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
