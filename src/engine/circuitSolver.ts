import {
  ALL_PART_TYPES,
  AUTO_CATALOG,
  PART_PARAMS,
  PART_WIDTH,
  WIRE_ROLE_COLORS,
} from '../data/catalog';
import {
  AutomotiveModule,
  AutoPartType,
  BoardPart,
  CabinetConfig,
  ChallengeId,
  MeterMode,
  MeterReading,
  SimEvalResult,
  SimulationNet,
  WireMeta,
  WirePoint,
  WireRecord,
} from '../types/automotive';

export function pinKey(partId: number, pin: string): string {
  return `${partId}:${pin}`;
}

export function getPartRef(part: BoardPart): string {
  return part.ref || `X${part.id}`;
}

export function getPartPins(part: BoardPart): string[] {
  if (part.type === 'terminal') {
    const count = Math.max(
      2,
      Math.min(24, Math.round(Number(part.params?.count ?? 2) || 2))
    );
    return Array.from({ length: count }, (_, idx) => String(idx + 1));
  }
  return AUTO_CATALOG[part.type]?.pins || [];
}

export function getPinRows(part: BoardPart): [string[], string[]] {
  const pins = getPartPins(part);
  if (part.type === 'source') {
    return [[], pins];
  }
  if (part.type === 'motor') {
    return [['+'], ['−']];
  }
  if (part.type === 'contactor') {
    return [
      ['86', '30', '87a'],
      ['85', '87'],
    ];
  }
  if (part.type === 'starterSolenoid') {
    return [
      ['30', '50'],
      ['C', '31'],
    ];
  }
  if (part.type === 'flasherRelay') {
    return [['49'], ['49a', '31']];
  }
  if (part.type === 'turnLever' || part.type === 'hazardSwitch') {
    return [['49a'], ['L', 'R']];
  }
  if (part.type === 'terminal') {
    return [
      pins.filter((_, idx) => idx % 2 === 0),
      pins.filter((_, idx) => idx % 2 === 1),
    ];
  }
  const topCount = Math.ceil(pins.length / 2);
  return [pins.slice(0, topCount), pins.slice(topCount)];
}

export function getTurnLeverPosition(
  part: BoardPart,
  inputs: Record<number, boolean | string | number>
): 'Izquierda' | 'Neutro' | 'Derecha' {
  const raw = inputs[part.id];
  if (raw === 'Izquierda' || raw === 'Neutro' || raw === 'Derecha') {
    return raw;
  }
  const paramPos = part.params?.position;
  if (paramPos === 'Izquierda' || paramPos === 'Derecha') {
    return paramPos;
  }
  return 'Neutro';
}

export function isBreakerClosed(
  part: BoardPart,
  inputState?: boolean | string | number,
  tripMessage?: string
): boolean {
  if (tripMessage) return false;
  if (inputState === undefined) {
    return part.params?.position !== 'Abierto';
  }
  return !!inputState;
}

export function isControlClosed(
  part: BoardPart,
  inputs: Record<number, boolean | string | number>
): boolean {
  const val = inputs[part.id];
  if (part.type === 'switch') {
    return val === undefined ? part.params?.position === 'Cerrado' : !!val;
  }
  if (part.type === 'hazardSwitch') {
    if (val === undefined) return part.params?.position === 'Encendido';
    if (typeof val === 'string') return val === 'Encendido';
    return !!val;
  }
  if (part.type === 'turnLever') {
    return getTurnLeverPosition(part, inputs) !== 'Neutro';
  }
  if (part.type === 'thermostat') {
    if (val !== undefined) return !!val;
    return Number(part.params?.sample ?? 80) >= Number(part.params?.setting ?? 95);
  }
  if (part.type === 'stop') {
    return !val;
  }
  return !!val;
}

export function getControlActionLabel(
  part: BoardPart,
  inputs: Record<number, boolean | string | number>,
  trips: Record<number, string>
): string {
  if (part.type === 'breaker') {
    if (trips[part.id]) return 'Reponer fusible';
    return isBreakerClosed(part, inputs[part.id], trips[part.id])
      ? 'Abrir circuito'
      : 'Cerrar circuito';
  }
  if (part.type === 'switch') {
    return isControlClosed(part, inputs) ? 'Abrir llave / switch' : 'Cerrar llave / switch';
  }
  if (part.type === 'hazardSwitch') {
    return isControlClosed(part, inputs) ? 'Desactivar emergencia' : 'Activar emergencia △';
  }
  if (part.type === 'turnLever') {
    return `Palanca: ${getTurnLeverPosition(part, inputs)}`;
  }
  if (part.type === 'thermostat') {
    return isControlClosed(part, inputs)
      ? 'Enfriar refrigerante'
      : 'Simular temperatura ≥ umbral';
  }
  if (part.type === 'start') {
    return 'Pulsar arranque (NA)';
  }
  if (part.type === 'stop') {
    return 'Abrir contacto (NC)';
  }
  return '';
}

export function getInternalConnections(
  part: BoardPart,
  inputs: Record<number, boolean | string | number>,
  coils: Record<number, boolean>,
  trips: Record<number, string>
): [string, string][] {
  if (part.type === 'contactor') {
    return [['30', coils[part.id] ? '87' : '87a']];
  }
  if (part.type === 'starterSolenoid') {
    return coils[part.id] ? [['30', 'C']] : [];
  }
  if (part.type === 'flasherRelay') {
    return coils[part.id] ? [['49', '49a']] : [];
  }
  if (part.type === 'turnLever') {
    const pos = getTurnLeverPosition(part, inputs);
    if (pos === 'Izquierda') return [['49a', 'L']];
    if (pos === 'Derecha') return [['49a', 'R']];
    return [];
  }
  if (part.type === 'hazardSwitch') {
    return isControlClosed(part, inputs)
      ? [
          ['49a', 'L'],
          ['49a', 'R'],
        ]
      : [];
  }
  if (part.type === 'breaker') {
    return isBreakerClosed(part, inputs[part.id], trips[part.id]) ? [['1', '2']] : [];
  }
  if (part.type === 'switch') {
    return isControlClosed(part, inputs) ? [['L', 'L′']] : [];
  }
  if (part.type === 'start') {
    return inputs[part.id] ? [['13', '14']] : [];
  }
  if (part.type === 'stop') {
    return !inputs[part.id] ? [['21', '22']] : [];
  }
  if (part.type === 'thermostat') {
    return isControlClosed(part, inputs) ? [['C', 'NA']] : [];
  }
  if (part.type === 'terminal') {
    const pins = getPartPins(part);
    return pins.slice(1).map((p) => ['1', p]);
  }
  return [];
}

