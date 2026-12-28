export type AccountId = 'tercero' | 'cuarto' | 'docente';
export type SessionAccount = AccountId | 'guest' | null;

export interface AccountEntry {
  user: AccountId;
  name: string;
  hash: string;
}

export type AutoPartType =
  | 'source'
  | 'breaker'
  | 'switch'
  | 'flasherRelay'
  | 'turnLever'
  | 'hazardSwitch'
  | 'start'
  | 'stop'
  | 'contactor'
  | 'starterSolenoid'
  | 'lamp'
  | 'motor'
  | 'terminal'
  | 'thermostat'
  | 'volt'
  | 'testResistor'
  | 'testDiode'
  | 'testCap';

export interface PartSpec {
  name: string;
  system: string;
  brand: string;
  pins: string[];
  symbol: string;
}

export interface PartParamNumber {
  label: string;
  initial: number;
  min: number;
  max: number;
  quick?: number[];
  integer?: boolean;
  options?: never;
}

export interface PartParamSelect {
  label: string;
  initial: string;
  options: string[];
  quick?: never;
  min?: never;
  max?: never;
  integer?: never;
}

export type PartParamDef = PartParamNumber | PartParamSelect;

export interface BoardPart {
  id: number;
  type: AutoPartType;
  x: number;
  y: number;
  ref?: string;
  params?: Record<string, string | number>;
}

export type WirePoint = [number, number];

export interface WireTermination {
  tip: string;
  sleeve: string;
  label: string;
}

export interface WireMeta {
  unit: 'mm²' | 'AWG';
  gauge: string;
  role: string;
  stripe: boolean;
  match: boolean;
  a: WireTermination;
  b: WireTermination;
  route?: WirePoint[];
  trainingOpen?: boolean;
}

export type WireRecord = [number, string, number, string, string, WireMeta?];

export type CabinetPreset = 'compact' | 'medium' | 'large' | 'custom';

export interface CabinetConfig {
  preset: CabinetPreset;
  dimensions: [number, number, number];
}

export type WorkspaceMode = 'build' | 'diagnosis' | 'diagnosticForm' | 'engineElectricalLab' | null;
export type AutomotiveModule = 'lighting' | 'cooling' | 'starter' | 'brakes' | 'general';
export type BoardViewTab = 'board' | 'cooling' | 'brakes' | 'mount' | 'plan';

export interface DiagnosticRepairItem {
  id: number;
  component: string;
  qty: string;
  unitPrice: string;
  unitPriceIva: string;
  total: string;
}

export interface DiagnosticNextChangeItem {
  id: number;
  component: string;
  currentKm: string;
  nextKm: string;
}

export interface DiagnosticFormData {
  client: string;
  rut: string;
  email: string;
  phone: string;
  vehicle: string;
  plate: string;
  currentKm: string;
  year: string;
  vin: string;
  engineNumber: string;
  extraMeta: string;
  description: string;
  repairs: DiagnosticRepairItem[];
  manualGrandTotal: string;
  nextChanges: DiagnosticNextChangeItem[];
}

export type TemplateId =
  | 'direct'
  | 'relay'
  | 'brakeSignal'
  | 'turnHazard'
  | 'fan'
  | 'coolingWarning'
  | 'fan24'
  | 'starter'
  | 'starterDirect'
  | 'starterHeavy'
  | 'brakesStandard'
  | 'brakesAbs';

export type MeterMode =
  | 'vac'
  | 'vdc'
  | 'aac'
  | 'adc'
  | 'ohm'
  | 'continuity'
  | 'diode'
  | 'cap'
  | 'hz';

export type ChallengeId = 'compressor' | 'motor' | 'lighting';

export interface ChallengeSpec {
  name: string;
  symptom: string;
  success: string;
  retry: string;
}

export interface DiagnosisReport {
  cause: string;
  evidence: string;
  repair: string;
}

export interface CircuitProjectData {
  version?: number;
  edition?: string;
  module?: AutomotiveModule;
  parts: BoardPart[];
  wires: WireRecord[];
  pipes?: unknown[];
  title: string;
  student?: string;
  next: number;
  area?: string;
  cabinet?: CabinetConfig;
  challenge?: boolean;
  challengeId?: ChallengeId;
  report?: DiagnosisReport;
}

export type ThreeModelKind =
  | 'otto'
  | 'fullEngine'
  | 'starterMotor'
  | 'piston'
  | 'relay'
  | 'suspension'
  | 'ignition';

export interface SimulationNet {
  rail: (partId: number, pin: string) => number;
  same: (aId: number, aPin: string, bId: number, bPin: string) => boolean;
  between: (railA: number, railB: number, isAc: boolean) => number | null;
  acNominal?: number;
  mixedSources: boolean;
  short: boolean;
  flasherArmed?: Record<number, boolean>;
  voltage: (partId: number, pinA: string, pinB: string) => number | null;
  acVoltage: (partId: number, pinA: string, pinB: string) => number | null;
  error?: string;
}

export interface SimEvalResult {
  result: SimulationNet;
  coils: Record<number, boolean>;
  nextInputs: Record<number, boolean | string | number>;
  nextTrips: Record<number, string>;
  homeMessage: string;
}

export interface MeterReading {
  value: string;
  hint: string;
  beep?: boolean;
}

export interface SavedWorkSnapshot {
  module: AutomotiveModule;
  parts: BoardPart[];
  wires: WireRecord[];
  next: number;
  cabinet: CabinetConfig;
  area: string;
  challenge: boolean;
  challengeId: ChallengeId;
  report: DiagnosisReport;
  title: string;
  student: string;
}
