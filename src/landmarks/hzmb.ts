import * as THREE from "three";
import { type SurfaceKit } from "../surfaces";

export function createHZMB(_kit: SurfaceKit): THREE.Group {
  const group = new THREE.Group();
  group.name = "HZMB";

  // 1. Materials

  const islandConcreteMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    roughness: 0.65,
    metalness: 0.1,
  });
  const revetmentMat = new THREE.MeshStandardMaterial({
    color: 0x475569, // Accropode wave-breaker armor revetment slope
    roughness: 0.92,
    metalness: 0.06,
  });
  const armorToeMat = new THREE.MeshStandardMaterial({
    color: 0x334155, // Dark-grey waterline Accropode toe-armor concrete
    roughness: 0.95,
    metalness: 0.04,
  });
  const bridgeMat = new THREE.MeshStandardMaterial({
    color: 0xf8fafc, // High-strength precast off-white structural concrete with salt-spray coating
    roughness: 0.32,
    metalness: 0.18,
  });
  const glassDayMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8, // Ocean-blue panoramic insulated curtain-wall glass (low metalness avoids dark look without envMap)
    roughness: 0.16,
    metalness: 0.28,
  });
  const glassNightMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b, // Nighttime dark glass backing + warm-white interior office/exhibition glow
    emissive: 0xffe4a8,
    emissiveIntensity: 1.45,
    roughness: 0.22,
  });
  const lawnMat = new THREE.MeshStandardMaterial({
    color: 0x2d6a4f,
    roughness: 0.92,
    metalness: 0.02,
  });
  const roadMat = new THREE.MeshStandardMaterial({
    color: 0x334155,
    roughness: 0.85,
    metalness: 0.08,
  });
  const redRoadMat = new THREE.MeshStandardMaterial({
    color: 0xb91c1c, // Signature deep-red ceramic-aggregate anti-skid deceleration pavement
    roughness: 0.82,
    metalness: 0.05,
  });
  const plazaGoldMat = new THREE.MeshStandardMaterial({
    color: 0xd6c4b2, // Beige granite paving for the bow scenic observation plaza
    roughness: 0.72,
    metalness: 0.1,
  });
  const barrierMat = new THREE.MeshStandardMaterial({
    color: 0x94a3b8,
    roughness: 0.6,
  });
  const metalMat = new THREE.MeshStandardMaterial({
    color: 0x94a3b8,
    metalness: 0.85,
    roughness: 0.25,
  });
  const beaconMat = new THREE.MeshStandardMaterial({
    color: 0xef4444,
    emissive: 0xef4444,
    emissiveIntensity: 0.8,
  });
  const lampGlowMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: 0xfef08a,
    emissiveIntensity: 0.0,
  });
  const louverMat = new THREE.MeshStandardMaterial({
    color: 0xffffff, // Pure-white glossy reflective sun-shading portal frames
    roughness: 0.22,
    metalness: 0.15,
  });


  // 2. Authentic Aerodynamic Oyster-Shell East Artificial Island Deck
  const shape = new THREE.Shape();
  shape.moveTo(0, 230);
  shape.bezierCurveTo(48, 225, 78, 185, 88, 130);
  shape.bezierCurveTo(96, 75, 96, -20, 86, -80);
  shape.bezierCurveTo(76, -140, 52, -195, 30, -240);
  shape.bezierCurveTo(18, -265, 8, -278, 0, -280);
  shape.bezierCurveTo(-8, -278, -18, -265, -30, -240);
  shape.bezierCurveTo(-52, -195, -76, -140, -86, -80);
  shape.bezierCurveTo(-96, -20, -96, 75, -88, 130);
  shape.bezierCurveTo(-78, 185, -48, 225, 0, 230);

  // Island deck elevation plinth
  const deckGeo = new THREE.ExtrudeGeometry(shape, { depth: 7.2, bevelEnabled: false });
  deckGeo.rotateX(Math.PI / 2);
  deckGeo.translate(0, 7.2, 0);
  const islandDeck = new THREE.Mesh(deckGeo, islandConcreteMat);
  islandDeck.userData.skipLines = true;
  group.add(islandDeck);

  // Wave-breaker Accropode armor revetment slope & seawall crest parapet
  const pts = shape.getSpacedPoints(180);
  const revPos: number[] = [];
  const toePos: number[] = [];
  const wallPos: number[] = [];
  const N = pts.length;

  for (let i = 0; i < N; i++) {
    const cur = pts[i];
    const pPrev = pts[(i - 1 + N) % N];
    const pNext = pts[(i + 1) % N];
    const dx = pNext.x - pPrev.x;
    const dy = pNext.y - pPrev.y;
    const len = Math.hypot(dx, dy) || 1;
    const nx = -dy / len;
    const nz = dx / len;

    // Revetment slope vertices: crest (y=7.2m) to waterline (y=0.0m, +11.5m outward)
    revPos.push(cur.x, 7.2, cur.y);
    revPos.push(cur.x + nx * 11.5, 0.0, cur.y + nz * 11.5);

    // Submerged Accropode toe armor (+11.5m ~ 16.5m outward, y=0.0m ~ 0.8m)
    toePos.push(cur.x + nx * 11.5, 0.6, cur.y + nz * 11.5);
    toePos.push(cur.x + nx * 16.5, 0.0, cur.y + nz * 16.5);

    // White seawall parapet vertices: outer and inner faces (y=7.2m ~ 8.3m, 0.8m thick)
    wallPos.push(cur.x, 7.2, cur.y);
    wallPos.push(cur.x, 8.3, cur.y);
    wallPos.push(cur.x - nx * 0.8, 8.3, cur.y - nz * 0.8);
    wallPos.push(cur.x - nx * 0.8, 7.2, cur.y - nz * 0.8);
  }

  const revIndices: number[] = [];
  const toeIndices: number[] = [];
  const wallIndices: number[] = [];
  for (let i = 0; i < N - 1; i++) {
    const t0 = 2 * i;
    const b0 = 2 * i + 1;
    const t1 = 2 * (i + 1);
    const b1 = 2 * (i + 1) + 1;
    revIndices.push(t0, b0, t1);
    revIndices.push(b0, b1, t1);

    toeIndices.push(t0, b0, t1);
    toeIndices.push(b0, b1, t1);

    const i0 = 4 * i;
    const i1 = 4 * (i + 1);
    wallIndices.push(i0 + 0, i1 + 0, i0 + 1);
    wallIndices.push(i1 + 0, i1 + 1, i0 + 1);
    wallIndices.push(i0 + 1, i1 + 1, i0 + 2);
    wallIndices.push(i1 + 1, i1 + 2, i0 + 2);
    wallIndices.push(i0 + 2, i1 + 2, i0 + 3);
    wallIndices.push(i1 + 2, i1 + 3, i0 + 3);
  }

  const revGeo = new THREE.BufferGeometry();
  revGeo.setAttribute("position", new THREE.Float32BufferAttribute(revPos, 3));
  revGeo.setIndex(revIndices);
  revGeo.computeVertexNormals();
  const revMesh = new THREE.Mesh(revGeo, revetmentMat);
  revMesh.userData.skipLines = true;

  const toeGeo = new THREE.BufferGeometry();
  toeGeo.setAttribute("position", new THREE.Float32BufferAttribute(toePos, 3));
  toeGeo.setIndex(toeIndices);
  toeGeo.computeVertexNormals();
  const toeMesh = new THREE.Mesh(toeGeo, armorToeMat);
  toeMesh.userData.skipLines = true;
  group.add(revMesh, toeMesh);

  const wallGeo = new THREE.BufferGeometry();
  wallGeo.setAttribute("position", new THREE.Float32BufferAttribute(wallPos, 3));
  wallGeo.setIndex(wallIndices);
  wallGeo.computeVertexNormals();
  const parapetMesh = new THREE.Mesh(wallGeo, bridgeMat);
  parapetMesh.userData.skipLines = true;
  group.add(parapetMesh);

  // Perimeter inspection road looping around the island
  const ringRoadGeo = new THREE.RingGeometry(76, 83, 60);
  ringRoadGeo.scale(1.02, 2.55, 1.0);
  ringRoadGeo.rotateX(-Math.PI / 2);
  const ringRoad = new THREE.Mesh(ringRoadGeo, roadMat);
  ringRoad.position.set(0, 7.25, 0);
  ringRoad.userData.skipLines = true;
  group.add(ringRoad);

  // Landscaped greenery strips flanking the island center
  const lawnLeftGeo = new THREE.CylinderGeometry(25, 25, 0.2, 32);
  lawnLeftGeo.scale(0.8, 1, 3.2);
  const lawnLeft = new THREE.Mesh(lawnLeftGeo, lawnMat);
  lawnLeft.position.set(-45, 7.3, -50);
  lawnLeft.userData.skipLines = true;
  const lawnRight = lawnLeft.clone();
  lawnRight.position.set(45, 7.3, -50);
  group.add(lawnLeft, lawnRight);

  // 3. Hong Kong Link Marine Prestressed Continuous Box-Girder Viaduct
  // Seamless connection from island tail (z = -275m) out to open sea (z = -1185m), no gaps or stray towers
  const VIADUCT_START_Z = -275;
  const VIADUCT_END_Z = -1185;
  const pierSpacing = 65;
  const viaductStations: number[] = [];
  for (let sz = VIADUCT_START_Z; sz >= VIADUCT_END_Z; sz -= pierSpacing) {
    viaductStations.push(sz);
  }

  // Build continuous twin-box precast girder spans
  for (let i = 0; i < viaductStations.length - 1; i++) {
    const z0 = viaductStations[i];
    const z1 = viaductStations[i + 1];
    const spanLen = z0 - z1; // 65m
    const spanCenterZ = (z0 + z1) / 2;

    const t0 = Math.min(1.0, (-275 - z0) / 220);
    const y0 = 7.2 + t0 * 7.8;
    const t1 = Math.min(1.0, (-275 - z1) / 220);
    const y1 = 7.2 + t1 * 7.8;
    const spanDeckY = (y0 + y1) / 2;
    const slopeAngle = Math.atan2(y1 - y0, spanLen);

    // Left and right precast segmental twin box girders
    const spanGeo = new THREE.BoxGeometry(14.2, 3.2, spanLen + 0.4);
    spanGeo.rotateX(slopeAngle);

    const leftGirder = new THREE.Mesh(spanGeo, bridgeMat);
    leftGirder.position.set(-8.5, spanDeckY - 0.2, spanCenterZ);
    const rightGirder = new THREE.Mesh(spanGeo, bridgeMat);
    rightGirder.position.set(8.5, spanDeckY - 0.2, spanCenterZ);
    group.add(leftGirder, rightGirder);

    // Asphalt carriageway deck
    const roadGeo = new THREE.BoxGeometry(31.5, 0.4, spanLen + 0.4);
    roadGeo.rotateX(slopeAngle);
    const roadMesh = new THREE.Mesh(roadGeo, roadMat);
    roadMesh.position.set(0, spanDeckY + 1.45, spanCenterZ);
    roadMesh.userData.skipLines = true;
    group.add(roadMesh);

    // Central crash barrier and outer guard walls
    const medGeo = new THREE.BoxGeometry(1.2, 1.1, spanLen + 0.4);
    medGeo.rotateX(slopeAngle);
    const medMesh = new THREE.Mesh(medGeo, barrierMat);
    medMesh.position.set(0, spanDeckY + 2.0, spanCenterZ);
    medMesh.userData.skipLines = true;

    const parGeo = new THREE.BoxGeometry(0.8, 1.2, spanLen + 0.4);
    parGeo.rotateX(slopeAngle);
    const leftParapet = new THREE.Mesh(parGeo, bridgeMat);
    leftParapet.position.set(-15.6, spanDeckY + 2.05, spanCenterZ);
    const rightParapet = new THREE.Mesh(parGeo, bridgeMat);
    rightParapet.position.set(15.6, spanDeckY + 2.05, spanCenterZ);
    group.add(medMesh, leftParapet, rightParapet);

    // Mid-span central streetlight poles
    const lampPole = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.18, 5.0, 8), metalMat);
    lampPole.position.set(0, spanDeckY + 4.5, spanCenterZ);
    const lampHead = new THREE.Mesh(new THREE.SphereGeometry(0.45, 8, 8), lampGlowMat);
    lampHead.position.set(0, spanDeckY + 7.0, spanCenterZ);
    lampHead.userData.skipLines = true;
    group.add(lampPole, lampHead);
  }

  // Marine pile caps and corrosion-resistant twin-column piers at each station
  for (let i = 1; i < viaductStations.length; i++) {
    const pz = viaductStations[i];
    const t = Math.min(1.0, (-275 - pz) / 220);
    const deckY = 7.2 + t * 7.8;

    // Marine pile cap / caisson foundation at waterline
    const capGeo = new THREE.BoxGeometry(32, 3.2, 8.5);
    const cap = new THREE.Mesh(capGeo, islandConcreteMat);
    cap.position.set(0, 1.6, pz);
    group.add(cap);

    // Streamlined seawater-resistant high-strength concrete twin pier columns
    const colHeight = Math.max(2.0, deckY - 4.5);
    const colGeo = new THREE.CylinderGeometry(2.4, 2.8, colHeight, 16);
    colGeo.scale(1.0, 1.0, 1.4);
    const leftCol = new THREE.Mesh(colGeo, islandConcreteMat);
    leftCol.position.set(-8.5, 3.2 + colHeight / 2, pz);
    const rightCol = new THREE.Mesh(colGeo, islandConcreteMat);
    rightCol.position.set(8.5, 3.2 + colHeight / 2, pz);
    group.add(leftCol, rightCol);

    // Pier crosshead diaphragm and bearing pads
    const crosshead = new THREE.Mesh(new THREE.BoxGeometry(30, 1.6, 6.0), islandConcreteMat);
    crosshead.position.set(0, deckY - 1.2, pz);
    group.add(crosshead);
  }

  // 4. Island-Tail Landing Transition & Red Anti-Skid Deceleration Zone
  // Joins the island tail at z = -275m
  const approachRoad = new THREE.Mesh(new THREE.BoxGeometry(31.5, 0.35, 75), roadMat);
  approachRoad.position.set(0, 7.35, -237.5);
  approachRoad.userData.skipLines = true;
  const approachMedian = new THREE.Mesh(new THREE.BoxGeometry(1.2, 1.0, 75), barrierMat);
  approachMedian.position.set(0, 7.9, -237.5);
  approachMedian.userData.skipLines = true;
  group.add(approachRoad, approachMedian);

  // Signature deep-red high-friction ceramic-aggregate deceleration pavement
  const redApproach = new THREE.Mesh(new THREE.BoxGeometry(27, 0.38, 40), redRoadMat);
  redApproach.position.set(0, 7.39, -180);
  redApproach.userData.skipLines = true;
  group.add(redApproach);

  // 5. Immersed-Tube Subsea Tunnel Open Ramp & 15 White Light-Filtering Louver Pergolas
  const troughLen = 135;
  const troughCenterZ = -92.5;
  const troughDrop = 11.7; // Descends from 7.2m to -4.5m
  const rampSlopeAngle = Math.atan2(troughDrop, troughLen);

  // Reinforced-concrete flood-barrier deep trough retaining walls
  const wallLGeo = new THREE.BoxGeometry(1.8, 12, troughLen);
  const wallL = new THREE.Mesh(wallLGeo, islandConcreteMat);
  wallL.position.set(-14.8, 1.5, troughCenterZ);
  const wallR = new THREE.Mesh(wallLGeo, islandConcreteMat);
  wallR.position.set(14.8, 1.5, troughCenterZ);
  group.add(wallL, wallR);

  // Open-ramp red anti-skid roadway diving into the sea (+rampSlopeAngle: lower y as z increases, 7.2m down to -4.5m)
  const rampFloorGeo = new THREE.BoxGeometry(28, 0.5, troughLen);
  rampFloorGeo.rotateX(rampSlopeAngle);
  const rampFloor = new THREE.Mesh(rampFloorGeo, redRoadMat);
  rampFloor.position.set(0, 1.35, troughCenterZ);
  rampFloor.userData.skipLines = true;
  group.add(rampFloor);

  // 15 continuous white portal light-filtering pergola frames
  const pergolaGroup = new THREE.Group();
  for (let i = 0; i < 15; i++) {
    const pz = -155 + i * 8.6;
    const frac = i / 14;
    const roadY = 7.2 - frac * troughDrop;
    const beamY = roadY + 5.6; // Constant 5.6m vertical clearance

    // Overhead portal crossbeam (bold white-painted frame)
    const beam = new THREE.Mesh(new THREE.BoxGeometry(31.4, 1.4, 1.8), louverMat);
    beam.position.set(0, beamY, pz);
    pergolaGroup.add(beam);

    // Left and right load-bearing columns
    const postHeight = 5.6;
    const postGeo = new THREE.BoxGeometry(1.5, postHeight, 1.8);
    const postL = new THREE.Mesh(postGeo, louverMat);
    postL.position.set(-14.2, roadY + postHeight / 2, pz);
    const postR = new THREE.Mesh(postGeo, louverMat);
    postR.position.set(14.2, roadY + postHeight / 2, pz);
    pergolaGroup.add(postL, postR);

    // 4 horizontal sun-shading louver blades beneath the crossbeam
    for (let b = 1; b <= 4; b++) {
      const blade = new THREE.Mesh(new THREE.BoxGeometry(27.5, 0.22, 0.9), louverMat);
      blade.position.set(0, beamY - b * 0.45, pz);
      pergolaGroup.add(blade);
    }
  }
  group.add(pergolaGroup);

  // Tunnel portal headwall and dual immersed-tube bores
  const portalWall = new THREE.Mesh(new THREE.BoxGeometry(36, 14, 20), bridgeMat);
  portalWall.position.set(0, 2.5, -15);
  const boreMat = new THREE.MeshBasicMaterial({ color: 0x030712 });
  const boreLeft = new THREE.Mesh(new THREE.BoxGeometry(12.2, 6.2, 22), boreMat);
  boreLeft.position.set(-7.2, 0.0, -15);
  const boreRight = new THREE.Mesh(new THREE.BoxGeometry(12.2, 6.2, 22), boreMat);
  boreRight.position.set(7.2, 0.0, -15);
  group.add(portalWall, boreLeft, boreRight);

  // 6. Cruise-Ship Streamlined Operations Terminal & Maritime Control Spire
  // Replicates stepped cantilevered white deck overhangs, deep-blue marine curtain walls, and conical control spire
  const cruiseGroup = new THREE.Group();
  const bldgCenterZ = 105;
  const nightWindows: THREE.Mesh[] = [];

  // Tier 1: Podium concourse deck (z 35~175m, 140m long, 60m wide)
  const t1Len = 140;
  const t1Width = 60;
  const t1Y = 7.2;
  const t1Height = 5.4;

  const t1DeckGeo = new THREE.CylinderGeometry(t1Width / 2, (t1Width + 3) / 2, 0.9, 48);
  t1DeckGeo.scale(1.0, 1.0, (t1Len + 4) / t1Width);
  const t1DeckSlab = new THREE.Mesh(t1DeckGeo, bridgeMat);
  t1DeckSlab.position.set(0, t1Y + t1Height + 0.45, bldgCenterZ);
  cruiseGroup.add(t1DeckSlab);

  const t1GlassGeo = new THREE.CylinderGeometry((t1Width - 3) / 2, (t1Width - 3) / 2, t1Height, 48);
  t1GlassGeo.scale(1.0, 1.0, (t1Len - 4) / t1Width);
  const t1Glass = new THREE.Mesh(t1GlassGeo, glassDayMat);
  t1Glass.position.set(0, t1Y + t1Height / 2, bldgCenterZ);
  cruiseGroup.add(t1Glass);
  nightWindows.push(t1Glass);

  // Tier 2: Promenade observation deck (z 46~162m, 116m long, 48m wide)
  const t2Len = 116;
  const t2Width = 48;
  const t2Y = t1Y + t1Height + 0.9;
  const t2Height = 4.8;

  const t2DeckGeo = new THREE.CylinderGeometry(t2Width / 2, (t2Width + 3) / 2, 0.9, 48);
  t2DeckGeo.scale(1.0, 1.0, (t2Len + 4) / t2Width);
  const t2DeckSlab = new THREE.Mesh(t2DeckGeo, bridgeMat);
  t2DeckSlab.position.set(0, t2Y + t2Height + 0.45, bldgCenterZ);
  cruiseGroup.add(t2DeckSlab);

  const t2GlassGeo = new THREE.CylinderGeometry((t2Width - 3) / 2, (t2Width - 3) / 2, t2Height, 48);
  t2GlassGeo.scale(1.0, 1.0, (t2Len - 4) / t2Width);
  const t2Glass = new THREE.Mesh(t2GlassGeo, glassDayMat);
  t2Glass.position.set(0, t2Y + t2Height / 2, bldgCenterZ);
  cruiseGroup.add(t2Glass);
  nightWindows.push(t2Glass);

  // Tier 3: Bridge upper deck (z 58~148m, 90m long, 38m wide)
  const t3Len = 90;
  const t3Width = 38;
  const t3Y = t2Y + t2Height + 0.9;
  const t3Height = 4.6;

  const t3DeckGeo = new THREE.CylinderGeometry(t3Width / 2, (t3Width + 3) / 2, 0.9, 48);
  t3DeckGeo.scale(1.0, 1.0, (t3Len + 4) / t3Width);
  const t3DeckSlab = new THREE.Mesh(t3DeckGeo, bridgeMat);
  t3DeckSlab.position.set(0, t3Y + t3Height + 0.45, bldgCenterZ);
  cruiseGroup.add(t3DeckSlab);

  const t3GlassGeo = new THREE.CylinderGeometry((t3Width - 3) / 2, (t3Width - 3) / 2, t3Height, 48);
  t3GlassGeo.scale(1.0, 1.0, (t3Len - 4) / t3Width);
  const t3Glass = new THREE.Mesh(t3GlassGeo, glassDayMat);
  t3Glass.position.set(0, t3Y + t3Height / 2, bldgCenterZ);
  cruiseGroup.add(t3Glass);
  nightWindows.push(t3Glass);

  // Tier 4: Airfoil shading roof canopy and rooftop viewing hall
  const t4Len = 64;
  const t4Width = 26;
  const t4Y = t3Y + t3Height + 0.9;
  const t4Height = 4.2;

  const canopyGeo = new THREE.CylinderGeometry(t4Width / 2, (t4Width + 5) / 2, 1.8, 48);
  canopyGeo.scale(1.0, 1.0, (t4Len + 10) / t4Width);
  const canopy = new THREE.Mesh(canopyGeo, bridgeMat);
  canopy.position.set(0, t4Y + t4Height + 0.9, bldgCenterZ);
  cruiseGroup.add(canopy);

  const t4GlassGeo = new THREE.CylinderGeometry((t4Width - 2.5) / 2, (t4Width - 2.5) / 2, t4Height, 48);
  t4GlassGeo.scale(1.0, 1.0, (t4Len - 2) / t4Width);
  const t4Glass = new THREE.Mesh(t4GlassGeo, glassDayMat);
  t4Glass.position.set(0, t4Y + t4Height / 2, bldgCenterZ);
  cruiseGroup.add(t4Glass);
  nightWindows.push(t4Glass);

  // White conical maritime traffic control spire
  const towerConeGeo = new THREE.ConeGeometry(5.2, 12, 32);
  const towerCone = new THREE.Mesh(towerConeGeo, bridgeMat);
  towerCone.position.set(0, t4Y + t4Height + 7.0, bldgCenterZ + 10);

  // 360-degree panoramic circular radar-control glazing
  const bridgeRingGeo = new THREE.TorusGeometry(3.6, 1.1, 16, 32);
  const bridgeRing = new THREE.Mesh(bridgeRingGeo, glassDayMat);
  bridgeRing.position.set(0, t4Y + t4Height + 9.5, bldgCenterZ + 10);
  bridgeRing.rotateX(Math.PI / 2);
  nightWindows.push(bridgeRing);

  // Stainless-steel communications and marine radar antenna mast
  const spireMast = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.42, 16, 12), metalMat);
  spireMast.position.set(0, t4Y + t4Height + 20.0, bldgCenterZ + 10);

  // Red aviation obstruction beacon
  const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.55, 12, 12), beaconMat);
  beacon.position.set(0, t4Y + t4Height + 28.0, bldgCenterZ + 10);
  beacon.userData.skipLines = true;

  cruiseGroup.add(towerCone, bridgeRing, spireMast, beacon);
  group.add(cruiseGroup);

  // 7. Semicircular Bow Scenic Observation Plaza
  const plazaGeo = new THREE.CylinderGeometry(28, 28, 0.3, 48);
  const plaza = new THREE.Mesh(plazaGeo, plazaGoldMat);
  plaza.position.set(0, 7.35, 198);
  plaza.userData.skipLines = true;
  group.add(plaza);

  const plazaLawnGeo = new THREE.RingGeometry(29, 36, 48);
  plazaLawnGeo.rotateX(-Math.PI / 2);
  const plazaLawn = new THREE.Mesh(plazaLawnGeo, lawnMat);
  plazaLawn.position.set(0, 7.36, 198);
  plazaLawn.userData.skipLines = true;
  group.add(plazaLawn);

  // 8. South-side Maritime Rescue & Patrol Wharf (+X is south under modelHeading=-75)
  const wharfGeo = new THREE.BoxGeometry(26, 3.8, 48);
  const wharf = new THREE.Mesh(wharfGeo, islandConcreteMat);
  wharf.position.set(98, 3.8, 10);
  wharf.userData.skipLines = true;
  group.add(wharf);

  // Marine concrete support pilings under the wharf
  for (let px = 90; px <= 106; px += 8) {
    for (let pz = -10; pz <= 30; pz += 12) {
      const piling = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 0.8, 4.2, 12), islandConcreteMat);
      piling.position.set(px, 2.1, pz);
      group.add(piling);
    }
  }

  // Two maritime rescue patrol boats
  for (let b = 0; b < 2; b++) {
    const boatZ = -2 + b * 20;
    const boatHullGeo = new THREE.BoxGeometry(5.2, 2.2, 14);
    const boatHull = new THREE.Mesh(boatHullGeo, bridgeMat);
    boatHull.position.set(115, 1.8, boatZ);
    const boatCabin = new THREE.Mesh(new THREE.BoxGeometry(4.0, 1.8, 7.0), glassDayMat);
    boatCabin.position.set(115, 3.4, boatZ - 1.0);
    group.add(boatHull, boatCabin);
  }

  // 8b. Continuous warm-white viaduct & tunnel-ramp streetlights + red/green marine navigation beacons at bow/wharf
  const roadStripMat = new THREE.MeshStandardMaterial({
    color: 0xfef9c3,
    emissive: new THREE.Color(0xfff1c1),
    emissiveIntensity: 0.0,
    roughness: 0.25,
  });
  for (const sx of [-1, 1]) {
    const strip = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.55, 480), roadStripMat);
    strip.position.set(sx * 16.5, 8.2, -25);
    strip.userData.skipLines = true;
    group.add(strip);
  }
  const greenNavMat = new THREE.MeshStandardMaterial({
    color: 0x22c55e,
    emissive: new THREE.Color(0x4ade80),
    emissiveIntensity: 0.4,
    roughness: 0.2,
  });
  const navGeo = new THREE.SphereGeometry(1.15, 8, 8);
  for (const [nx, ny, nz, isGreen] of [
    [0, 9.2, 228, true],
    [0, 9.2, -278, false],
    [110, 6.8, -12, true],
    [110, 6.8, 32, false],
  ] as Array<[number, number, number, boolean]>) {
    const nav = new THREE.Mesh(navGeo, isGreen ? greenNavMat : beaconMat);
    nav.position.set(nx, ny, nz);
    nav.userData.skipLines = true;
    group.add(nav);
  }

  // 9. Day / Night Mode Handler
  group.userData.setNightMode = (isNight: boolean) => {
    lampGlowMat.emissiveIntensity = isNight ? 2.6 : 0.0;
    roadStripMat.emissiveIntensity = isNight ? 1.85 : 0.0;
    beaconMat.emissiveIntensity = isNight ? 3.4 : 0.6;
    greenNavMat.emissiveIntensity = isNight ? 3.2 : 0.4;
    islandConcreteMat.color.setHex(isNight ? 0x475569 : 0xe2e8f0);
    nightWindows.forEach((w) => {
      w.material = isNight ? glassNightMat : glassDayMat;
    });
  };

  return group;
}

// --- 16. Golden Gate Bridge (San Francisco) ---
