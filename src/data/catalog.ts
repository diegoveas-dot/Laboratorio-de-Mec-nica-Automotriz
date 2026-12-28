import {
  AccountEntry,
  AccountId,
  AutomotiveModule,
  AutoPartType,
  BoardPart,
  CabinetConfig,
  CabinetPreset,
  ChallengeId,
  ChallengeSpec,
  CircuitProjectData,
  PartParamDef,
  PartSpec,
  TemplateId,
} from '../types/automotive';

export const AUTOMOTIVE_EMBLEM_SRC =
  '/assets/aistudio/Blue_and_White_Luxury_Diploma_Certificate_9d0057e6.png';

export const STORAGE_ACCOUNTS_KEY = 'lcejc-auto-accounts-v1';
export const STORAGE_THEME_KEY = 'lcejc-theme-v1';

export const DEFAULT_ACCOUNTS: AccountEntry[] = [
  {
    user: 'tercero',
    name: '3.º Medio Mecánica Automotriz',
    hash: '197083391c8583701eb9db198321cec9474d9c7e7130ca38310a8c36a52d55c0',
  },
  {
    user: 'cuarto',
    name: '4.º Medio Mecánica Automotriz',
    hash: 'f270878c7c710287e924949e4687b64dd407ec65b9efe8f557f0955e962042b2',
  },
  {
    user: 'docente',
    name: 'Administrador Docente',
    hash: 'b6baf929d83f189d6cb8b238977f55bf302c52b8b50f6e7f137c66141b0dfd9a',
  },
];

export const ACCOUNT_BADGES: Record<AccountId, string> = {
  tercero: '3M',
  cuarto: '4M',
  docente: 'DOC',
};

export const AUTO_PART_TYPES: AutoPartType[] = [
  'source',
  'breaker',
  'switch',
  'flasherRelay',
  'turnLever',
  'hazardSwitch',
  'start',
  'stop',
  'contactor',
  'starterSolenoid',
  'lamp',
  'motor',
  'terminal',
  'thermostat',
  'volt',
];

export const ALL_PART_TYPES: AutoPartType[] = [
  ...AUTO_PART_TYPES,
  'testResistor',
  'testDiode',
  'testCap',
];

export interface ModuleTemplateOption {
  id: TemplateId;
  label: string;
  volts: number;
  accent: 'amber' | 'sky' | 'emerald' | 'indigo';
}

export interface ModuleConfig {
  id: AutomotiveModule;
  label: string;
  defaultTitle: string;
  defaultArea: string;
  catalogParts: AutoPartType[];
  templates: ModuleTemplateOption[];
}

export const MODULE_CONFIGS: Record<AutomotiveModule, ModuleConfig> = {
  lighting: {
    id: 'lighting',
    label: 'Alumbrado y Señalización',
    defaultTitle: 'Alumbrado y señalización automotriz',
    defaultArea: 'Alumbrado exterior y tablero',
    catalogParts: [
      'source',
      'breaker',
      'switch',
      'flasherRelay',
      'turnLever',
      'hazardSwitch',
      'start',
      'stop',
      'contactor',
      'lamp',
      'terminal',
      'volt',
    ],
    templates: [
      { id: 'direct', label: 'Luces 6 V (1940)', volts: 6, accent: 'amber' },
      { id: 'relay', label: 'Luces + relé 12 V', volts: 12, accent: 'sky' },
      { id: 'brakeSignal', label: 'Freno e intermitentes', volts: 12, accent: 'indigo' },
      { id: 'turnHazard', label: 'Intermitentes + emergencia', volts: 12, accent: 'amber' },
    ],
  },
  cooling: {
    id: 'cooling',
    label: 'Refrigeración de Motor',
    defaultTitle: 'Sistema de refrigeración y electroventilador',
    defaultArea: 'Refrigeración de motor',
    catalogParts: [
      'source',
      'breaker',
      'switch',
      'thermostat',
      'contactor',
      'motor',
      'lamp',
      'terminal',
      'volt',
    ],
    templates: [
      { id: 'fan', label: 'Electroventilador + relé', volts: 12, accent: 'emerald' },
      { id: 'coolingWarning', label: 'Ventilador + alerta térmica', volts: 12, accent: 'amber' },
      { id: 'fan24', label: 'Refrigeración 24 V', volts: 24, accent: 'sky' },
    ],
  },
  starter: {
    id: 'starter',
    label: 'Sistema de Arranque',
    defaultTitle: 'Sistema de arranque con relé y solenoide',
    defaultArea: 'Sistema de arranque',
    catalogParts: [
      'source',
      'breaker',
      'switch',
      'start',
      'contactor',
      'starterSolenoid',
      'motor',
      'terminal',
      'lamp',
      'volt',
    ],
    templates: [
      { id: 'starter', label: 'Arranque completo (llave + relé + solenoide)', volts: 12, accent: 'indigo' },
      { id: 'starterDirect', label: 'Arranque por pulsador 50', volts: 12, accent: 'amber' },
      { id: 'starterHeavy', label: 'Arranque pesado 24 V', volts: 24, accent: 'sky' },
    ],
  },
  brakes: {
    id: 'brakes',
    label: 'Sistema de Frenos',
    defaultTitle: 'Sistema de frenos hidráulicos y módulo ABS',
    defaultArea: 'Sistema de frenos automotriz',
    catalogParts: [
      'source',
      'breaker',
      'switch',
      'start',
      'contactor',
      'motor',
      'lamp',
      'terminal',
      'volt',
    ],
    templates: [
      { id: 'brakesStandard', label: 'Frenos sin ABS (luz STOP + nivel)', volts: 12, accent: 'amber' },
      { id: 'brakesAbs', label: 'Frenos con ABS (bomba + relé + testigo)', volts: 12, accent: 'sky' },
    ],
  },
  general: {
    id: 'general',
    label: 'Tablero Automotriz General',
    defaultTitle: 'Práctica general automotriz',
    defaultArea: 'Sistema eléctrico automotriz',
    catalogParts: AUTO_PART_TYPES,
    templates: [
      { id: 'direct', label: 'Luces 6 V', volts: 6, accent: 'amber' },
      { id: 'relay', label: 'Luces + relé', volts: 12, accent: 'sky' },
      { id: 'turnHazard', label: 'Intermitentes + emergencia', volts: 12, accent: 'amber' },
      { id: 'fan', label: 'Electroventilador', volts: 12, accent: 'emerald' },
      { id: 'starter', label: 'Sistema de arranque', volts: 12, accent: 'indigo' },
      { id: 'brakesAbs', label: 'Frenos ABS', volts: 12, accent: 'sky' },
    ],
  },
};

