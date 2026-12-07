import * as THREE from "three";
import { mapped, type SurfaceKit } from "../surfaces";
import {
  stone,
  box,
  pyramidGeo,
  frustumGeo,
  templeCourt,
  coursedPyramid,
} from "./_shared";

/**
 * 1024x1024 Giza Mokattam stepped limestone synchronized diffuse + bump maps:
 * Matches authentic Giza photography: dry sandy-brown warm grey stone + dense horizontal
 * stepped masonry courses + 4,500 years of Saharan wind-sand weathering.
 */
function makeGizaLimestoneMaps(): { map: THREE.CanvasTexture; bumpMap: THREE.CanvasTexture } {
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

  ctx.fillStyle = "#baa588";
  ctx.fillRect(0, 0, w, h);
  btx.fillStyle = "#808080";
  btx.fillRect(0, 0, w, h);

  let seed = 2560;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  // 1. Dense horizontal stepped masonry courses (evoking the ~210 courses of the Great Pyramid)
  const rows = 28;
  const rowH = h / rows;
  for (let r = 0; r < rows; r++) {
    const y = r * rowH;
    const cols = 10 + (r % 2);
    const colW = w / cols;
    const off = (r % 2) * (colW * 0.45);
    const rowShift = (rand() - 0.5) * 10;
    for (let col = -1; col <= cols; col++) {
      const delta = rowShift + (rand() - 0.5) * 12;
      const base = 186 + delta;
      ctx.fillStyle = `rgb(${Math.round(base)}, ${Math.round(base - 20)}, ${Math.round(base - 48)})`;
      ctx.fillRect(col * colW + off + 1, y + 1, colW - 2, rowH - 2);

      const bv = Math.round(136 + delta * 1.4);
      btx.fillStyle = `rgb(${bv},${bv},${bv})`;
      btx.fillRect(col * colW + off + 1, y + 1, colW - 2, rowH - 2);
    }
    // Deep shadow joints between horizontal stone courses
    ctx.fillStyle = "rgba(84, 68, 48, 0.28)";
    ctx.fillRect(0, y, w, 2.2);
    btx.fillStyle = "#484848";
    btx.fillRect(0, y, w, 2.6);
  }

  // 2. Saharan wind-blown sand erosion patches
  for (let i = 0; i < 180; i++) {
    const px = rand() * w;
    const py = rand() * h;
    const rad = 28 + rand() * 100;
    const dark = rand() > 0.45;
    const grad = ctx.createRadialGradient(px, py, 0, px, py, rad);
    grad.addColorStop(0, dark ? "rgba(98, 80, 56, 0.14)" : "rgba(222, 206, 180, 0.12)");
    grad.addColorStop(1, "rgba(186, 165, 136, 0)");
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
 * Builds the sculpted Great Sphinx of Giza:
 * Weathered layered limestone recumbent lion body, paws with Thutmose IV's red-granite
 * Dream Stele, wide-winged royal Nemes headdress, and weathered broken-nose pharaoh face.
 */
function createGreatSphinxGroup(
  sphinxMat: THREE.MeshStandardMaterial,
  trenchMat: THREE.MeshStandardMaterial,
  _paleMat: THREE.MeshStandardMaterial,
  steleMat: THREE.MeshStandardMaterial,
  templeMat: THREE.MeshStandardMaterial,
): THREE.Group {
  const sphinx = new THREE.Group();

  // 2. Weathered layered limestone lion torso, haunches, and curled tail
  const haunch = new THREE.Mesh(new THREE.SphereGeometry(12.2, 20, 14), sphinxMat);
  haunch.scale.set(1.18, 0.82, 1.42);
  haunch.position.set(0, 9.6, -18);
  haunch.userData.skipLines = true;
  sphinx.add(haunch);

  const body = new THREE.Mesh(new THREE.CapsuleGeometry(9.4, 32, 12, 18), sphinxMat);
  body.rotation.x = Math.PI / 2;
  body.scale.set(1.1, 1.0, 0.88);
  body.position.set(0, 9.8, 3);
  body.userData.skipLines = true;
  sphinx.add(body);

  // Hind-leg musculature and tail curled against the flank
  for (const side of [-1, 1] as const) {
    const leg = new THREE.Mesh(new THREE.CapsuleGeometry(3.8, 11, 8, 10), sphinxMat);
    leg.rotation.x = Math.PI / 2;
    leg.position.set(side * 9.0, 3.8, -20);
    leg.userData.skipLines = true;
    sphinx.add(leg);
  }
  const tail = new THREE.Mesh(new THREE.TorusGeometry(8.5, 1.05, 8, 16, Math.PI * 0.72), sphinxMat);
  tail.rotation.set(Math.PI / 2, 0, Math.PI / 5);
  tail.position.set(8.6, 7.8, -27.5);
  tail.userData.skipLines = true;
  sphinx.add(tail);

  // Smoothly rounded weathered lion chest and shoulders (blending seamlessly into neck, headdress, and paws)
  const chest = new THREE.Mesh(new THREE.SphereGeometry(11.4, 22, 16), sphinxMat);
  chest.scale.set(0.95, 1.02, 1.08);
  chest.position.set(0, 11.4, 23.8);
  chest.userData.skipLines = true;
  sphinx.add(chest);

  const upperBack = new THREE.Mesh(new THREE.SphereGeometry(9.8, 18, 14), sphinxMat);
  upperBack.scale.set(0.98, 0.85, 1.15);
  upperBack.position.set(0, 14.2, 20.5);
  upperBack.userData.skipLines = true;
  sphinx.add(upperBack);
  for (const side of [-1, 1] as const) {
    box(sphinx, sphinxMat, 5.6, 4.8, 22, side * 7.4, 0, 31);
    box(sphinx, sphinxMat, 5.2, 4.2, 7.8, side * 7.4, 0, 46);
    for (const claw of [-1.5, 0, 1.5]) {
      const digit = new THREE.Mesh(new THREE.BoxGeometry(1.15, 2.5, 4.6), sphinxMat);
      digit.position.set(side * 7.4 + claw, 1.25, 51.8);
      sphinx.add(digit);
    }
  }

  // Dream Stele of Thutmose IV between the paws (calibrated to ~3.6m tall x 2.2m wide, weathered Aswan reddish-grey granite)
  box(sphinx, trenchMat, 2.7, 0.45, 1.3, 0, 0, 42.5);
  const stele = new THREE.Mesh(new THREE.BoxGeometry(2.2, 2.5, 0.68), steleMat);
  stele.position.set(0, 0.45 + 1.25, 42.5);
  sphinx.add(stele);
  const steleTop = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.1, 0.68, 16), steleMat);
  steleTop.rotation.x = Math.PI / 2;
  steleTop.position.set(0, 0.45 + 2.5, 42.5);
  sphinx.add(steleTop);

  // 3. Sculpted pharaoh head and trapezoidal wide-winged Nemes headdress
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(4.0, 5.5, 6.0, 16), sphinxMat);
  neck.position.set(0, 20.0, 32.5);
  neck.userData.skipLines = true;
  sphinx.add(neck);

  // Pharaoh face (sculpted brow ridge, deep eye sockets, and historically weathered broken nose)
  const headGeo = new THREE.SphereGeometry(5.8, 24, 18);
  const hPos = headGeo.getAttribute("position");
  for (let i = 0; i < hPos.count; i++) {
    let x = hPos.getX(i);
    let y = hPos.getY(i);
    let z = hPos.getZ(i);
    x *= 0.86;
    y *= 1.12;
    z *= 0.9;
    // Brow ridge
    if (z > 2.5 && y > 1.0 && y < 2.6) z += 0.55;
    // Soft recessed eye sockets
    if (z > 2.8 && y > -0.2 && y < 1.2 && Math.abs(x) > 0.9 && Math.abs(x) < 3.0) z -= 0.52;
    // Dignified square jawline
    if (z > 1.5 && y < -2.2) x *= 0.78;
    hPos.setXYZ(i, x, y, z);
  }
  hPos.needsUpdate = true;
  headGeo.computeVertexNormals();
  const head = new THREE.Mesh(headGeo, sphinxMat);
  head.position.set(0, 26.0, 33.8);
  head.userData.skipLines = true;
  sphinx.add(head);

  // Historically weathered broken nose bridge (subtle flat-sheared profile)
  const brokenNose = new THREE.Mesh(new THREE.BoxGeometry(1.15, 1.85, 0.9), sphinxMat);
  brokenNose.position.set(0, 25.8, 38.7);
  brokenNose.rotation.x = -0.18;
  brokenNose.userData.skipLines = true;
  sphinx.add(brokenNose);

  // Soft sculpted pharaoh lips
  const lips = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.55, 0.45), sphinxMat);
  lips.position.set(0, 23.6, 38.4);
  lips.userData.skipLines = true;
  sphinx.add(lips);

  // Iconic wide-winged trapezoidal Nemes headdress
  const nemesShape = new THREE.Shape();
  nemesShape.moveTo(-6.2, 31.8);
  nemesShape.lineTo(6.2, 31.8);
  nemesShape.lineTo(9.8, 24.5);
  nemesShape.lineTo(8.2, 16.2);
  nemesShape.lineTo(4.6, 16.2);
  nemesShape.lineTo(4.4, 24.0);
  nemesShape.lineTo(-4.4, 24.0);
  nemesShape.lineTo(-4.6, 16.2);
  nemesShape.lineTo(-8.2, 16.2);
  nemesShape.lineTo(-9.8, 24.5);
  nemesShape.closePath();
  const nemesGeo = new THREE.ExtrudeGeometry(nemesShape, {
    depth: 6.2,
    bevelEnabled: true,
    bevelThickness: 0.45,
    bevelSize: 0.45,
    bevelSegments: 2,
  });
  const nUv = nemesGeo.getAttribute("uv");
  if (nUv) {
    for (let i = 0; i < nUv.count; i++) {
      nUv.setXY(i, nUv.getX(i) / 14.0, nUv.getY(i) / 14.0);
    }
    nUv.needsUpdate = true;
  }
  const nemesMesh = new THREE.Mesh(nemesGeo, sphinxMat);
  nemesMesh.position.set(0, 0, 29.8);
  nemesMesh.userData.keepUv = true;
  nemesMesh.userData.skipLines = true;
  sphinx.add(nemesMesh);

  // Forehead royal cobra remnant (Uraeus) and chin beard base
  const uraeus = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.65, 2.0, 8), sphinxMat);
  uraeus.position.set(0, 30.8, 38.6);
  uraeus.rotation.x = 0.28;
  uraeus.userData.skipLines = true;
  sphinx.add(uraeus);
  box(sphinx, sphinxMat, 2.0, 2.8, 1.6, 0, 20.4, 37.2);

  // 4. Open-air Sphinx Temple ruins (weathered broken perimeter walls, uneven square pillars, surviving architraves, and scattered blocks)
  // Broken weathered perimeter walls (irregular heights and gaps on north, south, and west sides)
  const wallSegs: Array<[number, number, number, number, number]> = [
    [-16.2, 62.5, 2.2, 2.8, 9.5],
    [-16.2, 76.5, 2.2, 1.6, 8.0],
    [16.2, 64.0, 2.2, 3.2, 11.0],
    [16.2, 77.5, 2.2, 1.9, 7.0],
    [-10.0, 82.2, 9.5, 2.6, 2.2],
    [8.5, 82.2, 11.5, 2.1, 2.2],
    [-11.5, 57.5, 7.5, 2.2, 2.0],
    [11.5, 57.5, 7.5, 1.8, 2.0],
  ];
  for (const [wx, wz, ww, wh, wd] of wallSegs) {
    box(sphinx, templeMat, ww, wh, wd, wx, 0, wz);
  }

  // Uneven ancient Egyptian square stone pillars lining the courtyard (Sphinx Temple colonnade)
  const pillarCoords: Array<[number, number, number]> = [
    [-11.2, 62.5, 4.8], [-11.2, 68.5, 4.9], [-11.2, 74.5, 3.1], [-11.2, 78.5, 2.2],
    [11.2, 62.5, 5.0],  [11.2, 68.5, 4.9],  [11.2, 74.5, 3.8],  [11.2, 78.5, 2.5],
    [-5.4, 78.5, 3.4],  [0.0, 78.5, 1.8],   [5.4, 78.5, 4.2],
    [-5.4, 62.5, 2.9],  [5.4, 62.5, 3.6],
  ];
  for (const [px, pz, ph] of pillarCoords) {
    box(sphinx, templeMat, 1.55, ph, 1.55, px, 0, pz);
  }
  // Surviving monumental stone architraves spanning pairs of pillars
  box(sphinx, templeMat, 1.75, 0.95, 7.6, -11.2, 4.8, 65.5);
  box(sphinx, templeMat, 1.75, 0.95, 7.6, 11.2, 4.9, 65.5);

  // Fallen weathered limestone blocks scattered across the courtyard and walls
  const rubble: Array<[number, number, number, number, number, number]> = [
    [-6.5, 67.0, 2.4, 1.1, 1.5, 0.35],
    [4.2, 71.5, 2.8, 1.0, 1.6, -0.45],
    [-2.0, 75.5, 2.1, 0.9, 1.4, 0.8],
    [7.8, 66.2, 1.9, 0.85, 1.3, 0.2],
    [-13.5, 71.0, 2.2, 1.2, 1.4, -0.25],
    [1.5, 64.5, 1.8, 0.75, 1.2, 0.6],
  ];
  for (const [rx, rz, rw, rh, rd, ry] of rubble) {
    const blk = new THREE.Mesh(new THREE.BoxGeometry(rw, rh, rd), templeMat);
    blk.position.set(rx, rh / 2, rz);
    blk.rotation.y = ry;
    sphinx.add(blk);
  }

  return sphinx;
}

