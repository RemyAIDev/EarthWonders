import * as THREE from "three";
import { type SurfaceKit } from "../surfaces";

function makeStainlessCladdingTexture(): THREE.CanvasTexture {
  const w = 512;
  const h = 512;
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const g = c.getContext("2d")!;

  const grad = g.createLinearGradient(0, 0, w, h);
  grad.addColorStop(0, "#cfd8e3");
  grad.addColorStop(0.5, "#e2e8f0");
  grad.addColorStop(1, "#b8c4d4");
  g.fillStyle = grad;
  g.fillRect(0, 0, w, h);

  // Vertical standing-seam stainless cladding ribs
  const cols = 16;
  const cw = w / cols;
  for (let i = 0; i < cols; i++) {
    const x = i * cw;
    g.fillStyle = "rgba(30, 41, 59, 0.32)";
    g.fillRect(x, 0, 2, h);
    g.fillStyle = "rgba(255, 255, 255, 0.65)";
    g.fillRect(x + 2, 0, 1.5, h);
  }

  // Horizontal panel seams and rivet lines
  const rows = 6;
  const rh = h / rows;
  for (let r = 0; r < rows; r++) {
    const y = r * rh;
    g.fillStyle = "rgba(51, 65, 85, 0.25)";
    g.fillRect(0, y, w, 1.5);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 1);
  return tex;
}