export const AUTO_CATALOG: Record<AutoPartType, PartSpec> = {
  source: {
    name: 'Batería de vehículo',
    system: 'Alimentación',
    brand: 'Didáctico automotriz',
    pins: ['B+', 'B−'],
    symbol: 'B+ ┃ B−',
  },
  breaker: {
    name: 'Fusible de cuchilla',
    system: 'Protección',
    brand: 'Didáctico automotriz',
    pins: ['1', '2'],
    symbol: '─o/ o─',
  },
  switch: {
    name: 'Interruptor / llave encendido',
    system: 'Mando',
    brand: 'Didáctico automotriz',
    pins: ['L', 'L′'],
    symbol: '─o/ o─',
  },
  flasherRelay: {
    name: 'Relé intermitente (CF13)',
    system: 'Señalización',
    brand: 'Didáctico automotriz',
    pins: ['49', '49a', '31'],
    symbol: '49 ─(FL)─ 49a\n     └─ 31',
  },
  turnLever: {
    name: 'Interruptor de palanca (IZQ/DER)',
    system: 'Mando',
    brand: 'Didáctico automotriz',
    pins: ['49a', 'L', 'R'],
    symbol: '49a ─o/─ L\n    └─o/─ R',
  },
  hazardSwitch: {
    name: 'Botón de emergencia (Hazard)',
    system: 'Señalización',
    brand: 'Didáctico automotriz',
    pins: ['49a', 'L', 'R'],
    symbol: '49a ─△─ L+R',
  },
  start: {
    name: 'Pulsador arranque (50 NA)',
    system: 'Mando',
    brand: 'Didáctico automotriz',
    pins: ['13', '14'],
    symbol: '─| |─',
  },
  stop: {
    name: 'Contacto momentáneo NC',
    system: 'Mando',
    brand: 'Didáctico automotriz',
    pins: ['21', '22'],
    symbol: '─|/|─',
  },
  contactor: {
    name: 'Relé automotriz conmutado',
    system: 'Mando',
    brand: 'Didáctico automotriz',
    pins: ['86', '85', '30', '87', '87a'],
    symbol: '86 ─(K)─ 85\n30 ─o/ o─ 87\n30 ─o/─ 87a',
  },
  starterSolenoid: {
    name: 'Solenoide de arranque',
    system: 'Potencia',
    brand: 'Didáctico automotriz',
    pins: ['30', '50', 'C', '31'],
    symbol: '50 ─(K)─ 31\n30 ─o/ o─ C',
  },
  lamp: {
    name: 'Faro / luz de vehículo',
    system: 'Señalización',
    brand: 'Didáctico automotriz',
    pins: ['56', '31'],
    symbol: '56 ─(×)─ 31',
  },
  motor: {
    name: 'Motor CC automotriz',
    system: 'Potencia',
    brand: 'Didáctico automotriz',
    pins: ['+', '−'],
    symbol: '─(M)─',
  },
  terminal: {
    name: 'Empalme común de masa (31)',
    system: 'Alimentación',
    brand: 'Didáctico automotriz',
    pins: ['1', '2'],
    symbol: '─●─',
  },
  thermostat: {
    name: 'Termocontacto de ventilador',
    system: 'Mando',
    brand: 'Didáctico automotriz',
    pins: ['C', 'NA'],
    symbol: '─| |─',
  },
  volt: {
    name: 'Voltímetro CC',
    system: 'Medición',
    brand: 'Didáctico automotriz',
    pins: ['V', 'COM'],
    symbol: '─(V)─',
  },
  testResistor: {
    name: 'Resistencia didáctica',
    system: 'Medición',
    brand: 'Didáctico automotriz',
    pins: ['1', '2'],
    symbol: '─[R]─',
  },
  testDiode: {
    name: 'Diodo rectificador',
    system: 'Medición',
    brand: 'Didáctico automotriz',
    pins: ['A', 'K'],
    symbol: '─▷|─',
  },
  testCap: {
    name: 'Condensador didáctico',
    system: 'Medición',
    brand: 'Didáctico automotriz',
    pins: ['1', '2'],
    symbol: '─| |─',
  },
};