export function solveDcNetwork(
  parts: BoardPart[],
  wires: WireRecord[],
  inputs: Record<number, boolean | string | number>,
  coils: Record<number, boolean>,
  trips: Record<number, string>
): SimulationNet {
  const parent: Record<string, string> = {};
  const find = (k: string): string => {
    let cur = k;
    while (parent[cur] && parent[cur] !== cur) {
      cur = parent[cur];
    }
    let root = k;
    while (parent[root] && parent[root] !== cur) {
      const next = parent[root];
      parent[root] = cur;
      root = next;
    }
    if (!parent[cur]) parent[cur] = cur;
    return cur;
  };
  const unite = (a: string, b: string) => {
    const ra = find(a);
    const rb = find(b);
    if (ra !== rb) parent[rb] = ra;
  };

  for (const part of parts) {
    for (const pin of getPartPins(part)) {
      find(pinKey(part.id, pin));
    }
    for (const [p1, p2] of getInternalConnections(part, inputs, coils, trips)) {
      unite(pinKey(part.id, p1), pinKey(part.id, p2));
    }
  }

  for (const w of wires) {
    unite(pinKey(w[0], w[1]), pinKey(w[2], w[3]));
  }

  const rootMask: Record<string, number> = {};
  const nominalVoltages = new Set<number>();

  for (const part of parts) {
    if (part.type === 'source') {
      const volts = Number(part.params?.output ?? 12);
      nominalVoltages.add(volts);
      const rPlus = find(pinKey(part.id, 'B+'));
      const rMinus = find(pinKey(part.id, 'B−'));
      rootMask[rPlus] = (rootMask[rPlus] || 0) | 1;
      rootMask[rMinus] = (rootMask[rMinus] || 0) | 2;
    }
  }

  const vNom = nominalVoltages.size === 1 ? [...nominalVoltages][0] : 12;
  const mixedSources = nominalVoltages.size > 1;
  const short = Object.values(rootMask).some((mask) => (mask & (mask - 1)) !== 0);

  const rail = (partId: number, pin: string): number =>
    rootMask[find(pinKey(partId, pin))] || 0;

  const same = (aId: number, aPin: string, bId: number, bPin: string): boolean =>
    find(pinKey(aId, aPin)) === find(pinKey(bId, bPin));

  const between = (rA: number, rB: number): number | null => {
    if (!rA || !rB) return null;
    if (rA === rB) return 0;
    if ((rA === 1 || rA === 2) && (rB === 1 || rB === 2)) {
      return (rB - rA) * vNom;
    }
    return null;
  };

  const voltage = (partId: number, pinA: string, pinB: string): number | null => {
    if (same(partId, pinA, partId, pinB)) return 0;
    return between(rail(partId, pinA), rail(partId, pinB));
  };

  const error = short
    ? 'Cortocircuito directo entre B+ y B−'
    : mixedSources
    ? 'Baterías con distinta tensión nominal en el tablero'
    : undefined;

  return {
    rail,
    same,
    between: (rA, rB) => between(rA, rB),
    mixedSources,
    short,
    voltage,
    acVoltage: () => null,
    error,
  };
}

export function hasFlasherLoad(
  parts: BoardPart[],
  net: SimulationNet,
  flasher: BoardPart
): boolean {
  const r49 = net.rail(flasher.id, '49');
  const r31 = net.rail(flasher.id, '31');
  if (!r49 || !r31 || r49 === r31) return false;

  for (const part of parts) {
    if (part.type === 'lamp') {
      const on56 =
        net.same(part.id, '56', flasher.id, '49a') && net.rail(part.id, '31') === r31;
      const on31 =
        net.same(part.id, '31', flasher.id, '49a') && net.rail(part.id, '56') === r31;
      if (on56 || on31) return true;
    } else if (part.type === 'motor') {
      const onPlus =
        net.same(part.id, '+', flasher.id, '49a') && net.rail(part.id, '−') === r31;
      const onMinus =
        net.same(part.id, '−', flasher.id, '49a') && net.rail(part.id, '+') === r31;
      if (onPlus || onMinus) return true;
    } else if (part.type === 'contactor') {
      const on86 =
        net.same(part.id, '86', flasher.id, '49a') && net.rail(part.id, '85') === r31;
      const on85 =
        net.same(part.id, '85', flasher.id, '49a') && net.rail(part.id, '86') === r31;
      if (on86 || on85) return true;
    }
  }
  return false;
}

function runBaseEval(
  parts: BoardPart[],
  wires: WireRecord[],
  inputs: Record<number, boolean | string | number>,
  trips: Record<number, string>,
  flashPulse = true
): { result: SimulationNet; coils: Record<number, boolean>; error?: string } {
  const coils: Record<number, boolean> = {};
  const flasherArmed: Record<number, boolean> = {};
  const seenStates = new Set<string>();
  let result = solveDcNetwork(parts, wires, inputs, coils, trips);

  for (let iter = 0; iter < 64; iter += 1) {
    if (result.error) break;
    const nextCoils: Record<number, boolean> = {};
    for (const p of parts) {
      if (p.type === 'contactor') {
        const expected = Number(p.params?.coil ?? 12);
        const v = result.voltage(p.id, '86', '85');
        nextCoils[p.id] = v !== null && Math.abs(v) === expected;
      } else if (p.type === 'starterSolenoid') {
        const expected = Number(p.params?.coil ?? 12);
        const v = result.voltage(p.id, '50', '31');
        nextCoils[p.id] = v !== null && Math.abs(v) === expected;
      } else if (p.type === 'flasherRelay') {
        const expected = Number(p.params?.nominal ?? 12);
        const v = result.voltage(p.id, '49', '31');
        const supplied = v !== null && Math.abs(v) >= expected * 0.65;
        let armed = false;
        if (supplied) {
          const loadNet = coils[p.id]
            ? solveDcNetwork(parts, wires, inputs, { ...coils, [p.id]: false }, trips)
            : result;
          armed = hasFlasherLoad(parts, loadNet, p);
        }
        flasherArmed[p.id] = armed;
        nextCoils[p.id] = armed && flashPulse;
      }
    }

    const changed = Object.keys(nextCoils).some(
      (k) => !!nextCoils[Number(k)] !== !!coils[Number(k)]
    );
    if (!changed) break;

    Object.assign(coils, nextCoils);
    const sig = parts
      .filter(
        (p) =>
          p.type === 'contactor' ||
          p.type === 'starterSolenoid' ||
          p.type === 'flasherRelay'
      )
      .map((p) => `${p.id}:${coils[p.id] ? 1 : 0}`)
      .join(',');
    if (seenStates.has(sig)) {
      return {
        result: { ...result, flasherArmed, error: 'Lazo oscilante en bobina de relé o solenoide' },
        coils,
        error: 'Lazo oscilante en bobina de relé o solenoide',
      };
    }
    seenStates.add(sig);
    result = solveDcNetwork(parts, wires, inputs, coils, trips);
  }

  return { result: { ...result, flasherArmed }, coils, error: result.error };
}

