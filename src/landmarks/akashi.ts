import * as THREE from "three";
import { type SurfaceKit } from "../surfaces";
import { box, cyl, stone } from "./_shared";

/**
 * Akashi Kaikyo Bridge (1:1 real-world scale):
 * Total length 3,911 m (1,991 m main span + two 960 m side spans), twin wind-resistant steel truss towers 282.8 m tall,
 * 65 m navigation clearance and 35.5 m deck width, spanning the Akashi Strait between Maiko (Kobe) and Iwaya (Awaji Island).
 * Uses 3 independent gravity-catenary parabolic main cables (downward sag y'' > 0 on main and side spans) + fitted vertical suspenders + night pearl light chain.
 */
export function createAkashiKaikyoBridge(_kit: SurfaceKit): THREE.Group {
  const root = new THREE.Group();

  const towerMat = new THREE.MeshStandardMaterial({
    color: 0x9ab0b6, // Iconic pale gray-green paint finish
    roughness: 0.4,
    metalness: 0.42,
  });
  const trussDarkMat = new THREE.MeshStandardMaterial({
    color: 0x5c7178,
    roughness: 0.46,
    metalness: 0.48,
  });
  const deckRoadMat = new THREE.MeshStandardMaterial({
    color: 0x333c44,
    roughness: 0.84,
    metalness: 0.12,
  });
  const cableMat = new THREE.MeshStandardMaterial({
    color: 0xdce6f0,
    roughness: 0.34,
    metalness: 0.52,
  });
  const concreteMat = stone(0xb8b5ad, 0.88, 0.04);

  // 1:1 real-world engineering dimensions (meters)
  const halfMain = 995.5;   // 1,991 m main span
  const halfTotal = 1955.5; // 3,911 m total length (two 960 m side spans)
  const deckY = 65;         // True 65 m navigation clearance
  const towerTopY = 282.8;  // True 282.8 m tower-top cable saddle height
  const deckW = 35.5;       // True 35.5 m 6-lane stiffening truss width
  const cableHalfX = 18.2;

  // 1. Double-deck steel stiffening truss and 6-lane asphalt roadway
  box(root, deckRoadMat, deckW - 2, 3.0, halfTotal * 2, 0, deckY + 2.5, 0);
  box(root, trussDarkMat, deckW + 2, 12.0, halfTotal * 2, 0, deckY - 9.5, 0);
  for (const sx of [-1, 1]) {
    box(root, towerMat, 1.4, 3.2, halfTotal * 2, sx * (deckW / 2 + 0.5), deckY + 3.5, 0);
  }

  // 2. Massive gravity concrete anchorages at both ends (Maiko/Kobe side & Awaji Island side)
  for (const sz of [-1, 1]) {
    const az = sz * halfTotal;
    box(root, concreteMat, 64, 68, 78, 0, -4, az);
    box(root, stone(0x9ca3af, 0.86), 52, 10, 62, 0, 64, az);
  }

  // 3. Twin 282.8 m steel truss wind-resistant towers (80 m underwater caissons + 5 crossbeams + iconic X-bracing)
  const towerBeaconMats: THREE.MeshStandardMaterial[] = [];
  for (const sz of [-1, 1]) {
    const tz = sz * halfMain;
    // Circular underwater caisson foundation
    cyl(root, concreteMat, 38, 42, 22, 0, -6, tz, 28);
    box(root, concreteMat, 58, 12, 28, 0, 16, tz);

    const towerColBase = 16;
    const towerColH = towerTopY - towerColBase;

    for (const sx of [-1, 1]) {
      const colGeo = new THREE.CylinderGeometry(3.8, 5.8, towerColH, 8);
      const col = new THREE.Mesh(colGeo, towerMat);
      col.position.set(sx * cableHalfX, towerColBase + towerColH / 2, tz);
      root.add(col);

      // Tower-top cable saddles
      box(root, trussDarkMat, 6.2, 4.5, 9.0, sx * cableHalfX, towerTopY - 2.0, tz);

      const bMat = new THREE.MeshStandardMaterial({
        color: 0xff3b30,
        emissive: 0xff2211,
        emissiveIntensity: 0.35,
        roughness: 0.25,
      });
      towerBeaconMats.push(bMat);
      const beacon = new THREE.Mesh(new THREE.SphereGeometry(2.4, 10, 8), bMat);
      beacon.position.set(sx * cableHalfX, towerTopY + 3.6, tz);
      beacon.userData.skipLines = true;
      root.add(beacon);
    }

    // 5 main crossbeams and iconic X-shaped wind bracing
    const beamLevels = [deckY - 8, 114, 166, 218, 270];
    for (let i = 0; i < beamLevels.length; i++) {
      const by = beamLevels[i];
      box(root, towerMat, cableHalfX * 2, 6.2, 6.8, 0, by, tz);
      if (i < beamLevels.length - 1) {
        const y0 = by + 4.0;
        const y1 = beamLevels[i + 1];
        const midY = (y0 + y1) / 2;
        const dy = y1 - y0;
        const dx = cableHalfX * 1.9;
        const diagLen = Math.hypot(dx, dy);
        const angle = Math.atan2(dy, dx);
        for (const dir of [-1, 1]) {
          const brace = new THREE.Mesh(new THREE.BoxGeometry(diagLen, 2.6, 3.6), trussDarkMat);
          brace.position.set(0, midY, tz);
          brace.rotation.z = dir * angle;
          root.add(brace);
        }
      }
    }
  }

  // 4. Gravity parabolic suspension cable curve (downward sag y'' > 0 on main and side spans, crisp bend at tower saddles)
  const midSpanY = deckY + 8.0;
  const anchorY = deckY + 6.0;
  const sideSpanSag = 38.0;

  const cableY = (z: number): number => {
    const absZ = Math.abs(z);
    if (absZ <= halfMain) {
      const u = absZ / halfMain;
      return midSpanY + (towerTopY - midSpanY) * (u * u);
    }
    const t = Math.min(1, (absZ - halfMain) / (halfTotal - halfMain));
    const linear = towerTopY * (1 - t) + anchorY * t;
    return Math.max(anchorY, linear - sideSpanSag * 4 * t * (1 - t));
  };

  const spans: Array<[number, number, number]> = [
    [-halfTotal, -halfMain, 32],
    [-halfMain, halfMain, 56],
    [halfMain, halfTotal, 32],
  ];

  const suspenderPositions: Array<{ x: number; y0: number; y1: number; z: number }> = [];
  const pearlPositions: Array<{ x: number; y: number; z: number; color: number }> = [];
  const pearlPalette = [0x38bdf8, 0x34d399, 0xfbbf24, 0xf472b6, 0xe0f2fe];

  for (const sx of [-1, 1]) {
    const cx = sx * cableHalfX;
    for (const [z0, z1, segs] of spans) {
      const pts: THREE.Vector3[] = [];
      for (let i = 0; i <= segs; i++) {
        const z = z0 + (i / segs) * (z1 - z0);
        pts.push(new THREE.Vector3(cx, cableY(z), z));
      }
      const curve = new THREE.CatmullRomCurve3(pts);
      const cableGeo = new THREE.TubeGeometry(curve, segs, 1.85, 8, false);
      const cableMesh = new THREE.Mesh(cableGeo, cableMat);
      cableMesh.userData.skipLines = true;
      root.add(cableMesh);
    }

    let pIdx = 0;
    for (let z = -halfTotal + 42; z <= halfTotal - 42; z += 42) {
      if (Math.abs(Math.abs(z) - halfMain) < 32) continue;
      const y = cableY(z);
      suspenderPositions.push({ x: cx, y0: deckY + 3.0, y1: y, z });
      pearlPositions.push({
        x: cx,
        y: y + 2.4,
        z,
        color: pearlPalette[pIdx++ % pearlPalette.length],
      });
    }
  }

  // InstancedMesh vertical suspender cables
  const suspGeo = new THREE.CylinderGeometry(0.45, 0.45, 1, 5);
  const suspInst = new THREE.InstancedMesh(suspGeo, cableMat, suspenderPositions.length);
  const dummy = new THREE.Object3D();
  suspenderPositions.forEach((s, idx) => {
    const h = Math.max(1.0, s.y1 - s.y0);
    dummy.position.set(s.x, s.y0 + h / 2, s.z);
    dummy.scale.set(1, h, 1);
    dummy.updateMatrix();
    suspInst.setMatrixAt(idx, dummy.matrix);
  });
  suspInst.instanceMatrix.needsUpdate = true;
  root.add(suspInst);

  // InstancedMesh nighttime pearl illumination lights
  const pearlMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: 0xffffff,
    emissiveIntensity: 0.08,
    roughness: 0.2,
  });
  const pearlInst = new THREE.InstancedMesh(
    new THREE.SphereGeometry(2.1, 8, 6),
    pearlMat,
    pearlPositions.length,
  );
  const tmpColor = new THREE.Color();
  pearlPositions.forEach((p, idx) => {
    dummy.position.set(p.x, p.y, p.z);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    pearlInst.setMatrixAt(idx, dummy.matrix);
    tmpColor.setHex(p.color);
    pearlInst.setColorAt(idx, tmpColor);
  });
  pearlInst.instanceMatrix.needsUpdate = true;
  if (pearlInst.instanceColor) pearlInst.instanceColor.needsUpdate = true;
  root.add(pearlInst);

  const roadGlowMat = new THREE.MeshStandardMaterial({
    color: 0xfef3c7,
    emissive: 0xf59e0b,
    emissiveIntensity: 0.0,
    roughness: 0.35,
  });
  for (const sx of [-1, 1]) {
    const strip = new THREE.Mesh(new THREE.BoxGeometry(1.0, 1.1, halfTotal * 1.96), roadGlowMat);
    strip.position.set(sx * 12.5, deckY + 4.8, 0);
    strip.userData.skipLines = true;
    root.add(strip);
  }

  // Warm-white uplighting at the base of the twin 282.8 m towers
  const akTowerLights: THREE.PointLight[] = [];
  for (const sz of [-1, 1]) {
    const tl = new THREE.PointLight(0xfff1dc, 0, 320, 1.4);
    tl.position.set(0, 118, sz * halfMain);
    root.add(tl);
    akTowerLights.push(tl);
  }

  // Animated gradient 'pearl' light strand (Akashi Kaikyo Bridge's signature seasonal rainbow pearl lighting)
  const pearlStops = [
    new THREE.Color(0x38bdf8), // Seto Inland Sea blue
    new THREE.Color(0x34d399), // Emerald green
    new THREE.Color(0xfbbf24), // Warm pearl gold
    new THREE.Color(0xf472b6), // Sakura pink
    new THREE.Color(0xa78bfa), // Violet
  ];
  const pearlColorA = new THREE.Color();
  let akAnimTime = 0;

  const updatePearlChain = () => {
    for (let idx = 0; idx < pearlPositions.length; idx++) {
      const p = pearlPositions[idx];
      const u = (p.z + halfTotal) / (halfTotal * 2);
      const t = (u * 3.0 - akAnimTime * 0.16) % pearlStops.length;
      const wrapped = (t + pearlStops.length) % pearlStops.length;
      const i0 = Math.floor(wrapped);
      const i1 = (i0 + 1) % pearlStops.length;
      const f = wrapped - i0;
      const smooth = f * f * (3 - 2 * f);
      pearlColorA.copy(pearlStops[i0]).lerp(pearlStops[i1], smooth);
      pearlInst.setColorAt(idx, pearlColorA);
    }
    if (pearlInst.instanceColor) pearlInst.instanceColor.needsUpdate = true;
  };

  root.userData.setNightMode = (isNight: boolean) => {
    if (isNight) updatePearlChain();
    pearlMat.emissiveIntensity = isNight ? 2.35 : 0.06;
    roadGlowMat.emissiveIntensity = isNight ? 1.55 : 0.0;
    for (const bm of towerBeaconMats) {
      bm.emissiveIntensity = isNight ? 3.2 : 0.35;
    }
    for (const tl of akTowerLights) {
      tl.intensity = isNight ? 2200 : 0.0;
    }
    towerMat.emissive.setHex(isNight ? 0x2a3d4a : 0x000000);
    towerMat.emissiveIntensity = isNight ? 0.18 : 0.0;
  };

  root.userData.updateAnimation = (dt: number, isNight: boolean) => {
    if (!isNight) return;
    akAnimTime += dt;
    updatePearlChain();
  };

  return root;
}