function makeSolarPvTexture(): THREE.CanvasTexture {
  const w = 256;
  const h = 256;
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const g = c.getContext("2d")!;

  g.fillStyle = "#0b1a36";
  g.fillRect(0, 0, w, h);

  // Monocrystalline silicon PV cell grid and silver busbars
  const cols = 8;
  const rows = 12;
  const cw = w / cols;
  const rh = h / rows;
  g.strokeStyle = "rgba(148, 197, 255, 0.42)";
  g.lineWidth = 1.5;
  for (let i = 0; i <= cols; i++) {
    g.beginPath();
    g.moveTo(i * cw, 0);
    g.lineTo(i * cw, h);
    g.stroke();
  }
  for (let j = 0; j <= rows; j++) {
    g.beginPath();
    g.moveTo(0, j * rh);
    g.lineTo(w, j * rh);
    g.stroke();
  }

  g.strokeStyle = "rgba(226, 232, 240, 0.7)";
  g.lineWidth = 4;
  g.strokeRect(2, 2, w - 4, h - 4);

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

/**
 * 26. Princess Elisabeth Antarctica (Belgium)
 * World's first "zero-emission" polar research station: elevated aerodynamic stainless-steel
 * polyhedral main building on granite nunatak bedrock, L-shaped technical garage annex,
 * building-integrated PV arrays, SATCOM dish, and 9 polar wind turbines.
 */
export function createPrincessElisabethStation(_kit: SurfaceKit): THREE.Group {
  const group = new THREE.Group();
  group.name = "PrincessElisabethAntarctica";

  const steelTex = makeStainlessCladdingTexture();
  const pvTex = makeSolarPvTexture();

  // Base materials
  const graniteMat = new THREE.MeshStandardMaterial({
    color: 0x3b3735,
    roughness: 0.92,
    metalness: 0.06,
  });
  const stainlessMat = new THREE.MeshStandardMaterial({
    map: steelTex,
    color: 0xe2e8f0,
    roughness: 0.36,
    metalness: 0.34,
  });
  const darkSteelMat = new THREE.MeshStandardMaterial({
    color: 0x475569,
    roughness: 0.45,
    metalness: 0.72,
  });
  const annexWallMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    roughness: 0.52,
    metalness: 0.18,
  });
  const pvMat = new THREE.MeshStandardMaterial({
    map: pvTex,
    color: 0x16305c,
    roughness: 0.18,
    metalness: 0.65,
  });
  const turbineWhiteMat = new THREE.MeshStandardMaterial({
    color: 0xf1f5f9,
    roughness: 0.35,
    metalness: 0.25,
  });
  const accentRedMat = new THREE.MeshStandardMaterial({
    color: 0xdc2626,
    roughness: 0.4,
    metalness: 0.2,
  });
  const containerCyanMat = new THREE.MeshStandardMaterial({
    color: 0x0284c7,
    roughness: 0.42,
    metalness: 0.35,
  });

  // Dynamic day/night materials
  const windowMat = new THREE.MeshStandardMaterial({
    color: 0x3b6ea5,
    roughness: 0.18,
    metalness: 0.26,
    emissive: new THREE.Color(0x000000),
    emissiveIntensity: 0,
  });
  const hangarGlowMat = new THREE.MeshStandardMaterial({
    color: 0x2a241e,
    roughness: 0.7,
    metalness: 0.1,
    emissive: new THREE.Color(0x000000),
    emissiveIntensity: 0,
  });
  const beaconMat = new THREE.MeshStandardMaterial({
    color: 0xef4444,
    roughness: 0.25,
    metalness: 0.1,
    emissive: new THREE.Color(0x7f1d1d),
    emissiveIntensity: 0.4,
  });
  const floodlightMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    roughness: 0.2,
    metalness: 0.2,
    emissive: new THREE.Color(0x000000),
    emissiveIntensity: 0,
  });

  // =========================================================================
  // 1. Utsteinen Nunatak snow plateau and exposed granite ridge
  // =========================================================================
  // No artificial circular snow disc; granite nunatak bedrock roots directly into Antarctic satellite ground (y = 0)

  // Raised granite ridge bedrock beneath the main building (anchoring steel stilts)
  const ridgeRocks: Array<[number, number, number, number, number, number, number]> = [
    [0, 0.9, -2, 13.5, 2.2, 9.5, 0.12],
    [-9.5, 0.7, -4.5, 7.2, 1.8, 6.2, -0.35],
    [10.2, 0.65, -3.5, 6.8, 1.7, 5.8, 0.42],
    [-4.5, 0.55, 5.5, 6.0, 1.4, 4.5, 0.2],
    [6.5, 0.5, 4.8, 5.5, 1.3, 4.2, -0.25],
    [-16, 0.6, -12, 9.0, 2.0, 5.5, 0.15],
    [15, 0.65, -13, 10.0, 2.2, 5.8, -0.18],
    [0, 0.75, -16, 12.0, 2.1, 5.2, 0.05],
  ];
  for (const [rx, ry, rz, sx, sy, sz, rotY] of ridgeRocks) {
    const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(1, 0), graniteMat);
    rock.position.set(rx, ry, rz);
    rock.scale.set(sx, sy, sz);
    rock.rotation.set(0.08, rotY, -0.05);
    rock.userData.skipLines = true;
    group.add(rock);
  }

  // =========================================================================
  // 2. Elevated galvanized steel legs and diagonal braces (resisting katabatic winds and snowdrift burial)
  // =========================================================================
  const hullBottomY = 4.6;
  const strutCoords: Array<[number, number, number, number]> = [
    [-8.8, -4.2, -7.2, -2.8],
    [-8.8, 1.4, -7.2, 0.6],
    [-3.8, -4.6, -2.8, -3.0],
    [-3.8, 1.8, -2.8, 0.8],
    [3.8, -4.6, 2.8, -3.0],
    [3.8, 1.8, 2.8, 0.8],
    [8.8, -4.2, 7.2, -2.8],
    [8.8, 1.4, 7.2, 0.6],
  ];

  const makeStrut = (p1: THREE.Vector3, p2: THREE.Vector3, radius = 0.22) => {
    const dir = new THREE.Vector3().subVectors(p2, p1);
    const len = dir.length();
    const mesh = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius * 1.1, len, 8), darkSteelMat);
    mesh.position.copy(p1).addScaledVector(dir, 0.5);
    mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
    return mesh;
  };

  for (const [bx, bz, tx, tz] of strutCoords) {
    group.add(makeStrut(new THREE.Vector3(bx, 1.1, bz), new THREE.Vector3(tx, hullBottomY + 0.3, tz), 0.24));
    // Symmetric V-shaped diagonal braces
    group.add(makeStrut(new THREE.Vector3(bx * 0.82, 1.2, bz), new THREE.Vector3(tx, hullBottomY + 0.3, tz), 0.16));
  }
  // Lower ring-beam truss
  const underFrame = new THREE.Mesh(new THREE.BoxGeometry(17.6, 0.55, 8.8), darkSteelMat);
  underFrame.position.set(0, hullBottomY - 0.1, -1.5);
  group.add(underFrame);

  // =========================================================================
  // 3. Iconic streamlined polyhedral stainless-steel main building (aerodynamic wind-resistant shell)
  // =========================================================================
  const mainHullGroup = new THREE.Group();
  mainHullGroup.position.set(0, hullBottomY, -1.5);
  group.add(mainHullGroup);

  // Left/right wing aerodynamic octagonal cross-section (extruded along X, tapered at both ends)
  const wingProfile = new THREE.Shape();
  wingProfile.moveTo(-5.2, 0.0);
  wingProfile.lineTo(5.2, 0.0);
  wingProfile.lineTo(6.6, 1.4);
  wingProfile.lineTo(6.6, 3.3);
  wingProfile.lineTo(4.6, 5.4);
  wingProfile.lineTo(-4.6, 5.4);
  wingProfile.lineTo(-6.6, 3.3);
  wingProfile.lineTo(-6.6, 1.4);
  wingProfile.closePath();

  const wingGeo = new THREE.ExtrudeGeometry(wingProfile, {
    depth: 22.0,
    bevelEnabled: true,
    bevelThickness: 0.9,
    bevelSize: 0.75,
    bevelSegments: 2,
  });
  wingGeo.rotateY(Math.PI / 2);
  wingGeo.translate(-11.0, 0, 0);
  const wingMesh = new THREE.Mesh(wingGeo, stainlessMat);
  mainHullGroup.add(wingMesh);

  // Central projecting vertical core tower (entry airlock + command cupola + Belgian flag)
  const coreShape = new THREE.Shape();
  coreShape.moveTo(-2.4, -5.8);
  coreShape.lineTo(2.4, -5.8);
  coreShape.lineTo(3.1, -4.6);
  coreShape.lineTo(3.1, 6.8);
  coreShape.lineTo(1.7, 7.9);
  coreShape.lineTo(-1.7, 7.9);
  coreShape.lineTo(-3.1, 6.8);
  coreShape.lineTo(-3.1, -4.6);
  coreShape.closePath();

  const coreGeo = new THREE.ExtrudeGeometry(coreShape, {
    depth: 7.4,
    bevelEnabled: true,
    bevelThickness: 0.25,
    bevelSize: 0.2,
    bevelSegments: 2,
  });
  coreGeo.rotateX(-Math.PI / 2);
  const coreMesh = new THREE.Mesh(coreGeo, stainlessMat);
  coreMesh.position.set(0, -0.35, 0);
  mainHullGroup.add(coreMesh);

  // Rooftop glass skylight dome and equipment observation platform
  const skylightBase = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 3.4, 1.25, 8), stainlessMat);
  skylightBase.position.set(0, 7.6, -0.5);
  mainHullGroup.add(skylightBase);

  const skylightGlass = new THREE.Mesh(new THREE.CylinderGeometry(1.9, 2.4, 0.55, 8), windowMat);
  skylightGlass.position.set(0, 8.35, -0.5);
  mainHullGroup.add(skylightGlass);

  // Belgian tricolor flag plaque at front entrance (black / yellow / red)
  const flagZ = 8.18;
  const flagY = 6.25;
  const flagColors = [0x111827, 0xfacc15, 0xdc2626];
  flagColors.forEach((hex, idx) => {
    const stripe = new THREE.Mesh(
      new THREE.BoxGeometry(0.42, 0.86, 0.06),
      new THREE.MeshStandardMaterial({ color: hex, roughness: 0.5 }),
    );
    stripe.position.set((idx - 1) * 0.42, flagY, flagZ);
    stripe.userData.skipLines = true;
    mainHullGroup.add(stripe);
  });

  // Red insulated entrance airlock door and exterior steel stairs
  const entryDoor = new THREE.Mesh(new THREE.BoxGeometry(1.45, 2.35, 0.14), accentRedMat);
  entryDoor.position.set(0, 1.45, 8.12);
  mainHullGroup.add(entryDoor);

  const entryLight = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.18, 0.25), floodlightMat);
  entryLight.position.set(0, 2.82, 8.22);
  entryLight.userData.skipLines = true;
  mainHullGroup.add(entryLight);

  // Exterior steel entry staircase leading down to the snow slope
  const stairPlatform = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.22, 1.8), darkSteelMat);
  stairPlatform.position.set(0, 0.2, 9.0);
  mainHullGroup.add(stairPlatform);

  const stairRamp = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.28, 6.6), darkSteelMat);
  stairRamp.position.set(0, -2.05, 11.7);
  stairRamp.rotation.x = 0.68;
  mainHullGroup.add(stairRamp);

  // Triple-glazed insulated panoramic observation windows (main wing facades + central tower cupola)
  const addWindowStrip = (x: number, y: number, z: number, w: number, h: number, rotY = 0) => {
    const frame = new THREE.Mesh(new THREE.BoxGeometry(w + 0.16, h + 0.16, 0.16), darkSteelMat);
    frame.position.set(x, y, z);
    frame.rotation.y = rotY;
    frame.userData.skipLines = true;
    mainHullGroup.add(frame);

    const glass = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.22), windowMat);
    glass.position.set(x, y, z);
    glass.rotation.y = rotY;
    glass.userData.skipLines = true;
    mainHullGroup.add(glass);
  };

  // Three-sided observation windows at top of central tower
  addWindowStrip(0, 4.35, 8.12, 1.5, 1.35, 0);
  addWindowStrip(-2.35, 4.35, 7.25, 1.15, 1.35, -0.58);
  addWindowStrip(2.35, 4.35, 7.25, 1.15, 1.35, 0.58);

  // Continuous observation window ribbons on front/back of main wings
  for (const side of [-1, 1]) {
    for (let i = 0; i < 4; i++) {
      const wx = side * (4.7 + i * 1.75);
      addWindowStrip(wx, 2.35, 7.36, 1.25, 1.05, 0);
      addWindowStrip(wx, 2.35, -7.36, 1.25, 1.05, 0);
    }
    // Chamfered wing-tip windows
    addWindowStrip(side * 11.95, 2.35, 0, 2.8, 1.05, Math.PI / 2);
  }

  // Building-integrated photovoltaic panels (BIPV) on sloped main-building roofs
  const wingSlopeAngle = Math.atan2(2.1, 2.0); // ~46.4 deg
  for (const side of [-1, 1]) {
    const pvFront = new THREE.Mesh(new THREE.BoxGeometry(7.2, 2.1, 0.12), pvMat);
    pvFront.position.set(side * 7.2, 4.55, 6.28);
    pvFront.rotation.x = -wingSlopeAngle;
    pvFront.userData.skipLines = true;
    mainHullGroup.add(pvFront);

    const pvRear = new THREE.Mesh(new THREE.BoxGeometry(7.2, 2.1, 0.12), pvMat);
    pvRear.position.set(side * 7.2, 4.55, -6.28);
    pvRear.rotation.x = wingSlopeAngle;
    pvRear.userData.skipLines = true;
    mainHullGroup.add(pvRear);
  }

  // Rooftop weather mast and solar-thermal collector panels
  const roofMast = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.12, 4.5, 8), darkSteelMat);
  roofMast.position.set(-4.2, 7.8, -1.5);
  mainHullGroup.add(roofMast);

  const roofBeacon = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 10), beaconMat);
  roofBeacon.position.set(-4.2, 10.1, -1.5);
  roofBeacon.userData.skipLines = true;
  mainHullGroup.add(roofBeacon);

  for (let i = 0; i < 3; i++) {
    const thermalPanel = new THREE.Mesh(new THREE.BoxGeometry(2.1, 1.35, 0.1), pvMat);
    thermalPanel.position.set(4.5 + i * 2.4, 6.15, -0.5);
    thermalPanel.rotation.x = -0.52;
    thermalPanel.userData.skipLines = true;
    mainHullGroup.add(thermalPanel);
  }

  // =========================================================================
  // 4. L-shaped insulated technical annex and polar garage (iconic long white annex + facade PV wall)
  // =========================================================================
  const annexGroup = new THREE.Group();
  annexGroup.position.set(3.5, 0.2, 17.5);
  group.add(annexGroup);

  // Main garage hall (extending along X axis)
  const garageMain = new THREE.Mesh(new THREE.BoxGeometry(30.0, 4.0, 8.2), annexWallMat);
  garageMain.position.set(0, 2.0, 0);
  annexGroup.add(garageMain);

  // Perpendicular side-wing workshop
  const garageWing = new THREE.Mesh(new THREE.BoxGeometry(8.4, 3.8, 12.5), annexWallMat);
  garageWing.position.set(14.0, 1.9, -6.2);
  annexGroup.add(garageWing);

  // Front facade PV array (large deep-blue vertical solar wall)
  const facadePvLeft = new THREE.Mesh(new THREE.BoxGeometry(8.2, 2.8, 0.12), pvMat);
  facadePvLeft.position.set(-9.5, 2.1, 4.16);
  facadePvLeft.userData.skipLines = true;
  annexGroup.add(facadePvLeft);

  const facadePvRight = new THREE.Mesh(new THREE.BoxGeometry(7.6, 2.8, 0.12), pvMat);
  facadePvRight.position.set(5.2, 2.1, 4.16);
  facadePvRight.userData.skipLines = true;
  annexGroup.add(facadePvRight);

  // Open garage maintenance bay door (emitting warm orange glow at night)
  const garageDoor = new THREE.Mesh(new THREE.BoxGeometry(4.6, 3.1, 0.25), hangarGlowMat);
  garageDoor.position.set(-2.0, 1.6, 4.08);
  garageDoor.userData.skipLines = true;
  annexGroup.add(garageDoor);

  const garageLightBar = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.18, 0.22), floodlightMat);
  garageLightBar.position.set(-2.0, 3.35, 4.22);
  garageLightBar.userData.skipLines = true;
  annexGroup.add(garageLightBar);

  // Tilted rooftop PV arrays on the annex
  for (let i = 0; i < 4; i++) {
    const roofPv = new THREE.Mesh(new THREE.BoxGeometry(2.6, 1.6, 0.1), pvMat);
    roofPv.position.set(1.5 + i * 3.1, 4.65, 0.2);
    roofPv.rotation.x = -0.58;
    roofPv.userData.skipLines = true;
    annexGroup.add(roofPv);
  }

  // Iconic sky-blue freestanding research containers parked on the snow apron
  const scienceBox = new THREE.Mesh(new THREE.BoxGeometry(5.6, 2.9, 3.6), containerCyanMat);
  scienceBox.position.set(17.5, 1.65, 11.5);
  scienceBox.rotation.y = -0.22;
  annexGroup.add(scienceBox);

  // Tracked polar snowcat silhouettes (Princess Elisabeth supply convoy)
  const snowcat = new THREE.Group();
  snowcat.position.set(-5.5, 0.5, 9.8);
  snowcat.rotation.y = 0.35;
  const catBody = new THREE.Mesh(new THREE.BoxGeometry(3.8, 1.45, 2.1), accentRedMat);
  catBody.position.y = 1.05;
  snowcat.add(catBody);
  const catCab = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.9, 1.9), windowMat);
  catCab.position.set(0.9, 1.9, 0);
  snowcat.add(catCab);
  for (const tz of [-1.05, 1.05]) {
    const track = new THREE.Mesh(new THREE.BoxGeometry(4.1, 0.72, 0.52), darkSteelMat);
    track.position.set(0, 0.38, tz);
    snowcat.add(track);
  }
  annexGroup.add(snowcat);

  // =========================================================================
  // 5. White parabolic SATCOM polar satellite dish
  // =========================================================================
  const satGroup = new THREE.Group();
  satGroup.position.set(-20.5, 0.2, 6.5);
  group.add(satGroup);

  const satPedestal = new THREE.Mesh(new THREE.BoxGeometry(2.6, 2.4, 2.6), darkSteelMat);
  satPedestal.position.y = 1.2;
  satGroup.add(satPedestal);

  const satColumn = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.42, 3.2, 10), darkSteelMat);
  satColumn.position.y = 3.6;
  satGroup.add(satColumn);

  // Parabolic dish reflector (LatheGeometry)
  const dishPts: THREE.Vector2[] = [];
  for (let i = 0; i <= 10; i++) {
    const r = (i / 10) * 3.1;
    const y = 0.14 * r * r;
    dishPts.push(new THREE.Vector2(r, y));
  }
  const dishGeo = new THREE.LatheGeometry(dishPts, 24);
  const dishMat = new THREE.MeshStandardMaterial({
    color: 0xf8fafc,
    roughness: 0.3,
    metalness: 0.15,
    side: THREE.DoubleSide,
  });
  const dishAssembly = new THREE.Group();
  dishAssembly.position.set(0, 5.4, 0);
  dishAssembly.rotation.set(0.85, 0.6, 0);
  const dishMesh = new THREE.Mesh(dishGeo, dishMat);
  dishMesh.userData.skipLines = true;
  dishAssembly.add(dishMesh);

  // Feed-horn tripod struts and receiver
  const feedHead = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.28, 0.65, 10), darkSteelMat);
  feedHead.position.y = 2.05;
  dishAssembly.add(feedHead);
  for (let a = 0; a < 3; a++) {
    const ang = (a * Math.PI * 2) / 3;
    const pStart = new THREE.Vector3(Math.cos(ang) * 2.4, 0.8, Math.sin(ang) * 2.4);
    const pEnd = new THREE.Vector3(0, 2.0, 0);
    dishAssembly.add(makeStrut(pStart, pEnd, 0.05));
  }
  satGroup.add(dishAssembly);

  // =========================================================================
  // 6. Array of 9 iconic polar wind turbines (lined along the Utsteinen granite ridge)
  // =========================================================================
  const turbinePositions: Array<[number, number, number]> = [
    [-28, 0.2, -16],
    [-21, 0.4, -19],
    [-14, 0.6, -21],
    [-7, 0.8, -22],
    [0, 0.9, -23],
    [7, 0.8, -22],
    [14, 0.6, -21],
    [21, 0.4, -19],
    [28, 0.2, -16],
  ];

  const bladeGeo = new THREE.BoxGeometry(0.28, 4.6, 0.08);
  bladeGeo.translate(0, 2.3, 0);

  turbinePositions.forEach(([tx, ty, tz], idx) => {
    const tGroup = new THREE.Group();
    tGroup.position.set(tx, ty, tz);

    const tower = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.34, 12.8, 10), turbineWhiteMat);
    tower.position.y = 6.4;
    tGroup.add(tower);

    const nacelle = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.72, 1.85), turbineWhiteMat);
    nacelle.position.set(0, 12.95, 0.15);
    tGroup.add(nacelle);

    const hub = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.75, 10), turbineWhiteMat);
    hub.rotation.x = Math.PI / 2;
    hub.position.set(0, 12.95, 1.25);
    tGroup.add(hub);

    const rotor = new THREE.Group();
    rotor.position.set(0, 12.95, 1.15);
    rotor.rotation.z = idx * 0.42;
    for (let b = 0; b < 3; b++) {
      const blade = new THREE.Mesh(bladeGeo, turbineWhiteMat);
      blade.rotation.z = (b * Math.PI * 2) / 3;
      blade.userData.skipLines = true;
      rotor.add(blade);
    }
    tGroup.add(rotor);

    // Red aviation warning beacon atop nacelle
    const warnLight = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 8), beaconMat);
    warnLight.position.set(0, 13.45, -0.3);
    warnLight.userData.skipLines = true;
    tGroup.add(warnLight);

    group.add(tGroup);
  });

  // Day/night lighting switcher (night window glow / polar aviation beacons / warm garage bay light)
  group.userData.setNightMode = (isNight: boolean) => {
    if (isNight) {
      windowMat.color.setHex(0xffd27d);
      windowMat.emissive.setHex(0xff9e2c);
      windowMat.emissiveIntensity = 2.1;

      hangarGlowMat.color.setHex(0xfbbf24);
      hangarGlowMat.emissive.setHex(0xf59e0b);
      hangarGlowMat.emissiveIntensity = 1.65;

      floodlightMat.color.setHex(0x94a3b8);
      floodlightMat.emissive.setHex(0xfef3c7);
      floodlightMat.emissiveIntensity = 0.45;

      beaconMat.emissive.setHex(0xff2222);
      beaconMat.emissiveIntensity = 2.6;

    } else {
      windowMat.color.setHex(0x1e3a5f);
      windowMat.emissive.setHex(0x000000);
      windowMat.emissiveIntensity = 0;

      hangarGlowMat.color.setHex(0x2a241e);
      hangarGlowMat.emissive.setHex(0x000000);
      hangarGlowMat.emissiveIntensity = 0;

      floodlightMat.color.setHex(0xe2e8f0);
      floodlightMat.emissive.setHex(0x000000);
      floodlightMat.emissiveIntensity = 0;

      beaconMat.emissive.setHex(0x7f1d1d);
      beaconMat.emissiveIntensity = 0.4;

    }
  };

  // Protect custom CanvasTexture meshes from finishSurfaces() default 7m UV override
  group.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (mesh.isMesh && (mesh.material as THREE.MeshStandardMaterial)?.map instanceof THREE.CanvasTexture) {
      mesh.userData.keepUv = true;
    }
  });

  return group;
}