export const PART_PARAMS: Partial<Record<AutoPartType, Record<string, PartParamDef>>> = {
  source: {
    output: {
      label: 'Tensión nominal (V CC)',
      initial: 12,
      min: 1,
      max: 48,
      quick: [6, 12, 24],
    },
    capacity: {
      label: 'Capacidad (Ah)',
      initial: 60,
      min: 1,
      max: 250,
      quick: [45, 60, 75, 110],
    },
  },
  breaker: {
    amperes: {
      label: 'Calibre fusible (A)',
      initial: 15,
      min: 1,
      max: 200,
      quick: [5, 7.5, 10, 15, 20, 25, 30, 40],
    },
    position: {
      label: 'Estado',
      initial: 'Cerrado',
      options: ['Abierto', 'Cerrado'],
    },
  },
  switch: {
    position: {
      label: 'Posición',
      initial: 'Abierto',
      options: ['Abierto', 'Cerrado'],
    },
  },
  flasherRelay: {
    nominal: {
      label: 'Tensión nominal (V CC)',
      initial: 12,
      min: 1,
      max: 48,
      quick: [6, 12, 24],
    },
    rate: {
      label: 'Frecuencia (destellos/min)',
      initial: 90,
      min: 30,
      max: 180,
      integer: true,
      quick: [60, 90, 120],
    },
  },
  turnLever: {
    position: {
      label: 'Posición de palanca',
      initial: 'Neutro',
      options: ['Izquierda', 'Neutro', 'Derecha'],
    },
  },
  hazardSwitch: {
    position: {
      label: 'Estado emergencia',
      initial: 'Apagado',
      options: ['Apagado', 'Encendido'],
    },
  },
  start: {
    position: {
      label: 'Ubicación',
      initial: 'Tablero',
      options: ['Tablero', 'Cilindro de llave 50'],
    },
  },
  stop: {
    position: {
      label: 'Ubicación',
      initial: 'Tablero',
      options: ['Tablero', 'Estación de mando'],
    },
  },
  contactor: {
    coil: {
      label: 'Bobina (V CC)',
      initial: 12,
      min: 1,
      max: 48,
      quick: [6, 12, 24],
    },
    amperes: {
      label: 'Capacidad contacto 30/87 (A)',
      initial: 30,
      min: 1,
      max: 200,
      quick: [20, 30, 40],
    },
    resistance: {
      label: 'Resistencia bobina 85–86 (Ω)',
      initial: 80,
      min: 1,
      max: 2000,
    },
  },
  starterSolenoid: {
    coil: {
      label: 'Bobina borne 50 (V CC)',
      initial: 12,
      min: 1,
      max: 48,
      quick: [6, 12, 24],
    },
    amperes: {
      label: 'Corriente arranque (A)',
      initial: 200,
      min: 50,
      max: 600,
    },
  },
  lamp: {
    nominal: {
      label: 'Tensión nominal (V CC)',
      initial: 12,
      min: 1,
      max: 48,
      quick: [6, 12, 24],
    },
    watts: {
      label: 'Potencia (W)',
      initial: 55,
      min: 1,
      max: 200,
      quick: [5, 21, 55, 60],
    },
    color: {
      label: 'Color de haz',
      initial: 'Ámbar',
      options: ['Verde', 'Rojo', 'Ámbar', 'Azul'],
    },
    role: {
      label: 'Función',
      initial: 'Faro',
      options: ['Faro', 'Luz de freno', 'Intermitente', 'Testigo'],
    },
  },
  motor: {
    nominal: {
      label: 'Tensión nominal (V CC)',
      initial: 12,
      min: 1,
      max: 48,
      quick: [6, 12, 24],
    },
    watts: {
      label: 'Potencia (W)',
      initial: 120,
      min: 1,
      max: 5000,
      quick: [60, 120, 250, 1200],
    },
    role: {
      label: 'Tipo de carga',
      initial: 'Electroventilador',
      options: [
        'Electroventilador',
        'Motor de arranque',
        'Bomba de agua auxiliar',
        'Limpiaparabrisas',
      ],
    },
  },
  terminal: {
    count: {
      label: 'Bornes en puente',
      initial: 4,
      min: 2,
      max: 24,
      integer: true,
      quick: [2, 4, 6, 8, 12],
    },
    section: {
      label: 'Sección máxima (mm²)',
      initial: 6,
      min: 0.5,
      max: 100,
    },
  },
  thermostat: {
    setting: {
      label: 'Temperatura de cierre (°C)',
      initial: 95,
      min: 0,
      max: 150,
      quick: [85, 90, 95, 100],
    },
    sample: {
      label: 'Temperatura refrigerante (°C)',
      initial: 80,
      min: 0,
      max: 150,
      quick: [80, 95, 105],
    },
  },
  volt: {
    range: {
      label: 'Fondo de escala (V CC)',
      initial: 60,
      min: 1,
      max: 1000,
      quick: [20, 60, 200, 600],
    },
  },
  testResistor: {
    resistance: {
      label: 'Resistencia (Ω)',
      initial: 1000,
      min: 1,
      max: 10000000,
    },
  },
  testDiode: {
    drop: {
      label: 'Caída directa (V)',
      initial: 0.7,
      min: 0.1,
      max: 5,
    },
  },
  testCap: {
    capacitance: {
      label: 'Capacidad (µF)',
      initial: 100,
      min: 0.001,
      max: 100000,
    },
  },
};

export const REF_PREFIXES: Record<AutoPartType, string> = {
  source: 'BAT',
  breaker: 'F',
  switch: 'S',
  flasherRelay: 'FL',
  turnLever: 'PAL',
  hazardSwitch: 'HZ',
  start: 'SB',
  stop: 'SP',
  contactor: 'K',
  starterSolenoid: 'SOL',
  lamp: 'H',
  motor: 'M',
  terminal: 'G',
  thermostat: 'TS',
  volt: 'V',
  testResistor: 'R',
  testDiode: 'D',
  testCap: 'C',
};

