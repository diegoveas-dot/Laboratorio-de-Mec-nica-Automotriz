export type EngineLabTab = 'inicio' | 'montaje' | 'detective' | 'garaje' | 'biblioteca' | 'docente';

export type EngineSystemId =
  | 'battery'
  | 'starter'
  | 'charging'
  | 'ignition'
  | 'efi'
  | 'cooling'
  | 'lighting'
  | 'integrated';

export type DetectiveDifficulty = 'aprendiz' | 'mecanico';

export type MultimeterLabMode = 'vdc' | 'ohm' | 'continuity' | 'test';

export interface SystemTheory {
  intro: string;
  keys: string[];
  commonErrors: string[];
}

export type LabPartIconKind =
  | 'battery'
  | 'groundCable'
  | 'fuseBox'
  | 'maxiFuse'
  | 'ignitionSwitch'
  | 'relay'
  | 'solenoid'
  | 'starterMotor'
  | 'bendix'
  | 'stator'
  | 'rectifier'
  | 'rotor'
  | 'regulator'
  | 'pulleyBelt'
  | 'phonicWheel'
  | 'ckpSensor'
  | 'ecu'
  | 'ignitionCoil'
  | 'sparkWire'
  | 'sparkPlug'
  | 'headlamp'
  | 'radiator'
  | 'ectSensor'
  | 'coolingFan'
  | 'warningLamp'
  | 'fuelPump'
  | 'fuelFilter'
  | 'fuelRail'
  | 'injector'
  | 'mafSensor';

export interface AssemblyPartItem {
  id: string;
  name: string;
  hint: string;
  slotLabel: string;
  icon: LabPartIconKind;
  mountedSummary: string;
  wrongOrderFeedback: string;
}

export interface AssemblyLevel {
  id: string;
  number: number;
  systemId: EngineSystemId;
  title: string;
  subtitle: string;
  startHint: string;
  testButtonLabel: string;
  runningButtonLabel: string;
  xpReward: number;
  schematicKind: EngineSystemId;
  theory: SystemTheory;
  parts: AssemblyPartItem[];
  successTitle: string;
  successMessage: string;
}

export interface AutoSystemSummary {
  id: EngineSystemId;
  name: string;
  shortDesc: string;
  levelNumbers: number[];
  otCount: number;
  voltageNominal: string;
}

export interface TestNode {
  id: string;
  label: string;
  code: string;
  x: number;
  y: number;
  readings: {
    vdcOff: string;
    vdcOn: string;
    ohm: string;
    continuity: string;
    functional: string;
  };
  note: string;
  isSuspect?: boolean;
}

export interface DiagnosisHypothesis {
  id: string;
  label: string;
  wrongFeedback?: string;
}

export interface RepairActionOption {
  id: string;
  label: string;
  wrongFeedback?: string;
}

export interface DetectiveWorkOrder {
  id: string;
  code: string;
  systemId: EngineSystemId;
  systemLabel: string;
  title: string;
  vehicle: string;
  symptom: string;
  conditions: string;
  apprenticeHint: string;
  workshopTip: string;
  xpReward: number;
  schematicKind: EngineSystemId;
  testNodes: TestNode[];
  hypotheses: DiagnosisHypothesis[];
  correctHypothesisId: string;
  repairs: RepairActionOption[];
  correctRepairId: string;
  resolutionSummary: string;
  keyMeasurements: string[];
  fixedReadingNote: string;
}

export interface LabTrophy {
  id: string;
  title: string;
  description: string;
  icon: 'wrench' | 'zap' | 'search' | 'star' | 'gauge' | 'shield' | 'cpu' | 'award';
}

export interface LibraryTopic {
  id: string;
  title: string;
  category: string;
  summary: string;
  steps: string[];
  proTip: string;
}

export interface WorkshopToolItem {
  id: string;
  name: string;
  usage: string;
  range: string;
  safetyNote: string;
}

export interface SolvedWorkOrderRecord {
  stars: number;
  attempts: number;
  difficulty: DetectiveDifficulty;
  elapsedSec: number;
  usedHint: boolean;
  solvedAt: string;
}

export interface EngineLabProgress {
  studentName: string;
  xp: number;
  completedLevels: string[];
  solvedOrders: Record<string, SolvedWorkOrderRecord>;
  unlockedTrophies: string[];
  soundEnabled: boolean;
  diplomaDate?: string;
}

export interface StudentSessionRecord {
  studentKey: string;
  studentName: string;
  account: 'tercero' | 'cuarto' | 'docente';
  courseLabel: string;
  xp: number;
  rankLevel: number;
  rankTitle: string;
  completedLevels: string[];
  solvedOrders: Record<string, SolvedWorkOrderRecord>;
  unlockedTrophies: string[];
  totalStars: number;
  currentActivity: string;
  online: boolean;
  joinedAt: string;
  lastActiveAt: string;
}

export interface LabSessionMeta {
  sessionName: string;
  startedAt: string;
  updatedAt: string;
}

export interface LabSessionSnapshot {
  students: StudentSessionRecord[];
  sessionMeta: LabSessionMeta;
}

export interface StudentSaveFile {
  format: 'lcejc-lab-save-v1';
  exportedAt: string;
  account: 'tercero' | 'cuarto' | 'docente';
  progress: EngineLabProgress;
}

export interface TeacherSessionFile {
  format: 'lcejc-teacher-session-v1';
  exportedAt: string;
  sessionMeta: LabSessionMeta;
  students: StudentSessionRecord[];
}