export function evaluateCircuit(
  parts: BoardPart[],
  wires: WireRecord[],
  inputs: Record<number, boolean | string | number>,
  trips: Record<number, string>,
  flashPulse = true
): SimEvalResult {
  const nextInputs = { ...inputs };
  for (const p of parts) {
    if (p.type === 'thermostat' && !Object.hasOwn(nextInputs, p.id)) {
      nextInputs[p.id] = Number(p.params?.sample ?? 80) >= Number(p.params?.setting ?? 95);
    }
  }

  let nextTrips = { ...trips };
  let evalOut = runBaseEval(parts, wires, nextInputs, nextTrips, flashPulse);

  for (const p of parts) {
    if (p.type !== 'breaker') continue;
    if (!isBreakerClosed(p, nextInputs[p.id], nextTrips[p.id])) continue;

    const cutInputs = { ...nextInputs, [p.id]: false };
    const cut = runBaseEval(parts, wires, cutInputs, nextTrips, flashPulse);
    if (cut.error) continue;

    const r1 = cut.result.rail(p.id, '1');
    const r2 = cut.result.rail(p.id, '2');
    const crossesRail = r1 !== 0 && r2 !== 0 && r1 !== r2;

    // Evaluate with frozen coil contacts to measure ONLY the copper branch current passing through this fuse
    const frozenCut = solveDcNetwork(parts, wires, cutInputs, evalOut.coils, nextTrips);

    let current = 0;
    for (const part of parts) {
      if (part.type === 'lamp') {
        const v = evalOut.result.voltage(part.id, '56', '31');
        const vCut = frozenCut.voltage(part.id, '56', '31');
        if (v !== null && v !== 0 && (!vCut || vCut === 0)) {
          const vNom = Number(part.params?.nominal ?? 12) || 12;
          const watts = Number(part.params?.watts ?? 55);
          current += (watts * Math.abs(v)) / (vNom * vNom);
        }
      } else if (part.type === 'motor') {
        const v = evalOut.result.voltage(part.id, '+', '−');
        const vCut = frozenCut.voltage(part.id, '+', '−');
        if (v !== null && v !== 0 && (!vCut || vCut === 0)) {
          const vNom = Number(part.params?.nominal ?? 12) || 12;
          const watts = Number(part.params?.watts ?? 120);
          current += (watts * Math.abs(v)) / (vNom * vNom);
        }
      } else if (part.type === 'contactor' && evalOut.coils[part.id]) {
        const v = evalOut.result.voltage(part.id, '86', '85');
        const vCut = frozenCut.voltage(part.id, '86', '85');
        const r = Math.max(1, Number(part.params?.resistance ?? 80));
        if (v !== null && (!vCut || vCut === 0)) current += Math.abs(v) / r;
      } else if (part.type === 'starterSolenoid' && evalOut.coils[part.id]) {
        const v = evalOut.result.voltage(part.id, '50', '31');
        const vCut = frozenCut.voltage(part.id, '50', '31');
        if (v !== null && (!vCut || vCut === 0)) current += Math.abs(v) / 1.8;
      } else if (part.type === 'flasherRelay' && evalOut.result.flasherArmed?.[part.id]) {
        const v = evalOut.result.voltage(part.id, '49', '31');
        const vCut = frozenCut.voltage(part.id, '49', '31');
        if (v !== null && Math.abs(v) > 0 && (!vCut || vCut === 0)) {
          current += Math.abs(v) / 75;
        }
      }
    }

    const breakerLimit = Number(p.params?.amperes ?? 15);
    const shortedThroughFuse = evalOut.result.short && crossesRail;
    const overloaded = current > breakerLimit * 1.05;

    if (shortedThroughFuse || overloaded) {
      nextTrips = {
        ...nextTrips,
        [p.id]: shortedThroughFuse
          ? 'Fusible fundido · corto'
          : `Fusible fundido · ${current.toFixed(1)} A > ${breakerLimit} A`,
      };
      evalOut = runBaseEval(parts, wires, nextInputs, nextTrips, flashPulse);
    }
  }

  let homeMessage = '';
  if (evalOut.error) {
    homeMessage = `Cortocircuito o error de circuito: ${evalOut.error}`;
  } else {
    const blown = Object.values(nextTrips).find(Boolean);
    if (blown) {
      homeMessage = blown;
    }
  }

  return {
    result: evalOut.result,
    coils: evalOut.coils,
    nextInputs,
    nextTrips,
    homeMessage,
  };
}

export function getPartStateText(
  part: BoardPart,
  running: boolean,
  sim: SimulationNet | null,
  coils: Record<number, boolean>,
  inputs: Record<number, boolean | string | number>,
  trips: Record<number, string>
): string {
  if (part.type === 'source') {
    const volts = Number(part.params?.output ?? 12);
    if (!running || !sim) return `${volts} V CC nominal`;
    if (sim.short) return 'Corto en bornes';
    return `${volts} V CC activos`;
  }
  if (part.type === 'breaker') {
    if (trips[part.id]) return trips[part.id];
    const amp = Number(part.params?.amperes ?? 15);
    return isBreakerClosed(part, inputs[part.id], trips[part.id])
      ? `${amp} A · cerrado`
      : `${amp} A · abierto`;
  }
  if (part.type === 'switch') {
    return isControlClosed(part, inputs) ? 'Cerrado' : 'Abierto';
  }
  if (part.type === 'flasherRelay') {
    const rate = Number(part.params?.rate ?? 90);
    if (!running || !sim) return `CF13 · ${part.params?.nominal ?? 12} V · ${rate}/min`;
    const v49 = sim.voltage(part.id, '49', '31');
    const supplied = v49 !== null && Math.abs(v49) >= Number(part.params?.nominal ?? 12) * 0.65;
    if (!supplied) return 'Sin alimentación 49–31';
    if (!sim.flasherArmed?.[part.id]) return 'En espera (sin carga en 49a)';
    return coils[part.id] ? 'Destello ON (49→49a)' : 'Pausa OFF (49a abierto)';
  }
  if (part.type === 'turnLever') {
    const pos = getTurnLeverPosition(part, inputs);
    if (pos === 'Neutro') return 'Neutro (centro)';
    return `Giro ${pos} (49a→${pos === 'Izquierda' ? 'L' : 'R'})`;
  }
  if (part.type === 'hazardSwitch') {
    return isControlClosed(part, inputs) ? 'Emergencia ON (49a→L+R)' : 'Apagado';
  }
  if (part.type === 'start') {
    return inputs[part.id] ? 'Pulsado (NA cerrado)' : 'Reposo (NA)';
  }
  if (part.type === 'stop') {
    return inputs[part.id] ? 'Abierto (NC)' : 'Reposo (NC cerrado)';
  }
  if (part.type === 'thermostat') {
    const temp = Number(part.params?.sample ?? 80);
    const set = Number(part.params?.setting ?? 95);
    return isControlClosed(part, inputs)
      ? `${temp} °C · C–NA cerrado`
      : `${temp} °C (< ${set} °C)`;
  }
  if (part.type === 'contactor') {
    if (!running || !sim) return `Bobina ${part.params?.coil ?? 12} V CC`;
    return coils[part.id] ? 'Energizado (30→87)' : 'Reposo (30→87a)';
  }
  if (part.type === 'starterSolenoid') {
    if (!running || !sim) return `Borne 50 · ${part.params?.coil ?? 12} V`;
    return coils[part.id] ? 'Solenoide acoplado (30→C)' : 'Desacoplado';
  }
  if (part.type === 'lamp') {
    const v = running && sim && !sim.error ? sim.voltage(part.id, '56', '31') : null;
    if (v !== null && v !== 0) {
      const vNom = Number(part.params?.nominal ?? 12);
      return Math.abs(v) === vNom
        ? `${part.params?.role || 'Faro'} encendido (${Math.abs(v)} V)`
        : `Tensión ${Math.abs(v)} V (nom. ${vNom} V)`;
    }
    return 'Apagado';
  }
  if (part.type === 'motor') {
    const v = running && sim && !sim.error ? sim.voltage(part.id, '+', '−') : null;
    if (v !== null && v !== 0) {
      const sign = v > 0 ? 'Giro directo' : 'Polaridad invertida';
      return `${sign} · ${Math.abs(v)} V`;
    }
    return 'Detenido';
  }
  if (part.type === 'volt') {
    const v = running && sim && !sim.error ? sim.voltage(part.id, 'V', 'COM') : null;
    return v === null ? 'Sin lectura' : `${v.toFixed(1)} V CC`;
  }
  if (part.type === 'terminal') {
    return `Puente común (${getPartPins(part).length} bornes)`;
  }
  return '';
}

