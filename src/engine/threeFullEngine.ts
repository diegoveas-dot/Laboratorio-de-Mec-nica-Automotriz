import * as THREE from 'three';

export interface FullEngineMaterials {
  matCastIron: THREE.MeshStandardMaterial;
  matAluminum: THREE.MeshStandardMaterial;
  matPistonAlloy: THREE.MeshStandardMaterial;
  matChrome: THREE.MeshStandardMaterial;
  matSteelDark: THREE.MeshStandardMaterial;
  matCrankPurple: THREE.MeshStandardMaterial;
  matCopper: THREE.MeshStandardMaterial;
  matBrass: THREE.MeshStandardMaterial;
  matCoolant: THREE.MeshStandardMaterial;
  matIntakeBlue: THREE.MeshStandardMaterial;
  matExhaustRed: THREE.MeshStandardMaterial;
  matCeramic: THREE.MeshStandardMaterial;
  matRedPaint: THREE.MeshStandardMaterial;
  matBlueCoil: THREE.MeshStandardMaterial;
  matGlassCase: THREE.MeshStandardMaterial;
  matSpark: THREE.MeshBasicMaterial;
}

export interface FullEngineTelemetrySnapshot {
  d720: number;
  activeCylinder: number;
  firingCylinder: number | null;
  cylStrokes: [number, number, number, number];
  dispPmsMm: number;
  pistonVelMs: number;
  intakeLiftMm: number;
  exhaustLiftMm: number;
}

export interface FullEngineHandle {
  root: THREE.Group;
  partGroups: Record<string, THREE.Object3D>;
  update: (crankDeg: number, smoothExplode: number, nowMs: number) => void;
}

// Geometry constants for the 4-cylinder inline 4-stroke assembly
const CYL_XS = [-0.96, -0.32, 0.32, 0.96] as const;
const CRANK_Y = -0.78;
const CRANK_R = 0.19;
const ROD_L = 0.62;
const THROW_RAD = [0, Math.PI, Math.PI, 0] as const; // Inline-4 flat-plane: 0° - 180° - 180° - 0°
// Firing order 1 - 3 - 4 - 2 (cylinders 0, 2, 3, 1 fire at d720 = 360, 540, 0, 180)
const CYCLE_OFFSET_DEG = [0, 540, 180, 360] as const;

const _vCrank = new THREE.Vector3();
const _vWrist = new THREE.Vector3();
const _vDir = new THREE.Vector3();
const _vUp = new THREE.Vector3(0, 1, 0);

function createLobeGeoXAxis(width = 0.075): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  const baseR = 0.082;
  const noseR = 0.148;
  const steps = 32;
  for (let i = 0; i <= steps; i += 1) {
    const a = (i / steps) * Math.PI * 2;
    // Nose points along +Y (angle = +PI/2)
    const diff = Math.atan2(Math.sin(a - Math.PI / 2), Math.cos(a - Math.PI / 2));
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
    bevelThickness: 0.008,
    bevelSize: 0.008,
    bevelSegments: 2,
  });
  geo.translate(0, 0, -width / 2);
  geo.rotateY(Math.PI / 2);
  return geo;
}

function createHelixSpringGeo(height = 0.24, turns = 5.5, radius = 0.056): THREE.TubeGeometry {
  const pts: THREE.Vector3[] = [];
  const count = 48;
  for (let i = 0; i < count; i += 1) {
    const t = i / (count - 1);
    const angle = t * turns * Math.PI * 2;
    pts.push(new THREE.Vector3(Math.cos(angle) * radius, t * height, Math.sin(angle) * radius));
  }
  const curve = new THREE.CatmullRomCurve3(pts);
  return new THREE.TubeGeometry(curve, 44, 0.011, 7, false);
}

function createBeltLoopCurve(
  p1: [number, number],
  r1: number,
  p2: [number, number],
  r2: number,
  p3?: [number, number],
  r3?: number
): THREE.CatmullRomCurve3 {
  const pts: THREE.Vector3[] = [
    new THREE.Vector3(0, p1[0] + r1, p1[1]),
    new THREE.Vector3(0, p1[0] + r1 * 0.65, p1[1] + r1 * 0.75),
    new THREE.Vector3(0, p2[0] + r2 * 0.4, p2[1] + r2 * 0.92),
    new THREE.Vector3(0, p2[0] - r2 * 0.92, p2[1] + r2 * 0.25),
    new THREE.Vector3(0, p2[0] - r2, p2[1] - r2 * 0.35),
  ];
  if (p3 && r3) {
    pts.push(new THREE.Vector3(0, p3[0] - r3 * 0.85, p3[1] - r3 * 0.5));
  }
  pts.push(
    new THREE.Vector3(0, p1[0] - r1 * 0.3, p1[1] - r1 * 0.95),
    new THREE.Vector3(0, p1[0] + r1 * 0.7, p1[1] - r1 * 0.72)
  );
  return new THREE.CatmullRomCurve3(pts, true);
}

export function computeFullEngineTelemetry(
  crankDeg: number,
  rpm: number
): FullEngineTelemetrySnapshot {
  const d720 = ((crankDeg % 720) + 720) % 720;
  const thetaRad = (d720 * Math.PI) / 180;
  const R = 43.0;
  const L = 144.0;
  const lambda = R / L;
  const sinT = Math.sin(thetaRad);
  const cosT = Math.cos(thetaRad);
  const root = Math.sqrt(Math.max(0.01, 1 - lambda * lambda * sinT * sinT));
  const dispPmsMm = R * (1 - cosT) + L * (1 - root);
  const omega = (2 * Math.PI * rpm) / 60;
  const pistonVelMs = (omega * R * (sinT + (lambda * Math.sin(2 * thetaRad)) / (2 * root))) / 1000;

  const intakeLiftMm = d720 >= 0 && d720 <= 190 ? Math.sin((d720 / 190) * Math.PI) * 9.4 : 0;
  const exhaustLiftMm =
    d720 >= 530 && d720 <= 720 ? Math.sin(((d720 - 530) / 190) * Math.PI) * 9.1 : 0;

  const cylStrokes: [number, number, number, number] = [0, 0, 0, 0];
  let firingCylinder: number | null = null;
  let activeCylinder = 1;

  for (let i = 0; i < 4; i += 1) {
    const localDeg = (d720 - CYCLE_OFFSET_DEG[i] + 720) % 720;
    const strokeIdx = localDeg < 180 ? 0 : localDeg < 360 ? 1 : localDeg < 540 ? 2 : 3;
    cylStrokes[i] = strokeIdx;
    if (strokeIdx === 2) {
      activeCylinder = i + 1;
    }
    if (localDeg >= 350 && localDeg <= 405) {
      firingCylinder = i + 1;
    }
  }

  return {
    d720,
    activeCylinder,
    firingCylinder,
    cylStrokes,
    dispPmsMm,
    pistonVelMs,
    intakeLiftMm,
    exhaustLiftMm,
  };
}

