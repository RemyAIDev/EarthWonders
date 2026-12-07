import * as THREE from "three";
import { type SurfaceKit } from "../surfaces";
import { box, cyl, gableRoofGeo, stone } from "./_shared";

/**
 * 1024x1024 Bavarian Jura pale gray-white limestone diffuse + bump map
 */
function makeBavarianLimestoneMaps(): { map: THREE.CanvasTexture; bumpMap: THREE.CanvasTexture } {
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

  ctx.fillStyle = "#e6e2d8";
  ctx.fillRect(0, 0, w, h);
  btx.fillStyle = "#828282";
  btx.fillRect(0, 0, w, h);

  let seed = 1869;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  const rows = 14;
  const rowH = h / rows;
  for (let r = 0; r < rows; r++) {
    const y = r * rowH;
    const cols = 6 + (r % 2);
    const colW = w / cols;
    const off = (r % 2) * (colW * 0.45);
    for (let col = -1; col <= cols; col++) {
      const delta = (rand() - 0.5) * 9;
      const base = 230 + delta;
      ctx.fillStyle = `rgb(${Math.round(base)}, ${Math.round(base - 4)}, ${Math.round(base - 12)})`;
      ctx.fillRect(col * colW + off + 1, y + 1, colW - 2, rowH - 2);

      const bv = Math.round(132 + delta * 1.4);
      btx.fillStyle = `rgb(${bv},${bv},${bv})`;
      btx.fillRect(col * colW + off + 1, y + 1, colW - 2, rowH - 2);
    }
    ctx.fillStyle = "rgba(130, 125, 115, 0.14)";
    ctx.fillRect(0, y, w, 1.5);
    btx.fillStyle = "#686868";
    btx.fillRect(0, y, w, 1.8);
  }

  for (let i = 0; i < 140; i++) {
    const px = rand() * w;
    const py = rand() * h;
    const rad = 32 + rand() * 96;
    const grad = ctx.createRadialGradient(px, py, 0, px, py, rad);
    grad.addColorStop(0, rand() > 0.5 ? "rgba(138, 134, 124, 0.08)" : "rgba(248, 245, 238, 0.08)");
    grad.addColorStop(1, "rgba(230, 226, 216, 0)");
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
 * 512x512 Bavarian dark charcoal-blue slate roof tile texture
 */
function makeSlateRoofMaps(): { map: THREE.CanvasTexture; bumpMap: THREE.CanvasTexture } {
  const w = 512;
  const h = 512;
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d")!;

  const b = document.createElement("canvas");
  b.width = w;
  b.height = h;
  const btx = b.getContext("2d")!;

  ctx.fillStyle = "#2b3644";
  ctx.fillRect(0, 0, w, h);
  btx.fillStyle = "#808080";
  btx.fillRect(0, 0, w, h);

  for (let y = 0; y < h; y += 16) {
    ctx.fillStyle = y % 32 === 0 ? "rgba(180, 198, 220, 0.08)" : "rgba(12, 18, 28, 0.22)";
    ctx.fillRect(0, y, w, 3);
    btx.fillStyle = "#505050";
    btx.fillRect(0, y, w, 3);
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
 * Builds a rugged sculpted Alpine limestone crag ridge:
 * Replaces smooth cylinders with angular Tegelberg cliff facets and stratified rock layers.
 */
function createAlpineCragGeometry(topRx: number, topRz: number, botRx: number, botRz: number, h: number): THREE.BufferGeometry {
  const geo = new THREE.CylinderGeometry(1, 1, h, 36, 10, false);
  geo.translate(0, h / 2, 0);
  const pos = geo.getAttribute("position");
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const r = Math.hypot(x, z);
    if (r < 0.05) continue;
    const t = THREE.MathUtils.clamp(y / h, 0, 1);
    const ang = Math.atan2(z, x);
    // Vertical cliff rock ribs + steep-top, gentle-base mountainside profile
    const cliffCurve = Math.pow(t, 0.68);
    const rx = THREE.MathUtils.lerp(botRx, topRx, cliffCurve);
    const rz = THREE.MathUtils.lerp(botRz, topRz, cliffCurve);
    const ridgeNoise =
      (Math.sin(ang * 7 + t * 2.5) * 0.09 +
        Math.cos(ang * 13 - t * 3.2) * 0.05 +
        Math.sin(ang * 3) * 0.06) *
      (1 - t * 0.45);
    pos.setX(i, Math.cos(ang) * rx * (1 + ridgeNoise));
    pos.setZ(i, Math.sin(ang) * rz * (1 + ridgeNoise));
  }
  pos.needsUpdate = true;
  geo.computeVertexNormals();
  return geo;
}

/**
 * Neuschwanstein Castle (Bavaria, Germany)
 * Reconstructed from aerial photography and architectural floor plans (~115 m east-west length):
 * - Accurate layout: narrow east red-brick Gatehouse (Torbau) + curved approach turnaround -> open two-tier inner courtyard (lower courtyard steps + upper courtyard circular lawn & fountain garden)
 *   -> north Knights' House (Ritterhaus) & south Ladies' Building (Kemenate) + southeast cliffside square-to-round observation tower (Viereckturm)
 *   -> west two-wing angled 5-story white limestone Palas (Singers' Hall + slightly angled Throne Hall), 65 m north main stair tower, and south angle round tower
 * - Alpine setting: jagged limestone crag + 180+ tiered Bavarian dark-green firs and broadleaf canopies embracing the cliff
 */
export function createNeuschwansteinCastle(_kit: SurfaceKit): THREE.Group {
  const root = new THREE.Group();
  root.name = "NeuschwansteinCastle";

  const { map: limeMap, bumpMap: limeBump } = makeBavarianLimestoneMaps();
  const { map: slateMap, bumpMap: slateBump } = makeSlateRoofMaps();

  const whiteStone = new THREE.MeshStandardMaterial({
    map: limeMap,
    bumpMap: limeBump,
    bumpScale: 0.42,
    color: 0xebe7de,
    roughness: 0.78,
    metalness: 0.03,
  });
  whiteStone.userData.metersPerTile = 12.0;

  const creamTrim = new THREE.MeshStandardMaterial({
    map: limeMap,
    bumpMap: limeBump,
    bumpScale: 0.48,
    color: 0xd4cec0,
    roughness: 0.84,
    metalness: 0.03,
  });
  creamTrim.userData.metersPerTile = 11.0;

  const courtPaving = new THREE.MeshStandardMaterial({
    map: limeMap,
    bumpMap: limeBump,
    bumpScale: 0.36,
    color: 0xc2bcb0, // Light gray granite gravel courtyard paving
    roughness: 0.9,
    metalness: 0.02,
  });
  courtPaving.userData.metersPerTile = 9.0;

  const redBrick = new THREE.MeshStandardMaterial({
    map: limeMap,
    bumpMap: limeBump,
    bumpScale: 0.48,
    color: 0xa6463a,
    roughness: 0.84,
    metalness: 0.04,
  });
  redBrick.userData.metersPerTile = 9.0;

  const slateRoof = new THREE.MeshStandardMaterial({
    map: slateMap,
    bumpMap: slateBump,
    bumpScale: 0.38,
    color: 0x2f3c4c,
    roughness: 0.56,
    metalness: 0.16,
  });
  slateRoof.userData.metersPerTile = 6.0;

  const rockMat = stone(0x696d64, 0.95, 0.02);
  const darkRock = stone(0x52564e, 0.96, 0.02);
  const grassMat = stone(0x3f6632, 0.94, 0.01);
  const spruceDark = stone(0x213d24, 0.92, 0.02);
  const spruceMid = stone(0x2f5430, 0.92, 0.02);
  const broadleafMat = stone(0x456b34, 0.92, 0.02);
  const roadMat = stone(0xaba599, 0.92, 0.02);
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xdcb848,
    roughness: 0.25,
    metalness: 0.85,
  });
  const darkRecess = stone(0x1c2430, 0.88, 0.04);

  const windowMat = new THREE.MeshStandardMaterial({
    color: 0x202b3a,
    emissive: 0xffb84d,
    emissiveIntensity: 0.0,
    roughness: 0.24,
    metalness: 0.22,
  });

  // =========================================================================
  // 1. Alpine crag ridge, curved east stone turnaround terrace, and 180+ dense two-tier Bavarian pines
  // =========================================================================
  const mainCrag = new THREE.Mesh(createAlpineCragGeometry(48, 20, 82, 46, 21), rockMat);
  mainCrag.position.set(0, 0, 0);
  mainCrag.userData.skipLines = true;
  root.add(mainCrag);

  // Exposed steep limestone cliff on the southwest side (matching the vertical rock face seen from Marienbruecke)
  const cliffSpur = new THREE.Mesh(createAlpineCragGeometry(22, 13, 42, 26, 20), darkRock);
  cliffSpur.position.set(-28, 0, 10);
  cliffSpur.userData.skipLines = true;
  root.add(cliffSpur);

  const eastSpur = new THREE.Mesh(createAlpineCragGeometry(20, 16, 36, 28, 18), darkRock);
  eastSpur.position.set(40, 0, -2);
  eastSpur.userData.skipLines = true;
  root.add(eastSpur);

  // Iconic curved stone turnaround terrace on the east approach
  const eastTurnout = new THREE.Mesh(new THREE.CylinderGeometry(16, 18.5, 4.2, 20, 1, false, -Math.PI * 0.6, Math.PI * 1.2), roadMat);
  eastTurnout.position.set(46, 18.2, 0);
  root.add(eastTurnout);

  // 180+ varied Alpine firs (two-tier cones) + broadleaf canopies hugging the castle walls for a lush mountain setting
  const spruceCount = 120;
  const broadCount = 72;
  const spruceBot = new THREE.InstancedMesh(new THREE.ConeGeometry(3.2, 8.6, 7), spruceDark, spruceCount);
  const spruceTop = new THREE.InstancedMesh(new THREE.ConeGeometry(2.1, 6.8, 7), spruceMid, spruceCount);
  const broadInst = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(3.6, 1), broadleafMat, broadCount);
  const dummy = new THREE.Object3D();

  let seed = 1886;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  for (let i = 0; i < spruceCount; i++) {
    const a = (i / spruceCount) * Math.PI * 2 + (rand() - 0.5) * 0.16;
    const tier = i % 3; // 0 = high cliff hugging, 1 = mid-slope, 2 = lower outer slope
    const rScale = tier === 0 ? 0.94 + rand() * 0.14 : tier === 1 ? 1.15 + rand() * 0.2 : 1.42 + rand() * 0.25;
    const x = Math.cos(a) * 52 * rScale;
    const z = Math.sin(a) * 26 * rScale;
    // Clear the east gatehouse approach road
    const nearGate = x > 44 && Math.abs(z) < 11;
    const yBase = nearGate ? 1.5 : tier === 0 ? 12.5 + rand() * 5.0 : tier === 1 ? 6.5 + rand() * 5.5 : 1.5 + rand() * 4.0;
    const s = 0.72 + rand() * 0.65;
    dummy.position.set(nearGate ? x + 16 : x, yBase + 3.2 * s, z);
    dummy.scale.set(s, s * (0.95 + rand() * 0.35), s);
    dummy.rotation.y = rand() * Math.PI * 2;
    dummy.updateMatrix();
    spruceBot.setMatrixAt(i, dummy.matrix);

    dummy.position.y = yBase + 7.2 * s;
    dummy.updateMatrix();
    spruceTop.setMatrixAt(i, dummy.matrix);
  }
  for (let i = 0; i < broadCount; i++) {
    const a = (i / broadCount) * Math.PI * 2 + (rand() - 0.5) * 0.22;
    const rScale = 0.98 + rand() * 0.55;
    const x = Math.cos(a) * 50 * rScale;
    const z = Math.sin(a) * 24 * rScale;
    const yBase = rScale < 1.12 ? 12.0 + rand() * 5.5 : 3.5 + rand() * 7.0;
    const s = 0.8 + rand() * 0.75;
    dummy.position.set(x > 44 && Math.abs(z) < 10 ? x + 14 : x, yBase + 2.2 * s, z);
    dummy.scale.set(s * 1.15, s * 0.82, s * 1.15);
    dummy.rotation.y = rand() * Math.PI * 2;
    dummy.updateMatrix();
    broadInst.setMatrixAt(i, dummy.matrix);
  }
  for (const inst of [spruceBot, spruceTop, broadInst]) {
    inst.instanceMatrix.needsUpdate = true;
    inst.userData.skipLines = true;
    root.add(inst);
  }

  const baseY = 19;

  // Helper: Romanesque paired round-arch window (Bifora)
  const addRomanesqueWindowRow = (
    parent: THREE.Object3D,
    cx: number,
    y: number,
    z: number,
    count: number,
    spacing: number,
    w = 1.8,
    h = 2.6,
    rotY = 0,
  ) => {
    const g = new THREE.Group();
    for (let i = 0; i < count; i++) {
      const ox = (i - (count - 1) / 2) * spacing;
      const win = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.36), windowMat);
      win.position.set(ox, 0, 0);
      win.userData.skipLines = true;
      g.add(win);
      const archTop = new THREE.Mesh(new THREE.CylinderGeometry(w * 0.48, w * 0.48, 0.36, 10), windowMat);
      archTop.rotation.x = Math.PI / 2;
      archTop.position.set(ox, h / 2, 0);
      archTop.userData.skipLines = true;
      g.add(archTop);
      const mullion = new THREE.Mesh(new THREE.BoxGeometry(0.2, h + 0.32, 0.44), whiteStone);
      mullion.position.set(ox, 0.1, 0.04);
      mullion.userData.skipLines = true;
      g.add(mullion);
      const sill = new THREE.Mesh(new THREE.BoxGeometry(w + 0.42, 0.26, 0.56), creamTrim);
      sill.position.set(ox, -h / 2 - 0.13, 0.07);
      sill.userData.skipLines = true;
      g.add(sill);
    }
    g.position.set(cx, y, z);
    g.rotation.y = rotY;
    parent.add(g);
  };

  // Helper: detailed blue-cone fairy-tale spire (with corbel ring, lookout gallery, and optional upper octagonal lantern)
  const addTurret = (
    parent: THREE.Object3D,
    x: number,
    y: number,
    z: number,
    r: number,
    h: number,
    spireH: number,
    withWatchGallery = true,
    withUpperLantern = false,
  ) => {
    cyl(parent, whiteStone, r * 0.94, r, h, x, y, z, 20);
    cyl(parent, creamTrim, r * 1.2, r * 0.96, 1.8, x, y + h - 1.8, z, 20);
    let curY = y + h;
    if (withWatchGallery) {
      cyl(parent, whiteStone, r * 1.15, r * 1.15, 3.0, x, curY, z, 18);
      for (let k = 0; k < 8; k++) {
        const a = (k / 8) * Math.PI * 2;
        const wMesh = new THREE.Mesh(new THREE.BoxGeometry(0.7, 1.35, 0.3), windowMat);
        wMesh.position.set(x + Math.cos(a) * (r * 1.15), curY + 1.5, z + Math.sin(a) * (r * 1.15));
        wMesh.rotation.y = -a + Math.PI / 2;
        wMesh.userData.skipLines = true;
        parent.add(wMesh);
      }
      curY += 3.0;
    }
    if (withUpperLantern) {
      // North main round tower's signature two-tier slender pavilion and tall blue-gray spire
      cyl(parent, whiteStone, r * 0.72, r * 0.78, 5.2, x, curY, z, 8);
      curY += 5.2;
      const cone = new THREE.Mesh(new THREE.ConeGeometry(r * 0.92, spireH, 16), slateRoof);
      cone.position.set(x, curY + spireH / 2, z);
      parent.add(cone);
      cyl(parent, goldMat, 0.08, 0.15, 4.2, x, curY + spireH - 0.3, z, 6);
    } else {
      const cone = new THREE.Mesh(new THREE.ConeGeometry(r * 1.26, spireH, 20), slateRoof);
      cone.position.set(x, curY + spireH / 2, z);
      parent.add(cone);
      cyl(parent, goldMat, 0.08, 0.15, 3.4, x, curY + spireH - 0.3, z, 6);
    }
  };

  const addDormer = (parent: THREE.Object3D, x: number, y: number, z: number, rotY = 0) => {
    const d = new THREE.Group();
    box(d, whiteStone, 1.9, 2.3, 2.0, 0, 0, 0);
    const dw = new THREE.Mesh(new THREE.BoxGeometry(0.95, 1.3, 0.28), windowMat);
    dw.position.set(0, 1.15, 1.05);
    dw.userData.skipLines = true;
    d.add(dw);
    const dr = new THREE.Mesh(new THREE.ConeGeometry(1.55, 3.0, 4), slateRoof);
    dr.rotation.y = Math.PI / 4;
    dr.position.set(0, 3.8, 0);
    d.add(dr);
    d.position.set(x, y, z);
    d.rotation.y = rotY;
    parent.add(d);
  };

  // =========================================================================
  // 2. Stepped castle stone foundation and open two-tier inner courtyard (Lower & Upper Courtyard)
  // =========================================================================
  // Rusticated retaining foundation walls and projecting buttresses (lower courtyard y = baseY+5.5, upper courtyard y = baseY+8.0)
  box(root, creamTrim, 84, 8.5, 25, 0, baseY - 3, 0);
  for (let bx = -38; bx <= 38; bx += 8.5) {
    box(root, creamTrim, 1.9, 10.5, 2.4, bx, baseY - 4.5, 12.8);
    box(root, creamTrim, 1.9, 10.5, 2.4, bx, baseY - 4.5, -12.8);
  }

  // Lower courtyard stone paving (east section x in [16, 36])
  box(root, courtPaving, 22, 0.6, 22, 26, baseY + 5.2, 0);
  // Raised upper courtyard terrace (mid section x in [-6, 17], 2.4 m above lower courtyard)
  box(root, courtPaving, 24, 2.6, 21, 5, baseY + 5.5, 0);
  // Broad stone steps linking lower and upper courtyards (x = 16.5 ~ 20)
  for (let s = 0; s < 5; s++) {
    box(root, creamTrim, 0.85, 0.48, 12.0, 17.0 + s * 0.72, baseY + 7.6 - s * 0.45, 0);
  }
  // Iconic circular green garden and central fountain on the south side of the Upper Courtyard
  const gardenLawn = new THREE.Mesh(new THREE.CylinderGeometry(3.4, 3.6, 0.35, 18), grassMat);
  gardenLawn.position.set(7.5, baseY + 8.25, 5.2);
  gardenLawn.userData.skipLines = true;
  root.add(gardenLawn);
  cyl(root, creamTrim, 1.35, 1.45, 0.65, 7.5, baseY + 8.4, 5.2, 14);
  cyl(root, creamTrim, 0.25, 0.35, 1.45, 7.5, baseY + 8.8, 5.2, 8);

  // South overlook parapet wall (above Poellat Gorge)
  box(root, whiteStone, 28, 3.2, 1.6, 16, baseY + 5.6, 11.6);
  // North connecting curtain wall (linking Gatehouse to Knights' House)
  box(root, whiteStone, 22, 8.5, 2.2, 24, baseY + 5.5, -11.2);
  const northWalkRoof = new THREE.Mesh(gableRoofGeo(2.8, 22.5, 2.0), slateRoof);
  northWalkRoof.rotation.y = Math.PI / 2;
  northWalkRoof.position.set(24, baseY + 14.0, -11.2);
  root.add(northWalkRoof);

  // =========================================================================
  // 3. Narrow east red-brick Gatehouse (Torbau) + arched portal + southeast cliffside square-to-round tower (Viereckturm)
  // =========================================================================
  box(root, redBrick, 9.5, 14.5, 24.5, 37.5, baseY + 5.2, 0);
  // Pale cream-gray stone attic cornice band atop the Gatehouse
  box(root, creamTrim, 9.8, 2.6, 24.8, 37.5, baseY + 19.7, 0);
  // East arched main portal (offset +0.2 m to avoid z-fighting)
  box(root, creamTrim, 1.1, 6.4, 5.0, 42.3, baseY + 5.4, 0);
  box(root, darkRecess, 0.8, 5.0, 3.4, 42.65, baseY + 5.4, 0);
  const gateRoof = new THREE.Mesh(gableRoofGeo(10.8, 25.6, 8.6), slateRoof);
  gateRoof.position.set(37.5, baseY + 22.3, 0);
  root.add(gateRoof);
  addRomanesqueWindowRow(root, 42.35, baseY + 14.8, 0, 5, 4.0, 1.35, 2.3, Math.PI / 2);
  addTurret(root, 41.8, baseY + 12.0, -11.6, 1.65, 13.5, 6.8, false);

  // Iconic southeast cliffside square-to-round observation tower (Viereckturm, at the south junction of lower and upper courtyards)
  box(root, whiteStone, 8.4, 29, 8.4, 21.5, baseY + 5.5, 9.8);
  box(root, creamTrim, 10.2, 3.0, 10.2, 21.5, baseY + 34.0, 9.8);
  cyl(root, whiteStone, 3.4, 3.5, 6.8, 21.5, baseY + 37.0, 9.8, 20);
  for (let k = 0; k < 8; k++) {
    const a = (k / 8) * Math.PI * 2;
    const wMesh = new THREE.Mesh(new THREE.BoxGeometry(0.75, 1.35, 0.28), windowMat);
    wMesh.position.set(21.5 + Math.cos(a) * 3.45, baseY + 41.0, 9.8 + Math.sin(a) * 3.45);
    wMesh.rotation.y = -a + Math.PI / 2;
    wMesh.userData.skipLines = true;
    root.add(wMesh);
  }
  const sqTopCone = new THREE.Mesh(new THREE.ConeGeometry(4.0, 4.2, 20), slateRoof);
  sqTopCone.position.set(21.5, baseY + 45.9, 9.8);
  root.add(sqTopCone);
  cyl(root, goldMat, 0.08, 0.13, 2.2, 21.5, baseY + 47.8, 9.8, 6);

  // =========================================================================
  // 4. North Knights' House (Ritterhaus) and south Ladies' Building (Kemenate, framing the open Upper Courtyard)
  // =========================================================================
  box(root, whiteStone, 22, 16.5, 8.2, 6, baseY + 6.0, -9.8);
  const ritterRoof = new THREE.Mesh(gableRoofGeo(9.4, 23.0, 7.6), slateRoof);
  ritterRoof.rotation.y = Math.PI / 2;
  ritterRoof.position.set(6, baseY + 22.5, -9.8);
  root.add(ritterRoof);
  addRomanesqueWindowRow(root, 6, baseY + 14.5, -14.0, 5, 3.6, 1.4, 2.3, 0);
  addDormer(root, 2, baseY + 23.8, -13.2, Math.PI);
  addDormer(root, 10, baseY + 23.8, -13.2, Math.PI);

  // South Ladies' Building (Kemenate, compact footprint preserving the Upper Courtyard garden)
  box(root, whiteStone, 15.5, 13.5, 7.2, 1.5, baseY + 6.0, 9.8);
  const kemRoof = new THREE.Mesh(gableRoofGeo(8.2, 16.4, 6.2), slateRoof);
  kemRoof.rotation.y = Math.PI / 2;
  kemRoof.position.set(1.5, baseY + 19.5, 9.8);
  root.add(kemRoof);
  addRomanesqueWindowRow(root, 1.5, baseY + 13.5, 13.5, 4, 3.2, 1.3, 2.2, 0);

  // =========================================================================
  // 5. West two-wing angled 5-story white limestone Palas (east Singers' Hall + west Throne Hall angled 9 deg)
  // Matches the iconic elongated bent silhouette seen in aerial floor plans
  // =========================================================================
  // A. East Palas wing (Singers' Hall / Saengersaal, x = -22 ~ -4)
  box(root, whiteStone, 19, 28, 17.5, -13, baseY + 6, 0);
  box(root, creamTrim, 19.6, 0.8, 18.2, -13, baseY + 15.5, 0);
  box(root, creamTrim, 19.6, 0.8, 18.2, -13, baseY + 24.5, 0);
  const eastPalasRoof = new THREE.Mesh(gableRoofGeo(19.0, 20.2, 13.5), slateRoof);
  eastPalasRoof.rotation.y = Math.PI / 2;
  eastPalasRoof.position.set(-13, baseY + 34, 0);
  root.add(eastPalasRoof);
  box(root, goldMat, 19.2, 0.55, 0.45, -13, baseY + 47.5, 0);

  for (const sz of [-1, 1]) {
    addRomanesqueWindowRow(root, -13, baseY + 12.0, sz * 8.85, 4, 4.0, 1.65, 2.5, 0);
    addRomanesqueWindowRow(root, -13, baseY + 20.2, sz * 8.85, 4, 4.0, 1.75, 3.2, 0);
    addRomanesqueWindowRow(root, -13, baseY + 29.0, sz * 8.85, 4, 4.0, 1.65, 2.5, 0);
    addDormer(root, -17, baseY + 35.8, sz * 8.0, sz > 0 ? 0 : Math.PI);
    addDormer(root, -9, baseY + 35.8, sz * 8.0, sz > 0 ? 0 : Math.PI);
  }

  // B. West Palas wing (Throne Hall / Thronsaal + west triangular gable & two-tier Romanesque loggia, angled 9 deg southwest)
  const westWing = new THREE.Group();
  westWing.position.set(-22, 0, 0.4);
  westWing.rotation.y = 0.15; // Matches the characteristic slight southwest bend of the west Palas

  box(westWing, whiteStone, 21, 30.5, 19.2, -9.5, baseY + 6, 0);
  box(westWing, creamTrim, 21.6, 0.85, 19.9, -9.5, baseY + 16.0, 0);
  box(westWing, creamTrim, 21.6, 0.85, 19.9, -9.5, baseY + 25.5, 0);
  const westPalasRoof = new THREE.Mesh(gableRoofGeo(20.8, 22.0, 14.8), slateRoof);
  westPalasRoof.rotation.y = Math.PI / 2;
  westPalasRoof.position.set(-9.5, baseY + 36.5, 0);
  westWing.add(westPalasRoof);
  box(westWing, goldMat, 21.0, 0.58, 0.48, -9.5, baseY + 51.3, 0);

  // Smooth white limestone triangular gable on the west facade
  const gableShape = new THREE.Shape();
  gableShape.moveTo(-9.6, 0);
  gableShape.lineTo(9.6, 0);
  gableShape.lineTo(0, 14.6);
  gableShape.closePath();
  const gableGeo = new THREE.ExtrudeGeometry(gableShape, { depth: 1.0, bevelEnabled: false });
  const gUv = gableGeo.getAttribute("uv");
  if (gUv) {
    for (let i = 0; i < gUv.count; i++) gUv.setXY(i, gUv.getX(i) / 12.0, gUv.getY(i) / 12.0);
    gUv.needsUpdate = true;
  }
  gableGeo.rotateY(Math.PI / 2);
  const westGable = new THREE.Mesh(gableGeo, whiteStone);
  westGable.position.set(-20.4, baseY + 36.5, 0);
  westGable.userData.keepUv = true;
  westWing.add(westGable);

  for (const sz of [-1, 1]) {
    addRomanesqueWindowRow(westWing, -9.5, baseY + 12.5, sz * 9.7, 4, 4.2, 1.7, 2.6, 0);
    addRomanesqueWindowRow(westWing, -9.5, baseY + 21.0, sz * 9.7, 4, 4.2, 1.8, 3.4, 0);
    addRomanesqueWindowRow(westWing, -9.5, baseY + 30.2, sz * 9.7, 4, 4.2, 1.7, 2.6, 0);
    addDormer(westWing, -14, baseY + 38.2, sz * 8.8, sz > 0 ? 0 : Math.PI);
    addDormer(westWing, -5, baseY + 38.2, sz * 8.8, sz > 0 ? 0 : Math.PI);
  }

  // Two-tier cantilevered Romanesque loggia balcony on the west facade
  box(westWing, darkRecess, 1.8, 12.2, 12.0, -19.8, baseY + 17.0, 0);
  box(westWing, creamTrim, 2.8, 0.95, 13.0, -20.2, baseY + 16.5, 0);
  box(westWing, creamTrim, 2.8, 0.95, 13.0, -20.2, baseY + 22.8, 0);
  box(westWing, creamTrim, 2.6, 0.85, 12.8, -20.1, baseY + 29.0, 0);
  for (let lz = -4.6; lz <= 4.7; lz += 2.3) {
    cyl(westWing, whiteStone, 0.26, 0.3, 12.0, -21.0, baseY + 17.2, lz, 8);
  }
  addRomanesqueWindowRow(westWing, -20.1, baseY + 19.8, 0, 4, 2.8, 1.35, 2.8, Math.PI / 2);
  addRomanesqueWindowRow(westWing, -20.1, baseY + 26.2, 0, 4, 2.8, 1.35, 2.8, Math.PI / 2);

  // Twin cantilevered corner bartizans on the west facade
  addTurret(westWing, -19.8, baseY + 24, -9.5, 1.75, 13.5, 9.2, false);
  addTurret(westWing, -19.8, baseY + 24, 9.5, 1.75, 13.5, 9.2, false);
  root.add(westWing);

  // =========================================================================
  // 6. Fairy-tale spire cluster (positioned per plan: 65 m north two-tier tower + south angle round tower + northeast tower)
  // =========================================================================
  addTurret(root, -20.5, baseY + 6, -10.5, 3.9, 41, 17.5, true, true);  // 65 m north main round tower (two-tier octagonal lantern spire)
  addTurret(root, -20.5, baseY + 6, 10.2, 3.2, 33, 14.5, true, false);  // South angle stair round tower (nestled at the east/west Palas bend)
  addTurret(root, 17.5, baseY + 6, -11.5, 2.4, 22, 9.8, false, false);  // Northeast round tower

  // =========================================================================
  // 7. Night mode: warm-white directional cliff uplighting and castle window glow
  // =========================================================================
  const palasTarget = new THREE.Object3D();
  palasTarget.position.set(-18, baseY + 28, -2);
  root.add(palasTarget);

  const cliffSpotS = new THREE.SpotLight(0xffe2b5, 0, 145, 0.58, 0.65, 1.65);
  cliffSpotS.position.set(-22, baseY - 2, 42);
  cliffSpotS.target = palasTarget;

  const cliffSpotN = new THREE.SpotLight(0xffdaa3, 0, 145, 0.55, 0.65, 1.65);
  cliffSpotN.position.set(-6, baseY - 2, -40);
  cliffSpotN.target = palasTarget;
  root.add(cliffSpotS, cliffSpotN);

  root.userData.setNightMode = (isNight: boolean) => {
    windowMat.emissiveIntensity = isNight ? 1.85 : 0.0;
    windowMat.color.setHex(isNight ? 0xffe4a0 : 0x202b3a);
    cliffSpotS.intensity = isNight ? 420 : 0.0;
    cliffSpotN.intensity = isNight ? 300 : 0.0;
    whiteStone.emissive.setHex(0x000000);
    whiteStone.emissiveIntensity = 0.0;
  };

  return root;
}