export function readMultimeter(
  mode: MeterMode,
  probes: { red: [number, string] | null; black: [number, string] | null },
  parts: BoardPart[],
  wires: WireRecord[],
  running: boolean,
  sim: SimulationNet | null,
  inputs: Record<number, boolean | string | number>,
  coils: Record<number, boolean>,
  trips: Record<number, string>
): MeterReading {
  if (!probes.red || !probes.black) {
    return {
      value: '—',
      hint: 'Selecciona punta roja (+) y punta negra (COM) sobre dos bornes.',
    };
  }
  const [rId, rPin] = probes.red;
  const [bId, bPin] = probes.black;

  const isOfflineMode =
    mode === 'ohm' || mode === 'continuity' || mode === 'diode' || mode === 'cap';

  if (isOfflineMode) {
    if (running) {
      return {
        value: 'PROT',
        hint: 'Detén la simulación antes de medir Ω, continuidad, diodo o capacidad.',
      };
    }
    const net = solveDcNetwork(parts, wires, inputs, coils, trips);
    const connected = net.same(rId, rPin, bId, bPin);

    if (mode === 'continuity') {
      return connected
        ? { value: '0.0 Ω · BEEP', hint: 'Continuidad directa entre las dos puntas.', beep: true }
        : { value: 'OL', hint: 'Circuito abierto entre ambos bornes.' };
    }

    if (mode === 'ohm') {
      if (connected) {
        return { value: '0.2 Ω', hint: 'Continuidad directa / baja resistencia.' };
      }
      if (rId === bId) {
        const part = parts.find((p) => p.id === rId);
        if (part?.type === 'contactor' && ((rPin === '85' && bPin === '86') || (rPin === '86' && bPin === '85'))) {
          const oh = Number(part.params?.resistance ?? 80);
          return { value: `${oh.toFixed(1)} Ω`, hint: 'Resistencia de bobina de relé 85–86.' };
        }
        if (part?.type === 'starterSolenoid' && ((rPin === '50' && bPin === '31') || (rPin === '31' && bPin === '50'))) {
          return { value: '1.8 Ω', hint: 'Resistencia de bobina de retención/tiro del solenoide.' };
        }
        if (part?.type === 'flasherRelay' && ((rPin === '49' && bPin === '31') || (rPin === '31' && bPin === '49'))) {
          return { value: '75.0 Ω', hint: 'Resistencia interna del circuito oscilador CF13 (49–31).' };
        }
        if (part?.type === 'lamp') {
          const vNom = Number(part.params?.nominal ?? 12);
          const watts = Math.max(1, Number(part.params?.watts ?? 55));
          return { value: `${((vNom * vNom) / watts).toFixed(2)} Ω`, hint: 'Resistencia en frío estimada del filamento.' };
        }
        if (part?.type === 'testResistor') {
          return { value: `${Number(part.params?.resistance ?? 1000)} Ω`, hint: 'Resistencia medida.' };
        }
      }
      return { value: 'OL', hint: 'Sin ruta resistiva cerrada entre las puntas.' };
    }

    if (mode === 'diode') {
      if (rId === bId) {
        const part = parts.find((p) => p.id === rId);
        if (part?.type === 'testDiode') {
          if (rPin === 'A' && bPin === 'K') {
            return { value: `${Number(part.params?.drop ?? 0.7).toFixed(2)} V`, hint: 'Polarización directa A → K.' };
          }
          if (rPin === 'K' && bPin === 'A') {
            return { value: 'OL', hint: 'Polarización inversa bloqueada.' };
          }
        }
      }
      return connected
        ? { value: '0.00 V', hint: 'Corto o continuidad directa.' }
        : { value: 'OL', hint: 'Sin unión semiconductora polarizada.' };
    }

    if (mode === 'cap') {
      if (rId === bId) {
        const part = parts.find((p) => p.id === rId);
        if (part?.type === 'testCap' && rPin !== bPin) {
          return { value: `${Number(part.params?.capacitance ?? 100)} µF`, hint: 'Capacidad nominal medida.' };
        }
      }
      return { value: '0.00 µF', hint: 'Sin capacitancia aislada entre puntas.' };
    }
  }

  // Energized modes
  if (!running || !sim) {
    return {
      value: '0.00',
      hint: 'Presiona Simular para medir magnitudes bajo tensión.',
    };
  }
  if (sim.error) {
    return {
      value: 'ERR',
      hint: sim.error,
    };
  }

  if (mode === 'vdc') {
    const v = sim.between(sim.rail(rId, rPin), sim.rail(bId, bPin), false);
    if (v === null) {
      return { value: '— V', hint: 'Uno o ambos bornes están flotando respecto a la batería.' };
    }
    return {
      value: `${v.toFixed(2)} V`,
      hint:
        v < 0
          ? 'Polaridad invertida (punta roja a menor potencial que COM).'
          : 'Tensión CC medida respecto a punta COM.',
    };
  }

  if (mode === 'vac' || mode === 'hz') {
    return {
      value: mode === 'vac' ? '0.00 V~' : '0.0 Hz',
      hint: 'El circuito automotriz simulado opera en corriente continua (CC).',
    };
  }

  if (mode === 'adc' || mode === 'aac') {
    if (mode === 'aac') {
      return { value: '0.00 A~', hint: 'Circuito de CC; cambia la perilla a A CC.' };
    }
    // Virtual series bridge between red & black
    const bridged = runBaseEval(
      parts,
      [...wires, [rId, rPin, bId, bPin, '#38bdf8']],
      inputs,
      trips
    );
    if (bridged.error || bridged.result.short) {
      return {
        value: 'FUSE!',
        hint: 'Advertencia: unir esos dos bornes en amperímetro produce cortocircuito.',
      };
    }
    const rR = sim.rail(rId, rPin);
    const rB = sim.rail(bId, bPin);
    if (rR === rB) {
      return {
        value: '0.00 A',
        hint: 'Ambas puntas están al mismo nodo; abre el tramo para insertar el amperímetro en serie.',
      };
    }
    let amps = 0;
    for (const part of parts) {
      if (part.type === 'lamp') {
        const vBefore = sim.voltage(part.id, '56', '31') ?? 0;
        const vAfter = bridged.result.voltage(part.id, '56', '31') ?? 0;
        if (vBefore === 0 && vAfter !== 0) {
          const vNom = Number(part.params?.nominal ?? 12) || 12;
          amps += (Number(part.params?.watts ?? 55) * Math.abs(vAfter)) / (vNom * vNom);
        }
      } else if (part.type === 'motor') {
        const vBefore = sim.voltage(part.id, '+', '−') ?? 0;
        const vAfter = bridged.result.voltage(part.id, '+', '−') ?? 0;
        if (vBefore === 0 && vAfter !== 0) {
          const vNom = Number(part.params?.nominal ?? 12) || 12;
          amps += (Number(part.params?.watts ?? 120) * Math.abs(vAfter)) / (vNom * vNom);
        }
      }
    }
    return {
      value: `${amps.toFixed(2)} A`,
      hint: 'Corriente estimada al cerrar el tramo en serie con las puntas.',
    };
  }

  return { value: '—', hint: '' };
}