export const PART_WIDTH = 178;
export const GRID_STEP = 16;

export const WIRE_ROLE_COLORS: Record<string, [string, string]> = {
  'Sin asignar': ['', ''],
  'Batería +': ['Rojo', '#ef4444'],
  'Masa 31': ['Negro', '#171b21'],
  'Bajo llave 15': ['Naranja', '#f97316'],
  Mando: ['Violeta', '#a855f7'],
  Iluminación: ['Amarillo', '#eab308'],
  Señal: ['Verde', '#22c55e'],
};

export const WIRE_COLORS: [string, string][] = [
  ['Rojo', '#ef4444'],
  ['Negro', '#171b21'],
  ['Naranja', '#f97316'],
  ['Amarillo', '#eab308'],
  ['Verde', '#22c55e'],
  ['Celeste', '#38bdf8'],
  ['Azul', '#3b82f6'],
  ['Violeta', '#a855f7'],
  ['Marrón', '#92400e'],
  ['Blanco', '#cbd5e1'],
];

export const WIRE_GAUGES: Record<'mm²' | 'AWG', string[]> = {
  'mm²': ['0.5', '0.75', '1.0', '1.5', '2.5', '4', '6', '10', '16', '25', '35'],
  AWG: ['20', '18', '16', '14', '12', '10', '8', '6', '4', '2'],
};

export const TERMINAL_TIPS = [
  'Ninguna',
  'Faston hembra 6,3 mm',
  'Ojal M6',
  'Ojal M8',
  'Borne batería',
  'Conector estanco',
  'Estañada',
];

export const TERMINAL_SLEEVES: [string, string][] = [
  ['Sin color', ''],
  ['Roja', '#ef4444'],
  ['Negra', '#171b21'],
  ['Naranja', '#f97316'],
  ['Amarilla', '#eab308'],
  ['Verde', '#22c55e'],
  ['Azul', '#3b82f6'],
  ['Blanca', '#f1f5f9'],
  ['Gris', '#94a3b8'],
];

export const CABINET_PRESETS: Record<Exclude<CabinetPreset, 'custom'>, [number, number, number]> = {
  compact: [600, 450, 120],
  medium: [800, 600, 150],
  large: [1000, 750, 180],
};

export const CHALLENGE_SPECS: Record<ChallengeId, ChallengeSpec> = {
  compressor: {
    name: 'Relé de luces · retorno de bobina incorrecto',
    symptom:
      'Al cerrar el interruptor S1 el relé K1 no conmuta ni enciende el faro H1: la bobina está mal cableada.',
    success:
      'Falla resuelta: la bobina 85–86 recibe 12 V CC por S1 y retorna a masa B−, conmutando el faro H1.',
    retry:
      'Todavía falla: el faro H1 debe recibir B+ protegido por F1 a través de 30–87 cuando S1 energiza 86–85.',
  },
  motor: {
    name: 'Electroventilador · salida de relé incorrecta',
    symptom:
      'Al superar los 95 °C el relé K1 se energiza, pero el electroventilador M1 queda detenido.',
    success:
      'Falla resuelta: M1 conectado a la salida NA 87, funcionando solo cuando el termocontacto cierra la bobina.',
    retry:
      'Todavía falla: M1 debe encender por 87 solo cuando el termocontacto TS1 supera la temperatura de cierre.',
  },
  lighting: {
    name: 'Alumbrado · fusible puenteado',
    symptom:
      'La luz de tablero enciende incluso con el fusible F1 retirado; existe un puente eléctrico antes de la carga.',
    success:
      'Falla resuelta: F1 quedó intercalado en serie protegiendo la alimentación hacia S1 y el faro H1.',
    retry:
      'Todavía falla: toda la alimentación del faro debe pasar obligatoriamente en serie por F1.',
  },
};

export function createPartDefaults(
  id: number,
  type: AutoPartType,
  x: number,
  y: number,
  refNum: number
): BoardPart {
  const def = PART_PARAMS[type];
  const params: Record<string, string | number> = {};
  if (def) {
    for (const [k, d] of Object.entries(def)) {
      params[k] = d.initial;
    }
  }
  return {
    id,
    type,
    x,
    y,
    ref: `${REF_PREFIXES[type] || 'X'}${refNum}`,
    params,
  };
}

export function getModuleForTemplate(kind: TemplateId): AutomotiveModule {
  if (kind === 'fan' || kind === 'coolingWarning' || kind === 'fan24') return 'cooling';
  if (kind === 'starter' || kind === 'starterDirect' || kind === 'starterHeavy') return 'starter';
  if (kind === 'brakesStandard' || kind === 'brakesAbs') return 'brakes';
  return 'lighting';
}

