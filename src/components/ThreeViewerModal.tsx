import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  Activity,
  Box,
  ChevronDown,
  ChevronUp,
  Eye,
  EyeOff,
  Layers,
  Pause,
  Play,
  RotateCcw,
  Sparkles,
  X,
  Zap,
} from 'lucide-react';
import { useTheme } from '../context/ThemeContext';
import { ThreeModelKind } from '../types/automotive';
import {
  buildFullEngineModel,
  computeFullEngineTelemetry,
} from '../engine/threeFullEngine';

interface ThreeViewerModalProps {
  open: boolean;
  onClose: () => void;
}

interface SeparablePartDef {
  key: string;
  label: string;
  swatch: string;
}

interface ModelMeta {
  id: ThreeModelKind;
  label: string;
  subtitle: string;
  parts: SeparablePartDef[];
}

const MODELS: ModelMeta[] = [
  {
    id: 'otto',
    label: 'Motor Otto 4T',
    subtitle: 'Sección DOHC con 2 válvulas inclinadas, levas 2:1, bujía central y ciclo de 4 tiempos',
    parts: [
      { key: 'block', label: 'Bloque y chaquetas de agua', swatch: '#64748b' },
      { key: 'head', label: 'Culata y conductos DOHC', swatch: '#cbd5e1' },
      { key: 'camshafts', label: 'Árboles de levas (2:1)', swatch: '#475569' },
      { key: 'valves', label: 'Válvulas admisión / escape', swatch: '#38bdf8' },
      { key: 'sparkPlug', label: 'Bujía central y chispa', swatch: '#f8fafc' },
      { key: 'gas', label: 'Mezcla / cámara de gases', swatch: '#f97316' },
      { key: 'piston', label: 'Pistón, 3 anillos y bulón', swatch: '#eab308' },
      { key: 'rod', label: 'Biela articulada perfil H', swatch: '#94a3b8' },
      { key: 'crank', label: 'Cigüeñal y volante', swatch: '#8b5cf6' },
    ],
  },
  {
    id: 'fullEngine',
    label: 'Motor 4 Cilindros 4T',
    subtitle: 'Motor completo sincronizado (1–3–4–2): culata, balancines, distribución 2:1, bujías, pistones y cárter',
    parts: [
      { key: 'valveCover', label: 'Tapa de balancines, tapón y junta', swatch: '#2563eb' },
      { key: 'rockerValvetrain', label: 'Eje, 8 balancines, muelles y empujadores', swatch: '#cbd5e1' },
      { key: 'head', label: 'Culata multipuerto y junta de culata', swatch: '#94a3b8' },
      { key: 'valves', label: '8 Válvulas y cámaras de combustión', swatch: '#38bdf8' },
      { key: 'manifolds', label: 'Colectores admisión / escape y juntas', swatch: '#c26a36' },
      { key: 'ignitionFuel', label: 'Distribuidor, cables, 4 bujías y bomba', swatch: '#d97706' },
      { key: 'block', label: 'Bloque 4C, filtro aceite y bomba agua', swatch: '#3b82f6' },
      { key: 'timing', label: 'Árbol de levas (2:1), cadena y poleas', swatch: '#eab308' },
      { key: 'pistonsRods', label: '4 Pistones, segmentos, bulones y bielas', swatch: '#f59e0b' },
      { key: 'crankFlywheel', label: 'Cigüeñal 4 muñones y volante dentado', swatch: '#7c3aed' },
      { key: 'oilPanPump', label: 'Cárter, junta, bomba de aceite y perno', swatch: '#1e293b' },
    ],
  },
  {
    id: 'piston',
    label: 'Pistón y Biela',
    subtitle: 'Conjunto pistón (corona, 3 segmentos, bulón) + biela perfil H con tapa, pernos y cojinetes',
    parts: [
      { key: 'crown', label: 'Corona, falda y 3 segmentos', swatch: '#cbd5e1' },
      { key: 'pin', label: 'Bulón hueco del pistón', swatch: '#f8fafc' },
      { key: 'rod', label: 'Biela perfil H, pernos y cojinetes', swatch: '#475569' },
      { key: 'crank', label: 'Cigüeñal y muñón de biela', swatch: '#d4a72c' },
    ],
  },
  {
    id: 'relay',
    label: 'Relé Automotriz',
    subtitle: 'Corte interno con yugo, aislantes, bobina 80 Ω, correa trenzada, resorte y contactos 87a/87',
    parts: [
      { key: 'case', label: 'Carcasa recortada y aislantes', swatch: '#334155' },
      { key: 'yoke', label: 'Yugo magnético en L', swatch: '#94a3b8' },
      { key: 'coil', label: 'Bobina 85–86 y núcleo de hierro', swatch: '#c26a36' },
      { key: 'armature', label: 'Armadura, resorte y correa trenzada', swatch: '#e2e8f0' },
      { key: 'contacts', label: 'Contactos fijos NC (87a) y NA (87)', swatch: '#eab308' },
      { key: 'pins', label: '5 terminales ISO latón', swatch: '#d4a72c' },
    ],
  },
  {
    id: 'suspension',
    label: 'Suspensión McPherson',
    subtitle: 'Strut en corte con fluido hidráulico, manga, brazo inferior, estabilizadora y disco',
    parts: [
      { key: 'topMount', label: 'Torreta y cazoleta superior', swatch: '#cbd5e1' },
      { key: 'spring', label: 'Resorte helicoidal k = 38 N/mm', swatch: '#0284c7' },
      { key: 'damper', label: 'Amortiguador en corte y manga', swatch: '#334155' },
      { key: 'lowerArm', label: 'Brazo inferior, estabilizadora y enlace', swatch: '#64748b' },
      { key: 'brake', label: 'Disco ventilado, mordaza y llanta', swatch: '#dc2626' },
    ],
  },
  {
    id: 'ignition',
    label: 'Encendido e Inducción',
    subtitle: 'Sistema Clásico (distribuidor) y DIS (4 bobinas) · Orden 1–3–4–2 · Bujías con resistor',
    parts: [
      { key: 'ecuSensors', label: 'Batería 12V, Switch, ECU y CKP/CMP', swatch: '#475569' },
      { key: 'coilBody', label: 'Bobina / Distribuidor o 4x DIS', swatch: '#0284c7' },
      { key: 'lead', label: 'Cables alta tensión y arnés', swatch: '#dc2626' },
      { key: 'plug', label: '4 Bujías en corte (resistor 5.2 kΩ)', swatch: '#f8fafc' },
    ],
  },
  {
    id: 'starterMotor',
    label: 'Motor de Arranque',
    subtitle: 'Corte seccional con solenoide 30/50/C, horquilla, embrague Bendix, inducido y campos',
    parts: [
      { key: 'housing', label: 'Carcasa, campana y tapa trasera', swatch: '#b45309' },
      { key: 'solenoid', label: 'Solenoide, devanados, émbolo y disco', swatch: '#c26a36' },
      { key: 'lever', label: 'Horquilla de empuje y pivote', swatch: '#ca8a04' },
      { key: 'bendix', label: 'Embrague Bendix y piñón de ataque', swatch: '#d4a72c' },
      { key: 'armature', label: 'Inducido, colector y eje estriado', swatch: '#eab308' },
      { key: 'fieldBrushes', label: 'Polos, bobinas de campo y escobillas', swatch: '#64748b' },
    ],
  },
];

const FOUR_STROKES: {
  id: number;
  name: string;
  range: string;
  desc: string;
  jumpDeg: number;
  color: string;
}[] = [
  {
    id: 0,
    name: '1. Admisión',
    range: '0°–180°',
    desc: 'Válvula azul abierta; el pistón baja y aspira mezcla aire-combustible.',
    jumpDeg: 90,
    color: 'sky',
  },
  {
    id: 1,
    name: '2. Compresión',
    range: '180°–360°',
    desc: 'Válvulas cerradas; el pistón sube comprimiendo la mezcla en la cámara.',
    jumpDeg: 270,
    color: 'emerald',
  },
  {
    id: 2,
    name: '3. Explosión',
    range: '360°–540°',
    desc: 'La bujía inflama la mezcla en PMS y la expansión empuja el pistón.',
    jumpDeg: 390,
    color: 'amber',
  },
  {
    id: 3,
    name: '4. Escape',
    range: '540°–720°',
    desc: 'Válvula roja abierta; el pistón sube y expulsa los gases quemados.',
    jumpDeg: 630,
    color: 'slate',
  },
];

interface LiveTelemetryItem {
  label: string;
  value: string;
  accent?: 'sky' | 'amber' | 'emerald' | 'red';
}

interface SimLiveState {
  model: ThreeModelKind;
  playing: boolean;
  rpm: number;
  crankDeg: number;
  explode: number;
  relayEnergized: boolean;
  relayVoltage: 0 | 12.6 | 24.0;
  compressionMm: number;
  bumpAuto: boolean;
  dwellMs: number;
  sparkAge: number;
  ignitionMode: 'classic' | 'dis';
  ignPhase: number;
  starterCranking: boolean;
  hiddenParts: Record<string, boolean>;
}

// Reusable scratch objects (zero per-frame allocations)
const _vCrank = new THREE.Vector3();
const _vWrist = new THREE.Vector3();
const _vDir = new THREE.Vector3();
const _vUp = new THREE.Vector3(0, 1, 0);
const _springPts: THREE.Vector3[] = Array.from({ length: 76 }, () => new THREE.Vector3());

function createHelixCurve(height: number, turns = 6.5, radius = 0.56): THREE.CatmullRomCurve3 {
  const count = _springPts.length;
  for (let i = 0; i < count; i += 1) {
    const t = i / (count - 1);
    const angle = t * turns * Math.PI * 2;
    const r = radius * (t < 0.08 || t > 0.92 ? 0.96 : 1);
    _springPts[i].set(Math.cos(angle) * r, (t - 0.5) * height, Math.sin(angle) * r);
  }
  return new THREE.CatmullRomCurve3(_springPts.map((p) => p.clone()));
}

function createCamLobeGeometry(width = 0.16): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  const baseR = 0.14;
  const noseR = 0.27;
  const steps = 36;
  for (let i = 0; i <= steps; i += 1) {
    const a = (i / steps) * Math.PI * 2;
    // Nose points along -Y (angle = -PI/2)
    const diff = Math.atan2(Math.sin(a + Math.PI / 2), Math.cos(a + Math.PI / 2));
    const lift = Math.abs(diff) < 0.95 ? Math.cos((diff / 0.95) * (Math.PI / 2)) * (noseR - baseR) : 0;
    const r = baseR + lift;
    const x = Math.cos(a) * r;
    const y = Math.sin(a) * r;
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: width,
    bevelEnabled: true,
    bevelThickness: 0.015,
    bevelSize: 0.015,
    bevelSegments: 2,
  });
  geo.translate(0, 0, -width / 2);
  return geo;
}

function disposeObjectTree(root: THREE.Object3D) {
  root.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (mesh.geometry) {
      mesh.geometry.dispose();
    }
    const mat = mesh.material;
    if (Array.isArray(mat)) {
      mat.forEach((m) => m.dispose());
    } else if (mat) {
      mat.dispose();
    }
  });
}

function computeStrokeIndex(deg720: number): number {
  const d = ((deg720 % 720) + 720) % 720;
  if (d < 180) return 0;
  if (d < 360) return 1;
  if (d < 540) return 2;
  return 3;
}