export function verifyAutomotiveChallenge(
  challengeId: ChallengeId,
  parts: BoardPart[],
  wires: WireRecord[]
): boolean {
  const lamp = parts.find((p) => p.type === 'lamp');
  const motor = parts.find((p) => p.type === 'motor');
  const breaker = parts.find((p) => p.type === 'breaker');
  const sw = parts.find((p) => p.type === 'switch');
  const thermo = parts.find((p) => p.type === 'thermostat');

  if (challengeId === 'compressor') {
    if (!lamp) return false;
    const onInputs = sw ? { [sw.id]: true } : {};
    const offInputs = sw ? { [sw.id]: false } : {};
    const evalOn = evaluateCircuit(parts, wires, onInputs, {});
    const evalOff = evaluateCircuit(parts, wires, offInputs, {});
    const vOn = evalOn.result.voltage(lamp.id, '56', '31');
    const vOff = evalOff.result.voltage(lamp.id, '56', '31');
    return !evalOn.result.error && vOn !== null && vOn !== 0 && (!vOff || vOff === 0);
  }

  if (challengeId === 'motor') {
    if (!motor || !thermo) return false;
    const hot = evaluateCircuit(parts, wires, { [thermo.id]: true }, {});
    const cold = evaluateCircuit(parts, wires, { [thermo.id]: false }, {});
    const vHot = hot.result.voltage(motor.id, '+', '−');
    const vCold = cold.result.voltage(motor.id, '+', '−');
    return !hot.result.error && vHot !== null && vHot !== 0 && (!vCold || vCold === 0);
  }

  if (challengeId === 'lighting') {
    if (!lamp || !breaker) return false;
    const onInputs = { ...(sw ? { [sw.id]: true } : {}), [breaker.id]: true };
    const openBreaker = { ...(sw ? { [sw.id]: true } : {}), [breaker.id]: false };
    const evalOn = evaluateCircuit(parts, wires, onInputs, {});
    const evalCut = evaluateCircuit(parts, wires, openBreaker, {});
    const vOn = evalOn.result.voltage(lamp.id, '56', '31');
    const vCut = evalCut.result.voltage(lamp.id, '56', '31');
    return !evalOn.result.error && vOn !== null && vOn !== 0 && (!vCut || vCut === 0);
  }

  return false;
}

export function inferWireRole(wire: WireRecord): string {
  const explicit = wire[5]?.role;
  if (typeof explicit === 'string' && explicit.trim()) return explicit;
  const color = (wire[4] || '').toLowerCase();
  const pins = [wire[1], wire[3]];
  if (color === '#171b21' || pins.some((p) => p === 'B−' || p === '31' || p === '85' || p === '−')) {
    return 'Masa 31';
  }
  if (color === '#ef4444' || pins.some((p) => p === 'B+' || p === '30')) {
    return 'Batería +';
  }
  if (color === '#f97316') return 'Bajo llave 15';
  if (color === '#a855f7') return 'Mando';
  if (color === '#eab308') return 'Iluminación';
  if (color === '#22c55e') return 'Señal';
  if (color === '#3b82f6' || color === '#38bdf8') return 'Salida / Carga';
  return 'Sin asignar';
}

export function normalizeWireMeta(meta?: Partial<WireMeta>): WireMeta {
  return {
    unit: meta?.unit === 'AWG' ? 'AWG' : 'mm²',
    gauge: typeof meta?.gauge === 'string' ? meta.gauge : '',
    role: typeof meta?.role === 'string' ? meta.role : 'Sin asignar',
    stripe: !!meta?.stripe,
    match: !!meta?.match,
    a: {
      tip: meta?.a?.tip || 'Ninguna',
      sleeve: meta?.a?.sleeve || 'Sin color',
      label: meta?.a?.label || '',
    },
    b: {
      tip: meta?.b?.tip || 'Ninguna',
      sleeve: meta?.b?.sleeve || 'Sin color',
      label: meta?.b?.label || '',
    },
    route: Array.isArray(meta?.route)
      ? meta!.route.filter(
          (pt): pt is WirePoint =>
            Array.isArray(pt) &&
            pt.length === 2 &&
            typeof pt[0] === 'number' &&
            typeof pt[1] === 'number'
        )
      : undefined,
    trainingOpen: !!meta?.trainingOpen,
  };
}

export function wireLabelText(wire: WireRecord): string {
  const m = normalizeWireMeta(wire[5]);
  const role = inferWireRole(wire);
  const parts: string[] = [];
  if (role && role !== 'Sin asignar') parts.push(role);
  if (m.gauge) parts.push(`${m.gauge} ${m.unit}`);
  return parts.join(' · ');
}

export function roleColorFor(role: string, fallback = '#ef4444'): string {
  const found = WIRE_ROLE_COLORS[role];
  return found && found[1] ? found[1] : fallback;
}

export function validateProjectJson(raw: unknown): {
  ok: true;
  data: {
    module: AutomotiveModule;
    title: string;
    student: string;
    area: string;
    parts: BoardPart[];
    wires: WireRecord[];
    next: number;
    cabinet: CabinetConfig;
    challenge: boolean;
    challengeId: ChallengeId;
    report: { cause: string; evidence: string; repair: string };
  };
} | { ok: false; error: string } {
  if (!raw || typeof raw !== 'object') {
    return { ok: false, error: 'Archivo JSON inválido.' };
  }
  const obj = raw as Record<string, unknown>;
  if (obj.edition && obj.edition !== 'automotriz-v0.1') {
    return {
      ok: false,
      error: 'Este archivo corresponde a otra especialidad o versión.',
    };
  }
  if (!Array.isArray(obj.parts) || !Array.isArray(obj.wires)) {
    return { ok: false, error: 'El proyecto no contiene arreglos parts y wires.' };
  }

  const validParts: BoardPart[] = [];
  const validIds = new Set<number>();

  for (const item of obj.parts) {
    if (!item || typeof item !== 'object') continue;
    const p = item as Record<string, unknown>;
    const type = p.type as AutoPartType;
    if (!ALL_PART_TYPES.includes(type)) {
      return { ok: false, error: `Componente desconocido: ${String(p.type)}` };
    }
    const id = Number(p.id);
    if (!Number.isFinite(id)) continue;
    validIds.add(id);
    const paramDefs = PART_PARAMS[type] || {};
    const params: Record<string, string | number> = {};
    const rawParams = (p.params && typeof p.params === 'object' ? p.params : {}) as Record<
      string,
      unknown
    >;
    for (const [k, def] of Object.entries(paramDefs)) {
      params[k] =
        rawParams[k] !== undefined
          ? (rawParams[k] as string | number)
          : def.initial;
    }
    validParts.push({
      id,
      type,
      x: Math.round(Number(p.x) || 80),
      y: Math.round(Number(p.y) || 80),
      ref: typeof p.ref === 'string' ? p.ref : undefined,
      params,
    });
  }

  const validWires: WireRecord[] = [];
  for (const w of obj.wires) {
    if (!Array.isArray(w) || w.length < 5) continue;
    const aId = Number(w[0]);
    const bId = Number(w[2]);
    if (!validIds.has(aId) || !validIds.has(bId)) continue;
    const meta = w[5] ? normalizeWireMeta(w[5] as Partial<WireMeta>) : undefined;
    validWires.push([
      aId,
      String(w[1]),
      bId,
      String(w[3]),
      String(w[4] || '#ef4444'),
      meta,
    ]);
  }

  const cabRaw = (obj.cabinet && typeof obj.cabinet === 'object' ? obj.cabinet : {}) as Record<
    string,
    unknown
  >;
  const dims = Array.isArray(cabRaw.dimensions) && cabRaw.dimensions.length === 3
    ? ([
        Number(cabRaw.dimensions[0]) || 800,
        Number(cabRaw.dimensions[1]) || 600,
        Number(cabRaw.dimensions[2]) || 150,
      ] as [number, number, number])
    : ([800, 600, 150] as [number, number, number]);

  const maxId = validParts.reduce((m, p) => Math.max(m, p.id), 0);
  const rawRep = (obj.report && typeof obj.report === 'object' ? obj.report : {}) as Record<
    string,
    unknown
  >;

  const areaText = typeof obj.area === 'string' ? obj.area : 'Sistema eléctrico automotriz';
  const rawModule = obj.module;
  const inferredModule: AutomotiveModule =
    rawModule === 'lighting' ||
    rawModule === 'cooling' ||
    rawModule === 'starter' ||
    rawModule === 'brakes' ||
    rawModule === 'general'
      ? rawModule
      : /refriger/i.test(areaText)
      ? 'cooling'
      : /arranque/i.test(areaText)
      ? 'starter'
      : /freno/i.test(areaText)
      ? 'brakes'
      : /alumbrado|señaliz/i.test(areaText)
      ? 'lighting'
      : 'general';

  return {
    ok: true,
    data: {
      module: inferredModule,
      title: typeof obj.title === 'string' && obj.title ? obj.title : 'Práctica automotriz',
      student: typeof obj.student === 'string' ? obj.student : '',
      area: areaText,
      parts: validParts,
      wires: validWires,
      next: Math.max(maxId + 1, Number(obj.next) || maxId + 1),
      cabinet: {
        preset: (cabRaw.preset as CabinetConfig['preset']) || 'medium',
        dimensions: dims,
      },
      challenge: !!obj.challenge,
      challengeId: (obj.challengeId as ChallengeId) || 'compressor',
      report: {
        cause: typeof rawRep.cause === 'string' ? rawRep.cause : '',
        evidence: typeof rawRep.evidence === 'string' ? rawRep.evidence : '',
        repair: typeof rawRep.repair === 'string' ? rawRep.repair : '',
      },
    },
  };
}

