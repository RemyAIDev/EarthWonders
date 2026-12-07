import * as THREE from "three";
import { type SurfaceKit } from "../surfaces";
import { box, cyl, frustumGeo, stone } from "./_shared";

/**
 * 1024x1024 Yucatan weathered Mayan limestone synced diffuse + bump texture:
 * Matched to Chichen Itza reference photos: sun-bleached silver-gray cream limestone base + subtle ashlar courses + tropical gray-black lichen weathering.
 */
function makeMayanLimestoneMaps(): { map: THREE.CanvasTexture; bumpMap: THREE.CanvasTexture } {
  const w = 1024;
  const h = 1024;
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d")!;

  const b = document.createElement("canvas");
  b.width = w;
  b.height = h;
  const btx = b.getContext("2d")!;

  ctx.fillStyle = "#c8c2b5";
  ctx.fillRect(0, 0, w, h);
  btx.fillStyle = "#828282";
  btx.fillRect(0, 0, w, h);

  let seed = 1051;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  // 1. Soft, low-contrast Mayan limestone ashlar masonry courses (avoids harsh checkerboard contrast)
  const rows = 12;
  const rowH = h / rows;
  for (let r = 0; r < rows; r++) {
    const y = r * rowH;
    const cols = 5 + (r % 2);
    const colW = w / cols;
    const off = (r % 2) * (colW * 0.44);
    for (let col = -1; col <= cols; col++) {
      const delta = (rand() - 0.5) * 14;
      const base = 198 + delta;
      ctx.fillStyle = `rgb(${Math.round(base)}, ${Math.round(base - 6)}, ${Math.round(base - 17)})`;
      ctx.fillRect(col * colW + off + 1.5, y + 1.5, colW - 3, rowH - 3);

      const bv = Math.round(132 + delta * 1.4);
      btx.fillStyle = `rgb(${bv},${bv},${bv})`;
      btx.fillRect(col * colW + off + 1.5, y + 1.5, colW - 3, rowH - 3);
    }
    ctx.fillStyle = "rgba(82, 78, 70, 0.2)";
    ctx.fillRect(0, y, w, 2);
    btx.fillStyle = "#5a5a5a";
    btx.fillRect(0, y, w, 2.5);
  }

  // 2. Tropical rainforest gray-black lichen mottling and rain-wash weathering
  for (let i = 0; i < 220; i++) {
    const px = rand() * w;
    const py = rand() * h;
    const rad = 28 + rand() * 98;
    const dark = rand() > 0.35;
    const grad = ctx.createRadialGradient(px, py, 0, px, py, rad);
    grad.addColorStop(0, dark ? "rgba(74, 72, 66, 0.14)" : "rgba(232, 226, 212, 0.12)");
    grad.addColorStop(1, "rgba(200, 194, 181, 0)");
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(px, py, rad, 0, Math.PI * 2);
    ctx.fill();
  }

  const map = new THREE.CanvasTexture(c);
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.colorSpace = THREE.SRGBColorSpace;

  const bumpMap = new THREE.CanvasTexture(b);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;

  return { map, bumpMap };
}

/**
 * Build the sculpted Kukulkan Feathered Serpent stone head at the base of the north balustrade
 */
function addSculptedSerpentHead(
  parent: THREE.Object3D,
  mat: THREE.MeshStandardMaterial,
  darkMat: THREE.MeshStandardMaterial,
  x: number,
  z: number,
) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);

  // Plinth and lower jaw
  box(g, mat, 1.55, 0.45, 2.5, 0, 0, -0.35);
  // Deep shadow inside open jaws
  box(g, darkMat, 1.15, 0.72, 1.5, 0, 0.45, -0.75);
  // Flanking fangs
  for (const fx of [-0.46, 0.46]) {
    const fang = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.45, 6), mat);
    fang.rotation.x = Math.PI;
    fang.position.set(fx, 0.92, -1.25);
    fang.userData.skipLines = true;
    g.add(fang);
  }
  // Upper jaw, curled snout, and brow ridge
  box(g, mat, 1.65, 0.78, 2.35, 0, 1.05, -0.25);
  box(g, mat, 1.35, 0.52, 0.8, 0, 1.72, -0.75);
  // Feathered crest and neck collar
  box(g, mat, 2.05, 2.15, 0.78, 0, 0.1, 0.78);
  for (const ex of [-0.62, 0.62]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 6), darkMat);
    eye.position.set(ex, 1.55, -0.45);
    eye.userData.skipLines = true;
    g.add(eye);
  }
  parent.add(g);
}

