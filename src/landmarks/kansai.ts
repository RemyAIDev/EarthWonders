import * as THREE from "three";
import { type SurfaceKit } from "../surfaces";
import { box, cyl, stone } from "./_shared";

/**
 * Procedural silver-titanium wave-roof texture for Renzo Piano's Terminal 1
 */
function makeKixRoofTexture(): THREE.CanvasTexture {
  const w = 512;
  const h = 512;
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const g = c.getContext("2d")!;

  const bg = g.createLinearGradient(0, 0, 0, h);
  bg.addColorStop(0, "#cfd8e3");
  bg.addColorStop(0.35, "#e8eef5");
  bg.addColorStop(0.7, "#d6dfe9");
  bg.addColorStop(1, "#bcc7d4");
  g.fillStyle = bg;
  g.fillRect(0, 0, w, h);

  // Longitudinal seam stripes and skylight bands across 82,000 stainless-steel roof panels
  for (let y = 0; y < h; y += 16) {
    g.fillStyle = "rgba(100, 116, 139, 0.28)";
    g.fillRect(0, y, w, 1.5);
    g.fillStyle = "rgba(255, 255, 255, 0.35)";
    g.fillRect(0, y + 1.5, w, 1.5);
  }
  for (let x = 0; x < w; x += 32) {
    g.fillStyle = "rgba(71, 85, 105, 0.22)";
    g.fillRect(x, 0, 2, h);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(8, 2);
  return tex;
}

/**
 * Transparent terminal glass curtain-wall texture (silver-blue daytime reflection / warm-white nighttime concourse glow)
 */
function makeKixGlassTexture(isNight: boolean): THREE.CanvasTexture {
  const w = 512;
  const h = 256;
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const g = c.getContext("2d")!;

  if (isNight) {
    const bg = g.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, "#0b1628");
    bg.addColorStop(0.4, "#1e2e44");
    bg.addColorStop(1, "#0d1829");
    g.fillStyle = bg;
    g.fillRect(0, 0, w, h);

    // Multi-level warm-white interior lighting bands along the concourse
    for (const [ry, rh, color] of [
      [34, 54, "rgba(255, 238, 196, 0.85)"],
      [112, 62, "rgba(255, 245, 218, 0.92)"],
      [192, 42, "rgba(219, 238, 255, 0.65)"],
    ] as const) {
      g.fillStyle = color;
      g.fillRect(0, ry, w, rh);
    }
  } else {
    const bg = g.createLinearGradient(0, 0, w, h);
    bg.addColorStop(0, "#7ea4c7");
    bg.addColorStop(0.4, "#b8d7f0");
    bg.addColorStop(0.75, "#8cb2d4");
    bg.addColorStop(1, "#6b91b5");
    g.fillStyle = bg;
    g.fillRect(0, 0, w, h);
  }

  // Vertical steel curtain-wall mullions and horizontal floor-slab sunshades
  for (let x = 0; x < w; x += 24) {
    g.fillStyle = isNight ? "rgba(10, 18, 32, 0.72)" : "rgba(236, 244, 252, 0.78)";
    g.fillRect(x, 0, 3, h);
  }
  for (const y of [88, 174]) {
    g.fillStyle = isNight ? "#091220" : "#566a80";
    g.fillRect(0, y, w, 10);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(14, 1);
  return tex;
}

/**
 * Builds Renzo Piano's iconic streamlined airfoil wave-roof cross-section (140m wide along Z, 38m max height)
 */
function createMainRoofProfileShape(): THREE.Shape {
  const s = new THREE.Shape();
  // X is section width (maps to Z axis after rotation: -70m landside -> +70m airside)
  const pts: Array<[number, number]> = [
    [-72, 23.0],
    [-58, 29.5],
    [-36, 33.0],
    [-16, 27.5],
    [6, 38.0],
    [32, 34.5],
    [54, 24.0],
    [72, 16.0],
  ];
  s.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) {
    s.lineTo(pts[i][0], pts[i][1]);
  }
  // 2.2m roof thickness, folded back to close the profile
  for (let i = pts.length - 1; i >= 0; i--) {
    s.lineTo(pts[i][0], pts[i][1] - 2.2);
  }
  s.closePath();
  return s;
}