// Orthogonal wire routing helpers
export function simplifyOrthogonalRoute(pts: WirePoint[]): WirePoint[] {
  if (pts.length <= 2) return pts;
  const out: WirePoint[] = [pts[0]];
  for (let i = 1; i < pts.length - 1; i += 1) {
    const prev = out[out.length - 1];
    const cur = pts[i];
    const next = pts[i + 1];
    const sameX = Math.abs(prev[0] - cur[0]) < 1 && Math.abs(cur[0] - next[0]) < 1;
    const sameY = Math.abs(prev[1] - cur[1]) < 1 && Math.abs(cur[1] - next[1]) < 1;
    if (!sameX && !sameY) out.push(cur);
  }
  out.push(pts[pts.length - 1]);
  return out;
}

export function appendManualSegment(
  acc: WirePoint[],
  target: WirePoint,
  preferHorizontalFirst = true
): void {
  const prev = acc[acc.length - 1];
  if (!prev) {
    acc.push(target);
    return;
  }
  if (Math.abs(prev[0] - target[0]) < 2 || Math.abs(prev[1] - target[1]) < 2) {
    acc.push(target);
    return;
  }
  const elbow: WirePoint = preferHorizontalFirst
    ? [target[0], prev[1]]
    : [prev[0], target[1]];
  acc.push(elbow, target);
}

export function buildManualRoute(
  start: WirePoint,
  elbows: WirePoint[],
  end: WirePoint,
  startSide: 'top' | 'bottom' = 'bottom',
  endSide: 'top' | 'bottom' = 'top'
): WirePoint[] {
  if (elbows.length === 0) {
    const stem = 20;
    const sExit: WirePoint = [start[0], start[1] + (startSide === 'top' ? -stem : stem)];
    const eExit: WirePoint = [end[0], end[1] + (endSide === 'top' ? -stem : stem)];
    const midY = Math.round((sExit[1] + eExit[1]) / 2);
    return simplifyOrthogonalRoute([start, sExit, [sExit[0], midY], [eExit[0], midY], eExit, end]);
  }

  const acc: WirePoint[] = [start];
  const stem = 18;
  const first = elbows[0];
  const exitingTowardFirst =
    (startSide === 'bottom' && first[1] >= start[1]) ||
    (startSide === 'top' && first[1] <= start[1]);

  if (exitingTowardFirst) {
    appendManualSegment(acc, first, false);
  } else {
    const exitPt: WirePoint = [start[0], start[1] + (startSide === 'top' ? -stem : stem)];
    acc.push(exitPt);
    appendManualSegment(acc, first, true);
  }

  for (let i = 1; i < elbows.length; i += 1) {
    const prev = acc[acc.length - 1];
    const prevBefore = acc.length >= 2 ? acc[acc.length - 2] : null;
    const arrivedVertical = prevBefore ? Math.abs(prevBefore[0] - prev[0]) < 2 : false;
    appendManualSegment(acc, elbows[i], arrivedVertical);
  }

  const last = acc[acc.length - 1];
  const enteringFromLast =
    (endSide === 'top' && last[1] <= end[1]) ||
    (endSide === 'bottom' && last[1] >= end[1]);
  if (enteringFromLast) {
    appendManualSegment(acc, end, true);
  } else {
    const entryPt: WirePoint = [end[0], end[1] + (endSide === 'top' ? -stem : stem)];
    appendManualSegment(acc, entryPt, true);
    acc.push(end);
  }

  return simplifyOrthogonalRoute(acc);
}

export interface ObstacleBox {
  id: number;
  x: number;
  y: number;
  w: number;
  h: number;
}

function segmentHitsRect(
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  rx1: number,
  ry1: number,
  rx2: number,
  ry2: number
): boolean {
  const minX = Math.min(x1, x2);
  const maxX = Math.max(x1, x2);
  const minY = Math.min(y1, y2);
  const maxY = Math.max(y1, y2);
  return maxX > rx1 && minX < rx2 && maxY > ry1 && minY < ry2;
}

function dedupeSorted(vals: number[], minGap = 4): number[] {
  const sorted = [...vals].sort((a, b) => a - b);
  const out: number[] = [];
  for (const v of sorted) {
    const rounded = Math.round(v * 10) / 10;
    if (out.length === 0 || rounded - out[out.length - 1] >= minGap) {
      out.push(rounded);
    }
  }
  return out;
}

export function findBestLabelAnchor(pts: WirePoint[]): WirePoint | null {
  if (pts.length < 2) return null;
  let bestLen = -1;
  let bestMid: WirePoint = pts[Math.floor(pts.length / 2)];
  for (let i = 0; i < pts.length - 1; i += 1) {
    const [x1, y1] = pts[i];
    const [x2, y2] = pts[i + 1];
    const len = Math.hypot(x2 - x1, y2 - y1);
    const horizontalBonus = Math.abs(y2 - y1) < 2 ? 1.35 : 0.75;
    const score = len * horizontalBonus;
    if (score > bestLen) {
      bestLen = score;
      bestMid = [Math.round((x1 + x2) / 2), Math.round((y1 + y2) / 2)];
    }
  }
  return bestMid;
}

