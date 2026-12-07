import * as THREE from "three";
import { mapped, type SurfaceKit } from "../surfaces";
import {
  type Mat,
  box,
  cyl,
  frustumGeo,
  trapWallGeo,
  squareParapet,
  hardGableHut,
  stone,
} from "./_shared";

/**
 * 1024x1024 Badaling Ming gray-brick & granite ashlar diffuse + matching bump maps:
 * Light-gray granite foundation blocks below, weathered Ming blue-gray brick masonry above, with natural mountain rain mottling.
 */
function makeGreatWallBrickMaps(): { map: THREE.CanvasTexture; bumpMap: THREE.CanvasTexture } {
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

  ctx.fillStyle = "#ada290";
  ctx.fillRect(0, 0, w, h);
  btx.fillStyle = "#808080";
  btx.fillRect(0, 0, w, h);

  let seed = 1505;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  // 1. Subtle low-contrast Ming blue-gray brick courses (avoiding harsh noisy grid)
  const rows = 18;
  const rowH = h / rows;
  for (let r = 0; r < rows; r++) {
    const y = r * rowH;
    const cols = 7 + (r % 2);
    const colW = w / cols;
    const off = (r % 2) * (colW * 0.48);
    for (let col = -1; col <= cols; col++) {
      const delta = (rand() - 0.5) * 14;
      const base = 160 + delta;
      ctx.fillStyle = `rgb(${Math.round(base + 6)}, ${Math.round(base - 4)}, ${Math.round(base - 18)})`;
      ctx.fillRect(col * colW + off + 1.5, y + 1.5, colW - 3, rowH - 3);

      const bv = Math.round(132 + delta * 1.3);
      btx.fillStyle = `rgb(${bv},${bv},${bv})`;
      btx.fillRect(col * colW + off + 1.5, y + 1.5, colW - 3, rowH - 3);
    }
    ctx.fillStyle = "rgba(62, 60, 56, 0.22)";
    ctx.fillRect(0, y, w, 1.8);
    btx.fillStyle = "#5c5c5c";
    btx.fillRect(0, y, w, 2.2);
  }

  // 2. Yanshan mountain weathering mottling and faint vertical rain streaks
  for (let i = 0; i < 180; i++) {
    const px = rand() * w;
    const py = rand() * h;
    const rad = 30 + rand() * 96;
    const dark = rand() > 0.45;
    const grad = ctx.createRadialGradient(px, py, 0, px, py, rad);
    grad.addColorStop(0, dark ? "rgba(78, 70, 58, 0.14)" : "rgba(218, 208, 190, 0.12)");
    grad.addColorStop(1, "rgba(173, 162, 144, 0)");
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
 * Builds rounded-arch portal and embrasure recess geometry (solid arched dark recess replacing flat black boxes).
 */
function createArchedOpening(w: number, h: number, depth: number, mat: Mat): THREE.Mesh {
  const r = w / 2;
  const straightH = Math.max(0.1, h - r);
  const shape = new THREE.Shape();
  shape.moveTo(-r, 0);
  shape.lineTo(r, 0);
  shape.lineTo(r, straightH);
  shape.absarc(0, straightH, r, 0, Math.PI, false);
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false });
  geo.translate(0, 0, -depth / 2);
  const m = new THREE.Mesh(geo, mat);
  m.userData.skipLines = true;
  return m;
}

