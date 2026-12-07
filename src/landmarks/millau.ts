import * as THREE from "three";
import { type SurfaceKit } from "../surfaces";
import { box, stone } from "./_shared";

/**
 * Millau Viaduct (Viaduc de Millau) - 1:1 true-world scale:
 * - Total length 2,460 m (8 spans: 204 m + 6 x 342 m + 204 m) running from +Z (north, Causse Rouge) to -Z (south, Causse du Larzac)
 * - True 3.025% longitudinal grade (lower north, higher south) and 20,000 m horizontal curve radius (arching gently west toward +X)
 * - 7 high-strength concrete piers (P1-P7), splitting longitudinally in the top 90 m into twin slender shafts for thermal expansion
 * - Pier P2 reaches 245 m + 4.2 m trapezoidal steel box deck + 87 m white inverted-Y "needle-eye" steel pylon = 343 m total height
 * - 154 single-plane semi-fan stay cables (7 pylons x 11 pairs) rendered via InstancedMesh
 * - Tarn Gorge embankments, river channel, and layered semi-transparent valley morning mist
 * - Full night lighting (warm-gold roadway strips, cool-white pylon/pier uplighting, and red aviation beacons)
 */
export function createMillauViaduct(_kit: SurfaceKit): THREE.Group {
  const root = new THREE.Group();

  // True 1:1 scale parameters (meters)
  const halfLen = 1230; // Total length 2,460 m: z in [-1230 (South), +1230 (North)]
  const radiusR = 20000; // True horizontal curve radius: 20,000 m
  const deckWidth = 32.05; // Dual 2-lane carriageway + hard shoulders: total width 32.05 m
  const deckDepth = 4.2; // Trapezoidal steel box girder depth at centerline: 4.2 m
  const pylonHeight = 87.0; // Pylon height: 87 m (38 m inverted-Y legs + 49 m upper mast)

  // Horizontal curve offset (mid-span arches gently ~37.8 m west toward +X, zero at abutments)
  const curveX = (z: number): number => {
    const u = z / halfLen;
    const maxBow = (halfLen * halfLen) / (2 * radiusR); // ≈ 37.82 m
    return maxBow * (1 - u * u);
  };
  const curveSlopeDXDZ = (z: number): number => {
    const maxBow = (halfLen * halfLen) / (2 * radiusR);
    return (-2 * maxBow * z) / (halfLen * halfLen);
  };

  // True 3.025% longitudinal grade: north end (+1230) lower, south end (-1230) higher
  // At deepest valley pier P2 (z = +684): deck underside = 245 m, pylon tip ~ 245 + 4.2 + 87 = 336.2 m
  const grade = 0.03025;
  const p2Z = 684;
  const deckY = (z: number): number => 245.0 + (p2Z - z) * grade;

  // Positions and true clear heights of the 7 piers (north P1 to south P7)
  const piers = [
    { name: "P1", z: 1026, height: 94.5 },
    { name: "P2", z: 684, height: 245.0 },
    { name: "P3", z: 342, height: 221.0 },
    { name: "P4", z: 0, height: 144.2 },
    { name: "P5", z: -342, height: 136.4 },
    { name: "P6", z: -684, height: 111.9 },
    { name: "P7", z: -1026, height: 77.6 },
  ];

  // Material definitions
  const concreteMat = stone(0xd4d1c8, 0.82, 0.04); // B60 high-performance light warm-gray concrete piers
  const concreteDarkMat = stone(0x8e8c84, 0.88, 0.05); // Pier-top bearings and expansion joint shadow
  const steelDeckMat = new THREE.MeshStandardMaterial({
    color: 0xdce4ec, // Bright silver-white aerodynamic steel box girder webs and fairings
    roughness: 0.42,
    metalness: 0.46,
  });
  const pylonMat = new THREE.MeshStandardMaterial({
    color: 0xeef2f6, // Iconic pure-white steel pylons
    roughness: 0.36,
    metalness: 0.34,
  });
  const cableMat = new THREE.MeshStandardMaterial({
    color: 0xf8fafc,
    roughness: 0.28,
    metalness: 0.35,
  });
  const windScreenMat = new THREE.MeshStandardMaterial({
    color: 0xbfd7ea,
    roughness: 0.22,
    metalness: 0.15,
    transparent: true,
    opacity: 0.46,
    side: THREE.DoubleSide,
  });
  const abutmentMat = stone(0xb7b3a8, 0.9, 0.03);



  // Roadway canvas texture (dual 2-lane highway + central median + white dashed lines)
  let roadTexture: THREE.CanvasTexture | null = null;
  if (typeof document !== "undefined") {
    const cv = document.createElement("canvas");
    cv.width = 256;
    cv.height = 512;
    const ctx = cv.getContext("2d");
    if (ctx) {
      ctx.fillStyle = "#363b42";
      ctx.fillRect(0, 0, 256, 512);
      // Subtle asphalt aggregate grain
      for (let i = 0; i < 900; i++) {
        const rx = (i * 73) % 256;
        const ry = (i * 137) % 512;
        ctx.fillStyle = i % 2 === 0 ? "rgba(255,255,255,0.04)" : "rgba(0,0,0,0.06)";
        ctx.fillRect(rx, ry, 2, 2);
      }
      // Central cable-anchorage median strip
      ctx.fillStyle = "#8a929a";
      ctx.fillRect(114, 0, 28, 512);
      ctx.fillStyle = "#c4ccd4";
      ctx.fillRect(112, 0, 3, 512);
      ctx.fillRect(141, 0, 3, 512);
      // Outer hard-shoulder solid edge lines
      ctx.fillStyle = "#e8edf2";
      ctx.fillRect(24, 0, 4, 512);
      ctx.fillRect(228, 0, 4, 512);
      // Dashed lane dividers
      for (let y = 0; y < 512; y += 64) {
        ctx.fillRect(68, y + 10, 3, 30);
        ctx.fillRect(185, y + 10, 3, 30);
      }
      roadTexture = new THREE.CanvasTexture(cv);
      roadTexture.wrapS = THREE.ClampToEdgeWrapping;
      roadTexture.wrapT = THREE.RepeatWrapping;
      roadTexture.repeat.set(1, 28);
      roadTexture.colorSpace = THREE.SRGBColorSpace;
    }
  }
  const roadMat = new THREE.MeshStandardMaterial({
    color: roadTexture ? 0xffffff : 0x3b4048,
    map: roadTexture,
    roughness: 0.84,
    metalness: 0.08,
  });

  // 1. North and south plateau abutments (C0 Causse Rouge / C8 Causse du Larzac; sleek cap beams blending into hillsides without bulky columns)

  for (const [endZ, dir] of [
    [halfLen, 1],
    [-halfLen, -1],
  ] as const) {
    const ey = deckY(endZ);
    const ex = curveX(endZ);
    const yaw = Math.atan(curveSlopeDXDZ(endZ));
    const pitch = Math.atan(grade);
    const abut = new THREE.Group();
    abut.position.set(ex, ey, endZ);
    abut.rotation.order = "YXZ";
    abut.rotation.y = yaw;
    abut.rotation.x = pitch;
    // Low, sleek concrete abutment cap beam and approach transition (7.5 m tall, no protruding sub-columns)
    box(abut, abutmentMat, deckWidth + 3.2, 7.5, 18, 0, -3.5, dir * 9);
    box(abut, roadMat, deckWidth - 1.6, 0.9, 24, 0, deckDepth - 0.1, dir * 12);
    root.add(abut);
  }

  // 2. Segmented curved + 3.025% graded trapezoidal aerodynamic steel box deck and translucent windscreens
  const deckSegs = 48;
  const dz = (halfLen * 2) / deckSegs;
  const roadGlowMat = new THREE.MeshStandardMaterial({
    color: 0xfef3c7,
    emissive: 0xf59e0b,
    emissiveIntensity: 0.0,
    roughness: 0.35,
  });

  // Trapezoidal steel box girder cross-section (32.05 m wide, 10 m bottom width, 4.2 m deep)
  const boxShape = new THREE.Shape();
  boxShape.moveTo(-deckWidth / 2, deckDepth);
  boxShape.lineTo(deckWidth / 2, deckDepth);
  boxShape.lineTo(deckWidth / 2 - 2.2, deckDepth - 1.3);
  boxShape.lineTo(5.6, 0);
  boxShape.lineTo(-5.6, 0);
  boxShape.lineTo(-deckWidth / 2 + 2.2, deckDepth - 1.3);
  boxShape.closePath();

  const segExtrudeGeo = new THREE.ExtrudeGeometry(boxShape, {
    depth: dz + 0.8,
    bevelEnabled: false,
    steps: 1,
  });
  segExtrudeGeo.translate(0, 0, -(dz + 0.8) / 2);

  const roadStripGeo = new THREE.PlaneGeometry(deckWidth - 1.6, dz + 0.6);
  roadStripGeo.rotateX(-Math.PI / 2);

  for (let i = 0; i < deckSegs; i++) {
    const z0 = -halfLen + i * dz;
    const z1 = z0 + dz;
    const zm = (z0 + z1) / 2;
    const xm = curveX(zm);
    const ym = deckY(zm);
    const yaw = Math.atan(curveSlopeDXDZ(zm));
    const pitch = Math.atan(grade); // Slopes downward toward +Z (north lower, south higher)

    const segGroup = new THREE.Group();
    segGroup.position.set(xm, ym, zm);
    segGroup.rotation.order = "YXZ";
    segGroup.rotation.y = yaw;
    segGroup.rotation.x = pitch;

    const girder = new THREE.Mesh(segExtrudeGeo, steelDeckMat);
    segGroup.add(girder);

    const road = new THREE.Mesh(roadStripGeo, roadMat);
    road.position.y = deckDepth + 0.14;
    road.userData.keepUv = true;
    road.userData.skipLines = true;
    segGroup.add(road);

    // 3 m tall translucent windscreens along both edges + night warm-gold light strips
    for (const sx of [-1, 1]) {
      // Outer bright-white aerodynamic fairing guardrails
      const fairing = new THREE.Mesh(new THREE.BoxGeometry(0.9, 1.25, dz + 0.5), pylonMat);
      fairing.position.set(sx * (deckWidth / 2 - 0.2), deckDepth - 0.2, 0);
      fairing.userData.skipLines = true;
      segGroup.add(fairing);

      const screen = new THREE.Mesh(new THREE.BoxGeometry(0.45, 3.2, dz + 0.4), windScreenMat);
      screen.position.set(sx * (deckWidth / 2 - 0.55), deckDepth + 1.6, 0);
      screen.userData.skipLines = true;
      segGroup.add(screen);

      const lightStrip = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.7, dz + 0.3), roadGlowMat);
      lightStrip.position.set(sx * (deckWidth / 2 - 1.5), deckDepth + 0.65, 0);
      lightStrip.userData.skipLines = true;
      segGroup.add(lightStrip);
    }

    root.add(segGroup);
  }

  // 3. Seven iconic concrete piers (tapered lower shaft + top 90 m twin split legs) and 87 m white inverted-Y steel pylons
  const beaconMats: THREE.MeshStandardMaterial[] = [];
  const cableData: Array<{ p0: THREE.Vector3; p1: THREE.Vector3 }> = [];

  for (const pier of piers) {
    const pz = pier.z;
    const px = curveX(pz);
    const py = deckY(pz); // Deck underside elevation
    const groundY = 0;
    const yaw = Math.atan(curveSlopeDXDZ(pz));

    const pierGroup = new THREE.Group();
    pierGroup.position.set(px, 0, pz);
    pierGroup.rotation.y = yaw;

    // Concrete spread footing pad
    box(pierGroup, concreteDarkMat, 22, 6, 16, 0, groundY + 1, 0);

    // Pier body: splits longitudinally in the top 90 m into twin slender blades (or proportionally if total height < 95 m)
    const splitH = 90;
    const splitBaseY = py - splitH;
    const lowerH = Math.max(0, splitBaseY - groundY);

    if (lowerH > 2) {
      // Lower tapered hollow polygonal concrete pier (wider in X, slender in Z with chamfered diamond cross-section)
      const lowerGeo = new THREE.CylinderGeometry(1.0, 1.38, lowerH, 6);
      lowerGeo.scale(10.8, 1, 6.4);
      const lowerMesh = new THREE.Mesh(lowerGeo, concreteMat);
      lowerMesh.position.set(0, groundY + lowerH / 2, 0);
      pierGroup.add(lowerMesh);

      // Vertical architectural pier grooves accentuating height
      for (const sx of [-1, 1]) {
        box(pierGroup, concreteDarkMat, 1.4, lowerH, 2.2, sx * 9.8, groundY + lowerH / 2, 0);
      }
    }

    // Upper 90 m twin longitudinal split shafts (spreading into a Y-shape beneath the deck with an open "needle-eye" slot)
    const bladeSegs = 6;
    const segH = splitH / bladeSegs;
    for (const sz of [-1, 1]) {
      for (let k = 0; k < bladeSegs; k++) {
        const t0 = k / bladeSegs;
        const t1 = (k + 1) / bladeSegs;
        const tm = (t0 + t1) / 2;
        const yCenter = splitBaseY + tm * splitH;
        // Twin shafts spread wider longitudinally approaching the deck (1.6 m -> 4.8 m) while tapering transversely
        const zOffset = sz * (1.6 + 3.2 * Math.pow(tm, 0.85));
        const bladeW = 18.2 - 4.6 * tm;
        const bladeThick = 3.2 - 0.7 * tm;
        box(pierGroup, concreteMat, bladeW, segH + 0.35, bladeThick, 0, yCenter, zOffset);
      }
      // Pier-top spherical bearing crosshead
      box(pierGroup, concreteDarkMat, 14.8, 2.8, 3.6, 0, py - 1.4, sz * 4.8);
    }

    // 4. 87 m white inverted-Y steel pylon above deck (38 m split legs + 49 m slender upper mast)
    const pylonBaseY = py + deckDepth;
    const legH = 38.0;
    const mastH = pylonHeight - legH; // 49.0 m

    // Inverted-Y twin steel legs spreading along Z to form the signature eye opening
    for (const sz of [-1, 1]) {
      const legBottomZ = sz * 5.2;
      const legTopZ = sz * 0.9;
      const dx = 0;
      const dy = legH;
      const dzLeg = legTopZ - legBottomZ;
      const legLen = Math.hypot(dy, dzLeg);
      const legMesh = new THREE.Mesh(new THREE.BoxGeometry(4.2, legLen, 3.0), pylonMat);
      legMesh.position.set(dx, pylonBaseY + legH / 2, (legBottomZ + legTopZ) / 2);
      legMesh.rotation.x = Math.atan2(dzLeg, dy);
      pierGroup.add(legMesh);
    }

    // Upper 49 m tapered white steel mast (diamond/hexagonal section tapering to the tip)
    const mastGeo = new THREE.CylinderGeometry(0.85, 2.85, mastH, 6);
    mastGeo.scale(1.2, 1, 1.65);
    const mastMesh = new THREE.Mesh(mastGeo, pylonMat);
    mastMesh.position.set(0, pylonBaseY + legH + mastH / 2, 0);
    pierGroup.add(mastMesh);

    // Red aviation obstruction beacon at pylon tip
    const bMat = new THREE.MeshStandardMaterial({
      color: 0xff3b30,
      emissive: 0xff2211,
      emissiveIntensity: 0.4,
      roughness: 0.25,
    });
    beaconMats.push(bMat);
    const beacon = new THREE.Mesh(new THREE.SphereGeometry(1.45, 10, 8), bMat);
    beacon.position.set(0, pylonBaseY + pylonHeight + 1.4, 0);
    beacon.userData.skipLines = true;
    pierGroup.add(beacon);

    root.add(pierGroup);

    // 5. Collect world coordinates for 11 pairs of fan stay cables per pylon (7 x 11 x 2 = 154 cables)
    const pairs = 11;
    for (let j = 0; j < pairs; j++) {
      const frac = j / (pairs - 1); // 0 = shortest inner stay, 1 = longest outer stay
      const anchorY = pylonBaseY + 42.0 + frac * 31.0; // Pylon anchor height: 42 m - 73 m above deck
      const spanDist = 30.0 + frac * 124.0; // Deck anchor distance from pylon: 30 m - 154 m

      for (const side of [-1, 1]) {
        const targetZ = pz + side * spanDist;
        if (Math.abs(targetZ) > halfLen - 14) continue;
        const p0 = new THREE.Vector3(px, anchorY, pz);
        const p1 = new THREE.Vector3(curveX(targetZ), deckY(targetZ) + deckDepth + 0.5, targetZ);
        cableData.push({ p0, p1 });
      }
    }
  }

  // Batch-render all 154 stay cables with InstancedMesh
  const cableGeo = new THREE.CylinderGeometry(0.58, 0.58, 1, 5);
  const cableInst = new THREE.InstancedMesh(cableGeo, cableMat, cableData.length);
  cableInst.userData.skipLines = true;
  const dummy = new THREE.Object3D();
  const upVec = new THREE.Vector3(0, 1, 0);
  const dirVec = new THREE.Vector3();
  const midVec = new THREE.Vector3();

  cableData.forEach(({ p0, p1 }, idx) => {
    dirVec.subVectors(p1, p0);
    const len = dirVec.length();
    midVec.addVectors(p0, p1).multiplyScalar(0.5);
    dummy.position.copy(midVec);
    dummy.quaternion.setFromUnitVectors(upVec, dirVec.normalize());
    dummy.scale.set(1, len, 1);
    dummy.updateMatrix();
    cableInst.setMatrixAt(idx, dummy.matrix);
  });
  cableInst.instanceMatrix.needsUpdate = true;
  root.add(cableInst);

  // 6. Layered semi-transparent Tarn Gorge morning mist bands (floating at 30-95 m for the "bridge in the clouds" look)
  let mistTexture: THREE.CanvasTexture | null = null;
  if (typeof document !== "undefined") {
    const cv = document.createElement("canvas");
    cv.width = 256;
    cv.height = 256;
    const ctx = cv.getContext("2d");
    if (ctx) {
      const grad = ctx.createRadialGradient(128, 128, 10, 128, 128, 124);
      grad.addColorStop(0, "rgba(244, 248, 255, 0.58)");
      grad.addColorStop(0.5, "rgba(232, 240, 250, 0.26)");
      grad.addColorStop(1, "rgba(225, 236, 248, 0.0)");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 256, 256);
      mistTexture = new THREE.CanvasTexture(cv);
      mistTexture.colorSpace = THREE.SRGBColorSpace;
    }
  }
  const mistMat = new THREE.MeshBasicMaterial({
    color: 0xf4f8ff,
    map: mistTexture,
    transparent: true,
    opacity: 0.42,
    depthWrite: false,
    side: THREE.DoubleSide,
  });

  const mistLayers = [
    { x: -45, y: 42, z: 640, sx: 620, sz: 720 },
    { x: 55, y: 68, z: 460, sx: 680, sz: 680 },
    { x: -20, y: 94, z: 260, sx: 580, sz: 620 },
    { x: 35, y: 58, z: 820, sx: 540, sz: 560 },
    { x: -30, y: 80, z: -80, sx: 560, sz: 640 },
    { x: 40, y: 108, z: 520, sx: 520, sz: 580 },
  ];
  for (const m of mistLayers) {
    const plane = new THREE.Mesh(new THREE.PlaneGeometry(m.sx, m.sz), mistMat);
    plane.rotation.x = -Math.PI / 2;
    plane.position.set(m.x, m.y, m.z);
    plane.userData.keepUv = true;
    plane.userData.skipLines = true;
    root.add(plane);
  }

  // 7. Night lighting: warm-white uplights on the 7 inverted-Y pylons, dual roadway light ribbons, and red tip beacons
  const pylonWashLights: THREE.PointLight[] = [];
  for (const pier of piers) {
    const pz = pier.z;
    const px = curveX(pz);
    const dy = deckY(pz);
    const wash = new THREE.PointLight(0xfff0d4, 0, 145, 1.5);
    wash.position.set(px, dy + 32, pz);
    root.add(wash);
    pylonWashLights.push(wash);
  }

  root.userData.setNightMode = (isNight: boolean) => {
    roadGlowMat.emissive.setHex(0xffe8b5);
    roadGlowMat.emissiveIntensity = isNight ? 2.1 : 0.0;
    pylonMat.emissive.setHex(isNight ? 0xffe4bd : 0x000000);
    pylonMat.emissiveIntensity = isNight ? 0.28 : 0.0;
    concreteMat.emissive.setHex(0x000000);
    concreteMat.emissiveIntensity = 0.0;
    cableMat.emissive.setHex(isNight ? 0xdbeafe : 0x000000);
    cableMat.emissiveIntensity = isNight ? 0.20 : 0.0;
    for (const wl of pylonWashLights) {
      wl.intensity = isNight ? 880 : 0.0;
    }
    mistMat.color.setHex(isNight ? 0x5c7799 : 0xf4f8ff);
    mistMat.opacity = isNight ? 0.20 : 0.46;
    for (const bm of beaconMats) {
      bm.emissiveIntensity = isNight ? 3.2 : 0.4;
    }
  };

  return root;
}