export function routeAllWiresOrthogonal(
  requests: {
    a: WirePoint;
    b: WirePoint;
    aSide: 'top' | 'bottom';
    bSide: 'top' | 'bottom';
    aPartId?: number;
    bPartId?: number;
    laneOffset?: number;
  }[],
  obstacles: ObstacleBox[],
  options?: {
    pad?: number;
    stem?: number;
    bounds?: { minX: number; minY: number; maxX: number; maxY: number };
  }
): WirePoint[][] {
  const pad = options?.pad ?? 14;
  const baseStem = options?.stem ?? 16;
  const bounds = options?.bounds;
  const usedSegments: [number, number, number, number][] = [];

  const clampPt = (x: number, y: number): WirePoint => {
    if (!bounds) return [x, y];
    return [
      Math.max(bounds.minX, Math.min(bounds.maxX, x)),
      Math.max(bounds.minY, Math.min(bounds.maxY, y)),
    ];
  };

  return requests.map((req, wireIdx) => {
    const { a, b, aSide, bSide } = req;
    const laneShift = ((wireIdx % 5) - 2) * (pad >= 12 ? 5 : 3.5);
    const stemA = baseStem + (wireIdx % 4) * (pad >= 12 ? 6 : 4);
    const stemB = baseStem + ((wireIdx + 1) % 4) * (pad >= 12 ? 6 : 4);

    const aBox = req.aPartId !== undefined ? obstacles.find((o) => o.id === req.aPartId) : undefined;
    const bBox = req.bPartId !== undefined ? obstacles.find((o) => o.id === req.bPartId) : undefined;

    const rawAExitY =
      aSide === 'top'
        ? Math.min(a[1], aBox ? aBox.y : a[1]) - stemA
        : Math.max(a[1], aBox ? aBox.y + aBox.h : a[1]) + stemA;
    const rawBExitY =
      bSide === 'top'
        ? Math.min(b[1], bBox ? bBox.y : b[1]) - stemB
        : Math.max(b[1], bBox ? bBox.y + bBox.h : b[1]) + stemB;

    const aExit = clampPt(a[0], rawAExitY);
    const bExit = clampPt(b[0], rawBExitY);

    // Direct vertical connection check (clear of obstacles)
    if (
      Math.abs(a[0] - b[0]) < 4 &&
      ((aSide === 'bottom' && bSide === 'top' && b[1] > a[1]) ||
        (aSide === 'top' && bSide === 'bottom' && b[1] < a[1]))
    ) {
      const hit = obstacles.some((o) =>
        segmentHitsRect(a[0], Math.min(a[1], b[1]) + 2, a[0], Math.max(a[1], b[1]) - 2, o.x, o.y, o.x + o.w, o.y + o.h)
      );
      if (!hit) {
        usedSegments.push([a[0], a[1], b[0], b[1]]);
        return [a, b];
      }
    }

    const rawXs: number[] = [aExit[0], bExit[0], (aExit[0] + bExit[0]) / 2 + laneShift];
    const rawYs: number[] = [aExit[1], bExit[1], (aExit[1] + bExit[1]) / 2 + laneShift];

    let gMinX = Math.min(aExit[0], bExit[0]);
    let gMaxX = Math.max(aExit[0], bExit[0]);
    let gMinY = Math.min(aExit[1], bExit[1]);
    let gMaxY = Math.max(aExit[1], bExit[1]);

    for (const o of obstacles) {
      const lx = o.x - pad;
      const rx = o.x + o.w + pad;
      const ty = o.y - pad;
      const by = o.y + o.h + pad;
      rawXs.push(lx, rx, lx - 8, rx + 8);
      rawYs.push(ty, by, ty - 8, by + 8);
      gMinX = Math.min(gMinX, lx);
      gMaxX = Math.max(gMaxX, rx);
      gMinY = Math.min(gMinY, ty);
      gMaxY = Math.max(gMaxY, by);
    }

    rawXs.push(gMinX - pad - 10, gMaxX + pad + 10);
    rawYs.push(gMinY - pad - 10, gMaxY + pad + 10);

    const boundedXs = bounds
      ? rawXs.map((v) => Math.max(bounds.minX, Math.min(bounds.maxX, v)))
      : rawXs;
    const boundedYs = bounds
      ? rawYs.map((v) => Math.max(bounds.minY, Math.min(bounds.maxY, v)))
      : rawYs;

    const xs = dedupeSorted(boundedXs, 3);
    const ys = dedupeSorted(boundedYs, 3);

    // Ensure exact aExit and bExit coordinates exist in xs/ys BEFORE resolving indices
    const insertCoord = (arr: number[], val: number) => {
      let bestIdx = 0;
      let bestDist = Infinity;
      for (let i = 0; i < arr.length; i += 1) {
        const d = Math.abs(arr[i] - val);
        if (d < bestDist) {
          bestDist = d;
          bestIdx = i;
        }
      }
      if (bestDist > 2) {
        arr.push(val);
        arr.sort((p, q) => p - q);
      } else {
        arr[bestIdx] = val;
      }
    };

    insertCoord(xs, aExit[0]);
    insertCoord(xs, bExit[0]);
    insertCoord(ys, aExit[1]);
    insertCoord(ys, bExit[1]);

    const sx = xs.indexOf(aExit[0]);
    const tx = xs.indexOf(bExit[0]);
    const sy = ys.indexOf(aExit[1]);
    const ty = ys.indexOf(bExit[1]);

    const W = xs.length;
    const H = ys.length;
    // States: (iy * W + ix) * 2 + dir (0 = horiz, 1 = vert)
    const totalStates = W * H * 2;
    const dist = new Float64Array(totalStates).fill(Infinity);
    const prev = new Int32Array(totalStates).fill(-1);
    const visited = new Uint8Array(totalStates);

    const startH = (sy * W + sx) * 2;
    const startV = startH + 1;
    dist[startH] = 0;
    dist[startV] = 0;

    // Simple binary heap for fast Dijkstra
    const heapIdx: number[] = [startH, startV];
    const heapCost: number[] = [0, 0];
    const pushHeap = (idx: number, c: number) => {
      heapIdx.push(idx);
      heapCost.push(c);
      let k = heapIdx.length - 1;
      while (k > 0) {
        const p = (k - 1) >> 1;
        if (heapCost[p] <= heapCost[k]) break;
        [heapIdx[p], heapIdx[k]] = [heapIdx[k], heapIdx[p]];
        [heapCost[p], heapCost[k]] = [heapCost[k], heapCost[p]];
        k = p;
      }
    };
    const popHeap = (): number => {
      const top = heapIdx[0];
      const lastI = heapIdx.pop()!;
      const lastC = heapCost.pop()!;
      if (heapIdx.length > 0) {
        heapIdx[0] = lastI;
        heapCost[0] = lastC;
        let k = 0;
        const n = heapIdx.length;
        while (true) {
          let best = k;
          const l = k * 2 + 1;
          const r = l + 1;
          if (l < n && heapCost[l] < heapCost[best]) best = l;
          if (r < n && heapCost[r] < heapCost[best]) best = r;
          if (best === k) break;
          [heapIdx[k], heapIdx[best]] = [heapIdx[best], heapIdx[k]];
          [heapCost[k], heapCost[best]] = [heapCost[best], heapCost[k]];
          k = best;
        }
      }
      return top;
    };

    const innerPad = Math.max(2, Math.floor(pad * 0.35));
    const edgeCost = (x1: number, y1: number, x2: number, y2: number): number => {
      let cost = Math.abs(x2 - x1) + Math.abs(y2 - y1);
      for (const o of obstacles) {
        if (
          segmentHitsRect(
            x1,
            y1,
            x2,
            y2,
            o.x - innerPad,
            o.y - innerPad,
            o.x + o.w + innerPad,
            o.y + o.h + innerPad
          )
        ) {
          cost += 120000;
          break;
        }
      }
      for (const u of usedSegments) {
        const sameHoriz =
          Math.abs(y1 - y2) < 2 &&
          Math.abs(u[1] - u[3]) < 2 &&
          Math.abs(y1 - u[1]) < 4 &&
          Math.max(Math.min(x1, x2), Math.min(u[0], u[2])) <
            Math.min(Math.max(x1, x2), Math.max(u[0], u[2]));
        const sameVert =
          Math.abs(x1 - x2) < 2 &&
          Math.abs(u[0] - u[2]) < 2 &&
          Math.abs(x1 - u[0]) < 4 &&
          Math.max(Math.min(y1, y2), Math.min(u[1], u[3])) <
            Math.min(Math.max(y1, y2), Math.max(u[1], u[3]));
        if (sameHoriz || sameVert) {
          cost += 90;
        }
      }
      return cost;
    };

    let goalState = -1;
    const dirs: [number, number, number][] = [
      [1, 0, 0],
      [-1, 0, 0],
      [0, 1, 1],
      [0, -1, 1],
    ];

    while (heapIdx.length > 0) {
      const cur = popHeap();
      if (visited[cur]) continue;
      visited[cur] = 1;
      const cell = cur >> 1;
      const curDir = cur & 1;
      const ix = cell % W;
      const iy = (cell / W) | 0;
      if (ix === tx && iy === ty) {
        goalState = cur;
        break;
      }
      const x1 = xs[ix];
      const y1 = ys[iy];

      for (const [dx, dy, nDir] of dirs) {
        const nx = ix + dx;
        const ny = iy + dy;
        if (nx < 0 || nx >= W || ny < 0 || ny >= H) continue;
        const nextState = (ny * W + nx) * 2 + nDir;
        if (visited[nextState]) continue;
        const turnPenalty = curDir !== nDir ? 32 : 0;
        const cand = dist[cur] + edgeCost(x1, y1, xs[nx], ys[ny]) + turnPenalty;
        if (cand < dist[nextState]) {
          dist[nextState] = cand;
          prev[nextState] = cur;
          pushHeap(nextState, cand);
        }
      }
    }

    const midPts: WirePoint[] = [];
    if (goalState >= 0) {
      let cur = goalState;
      while (cur >= 0) {
        const cell = cur >> 1;
        const ix = cell % W;
        const iy = (cell / W) | 0;
        midPts.push([xs[ix], ys[iy]]);
        cur = prev[cur];
      }
      midPts.reverse();
    } else {
      midPts.push(aExit, [aExit[0], bExit[1]], bExit);
    }

    const full = simplifyOrthogonalRoute([a, ...midPts, b]);
    for (let i = 0; i < full.length - 1; i += 1) {
      usedSegments.push([full[i][0], full[i][1], full[i + 1][0], full[i + 1][1]]);
    }
    return full;
  });
}