export function ThreeViewerModal({ open, onClose }: ThreeViewerModalProps) {
  const { isLight } = useTheme();
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [model, setModel] = useState<ThreeModelKind>('otto');
  const [playing, setPlaying] = useState(true);
  const [rpm, setRpm] = useState(1400);
  const [crankDeg, setCrankDeg] = useState(45);
  const [explode, setExplode] = useState(0);
  const [relayEnergized, setRelayEnergized] = useState(true);
  const [relayVoltage, setRelayVoltage] = useState<0 | 12.6 | 24.0>(12.6);
  const [compressionMm, setCompressionMm] = useState(18);
  const [bumpAuto, setBumpAuto] = useState(false);
  const [dwellMs, setDwellMs] = useState(3.4);
  const [ignitionMode, setIgnitionMode] = useState<'classic' | 'dis'>('classic');
  const [sparkTriggerCount, setSparkTriggerCount] = useState(0);
  const [starterCranking, setStarterCranking] = useState(true);
  const [dockCollapsed, setDockCollapsed] = useState(false);
  const [hiddenParts, setHiddenParts] = useState<Record<string, boolean>>({});
  const [isolatedPart, setIsolatedPart] = useState<string | null>(null);
  const [webglError, setWebglError] = useState<string>('');
  const [contextLost, setContextLost] = useState(false);

  const liveRef = useRef<SimLiveState>({
    model,
    playing,
    rpm,
    crankDeg,
    explode,
    relayEnergized,
    relayVoltage,
    compressionMm,
    bumpAuto,
    dwellMs,
    sparkAge: 99,
    ignitionMode,
    ignPhase: 0,
    starterCranking,
    hiddenParts: {},
  });

  const activeMeta = useMemo(
    () => MODELS.find((m) => m.id === model) || MODELS[0],
    [model]
  );

  // Reset part isolation when switching models
  useEffect(() => {
    setHiddenParts({});
    setIsolatedPart(null);
  }, [model]);

  useEffect(() => {
    const computedHidden: Record<string, boolean> = {};
    if (isolatedPart) {
      activeMeta.parts.forEach((p) => {
        computedHidden[p.key] = p.key !== isolatedPart;
      });
    } else {
      Object.assign(computedHidden, hiddenParts);
    }
    liveRef.current.model = model;
    liveRef.current.playing = playing;
    liveRef.current.rpm = rpm;
    liveRef.current.explode = explode;
    liveRef.current.relayEnergized = relayEnergized;
    liveRef.current.relayVoltage = relayVoltage;
    liveRef.current.compressionMm = compressionMm;
    liveRef.current.bumpAuto = bumpAuto;
    liveRef.current.dwellMs = dwellMs;
    liveRef.current.ignitionMode = ignitionMode;
    liveRef.current.starterCranking = starterCranking;
    liveRef.current.hiddenParts = computedHidden;
  }, [
    model,
    playing,
    rpm,
    explode,
    relayEnergized,
    relayVoltage,
    compressionMm,
    bumpAuto,
    dwellMs,
    ignitionMode,
    starterCranking,
    hiddenParts,
    isolatedPart,
    activeMeta,
  ]);

  useEffect(() => {
    if (!playing) {
      liveRef.current.crankDeg = crankDeg;
    }
  }, [crankDeg, playing]);

  useEffect(() => {
    if (sparkTriggerCount > 0) {
      liveRef.current.sparkAge = 0;
    }
  }, [sparkTriggerCount]);

  const activeStrokeIdx = computeStrokeIndex(crankDeg);

  // Live physics & electrical engineering telemetry
  const telemetry = useMemo<LiveTelemetryItem[]>(() => {
    if (model === 'otto') {
      const thetaRad = (crankDeg * Math.PI) / 180;
      const R = 43.0;
      const L = 144.0;
      const lambda = R / L;
      const sinT = Math.sin(thetaRad);
      const cosT = Math.cos(thetaRad);
      const root = Math.sqrt(Math.max(0.01, 1 - lambda * lambda * sinT * sinT));
      const dispPms = R * (1 - cosT) + L * (1 - root);
      const omega = (2 * Math.PI * rpm) / 60;
      const pistonVel = (omega * R * (sinT + (lambda * Math.sin(2 * thetaRad)) / (2 * root))) / 1000;
      const betaDeg = (Math.asin(lambda * sinT) * 180) / Math.PI;
      const boreCm = 8.4;
      const areaCm2 = Math.PI * (boreCm / 2) * (boreCm / 2);
      const clearanceCm3 = 48.0;
      const volCm3 = clearanceCm3 + (areaCm2 * dispPms) / 10;
      const d720 = ((crankDeg % 720) + 720) % 720;
      const intakeLift = d720 >= 0 && d720 <= 190 ? Math.sin((d720 / 190) * Math.PI) * 9.4 : 0;
      const exhaustLift = d720 >= 530 && d720 <= 720 ? Math.sin(((d720 - 530) / 190) * Math.PI) * 9.1 : 0;

      return [
        { label: 'Tiempo actual', value: FOUR_STROKES[activeStrokeIdx].name, accent: 'amber' },
        { label: 'Cigüeñal / Levas (2:1)', value: `${Math.round(d720)}° / ${Math.round(d720 / 2)}°`, accent: 'sky' },
        { label: 'Régimen motor', value: `${rpm} RPM` },
        { label: 'Desplazamiento PMS', value: `${dispPms.toFixed(1)} mm` },
        { label: 'Velocidad pistón', value: `${pistonVel.toFixed(2)} m/s` },
        { label: 'Oblicuidad biela β', value: `${betaDeg.toFixed(1)}°` },
        { label: 'Alzada adm. / esc.', value: `${intakeLift.toFixed(1)} / ${exhaustLift.toFixed(1)} mm` },
        { label: 'Volumen cámara', value: `${volCm3.toFixed(1)} cm³`, accent: 'emerald' },
      ];
    }

    if (model === 'fullEngine') {
      const snap = computeFullEngineTelemetry(crankDeg, rpm);
      const shortNames = ['Adm', 'Comp', 'Expl', 'Esc'] as const;
      return [
        { label: 'Orden de encendido', value: '1 – 3 – 4 – 2', accent: 'sky' },
        {
          label: 'Cilindro activo',
          value: snap.firingCylinder
            ? `Cil. ${snap.firingCylinder} · Chispa AT`
            : `Cil. ${snap.activeCylinder} · Expansión`,
          accent: snap.firingCylinder ? 'amber' : 'emerald',
        },
        {
          label: 'Ciclo C1–C2–C3–C4',
          value: `C1:${shortNames[snap.cylStrokes[0]]} · C2:${shortNames[snap.cylStrokes[1]]} · C3:${shortNames[snap.cylStrokes[2]]} · C4:${shortNames[snap.cylStrokes[3]]}`,
        },
        {
          label: 'Cigüeñal / Levas (2:1)',
          value: `${Math.round(snap.d720)}° / ${Math.round(snap.d720 / 2)}°`,
          accent: 'sky',
        },
        { label: 'Régimen motor', value: `${rpm} RPM` },
        { label: 'Velocidad pistón C1', value: `${snap.pistonVelMs.toFixed(2)} m/s` },
        {
          label: 'Alzada adm. / esc. C1',
          value: `${snap.intakeLiftMm.toFixed(1)} / ${snap.exhaustLiftMm.toFixed(1)} mm`,
        },
        { label: 'Desplazamiento PMS C1', value: `${snap.dispPmsMm.toFixed(1)} mm` },
      ];
    }

    if (model === 'piston') {
      const deg360 = ((crankDeg % 360) + 360) % 360;
      const theta = (deg360 * Math.PI) / 180;
      const R = 43.0;
      const L = 144.0;
      const lambda = R / L;
      const sinT = Math.sin(theta);
      const cosT = Math.cos(theta);
      const root = Math.sqrt(Math.max(0.01, 1 - lambda * lambda * sinT * sinT));
      const betaDeg = (Math.asin(lambda * sinT) * 180) / Math.PI;
      const omega = (2 * Math.PI * rpm) / 60;
      const speed = (omega * R * (sinT + (lambda * Math.sin(2 * theta)) / (2 * root))) / 1000;
      const accel = (omega * omega * R * (cosT + lambda * Math.cos(2 * theta))) / 1000;
      const gLoad = accel / 9.81;

      return [
        { label: 'Radio R / Biela L', value: `43.0 / 144.0 mm` },
        { label: 'Relación λ = R/L', value: lambda.toFixed(3), accent: 'sky' },
        { label: 'Ángulo manivela θ', value: `${Math.round(deg360)}°` },
        { label: 'Ángulo biela β', value: `${betaDeg.toFixed(1)}°` },
        { label: 'Velocidad angular ω', value: `${omega.toFixed(1)} rad/s` },
        { label: 'Velocidad instantánea', value: `${speed.toFixed(2)} m/s`, accent: 'amber' },
        { label: 'Aceleración pistón', value: `${accel.toFixed(0)} m/s²` },
        { label: 'Factor de carga', value: `${gLoad.toFixed(1)} g`, accent: 'emerald' },
      ];
    }

    if (model === 'relay') {
      const rCoil = 80.0;
      const vApplied = relayEnergized ? relayVoltage : 0;
      const currentMa = (vApplied / rCoil) * 1000;
      const powerW = (vApplied * vApplied) / rCoil;
      const active = vApplied >= 8.2;

      return [
        {
          label: 'Estado armadura',
          value: active ? 'Energizado (30→87)' : 'Reposo (30→87a)',
          accent: active ? 'emerald' : 'amber',
        },
        { label: 'Tensión 86–85', value: `${vApplied.toFixed(1)} V CC`, accent: 'sky' },
        { label: 'Resistencia bobina', value: `${rCoil.toFixed(1)} Ω` },
        { label: 'Corriente de mando I', value: `${currentMa.toFixed(0)} mA` },
        { label: 'Potencia disipada', value: `${powerW.toFixed(2)} W` },
        { label: 'Umbral atracción / caída', value: '8.2 V / 3.0 V' },
        { label: 'Capacidad contacto NA', value: '30 A · 12/24 V CC' },
      ];
    }

    if (model === 'suspension') {
      const k = 38.0;
      const preloadN = 1850;
      const effComp = Math.max(-60, Math.min(80, compressionMm));
      const totalForceN = Math.max(0, preloadN + effComp * k);
      const wheelLoadKgf = totalForceN / 9.81;
      const springLenMm = 265 - effComp;

      return [
        { label: 'Recorrido vástago', value: `${effComp >= 0 ? '+' : ''}${effComp.toFixed(0)} mm`, accent: 'sky' },
        { label: 'Constante elástica k', value: `${k.toFixed(1)} N/mm` },
        { label: 'Precarga estática', value: `${preloadN} N` },
        { label: 'Fuerza axial total', value: `${totalForceN.toFixed(0)} N`, accent: 'amber' },
        { label: 'Carga rueda', value: `${wheelLoadKgf.toFixed(1)} kgf`, accent: 'emerald' },
        { label: 'Altura activa resorte', value: `${springLenMm.toFixed(0)} mm` },
      ];
    }

    if (model === 'starterMotor') {
      const engaged = starterCranking;
      return [
        {
          label: 'Estado borne 50',
          value: engaged ? 'Energizado (Arranque)' : 'Reposo (Desacoplado)',
          accent: engaged ? 'emerald' : 'amber',
        },
        { label: 'Tensión 30 / Borne C', value: engaged ? '10.8 V / 10.6 V' : '12.6 V / 0.0 V', accent: 'sky' },
        { label: 'Desplazamiento piñón', value: engaged ? '14.5 mm (Acoplado)' : '0.0 mm' },
        { label: 'Corriente motor CC', value: engaged ? '148.0 A' : '0.0 A', accent: engaged ? 'red' : undefined },
        { label: 'Corriente solenoide (50)', value: engaged ? '12.4 A (retención)' : '0.0 A' },
        { label: 'Velocidad inducido', value: engaged ? '2 850 RPM' : '0 RPM', accent: 'amber' },
        { label: 'Par en piñón / volante', value: engaged ? '11.2 Nm · ~14:1' : '0.0 Nm' },
      ];
    }

    const r1 = ignitionMode === 'dis' ? 0.65 : 0.85;
    const l1Mh = ignitionMode === 'dis' ? 2.6 : 3.2;
    const r2Kohm = ignitionMode === 'dis' ? 6.8 : 8.4;
    const ratio = 100;
    const vBat = 13.8;
    const tauMs = (l1Mh / 1000 / r1) * 1000;
    const iPeak = (vBat / r1) * (1 - Math.exp(-dwellMs / tauMs));
    const energyMj = 0.5 * (l1Mh / 1000) * iPeak * iPeak * 1000;
    const peakKv = Math.min(44, (ignitionMode === 'dis' ? 14.5 : 11.5) + iPeak * 1.9);

    return [
      {
        label: 'Arquitectura',
        value: ignitionMode === 'classic' ? 'Clásico (Distribuidor)' : 'DIS (4 Bobinas COP)',
        accent: 'emerald',
      },
      { label: 'Orden de encendido', value: '1 – 3 – 4 – 2', accent: 'sky' },
      { label: 'Tiempo Dwell ECU', value: `${dwellMs.toFixed(1)} ms`, accent: 'sky' },
      { label: 'Primario / Secundario', value: `${r1.toFixed(2)} Ω / ${r2Kohm.toFixed(1)} kΩ (${ratio}:1)` },
      { label: 'Resistor en bujía', value: '5.2 kΩ (Núcleo cobre)' },
      { label: 'Corriente pico I₁', value: `${iPeak.toFixed(2)} A`, accent: 'amber' },
      { label: 'Energía / Pulso AT', value: `${energyMj.toFixed(1)} mJ · ${peakKv.toFixed(1)} kV`, accent: 'red' },
    ];
  }, [
    model,
    crankDeg,
    rpm,
    activeStrokeIdx,
    relayEnergized,
    relayVoltage,
    compressionMm,
    dwellMs,
    ignitionMode,
    starterCranking,
  ]);

  useEffect(() => {
    if (!open) return;
    const container = mountRef.current;
    if (!container) return;

    setWebglError('');
    setContextLost(false);

    let isSoftwareGl = false;
    let renderer: THREE.WebGLRenderer | null = null;
    try {
      const probeCanvas = document.createElement('canvas');
      const gl =
        (probeCanvas.getContext('webgl2') as WebGL2RenderingContext | null) ||
        (probeCanvas.getContext('webgl') as WebGLRenderingContext | null);
      if (!gl) {
        setWebglError('WebGL no está disponible en este navegador.');
        return;
      }
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
      const gpu = String(gl.getParameter(param) || '');
      isSoftwareGl = /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      gl.getExtension('WEBGL_lose_context')?.loseContext();

      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglError('No se pudo inicializar el contexto gráfico 3D.');
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.1;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const w = container.clientWidth || 760;
    const h = container.clientHeight || 480;
    renderer.setSize(w, h);
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const handleLost = (ev: Event) => {
      ev.preventDefault();
      setContextLost(true);
    };
    const handleRestored = () => {
      setContextLost(false);
    };
    renderer.domElement.addEventListener('webglcontextlost', handleLost);
    renderer.domElement.addEventListener('webglcontextrestored', handleRestored);

    const scene = new THREE.Scene();
    const bgHex = isLight ? 0xeef2f6 : 0x0b111a;
    scene.background = new THREE.Color(bgHex);
    scene.fog = new THREE.Fog(bgHex, 12, 26);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTarget = pmrem.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envTarget.texture;
    pmrem.dispose();

    const camera = new THREE.PerspectiveCamera(40, w / h, 0.1, 100);
    camera.position.set(2.4, 1.5, 5.4);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.minDistance = 2.4;
    controls.maxDistance = 12;
    controls.target.set(0, 0.2, 0);

    // Studio Lighting Rig
    const hemi = new THREE.HemisphereLight(0xe0f2fe, 0x334155, 0.72);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xfff4e6, 1.45);
    keyLight.position.set(5, 7, 6);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.near = 1;
    keyLight.shadow.camera.far = 20;
    keyLight.shadow.camera.left = -4;
    keyLight.shadow.camera.right = 4;
    keyLight.shadow.camera.top = 4;
    keyLight.shadow.camera.bottom = -4;
    keyLight.shadow.bias = -0.0005;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x7dd3fc, 0.75);
    rimLight.position.set(-5, 3.5, -4);
    scene.add(rimLight);

    const groundMat = new THREE.MeshStandardMaterial({
      color: isLight ? 0xdbe2ea : 0x111a26,
      roughness: 0.85,
      metalness: 0.05,
    });
    const ground = new THREE.Mesh(new THREE.CircleGeometry(5.6, 48), groundMat);
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = -1.95;
    ground.receiveShadow = !isSoftwareGl;
    scene.add(ground);

    // Calibrated PBR Materials
    const matCastIron = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.62, metalness: 0.45 });
    const matAluminum = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.28, metalness: 0.85 });
    const matPistonAlloy = new THREE.MeshStandardMaterial({ color: 0xeab308, roughness: 0.34, metalness: 0.65 });
    const matChrome = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.14, metalness: 0.94 });
    const matSteelDark = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.45, metalness: 0.75 });
    const matCrankPurple = new THREE.MeshStandardMaterial({ color: 0x7c3aed, roughness: 0.35, metalness: 0.65 });
    const matCopper = new THREE.MeshStandardMaterial({ color: 0xc26a36, roughness: 0.24, metalness: 0.92 });
    const matBrass = new THREE.MeshStandardMaterial({ color: 0xd4a72c, roughness: 0.25, metalness: 0.88 });
    const matCoolant = new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.35, metalness: 0.1 });
    const matIntakeBlue = new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.32, metalness: 0.45 });
    const matExhaustRed = new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.32, metalness: 0.45 });
    const matCeramic = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.22, metalness: 0.02 });
    const matRedPaint = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.35, metalness: 0.25 });
    const matBlueCoil = new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.36, metalness: 0.25 });
    const matGlassCase = new THREE.MeshStandardMaterial({
      color: 0x94a3b8,
      transparent: true,
      opacity: isSoftwareGl ? 0.32 : 0.24,
      depthWrite: false,
      roughness: 0.15,
      metalness: 0.1,
    });
    const matGasVolume = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.48,
      depthWrite: false,
      roughness: 0.3,
      metalness: 0.0,
      emissive: 0x0ea5e9,
      emissiveIntensity: 0.25,
    });
    const matSpark = new THREE.MeshBasicMaterial({ color: 0xfef08a });
    const matResistorTeal = new THREE.MeshStandardMaterial({ color: 0x0f766e, roughness: 0.42, metalness: 0.15 });
    const matFluidBlue = new THREE.MeshStandardMaterial({
      color: 0x2563eb,
      transparent: true,
      opacity: 0.72,
      roughness: 0.15,
      metalness: 0.05,
    });
    const matTireGhost = new THREE.MeshStandardMaterial({
      color: 0x64748b,
      transparent: true,
      opacity: 0.18,
      depthWrite: false,
      roughness: 0.75,
    });
    const matRelayBlack = new THREE.MeshStandardMaterial({
      color: 0x0f172a,
      roughness: 0.65,
      metalness: 0.12,
      side: THREE.DoubleSide,
    });

    // Helper: Detailed Cutaway Spark Plug (Casquillo, 5-rib ceramic barrier, hex, thread, resistor, copper core, ground electrode)
    const buildDetailedSparkPlug = () => {
      const g = new THREE.Group();
      // 1. Casquillo de conexión (terminal stud)
      const studLower = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.09, 16), matChrome);
      studLower.position.y = 0.62;
      const studNeck = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.036, 0.04, 16), matChrome);
      studNeck.position.y = 0.675;
      const studHead = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.044, 0.055, 16), matChrome);
      studHead.position.y = 0.715;
      g.add(studLower, studNeck, studHead);

      // 2. Aislante cerámico + 5 costillas (barrera corriente de escape)
      const ceramicCore = new THREE.Mesh(
        new THREE.CylinderGeometry(0.072, 0.078, 0.44, 22, 1, false, 0, Math.PI * 1.48),
        matCeramic
      );
      ceramicCore.material.side = THREE.DoubleSide;
      ceramicCore.position.y = 0.36;
      ceramicCore.rotation.y = Math.PI * 0.62;
      g.add(ceramicCore);
      for (let r = 0; r < 5; r += 1) {
        const rib = new THREE.Mesh(new THREE.TorusGeometry(0.076, 0.015, 8, 22), matCeramic);
        rib.rotation.x = Math.PI / 2;
        rib.position.y = 0.54 - r * 0.052;
        g.add(rib);
      }

      // 3. Cuerpo metálico hexagonal + relleno polvos + rosca en corte
      const hexNut = new THREE.Mesh(new THREE.CylinderGeometry(0.125, 0.125, 0.14, 6), matChrome);
      hexNut.position.y = 0.08;
      const gasketSeat = new THREE.Mesh(new THREE.CylinderGeometry(0.135, 0.135, 0.04, 20), matSteelDark);
      gasketSeat.position.y = -0.01;
      const shellCut = new THREE.Mesh(
        new THREE.CylinderGeometry(0.092, 0.092, 0.38, 22, 1, false, 0, Math.PI * 1.42),
        matCastIron
      );
      shellCut.material.side = THREE.DoubleSide;
      shellCut.position.y = -0.22;
      shellCut.rotation.y = Math.PI * 0.65;
      g.add(hexNut, gasketSeat, shellCut);
      for (let th = 0; th < 7; th += 1) {
        const threadRing = new THREE.Mesh(
          new THREE.TorusGeometry(0.093, 0.009, 6, 20, Math.PI * 1.42),
          matChrome
        );
        threadRing.rotation.x = Math.PI / 2;
        threadRing.rotation.z = -Math.PI * 0.65;
        threadRing.position.y = -0.08 - th * 0.044;
        g.add(threadRing);
      }

      // 4. Interior en corte: resistor cerámico (3-7.5 kΩ) + núcleo de cobre + electrodo central
      const resistorRod = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.24, 14), matResistorTeal);
      resistorRod.position.y = 0.04;
      const copperCore = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.016, 0.26, 14), matCopper);
      copperCore.position.y = -0.21;
      const centerElectrode = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.013, 0.12, 12), matChrome);
      centerElectrode.position.y = -0.39;
      g.add(resistorRod, copperCore, centerElectrode);

      // 5. Electrodo de masa en J + chispa
      const groundCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-0.072, -0.4, 0),
        new THREE.Vector3(-0.072, -0.495, 0),
        new THREE.Vector3(-0.02, -0.505, 0),
        new THREE.Vector3(0.012, -0.495, 0),
      ]);
      const groundElectrode = new THREE.Mesh(new THREE.TubeGeometry(groundCurve, 14, 0.012, 8, false), matChrome);
      const sparkFlash = new THREE.Mesh(new THREE.SphereGeometry(0.095, 14, 14), matSpark);
      sparkFlash.position.set(0, -0.465, 0);
      sparkFlash.visible = false;
      g.add(groundElectrode, sparkFlash);

      return { group: g, sparkFlash };
    };

    const assemblyRoot = new THREE.Group();
    scene.add(assemblyRoot);

    // =========================================================================
    // 1. MOTOR OTTO 4T CUTAWAY DOHC (Matching reference section + Cults3D)
    // =========================================================================
    const ottoGroup = new THREE.Group();
    const ottoPartGroups: Record<string, THREE.Object3D> = {};

    // A. Cylinder Block + Open Cutaway Liner + Coolant Jackets
    const ottoBlockGroup = new THREE.Group();
    const cylinderLiner = new THREE.Mesh(
      new THREE.CylinderGeometry(0.66, 0.66, 1.55, 32, 1, true, Math.PI * 0.25, Math.PI * 1.5),
      matCastIron
    );
    cylinderLiner.material.side = THREE.DoubleSide;
    cylinderLiner.position.y = 0.02;
    ottoBlockGroup.add(cylinderLiner);

    const blockWallL = new THREE.Mesh(new THREE.BoxGeometry(0.24, 1.55, 1.15), matAluminum);
    blockWallL.position.set(-0.84, 0.02, -0.14);
    const blockWallR = blockWallL.clone();
    blockWallR.position.x = 0.84;
    const coolantL = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.18, 0.55), matCoolant);
    coolantL.position.set(-0.79, 0.02, 0.16);
    const coolantR = coolantL.clone();
    coolantR.position.x = 0.79;
    const crankcaseSkirtL = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.75, 1.1), matCastIron);
    crankcaseSkirtL.position.set(-0.88, -1.05, -0.14);
    const crankcaseSkirtR = crankcaseSkirtL.clone();
    crankcaseSkirtR.position.x = 0.88;
    ottoBlockGroup.add(blockWallL, blockWallR, coolantL, coolantR, crankcaseSkirtL, crankcaseSkirtR);
    ottoGroup.add(ottoBlockGroup);
    ottoPartGroups.block = ottoBlockGroup;

    // B. DOHC Cutaway Cylinder Head + Ports + Head Coolant Channels
    const ottoHeadGroup = new THREE.Group();
    const headBase = new THREE.Mesh(new THREE.BoxGeometry(1.96, 0.22, 1.16), matAluminum);
    headBase.position.set(0, 0.92, -0.16);
    const headSideL = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.86, 1.05), matAluminum);
    headSideL.position.set(-0.76, 1.38, -0.16);
    const headSideR = headSideL.clone();
    headSideR.position.x = 0.76;
    const headCoolantL = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.36, 0.44), matCoolant);
    headCoolantL.position.set(-0.56, 1.24, 0.12);
    const headCoolantR = headCoolantL.clone();
    headCoolantR.position.x = 0.56;
    const intakePort = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.65, 18, 1, true), matIntakeBlue);
    intakePort.material.side = THREE.DoubleSide;
    intakePort.rotation.z = Math.PI / 2 - 0.18;
    intakePort.position.set(0.66, 1.15, 0);
    const exhaustPort = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.65, 18, 1, true), matExhaustRed);
    exhaustPort.material.side = THREE.DoubleSide;
    exhaustPort.rotation.z = -Math.PI / 2 + 0.18;
    exhaustPort.position.set(-0.66, 1.15, 0);
    ottoHeadGroup.add(headBase, headSideL, headSideR, headCoolantL, headCoolantR, intakePort, exhaustPort);
    ottoGroup.add(ottoHeadGroup);
    ottoPartGroups.head = ottoHeadGroup;

    // C. Dual Overhead Camshafts (DOHC 2:1)
    const ottoCamRoot = new THREE.Group();
    const camLobeGeo = createCamLobeGeometry(0.16);

    const exCamPivot = new THREE.Group();
    exCamPivot.position.set(-0.56, 1.72, 0);
    const exCamCore = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.44, 16), matExhaustRed);
    exCamCore.rotation.x = Math.PI / 2;
    const exCamLobe = new THREE.Mesh(camLobeGeo, matExhaustRed);
    exCamPivot.add(exCamCore, exCamLobe);

    const inCamPivot = new THREE.Group();
    inCamPivot.position.set(0.56, 1.72, 0);
    const inCamCore = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.44, 16), matIntakeBlue);
    inCamCore.rotation.x = Math.PI / 2;
    const inCamLobe = new THREE.Mesh(camLobeGeo, matIntakeBlue);
    inCamPivot.add(inCamCore, inCamLobe);

    ottoCamRoot.add(exCamPivot, inCamPivot);
    ottoGroup.add(ottoCamRoot);
    ottoPartGroups.camshafts = ottoCamRoot;

    // D. Angled Intake (Blue, Right) & Exhaust (Red, Left) Valves + Tappets + Springs
    const ottoValvesRoot = new THREE.Group();
    const valveTilt = 0.36; // ~21 deg inclined toward combustion center

    const exValveMount = new THREE.Group();
    exValveMount.position.set(-0.37, 1.24, 0);
    exValveMount.rotation.z = valveTilt;
    const exValveSlider = new THREE.Group();
    const exTappet = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.16, 18), matExhaustRed);
    exTappet.position.y = 0.31;
    const exStem = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.62, 14), matExhaustRed);
    exStem.position.y = -0.02;
    const exHead = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.12, 0.055, 20), matExhaustRed);
    exHead.position.y = -0.34;
    const exSpring = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.24, 14, 1, true), matChrome);
    exSpring.material.side = THREE.DoubleSide;
    exSpring.position.y = 0.14;
    exValveSlider.add(exTappet, exStem, exHead, exSpring);
    exValveMount.add(exValveSlider);

    const inValveMount = new THREE.Group();
    inValveMount.position.set(0.37, 1.24, 0);
    inValveMount.rotation.z = -valveTilt;
    const inValveSlider = new THREE.Group();
    const inTappet = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.16, 18), matIntakeBlue);
    inTappet.position.y = 0.31;
    const inStem = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.62, 14), matIntakeBlue);
    inStem.position.y = -0.02;
    const inHead = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.12, 0.055, 20), matIntakeBlue);
    inHead.position.y = -0.34;
    const inSpring = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.24, 14, 1, true), matChrome);
    inSpring.material.side = THREE.DoubleSide;
    inSpring.position.y = 0.14;
    inValveSlider.add(inTappet, inStem, inHead, inSpring);
    inValveMount.add(inValveSlider);

    ottoValvesRoot.add(exValveMount, inValveMount);
    ottoGroup.add(ottoValvesRoot);
    ottoPartGroups.valves = ottoValvesRoot;

    // E. Central Detailed Cutaway Spark Plug + Spark Burst
    const ottoPlugBuilt = buildDetailedSparkPlug();
    const ottoPlugGroup = ottoPlugBuilt.group;
    ottoPlugGroup.scale.setScalar(0.86);
    ottoPlugGroup.position.set(0, 1.32, 0);
    const ottoSparkFlash = ottoPlugBuilt.sparkFlash;
    ottoGroup.add(ottoPlugGroup);
    ottoPartGroups.sparkPlug = ottoPlugGroup;

    // F. Dynamic Gas / Combustion Chamber Volume
    const ottoGasGroup = new THREE.Group();
    const ottoGasMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.56, 1, 24), matGasVolume);
    ottoGasGroup.add(ottoGasMesh);
    ottoGroup.add(ottoGasGroup);
    ottoPartGroups.gas = ottoGasGroup;

    // G. Piston + 3 Rings + Wrist Pin
    const ottoPistonGroup = new THREE.Group();
    const pistonSkirt = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.56, 0.54, 28), matPistonAlloy);
    ottoPistonGroup.add(pistonSkirt);
    for (let r = 0; r < 3; r += 1) {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.57, 0.018, 8, 28), r < 2 ? matChrome : matSteelDark);
      ring.rotation.x = Math.PI / 2;
      ring.position.y = 0.18 - r * 0.08;
      ottoPistonGroup.add(ring);
    }
    const ottoWristPin = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.94, 18), matChrome);
    ottoWristPin.rotation.z = Math.PI / 2;
    ottoWristPin.position.y = -0.05;
    ottoPistonGroup.add(ottoWristPin);
    ottoGroup.add(ottoPistonGroup);
    ottoPartGroups.piston = ottoPistonGroup;

    // H. Articulated Connecting Rod (Length L = 1.06 between small-end & big-end centers)
    const OTTO_R = 0.34;
    const OTTO_L = 1.06;
    const OTTO_CRANK_Y = -1.1;

    const ottoRodGroup = new THREE.Group();
    const ottoRodShank = new THREE.Mesh(new THREE.BoxGeometry(0.13, OTTO_L - 0.16, 0.11), matBrass);
    const ottoRodBigEnd = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.2, 22), matBrass);
    ottoRodBigEnd.rotation.x = Math.PI / 2;
    ottoRodBigEnd.position.y = -OTTO_L / 2;
    const ottoRodSmallEnd = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.18, 18), matChrome);
    ottoRodSmallEnd.rotation.z = Math.PI / 2;
    ottoRodSmallEnd.position.y = OTTO_L / 2;
    ottoRodGroup.add(ottoRodShank, ottoRodBigEnd, ottoRodSmallEnd);
    ottoGroup.add(ottoRodGroup);
    ottoPartGroups.rod = ottoRodGroup;

    // I. Crankshaft + Counterweights + Flywheel
    const ottoCrankRoot = new THREE.Group();
    ottoCrankRoot.position.y = OTTO_CRANK_Y;
    const ottoCrankRotor = new THREE.Group();
    const mainJournal = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 1.55, 22), matCrankPurple);
    mainJournal.rotation.x = Math.PI / 2;
    const counterweightF = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.28, 0.14, 22), matCrankPurple);
    counterweightF.rotation.x = Math.PI / 2;
    counterweightF.position.set(0, -0.08, 0.26);
    const counterweightB = counterweightF.clone();
    counterweightB.position.z = -0.26;
    const crankPin = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.42, 18), matChrome);
    crankPin.rotation.x = Math.PI / 2;
    crankPin.position.set(0, OTTO_R, 0);
    const flywheel = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.68, 0.16, 32), matSteelDark);
    flywheel.rotation.x = Math.PI / 2;
    flywheel.position.z = -0.66;
    ottoCrankRotor.add(mainJournal, counterweightF, counterweightB, crankPin, flywheel);
    ottoCrankRoot.add(ottoCrankRotor);
    ottoGroup.add(ottoCrankRoot);
    ottoPartGroups.crank = ottoCrankRoot;

    assemblyRoot.add(ottoGroup);

    // =========================================================================
    // 2. PISTON-CONROD-CRANK DETAIL ASSEMBLY (Corona, 3 segmentos, bulón, H-beam, tapa, pernos, cojinetes)
    // =========================================================================
    const pistonAsmGroup = new THREE.Group();
    const pistonPartGroups: Record<string, THREE.Object3D> = {};

    const PD_R = 0.36;
    const PD_L = 1.24;
    const PD_CRANK_Y = -1.02;

    const pDetailCrankRoot = new THREE.Group();
    pDetailCrankRoot.position.y = PD_CRANK_Y;
    const pDetailCrankRotor = new THREE.Group();
    const pdMainShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 1.72, 24), matChrome);
    pdMainShaft.rotation.x = Math.PI / 2;
    const pdWebL = new THREE.Mesh(new THREE.CylinderGeometry(0.52, 0.3, 0.14, 24), matSteelDark);
    pdWebL.rotation.x = Math.PI / 2;
    pdWebL.position.set(0, -0.06, -0.3);
    const pdWebR = pdWebL.clone();
    pdWebR.position.z = 0.3;
    const pdJournal = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.56, 20), matBrass);
    pdJournal.rotation.x = Math.PI / 2;
    pdJournal.position.y = PD_R;
    pDetailCrankRotor.add(pdMainShaft, pdWebL, pdWebR, pdJournal);
    pDetailCrankRoot.add(pDetailCrankRotor);
    pistonAsmGroup.add(pDetailCrankRoot);
    pistonPartGroups.crank = pDetailCrankRoot;

    // Connecting rod with H-beam shank, small-end bronze bush, big-end arch + cap + 2 hex bolts + 2 bronze half bearings
    const pdRodGroup = new THREE.Group();
    const pdRodCenterWeb = new THREE.Mesh(new THREE.BoxGeometry(0.09, PD_L - 0.32, 0.05), matCastIron);
    const pdRodFlangeL = new THREE.Mesh(new THREE.BoxGeometry(0.04, PD_L - 0.32, 0.14), matAluminum);
    pdRodFlangeL.position.x = -0.06;
    const pdRodFlangeR = pdRodFlangeL.clone();
    pdRodFlangeR.position.x = 0.06;

    const pdSmallEndOuter = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.22, 22), matAluminum);
    pdSmallEndOuter.rotation.x = Math.PI / 2;
    pdSmallEndOuter.position.y = PD_L / 2;
    const pdSmallEndBush = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.105, 0.23, 18), matBrass);
    pdSmallEndBush.rotation.x = Math.PI / 2;
    pdSmallEndBush.position.y = PD_L / 2;

    // Big-end upper housing (Cabeza de biela) + upper bearing shell
    const pdBigUpper = new THREE.Mesh(
      new THREE.CylinderGeometry(0.24, 0.24, 0.22, 24, 1, false, -Math.PI / 2, Math.PI),
      matAluminum
    );
    pdBigUpper.rotation.x = Math.PI / 2;
    pdBigUpper.position.y = -PD_L / 2;
    const pdBearingTop = new THREE.Mesh(
      new THREE.CylinderGeometry(0.155, 0.155, 0.235, 22, 1, false, -Math.PI / 2, Math.PI),
      matBrass
    );
    pdBearingTop.rotation.x = Math.PI / 2;
    pdBearingTop.position.y = -PD_L / 2;

    // Big-end removable cap (Tapa de biela) + lower bearing shell + 2 hex bolts
    const pdRodCapGroup = new THREE.Group();
    pdRodCapGroup.position.y = -PD_L / 2;
    const pdBigLower = new THREE.Mesh(
      new THREE.CylinderGeometry(0.24, 0.24, 0.22, 24, 1, false, Math.PI / 2, Math.PI),
      matCastIron
    );
    pdBigLower.rotation.x = Math.PI / 2;
    const pdBearingBot = new THREE.Mesh(
      new THREE.CylinderGeometry(0.155, 0.155, 0.235, 22, 1, false, Math.PI / 2, Math.PI),
      matBrass
    );
    pdBearingBot.rotation.x = Math.PI / 2;
    const pdBoltLugL = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.2, 0.2), matCastIron);
    pdBoltLugL.position.set(-0.24, 0, 0);
    const pdBoltLugR = pdBoltLugL.clone();
    pdBoltLugR.position.x = 0.24;
    const pdBoltL = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.28, 6), matChrome);
    pdBoltL.position.set(-0.24, -0.02, 0);
    const pdBoltR = pdBoltL.clone();
    pdBoltR.position.x = 0.24;
    pdRodCapGroup.add(pdBigLower, pdBearingBot, pdBoltLugL, pdBoltLugR, pdBoltL, pdBoltR);

    pdRodGroup.add(
      pdRodCenterWeb,
      pdRodFlangeL,
      pdRodFlangeR,
      pdSmallEndOuter,
      pdSmallEndBush,
      pdBigUpper,
      pdBearingTop,
      pdRodCapGroup
    );
    pistonAsmGroup.add(pdRodGroup);
    pistonPartGroups.rod = pdRodGroup;

    // Sculpted Lathe Piston Crown + Ring Grooves + 2 Compression Rings + 1 Gold Oil Ring + Skirt Bosses
    const pdCrownGroup = new THREE.Group();
    const pistonProfile: THREE.Vector2[] = [
      new THREE.Vector2(0.001, 0.36),
      new THREE.Vector2(0.58, 0.345),
      new THREE.Vector2(0.66, 0.32),
      new THREE.Vector2(0.66, 0.24),
      new THREE.Vector2(0.615, 0.24),
      new THREE.Vector2(0.615, 0.205),
      new THREE.Vector2(0.66, 0.205),
      new THREE.Vector2(0.66, 0.155),
      new THREE.Vector2(0.615, 0.155),
      new THREE.Vector2(0.615, 0.12),
      new THREE.Vector2(0.66, 0.12),
      new THREE.Vector2(0.66, 0.07),
      new THREE.Vector2(0.615, 0.07),
      new THREE.Vector2(0.615, 0.035),
      new THREE.Vector2(0.66, 0.035),
      new THREE.Vector2(0.66, -0.34),
      new THREE.Vector2(0.57, -0.34),
      new THREE.Vector2(0.57, 0.16),
      new THREE.Vector2(0.001, 0.16),
    ];
    const pdPistonBody = new THREE.Mesh(new THREE.LatheGeometry(pistonProfile, 36), matAluminum);
    pdCrownGroup.add(pdPistonBody);
    const ringHeights = [0.222, 0.137, 0.052];
    ringHeights.forEach((ry, idx) => {
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(0.665, 0.017, 10, 36),
        idx < 2 ? matChrome : matBrass
      );
      ring.rotation.x = Math.PI / 2;
      ring.position.y = ry;
      pdCrownGroup.add(ring);
    });
    const bossL = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.22, 20), matCastIron);
    bossL.rotation.x = Math.PI / 2;
    bossL.position.set(-0.46, -0.1, 0);
    const bossR = bossL.clone();
    bossR.position.x = 0.46;
    pdCrownGroup.add(bossL, bossR);
    pistonAsmGroup.add(pdCrownGroup);
    pistonPartGroups.crown = pdCrownGroup;

    // Hollow floating wrist pin (Bulón del pistón)
    const pdPinGroup = new THREE.Group();
    const pdPinOuter = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 1.14, 22, 1, true), matChrome);
    pdPinOuter.material.side = THREE.DoubleSide;
    pdPinOuter.rotation.z = Math.PI / 2;
    const pdPinInner = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 1.15, 16), matSteelDark);
    pdPinInner.rotation.z = Math.PI / 2;
    pdPinGroup.add(pdPinOuter, pdPinInner);
    pistonAsmGroup.add(pdPinGroup);
    pistonPartGroups.pin = pdPinGroup;

    assemblyRoot.add(pistonAsmGroup);

    // =========================================================================
    // 3. AUTOMOTIVE RELAY 5-PIN CUTAWAY (Carcasa negra, Yugo L, Aislantes, Bobina, Resorte, Correa trenzada, 87a/87)
    // =========================================================================
    const relayGroup = new THREE.Group();
    const relayPartGroups: Record<string, THREE.Object3D> = {};

    // A. Open Cutaway Black Housing + White Bobbin Insulators
    const relayCaseGroup = new THREE.Group();
    const relayBase = new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.2, 1.78), matRelayBlack);
    relayBase.position.y = -0.82;
    const relayBackWall = new THREE.Mesh(new THREE.BoxGeometry(1.78, 1.68, 0.12), matRelayBlack);
    relayBackWall.position.set(0, 0.02, -0.83);
    const relayLeftWall = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.68, 1.78), matRelayBlack);
    relayLeftWall.position.set(-0.83, 0.02, 0);
    const relayTopRim = new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.12, 0.42), matRelayBlack);
    relayTopRim.position.set(0, 0.8, -0.68);
    const insulatorTop = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.07, 0.95), matCeramic);
    insulatorTop.position.set(-0.08, 0.29, 0);
    const insulatorBot = insulatorTop.clone();
    insulatorBot.position.y = -0.6;
    relayCaseGroup.add(relayBase, relayBackWall, relayLeftWall, relayTopRim, insulatorTop, insulatorBot);
    relayGroup.add(relayCaseGroup);
    relayPartGroups.case = relayCaseGroup;

    // B. L-Shaped Magnetic Yoke
    const relayYokeGroup = new THREE.Group();
    const yokeVert = new THREE.Mesh(new THREE.BoxGeometry(0.09, 1.24, 0.74), matAluminum);
    yokeVert.position.set(-0.56, -0.04, 0);
    const yokeHoriz = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.09, 0.74), matAluminum);
    yokeHoriz.position.set(-0.18, -0.66, 0);
    relayYokeGroup.add(yokeVert, yokeHoriz);
    relayGroup.add(relayYokeGroup);
    relayPartGroups.yoke = relayYokeGroup;

    // C. 5 ISO Brass Pins
    const relayPinsGroup = new THREE.Group();
    const pinPositions: [number, number][] = [
      [0, -0.52],
      [-0.52, 0],
      [0.52, 0],
      [0, 0.52],
      [0, 0.05],
    ];
    pinPositions.forEach(([px, pz]) => {
      const blade = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.44, 0.06), matBrass);
      blade.position.set(px, -1.12, pz);
      relayPinsGroup.add(blade);
    });
    relayGroup.add(relayPinsGroup);
    relayPartGroups.pins = relayPinsGroup;

    // D. Wound Copper Coil & Iron Core
    const relayCoilGroup = new THREE.Group();
    const relayCoilBody = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.82, 28), matCopper);
    relayCoilBody.position.set(-0.08, -0.15, 0);
    const relayCore = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 1.02, 20), matChrome);
    relayCore.position.set(-0.08, -0.1, 0);
    relayCoilGroup.add(relayCoilBody, relayCore);
    relayGroup.add(relayCoilGroup);
    relayPartGroups.coil = relayCoilGroup;

    // E. Pivoted Armature + Left Helical Return Spring + Copper Braided Strap
    const relayArmatureGroup = new THREE.Group();
    const relayArmaturePivot = new THREE.Group();
    relayArmaturePivot.position.set(-0.52, 0.56, 0);
    const armaturePlate = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.08, 0.66), matChrome);
    armaturePlate.position.set(0.52, 0, 0);
    const movingContactTip = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.1, 16), matBrass);
    movingContactTip.position.set(1.04, 0, 0);
    // Curved braided copper strap (correa trenzada) arching over armature
    const braidCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.05, -0.78, 0.2),
      new THREE.Vector3(-0.14, -0.18, 0.2),
      new THREE.Vector3(0.08, 0.14, 0.14),
      new THREE.Vector3(0.56, 0.16, 0.06),
      new THREE.Vector3(1.02, 0.04, 0),
    ]);
    const braidStrap = new THREE.Mesh(new THREE.TubeGeometry(braidCurve, 30, 0.042, 8, false), matCopper);
    relayArmaturePivot.add(armaturePlate, movingContactTip, braidStrap);

    // Left Helical Return Spring
    const retSpringGeo = new THREE.TubeGeometry(createHelixCurve(0.55, 8, 0.075), 60, 0.016, 6, false);
    const retSpringMesh = new THREE.Mesh(retSpringGeo, matChrome);
    retSpringMesh.position.set(-0.68, 0.24, 0);

    relayArmatureGroup.add(relayArmaturePivot, retSpringMesh);
    relayGroup.add(relayArmatureGroup);
    relayPartGroups.armature = relayArmatureGroup;

    // F. Fixed Contacts: Upper NC (87a) & Lower NA (87)
    const relayContactsGroup = new THREE.Group();
    const fixed87aPost = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.12, 0.42), matBrass);
    fixed87aPost.position.set(0.54, 0.68, 0);
    const fixed87aButton = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.07, 14), matChrome);
    fixed87aButton.position.set(0.52, 0.62, 0);

    const fixed87Post = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.92, 0.36), matBrass);
    fixed87Post.position.set(0.54, -0.16, 0);
    const fixed87Button = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.07, 14), matChrome);
    fixed87Button.position.set(0.52, 0.34, 0);

    relayContactsGroup.add(fixed87aPost, fixed87aButton, fixed87Post, fixed87Button);
    relayGroup.add(relayContactsGroup);
    relayPartGroups.contacts = relayContactsGroup;

    assemblyRoot.add(relayGroup);

    // =========================================================================
    // 4. MCPHERSON SUSPENSION ASSEMBLY (Cutaway Strut + Blue Fluid, Knuckle, Lower Arm, Sway Bar, Disc/Tire)
    // =========================================================================
    const suspGroup = new THREE.Group();
    const suspPartGroups: Record<string, THREE.Object3D> = {};

    const topMountGroup = new THREE.Group();
    const topMount = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.48, 0.16, 28), matSteelDark);
    topMount.position.set(0.15, 1.38, 0);
    topMountGroup.add(topMount);
    for (let s = 0; s < 3; s += 1) {
      const a = (s / 3) * Math.PI * 2;
      const stud = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.18, 10), matChrome);
      stud.position.set(0.15 + Math.cos(a) * 0.34, 1.5, Math.sin(a) * 0.34);
      topMountGroup.add(stud);
    }
    suspGroup.add(topMountGroup);
    suspPartGroups.topMount = topMountGroup;

    // Damper Cutaway + Blue Hydraulic Fluid + Moving Inner Piston + Steering Knuckle (Manga) + Boot
    const damperGroup = new THREE.Group();
    const damperUpperMount = new THREE.Group();
    const damperRod = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 1.35, 20), matChrome);
    damperRod.position.set(0.15, 0.62, 0);
    const damperPistonValve = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.14, 22), matSteelDark);
    damperPistonValve.position.set(0.15, -0.06, 0);
    damperUpperMount.add(damperRod, damperPistonValve);

    const damperLowerBody = new THREE.Group();
    const strutTubeCut = new THREE.Mesh(
      new THREE.CylinderGeometry(0.21, 0.21, 1.18, 26, 1, false, Math.PI * 0.35, Math.PI * 1.35),
      matCastIron
    );
    strutTubeCut.material.side = THREE.DoubleSide;
    strutTubeCut.position.set(0.15, -0.42, 0);
    const fluidColumn = new THREE.Mesh(new THREE.CylinderGeometry(0.175, 0.175, 0.84, 20), matFluidBlue);
    fluidColumn.position.set(0.15, -0.54, 0);
    const lowerPerch = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.24, 0.14, 28), matAluminum);
    lowerPerch.position.set(0.15, 0.02, 0);
    const knuckleArm = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.72, 0.38), matCastIron);
    knuckleArm.position.set(-0.22, -0.78, 0);
    const cvBoot = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.19, 0.36, 18), matSteelDark);
    cvBoot.rotation.z = Math.PI / 2;
    cvBoot.position.set(0.24, -0.82, -0.24);
    damperLowerBody.add(strutTubeCut, fluidColumn, lowerPerch, knuckleArm, cvBoot);

    damperGroup.add(damperUpperMount, damperLowerBody);
    suspGroup.add(damperGroup);
    suspPartGroups.damper = damperGroup;

    // Helical Coil Spring
    let springGeo = new THREE.TubeGeometry(createHelixCurve(1.15, 6.5, 0.46), 68, 0.062, 10, false);
    const springMesh = new THREE.Mesh(springGeo, matBlueCoil);
    springMesh.position.set(0.15, 0.68, 0);
    suspGroup.add(springMesh);
    suspPartGroups.spring = springMesh;

    // Lower Control Arm (Brazo inferior) + Sway Bar & Link (Barra y enlace estabilizadora)
    const lowerArmGroup = new THREE.Group();
    const lowerArmPivot = new THREE.Group();
    lowerArmPivot.position.set(1.15, -1.24, 0);
    const armMainBeam = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.11, 0.26), matAluminum);
    armMainBeam.position.set(-0.74, 0, 0);
    const ballJointPin = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 0.24, 14), matChrome);
    ballJointPin.position.set(-1.38, 0.08, 0);
    const swayLink = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.56, 12), matRedPaint);
    swayLink.position.set(-0.56, 0.28, 0.22);
    lowerArmPivot.add(armMainBeam, ballJointPin, swayLink);

    const swayBar = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 1.35, 16), matSteelDark);
    swayBar.rotation.z = Math.PI / 2;
    swayBar.position.set(0.95, -0.96, 0.22);
    lowerArmGroup.add(lowerArmPivot, swayBar);
    suspGroup.add(lowerArmGroup);
    suspPartGroups.lowerArm = lowerArmGroup;

    // Ventilated Disc + Red Caliper + Tire Silhouette & Contact Pad
    const brakeGroup = new THREE.Group();
    const brakeDisc = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.7, 0.14, 32), matChrome);
    brakeDisc.rotation.z = Math.PI / 2;
    brakeDisc.position.set(-0.58, -0.82, 0);
    const hubCap = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.26, 20), matSteelDark);
    hubCap.rotation.z = Math.PI / 2;
    hubCap.position.set(-0.62, -0.82, 0);
    const caliper = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.44, 0.34), matRedPaint);
    caliper.position.set(-0.58, -0.4, 0.46);
    const tireGhost = new THREE.Mesh(new THREE.TorusGeometry(0.92, 0.24, 14, 36), matTireGhost);
    tireGhost.rotation.y = Math.PI / 2;
    tireGhost.position.set(-0.82, -0.82, 0);
    const contactPad = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.04, 0.72), matRedPaint);
    contactPad.position.set(-0.82, -1.93, 0);
    brakeGroup.add(brakeDisc, hubCap, caliper, tireGhost, contactPad);
    suspGroup.add(brakeGroup);
    suspPartGroups.brake = brakeGroup;

    assemblyRoot.add(suspGroup);

    // =========================================================================
    // 5. AUTOMOTIVE IGNITION SYSTEM (Classic Distributor vs Modern DIS + 4 Cutaway Spark Plugs 1-3-4-2)
    // =========================================================================
    const ignGroup = new THREE.Group();
    const ignPartGroups: Record<string, THREE.Object3D> = {};

    // A. Shared 12V Battery + Ignition Switch + ECU + CKP Toothed Wheel & CMP Sensor
    const ignEcuSensorsGroup = new THREE.Group();
    const batCase = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.64, 0.56), matRelayBlack);
    batCase.position.set(-1.75, 0.65, -0.5);
    const batPostPos = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.12, 12), matRedPaint);
    batPostPos.position.set(-1.5, 1.02, -0.38);
    const batPostNeg = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.12, 12), matSteelDark);
    batPostNeg.position.set(-2.0, 1.02, -0.38);

    const ignSwitch = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.34, 18), matChrome);
    ignSwitch.rotation.z = Math.PI / 2;
    ignSwitch.position.set(-1.05, 0.86, -0.5);

    const ecuBox = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.56, 0.22), matAluminum);
    ecuBox.position.set(-1.05, -0.15, -0.45);
    const ecuConnector = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.14, 0.26), matRelayBlack);
    ecuConnector.position.set(-1.05, -0.45, -0.45);

    const ckpWheelGroup = new THREE.Group();
    ckpWheelGroup.position.set(-1.75, -0.42, 0.15);
    const ckpDisc = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.07, 24), matSteelDark);
    ckpDisc.rotation.x = Math.PI / 2;
    ckpWheelGroup.add(ckpDisc);
    for (let t = 0; t < 12; t += 1) {
      if (t === 11) continue; // 12-1 trigger gap
      const tooth = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.08, 0.07), matChrome);
      const a = (t / 12) * Math.PI * 2;
      tooth.position.set(Math.cos(a) * 0.3, Math.sin(a) * 0.3, 0);
      tooth.rotation.z = a;
      ckpWheelGroup.add(tooth);
    }
    const ckpPickup = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.24, 14), matBlueCoil);
    ckpPickup.rotation.z = Math.PI / 3;
    ckpPickup.position.set(-1.42, -0.22, 0.15);
    const cmpPickup = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.26, 14), matBrass);
    cmpPickup.rotation.z = Math.PI / 2;
    cmpPickup.position.set(-1.75, -0.92, 0.15);

    ignEcuSensorsGroup.add(
      batCase,
      batPostPos,
      batPostNeg,
      ignSwitch,
      ecuBox,
      ecuConnector,
      ckpWheelGroup,
      ckpPickup,
      cmpPickup
    );
    ignGroup.add(ignEcuSensorsGroup);
    ignPartGroups.ecuSensors = ignEcuSensorsGroup;

    // B. Coil & Distributor (Classic) OR 4 Individual COP Coils (DIS)
    const ignCoilBodyGroup = new THREE.Group();

    const ignClassicGroup = new THREE.Group();
    const classicCoilCan = new THREE.Mesh(
      new THREE.CylinderGeometry(0.28, 0.28, 0.78, 24, 1, false, 0, Math.PI * 1.45),
      matBlueCoil
    );
    classicCoilCan.material.side = THREE.DoubleSide;
    classicCoilCan.position.set(-0.35, 0.65, -0.25);
    const classicCoilSec = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.62, 18), matCopper);
    classicCoilSec.position.set(-0.35, 0.65, -0.25);
    const classicTower = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.12, 0.2, 16), matRelayBlack);
    classicTower.position.set(-0.35, 1.12, -0.25);

    const distBase = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.14, 0.56, 22), matAluminum);
    distBase.position.set(0.28, 0.12, -0.2);
    const distCap = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.38, 24), matGlassCase);
    distCap.position.set(0.28, 0.58, -0.2);
    distCap.renderOrder = 4;
    const distRotor = new THREE.Group();
    distRotor.position.set(0.28, 0.48, -0.2);
    const rotorArm = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.06, 0.08), matBrass);
    rotorArm.position.x = 0.12;
    distRotor.add(rotorArm);

    ignClassicGroup.add(classicCoilCan, classicCoilSec, classicTower, distBase, distCap, distRotor);

    const ignDisGroup = new THREE.Group();
    const plugXPositions = [0.65, 1.05, 1.45, 1.85];
    plugXPositions.forEach((px) => {
      const copHead = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.24, 0.28), matRelayBlack);
      copHead.position.set(px, 0.72, 0);
      const copBoot = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.08, 0.22, 16), matBlueCoil);
      copBoot.position.set(px, 0.52, 0);
      ignDisGroup.add(copHead, copBoot);
    });

    ignCoilBodyGroup.add(ignClassicGroup, ignDisGroup);
    ignGroup.add(ignCoilBodyGroup);
    ignPartGroups.coilBody = ignCoilBodyGroup;

    // C. 4 Detailed Cutaway Spark Plugs (Cilindros 1, 2, 3, 4)
    const ignPlugsGroup = new THREE.Group();
    const ignSparkFlashes: THREE.Mesh[] = [];
    plugXPositions.forEach((px) => {
      const built = buildDetailedSparkPlug();
      built.group.scale.setScalar(0.74);
      built.group.position.set(px, 0.0, 0);
      ignPlugsGroup.add(built.group);
      ignSparkFlashes.push(built.sparkFlash);
    });
    ignGroup.add(ignPlugsGroup);
    ignPartGroups.plug = ignPlugsGroup;

    // D. High-Tension Leads (Classic) & ECU Harness (DIS)
    const ignLeadGroup = new THREE.Group();
    const ignClassicLeads = new THREE.Group();
    const coilToDist = new THREE.Mesh(
      new THREE.TubeGeometry(
        new THREE.CatmullRomCurve3([
          new THREE.Vector3(-0.35, 1.2, -0.25),
          new THREE.Vector3(-0.02, 1.42, -0.22),
          new THREE.Vector3(0.28, 0.8, -0.2),
        ]),
        20,
        0.036,
        8,
        false
      ),
      matRedPaint
    );
    ignClassicLeads.add(coilToDist);
    plugXPositions.forEach((px, idx) => {
      const towerAngle = (idx / 4) * Math.PI * 2;
      const sx = 0.28 + Math.cos(towerAngle) * 0.2;
      const sz = -0.2 + Math.sin(towerAngle) * 0.2;
      const lead = new THREE.Mesh(
        new THREE.TubeGeometry(
          new THREE.CatmullRomCurve3([
            new THREE.Vector3(sx, 0.78, sz),
            new THREE.Vector3((sx + px) * 0.5, 1.15 + idx * 0.06, sz * 0.4),
            new THREE.Vector3(px, 0.55, 0),
          ]),
          22,
          0.028,
          8,
          false
        ),
        matRedPaint
      );
      ignClassicLeads.add(lead);
    });

    const ignDisLeads = new THREE.Group();
    plugXPositions.forEach((px, idx) => {
      const harness = new THREE.Mesh(
        new THREE.TubeGeometry(
          new THREE.CatmullRomCurve3([
            new THREE.Vector3(-0.75, -0.35, -0.4),
            new THREE.Vector3(0.05, 0.96 + idx * 0.05, -0.22),
            new THREE.Vector3(px, 0.84, -0.06),
          ]),
          22,
          0.024,
          8,
          false
        ),
        idx % 2 === 0 ? matCoolant : matBlueCoil
      );
      ignDisLeads.add(harness);
    });

    ignLeadGroup.add(ignClassicLeads, ignDisLeads);
    ignGroup.add(ignLeadGroup);
    ignPartGroups.lead = ignLeadGroup;

    assemblyRoot.add(ignGroup);

    // =========================================================================
    // 6. STARTER MOTOR CUTAWAY (SOLENOID + SHIFT LEVER + BENDIX + ARMATURE)
    // =========================================================================
    const starterGroup = new THREE.Group();
    const starterPartGroups: Record<string, THREE.Object3D> = {};
    const matStarterHousing = new THREE.MeshStandardMaterial({
      color: 0xb45309,
      roughness: 0.45,
      metalness: 0.55,
      side: THREE.DoubleSide,
    });

    // A. Cutaway Motor Frame + Drive End Nose Cone + Brush End Plate
    const starterHousingGroup = new THREE.Group();
    const motorFrameCut = new THREE.Mesh(
      new THREE.CylinderGeometry(0.76, 0.76, 1.9, 32, 1, true, Math.PI * 0.35, Math.PI * 1.35),
      matStarterHousing
    );
    motorFrameCut.rotation.z = Math.PI / 2;
    motorFrameCut.position.set(-0.25, -0.25, 0);

    const driveNoseCut = new THREE.Mesh(
      new THREE.CylinderGeometry(0.32, 0.76, 0.95, 28, 1, true, Math.PI * 0.35, Math.PI * 1.35),
      matStarterHousing
    );
    driveNoseCut.rotation.z = -Math.PI / 2;
    driveNoseCut.position.set(1.16, -0.25, 0);

    const noseTipRing = new THREE.Mesh(
      new THREE.CylinderGeometry(0.24, 0.24, 0.22, 22, 1, true),
      matAluminum
    );
    noseTipRing.rotation.z = Math.PI / 2;
    noseTipRing.position.set(1.72, -0.25, 0);

    const brushEndPlate = new THREE.Mesh(
      new THREE.CylinderGeometry(0.74, 0.74, 0.16, 28),
      matStarterHousing
    );
    brushEndPlate.rotation.z = Math.PI / 2;
    brushEndPlate.position.set(-1.26, -0.25, 0);

    const mountFlange = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.52, 0.24), matStarterHousing);
    mountFlange.position.set(0.78, -0.96, 0);

    starterHousingGroup.add(motorFrameCut, driveNoseCut, noseTipRing, brushEndPlate, mountFlange);
    starterGroup.add(starterHousingGroup);
    starterPartGroups.housing = starterHousingGroup;

    // B. Top Solenoid (Cutaway Cylinder, Copper Windings, Plunger, Return Spring, Contact Disc)
    const starterSolenoidGroup = new THREE.Group();
    starterSolenoidGroup.position.set(-0.22, 0.88, 0);

    const solShell = new THREE.Mesh(
      new THREE.CylinderGeometry(0.37, 0.37, 1.48, 28, 1, true, Math.PI * 0.35, Math.PI * 1.35),
      matStarterHousing
    );
    solShell.rotation.z = Math.PI / 2;
    const solBackCap = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.12, 24), matSteelDark);
    solBackCap.rotation.z = Math.PI / 2;
    solBackCap.position.x = -0.78;

    const solWindingUpper = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.11, 0.36), matCopper);
    solWindingUpper.position.set(-0.08, 0.24, -0.05);
    const solWindingLower = solWindingUpper.clone();
    solWindingLower.position.y = -0.22;

    const solTerm30 = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.24, 14), matBrass);
    solTerm30.rotation.z = Math.PI / 2;
    solTerm30.position.set(-0.92, 0.12, 0);
    const solTermC = solTerm30.clone();
    solTermC.position.set(-0.92, -0.12, 0);
    const solTerm50 = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.2, 12), matBrass);
    solTerm50.position.set(-0.62, 0.38, 0.1);

    const solPlungerGroup = new THREE.Group();
    const solPlungerCore = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.56, 22), matChrome);
    solPlungerCore.rotation.z = Math.PI / 2;
    solPlungerCore.position.x = 0.28;
    const solPlungerRod = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.62, 14), matBrass);
    solPlungerRod.rotation.z = Math.PI / 2;
    solPlungerRod.position.x = -0.22;
    const solContactDisc = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.06, 22), matCopper);
    solContactDisc.rotation.z = Math.PI / 2;
    solContactDisc.position.x = -0.52;
    const solReturnSpring = new THREE.Mesh(
      new THREE.CylinderGeometry(0.11, 0.11, 0.34, 16, 1, true),
      matChrome
    );
    solReturnSpring.material.side = THREE.DoubleSide;
    solReturnSpring.rotation.z = Math.PI / 2;
    solReturnSpring.position.x = 0.02;

    solPlungerGroup.add(solPlungerCore, solPlungerRod, solContactDisc, solReturnSpring);
    starterSolenoidGroup.add(
      solShell,
      solBackCap,
      solWindingUpper,
      solWindingLower,
      solTerm30,
      solTermC,
      solTerm50,
      solPlungerGroup
    );
    starterGroup.add(starterSolenoidGroup);
    starterPartGroups.solenoid = starterSolenoidGroup;

    // C. Shift Lever & Pivot Pin connecting Solenoid Plunger -> Bendix Collar
    const starterLeverGroup = new THREE.Group();
    starterLeverGroup.position.set(0.32, 0.24, 0.04);
    const leverPivotGroup = new THREE.Group();
    const leverUpperArm = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.72, 0.12), matBrass);
    leverUpperArm.position.set(-0.08, 0.34, 0);
    leverUpperArm.rotation.z = 0.25;
    const leverLowerArm = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.66, 0.14), matBrass);
    leverLowerArm.position.set(0.06, -0.28, 0);
    leverLowerArm.rotation.z = 0.22;
    const leverPivotPin = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.26, 14), matChrome);
    leverPivotPin.rotation.x = Math.PI / 2;
    leverPivotGroup.add(leverUpperArm, leverLowerArm, leverPivotPin);
    starterLeverGroup.add(leverPivotGroup);
    starterGroup.add(starterLeverGroup);
    starterPartGroups.lever = starterLeverGroup;

    // D. Bendix Overrunning Clutch + Drive Pinion (slides along +X)
    const starterBendixGroup = new THREE.Group();
    starterBendixGroup.position.set(0.75, -0.25, 0);
    const bendixCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.19, 0.14, 20), matSteelDark);
    bendixCollar.rotation.z = Math.PI / 2;
    bendixCollar.position.x = -0.26;
    const clutchDrum = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.24, 24), matBrass);
    clutchDrum.rotation.z = Math.PI / 2;
    clutchDrum.position.x = -0.02;
    const drivePinionRotor = new THREE.Group();
    drivePinionRotor.position.x = 0.32;
    const pinionBody = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.36, 16), matChrome);
    pinionBody.rotation.z = Math.PI / 2;
    drivePinionRotor.add(pinionBody);
    for (let t = 0; t < 9; t += 1) {
      const tooth = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.045, 0.045), matSteelDark);
      const a = (t / 9) * Math.PI * 2;
      tooth.position.set(0, Math.cos(a) * 0.18, Math.sin(a) * 0.18);
      tooth.rotation.x = a;
      drivePinionRotor.add(tooth);
    }
    starterBendixGroup.add(bendixCollar, clutchDrum, drivePinionRotor);
    starterGroup.add(starterBendixGroup);
    starterPartGroups.bendix = starterBendixGroup;

    // E. Armature Core + Copper Windings + Slotted Commutator + Shaft
    const starterArmatureGroup = new THREE.Group();
    starterArmatureGroup.position.set(-0.25, -0.25, 0);
    const starterArmatureRotor = new THREE.Group();
    const armShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 2.75, 20), matChrome);
    armShaft.rotation.z = Math.PI / 2;
    armShaft.position.x = 0.35;
    const armCore = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.88, 28), matPistonAlloy);
    armCore.rotation.z = Math.PI / 2;
    const armWindingEndR = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.09, 10, 24), matCopper);
    armWindingEndR.rotation.y = Math.PI / 2;
    armWindingEndR.position.x = 0.46;
    const armWindingEndL = armWindingEndR.clone();
    armWindingEndL.position.x = -0.46;
    const commutator = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.32, 24), matCopper);
    commutator.rotation.z = Math.PI / 2;
    commutator.position.x = -0.74;
    starterArmatureRotor.add(armShaft, armCore, armWindingEndR, armWindingEndL, commutator);
    for (let s = 0; s < 10; s += 1) {
      const bar = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.025, 0.025), matSteelDark);
      const a = (s / 10) * Math.PI * 2;
      bar.position.set(-0.74, Math.cos(a) * 0.245, Math.sin(a) * 0.245);
      starterArmatureRotor.add(bar);
    }
    starterArmatureGroup.add(starterArmatureRotor);
    starterGroup.add(starterArmatureGroup);
    starterPartGroups.armature = starterArmatureGroup;

    // F. Field Coils, Pole Shoes & Brushes
    const starterFieldGroup = new THREE.Group();
    starterFieldGroup.position.set(-0.25, -0.25, 0);
    const poleTop = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.16, 0.42), matCastIron);
    poleTop.position.set(0, 0.56, -0.18);
    const poleBottom = poleTop.clone();
    poleBottom.position.set(0, -0.56, -0.18);
    const fieldCoilTop = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.1, 0.48), matCopper);
    fieldCoilTop.position.set(0, 0.48, -0.18);
    const fieldCoilBottom = fieldCoilTop.clone();
    fieldCoilBottom.position.set(0, -0.48, -0.18);
    const brushTop = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.16, 0.12), matSteelDark);
    brushTop.position.set(-0.74, 0.32, 0);
    const brushBottom = brushTop.clone();
    brushBottom.position.set(-0.74, -0.32, 0);
    const brushLead = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.65, 10), matBrass);
    brushLead.position.set(-0.88, 0.65, 0.06);
    starterFieldGroup.add(
      poleTop,
      poleBottom,
      fieldCoilTop,
      fieldCoilBottom,
      brushTop,
      brushBottom,
      brushLead
    );
    starterGroup.add(starterFieldGroup);
    starterPartGroups.fieldBrushes = starterFieldGroup;

    assemblyRoot.add(starterGroup);

    // =========================================================================
    // 7. MOTOR COMPLETO 4 CILINDROS 4T (1 - 3 - 4 - 2 SYNCHRONIZED)
    // =========================================================================
    const fullEngineHandle = buildFullEngineModel(
      {
        matCastIron,
        matAluminum,
        matPistonAlloy,
        matChrome,
        matSteelDark,
        matCrankPurple,
        matCopper,
        matBrass,
        matCoolant,
        matIntakeBlue,
        matExhaustRed,
        matCeramic,
        matRedPaint,
        matBlueCoil,
        matGlassCase,
        matSpark,
      },
      buildDetailedSparkPlug
    );
    assemblyRoot.add(fullEngineHandle.root);

    const groupsMap: Record<ThreeModelKind, THREE.Group> = {
      otto: ottoGroup,
      fullEngine: fullEngineHandle.root,
      piston: pistonAsmGroup,
      relay: relayGroup,
      suspension: suspGroup,
      ignition: ignGroup,
      starterMotor: starterGroup,
    };

    const partMaps: Record<ThreeModelKind, Record<string, THREE.Object3D>> = {
      otto: ottoPartGroups,
      fullEngine: fullEngineHandle.partGroups,
      piston: pistonPartGroups,
      relay: relayPartGroups,
      suspension: suspPartGroups,
      ignition: ignPartGroups,
      starterMotor: starterPartGroups,
    };

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    let frameId = 0;
    let disposed = false;
    let lastTime = performance.now();
    let smoothExplode = 0;
    let smoothArmature = 0;
    let smoothStarter = 0;
    let lastCompressionApplied = -999;

    const afterDraw = (cb: () => void) => {
      const gl = renderer!.getContext() as WebGL2RenderingContext;
      if (gl && typeof gl.fenceSync === 'function') {
        const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
        gl.flush();
        const poll = () => {
          if (disposed) return;
          const status = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
          if (status === gl.UNSIGNALED) {
            frameId = window.setTimeout(poll, 5);
          } else {
            if (sync) gl.deleteSync(sync);
            frameId = window.setTimeout(cb, 80);
          }
        };
        frameId = window.setTimeout(poll, 5);
      } else {
        frameId = window.setTimeout(cb, 80);
      }
    };

    const tick = () => {
      if (disposed || !renderer) return;
      const now = performance.now();
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;

      const s = liveRef.current;
      (Object.keys(groupsMap) as ThreeModelKind[]).forEach((k) => {
        groupsMap[k].visible = k === s.model;
      });

      const activePartMap = partMaps[s.model];
      Object.entries(activePartMap).forEach(([k, obj]) => {
        obj.visible = !s.hiddenParts[k];
      });

      smoothExplode = THREE.MathUtils.damp(smoothExplode, s.explode, 8, dt);

      if (s.playing && (s.model === 'otto' || s.model === 'piston' || s.model === 'fullEngine')) {
        const degPerSec = (s.rpm / 60) * 140;
        s.crankDeg = (s.crankDeg + degPerSec * dt) % 720;
        setCrankDeg(Math.round(s.crankDeg));
      }

      if (s.model === 'otto') {
        const theta = (s.crankDeg * Math.PI) / 180;
        const d720 = ((s.crankDeg % 720) + 720) % 720;

        // Exact crankpin & wrist pin world positions (aligned with +X right, +Y up)
        const crankOffsetY = OTTO_CRANK_Y - smoothExplode * 0.55;
        ottoCrankRoot.position.y = crankOffsetY;
        ottoCrankRotor.rotation.z = -theta;

        // Crankpin at local (0, +OTTO_R, 0) rotated by -theta around Z -> (R*sin(theta), R*cos(theta))
        const pinX = OTTO_R * Math.sin(theta);
        const pinY = OTTO_CRANK_Y + OTTO_R * Math.cos(theta);
        const wristY =
          OTTO_CRANK_Y +
          OTTO_R * Math.cos(theta) +
          Math.sqrt(OTTO_L * OTTO_L - OTTO_R * OTTO_R * Math.sin(theta) * Math.sin(theta));

        // Piston moves slightly up when exploded; wrist pin in piston aligns cleanly when explode = 0
        ottoPistonGroup.position.set(0, wristY + 0.05 + smoothExplode * 0.35, smoothExplode * 0.28);

        // Exact rod spanning crankpin -> wrist pin (separates gently in Z during explode)
        _vCrank.set(pinX, pinY - smoothExplode * 0.25, smoothExplode * 0.55);
        _vWrist.set(0, wristY - smoothExplode * 0.25 + smoothExplode * 0.25, smoothExplode * 0.55);
        _vDir.subVectors(_vWrist, _vCrank);
        ottoRodGroup.position.copy(_vCrank).addScaledVector(_vDir, 0.5);
        ottoRodGroup.quaternion.setFromUnitVectors(_vUp, _vDir.normalize());

        // Block & Head radial/vertical separation
        ottoBlockGroup.position.set(0, 0, -smoothExplode * 0.55);
        ottoHeadGroup.position.set(0, smoothExplode * 0.75, -smoothExplode * 0.2);

        // Dual Overhead Camshafts (2:1)
        const camAngleRad = -(d720 * 0.5 * Math.PI) / 180;
        // Peak intake at 90 deg crank (45 deg cam), peak exhaust at 630 deg crank (315 deg cam)
        inCamPivot.rotation.z = camAngleRad + (45 * Math.PI) / 180 - valveTilt;
        exCamPivot.rotation.z = camAngleRad + (315 * Math.PI) / 180 + valveTilt;
        ottoCamRoot.position.set(0, smoothExplode * 1.15, 0);

        const inLift = d720 >= 0 && d720 <= 190 ? Math.sin((d720 / 190) * Math.PI) * 0.19 : 0;
        const exLift = d720 >= 530 && d720 <= 720 ? Math.sin(((d720 - 530) / 190) * Math.PI) * 0.19 : 0;
        inValveSlider.position.y = -inLift;
        exValveSlider.position.y = -exLift;
        ottoValvesRoot.position.set(0, smoothExplode * 0.9, 0);

        // Spark Plug separation & firing
        ottoPlugGroup.position.set(0, 1.32 + smoothExplode * 1.25, 0);
        const firing = d720 >= 352 && d720 <= 398;
        ottoSparkFlash.visible = firing;
        if (firing) {
          ottoSparkFlash.scale.setScalar(0.85 + Math.sin(now * 0.05) * 0.28);
        }

        // Dynamic Chamber Volume & Color matching 4 strokes
        const headRoofY = 0.85;
        const pistonTopY = wristY + 0.32;
        const gasH = Math.max(0.08, headRoofY - pistonTopY);
        ottoGasMesh.scale.y = gasH;
        ottoGasMesh.position.y = pistonTopY + gasH / 2;
        if (d720 < 180) {
          matGasVolume.color.setHex(0x38bdf8);
          matGasVolume.emissive.setHex(0x0284c7);
          matGasVolume.opacity = 0.45;
        } else if (d720 < 360) {
          matGasVolume.color.setHex(0x84cc16);
          matGasVolume.emissive.setHex(0x4d7c0f);
          matGasVolume.opacity = 0.55;
        } else if (d720 < 540) {
          matGasVolume.color.setHex(0xf97316);
          matGasVolume.emissive.setHex(0xea580c);
          matGasVolume.opacity = d720 < 410 ? 0.78 : 0.48;
        } else {
          matGasVolume.color.setHex(0x94a3b8);
          matGasVolume.emissive.setHex(0x475569);
          matGasVolume.opacity = 0.38;
        }
      } else if (s.model === 'fullEngine') {
        fullEngineHandle.update(s.crankDeg, smoothExplode, now);
      } else if (s.model === 'piston') {
        const theta = (s.crankDeg * Math.PI) / 180;
        pDetailCrankRoot.position.y = PD_CRANK_Y - smoothExplode * 0.55;
        pDetailCrankRotor.rotation.z = -theta;

        const pinX = PD_R * Math.sin(theta);
        const pinY = PD_CRANK_Y + PD_R * Math.cos(theta);
        const wristY =
          PD_CRANK_Y +
          PD_R * Math.cos(theta) +
          Math.sqrt(PD_L * PD_L - PD_R * PD_R * Math.sin(theta) * Math.sin(theta));

        pdCrownGroup.position.set(0, wristY + 0.1 + smoothExplode * 0.72, 0);
        pdPinGroup.position.set(smoothExplode * 0.9, wristY + smoothExplode * 0.25, 0);
        pdRodCapGroup.position.y = -PD_L / 2 - smoothExplode * 0.45;

        _vCrank.set(pinX, pinY, smoothExplode * 0.45);
        _vWrist.set(0, wristY, smoothExplode * 0.45);
        _vDir.subVectors(_vWrist, _vCrank);
        pdRodGroup.position.copy(_vCrank).addScaledVector(_vDir, 0.5);
        pdRodGroup.quaternion.setFromUnitVectors(_vUp, _vDir.normalize());
      } else if (s.model === 'relay') {
        const active = s.relayEnergized && s.relayVoltage >= 8.2;
        smoothArmature = THREE.MathUtils.damp(smoothArmature, active ? 1 : 0, 14, dt);
        // Snaps downward from upper NC (87a) onto lower NO (87)
        relayArmaturePivot.rotation.z = -smoothArmature * 0.23;
        retSpringMesh.scale.y = 1 + smoothArmature * 0.22;
        relayArmatureGroup.position.y = smoothExplode * 0.52;
        relayCaseGroup.position.set(-smoothExplode * 0.55, 0, -smoothExplode * 0.45);
        relayYokeGroup.position.x = -smoothExplode * 0.25;
        relayPinsGroup.position.y = -smoothExplode * 0.65;
        relayCoilGroup.position.z = smoothExplode * 0.4;
        relayContactsGroup.position.x = smoothExplode * 0.52;
      } else if (s.model === 'suspension') {
        let comp = s.compressionMm;
        if (s.bumpAuto) {
          comp = Math.sin(now * 0.0045) * 45 + 15;
          setCompressionMm(Math.round(comp));
        }
        const compNorm = THREE.MathUtils.clamp((comp + 60) / 140, 0, 1);
        const springH = 1.24 - compNorm * 0.46;
        if (Math.abs(comp - lastCompressionApplied) > 0.4) {
          lastCompressionApplied = comp;
          const nextGeo = new THREE.TubeGeometry(createHelixCurve(springH, 6.5, 0.46), 68, 0.062, 10, false);
          springMesh.geometry.dispose();
          springMesh.geometry = nextGeo;
          springGeo = nextGeo;
        }
        const wheelLift = (compNorm - 0.35) * 0.38;
        topMountGroup.position.y = smoothExplode * 0.72;
        damperUpperMount.position.y = smoothExplode * 0.28;
        damperLowerBody.position.set(0, wheelLift, 0);
        damperPistonValve.position.y = -0.06 - wheelLift * 0.35;
        springMesh.position.set(0.15 - smoothExplode * 0.55, 0.68 + wheelLift * 0.48 + smoothExplode * 0.2, 0);
        lowerArmPivot.rotation.z = -wheelLift * 0.24;
        lowerArmGroup.position.y = -smoothExplode * 0.45;
        brakeGroup.position.set(-smoothExplode * 0.78, wheelLift, 0);
      } else if (s.model === 'ignition') {
        s.sparkAge += dt;
        const isClassic = s.ignitionMode === 'classic';
        ignClassicGroup.visible = isClassic;
        ignClassicLeads.visible = isClassic;
        ignDisGroup.visible = !isClassic;
        ignDisLeads.visible = !isClassic;

        if (s.playing) {
          s.ignPhase = (s.ignPhase + dt * 2.2) % 4;
          ckpWheelGroup.rotation.z -= dt * 8;
          distRotor.rotation.y -= dt * (Math.PI / 2) * 2.2;
        }
        // Firing order 1 - 3 - 4 - 2 -> plug indices [0, 2, 3, 1]
        const firingOrder = [0, 2, 3, 1];
        const activeFireIdx = firingOrder[Math.floor(s.ignPhase) % 4];
        const cycleBurst = s.playing && s.ignPhase % 1 < 0.32;
        const manualBurst = s.sparkAge < 0.28;
        ignSparkFlashes.forEach((flash, idx) => {
          const on = manualBurst ? idx === activeFireIdx : cycleBurst && idx === activeFireIdx;
          flash.visible = on;
          if (on) {
            flash.scale.setScalar(0.85 + Math.sin(now * 0.08) * 0.32);
          }
        });
        ignEcuSensorsGroup.position.x = -smoothExplode * 0.5;
        ignCoilBodyGroup.position.y = smoothExplode * 0.55;
        ignLeadGroup.position.y = smoothExplode * 0.85;
        ignPlugsGroup.position.x = smoothExplode * 0.45;
      } else if (s.model === 'starterMotor') {
        const cranking = s.starterCranking && s.playing;
        smoothStarter = THREE.MathUtils.damp(smoothStarter, s.starterCranking ? 1 : 0, 12, dt);

        // Solenoid plunger pulls backward (-X), pivoting lever to push Bendix (+X)
        solPlungerGroup.position.x = -smoothStarter * 0.22;
        leverPivotGroup.rotation.z = -smoothStarter * 0.34;

        starterHousingGroup.position.set(0, -smoothExplode * 0.25, -smoothExplode * 0.55);
        starterSolenoidGroup.position.set(-0.22, 0.88 + smoothExplode * 0.65, 0);
        starterLeverGroup.position.set(0.32 + smoothExplode * 0.22, 0.24 + smoothExplode * 0.35, 0.04 + smoothExplode * 0.45);
        starterBendixGroup.position.set(0.75 + smoothStarter * 0.34 + smoothExplode * 0.85, -0.25, 0);
        starterArmatureGroup.position.set(-0.25 - smoothExplode * 0.3, -0.25, smoothExplode * 0.25);
        starterFieldGroup.position.set(-0.25, -0.25 - smoothExplode * 0.4, -smoothExplode * 0.25);

        if (cranking) {
          const spin = dt * 16;
          starterArmatureRotor.rotation.x += spin;
          drivePinionRotor.rotation.x += spin;
        }
      }

      controls.update();
      renderer.render(scene, camera);

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    };

    frameId = requestAnimationFrame(tick);

    const onResize = () => {
      if (!container || !renderer) return;
      const nw = container.clientWidth || 760;
      const nh = container.clientHeight || 480;
      camera.aspect = nw / nh;
      camera.updateProjectionMatrix();
      renderer.setSize(nw, nh);
    };
    window.addEventListener('resize', onResize);

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      window.removeEventListener('resize', onResize);
      renderer?.domElement.removeEventListener('webglcontextlost', handleLost);
      renderer?.domElement.removeEventListener('webglcontextrestored', handleRestored);
      controls.dispose();
      springGeo.dispose();
      envTarget.dispose();
      disposeObjectTree(scene);
      renderer?.dispose();
    };
  }, [open, isLight]);

  if (!open) return null;

  const togglePartVisibility = (key: string) => {
    setIsolatedPart(null);
    setHiddenParts((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/80 flex items-center justify-center p-3 sm:p-5"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-6xl h-[90vh] rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-2xl flex flex-col overflow-hidden"
      >
        {/* Top Header */}
        <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-lg bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 flex items-center justify-center text-emerald-700 dark:text-emerald-300 shrink-0">
              <Box className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h2 className="font-display font-semibold text-base truncate">
                Explorador 3D Automotriz · {activeMeta.label}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                {activeMeta.subtitle}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <div className="flex flex-wrap gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
              {MODELS.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setModel(m.id)}
                  className={`px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                    model === m.id
                      ? 'bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 shadow-sm'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              title="Cerrar visor 3D"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Interactive 4-Stroke Cycle Bar when Otto 4T or Full 4-Cyl Engine is active */}
        {(model === 'otto' || model === 'fullEngine') && (
          <div className="px-5 py-2 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 grid grid-cols-2 md:grid-cols-4 gap-2 shrink-0">
            {FOUR_STROKES.map((st) => {
              const active = activeStrokeIdx === st.id;
              return (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => {
                    setPlaying(false);
                    setCrankDeg(st.jumpDeg);
                    liveRef.current.crankDeg = st.jumpDeg;
                  }}
                  className={`text-left px-3 py-1.5 rounded-lg border transition-colors cursor-pointer ${
                    active
                      ? 'border-sky-500 bg-sky-50 dark:bg-sky-950/60'
                      : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-slate-300 dark:hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-semibold text-slate-900 dark:text-slate-100">
                      {st.name}
                    </span>
                    <span className="font-mono text-[11px] text-sky-700 dark:text-sky-400 tabular-nums">
                      {st.range}
                    </span>
                  </div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
                    {st.desc}
                  </div>
                </button>
              );
            })}
          </div>
        )}

        {/* Main 3D Stage + Telemetry & Piece Separation Sidebar */}
        <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12">
          {/* Unobstructed 3D Viewport */}
          <div className="lg:col-span-8 relative min-h-[340px] bg-slate-100 dark:bg-slate-950 overflow-hidden">
            <div ref={mountRef} className="w-full h-full" />

            {(webglError || contextLost) && (
              <div className="absolute inset-0 flex items-center justify-center p-6 bg-slate-900/90 text-slate-100 text-center">
                <div className="max-w-sm space-y-2">
                  <p className="font-display font-semibold text-sm">
                    {contextLost ? 'Contexto WebGL suspendido' : webglError}
                  </p>
                  <p className="text-xs text-slate-300">
                    Las métricas físicas y la lista de piezas separables continúan disponibles en el panel lateral.
                  </p>
                </div>
              </div>
            )}

            {/* Collapsible Bottom Control Dock (no backdrop-blur over WebGL) */}
            <div className="absolute bottom-3 left-1/2 -translate-x-1/2 w-[calc(100%-1.5rem)] max-w-2xl z-10 flex flex-col items-center">
              <button
                type="button"
                onClick={() => setDockCollapsed((v) => !v)}
                className="mb-1 inline-flex items-center gap-1 px-3 py-1 rounded-t-lg text-[11px] font-medium bg-white/95 dark:bg-slate-900/95 text-slate-700 dark:text-slate-200 border border-b-0 border-slate-300 dark:border-slate-700 cursor-pointer"
              >
                {dockCollapsed ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                <span>{dockCollapsed ? 'Mostrar controles 3D' : 'Ocultar controles'}</span>
              </button>

              {!dockCollapsed && (
                <div className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white/95 dark:bg-slate-900/95 px-4 py-2.5 shadow-lg flex flex-wrap items-center justify-between gap-3 text-xs">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setPlaying((p) => !p)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-semibold bg-sky-600 hover:bg-sky-700 text-white cursor-pointer whitespace-nowrap"
                    >
                      {playing ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                      <span>{playing ? 'Pausar' : 'Animar'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setExplode(0);
                        setCrankDeg(0);
                        setHiddenParts({});
                        setIsolatedPart(null);
                      }}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                      title="Restablecer despiece y piezas"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  {/* Explode Slider */}
                  <label className="flex items-center gap-2 text-slate-700 dark:text-slate-300">
                    <Layers className="w-3.5 h-3.5 text-slate-400" />
                    <span>Separar piezas:</span>
                    <input
                      type="range"
                      min={0}
                      max={1}
                      step={0.01}
                      value={explode}
                      onChange={(e) => setExplode(Number(e.target.value))}
                      className="w-24 accent-sky-600"
                    />
                    <span className="font-mono w-9 text-right tabular-nums">
                      {Math.round(explode * 100)}%
                    </span>
                  </label>

                  {(model === 'otto' || model === 'piston' || model === 'fullEngine') && (
                    <div className="flex flex-wrap items-center gap-3">
                      <label className="flex items-center gap-1.5">
                        <span className="text-slate-500 dark:text-slate-400">RPM:</span>
                        <input
                          type="range"
                          min={600}
                          max={6000}
                          step={100}
                          value={rpm}
                          onChange={(e) => setRpm(Number(e.target.value))}
                          className="w-20 accent-amber-500"
                        />
                        <span className="font-mono tabular-nums">{rpm}</span>
                      </label>
                      {!playing && (
                        <label className="flex items-center gap-1.5">
                          <span className="text-slate-500 dark:text-slate-400">Ángulo:</span>
                          <input
                            type="range"
                            min={0}
                            max={720}
                            step={2}
                            value={crankDeg}
                            onChange={(e) => setCrankDeg(Number(e.target.value))}
                            className="w-24 accent-sky-500"
                          />
                        </label>
                      )}
                    </div>
                  )}

                  {model === 'relay' && (
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setRelayEnergized((v) => !v)}
                        className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg font-semibold cursor-pointer ${
                          relayEnergized
                            ? 'bg-emerald-600 text-white'
                            : 'bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                        }`}
                      >
                        <Zap className="w-3.5 h-3.5" />
                        <span>{relayEnergized ? 'Bobina activa' : 'Bobina abierta'}</span>
                      </button>
                      {([0, 12.6, 24.0] as const).map((v) => (
                        <button
                          key={v}
                          type="button"
                          onClick={() => {
                            setRelayVoltage(v);
                            setRelayEnergized(v > 0);
                          }}
                          className={`px-2 py-1 rounded font-mono border cursor-pointer tabular-nums ${
                            relayVoltage === v
                              ? 'bg-sky-600 border-sky-600 text-white'
                              : 'border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                          }`}
                        >
                          {v}V
                        </button>
                      ))}
                    </div>
                  )}

                  {model === 'suspension' && (
                    <div className="flex items-center gap-2.5">
                      <label className="flex items-center gap-1.5">
                        <span className="text-slate-500 dark:text-slate-400">Compresión:</span>
                        <input
                          type="range"
                          min={-60}
                          max={80}
                          step={1}
                          value={compressionMm}
                          onChange={(e) => {
                            setBumpAuto(false);
                            setCompressionMm(Number(e.target.value));
                          }}
                          className="w-24 accent-sky-600"
                        />
                        <span className="font-mono w-12 text-right tabular-nums">
                          {compressionMm}mm
                        </span>
                      </label>
                      <button
                        type="button"
                        onClick={() => setBumpAuto((v) => !v)}
                        className={`px-2.5 py-1 rounded-lg font-medium border cursor-pointer ${
                          bumpAuto
                            ? 'bg-amber-600 border-amber-600 text-white'
                            : 'border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                        }`}
                      >
                        Bache
                      </button>
                    </div>
                  )}

                  {model === 'ignition' && (
                    <div className="flex flex-wrap items-center gap-2">
                      <div className="inline-flex rounded-lg border border-slate-200 dark:border-slate-700 overflow-hidden">
                        <button
                          type="button"
                          onClick={() => setIgnitionMode('classic')}
                          className={`px-2 py-1 text-[11px] font-semibold cursor-pointer ${
                            ignitionMode === 'classic'
                              ? 'bg-sky-600 text-white'
                              : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300'
                          }`}
                        >
                          Distribuidor
                        </button>
                        <button
                          type="button"
                          onClick={() => setIgnitionMode('dis')}
                          className={`px-2 py-1 text-[11px] font-semibold cursor-pointer ${
                            ignitionMode === 'dis'
                              ? 'bg-sky-600 text-white'
                              : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300'
                          }`}
                        >
                          DIS (4 Bobinas)
                        </button>
                      </div>
                      <label className="flex items-center gap-1.5">
                        <span className="text-slate-500 dark:text-slate-400">Dwell:</span>
                        <input
                          type="range"
                          min={2.0}
                          max={5.5}
                          step={0.1}
                          value={dwellMs}
                          onChange={(e) => setDwellMs(Number(e.target.value))}
                          className="w-20 accent-amber-500"
                        />
                        <span className="font-mono tabular-nums">{dwellMs.toFixed(1)} ms</span>
                      </label>
                      <button
                        type="button"
                        onClick={() => setSparkTriggerCount((c) => c + 1)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg font-semibold bg-amber-600 hover:bg-amber-700 text-white cursor-pointer"
                      >
                        <Sparkles className="w-3.5 h-3.5" />
                        <span>Chispa 1-3-4-2</span>
                      </button>
                    </div>
                  )}

                  {model === 'starterMotor' && (
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setStarterCranking((v) => !v)}
                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-semibold cursor-pointer ${
                          starterCranking
                            ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                            : 'bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                        }`}
                      >
                        <Zap className="w-3.5 h-3.5" />
                        <span>
                          {starterCranking
                            ? 'Llave Borne 50: ON (Acoplado)'
                            : 'Llave Borne 50: OFF (Reposo)'}
                        </span>
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Right Panel: Live Telemetry + Interactive Piece Separation */}
          <aside className="lg:col-span-4 border-t lg:border-t-0 lg:border-l border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 p-4 overflow-y-auto space-y-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <Activity className="w-4 h-4 text-sky-600 dark:text-sky-400" />
                <h3 className="font-display font-semibold text-sm text-slate-900 dark:text-slate-100">
                  Métricas técnicas en vivo
                </h3>
              </div>
              <div className="divide-y divide-slate-200 dark:divide-slate-800 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950">
                {telemetry.map((item) => {
                  const colorClass =
                    item.accent === 'emerald'
                      ? 'text-emerald-600 dark:text-emerald-400'
                      : item.accent === 'amber'
                      ? 'text-amber-600 dark:text-amber-400'
                      : item.accent === 'red'
                      ? 'text-red-600 dark:text-red-400'
                      : item.accent === 'sky'
                      ? 'text-sky-700 dark:text-sky-400'
                      : 'text-slate-900 dark:text-slate-100';

                  return (
                    <div
                      key={item.label}
                      className="px-3 py-2 flex items-center justify-between gap-2 text-xs"
                    >
                      <span className="text-slate-600 dark:text-slate-400">{item.label}</span>
                      <span className={`font-mono font-semibold tabular-nums text-right ${colorClass}`}>
                        {item.value}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Interactive Piece Isolation & Visibility */}
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <h4 className="font-display font-semibold text-xs text-slate-800 dark:text-slate-200">
                  Piezas del conjunto (mostrar / aislar)
                </h4>
                {(isolatedPart || Object.values(hiddenParts).some(Boolean)) && (
                  <button
                    type="button"
                    onClick={() => {
                      setIsolatedPart(null);
                      setHiddenParts({});
                    }}
                    className="text-[11px] font-medium text-sky-700 dark:text-sky-400 hover:underline cursor-pointer"
                  >
                    Ver todas
                  </button>
                )}
              </div>

              <div className="space-y-1.5">
                {activeMeta.parts.map((partDef) => {
                  const isHidden = isolatedPart
                    ? isolatedPart !== partDef.key
                    : !!hiddenParts[partDef.key];
                  const isIso = isolatedPart === partDef.key;

                  return (
                    <div
                      key={partDef.key}
                      className={`rounded-lg border px-2.5 py-1.5 flex items-center justify-between gap-2 text-xs transition-colors ${
                        isIso
                          ? 'border-sky-500 bg-sky-50 dark:bg-sky-950/40'
                          : isHidden
                          ? 'border-slate-200 dark:border-slate-800 bg-slate-100/60 dark:bg-slate-950/40 opacity-55'
                          : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950'
                      }`}
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <span
                          className="w-2.5 h-2.5 rounded-sm border border-slate-400 shrink-0"
                          style={{ backgroundColor: partDef.swatch }}
                        />
                        <span className="truncate text-slate-800 dark:text-slate-200">
                          {partDef.label}
                        </span>
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() =>
                            setIsolatedPart((cur) => (cur === partDef.key ? null : partDef.key))
                          }
                          className={`px-2 py-0.5 rounded text-[10px] font-medium border cursor-pointer ${
                            isIso
                              ? 'bg-sky-600 border-sky-600 text-white'
                              : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                          }`}
                        >
                          {isIso ? 'Aislada' : 'Aislar'}
                        </button>
                        <button
                          type="button"
                          onClick={() => togglePartVisibility(partDef.key)}
                          title={isHidden ? 'Mostrar pieza' : 'Ocultar pieza'}
                          className="p-1 rounded text-slate-500 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                        >
                          {isHidden ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}