function addWatchTower(
  parent: THREE.Object3D,
  brick: Mat,
  granite: Mat,
  brickDark: Mat,
  voidMat: Mat,
  tile: Mat,
  withHut: boolean,
) {
  const tower = new THREE.Group();

  // 1. Slightly battered lower granite ashlar base (y = 0–8.5 m)
  const baseBlock = new THREE.Mesh(frustumGeo(14.4, 13.4, 8.5), granite);
  tower.add(baseBlock);

  // 2. Projecting blue-brick belt cornice (y = 8.45–8.95 m)
  box(tower, brickDark, 13.9, 0.45, 11.4, 0, 8.45, 0);

  // 3. Slightly battered upper Ming blue-brick hollow watchtower body (y = 8.9–13.8 m)
  box(tower, brick, 13.0, 4.9, 10.6, 0, 8.9, 0);

  // Through-passage arched portals on front/rear (±Z) along the wall walkway
  for (const sz of [-1, 1] as const) {
    const portal = createArchedOpening(2.4, 3.4, 0.5, voidMat);
    portal.position.set(0, 8.92, sz * 5.25);
    tower.add(portal);
    // Outer blue-brick arch surround
    box(tower, brickDark, 3.0, 0.24, 0.35, 0, 12.35, sz * 5.3);
  }

  // Triple arched embrasure windows on all four faces (matching Badaling watchtowers)
  for (const yaw of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) {
    const face = new THREE.Group();
    const isLong = yaw % Math.PI === 0;
    const zFace = isLong ? -5.28 : -6.48;
    const xs = isLong ? [-3.4, 0, 3.4] : [-2.6, 0, 2.6];
    for (const x of xs) {
      // Upper arched arrow windows (skip center window on ±Z passage faces to avoid portal overlap)
      if (!(isLong && x === 0)) {
        const win = createArchedOpening(1.1, 1.85, 0.42, voidMat);
        win.position.set(x, 10.15, zFace);
        face.add(win);
      }
      // Lower loopholes
      const slit = createArchedOpening(0.58, 1.15, 0.38, voidMat);
      slit.position.set(x, 3.2, zFace - 0.25);
      face.add(slit);
    }
    face.rotation.y = yaw;
    tower.add(face);
  }

  // 4. Top eaves and perimeter crenellated parapet (y = 13.8–15.6 m)
  box(tower, brickDark, 13.6, 0.42, 11.2, 0, 13.8, 0);
  squareParapet(tower, brick, 13.2, 14.22, 0.62, 0.95, 1.35, 10.8);
  if (withHut) {
    hardGableHut(tower, brick, brickDark, tile, 5.4, 4.0, 14.22, 2.75);
  }

  parent.add(tower);
  return tower;
}

function addBeaconTower(
  parent: THREE.Object3D,
  brick: Mat,
  granite: Mat,
  brickDark: Mat,
  voidMat: Mat,
  earth: Mat,
) {
  const beacon = new THREE.Group();
  const mound = new THREE.Mesh(frustumGeo(28, 18.5, 4.2), earth);
  beacon.add(mound);
  const lower = new THREE.Mesh(frustumGeo(16.8, 12.2, 7.4), granite);
  lower.position.y = 4.2;
  beacon.add(lower);
  const upper = new THREE.Mesh(frustumGeo(12.0, 9.2, 6.2), brick);
  upper.position.y = 11.6;
  beacon.add(upper);

  for (const [cy, s] of [
    [6.4, 15.6],
    [9.6, 13.8],
    [13.4, 11.6],
    [16.6, 10.2],
  ] as const) {
    box(beacon, brickDark, s, 0.34, s, 0, cy, 0);
  }
  box(beacon, brick, 9.6, 0.42, 9.6, 0, 17.8, 0);
  squareParapet(beacon, brick, 9.4, 18.22, 0.65, 0.9, 1.38);
  box(beacon, brick, 3.8, 2.6, 3.4, 0, 18.22, 0.15);
  const hutDoor = createArchedOpening(0.95, 1.45, 0.35, voidMat);
  hutDoor.position.set(0, 18.22, -1.55);
  beacon.add(hutDoor);

  for (const [sx, sz] of [
    [-1, -1],
    [1, -1],
    [-1, 1],
    [1, 1],
  ] as const) {
    cyl(beacon, brickDark, 0.16, 0.2, 1.45, sx * 2.95, 18.22, sz * 2.95, 8);
    const basket = new THREE.Mesh(
      new THREE.CylinderGeometry(0.52, 0.38, 0.62, 8, 1, true),
      brickDark,
    );
    basket.position.set(sx * 2.95, 20.0, sz * 2.95);
    beacon.add(basket);
  }

  for (const yaw of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) {
    const face = new THREE.Group();
    for (const ax of [-1.55, 1.55]) {
      const a1 = createArchedOpening(0.52, 1.25, 0.38, voidMat);
      a1.position.set(ax, 8.2, -7.2);
      face.add(a1);
    }
    const a2 = createArchedOpening(0.52, 1.15, 0.38, voidMat);
    a2.position.set(0, 13.8, -5.35);
    face.add(a2);
    face.rotation.y = yaw;
    beacon.add(face);
  }

  // Low perimeter enclosure wall with arched entrance
  const yard = 21.5;
  const yardH = 4.2;
  const yardT = 1.15;
  box(beacon, brick, yard, yardH, yardT, 0, 0.35, -(yard / 2) + yardT / 2);
  box(beacon, brick, yard, yardH, yardT, 0, 0.35, yard / 2 - yardT / 2);
  box(beacon, brick, yardT, yardH, yard - yardT * 2, -(yard / 2) + yardT / 2, 0.35, 0);
  box(beacon, brick, yardT, yardH, 6.6, yard / 2 - yardT / 2, 0.35, -5.8);
  box(beacon, brick, yardT, yardH, 6.6, yard / 2 - yardT / 2, 0.35, 5.8);
  const gate = createArchedOpening(2.4, 3.1, 1.15, voidMat);
  gate.position.set(yard / 2 - 0.55, 0.35, 0);
  gate.rotation.y = Math.PI / 2;
  beacon.add(gate);
  box(beacon, brickDark, yard + 0.35, 0.34, yardT + 0.22, 0, 4.55, -yard / 2 + yardT / 2);
  box(beacon, brickDark, yard + 0.35, 0.34, yardT + 0.22, 0, 4.55, yard / 2 - yardT / 2);

  parent.add(beacon);
  return beacon;
}