/**
 * Giza Necropolis & Great Sphinx (Egypt)
 * Reconstructed from real-world reference photography:
 * - 1024x1024 Mokattam stepped limestone synchronized diffuse/bump maps (dry sandy-brown tone)
 * - Great Pyramid of Khufu (42 stepped tiers + flat truncated summit + north chevron-gable entrance),
 *   Pyramid of Khafre (smooth white Tura limestone cap), and Pyramid of Menkaure (lower Aswan pink granite casing)
 * - Sculpted weathered Great Sphinx with wide-winged Nemes headdress and Dream Stele
 */
export function createGiza(kit: SurfaceKit) {
  const root = new THREE.Group();
  root.name = "GizaNecropolis";

  const { map: gizaMap, bumpMap: gizaBump } = makeGizaLimestoneMaps();

  const lime = new THREE.MeshStandardMaterial({
    map: gizaMap,
    bumpMap: gizaBump,
    bumpScale: 0.72,
    color: 0xc8b496, // Dry Saharan sandy-brown limestone
    roughness: 0.9,
    metalness: 0.02,
  });
  lime.userData.metersPerTile = 18.0;

  const khafreMat = new THREE.MeshStandardMaterial({
    map: gizaMap,
    bumpMap: gizaBump,
    bumpScale: 0.68,
    color: 0xd0bc9e,
    roughness: 0.88,
    metalness: 0.02,
  });
  khafreMat.userData.metersPerTile = 18.0;

  const menkaureMat = new THREE.MeshStandardMaterial({
    map: gizaMap,
    bumpMap: gizaBump,
    bumpScale: 0.65,
    color: 0xc2ab8d,
    roughness: 0.9,
    metalness: 0.02,
  });
  menkaureMat.userData.metersPerTile = 16.0;

  const aswanGranite = new THREE.MeshStandardMaterial({
    map: gizaMap,
    bumpMap: gizaBump,
    bumpScale: 0.55,
    color: 0xa88674, // Menkaure's signature lower Aswan pink granite casing
    roughness: 0.86,
    metalness: 0.03,
  });
  aswanGranite.userData.metersPerTile = 14.0;

  const aged = new THREE.MeshStandardMaterial({
    map: gizaMap,
    bumpMap: gizaBump,
    bumpScale: 0.65,
    color: 0xb59f82,
    roughness: 0.92,
    metalness: 0.02,
  });
  aged.userData.metersPerTile = 14.0;

  const pale = mapped(kit.tura, { color: 0xded2bc, roughness: 0.66, metersPerTile: 10, bumpScale: 0.16 });
  const sand = mapped(kit.desert, { color: 0xcab696, roughness: 0.96, metersPerTile: 18, bumpScale: 0.2 });
  const sphinxMat = new THREE.MeshStandardMaterial({
    map: gizaMap,
    bumpMap: gizaBump,
    bumpScale: 0.6,
    color: 0xc7b190,
    roughness: 0.88,
    metalness: 0.02,
  });
  sphinxMat.userData.metersPerTile = 12.0;
  const trenchMat = stone(0xa89274, 0.94);
  const steleMat = stone(0x9a7d6c, 0.88);
  const templeMat = aged;

  // =========================================================================
  // 1. Great Pyramid of Khufu (230.3m x 138.8m, 42 stepped tiers + flat top + north chevron-gable original entrance)
  // =========================================================================
  coursedPyramid(root, lime, 230.3, 136.5, 42, 0, 0);
  // Surviving white Tura limestone casing blocks at the base
  for (let i = 0; i < 2; i++) {
    const s = 230.3 - i * 4.8;
    const layer = new THREE.Mesh(frustumGeo(s, s - 3.8, 1.35), pale);
    layer.position.y = i * 1.38;
    root.add(layer);
  }
  // Khufu's north original entrance (iconic chevron-gable twin lintels + dark passage opening)
  const entryDark = stone(0x2c2218, 0.96);
  box(root, entryDark, 3.8, 4.8, 6.5, 0, 16.5, 99.8);
  for (const side of [-1, 1] as const) {
    const chev = new THREE.Mesh(new THREE.BoxGeometry(4.2, 1.1, 4.5), pale);
    chev.position.set(side * 1.5, 22.2, 99.6);
    chev.rotation.z = side * -0.58;
    root.add(chev);
  }
  templeCourt(root, aged, sand, 52, 40, -148, 0);
  box(root, aged, 118, 2.2, 8, -233, 0, 0);

  // =========================================================================
  // 2. Pyramid of Khafre (signature smooth white Tura limestone summit cap)
  // =========================================================================
  const khafreX = 325;
  const khafreZ = -344;
  const khafreBase = new THREE.Mesh(new THREE.BoxGeometry(215.3, 10, 215.3), aged);
  khafreBase.position.set(khafreX, 5, khafreZ);
  root.add(khafreBase);
  coursedPyramid(root, khafreMat, 215.3, 136.4, 38, khafreX, khafreZ, 10);
  // Khafre's surviving smooth white Tura limestone cap (pyramidGeo base at y=0, aligned to 53.1-deg slope with 0.6m casing relief)
  const capH = 32;
  const capBase = 215.3 * (capH / 136.4) + 1.2;
  const khafreCap = new THREE.Mesh(pyramidGeo(capBase, capH), pale);
  khafreCap.position.set(khafreX, 10 + 136.4 - capH, khafreZ);
  root.add(khafreCap);
  const causeway = box(root, aged, 565, 2.4, 8, -64, 0, -390);
  causeway.rotation.y = -Math.atan2(92, 562);

  // =========================================================================
  // 3. Pyramid of Menkaure (lower Aswan pink granite casing + three Queen's Pyramids)
  // =========================================================================
  const menkaureX = 566;
  const menkaureZ = -746;
  coursedPyramid(root, menkaureMat, 102.2, 65, 24, menkaureX, menkaureZ);
  const menkGraniteBase = new THREE.Mesh(frustumGeo(102.8, 76.5, 16.5), aswanGranite);
  menkGraniteBase.position.set(menkaureX, 0, menkaureZ);
  root.add(menkGraniteBase);
  for (const [dx, s] of [
    [-32, 31.5],
    [2, 31.2],
    [36, 21.7],
  ] as const) {
    coursedPyramid(root, aged, s, s * 0.62, 12, menkaureX + dx, menkaureZ - 78);
  }

  // Three Queen's Pyramids east of Khufu & southern Solar Boat pit ruins
  for (const [z, s] of [
    [-46, 45.5],
    [-96, 47.4],
    [-146, 43.7],
  ] as const) {
    coursedPyramid(root, aged, s, s * 0.62, 12, -148, z);
  }
  for (const [dx, dz] of [
    [-40, -128],
    [40, -128],
    [-40, -148],
    [40, -148],
  ] as const) {
    box(root, stone(0x645440, 0.96), 48, 0.7, 6.4, dx, -0.15, dz);
  }

  // =========================================================================
  // 4. Great Sphinx (facing due east -X) and Valley Temple
  // =========================================================================
  const sphinx = createGreatSphinxGroup(sphinxMat, trenchMat, pale, steleMat, templeMat);
  sphinx.position.set(-345, 0, -436);
  sphinx.rotation.y = -Math.PI / 2;
  root.add(sphinx);

  // =========================================================================
  // 5. Giza Nighttime Sound & Light Show
  // =========================================================================
  const floodPodMat = new THREE.MeshStandardMaterial({
    color: 0xfef3c7,
    emissive: 0xffb347,
    emissiveIntensity: 0.0,
    roughness: 0.25,
  });
  for (const [fx, fy, fz] of [
    [-124, 1.2, 55],
    [-124, 1.2, -55],
    [55, 1.2, -124],
    [-55, 1.2, -124],
    [khafreX - 118, 1.2, khafreZ],
    [khafreX, 1.2, khafreZ - 118],
    [-345, 1.2, -372],
    [-385, 1.2, -436],
  ] as const) {
    const pod = new THREE.Mesh(new THREE.SphereGeometry(1.5, 8, 6), floodPodMat);
    pod.position.set(fx, fy, fz);
    pod.userData.skipLines = true;
    root.add(pod);
  }

  const khufuTarget = new THREE.Object3D();
  khufuTarget.position.set(0, 52, 0);
  const khufuSpot = new THREE.SpotLight(0xffa947, 0, 380, 0.58, 0.55, 1.45);
  khufuSpot.position.set(-148, 16, -138);
  khufuSpot.target = khufuTarget;

  const khafreTarget = new THREE.Object3D();
  khafreTarget.position.set(khafreX, 55, khafreZ);
  const khafreSpot = new THREE.SpotLight(0xf6b868, 0, 360, 0.55, 0.55, 1.5);
  khafreSpot.position.set(khafreX - 135, 18, khafreZ - 120);
  khafreSpot.target = khafreTarget;

  const sphinxTarget = new THREE.Object3D();
  sphinxTarget.position.set(-355, 14, -405);
  const sphinxSpot = new THREE.SpotLight(0xffa63f, 0, 170, 0.52, 0.55, 1.5);
  sphinxSpot.position.set(-305, 8, -385);
  sphinxSpot.target = sphinxTarget;

  root.add(khufuTarget, khufuSpot, khafreTarget, khafreSpot, sphinxTarget, sphinxSpot);

  root.userData.setNightMode = (isNight: boolean) => {
    khufuSpot.intensity = isNight ? 2800 : 0.0;
    khafreSpot.intensity = isNight ? 2100 : 0.0;
    sphinxSpot.intensity = isNight ? 1150 : 0.0;
    floodPodMat.emissiveIntensity = isNight ? 1.8 : 0.0;

    for (const m of [lime, khafreMat, menkaureMat, aswanGranite, aged, pale, sphinxMat, sand]) {
      m.emissive.setHex(0x000000);
      m.emissiveIntensity = 0.0;
    }
  };

  return root;
}