/**
 * Chichen Itza — Temple of Kukulkan (El Castillo), Great Ball Court, Temple of the Warriors, and El Caracol Observatory
 * Reconstructed from Yucatan reference photography:
 * - Sun-bleached silver-cream weathered Mayan limestone texture with tropical lichen mottling
 * - 9 stepped battered terraces with recessed rectangular calendar panels (52 Mayan calendar panels)
 * - Summit Temple of Kukulkan: triple-bay north feathered-serpent portico, triple Puuc cornice friezes, and Chaac rain-god masks (accurate flat roof profile)
 * - Four 91-step steep stone staircases with continuous sloped balustrades (alfardas) + sculpted north serpent heads
 */
export function createChichenItza(_kit: SurfaceKit) {
  const root = new THREE.Group();
  root.name = "ChichenItza";

  const { map: stoneMap, bumpMap: stoneBump } = makeMayanLimestoneMaps();

  const lime = new THREE.MeshStandardMaterial({
    map: stoneMap,
    bumpMap: stoneBump,
    bumpScale: 0.65,
    color: 0xd4cfc2,
    roughness: 0.88,
    metalness: 0.02,
  });
  lime.userData.metersPerTile = 10.0;

  const limeLight = new THREE.MeshStandardMaterial({
    map: stoneMap,
    bumpMap: stoneBump,
    bumpScale: 0.55,
    color: 0xe2ddd0,
    roughness: 0.84,
    metalness: 0.02,
  });
  limeLight.userData.metersPerTile = 10.5;

  const limeWeathered = new THREE.MeshStandardMaterial({
    map: stoneMap,
    bumpMap: stoneBump,
    bumpScale: 0.72,
    color: 0xb0aa9d,
    roughness: 0.92,
    metalness: 0.02,
  });
  limeWeathered.userData.metersPerTile = 9.5;

  const panelShadow = stone(0x9a9486, 0.92);
  const chamberMat = stone(0x1f1c18, 0.96, 0.02);

  // =========================================================================
  // 1. Temple of Kukulkan 9 battered terrace tiers + signature recessed Mayan rectangular panels (52 panels)
  // =========================================================================
  let y = 0;
  let size = 55.3;
  const tierH = 2.65;

  // Per reference photos: each tier is a steep ~75 deg battered stone wall (0.72 m batter per side) + 1.45 m flat terrace walkway
  const wallTaper = 1.44; // Top width = size - 1.44 (0.72 m batter per side, ~75 deg slope)
  const wallBatterAng = Math.atan2(wallTaper * 0.5, tierH);

  for (let i = 0; i < 9; i++) {
    const topSize = size - wallTaper;
    const next = size - 4.35; // Step inward for the next tier to form crisp horizontal terrace ledges
    const layerMat = i % 3 === 1 ? limeWeathered : lime;
    const layer = new THREE.Mesh(frustumGeo(size, topSize, tierH), layerMat);
    layer.position.y = y;
    root.add(layer);

    // Subtle projecting top cornice coping along the 75 deg battered wall rim
    const cornice = new THREE.Mesh(frustumGeo(topSize + 0.36, topSize + 0.24, 0.3), limeLight);
    cornice.position.y = y + tierH - 0.28;
    cornice.userData.skipLines = true;
    root.add(cornice);

    // Recessed Mayan rectangular panels flush against all four 75 deg battered faces (52 calendar panels)
    const midHalf = (size + topSize) * 0.25;
    const wingStart = 6.0;
    const wingEnd = midHalf - 1.3;
    const wingSpan = Math.max(0, wingEnd - wingStart);
    const panelsPerWing = i < 4 ? 3 : i < 7 ? 2 : 1;

    if (wingSpan > 1.6) {
      const slotW = wingSpan / panelsPerWing;
      const pW = Math.max(1.3, slotW * 0.76);
      for (const yaw of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) {
        const pGrp = new THREE.Group();
        for (const side of [-1, 1] as const) {
          for (let k = 0; k < panelsPerWing; k++) {
            const px = side * (wingStart + (k + 0.5) * slotW);
            const panelHolder = new THREE.Group();
            panelHolder.position.set(px, y + tierH * 0.48, -midHalf - 0.04);
            panelHolder.rotation.x = wallBatterAng; // Tilt flush to match the 75 deg battered wall slope

            const frame = new THREE.Mesh(new THREE.BoxGeometry(pW + 0.28, 1.78, 0.2), limeLight);
            frame.userData.skipLines = true;
            const recess = new THREE.Mesh(new THREE.BoxGeometry(pW - 0.24, 1.24, 0.26), panelShadow);
            recess.position.z = -0.02;
            recess.userData.skipLines = true;
            panelHolder.add(frame, recess);
            pGrp.add(panelHolder);
          }
        }
        pGrp.rotation.y = yaw;
        root.add(pGrp);
      }
    }

    y += tierH;
    size = next;
  }

  // =========================================================================
  // 2. Summit Temple of Kukulkan (flat roof with triple Puuc cornices + north triple-bay serpent-column portico)
  // =========================================================================
  const topY = y;
  box(root, limeLight, 15.2, 0.52, 15.2, 0, topY, 0);
  box(root, lime, 13.8, 5.8, 13.8, 0, topY + 0.52, 0);

  // Signature Puuc/Toltec triple horizontal projecting cornice bands and Chaac mask frieze
  box(root, limeLight, 14.35, 0.36, 14.35, 0, topY + 4.15, 0);
  box(root, limeWeathered, 14.1, 1.12, 14.1, 0, topY + 4.51, 0);
  box(root, limeLight, 14.65, 0.48, 14.65, 0, topY + 5.63, 0);
  // Low surviving roof-edge crenellated merlons (restrained, preserving the flat summit silhouette)
  for (const yaw of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) {
    const mGrp = new THREE.Group();
    for (let m = -5.4; m <= 5.4; m += 2.7) {
      box(mGrp, limeWeathered, 0.55, 0.42, 0.32, m, topY + 6.11, -6.95);
    }
    // Central Chaac rain-god relief mask block on each frieze face
    box(mGrp, limeLight, 2.1, 0.92, 0.34, 0, topY + 4.6, -7.12);
    mGrp.rotation.y = yaw;
    root.add(mGrp);
  }

  // North main entrance (-Z): wide triple-bay dark portico with 2 stout feathered-serpent columns
  box(root, limeLight, 6.8, 4.15, 0.65, 0, topY + 0.52, -6.78);
  box(root, chamberMat, 5.8, 3.65, 1.6, 0, topY + 0.52, -6.45);
  for (const sx of [-1.25, 1.25]) {
    cyl(root, limeLight, 0.42, 0.46, 3.65, sx, topY + 0.52, -6.82, 12);
    box(root, limeLight, 1.02, 0.34, 1.02, sx, topY + 3.88, -6.82);
  }

  // East, south, and west facades: single recessed rectangular temple doorway
  for (const yaw of [Math.PI / 2, Math.PI, -Math.PI / 2]) {
    const door = new THREE.Group();
    box(door, limeLight, 3.4, 3.95, 0.55, 0, topY + 0.52, -6.78);
    box(door, chamberMat, 2.25, 3.45, 1.4, 0, topY + 0.52, -6.5);
    door.rotation.y = yaw;
    root.add(door);
  }

  // =========================================================================
  // 3. Four 91-step steep stone staircases + continuous sloped balustrades (alfardas) + north serpent heads
  // =========================================================================
  const stairZ0 = -31.2;
  const stairZ1 = -9.6;
  const stairRun = stairZ1 - stairZ0;
  const stairRise = topY;
  const stairLen = Math.hypot(stairRise, stairRun);
  const stairPitch = Math.atan2(stairRise, stairRun);
  const stairMidZ = (stairZ0 + stairZ1) * 0.5;
  const stairMidY = stairRise * 0.5;

  for (const dir of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) {
    const stair = new THREE.Group();

    // Solid sloped staircase backing ramp
    const rampGeo = new THREE.BoxGeometry(8.6, 1.4, stairLen);
    const ramp = new THREE.Mesh(rampGeo, lime);
    ramp.position.set(0, stairMidY - 0.65, stairMidZ + 0.45);
    ramp.rotation.x = -stairPitch;
    ramp.userData.skipLines = true;
    stair.add(ramp);

    // 64 densely packed weathered stone stair treads (InstancedMesh for performance)
    const stepCount = 64;
    const stepGeo = new THREE.BoxGeometry(8.4, 0.44, 0.72);
    const stepInst = new THREE.InstancedMesh(stepGeo, limeWeathered, stepCount);
    const sDummy = new THREE.Object3D();
    for (let i = 0; i < stepCount; i++) {
      const t = i / (stepCount - 1);
      sDummy.position.set(0, 0.2 + t * (stairRise - 0.22), stairZ0 + t * stairRun);
      sDummy.updateMatrix();
      stepInst.setMatrixAt(i, sDummy.matrix);
    }
    stepInst.instanceMatrix.needsUpdate = true;
    stepInst.userData.skipLines = true;
    stair.add(stepInst);

    // Flanking continuous sloped balustrades (alfardas)
    for (const sx of [-1, 1]) {
      const alfGeo = new THREE.BoxGeometry(1.18, 1.9, stairLen + 0.55);
      const alf = new THREE.Mesh(alfGeo, limeLight);
      alf.position.set(sx * 4.78, stairMidY + 0.22, stairMidZ);
      alf.rotation.x = -stairPitch;
      stair.add(alf);
    }

    if (dir === 0) {
      addSculptedSerpentHead(stair, limeLight, chamberMat, -4.78, -32.55);
      addSculptedSerpentHead(stair, limeLight, chamberMat, 4.78, -32.55);
    }

    stair.rotation.y = dir;
    root.add(stair);
  }

  // =========================================================================
  // 4. Great Ball Court, El Caracol Observatory, Temple of the Warriors colonnade, and surrounding Yucatan jungle canopy ring
  // =========================================================================
  const court = new THREE.Group();
  for (const sx of [-1, 1]) {
    box(court, lime, 10.5, 8.4, 96, sx * 22, 0, 0);
    box(court, limeLight, 11.2, 0.7, 97, sx * 22, 8.4, 0);
    box(court, limeWeathered, 3.6, 2.2, 92, sx * 15.2, 0, 0);
  }
  box(court, limeWeathered, 38, 2.4, 10, 0, 0, -51);
  box(court, lime, 14, 5.2, 7.5, 0, 2.4, -52);
  box(court, chamberMat, 5.5, 3.4, 1.5, 0, 2.4, -48.5);
  box(court, limeWeathered, 38, 2.4, 10, 0, 0, 51);
  box(court, lime, 18, 4.6, 7.5, 0, 2.4, 52);
  box(court, lime, 11, 7.5, 12, 22, 8.4, 38);
  box(court, chamberMat, 4.2, 4.2, 1.5, 16.8, 9.2, 38);
  const ringL = new THREE.Mesh(new THREE.TorusGeometry(1.5, 0.28, 8, 16), limeLight);
  ringL.position.set(-16.2, 6.4, 0);
  ringL.rotation.y = Math.PI / 2;
  const ringR = ringL.clone();
  ringR.position.x = 16.2;
  court.add(ringL, ringR);
  court.position.set(-118, 0, -88);
  root.add(court);

  const caracol = new THREE.Group();
  box(caracol, lime, 30, 3.4, 30, 0, 0, 0);
  box(caracol, limeWeathered, 22, 2.4, 22, 0, 3.4, 0);
  cyl(caracol, limeLight, 8.8, 9.6, 12.2, 0, 5.8, 0, 24);
  cyl(caracol, limeWeathered, 9.4, 9.4, 0.65, 0, 17.8, 0, 24);
  cyl(caracol, lime, 6.8, 7.2, 6.8, 0, 18.4, 0, 20);
  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(7.2, 18, 10, 0, Math.PI * 2, 0, Math.PI * 0.52),
    lime,
  );
  dome.position.set(0, 25.0, 0);
  caracol.add(dome);
  box(caracol, chamberMat, 3.0, 4.2, 1.2, 0, 6.2, -9.4);
  box(caracol, chamberMat, 2.0, 2.4, 1.1, 3.2, 20.0, -6.5);
  caracol.position.set(-72, 0, 58);
  root.add(caracol);

  const warriors = new THREE.Group();
  for (let t = 0; t < 4; t++) {
    const s = 34 - t * 4.4;
    box(warriors, t % 2 === 0 ? lime : limeWeathered, s, 2.4, s, 0, t * 2.4, 0);
  }
  box(warriors, limeLight, 14, 5.0, 12, 0, 9.6, 0);
  box(warriors, chamberMat, 5.2, 3.6, 1.4, -7.1, 9.6, 0);
  const colGeo = new THREE.BoxGeometry(0.95, 3.8, 0.95);
  const colInst = new THREE.InstancedMesh(colGeo, limeLight, 36);
  const cDummy = new THREE.Object3D();
  let cIdx = 0;
  for (let gx = 0; gx < 6; gx++) {
    for (let gz = 0; gz < 6; gz++) {
      cDummy.position.set(-22 - gx * 3.4, 1.9, -12 + gz * 4.8);
      cDummy.updateMatrix();
      colInst.setMatrixAt(cIdx++, cDummy.matrix);
    }
  }
  colInst.instanceMatrix.needsUpdate = true;
  warriors.add(colInst);
  warriors.position.set(-96, 0, 6);
  root.add(warriors);

  const treeMat = stone(0x2c4f26, 0.92, 0.02);
  const treeGeo = new THREE.DodecahedronGeometry(4.8, 1);
  const treeCount = 72;
  const treeInst = new THREE.InstancedMesh(treeGeo, treeMat, treeCount);
  const tDummy = new THREE.Object3D();
  let seed = 505;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  for (let i = 0; i < treeCount; i++) {
    const a = (i / treeCount) * Math.PI * 2 + (rand() - 0.5) * 0.14;
    const r = 74 + rand() * 78;
    const tx = Math.cos(a) * r - 18;
    const tz = Math.sin(a) * r - 10;
    const sc = 0.85 + rand() * 0.95;
    tDummy.position.set(tx, 3.4 * sc, tz);
    tDummy.scale.set(sc * 1.15, sc * 0.85, sc * 1.15);
    tDummy.rotation.y = rand() * Math.PI * 2;
    tDummy.updateMatrix();
    treeInst.setMatrixAt(i, tDummy.matrix);
  }
  treeInst.instanceMatrix.needsUpdate = true;
  treeInst.userData.skipLines = true;
  root.add(treeInst);

  // =========================================================================
  // 5. Night mode (Kukulkan Nights Mayan light-and-sound grazing illumination)
  // =========================================================================
  const pyramidTarget = new THREE.Object3D();
  pyramidTarget.position.set(0, topY * 0.55, 0);
  root.add(pyramidTarget);

  const northGraze = new THREE.SpotLight(0xffae42, 0, 140, 0.62, 0.5, 1.45);
  northGraze.position.set(0, 4.5, -42);
  northGraze.target = pyramidTarget;

  const westGraze = new THREE.SpotLight(0xffa438, 0, 130, 0.6, 0.5, 1.5);
  westGraze.position.set(42, 4.5, 0);
  westGraze.target = pyramidTarget;

  const templeSanctuary = new THREE.PointLight(0xffd78a, 0, 38, 1.7);
  templeSanctuary.position.set(0, topY + 3.8, -3.5);
  root.add(northGraze, westGraze, templeSanctuary);

  root.userData.setNightMode = (isNight: boolean) => {
    northGraze.intensity = isNight ? 1450 : 0.0;
    westGraze.intensity = isNight ? 1150 : 0.0;
    templeSanctuary.intensity = isNight ? 240 : 0.0;

    for (const m of [lime, limeWeathered, limeLight]) {
      m.emissive.setHex(0x000000);
      m.emissiveIntensity = 0.0;
    }
    treeMat.color.setHex(isNight ? 0x0e1d10 : 0x2c4f26);
  };

  return root;
}