export function buildAutomotiveTemplate(
  kind: TemplateId,
  volts = 12
): CircuitProjectData {
  const p = createPartDefaults;
  const cabinet: CabinetConfig = { preset: 'medium', dimensions: [800, 600, 150] };

  if (kind === 'direct') {
    const b1 = p(1, 'source', 112, 224, 1);
    b1.params!.output = volts;
    const f1 = p(2, 'breaker', 336, 80, 1);
    f1.params!.amperes = 15;
    const s1 = p(3, 'switch', 560, 80, 1);
    s1.params!.position = 'Cerrado';
    const h1 = p(4, 'lamp', 800, 224, 1);
    h1.params!.nominal = volts;
    h1.params!.watts = 45;
    h1.params!.color = 'Ámbar';
    return {
      version: 1,
      edition: 'automotriz-v0.1',
      module: 'lighting',
      title: `Alumbrado directo ${volts} V (1940)`,
      area: 'Alumbrado exterior',
      cabinet,
      parts: [b1, f1, s1, h1],
      wires: [
        [1, 'B+', 2, '1', '#ef4444'],
        [2, '2', 3, 'L', '#f97316'],
        [3, 'L′', 4, '56', '#eab308'],
        [4, '31', 1, 'B−', '#171b21'],
      ],
      next: 5,
    };
  }

  if (kind === 'brakeSignal') {
    const b1 = p(1, 'source', 80, 240, 1);
    b1.params!.output = volts;
    const f1 = p(2, 'breaker', 288, 64, 1);
    f1.params!.amperes = 15;
    const sb1 = p(3, 'start', 512, 64, 1);
    sb1.ref = 'SB1';
    const s1 = p(4, 'switch', 512, 272, 1);
    s1.params!.position = 'Cerrado';
    const h1 = p(5, 'lamp', 768, 64, 1);
    h1.params!.nominal = volts;
    h1.params!.watts = 21;
    h1.params!.color = 'Rojo';
    h1.params!.role = 'Luz de freno';
    const h2 = p(6, 'lamp', 768, 272, 2);
    h2.params!.nominal = volts;
    h2.params!.watts = 21;
    h2.params!.color = 'Ámbar';
    h2.params!.role = 'Intermitente';
    const g1 = p(7, 'terminal', 304, 448, 1);
    g1.params!.count = 4;
    return {
      version: 1,
      edition: 'automotriz-v0.1',
      module: 'lighting',
      title: `Señalización · Luz de freno e intermitentes (${volts} V)`,
      area: 'Alumbrado y señalización automotriz',
      cabinet,
      parts: [b1, f1, sb1, s1, h1, h2, g1],
      wires: [
        [1, 'B+', 2, '1', '#ef4444'],
        [2, '2', 3, '13', '#f97316'],
        [2, '2', 4, 'L', '#f97316'],
        [3, '14', 5, '56', '#ef4444'],
        [4, 'L′', 6, '56', '#eab308'],
        [5, '31', 7, '1', '#171b21'],
        [6, '31', 7, '2', '#171b21'],
        [7, '3', 1, 'B−', '#171b21'],
      ],
      next: 8,
    };
  }

  if (kind === 'turnHazard') {
    const b1 = p(1, 'source', 64, 272, 1);
    b1.params!.output = volts;
    const f1 = p(2, 'breaker', 272, 64, 1);
    f1.params!.amperes = 15;
    const s1 = p(3, 'switch', 496, 64, 1);
    s1.params!.position = 'Cerrado';
    s1.ref = 'S1';
    const fl1 = p(4, 'flasherRelay', 496, 272, 1);
    fl1.params!.nominal = volts;
    fl1.params!.rate = 90;
    const pal1 = p(5, 'turnLever', 720, 80, 1);
    pal1.params!.position = 'Neutro';
    const hz1 = p(6, 'hazardSwitch', 720, 288, 1);
    hz1.params!.position = 'Apagado';
    const h1 = p(7, 'lamp', 960, 80, 1);
    h1.params!.nominal = volts;
    h1.params!.watts = 21;
    h1.params!.color = 'Ámbar';
    h1.params!.role = 'Intermitente';
    h1.ref = 'H_IZQ';
    const h2 = p(8, 'lamp', 960, 288, 2);
    h2.params!.nominal = volts;
    h2.params!.watts = 21;
    h2.params!.color = 'Ámbar';
    h2.params!.role = 'Intermitente';
    h2.ref = 'H_DER';
    const g1 = p(9, 'terminal', 272, 464, 1);
    g1.params!.count = 4;
    return {
      version: 1,
      edition: 'automotriz-v0.1',
      module: 'lighting',
      title: `Direccionales (IZQ/DER) + Balizas de emergencia (${volts} V)`,
      area: 'Alumbrado y señalización automotriz',
      cabinet,
      parts: [b1, f1, s1, fl1, pal1, hz1, h1, h2, g1],
      wires: [
        [1, 'B+', 2, '1', '#ef4444'],
        [2, '2', 3, 'L', '#f97316'],
        [3, 'L′', 4, '49', '#eab308'],
        [4, '31', 9, '1', '#171b21'],
        [4, '49a', 5, '49a', '#a855f7'],
        [4, '49a', 6, '49a', '#ef4444'],
        [5, 'L', 7, '56', '#22c55e'],
        [6, 'L', 7, '56', '#22c55e'],
        [5, 'R', 8, '56', '#38bdf8'],
        [6, 'R', 8, '56', '#38bdf8'],
        [7, '31', 9, '2', '#171b21'],
        [8, '31', 9, '3', '#171b21'],
        [9, '4', 1, 'B−', '#171b21'],
      ],
      next: 10,
    };
  }

  if (kind === 'fan' || kind === 'fan24') {
    const v = kind === 'fan24' ? 24 : volts;
    const b1 = p(1, 'source', 80, 272, 1);
    b1.params!.output = v;
    const f1 = p(2, 'breaker', 288, 64, 1);
    f1.params!.amperes = 25;
    const ts1 = p(3, 'thermostat', 528, 64, 1);
    ts1.params!.setting = 95;
    ts1.params!.sample = 98;
    const k1 = p(4, 'contactor', 528, 272, 1);
    k1.params!.coil = v;
    k1.params!.amperes = 30;
    const m1 = p(5, 'motor', 800, 240, 1);
    m1.params!.nominal = v;
    m1.params!.watts = 120;
    m1.params!.role = 'Electroventilador';
    const g1 = p(6, 'terminal', 304, 448, 1);
    g1.params!.count = 4;
    return {
      version: 1,
      edition: 'automotriz-v0.1',
      module: 'cooling',
      title: `Electroventilador por termocontacto (${v} V)`,
      area: 'Refrigeración de motor',
      cabinet,
      parts: [b1, f1, ts1, k1, m1, g1],
      wires: [
        [1, 'B+', 2, '1', '#ef4444'],
        [2, '2', 3, 'C', '#f97316'],
        [2, '2', 4, '30', '#ef4444'],
        [3, 'NA', 4, '86', '#a855f7'],
        [4, '85', 6, '1', '#171b21'],
        [4, '87', 5, '+', '#3b82f6'],
        [5, '−', 6, '2', '#171b21'],
        [6, '3', 1, 'B−', '#171b21'],
      ],
      next: 7,
    };
  }

  if (kind === 'coolingWarning') {
    const b1 = p(1, 'source', 80, 272, 1);
    b1.params!.output = volts;
    const f1 = p(2, 'breaker', 288, 64, 1);
    f1.params!.amperes = 25;
    const ts1 = p(3, 'thermostat', 528, 64, 1);
    ts1.params!.setting = 95;
    ts1.params!.sample = 102;
    const k1 = p(4, 'contactor', 528, 272, 1);
    k1.params!.coil = volts;
    k1.params!.amperes = 30;
    const m1 = p(5, 'motor', 800, 128, 1);
    m1.params!.nominal = volts;
    m1.params!.watts = 120;
    m1.params!.role = 'Electroventilador';
    const h1 = p(6, 'lamp', 800, 352, 1);
    h1.params!.nominal = volts;
    h1.params!.watts = 5;
    h1.params!.color = 'Rojo';
    h1.params!.role = 'Testigo';
    const g1 = p(7, 'terminal', 304, 464, 1);
    g1.params!.count = 4;
    return {
      version: 1,
      edition: 'automotriz-v0.1',
      module: 'cooling',
      title: `Refrigeración · Electroventilador + Testigo térmico (${volts} V)`,
      area: 'Refrigeración de motor',
      cabinet,
      parts: [b1, f1, ts1, k1, m1, h1, g1],
      wires: [
        [1, 'B+', 2, '1', '#ef4444'],
        [2, '2', 3, 'C', '#f97316'],
        [2, '2', 4, '30', '#ef4444'],
        [3, 'NA', 4, '86', '#a855f7'],
        [4, '85', 7, '1', '#171b21'],
        [4, '87', 5, '+', '#3b82f6'],
        [4, '87', 6, '56', '#ef4444'],
        [5, '−', 7, '2', '#171b21'],
        [6, '31', 7, '3', '#171b21'],
        [7, '4', 1, 'B−', '#171b21'],
      ],
      next: 8,
    };
  }

  if (kind === 'starter' || kind === 'starterHeavy') {
    const v = kind === 'starterHeavy' ? 24 : volts;
    // Complete starter wiring matching reference diagram:
    // Battery -> Main Fuse (30A) -> Ignition Switch + Start Button -> Starter Relay -> Solenoid 50 -> Starter Motor + Ground Bus 31
    const b1 = p(1, 'source', 64, 288, 1);
    b1.params!.output = v;
    b1.params!.capacity = v === 24 ? 110 : 75;
    const f1 = p(2, 'breaker', 272, 64, 1);
    f1.params!.amperes = 30;
    const s1 = p(3, 'switch', 480, 64, 1);
    s1.params!.position = 'Cerrado';
    s1.ref = 'S1';
    const sb1 = p(4, 'start', 688, 64, 1);
    sb1.ref = 'SB1';
    const k1 = p(5, 'contactor', 480, 272, 1);
    k1.params!.coil = v;
    k1.params!.amperes = 40;
    const sol1 = p(6, 'starterSolenoid', 720, 272, 1);
    sol1.params!.coil = v;
    const m1 = p(7, 'motor', 944, 272, 1);
    m1.params!.nominal = v;
    m1.params!.watts = 1200;
    m1.params!.role = 'Motor de arranque';
    const g1 = p(8, 'terminal', 480, 480, 1);
    g1.params!.count = 4;
    return {
      version: 1,
      edition: 'automotriz-v0.1',
      module: 'starter',
      title: `Sistema de arranque completo (${v} V CC)`,
      area: 'Sistema de arranque',
      cabinet,
      parts: [b1, f1, s1, sb1, k1, sol1, m1, g1],
      wires: [
        // Control path through Fuse 30A -> Ignition Key -> Start 50 -> Relay Coil 86-85
        [1, 'B+', 2, '1', '#ef4444'],
        [2, '2', 3, 'L', '#f97316'],
        [3, 'L′', 4, '13', '#f97316'],
        [4, '14', 5, '86', '#a855f7'],
        [5, '85', 8, '1', '#171b21'],
        // Relay 30 -> 87 feeds Solenoid terminal 50
        [2, '2', 5, '30', '#ef4444'],
        [5, '87', 6, '50', '#eab308'],
        // High-current feed directly from B+ to Solenoid 30 -> C -> Starter Motor
        [1, 'B+', 6, '30', '#ef4444'],
        [6, '31', 8, '2', '#171b21'],
        [6, 'C', 7, '+', '#3b82f6'],
        [7, '−', 8, '3', '#171b21'],
        [8, '4', 1, 'B−', '#171b21'],
      ],
      next: 9,
    };
  }

  if (kind === 'starterDirect') {
    const b1 = p(1, 'source', 80, 272, 1);
    b1.params!.output = volts;
    const f1 = p(2, 'breaker', 288, 64, 1);
    f1.params!.amperes = 30;
    const sb1 = p(3, 'start', 512, 64, 1);
    const sol1 = p(4, 'starterSolenoid', 528, 272, 1);
    sol1.params!.coil = volts;
    const m1 = p(5, 'motor', 800, 272, 1);
    m1.params!.nominal = volts;
    m1.params!.watts = 1200;
    m1.params!.role = 'Motor de arranque';
    const g1 = p(6, 'terminal', 304, 464, 1);
    g1.params!.count = 4;
    return {
      version: 1,
      edition: 'automotriz-v0.1',
      module: 'starter',
      title: `Arranque directo por pulsador 50 y solenoide (${volts} V)`,
      area: 'Sistema de arranque',
      cabinet,
      parts: [b1, f1, sb1, sol1, m1, g1],
      wires: [
        [1, 'B+', 2, '1', '#ef4444'],
        [2, '2', 3, '13', '#f97316'],
        [3, '14', 4, '50', '#a855f7'],
        [1, 'B+', 4, '30', '#ef4444'],
        [4, '31', 6, '1', '#171b21'],
        [4, 'C', 5, '+', '#3b82f6'],
        [5, '−', 6, '2', '#171b21'],
        [6, '3', 1, 'B−', '#171b21'],
      ],
      next: 7,
    };
  }

  if (kind === 'brakesStandard') {
    const b1 = p(1, 'source', 80, 272, 1);
    b1.params!.output = volts;
    const f1 = p(2, 'breaker', 288, 64, 1);
    f1.params!.amperes = 15;
    const sb1 = p(3, 'start', 512, 64, 1);
    sb1.ref = 'PED1';
    const s1 = p(4, 'switch', 512, 272, 1);
    s1.ref = 'FM1';
    s1.params!.position = 'Abierto';
    const h1 = p(5, 'lamp', 768, 64, 1);
    h1.params!.nominal = volts;
    h1.params!.watts = 21;
    h1.params!.color = 'Rojo';
    h1.params!.role = 'Luz de freno';
    const h2 = p(6, 'lamp', 768, 272, 2);
    h2.params!.nominal = volts;
    h2.params!.watts = 5;
    h2.params!.color = 'Rojo';
    h2.params!.role = 'Testigo freno mano';
    const g1 = p(7, 'terminal', 304, 464, 1);
    g1.params!.count = 4;
    return {
      version: 1,
      edition: 'automotriz-v0.1',
      module: 'brakes',
      title: `Sistema de frenos sin ABS · Luz STOP y testigo (${volts} V)`,
      area: 'Sistema de frenos automotriz',
      cabinet,
      parts: [b1, f1, sb1, s1, h1, h2, g1],
      wires: [
        [1, 'B+', 2, '1', '#ef4444'],
        [2, '2', 3, '13', '#f97316'],
        [2, '2', 4, 'L', '#f97316'],
        [3, '14', 5, '56', '#ef4444'],
        [4, 'L′', 6, '56', '#eab308'],
        [5, '31', 7, '1', '#171b21'],
        [6, '31', 7, '2', '#171b21'],
        [7, '3', 1, 'B−', '#171b21'],
      ],
      next: 8,
    };
  }

  if (kind === 'brakesAbs') {
    const b1 = p(1, 'source', 64, 272, 1);
    b1.params!.output = volts;
    const f1 = p(2, 'breaker', 272, 64, 1);
    f1.params!.amperes = 30;
    const s1 = p(3, 'switch', 480, 64, 1);
    s1.params!.position = 'Cerrado';
    s1.ref = 'IG1';
    const sb1 = p(4, 'start', 688, 64, 1);
    sb1.ref = 'WSS';
    const k1 = p(5, 'contactor', 480, 272, 1);
    k1.params!.coil = volts;
    k1.params!.amperes = 40;
    const m1 = p(6, 'motor', 784, 160, 1);
    m1.params!.nominal = volts;
    m1.params!.watts = 180;
    m1.params!.role = 'Bomba hidráulica ABS';
    const h1 = p(7, 'lamp', 784, 368, 1);
    h1.params!.nominal = volts;
    h1.params!.watts = 5;
    h1.params!.color = 'Ámbar';
    h1.params!.role = 'Testigo ABS';
    const g1 = p(8, 'terminal', 304, 480, 1);
    g1.params!.count = 4;
    return {
      version: 1,
      edition: 'automotriz-v0.1',
      module: 'brakes',
      title: `Sistema de frenos con ABS · Relé, bomba y testigo (${volts} V)`,
      area: 'Sistema de frenos automotriz',
      cabinet,
      parts: [b1, f1, s1, sb1, k1, m1, h1, g1],
      wires: [
        [1, 'B+', 2, '1', '#ef4444'],
        [2, '2', 3, 'L', '#f97316'],
        [2, '2', 5, '30', '#ef4444'],
        [3, 'L′', 4, '13', '#f97316'],
        [4, '14', 5, '86', '#a855f7'],
        [5, '85', 8, '1', '#171b21'],
        [5, '87', 6, '+', '#3b82f6'],
        [5, '87', 7, '56', '#eab308'],
        [6, '−', 8, '2', '#171b21'],
        [7, '31', 8, '3', '#171b21'],
        [8, '4', 1, 'B−', '#171b21'],
      ],
      next: 9,
    };
  }

  // relay (default lighting)
  const b1 = p(1, 'source', 80, 272, 1);
  b1.params!.output = volts;
  const f1 = p(2, 'breaker', 288, 64, 1);
  f1.params!.amperes = 15;
  const s1 = p(3, 'switch', 512, 64, 1);
  s1.params!.position = 'Cerrado';
  const k1 = p(4, 'contactor', 512, 272, 1);
  k1.params!.coil = volts;
  k1.params!.amperes = 30;
  const h1 = p(5, 'lamp', 800, 240, 1);
  h1.params!.nominal = volts;
  h1.params!.watts = 55;
  h1.params!.color = 'Ámbar';
  const g1 = p(6, 'terminal', 304, 448, 1);
  g1.params!.count = 4;
  return {
    version: 1,
    edition: 'automotriz-v0.1',
    module: 'lighting',
    title: `Luces con relé automotriz ${volts} V`,
    area: 'Alumbrado exterior',
    cabinet,
    parts: [b1, f1, s1, k1, h1, g1],
    wires: [
      [1, 'B+', 2, '1', '#ef4444'],
      [2, '2', 3, 'L', '#f97316'],
      [2, '2', 4, '30', '#ef4444'],
      [3, 'L′', 4, '86', '#a855f7'],
      [4, '85', 6, '1', '#171b21'],
      [4, '87', 5, '56', '#eab308'],
      [5, '31', 6, '2', '#171b21'],
      [6, '3', 1, 'B−', '#171b21'],
    ],
    next: 7,
  };
}