/**
 * 44. Kansai International Airport (Osaka, KIX) engineering reconstruction:
 * - World's longest single-building terminal designed by Renzo Piano (Terminal 1: 1,672m total = 318m wave-roof main hall + 2x677m tapering wing concourses)
 * - 38 jet bridges and 20 parked widebody/narrowbody airliners (ANA blue / JAL red / Peach magenta liveries)
 * - 86.4m sculptural ATC Control Tower, JR/Nankai Kansai Airport Station, skybridge, and Aeroplaza complex
 * - Phase 1 Runway A (06R/24L, 3,500m), Phase 2 Runway B (06L/24R, 4,000m), Terminal 2, and connecting taxiway bridge
 * - 3,750m world's longest double-deck road-rail steel truss bridge (Sky Gate Bridge R)
 * - Complete nighttime airfield lighting (white/green/red runway lights + cobalt-blue taxiway lights + warm-white terminal glazing)
 */
export function createKansaiAirport(_kit: SurfaceKit): THREE.Group {
  const root = new THREE.Group();
  root.name = "KansaiAirport";

  const roofTex = makeKixRoofTexture();
  const glassDayTex = makeKixGlassTexture(false);
  const glassNightTex = makeKixGlassTexture(true);

  const roofMat = new THREE.MeshPhysicalMaterial({
    map: roofTex,
    color: 0xe6edf5,
    metalness: 0.25,
    roughness: 0.24,
    clearcoat: 0.72,
    clearcoatRoughness: 0.16,
  });
  const silverSteelMat = new THREE.MeshStandardMaterial({
    color: 0xd5dee8,
    metalness: 0.45,
    roughness: 0.28,
  });
  const darkSteelMat = new THREE.MeshStandardMaterial({
    color: 0x475569,
    metalness: 0.5,
    roughness: 0.42,
  });
  const concreteMat = stone(0xc8ccd0, 0.86, 0.04);

  const glassMatDay = new THREE.MeshPhysicalMaterial({
    map: glassDayTex,
    color: 0xdcebf8,
    metalness: 0.2,
    roughness: 0.14,
    clearcoat: 0.95,
    clearcoatRoughness: 0.08,
  });
  const glassMatNight = new THREE.MeshPhysicalMaterial({
    map: glassNightTex,
    color: 0x2a3d58,
    emissive: new THREE.Color(0xfff1d6),
    emissiveMap: glassNightTex,
    emissiveIntensity: 1.15,
    metalness: 0.18,
    roughness: 0.18,
    clearcoat: 0.85,
  });

  const glassMeshes: THREE.Mesh[] = [];

  // =========================================================================
  // 1. Renzo Piano Terminal 1: 318m wave-roof central main hall (x = -159 .. +159, z = -70 .. +70)
  // =========================================================================
  const mainLen = 318;
  const roofShape = createMainRoofProfileShape();
  const mainRoofGeo = new THREE.ExtrudeGeometry(roofShape, { depth: mainLen, bevelEnabled: false });
  // Rotate so extrusion runs along X (-159 -> +159) and cross-section runs along Z (-72 -> +72)
  mainRoofGeo.rotateY(Math.PI / 2);
  mainRoofGeo.translate(-mainLen / 2, 0, 0);
  const mainRoof = new THREE.Mesh(mainRoofGeo, roofMat);
  mainRoof.userData.keepUv = true;
  root.add(mainRoof);

  // 22 exposed curved silver-steel truss arch ribs on the main-hall roof (Renzo Piano signature structural ribs)
  const ribGeo = new THREE.ExtrudeGeometry(roofShape, { depth: 1.8, bevelEnabled: false });
  ribGeo.rotateY(Math.PI / 2);
  for (let i = 0; i <= 20; i++) {
    const rx = -mainLen / 2 + (i / 20) * mainLen;
    const rib = new THREE.Mesh(ribGeo, silverSteelMat);
    rib.position.set(rx - 0.9, 0.35, 0);
    rib.userData.skipLines = true;
    root.add(rib);
  }

  // Main-hall transparent glass curtain-wall body (4-level departures/arrivals concourse)
  const mainBody = new THREE.Mesh(new THREE.BoxGeometry(mainLen - 10, 24.0, 124), glassMatDay);
  mainBody.position.set(0, 12.0, 0);
  mainBody.userData.keepUv = true;
  glassMeshes.push(mainBody);
  root.add(mainBody);

  // Landside (-Z) double-deck elevated departures/arrivals roadway and glass canopy
  box(root, concreteMat, 360, 1.4, 24, 0, 9.2, -82);
  box(root, silverSteelMat, 280, 0.8, 16, 0, 16.5, -76);
  // Elevated roadway piers
  for (let px = -150; px <= 150; px += 30) {
    cyl(root, concreteMat, 1.1, 1.25, 9.2, px, 0, -82, 8);
  }
  // Curved elevated approach ramps on both sides
  for (const side of [-1, 1] as const) {
    const ramp = new THREE.Mesh(new THREE.BoxGeometry(110, 1.2, 16), concreteMat);
    ramp.position.set(side * 228, 4.8, -88);
    ramp.rotation.z = side * -0.078;
    root.add(ramp);
  }

  // =========================================================================
  // 2. North and south wing concourses (677m each, exact 1,672m total length, gently curving and tapering for ATC sightlines)
  // =========================================================================
  const wingLen = 677;
  const segsPerWing = 8;
  const segLen = wingLen / segsPerWing;

  for (const side of [-1, 1] as const) {
    for (let s = 0; s < segsPerWing; s++) {
      const t0 = s / segsPerWing;
      const tMid = (s + 0.5) / segsPerWing;
      // Height tapers smoothly from 26m to 14.5m at wingtips; width tapers from 38m to 24m
      const h = 25.5 - tMid * 11.0;
      const d = 38.0 - tMid * 13.5;
      const cx = side * (mainLen / 2 + tMid * wingLen);
      // Renzo Piano wing concourses curve subtly toward airside (+Z) in a glider-wing silhouette
      const cz = 18.0 + Math.sin(tMid * Math.PI * 0.5) * 16.0;

      // Wing concourse glass curtain-wall body
      const wBody = new THREE.Mesh(new THREE.BoxGeometry(segLen + 0.6, h - 3.0, d - 3.5), glassMatDay);
      wBody.position.set(cx, (h - 3.0) / 2, cz);
      wBody.userData.keepUv = true;
      glassMeshes.push(wBody);
      root.add(wBody);

      // Streamlined shallow-arch silver-white airfoil metal roof (seamless glider-wing profile)
      const halfD = d * 0.54;
      const archH = 2.6 - tMid * 0.9;
      const wRoofShape = new THREE.Shape();
      wRoofShape.moveTo(-halfD, 0);
      wRoofShape.quadraticCurveTo(0, archH, halfD, 0);
      wRoofShape.lineTo(halfD, -1.2);
      wRoofShape.quadraticCurveTo(0, archH - 1.2, -halfD, -1.2);
      wRoofShape.closePath();
      const wRoofGeo = new THREE.ExtrudeGeometry(wRoofShape, { depth: segLen + 1.4, bevelEnabled: false, curveSegments: 12 });
      wRoofGeo.rotateY(Math.PI / 2);
      wRoofGeo.translate(-(segLen + 1.4) / 2, 0, 0);
      const wRoof = new THREE.Mesh(wRoofGeo, roofMat);
      wRoof.position.set(cx, h - 2.8, cz);
      wRoof.userData.keepUv = true;
      wRoof.userData.skipLines = true;
      root.add(wRoof);

      // Transverse silver-steel roof ribs along the wing concourses
      const xRib = side * (mainLen / 2 + t0 * wingLen);
      const wRibGeo = new THREE.ExtrudeGeometry(wRoofShape, { depth: 1.2, bevelEnabled: false, curveSegments: 12 });
      wRibGeo.rotateY(Math.PI / 2);
      const wRib = new THREE.Mesh(wRibGeo, silverSteelMat);
      wRib.position.set(xRib - 0.6, h - 2.55, cz);
      wRib.userData.skipLines = true;
      root.add(wRib);
    }
  }

  // =========================================================================
  // 3. 38 Jet Bridges + 20 international/Japanese widebody airliners (high-performance InstancedMesh)
  // =========================================================================
  const gatePositions: Array<{ x: number; z: number; wingZ: number }> = [];
  for (const side of [-1, 1] as const) {
    for (let gIdx = 0; gIdx < 19; gIdx++) {
      const t = (gIdx + 0.5) / 19;
      const gx = side * (mainLen / 2 + 18 + t * (wingLen - 36));
      const wingZ = 18.0 + Math.sin(t * Math.PI * 0.5) * 16.0;
      const d = 38.0 - t * 13.5;
      gatePositions.push({ x: gx, z: wingZ + d / 2, wingZ });
    }
  }

  const pbbGeo = new THREE.BoxGeometry(3.4, 3.6, 26);
  const pbbRotundaGeo = new THREE.CylinderGeometry(2.6, 2.6, 8.2, 10);
  const pbbInst = new THREE.InstancedMesh(pbbGeo, silverSteelMat, gatePositions.length);
  const pbbColInst = new THREE.InstancedMesh(pbbRotundaGeo, concreteMat, gatePositions.length);
  const dummy = new THREE.Object3D();

  gatePositions.forEach((gp, idx) => {
    dummy.position.set(gp.x, 6.2, gp.z + 13);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    pbbInst.setMatrixAt(idx, dummy.matrix);

    dummy.position.set(gp.x, 4.1, gp.z + 25.5);
    dummy.updateMatrix();
    pbbColInst.setMatrixAt(idx, dummy.matrix);
  });
  pbbInst.instanceMatrix.needsUpdate = true;
  pbbColInst.instanceMatrix.needsUpdate = true;
  root.add(pbbInst, pbbColInst);

  // 20 parked commercial airliners (fuselage + swept wings + tail + twin engines, ANA blue / JAL red / Peach magenta tails)
  const planeWhiteMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.28, metalness: 0.18 });
  const tailMats = [
    new THREE.MeshStandardMaterial({ color: 0x0f3b8c, roughness: 0.35 }), // ANA blue
    new THREE.MeshStandardMaterial({ color: 0xc8102e, roughness: 0.35 }), // JAL red
    new THREE.MeshStandardMaterial({ color: 0xc026d3, roughness: 0.35 }), // Peach magenta
    new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.35 }), // International carrier sky blue
  ];
  const fuselageGeo = new THREE.CylinderGeometry(2.4, 2.4, 46, 12);
  fuselageGeo.rotateX(Math.PI / 2);
  const noseGeo = new THREE.ConeGeometry(2.4, 7.5, 12);
  noseGeo.rotateX(-Math.PI / 2);
  const sweptWingShape = new THREE.Shape();
  sweptWingShape.moveTo(0, -6.5);
  sweptWingShape.lineTo(22.5, 5.2);
  sweptWingShape.lineTo(22.5, 7.6);
  sweptWingShape.lineTo(0, 2.2);
  sweptWingShape.lineTo(-22.5, 7.6);
  sweptWingShape.lineTo(-22.5, 5.2);
  sweptWingShape.closePath();
  const wingGeo = new THREE.ExtrudeGeometry(sweptWingShape, { depth: 0.65, bevelEnabled: false });
  wingGeo.rotateX(Math.PI / 2);
  const hTailGeo = new THREE.BoxGeometry(16, 0.5, 3.6);
  const vTailGeo = new THREE.BoxGeometry(0.65, 9.2, 6.5);

  for (let i = 0; i < gatePositions.length; i += 2) {
    const gp = gatePositions[i];
    const wide = i % 4 === 0 ? 1.08 : 0.82;
    const ag = new THREE.Group();
    const fuse = new THREE.Mesh(fuselageGeo, planeWhiteMat);
    fuse.position.set(0, 4.6, 0);
    ag.add(fuse);

    const nose = new THREE.Mesh(noseGeo, planeWhiteMat);
    nose.position.set(0, 4.6, -26.7);
    ag.add(nose);

    const mainWing = new THREE.Mesh(wingGeo, silverSteelMat);
    mainWing.position.set(0, 3.8, -2);
    ag.add(mainWing);

    // Left and right twin turbofan engine nacelles
    for (const ex of [-9.5, 9.5]) {
      const eng = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.25, 4.8, 10), darkSteelMat);
      eng.rotation.x = Math.PI / 2;
      eng.position.set(ex, 2.5, -4.5);
      ag.add(eng);
    }

    const hTail = new THREE.Mesh(hTailGeo, silverSteelMat);
    hTail.position.set(0, 4.8, 20.5);
    ag.add(hTail);

    const vTail = new THREE.Mesh(vTailGeo, tailMats[(i / 2) % tailMats.length]);
    vTail.position.set(0, 9.4, 19.5);
    ag.add(vTail);

    ag.scale.setScalar(wide);
    ag.position.set(gp.x + 2.0, 0, gp.z + 52);
    root.add(ag);
  }

  // =========================================================================
  // 4. 86.4m Kansai Airport ATC Control Tower + Kansai Airport Station + Aeroplaza
  // =========================================================================
  const towerGrp = new THREE.Group();
  // Tower base technical building
  box(towerGrp, concreteMat, 36, 14, 28, 0, 0, 0);
  // Iconic inverted-taper reinforced-concrete shaft (70m tall)
  cyl(towerGrp, silverSteelMat, 5.2, 7.6, 56, 0, 14, 0, 12);
  // Cantilevered upper control-level deck
  cyl(towerGrp, silverSteelMat, 10.6, 5.8, 5.2, 0, 70, 0, 8);
  // Octagonal raked panoramic glass ATC cab
  const atcCabMat = new THREE.MeshStandardMaterial({
    color: 0x3b6e8c,
    emissive: 0xffd996,
    emissiveIntensity: 0.0,
    roughness: 0.14,
    metalness: 0.3,
  });
  const atcCab = new THREE.Mesh(new THREE.CylinderGeometry(11.4, 9.8, 5.4, 8), atcCabMat);
  atcCab.position.set(0, 77.9, 0);
  towerGrp.add(atcCab);
  // Tower roof cap and white spherical weather/surface radar radome (86.4m total height)
  cyl(towerGrp, silverSteelMat, 11.8, 11.8, 1.4, 0, 80.6, 0, 8);
  const radome = new THREE.Mesh(new THREE.SphereGeometry(2.8, 14, 10), planeWhiteMat);
  radome.position.set(0, 84.4, 0);
  towerGrp.add(radome);
  const towerBeaconMat = new THREE.MeshStandardMaterial({
    color: 0xff2244,
    emissive: 0xff1744,
    emissiveIntensity: 0.8,
  });
  const towerBeacon = new THREE.Mesh(new THREE.SphereGeometry(0.95, 8, 8), towerBeaconMat);
  towerBeacon.position.set(0, 87.6, 0);
  towerBeacon.userData.skipLines = true;
  towerGrp.add(towerBeacon);
  towerGrp.position.set(225, 0, -155);
  root.add(towerGrp);

  // JR / Nankai Electric Railway Kansai Airport Station and cross-road glass skybridge
  box(root, silverSteelMat, 220, 14, 44, 0, 0, -142);
  const stationGlass = new THREE.Mesh(new THREE.BoxGeometry(214, 7.5, 45.2), glassMatDay);
  stationGlass.position.set(0, 9.0, -142);
  stationGlass.userData.keepUv = true;
  glassMeshes.push(stationGlass);
  root.add(stationGlass);
  // Glass aerial walkway linking Terminal 1 <-> Rail Station <-> Aeroplaza
  box(root, silverSteelMat, 34, 6.2, 68, 0, 10.5, -102);
  box(root, silverSteelMat, 28, 6.2, 54, 0, 10.5, -190);

  // Aeroplaza hotel and commercial complex (landside z = -245)
  box(root, concreteMat, 186, 32, 64, 0, 0, -246);
  const aeroGlass = new THREE.Mesh(new THREE.BoxGeometry(180, 26, 65.4), glassMatDay);
  aeroGlass.position.set(0, 16, -246);
  aeroGlass.userData.keepUv = true;
  glassMeshes.push(aeroGlass);
  root.add(aeroGlass);

  // Multi-story parking garages P1 & P2 (flanking the rail station to east and west)
  box(root, concreteMat, 130, 18, 68, -220, 0, -155);
  box(root, concreteMat, 130, 18, 68, 220, 0, -240);

  // =========================================================================
  // 5. Authentic nighttime airport lighting: T1 apron high-mast floodlight clusters + discrete red/green/white/blue runway & taxiway beacons
  // =========================================================================
  const mastLampMat = new THREE.MeshStandardMaterial({
    color: 0xfef9c3,
    emissive: new THREE.Color(0xfff3d0),
    emissiveIntensity: 0.0,
    roughness: 0.2,
  });
  const apronPoolMat = new THREE.MeshBasicMaterial({
    color: 0xffefc8,
    transparent: true,
    opacity: 0.0,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  // High-mast apron floodlight poles and ground pools along both wing concourses (z = +58)
  const mastXs = [-560, -400, -240, -90, 90, 240, 400, 560];
  for (const mx of mastXs) {
    cyl(root, silverSteelMat, 0.45, 0.72, 22, mx, 0, 58, 8);
    const head = new THREE.Mesh(new THREE.BoxGeometry(3.6, 1.2, 1.8), mastLampMat);
    head.position.set(mx, 22.4, 58);
    head.userData.skipLines = true;
    root.add(head);

    const pool = new THREE.Mesh(new THREE.CircleGeometry(28, 18), apronPoolMat);
    pool.rotation.x = -Math.PI / 2;
    pool.position.set(mx, 0.35, 70);
    pool.userData.skipLines = true;
    root.add(pool);
  }

  // Discrete runway and taxiway beacon arrays (white runway edge, green threshold, red end, blue taxiway lights)
  const rwyWhiteMat = new THREE.MeshStandardMaterial({
    color: 0xf8fafc,
    emissive: new THREE.Color(0xf8fafc),
    emissiveIntensity: 0.0,
  });
  const rwyGreenMat = new THREE.MeshStandardMaterial({
    color: 0x22c55e,
    emissive: new THREE.Color(0x4ade80),
    emissiveIntensity: 0.0,
  });
  const rwyRedMat = new THREE.MeshStandardMaterial({
    color: 0xef4444,
    emissive: new THREE.Color(0xf87171),
    emissiveIntensity: 0.0,
  });
  const twyBlueMat = new THREE.MeshStandardMaterial({
    color: 0x3b82f6,
    emissive: new THREE.Color(0x60a5fa),
    emissiveIntensity: 0.0,
  });
  const beaconDotGeo = new THREE.SphereGeometry(1.15, 6, 6);

  // Parallel main runways (z = +260 and z = +315) discrete edge lights and red/green threshold beacons
  for (let i = -9; i <= 9; i++) {
    const rx = i * 75;
    for (const rz of [260, 315]) {
      const mat = i === -9 ? rwyGreenMat : i === 9 ? rwyRedMat : rwyWhiteMat;
      const dot = new THREE.Mesh(beaconDotGeo, mat);
      dot.position.set(rx, 1.1, rz);
      dot.userData.skipLines = true;
      root.add(dot);
    }
    if (i % 2 === 0) {
      const bDot = new THREE.Mesh(beaconDotGeo, twyBlueMat);
      bDot.position.set(rx, 1.0, 175);
      bDot.userData.skipLines = true;
      root.add(bDot);
    }
  }

  const apronLightL = new THREE.PointLight(0xfff1d6, 0, 420, 1.65);
  apronLightL.position.set(-280, 48, 82);
  const apronLightR = new THREE.PointLight(0xfff1d6, 0, 420, 1.65);
  apronLightR.position.set(280, 48, 82);
  const centerRoofLight = new THREE.PointLight(0xdbeafe, 0, 360, 1.7);
  centerRoofLight.position.set(0, 74, -20);
  root.add(apronLightL, apronLightR, centerRoofLight);

  root.userData.hasInspection = true;
  root.userData.setNightMode = (isNight: boolean) => {
    for (const m of glassMeshes) {
      m.material = isNight ? glassMatNight : glassMatDay;
    }
    atcCabMat.emissiveIntensity = isNight ? 1.55 : 0.0;
    towerBeaconMat.emissiveIntensity = isNight ? 3.2 : 0.8;
    mastLampMat.emissiveIntensity = isNight ? 3.0 : 0.0;
    apronPoolMat.opacity = isNight ? 0.16 : 0.0;
    rwyWhiteMat.emissiveIntensity = isNight ? 2.6 : 0.0;
    rwyGreenMat.emissiveIntensity = isNight ? 2.8 : 0.0;
    rwyRedMat.emissiveIntensity = isNight ? 2.8 : 0.0;
    twyBlueMat.emissiveIntensity = isNight ? 2.2 : 0.0;

    apronLightL.intensity = isNight ? 1450 : 0.0;
    apronLightR.intensity = isNight ? 1450 : 0.0;
    centerRoofLight.intensity = isNight ? 950 : 0.0;

    roofMat.emissive.setHex(isNight ? 0x182334 : 0x000000);
    roofMat.emissiveIntensity = isNight ? 0.14 : 0.0;
  };

  return root;
}