export function buildFullEngineModel(
  mats: FullEngineMaterials,
  buildDetailedSparkPlug: () => { group: THREE.Group; sparkFlash: THREE.Mesh }
): FullEngineHandle {
  const root = new THREE.Group();
  const partGroups: Record<string, THREE.Object3D> = {};

  // Dedicated engine accent materials matching reference diagram
  const matGasketRed = new THREE.MeshStandardMaterial({
    color: 0xdc4a38,
    roughness: 0.65,
    metalness: 0.08,
  });
  const matEngineBlue = new THREE.MeshStandardMaterial({
    color: 0x2563eb,
    roughness: 0.38,
    metalness: 0.42,
  });
  const matBlockBlue = new THREE.MeshStandardMaterial({
    color: 0x3b82f6,
    roughness: 0.52,
    metalness: 0.35,
  });
  const matDistCapAmber = new THREE.MeshStandardMaterial({
    color: 0xd97706,
    transparent: true,
    opacity: 0.68,
    roughness: 0.28,
    metalness: 0.1,
  });
  const matTimingShield = new THREE.MeshStandardMaterial({
    color: 0x64748b,
    transparent: true,
    opacity: 0.34,
    depthWrite: false,
    roughness: 0.35,
    metalness: 0.45,
  });
  const matLeadWire = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.58,
    metalness: 0.12,
  });
  const matFilterOrange = new THREE.MeshStandardMaterial({
    color: 0xea580c,
    roughness: 0.38,
    metalness: 0.25,
  });

  // ===========================================================================
  // 1. VALVE COVER & GASKET (Tapa de culata / balancines + junta + tapón aceite)
  // ===========================================================================
  const valveCoverGroup = new THREE.Group();
  const coverShell = new THREE.Mesh(new THREE.BoxGeometry(2.58, 0.36, 0.86), matEngineBlue);
  coverShell.position.set(0, 1.44, -0.08);
  const coverCrown = new THREE.Mesh(new THREE.BoxGeometry(2.44, 0.1, 0.72), matEngineBlue);
  coverCrown.position.set(0, 1.64, -0.08);
  valveCoverGroup.add(coverShell, coverCrown);

  // Cooling ribs & 4 mounting fastener bosses along valve cover top
  for (let r = 0; r < 3; r += 1) {
    const rib = new THREE.Mesh(new THREE.BoxGeometry(2.38, 0.03, 0.045), mats.matChrome);
    rib.position.set(0, 1.7, -0.24 + r * 0.16);
    valveCoverGroup.add(rib);
  }
  CYL_XS.forEach((cx) => {
    const bolt = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.04, 6), mats.matChrome);
    bolt.position.set(cx, 1.7, 0.22);
    valveCoverGroup.add(bolt);
  });

  // Oil filler cap on front-left (-X)
  const oilNeck = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.1, 18), mats.matSteelDark);
  oilNeck.position.set(-0.98, 1.72, -0.08);
  const oilCap = new THREE.Mesh(new THREE.CylinderGeometry(0.135, 0.135, 0.06, 16), mats.matSteelDark);
  oilCap.position.set(-0.98, 1.78, -0.08);
  const oilCapGrip = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.04, 0.05), mats.matBrass);
  oilCapGrip.position.set(-0.98, 1.82, -0.08);
  valveCoverGroup.add(oilNeck, oilCap, oilCapGrip);

  // Valve cover perimeter gasket (Junta de la tapa de culata)
  const vcGasketF = new THREE.Mesh(new THREE.BoxGeometry(2.62, 0.025, 0.06), matGasketRed);
  vcGasketF.position.set(0, 1.245, 0.34);
  const vcGasketB = vcGasketF.clone();
  vcGasketB.position.z = -0.5;
  const vcGasketL = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.025, 0.88), matGasketRed);
  vcGasketL.position.set(-1.28, 1.245, -0.08);
  const vcGasketR = vcGasketL.clone();
  vcGasketR.position.x = 1.28;
  valveCoverGroup.add(vcGasketF, vcGasketB, vcGasketL, vcGasketR);

  // ===========================================================================
  // 2. ROCKER SHAFT, 8 ROCKER ARMS, 8 VALVE SPRINGS & 8 PUSHRODS
  // ===========================================================================
  const rockerValvetrainGroup = new THREE.Group();
  const rockerShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, 2.48, 16), mats.matChrome);
  rockerShaft.rotation.z = Math.PI / 2;
  rockerShaft.position.set(0, 1.38, -0.14);
  rockerValvetrainGroup.add(rockerShaft);

  // 5 rocker shaft pedestals
  [-1.2, -0.64, 0, 0.64, 1.2].forEach((px) => {
    const ped = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.24, 0.11), mats.matAluminum);
    ped.position.set(px, 1.26, -0.14);
    rockerValvetrainGroup.add(ped);
  });

  const sharedSpringGeo = createHelixSpringGeo(0.24, 5.5, 0.056);
  const rockerPivots: THREE.Group[] = []; // 8 rockers: [cyl0_in, cyl0_ex, cyl1_in, ...]
  const springMeshes: THREE.Mesh[] = [];
  const springRetainers: THREE.Mesh[] = [];
  const pushrodMeshes: THREE.Mesh[] = [];
  const valveXs: number[] = [];

  CYL_XS.forEach((cx) => {
    [cx - 0.105, cx + 0.105].forEach((vx) => {
      valveXs.push(vx);

      // Rocker Arm Pivot at (vx, 1.38, -0.14)
      const rPivot = new THREE.Group();
      rPivot.position.set(vx, 1.38, -0.14);
      const rHub = new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.058, 0.055, 14), mats.matSteelDark);
      rHub.rotation.z = Math.PI / 2;
      const rArm = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.055, 0.36), mats.matAluminum);
      rArm.position.set(0, 0.01, -0.01);
      // Valve contact nose at +Z (+0.16 from shaft -> z = +0.02)
      const rNose = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.028, 0.04, 10), mats.matChrome);
      rNose.position.set(0, -0.025, 0.16);
      // Pushrod adjuster screw at -Z (-0.18 from shaft -> z = -0.32)
      const rScrew = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.08, 8), mats.matBrass);
      rScrew.position.set(0, 0.02, -0.18);
      rPivot.add(rHub, rArm, rNose, rScrew);
      rockerValvetrainGroup.add(rPivot);
      rockerPivots.push(rPivot);

      // Helical Valve Spring sitting on head deck (y = 1.07..1.31) at (vx, 1.07, 0.02)
      const spring = new THREE.Mesh(sharedSpringGeo, mats.matChrome);
      spring.position.set(vx, 1.07, 0.02);
      const retainer = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.056, 0.028, 14), mats.matSteelDark);
      retainer.position.set(vx, 1.31, 0.02);
      rockerValvetrainGroup.add(spring, retainer);
      springMeshes.push(spring);
      springRetainers.push(retainer);

      // Pushrod (Empujador) at (vx, y, -0.32) from camshaft tappet up to rocker tail
      const tappet = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.09, 10), mats.matChrome);
      tappet.position.set(vx, 0.18, -0.32);
      const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 1.12, 8), mats.matChrome);
      rod.position.set(vx, 0.78, -0.32);
      rod.userData.baseY = 0.78;
      tappet.userData.baseY = 0.18;
      rockerValvetrainGroup.add(tappet, rod);
      pushrodMeshes.push(rod);
    });
  });

  // ===========================================================================
  // 3. CYLINDER HEAD & HEAD GASKET (Culata + Junta de la culata)
  // ===========================================================================
  const headGroup = new THREE.Group();
  // Main aluminum head casting (with front cutaway cutouts along +Z so valve stems & plugs stay clear)
  const headCore = new THREE.Mesh(new THREE.BoxGeometry(2.62, 0.54, 0.62), mats.matAluminum);
  headCore.position.set(0, 0.8, -0.11);
  const headTopDeck = new THREE.Mesh(new THREE.BoxGeometry(2.62, 0.14, 0.86), mats.matAluminum);
  headTopDeck.position.set(0, 1.12, -0.08);
  headGroup.add(headCore, headTopDeck);

  // Port bosses on Intake (-Z) and Exhaust (+Z) faces + cooling passage end plugs
  CYL_XS.forEach((cx) => {
    const inPort = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.14, 14), mats.matIntakeBlue);
    inPort.rotation.x = Math.PI / 2;
    inPort.position.set(cx - 0.08, 0.82, -0.44);
    const exPort = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.105, 0.14, 14), mats.matExhaustRed);
    exPort.rotation.x = Math.PI / 2;
    exPort.position.set(cx + 0.08, 0.84, 0.25);
    headGroup.add(inPort, exPort);
  });

  // Head Gasket (Junta de la culata) between block (y=0.45) and head (y=0.53)
  const headGasketPlate = new THREE.Mesh(new THREE.BoxGeometry(2.64, 0.028, 0.88), matGasketRed);
  headGasketPlate.position.set(0, 0.49, -0.06);
  headGroup.add(headGasketPlate);
  CYL_XS.forEach((cx) => {
    const fireRing = new THREE.Mesh(new THREE.TorusGeometry(0.23, 0.016, 8, 24), mats.matCopper);
    fireRing.rotation.x = Math.PI / 2;
    fireRing.position.set(cx, 0.506, 0);
    headGroup.add(fireRing);
  });

  // ===========================================================================
  // 4. 8 VALVES + 4 COMBUSTION CHAMBER GAS VOLUMES (1-3-4-2)
  // ===========================================================================
  const valvesGroup = new THREE.Group();
  const valveSliders: THREE.Group[] = [];
  const gasMeshes: THREE.Mesh[] = [];
  const gasMaterials: THREE.MeshStandardMaterial[] = [];

  CYL_XS.forEach((cx) => {
    // Intake (blue) & Exhaust (red) poppet valves
    [
      { x: cx - 0.105, mat: mats.matIntakeBlue },
      { x: cx + 0.105, mat: mats.matExhaustRed },
    ].forEach(({ x, mat }) => {
      const vSlide = new THREE.Group();
      vSlide.position.set(x, 0.86, 0.02);
      const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.72, 10), mat);
      stem.position.y = 0.09;
      const headCone = new THREE.Mesh(new THREE.ConeGeometry(0.082, 0.055, 16), mat);
      headCone.position.y = -0.27;
      const faceDisc = new THREE.Mesh(new THREE.CylinderGeometry(0.084, 0.084, 0.018, 16), mat);
      faceDisc.position.y = -0.3;
      vSlide.add(stem, headCone, faceDisc);
      valvesGroup.add(vSlide);
      valveSliders.push(vSlide);
    });

    // Dynamic Combustion Chamber Gas Volume (open cylinder section inside bore)
    const gMat = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.45,
      depthWrite: false,
      roughness: 0.3,
      emissive: 0x0ea5e9,
      emissiveIntensity: 0.3,
    });
    const gasMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.205, 0.205, 1, 18), gMat);
    gasMesh.position.set(cx, 0.3, 0);
    valvesGroup.add(gasMesh);
    gasMeshes.push(gasMesh);
    gasMaterials.push(gMat);
  });

  // ===========================================================================
  // 5. INTAKE & EXHAUST MANIFOLDS + GASKETS
  // ===========================================================================
  const manifoldsGroup = new THREE.Group();
  const intakeSubGroup = new THREE.Group();
  const exhaustSubGroup = new THREE.Group();
  manifoldsGroup.add(intakeSubGroup, exhaustSubGroup);

  // Intake Manifold (-Z rear side, rising up to plenum so clearly visible behind head)
  const intakeMat = mats.matAluminum;
  const intakeFlange = new THREE.Mesh(new THREE.BoxGeometry(2.34, 0.18, 0.05), intakeMat);
  intakeFlange.position.set(0, 0.82, -0.5);
  const intakeGasket = new THREE.Mesh(new THREE.BoxGeometry(2.36, 0.19, 0.025), matGasketRed);
  intakeGasket.position.set(0, 0.82, -0.465);
  const plenum = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 2.18, 18), intakeMat);
  plenum.rotation.z = Math.PI / 2;
  plenum.position.set(0, 1.18, -0.78);
  const throttleBody = new THREE.Mesh(new THREE.CylinderGeometry(0.125, 0.125, 0.24, 18), mats.matBrass);
  throttleBody.rotation.z = Math.PI / 2;
  throttleBody.position.set(-1.18, 1.18, -0.78);
  intakeSubGroup.add(intakeFlange, intakeGasket, plenum, throttleBody);

  CYL_XS.forEach((cx) => {
    const runnerCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(cx - 0.06, 0.82, -0.5),
      new THREE.Vector3(cx - 0.04, 0.96, -0.68),
      new THREE.Vector3(cx, 1.18, -0.78),
    ]);
    const runner = new THREE.Mesh(new THREE.TubeGeometry(runnerCurve, 14, 0.072, 10, false), intakeMat);
    intakeSubGroup.add(runner);
  });

  // Exhaust Manifold (+Z front-upper side, swept neatly along head height above cutaway windows!)
  const exhaustFlange = new THREE.Mesh(new THREE.BoxGeometry(2.32, 0.15, 0.045), mats.matCastIron);
  exhaustFlange.position.set(0, 0.84, 0.34);
  const exhaustGasket = new THREE.Mesh(new THREE.BoxGeometry(2.34, 0.16, 0.022), matGasketRed);
  exhaustGasket.position.set(0, 0.84, 0.308);
  const exCollectorPipe = new THREE.Mesh(new THREE.CylinderGeometry(0.088, 0.098, 1.55, 16), mats.matCopper);
  exCollectorPipe.rotation.z = Math.PI / 2;
  exCollectorPipe.position.set(0.62, 0.68, 0.64);
  const exOutletFlange = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.24, 0.24), mats.matSteelDark);
  exOutletFlange.position.set(1.42, 0.68, 0.64);
  exhaustSubGroup.add(exhaustFlange, exhaustGasket, exCollectorPipe, exOutletFlange);

  CYL_XS.forEach((cx) => {
    const hCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(cx + 0.06, 0.84, 0.35),
      new THREE.Vector3(cx + 0.08, 0.8, 0.56),
      new THREE.Vector3(Math.max(cx + 0.14, -0.1), 0.68, 0.64),
    ]);
    const headerTube = new THREE.Mesh(new THREE.TubeGeometry(hCurve, 14, 0.058, 10, false), mats.matCopper);
    exhaustSubGroup.add(headerTube);
  });

  // ===========================================================================
  // 6. DISTRIBUTOR, ROTOR, HT LEADS, 4 SPARK PLUGS & FUEL PUMP
  // ===========================================================================
  const ignitionFuelGroup = new THREE.Group();

  // Distributor mounted on front-left (-X) at camshaft/auxiliary drive
  const distMount = new THREE.Group();
  distMount.position.set(-1.38, 0.68, 0.38);
  distMount.rotation.z = 0.22;
  const distShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.052, 0.34, 14), mats.matAluminum);
  const distORing = new THREE.Mesh(new THREE.TorusGeometry(0.064, 0.012, 8, 18), matGasketRed);
  distORing.rotation.x = Math.PI / 2;
  distORing.position.y = -0.08;
  const distBody = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.11, 0.18, 18), mats.matAluminum);
  distBody.position.y = 0.16;
  const distCap = new THREE.Mesh(new THREE.CylinderGeometry(0.135, 0.145, 0.22, 18), matDistCapAmber);
  distCap.position.y = 0.36;
  const distCenterTower = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.03, 0.08, 12), mats.matSteelDark);
  distCenterTower.position.y = 0.5;
  distMount.add(distShaft, distORing, distBody, distCap, distCenterTower);

  // Spinning Distributor Rotor inside cap (rotates 2:1 with camshaft!)
  const distRotor = new THREE.Group();
  distRotor.position.y = 0.31;
  const rotorArm = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.03, 0.18), mats.matBrass);
  rotorArm.position.z = 0.045;
  distRotor.add(rotorArm);
  distMount.add(distRotor);
  ignitionFuelGroup.add(distMount);

  // 4 cap terminal towers + HT leads routing cleanly to each of the 4 spark plugs
  const capTowerOffsets: [number, number][] = [
    [-0.08, 0.08], // Cyl 1
    [0.08, 0.08], // Cyl 2
    [0.08, -0.08], // Cyl 3
    [-0.08, -0.08], // Cyl 4
  ];

  const engineSparkFlashes: THREE.Mesh[] = [];
  CYL_XS.forEach((cx, idx) => {
    const { group: plugG, sparkFlash } = buildDetailedSparkPlug();
    plugG.scale.setScalar(0.36);
    // Seated in head front-side angled slightly outward so fully visible & tip inside chamber
    plugG.position.set(cx - 0.05, 0.72, 0.19);
    plugG.rotation.x = 0.42;
    ignitionFuelGroup.add(plugG);
    engineSparkFlashes.push(sparkFlash);

    const [tx, tz] = capTowerOffsets[idx];
    const tower = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.02, 0.07, 10), mats.matSteelDark);
    tower.position.set(tx, 0.49, tz);
    distMount.add(tower);

    // Curved HT cable from distributor tower to spark plug boot
    const startPt = new THREE.Vector3(-1.49 + tx, 1.17, 0.38 + tz);
    const midPt = new THREE.Vector3((startPt.x + cx) * 0.5, 1.24 + idx * 0.035, 0.42 + idx * 0.02);
    const endPt = new THREE.Vector3(cx - 0.05, 0.96, 0.29);
    const cableCurve = new THREE.CatmullRomCurve3([startPt, midPt, endPt]);
    const cable = new THREE.Mesh(new THREE.TubeGeometry(cableCurve, 18, 0.015, 7, false), matLeadWire);
    ignitionFuelGroup.add(cable);
  });

  // Mechanical Fuel Pump (Bomba de combustible) on block left-rear side
  const fuelPump = new THREE.Group();
  fuelPump.position.set(-1.32, 0.16, -0.45);
  const fpBody = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.12, 0.16, 16), mats.matAluminum);
  const fpDiaphragm = new THREE.Mesh(new THREE.CylinderGeometry(0.135, 0.135, 0.04, 16), mats.matBrass);
  fpDiaphragm.position.y = 0.06;
  const fpCap = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.11, 0.09, 14), mats.matChrome);
  fpCap.position.y = 0.12;
  fuelPump.add(fpBody, fpDiaphragm, fpCap);
  ignitionFuelGroup.add(fuelPump);

  // ===========================================================================
  // 7. 4-CYLINDER CUTAWAY BLOCK, WATER PUMP & OIL FILTER
  // ===========================================================================
  const blockGroup = new THREE.Group();

  // Rear block wall (-Z), end walls (-X / +X), and top deck webs
  const blockBack = new THREE.Mesh(new THREE.BoxGeometry(2.6, 1.26, 0.34), matBlockBlue);
  blockBack.position.set(0, -0.18, -0.32);
  const blockEndL = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.26, 0.78), matBlockBlue);
  blockEndL.position.set(-1.28, -0.18, -0.06);
  const blockEndR = blockEndL.clone();
  blockEndR.position.x = 1.28;
  const blockDeckTop = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.08, 0.78), mats.matAluminum);
  blockDeckTop.position.set(0, 0.43, -0.06);
  blockGroup.add(blockBack, blockEndL, blockEndR, blockDeckTop);

  // 4 Cutaway Cylinder Liners + inter-cylinder webs + coolant jackets
  CYL_XS.forEach((cx, idx) => {
    const liner = new THREE.Mesh(
      new THREE.CylinderGeometry(0.23, 0.23, 0.88, 24, 1, true, Math.PI * 0.28, Math.PI * 1.44),
      mats.matCastIron
    );
    liner.material.side = THREE.DoubleSide;
    liner.position.set(cx, 0.01, 0);
    blockGroup.add(liner);

    // Coolant jacket green strip visible in cutaway walls
    const jacket = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.66, 0.16), mats.matCoolant);
    jacket.position.set(cx + 0.29, 0.04, 0.04);
    if (idx < 3) blockGroup.add(jacket);

    // Lower main bearing bulkhead saddle
    const bulkhead = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.46, 0.72), mats.matCastIron);
    bulkhead.position.set(cx - 0.32, -0.78, -0.04);
    blockGroup.add(bulkhead);
  });
  const endBulkhead = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.46, 0.72), mats.matCastIron);
  endBulkhead.position.set(1.28, -0.78, -0.04);
  blockGroup.add(endBulkhead);

  // Water Pump (Bomba de agua) + Gasket on front (-X) upper block
  const waterPump = new THREE.Group();
  waterPump.position.set(-1.42, 0.08, 0.05);
  const wpGasket = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.28, 0.28), matGasketRed);
  wpGasket.position.x = 0.05;
  const wpHousing = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.17, 0.14, 18), mats.matAluminum);
  wpHousing.rotation.z = Math.PI / 2;
  const wpNose = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.055, 0.14, 14), mats.matChrome);
  wpNose.rotation.z = Math.PI / 2;
  wpNose.position.x = -0.11;
  const wpPulley = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.05, 20), mats.matSteelDark);
  wpPulley.rotation.z = Math.PI / 2;
  wpPulley.position.x = -0.18;
  waterPump.add(wpGasket, wpHousing, wpNose, wpPulley);
  blockGroup.add(waterPump);

  // Spin-on Oil Filter (Filtro de aceite) on lower front-right block side
  const oilFilter = new THREE.Group();
  oilFilter.position.set(0.68, -0.45, 0.46);
  oilFilter.rotation.x = 0.65;
  const filterBoss = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.1, 0.08, 16), mats.matAluminum);
  const filterCan = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.24, 20), matFilterOrange);
  filterCan.position.y = 0.15;
  oilFilter.add(filterBoss, filterCan);
  blockGroup.add(oilFilter);

  // ===========================================================================
  // 8. TIMING ASSEMBLY: CAMSHAFT (8 LOBES), SPROCKETS, CHAIN, COVER & CRANK PULLEY
  // ===========================================================================
  const timingGroup = new THREE.Group();

  // Camshaft running along X at (x, 0.02, -0.32) rotating at exact 1:2 crankshaft speed
  const camShaftRotor = new THREE.Group();
  camShaftRotor.position.set(0, 0.02, -0.32);
  const camBar = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 2.74, 16), mats.matSteelDark);
  camBar.rotation.z = Math.PI / 2;
  camShaftRotor.add(camBar);

  const lobeGeo = createLobeGeoXAxis(0.068);
  CYL_XS.forEach((cx, cylIdx) => {
    const off = CYCLE_OFFSET_DEG[cylIdx];
    // Intake lobe peaks at local 95° crank (47.5° cam), Exhaust lobe peaks at local 625° crank
    const inPhaseRad = -((off + 95) * 0.5 * Math.PI) / 180;
    const exPhaseRad = -((off + 625) * 0.5 * Math.PI) / 180;

    const inLobe = new THREE.Mesh(lobeGeo, mats.matChrome);
    inLobe.position.x = cx - 0.105;
    inLobe.rotation.x = inPhaseRad;

    const exLobe = new THREE.Mesh(lobeGeo, mats.matChrome);
    exLobe.position.x = cx + 0.105;
    exLobe.rotation.x = exPhaseRad;

    camShaftRotor.add(inLobe, exLobe);
  });

  // Camshaft Timing Sprocket (2x radius of crank sprocket -> exact 2:1 tooth ratio)
  const camSprocket = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.065, 28), mats.matSteelDark);
  camSprocket.rotation.z = Math.PI / 2;
  camSprocket.position.x = -1.42;
  camShaftRotor.add(camSprocket);
  for (let t = 0; t < 16; t += 1) {
    const a = (t / 16) * Math.PI * 2;
    const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.035, 0.035), mats.matChrome);
    spoke.position.set(-1.42, Math.cos(a) * 0.245, Math.sin(a) * 0.245);
    spoke.rotation.x = a;
    camShaftRotor.add(spoke);
  }
  timingGroup.add(camShaftRotor);

  // Crankshaft Timing Sprocket + Harmonic Balancer / Belt Pulley at front (-X)
  const crankSprocketRotor = new THREE.Group();
  crankSprocketRotor.position.set(-1.42, CRANK_Y, 0);
  const crankGear = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.065, 20), mats.matChrome);
  crankGear.rotation.z = Math.PI / 2;
  crankSprocketRotor.add(crankGear);
  for (let t = 0; t < 8; t += 1) {
    const a = (t / 8) * Math.PI * 2;
    const tooth = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.032, 0.032), mats.matBrass);
    tooth.position.set(0, Math.cos(a) * 0.128, Math.sin(a) * 0.128);
    tooth.rotation.x = a;
    crankSprocketRotor.add(tooth);
  }
  const frontDamperPulley = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.21, 0.09, 24), mats.matSteelDark);
  frontDamperPulley.rotation.z = Math.PI / 2;
  frontDamperPulley.position.x = -0.26;
  const pulleyBolts = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.11, 6), mats.matChrome);
  pulleyBolts.rotation.z = Math.PI / 2;
  pulleyBolts.position.x = -0.26;
  crankSprocketRotor.add(frontDamperPulley, pulleyBolts);
  timingGroup.add(crankSprocketRotor);

  // Timing Chain / Belt Loop wrapping Cam Sprocket + Crank Sprocket + Tensioner
  const chainCurve = createBeltLoopCurve([0.02, -0.32], 0.255, [CRANK_Y, 0], 0.135);
  const timingChain = new THREE.Mesh(new THREE.TubeGeometry(chainCurve, 56, 0.028, 8, true), mats.matBrass);
  timingChain.position.x = -1.42;
  const tensionerRoller = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.06, 16), mats.matRedPaint);
  tensionerRoller.rotation.z = Math.PI / 2;
  tensionerRoller.position.set(-1.42, -0.38, 0.05);
  timingGroup.add(timingChain, tensionerRoller);

  // Semi-transparent Timing Cover (Tapa de distribución) so chain & gears are clearly visible
  const timingCover = new THREE.Mesh(new THREE.BoxGeometry(0.11, 1.18, 0.72), matTimingShield);
  timingCover.position.set(-1.55, -0.34, -0.14);
  timingGroup.add(timingCover);

  // ===========================================================================
  // 9. 4 PISTONS (CROWN, 3 RINGS, WRIST PIN) + 4 ARTICULATED CONRODS
  // ===========================================================================
  const pistonsRodsGroup = new THREE.Group();
  const pistonGroups: THREE.Group[] = [];
  const rodGroups: THREE.Group[] = [];

  CYL_XS.forEach((cx) => {
    // Piston assembly
    const pGroup = new THREE.Group();
    pGroup.position.set(cx, 0, 0);

    const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.215, 0.215, 0.21, 24), mats.matPistonAlloy);
    crown.position.y = 0.125;
    const skirtL = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.18, 0.32), mats.matAluminum);
    skirtL.position.set(-0.14, -0.02, 0);
    const skirtR = skirtL.clone();
    skirtR.position.x = 0.14;
    const wristPin = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.052, 0.36, 16), mats.matChrome);
    wristPin.rotation.z = Math.PI / 2;
    pGroup.add(crown, skirtL, skirtR, wristPin);

    // 3 Piston Rings (2 compression + 1 oil control ring)
    [0.19, 0.145, 0.095].forEach((ry, rIdx) => {
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(0.218, 0.011, 6, 24),
        rIdx === 2 ? mats.matCopper : mats.matSteelDark
      );
      ring.rotation.x = Math.PI / 2;
      ring.position.y = ry;
      pGroup.add(ring);
    });

    pistonsRodsGroup.add(pGroup);
    pistonGroups.push(pGroup);

    // Articulated Connecting Rod (Biela perfil H) centered at origin along +Y
    const rGroup = new THREE.Group();
    const shank = new THREE.Mesh(new THREE.BoxGeometry(0.072, ROD_L - 0.14, 0.058), mats.matAluminum);
    const web = new THREE.Mesh(new THREE.BoxGeometry(0.096, ROD_L - 0.18, 0.022), mats.matCastIron);
    const bigEnd = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.095, 18), mats.matAluminum);
    bigEnd.rotation.z = Math.PI / 2;
    bigEnd.position.y = -ROD_L / 2;
    const smallEnd = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.068, 0.085, 16), mats.matBrass);
    smallEnd.rotation.z = Math.PI / 2;
    smallEnd.position.y = ROD_L / 2;
    const rodBoltL = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.11, 8), mats.matSteelDark);
    rodBoltL.position.set(0, -ROD_L / 2 - 0.03, 0.095);
    const rodBoltR = rodBoltL.clone();
    rodBoltR.position.z = -0.095;
    rGroup.add(shank, web, bigEnd, smallEnd, rodBoltL, rodBoltR);
    pistonsRodsGroup.add(rGroup);
    rodGroups.push(rGroup);
  });

  // ===========================================================================
  // 10. 4-THROW CRANKSHAFT & TOOTHED FLYWHEEL (Cigüeñal y Volante con corona)
  // ===========================================================================
  const crankFlywheelGroup = new THREE.Group();
  const crankRoot = new THREE.Group();
  crankRoot.position.set(0, CRANK_Y, 0);
  const crankRotor = new THREE.Group();
  crankRoot.add(crankRotor);

  // Main axis & 5 main journals
  const mainAxis = new THREE.Mesh(new THREE.CylinderGeometry(0.078, 0.078, 2.9, 18), mats.matCrankPurple);
  mainAxis.rotation.z = Math.PI / 2;
  crankRotor.add(mainAxis);

  // 4 Crankpins + counterweight webs (0°, 180°, 180°, 0°)
  CYL_XS.forEach((cx, idx) => {
    const dir = THROW_RAD[idx] === 0 ? 1 : -1;
    const pin = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.068, 0.14, 16), mats.matChrome);
    pin.rotation.z = Math.PI / 2;
    pin.position.set(cx, dir * CRANK_R, 0);
    crankRotor.add(pin);

    [-0.12, 0.12].forEach((dx) => {
      const web = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.34, 0.22), mats.matCrankPurple);
      web.position.set(cx + dx, dir * (CRANK_R * 0.35), 0);
      const cw = new THREE.Mesh(
        new THREE.CylinderGeometry(0.21, 0.21, 0.055, 16, 1, false, -0.8, 1.6),
        mats.matSteelDark
      );
      cw.rotation.z = Math.PI / 2;
      cw.rotation.x = dir > 0 ? Math.PI : 0;
      cw.position.set(cx + dx, -dir * 0.06, 0);
      crankRotor.add(web, cw);
    });
  });

  // Flywheel + Starter Ring Gear (Volante de inercia + Corona dentada) at rear (+X)
  const flywheelGroup = new THREE.Group();
  flywheelGroup.position.set(1.52, 0, 0);
  const fwDisc = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.56, 0.09, 32), mats.matSteelDark);
  fwDisc.rotation.z = Math.PI / 2;
  const fwClutchFace = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.11, 28), mats.matChrome);
  fwClutchFace.rotation.z = Math.PI / 2;
  const fwHub = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.15, 18), mats.matBrass);
  fwHub.rotation.z = Math.PI / 2;
  flywheelGroup.add(fwDisc, fwClutchFace, fwHub);

  // Ring gear teeth around flywheel perimeter
  for (let t = 0; t < 36; t += 1) {
    const a = (t / 36) * Math.PI * 2;
    const tooth = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.042, 0.042), mats.matBrass);
    tooth.position.set(-0.015, Math.cos(a) * 0.575, Math.sin(a) * 0.575);
    tooth.rotation.x = a;
    flywheelGroup.add(tooth);
  }
  crankRotor.add(flywheelGroup);
  crankFlywheelGroup.add(crankRoot);

  // ===========================================================================
  // 11. OIL PAN, GASKET, DRAIN PLUG & OIL PUMP WITH PICKUP STRAINER
  // ===========================================================================
  const oilPanPumpGroup = new THREE.Group();
  const oilPanGasket = new THREE.Mesh(new THREE.BoxGeometry(2.62, 0.025, 0.84), matGasketRed);
  oilPanGasket.position.set(0, -1.03, -0.05);

  const panRim = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.08, 0.82), mats.matSteelDark);
  panRim.position.set(0, -1.08, -0.05);
  const panSump = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.36, 0.72), mats.matSteelDark);
  panSump.position.set(0.28, -1.3, -0.05);
  const panShallow = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.18, 0.72), mats.matSteelDark);
  panShallow.position.set(-0.85, -1.21, -0.05);

  // Drain plug + copper crush washer underneath sump
  const drainWasher = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.015, 16), mats.matCopper);
  drainWasher.position.set(0.62, -1.49, -0.05);
  const drainBolt = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, 0.05, 6), mats.matBrass);
  drainBolt.position.set(0.62, -1.52, -0.05);

  // Internal Oil Pump + Angled Pickup Tube + Strainer (Bomba de aceite y filtro colador)
  const oilPumpUnit = new THREE.Group();
  oilPumpUnit.position.set(-0.92, -0.96, 0.14);
  const opBody = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.12, 16), mats.matAluminum);
  const pickupCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, -0.05, 0),
    new THREE.Vector3(0.32, -0.26, -0.08),
    new THREE.Vector3(0.75, -0.38, -0.14),
  ]);
  const pickupTube = new THREE.Mesh(new THREE.TubeGeometry(pickupCurve, 14, 0.028, 8, false), mats.matChrome);
  const strainerBell = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.14, 0.075, 18), mats.matBrass);
  strainerBell.position.set(0.78, -0.39, -0.14);
  oilPumpUnit.add(opBody, pickupTube, strainerBell);

  oilPanPumpGroup.add(oilPanGasket, panRim, panSump, panShallow, drainWasher, drainBolt, oilPumpUnit);

  // Register all separable part groups
  partGroups.valveCover = valveCoverGroup;
  partGroups.rockerValvetrain = rockerValvetrainGroup;
  partGroups.head = headGroup;
  partGroups.valves = valvesGroup;
  partGroups.manifolds = manifoldsGroup;
  partGroups.ignitionFuel = ignitionFuelGroup;
  partGroups.block = blockGroup;
  partGroups.timing = timingGroup;
  partGroups.pistonsRods = pistonsRodsGroup;
  partGroups.crankFlywheel = crankFlywheelGroup;
  partGroups.oilPanPump = oilPanPumpGroup;

  root.add(
    valveCoverGroup,
    rockerValvetrainGroup,
    headGroup,
    valvesGroup,
    manifoldsGroup,
    ignitionFuelGroup,
    blockGroup,
    timingGroup,
    pistonsRodsGroup,
    crankFlywheelGroup,
    oilPanPumpGroup
  );

  // ===========================================================================
  // SYNCHRONIZED PER-FRAME 4-STROKE KINEMATICS (1 - 3 - 4 - 2)
  // ===========================================================================
  const update = (crankDeg: number, smoothExplode: number, nowMs: number) => {
    const d720 = ((crankDeg % 720) + 720) % 720;
    const theta = (d720 * Math.PI) / 180;

    // Exploded view offsets calibrated so all 11 subsystems separate cleanly in frame
    valveCoverGroup.position.set(0, smoothExplode * 0.92, 0);
    rockerValvetrainGroup.position.set(0, smoothExplode * 0.62, 0);
    headGroup.position.set(0, smoothExplode * 0.36, 0);
    valvesGroup.position.set(0, smoothExplode * 0.46, 0);
    manifoldsGroup.position.set(0, smoothExplode * 0.34, 0);
    intakeSubGroup.position.z = -smoothExplode * 0.58;
    exhaustSubGroup.position.z = smoothExplode * 0.58;

    ignitionFuelGroup.position.set(-smoothExplode * 0.35, smoothExplode * 0.48, smoothExplode * 0.32);
    blockGroup.position.set(0, 0, -smoothExplode * 0.16);
    timingGroup.position.set(-smoothExplode * 0.58, 0, 0);
    pistonsRodsGroup.position.set(0, smoothExplode * 0.14, smoothExplode * 0.42);
    crankRoot.position.set(0, CRANK_Y - smoothExplode * 0.34, 0);
    flywheelGroup.position.x = 1.52 + smoothExplode * 0.45;
    oilPanPumpGroup.position.set(0, -smoothExplode * 0.78, 0);

    // 1. Crankshaft + Crank Sprocket + Flywheel rotation around X
    crankRotor.rotation.x = theta;
    crankSprocketRotor.rotation.x = theta;

    // 2. Camshaft + Cam Sprocket + Distributor Rotor rotation (exact 1:2 ratio)
    const camTheta = theta * 0.5;
    camShaftRotor.rotation.x = camTheta;
    distRotor.rotation.y = -camTheta;

    // 3. Per-Cylinder Pistons, Connecting Rods, Valves, Springs, Rockers, Gases & Sparks
    for (let i = 0; i < 4; i += 1) {
      const cx = CYL_XS[i];
      const cylTheta = theta + THROW_RAD[i];

      // Crankpin coordinates in engine space (X fixed at cx, Y/Z revolving around crank axis)
      const pinY = CRANK_Y + CRANK_R * Math.cos(cylTheta);
      const pinZ = CRANK_R * Math.sin(cylTheta);
      const wristY = CRANK_Y + CRANK_R * Math.cos(cylTheta) + Math.sqrt(ROD_L * ROD_L - pinZ * pinZ);

      // Update piston position
      pistonGroups[i].position.set(cx, wristY, 0);

      // Update connecting rod bridging crankpin -> wrist pin (zero heap allocation)
      _vCrank.set(cx, pinY, pinZ);
      _vWrist.set(cx, wristY, 0);
      _vDir.subVectors(_vWrist, _vCrank);
      rodGroups[i].position.copy(_vCrank).addScaledVector(_vDir, 0.5);
      rodGroups[i].quaternion.setFromUnitVectors(_vUp, _vDir.normalize());

      // Local 4-stroke cycle phase for firing order 1 - 3 - 4 - 2
      const localDeg = (d720 - CYCLE_OFFSET_DEG[i] + 720) % 720;

      // Intake & Exhaust valve lifts
      const inLift = localDeg >= 0 && localDeg <= 190 ? Math.sin((localDeg / 190) * Math.PI) * 0.115 : 0;
      const exLift =
        localDeg >= 530 && localDeg <= 720 ? Math.sin(((localDeg - 530) / 190) * Math.PI) * 0.115 : 0;

      const inIdx = i * 2;
      const exIdx = i * 2 + 1;

      // Valves move downward (-Y)
      valveSliders[inIdx].position.y = 0.86 - inLift;
      valveSliders[exIdx].position.y = 0.86 - exLift;

      // Helical valve springs compress dynamically from their base seat (y=1.07)
      const inSpringScale = Math.max(0.5, 1 - inLift * 3.8);
      const exSpringScale = Math.max(0.5, 1 - exLift * 3.8);
      springMeshes[inIdx].scale.y = inSpringScale;
      springMeshes[exIdx].scale.y = exSpringScale;
      springRetainers[inIdx].position.y = 1.07 + 0.24 * inSpringScale;
      springRetainers[exIdx].position.y = 1.07 + 0.24 * exSpringScale;

      // Rocker arms pivot cleanly (-X tilts +Z valve tip down while lifting -Z pushrod tail up)
      rockerPivots[inIdx].rotation.x = -inLift * 4.4;
      rockerPivots[exIdx].rotation.x = -exLift * 4.4;

      // Pushrods lift upward with cam lobe
      pushrodMeshes[inIdx].position.y = (pushrodMeshes[inIdx].userData.baseY as number) + inLift * 0.9;
      pushrodMeshes[exIdx].position.y = (pushrodMeshes[exIdx].userData.baseY as number) + exLift * 0.9;

      // Spark plug ignition flash near TDC combustion (350°..405° local phase)
      const firing = localDeg >= 350 && localDeg <= 405;
      engineSparkFlashes[i].visible = firing;
      if (firing) {
        engineSparkFlashes[i].scale.setScalar(0.85 + Math.sin(nowMs * 0.06 + i) * 0.35);
      }

      // Dynamic chamber gas volume between piston crown top and head deck
      const headRoofY = 0.52;
      const pistonTopY = wristY + 0.23;
      const gasH = Math.max(0.05, headRoofY - pistonTopY);
      gasMeshes[i].scale.y = gasH;
      gasMeshes[i].position.y = pistonTopY + gasH / 2;

      const gMat = gasMaterials[i];
      if (localDeg < 180) {
        gMat.color.setHex(0x38bdf8);
        gMat.emissive.setHex(0x0284c7);
        gMat.opacity = 0.42;
      } else if (localDeg < 360) {
        gMat.color.setHex(0x84cc16);
        gMat.emissive.setHex(0x4d7c0f);
        gMat.opacity = 0.52;
      } else if (localDeg < 540) {
        gMat.color.setHex(0xf97316);
        gMat.emissive.setHex(0xea580c);
        gMat.opacity = localDeg < 420 ? 0.8 : 0.46;
      } else {
        gMat.color.setHex(0x94a3b8);
        gMat.emissive.setHex(0x475569);
        gMat.opacity = 0.35;
      }
    }
  };

  return { root, partGroups, update };
}