/**
 * Great Wall of China — Badaling section (Yanqing, Beijing):
 * - Ming gray-brick & granite ashlar textures with synchronized bump maps in authentic Yanshan gray-taupe tones
 * - Undulating trapezoidal granite curtain wall, paved walkway, inner parapet, and dense outer Ming crenels (6 merlons per segment)
 * - Straddling two-story hollow watchtowers (triple arched embrasures per face & through portals) and standalone hilltop beacon tower
 */
export function createGreatWall(kit: SurfaceKit) {
  const root = new THREE.Group();
  root.name = "GreatWall";

  const { map: brickMap, bumpMap: brickBump } = makeGreatWallBrickMaps();

  const brick = new THREE.MeshStandardMaterial({
    map: brickMap,
    bumpMap: brickBump,
    bumpScale: 0.58,
    color: 0xb2a592, // Sun-weathered warm gray-taupe Badaling Ming wall bricks
    roughness: 0.9,
    metalness: 0.02,
  });
  brick.userData.metersPerTile = 9.0;

  const granite = new THREE.MeshStandardMaterial({
    map: brickMap,
    bumpMap: brickBump,
    bumpScale: 0.52,
    color: 0xc5b8a3, // Yanshan warm gray-buff granite foundation blocks
    roughness: 0.88,
    metalness: 0.02,
  });
  granite.userData.metersPerTile = 11.0;

  const brickDark = new THREE.MeshStandardMaterial({
    map: brickMap,
    bumpMap: brickBump,
    bumpScale: 0.55,
    color: 0x918574, // Warm dark gray-brown cornice and merlon coping stone
    roughness: 0.92,
    metalness: 0.02,
  });
  brickDark.userData.metersPerTile = 8.5;

  const voidMat = stone(0x1f1e1b, 0.96);
  const tile = mapped(kit.roofTile, { color: 0x5c6268, roughness: 0.78, metersPerTile: 2.4, bumpScale: 0.5 });
  const earth = stone(0x7c7462, 0.96);

  const length = 640;
  const segments = 36;
  const wallH = 8.6;
  const dummy = new THREE.Object3D();

  // 6 dense outer Ming merlons per segment (~2.9 m spacing for Badaling's continuous crenellations)
  const merlonsPerSeg = 6;
  const merlonGeo = new THREE.BoxGeometry(0.68, 1.05, 1.45);
  const merlons = new THREE.InstancedMesh(merlonGeo, brick, segments * merlonsPerSeg);
  let merlonIndex = 0;

  const path = (t: number) => {
    const z = -length / 2 + t * length;
    const x = Math.sin(t * Math.PI * 1.62) * 36 + Math.sin(t * Math.PI * 3.35) * 11;
    const y =
      Math.pow(Math.sin(t * Math.PI * 2.08), 2) * 21 +
      Math.pow(Math.sin(t * Math.PI * 3.55 + 0.55), 2) * 9;
    return { x, y, z };
  };

  for (let i = 0; i < segments; i++) {
    const t0 = i / segments;
    const t1 = (i + 1) / segments;
    const p0 = path(t0);
    const p1 = path(t1);
    const dx = p1.x - p0.x;
    const dy = p1.y - p0.y;
    const dz = p1.z - p0.z;
    const horiz = Math.hypot(dx, dz);
    const seg = Math.hypot(horiz, dy);
    const yaw = Math.atan2(dx, dz);
    const pitch = -Math.atan2(dy, horiz);

    // Trapezoidal granite ashlar wall body
    const mesh = new THREE.Mesh(trapWallGeo(seg + 0.55, wallH, 7.4, 5.2), granite);
    mesh.position.set((p0.x + p1.x) / 2, (p0.y + p1.y) / 2, (p0.z + p1.z) / 2);
    mesh.rotation.set(pitch, yaw, 0, "YXZ");
    root.add(mesh);

    // Gray-brick paved walkway
    const walk = new THREE.Mesh(new THREE.BoxGeometry(4.5, 0.28, seg + 0.1), brickDark);
    walk.position.set((p0.x + p1.x) / 2, (p0.y + p1.y) / 2 + wallH + 0.12, (p0.z + p1.z) / 2);
    walk.rotation.set(pitch, yaw, 0, "YXZ");
    root.add(walk);

    // Low inner parapet wall
    const inner = new THREE.Mesh(new THREE.BoxGeometry(0.45, 1.15, seg + 0.1), brick);
    inner.position.set(
      (p0.x + p1.x) / 2 - Math.cos(yaw) * 2.25,
      (p0.y + p1.y) / 2 + wallH + 0.65,
      (p0.z + p1.z) / 2 + Math.sin(yaw) * 2.25,
    );
    inner.rotation.set(pitch, yaw, 0, "YXZ");
    root.add(inner);

    // Continuous outer breastwork supporting the 6 merlons above
    const outerBase = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.95, seg + 0.1), brick);
    outerBase.position.set(
      (p0.x + p1.x) / 2 + Math.cos(yaw) * 2.28,
      (p0.y + p1.y) / 2 + wallH + 0.55,
      (p0.z + p1.z) / 2 - Math.sin(yaw) * 2.28,
    );
    outerBase.rotation.set(pitch, yaw, 0, "YXZ");
    root.add(outerBase);

    for (let m = 0; m < merlonsPerSeg; m++) {
      const alongFrac = -0.42 + (m / (merlonsPerSeg - 1)) * 0.84;
      const mx = (p0.x + p1.x) / 2 + dx * alongFrac;
      const my = (p0.y + p1.y) / 2 + dy * alongFrac;
      const mz = (p0.z + p1.z) / 2 + dz * alongFrac;
      dummy.position.set(
        mx + Math.cos(yaw) * 2.28,
        my + wallH + 1.5,
        mz - Math.sin(yaw) * 2.28,
      );
      dummy.rotation.set(pitch, yaw, 0, "YXZ");
      dummy.updateMatrix();
      merlons.setMatrixAt(merlonIndex++, dummy.matrix);
    }

    if (i % 5 === 0) {
      const tower = addWatchTower(root, brick, granite, brickDark, voidMat, tile, i === 10 || i === 25);
      tower.position.set(p0.x, p0.y, p0.z);
      tower.rotation.y = yaw;
    }

    if (i === 4 || i === 13 || i === 22 || i === 31) {
      const beacon = addBeaconTower(root, brick, granite, brickDark, voidMat, earth);
      const midX = (p0.x + p1.x) / 2;
      const midY = (p0.y + p1.y) / 2;
      const midZ = (p0.z + p1.z) / 2;
      const px = Math.cos(yaw);
      const pz = -Math.sin(yaw);
      const p2 = path(Math.min(t1 + 2 / segments, 1));
      const towardX = (p0.x + p1.x + p2.x) / 3 - midX;
      const towardZ = (p0.z + p1.z + p2.z) / 3 - midZ;
      const sign = px * towardX + pz * towardZ > 0 ? -1 : 1;
      const outward = 52;
      beacon.position.set(midX + px * outward * sign, midY + 2.6, midZ + pz * outward * sign);
      beacon.rotation.y = yaw;
    }
  }
  merlons.count = merlonIndex;
  merlons.instanceMatrix.needsUpdate = true;
  merlons.userData.skipLines = true;
  root.add(merlons);

  // Badaling Night Great Wall lighting: warm gold pathway lights, watchtower uplights, and low wall washes
  const lanternMat = new THREE.MeshStandardMaterial({
    color: 0xffedd5,
    emissive: 0xffa726,
    emissiveIntensity: 0.0,
    roughness: 0.25,
  });
  const lanternCount = segments * 2;
  const wallLanterns = new THREE.InstancedMesh(new THREE.SphereGeometry(0.45, 6, 5), lanternMat, lanternCount);
  let lIdx = 0;
  for (let i = 0; i < segments; i++) {
    const p0 = path(i / segments);
    const p1 = path((i + 1) / segments);
    const yaw = Math.atan2(p1.x - p0.x, p1.z - p0.z);
    for (const frac of [0.25, 0.75]) {
      const lx = p0.x + (p1.x - p0.x) * frac;
      const ly = p0.y + (p1.y - p0.y) * frac;
      const lz = p0.z + (p1.z - p0.z) * frac;
      dummy.position.set(lx + Math.cos(yaw) * 1.9, ly + wallH + 0.5, lz - Math.sin(yaw) * 1.9);
      dummy.rotation.set(0, 0, 0);
      dummy.updateMatrix();
      wallLanterns.setMatrixAt(lIdx++, dummy.matrix);
    }
  }
  wallLanterns.count = lIdx;
  wallLanterns.instanceMatrix.needsUpdate = true;
  wallLanterns.userData.skipLines = true;
  root.add(wallLanterns);

  const towerWarmMat = new THREE.MeshStandardMaterial({
    color: 0xfef08a,
    emissive: 0xff9f1c,
    emissiveIntensity: 0.0,
    roughness: 0.3,
  });
  for (let i = 0; i < segments; i += 5) {
    const p0 = path(i / segments);
    const p1 = path((i + 1) / segments);
    const yaw = Math.atan2(p1.x - p0.x, p1.z - p0.z);
    const glowBox = new THREE.Mesh(new THREE.BoxGeometry(8.5, 3.8, 7.2), towerWarmMat);
    glowBox.position.set(p0.x, p0.y + 10.6, p0.z);
    glowBox.rotation.y = yaw;
    glowBox.userData.skipLines = true;
    root.add(glowBox);
  }

  const wallWashLights: THREE.PointLight[] = [];
  for (const t of [0.12, 0.3, 0.48, 0.66]) {
    const pt = path(t);
    const pl = new THREE.PointLight(0xffb347, 0, 145, 1.55);
    pl.position.set(pt.x + 5, pt.y + wallH + 4.5, pt.z);
    root.add(pl);
    wallWashLights.push(pl);
  }

  root.userData.setNightMode = (isNight: boolean) => {
    for (const pl of wallWashLights) {
      pl.intensity = isNight ? 1350 : 0.0;
    }
    lanternMat.emissiveIntensity = isNight ? 2.6 : 0.0;
    towerWarmMat.emissiveIntensity = isNight ? 1.95 : 0.0;
    brick.emissive.setHex(isNight ? 0x331d08 : 0x000000);
    brick.emissiveIntensity = isNight ? 0.07 : 0.0;
    for (const m of [granite, brickDark, tile, earth]) {
      m.emissive.setHex(0x000000);
      m.emissiveIntensity = 0.0;
    }
  };

  return root;
}