export function autoRouteOrthogonal(
  a: WirePoint,
  b: WirePoint,
  parts: BoardPart[],
  laneOffset = 0,
  aSide: 'top' | 'bottom' = 'bottom',
  bSide: 'top' | 'bottom' = 'top'
): WirePoint[] {
  const obstacles: ObstacleBox[] = parts.map((p) => ({
    id: p.id,
    x: p.x,
    y: p.y,
    w: PART_WIDTH,
    h: 152,
  }));
  const [route] = routeAllWiresOrthogonal(
    [{ a, b, aSide, bSide, laneOffset }],
    obstacles,
    { pad: 14, stem: 16 }
  );
  return route || [a, b];
}

export function shiftSegment(
  pts: WirePoint[],
  segIndex: number,
  x: number,
  y: number
): WirePoint[] {
  const out = pts.map((p): WirePoint => [p[0], p[1]]);
  if (segIndex < 0 || segIndex >= out.length - 1) return out;
  const p0 = out[segIndex];
  const p1 = out[segIndex + 1];
  const isHorizontal = Math.abs(p0[1] - p1[1]) <= Math.abs(p0[0] - p1[0]);
  if (isHorizontal) {
    const ny = Math.round(y);
    if (segIndex === 0) {
      out.splice(1, 0, [p0[0], ny]);
      out[2][1] = ny;
    } else if (segIndex + 1 === out.length - 1) {
      out[segIndex][1] = ny;
      out.splice(segIndex + 1, 0, [p1[0], ny]);
    } else {
      p0[1] = ny;
      p1[1] = ny;
    }
  } else {
    const nx = Math.round(x);
    if (segIndex === 0) {
      out.splice(1, 0, [nx, p0[1]]);
      out[2][0] = nx;
    } else if (segIndex + 1 === out.length - 1) {
      out[segIndex][0] = nx;
      out.splice(segIndex + 1, 0, [nx, p1[1]]);
    } else {
      p0[0] = nx;
      p1[0] = nx;
    }
  }
  return simplifyOrthogonalRoute(out);
}

export function findSegmentNearPoint(
  pts: WirePoint[],
  x: number,
  y: number,
  tolerance = 9
): number {
  for (let i = 0; i < pts.length - 1; i += 1) {
    const [x1, y1] = pts[i];
    const [x2, y2] = pts[i + 1];
    const minX = Math.min(x1, x2) - tolerance;
    const maxX = Math.max(x1, x2) + tolerance;
    const minY = Math.min(y1, y2) - tolerance;
    const maxY = Math.max(y1, y2) + tolerance;
    if (x >= minX && x <= maxX && y >= minY && y <= maxY) {
      return i;
    }
  }
  return -1;
}

export interface MountZone {
  id: string;
  label: string;
  subtitle: string;
  items: BoardPart[];
}

export function computeMountLayout(parts: BoardPart[]): {
  zones: MountZone[];
  trainingRows: { label: string; items: BoardPart[] }[];
} {
  const byType = (types: AutoPartType[]) => parts.filter((p) => types.includes(p.type));
  const zones: MountZone[] = [
    {
      id: 'engine',
      label: 'Compartimiento motor / vano',
      subtitle: 'Alimentación principal, arranque, carga térmica y relé de potencia',
      items: byType(['source', 'starterSolenoid', 'contactor', 'motor', 'thermostat']),
    },
    {
      id: 'fusebox',
      label: 'Caja de fusibles y distribución',
      subtitle: 'Protección calibrada por cuchilla, intermitencia y punto de masa 31',
      items: byType(['breaker', 'flasherRelay', 'terminal']),
    },
    {
      id: 'dash',
      label: 'Tablero de instrumentos y mando',
      subtitle: 'Llave de contacto, palanca direccional, balizas e instrumentación',
      items: byType(['switch', 'turnLever', 'hazardSwitch', 'start', 'stop', 'volt']),
    },
    {
      id: 'front',
      label: 'Frontal y carrocería',
      subtitle: 'Faros, pilotos, intermitentes y señalización exterior',
      items: byType(['lamp', 'testResistor', 'testDiode', 'testCap']),
    },
  ];

  const trainingRows = [
    {
      label: 'Riel DIN superior · Alimentación y protección',
      items: byType(['source', 'breaker', 'terminal']),
    },
    {
      label: 'Riel DIN central · Maniobra y relés',
      items: byType([
        'switch',
        'turnLever',
        'hazardSwitch',
        'start',
        'stop',
        'thermostat',
        'contactor',
        'flasherRelay',
        'starterSolenoid',
      ]),
    },
    {
      label: 'Panel inferior · Actuadores e instrumentación',
      items: byType(['lamp', 'motor', 'volt', 'testResistor', 'testDiode', 'testCap']),
    },
  ];

  return { zones, trainingRows };
}