export function buildAutomotiveChallenge(challengeId: ChallengeId): CircuitProjectData {
  const p = createPartDefaults;
  const cabinet: CabinetConfig = { preset: 'medium', dimensions: [800, 600, 150] };

  if (challengeId === 'compressor') {
    const b1 = p(1, 'source', 80, 272, 1);
    const f1 = p(2, 'breaker', 288, 64, 1);
    f1.params!.amperes = 15;
    const s1 = p(3, 'switch', 512, 64, 1);
    s1.params!.position = 'Cerrado';
    const k1 = p(4, 'contactor', 512, 272, 1);
    const h1 = p(5, 'lamp', 800, 240, 1);
    return {
      version: 1,
      edition: 'automotriz-v0.1',
      module: 'lighting',
      title: `Diagnóstico · ${CHALLENGE_SPECS.compressor.name}`,
      area: 'Alumbrado exterior',
      cabinet,
      challenge: true,
      challengeId: 'compressor',
      parts: [b1, f1, s1, k1, h1],
      wires: [
        [1, 'B+', 2, '1', '#ef4444'],
        [2, '2', 3, 'L', '#f97316'],
        [2, '2', 4, '30', '#ef4444'],
        [3, 'L′', 4, '86', '#a855f7'],
        [4, '85', 1, 'B+', '#ef4444'],
        [4, '87', 5, '56', '#eab308'],
        [5, '31', 1, 'B−', '#171b21'],
      ],
      next: 6,
    };
  }

  if (challengeId === 'motor') {
    const b1 = p(1, 'source', 80, 272, 1);
    const f1 = p(2, 'breaker', 288, 64, 1);
    f1.params!.amperes = 25;
    const ts1 = p(3, 'thermostat', 528, 64, 1);
    ts1.params!.setting = 95;
    ts1.params!.sample = 100;
    const k1 = p(4, 'contactor', 528, 272, 1);
    const m1 = p(5, 'motor', 800, 240, 1);
    m1.params!.watts = 120;
    return {
      version: 1,
      edition: 'automotriz-v0.1',
      module: 'cooling',
      title: `Diagnóstico · ${CHALLENGE_SPECS.motor.name}`,
      area: 'Refrigeración de motor',
      cabinet,
      challenge: true,
      challengeId: 'motor',
      parts: [b1, f1, ts1, k1, m1],
      wires: [
        [1, 'B+', 2, '1', '#ef4444'],
        [2, '2', 3, 'C', '#f97316'],
        [2, '2', 4, '30', '#ef4444'],
        [3, 'NA', 4, '86', '#a855f7'],
        [4, '85', 1, 'B−', '#171b21'],
        [4, '87a', 5, '+', '#3b82f6'],
        [5, '−', 1, 'B−', '#171b21'],
      ],
      next: 6,
    };
  }

  const b1 = p(1, 'source', 96, 240, 1);
  const f1 = p(2, 'breaker', 320, 64, 1);
  f1.params!.amperes = 15;
  const s1 = p(3, 'switch', 560, 64, 1);
  s1.params!.position = 'Cerrado';
  const h1 = p(4, 'lamp', 800, 224, 1);
  return {
    version: 1,
    edition: 'automotriz-v0.1',
    module: 'lighting',
    title: `Diagnóstico · ${CHALLENGE_SPECS.lighting.name}`,
    area: 'Alumbrado exterior',
    cabinet,
    challenge: true,
    challengeId: 'lighting',
    parts: [b1, f1, s1, h1],
    wires: [
      [1, 'B+', 2, '1', '#ef4444'],
      [1, 'B+', 3, 'L', '#ef4444'],
      [2, '2', 3, 'L', '#f97316'],
      [3, 'L′', 4, '56', '#eab308'],
      [4, '31', 1, 'B−', '#171b21'],
    ],
    next: 5,
  };
}

export async function hashPasswordSha256(plain: string): Promise<string> {
  if (!window.crypto?.subtle) {
    return plain;
  }
  const bytes = new TextEncoder().encode(plain);
  const digest = await window.crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, '0')).join('');
}

export function formatChileDate(): string {
  const now = new Date();
  return `${String(now.getDate()).padStart(2, '0')}/${String(now.getMonth() + 1).padStart(
    2,
    '0'
  )}/${now.getFullYear()}`;
}
