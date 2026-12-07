import * as THREE from "three";
import { type SurfaceKit } from "../surfaces";
import { box, cyl, stone } from "./_shared";

/**
 * Procedurally generates The Shard's daytime low-iron extra-white glass curtain wall texture (72 horizontal floor bands + fine silver-white mullions)
 */
function makeShardDayGlassTexture(): THREE.CanvasTexture {
  const w = 256;
  const h = 512;
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const g = c.getContext("2d")!;

  // Upper sky-blue London reflection fading into crisp silver-blue glazing below
  const grad = g.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0.0, "#edf6ff");
  grad.addColorStop(0.25, "#c9e2f8");
  grad.addColorStop(0.65, "#92b8da");
  grad.addColorStop(1.0, "#6c91b5");
  g.fillStyle = grad;
  g.fillRect(0, 0, w, h);

  // 72 horizontal floor slab lines and double-skin glass facade mullions
  const floors = 72;
  const fh = h / floors;
  for (let i = 0; i < floors; i++) {
    const y = i * fh;
    // Mechanical/transfer floors (around floors 28/33/52/66) slightly darker
    const isMech = i === 10 || i === 24 || i === 44;
    g.fillStyle = isMech ? "rgba(42, 66, 92, 0.36)" : "rgba(255, 255, 255, 0.34)";
    g.fillRect(0, y, w, isMech ? 3.2 : 1.5);
  }
  g.fillStyle = "rgba(235, 246, 255, 0.45)";
  for (let x = 0; x < w; x += 12) {
    g.fillRect(x, 0, 1.2, h);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Procedurally generates The Shard's nighttime partially-lit interior texture (zoned offices, restaurants, Shangri-La Hotel, and sky residences)
 */
function makeShardPartialRoomsNightTexture(): THREE.CanvasTexture {
  const w = 512;
  const h = 1024;
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const g = c.getContext("2d")!;

  g.fillStyle = "#000000";
  g.fillRect(0, 0, w, h);

  let seed = 3409;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  // Bottom 79% is the occupied 0-244.3 m (72 floors) zone: calibrated to 16 wide bays to keep upper tapered panes clean
  const floors = 72;
  const cols = 16;
  const floorH = (h * 0.79) / floors;
  const colW = w / cols;

  for (let f = 0; f < floors; f++) {
    // Dark mechanical bands (floors 29-30 and 66-67)
    if (f === 28 || f === 29 || f === 65 || f === 66) continue;
    const y = h - (f + 1) * floorH;
    // Restrained late-night occupancy density (matching supertall night standards): offices/residences 11%, hotel 19%, restaurants/viewing 24%
    const prob =
      f >= 30 && f <= 33
        ? 0.24
        : f >= 34 && f <= 52
          ? 0.19
          : f >= 68
            ? 0.24
            : 0.11;

    for (let col = 0; col < cols; col++) {
      if (rand() < prob) {
        const span = rand() < 0.32 ? 2 : 1;
        const r = rand();
        g.fillStyle =
          r < 0.62
            ? "rgba(255, 212, 138, 0.88)"
            : r < 0.88
              ? "rgba(255, 242, 216, 0.82)"
              : "rgba(196, 230, 255, 0.76)";
        const winH = Math.max(2.0, floorH * 0.44);
        g.fillRect(col * colW + 3, y + floorH * 0.3, colW * span - 6, winH);
        if (span === 2) col++;
      }
    }
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.anisotropy = 4;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeBackpackNightTexture(): THREE.CanvasTexture {
  const w = 256;
  const h = 256;
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const g = c.getContext("2d")!;

  g.fillStyle = "#000000";
  g.fillRect(0, 0, w, h);

  let seed = 819;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  const startY = Math.floor(h * 0.18);
  const floors = 19;
  const cols = 10;
  const fh = (h - startY) / floors;
  const cw = w / cols;
  for (let f = 0; f < floors; f++) {
    const y = startY + f * fh;
    for (let col = 0; col < cols; col++) {
      if (rand() < 0.22) {
        g.fillStyle = rand() < 0.7 ? "rgba(255, 224, 158, 0.92)" : "rgba(210, 238, 255, 0.86)";
        g.fillRect(col * cw + 2, y + fh * 0.26, cw - 4, Math.max(2, fh * 0.45));
      }
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeBackpackTexture(): THREE.CanvasTexture {
  const w = 256;
  const h = 256;
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const g = c.getContext("2d")!;

  const grad = g.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0.0, "#b8d5ec");
  grad.addColorStop(1.0, "#7ea3c4");
  g.fillStyle = grad;
  g.fillRect(0, 0, w, h);

  // Top 15% dark-gray louvered mechanical plant levels
  g.fillStyle = "#526578";
  g.fillRect(0, 0, w, h * 0.16);
  g.fillStyle = "rgba(255,255,255,0.22)";
  for (let y = 2; y < h * 0.16; y += 4) {
    g.fillRect(0, y, w, 1);
  }

  // Lower 19 floors of regular office curtain-wall grid
  for (let y = Math.floor(h * 0.16); y < h; y += 12) {
    g.fillStyle = "rgba(255, 255, 255, 0.38)";
    g.fillRect(0, y, w, 1.8);
  }
  g.fillStyle = "rgba(235, 246, 255, 0.42)";
  for (let x = 0; x < w; x += 14) {
    g.fillRect(x, Math.floor(h * 0.16), 1.3, h);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * The Shard (London) - architectural-drawing accurate reconstruction (total height 309.6 m, based on Renzo Piano plans & elevations):
 * - Not a simple octagonal pyramid, but an irregular near-square plan (~56 m x 56 m base) tapering to the Level 72 viewing gallery (244.3 m, ~18 m x 18 m)
 * - Wrapped by 8 flat sloped glass "shards" (one large and one small offset pinwheel-style per face) creating signature diagonal facade fractures
 * - East side includes the 19-story rectangular glass "Backpack" office extension with top louvered plant levels and slender tree-like ground colonnade
 * - Levels 72-95 (244.3-309.6 m) open jagged spire exposing the internal steel diagrid and classic asymmetric V-notch twin glass peaks
 * - Night mode: random warm interior room lighting + glowing crystalline spire uplighting.
 */
export function createTheShard(_kit: SurfaceKit): THREE.Group {
  const root = new THREE.Group();

  const plazaMat = stone(0xb2b8c0, 0.86, 0.04);
  const dayTex = makeShardDayGlassTexture();
  const nightRoomsTex = makeShardPartialRoomsNightTexture();
  const backpackTex = makeBackpackTexture();
  const backpackNightTex = makeBackpackNightTexture();

  // Main occupied floor curtain-wall material (0-244.3 m, with partial nighttime interior lights)
  const bodyGlassMat = new THREE.MeshStandardMaterial({
    map: dayTex,
    color: 0xdff1ff,
    roughness: 0.2,
    metalness: 0.2,
    emissive: 0xffffff,
    emissiveMap: nightRoomsTex,
    emissiveIntensity: 0.0,
  });

  // 8 exterior sloped extra-white glass shard blades (including translucent open spire tips above 244.3 m)
  const shardFacetMat = new THREE.MeshStandardMaterial({
    map: dayTex,
    color: 0xe4f3ff,
    roughness: 0.18,
    metalness: 0.22,
    emissive: 0xffffff,
    emissiveMap: nightRoomsTex,
    emissiveIntensity: 0.0,
    side: THREE.DoubleSide,
  });

  // Upper spire translucent glass blade material (244.3-309.6 m, revealing the internal steel diagrid)
  const spireGlassMat = new THREE.MeshStandardMaterial({
    map: dayTex,
    color: 0xeaf6ff,
    roughness: 0.14,
    metalness: 0.2,
    transparent: true,
    opacity: 0.62,
    emissive: 0xcbe8ff,
    emissiveIntensity: 0.0,
    side: THREE.DoubleSide,
  });

  const backpackMat = new THREE.MeshStandardMaterial({
    map: backpackTex,
    color: 0xdceeff,
    roughness: 0.22,
    metalness: 0.2,
    emissive: 0xffffff,
    emissiveMap: backpackNightTex,
    emissiveIntensity: 0.0,
  });

  const finMat = new THREE.MeshStandardMaterial({
    color: 0xf4f8fc,
    roughness: 0.28,
    metalness: 0.25,
  });

  const steelDiagridMat = new THREE.MeshStandardMaterial({
    color: 0xdbe5ef,
    roughness: 0.35,
    metalness: 0.45,
    emissive: 0xbfe4ff,
    emissiveIntensity: 0.0,
  });

  const fractureDarkMat = new THREE.MeshStandardMaterial({
    color: 0x34495e,
    roughness: 0.55,
    metalness: 0.25,
  });

  // 1. London Bridge concourse plinth and double-height ground lobby colonnade (Floors 0-1, 0 -> 11 m)
  box(root, plazaMat, 96, 2.0, 88, 6, 0, 0);
  // Recessed ground-floor glass lobby and perimeter slender white angled strut colonnade
  box(root, fractureDarkMat, 48, 9.0, 48, 0, 2.0, 0);
  for (let i = -24; i <= 24; i += 8) {
    cyl(root, finMat, 0.35, 0.45, 9.5, i, 2.0, 27.5, 6);
    cyl(root, finMat, 0.35, 0.45, 9.5, i, 2.0, -27.5, 6);
    cyl(root, finMat, 0.35, 0.45, 9.5, -27.5, 2.0, i, 6);
  }
  // Perimeter glass entrance canopy ring
  box(root, finMat, 58, 1.0, 58, 0, 11.2, 0);

  // 2. Four-sided tapered core building mass (Level 2 -> Level 72, 11 m -> 244.3 m)
  // True plan dimensions: ~54 m x 54 m base, ~41 m at 102.8 m, ~27.5 m at 183.8 m, ~17.5 m at 244.3 m
  const buildTaperedQuad = (y0: number, y1: number, hw0: number, hw1: number, mat: THREE.Material) => {
    const pos = new Float32Array([
      // +Z face
      -hw0, y0, hw0,  hw0, y0, hw0,  hw1, y1, hw1,
      -hw0, y0, hw0,  hw1, y1, hw1, -hw1, y1, hw1,
      // -Z face
       hw0, y0, -hw0, -hw0, y0, -hw0, -hw1, y1, -hw1,
       hw0, y0, -hw0, -hw1, y1, -hw1,  hw1, y1, -hw1,
      // +X face
       hw0, y0, hw0,  hw0, y0, -hw0,  hw1, y1, -hw1,
       hw0, y0, hw0,  hw1, y1, -hw1,  hw1, y1,  hw1,
      // -X face
      -hw0, y0, -hw0, -hw0, y0, hw0, -hw1, y1,  hw1,
      -hw0, y0, -hw0, -hw1, y1, hw1, -hw1, y1, -hw1,
      // Top cap
      -hw1, y1,  hw1,  hw1, y1,  hw1,  hw1, y1, -hw1,
      -hw1, y1,  hw1,  hw1, y1, -hw1, -hw1, y1, -hw1,
    ]);
    const v0 = y0 / 309.6;
    const v1 = y1 / 309.6;
    const faceUv = [0, v0, 1, v0, 0.9, v1, 0, v0, 0.9, v1, 0.1, v1];
    const uvs = new Float32Array([
      ...faceUv, ...faceUv, ...faceUv, ...faceUv,
      0, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1,
    ]);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    geo.setAttribute("uv", new THREE.BufferAttribute(uvs, 2));
    geo.computeVertexNormals();
    const mesh = new THREE.Mesh(geo, mat);
    mesh.userData.keepUv = true;
    root.add(mesh);
    return mesh;
  };

  // Segmented taper faithfully following the subtle elevation curve (0-244.3 m)
  buildTaperedQuad(11.0, 102.8, 26.8, 20.4, bodyGlassMat); // Floors 2-28 Offices
  buildTaperedQuad(102.8, 183.8, 20.4, 14.0, bodyGlassMat); // Floors 31-52 Restaurants & Hotel
  buildTaperedQuad(183.8, 244.3, 14.0, 8.6, bodyGlassMat);  // Floors 53-72 Residences & Observatory

  // 3. Iconic 19-story east rectangular glass "Backpack" office extension (+X side, 74 m tall with top louvered plant levels)
  const backpackMesh = box(root, backpackMat, 24, 64, 34, 35, 11.0, 3);
  backpackMesh.userData.keepUv = true;
  // Elevated entrance colonnade beneath the Backpack wing
  for (let bz = -12; bz <= 18; bz += 7.5) {
    cyl(root, finMat, 0.4, 0.48, 9.5, 45.5, 2.0, bz, 6);
  }
  box(root, finMat, 25, 1.0, 35, 35, 10.6, 3);
  box(root, finMat, 24.4, 0.9, 34.4, 35, 75.0, 3);

  // 4. Eight flat sloped extra-white glass "Shards" - pinwheel-staggered large and small blades on all four faces
  // Faithfully reproduces the diagonal facade fractures, corner fins, and 244.3-309.6 m jagged open spire
  type ShardSpec = {
    sideAngle: number;  // 0=+Z, PI/2=+X, PI=-Z, 3PI/2=-X
    uBase0: number;     // Bottom left horizontal extent (local X)
    uBase1: number;     // Bottom right horizontal extent
    uTop0: number;      // Top left horizontal extent
    uTop1: number;      // Top right horizontal extent
    zBase: number;      // Bottom outward offset (local Z)
    zTop: number;       // Top outward offset
    yBase: number;
    yTop: number;
    hasSpireExtension: boolean;
  };

  const shardSpecs: ShardSpec[] = [
    // +Z North/Main facade (primary shard rising to 309.6 m apex + offset secondary shard to 274 m forming a crisp diagonal fracture)
    { sideAngle: 0, uBase0: -28.4, uBase1: 14.0, uTop0: -5.6, uTop1: 2.2, zBase: 28.4, zTop: 4.0, yBase: 11, yTop: 309.6, hasSpireExtension: true },
    { sideAngle: 0, uBase0: 9.5, uBase1: 28.2, uTop0: 1.5, uTop1: 7.4, zBase: 29.4, zTop: 6.8, yBase: 11, yTop: 274.0, hasSpireExtension: true },

    // +X East facade (primary shard rising to 304.2 m forming the twin-peak V-notch + secondary shard to 262 m)
    { sideAngle: Math.PI / 2, uBase0: -28.0, uBase1: 12.5, uTop0: -4.8, uTop1: 2.6, zBase: 28.4, zTop: 4.3, yBase: 11, yTop: 304.2, hasSpireExtension: true },
    { sideAngle: Math.PI / 2, uBase0: 8.5, uBase1: 28.0, uTop0: 1.8, uTop1: 7.8, zBase: 29.3, zTop: 7.4, yBase: 11, yTop: 262.0, hasSpireExtension: true },

    // -Z South facade (primary shard to 298.5 m + secondary shard to 282 m)
    { sideAngle: Math.PI, uBase0: -28.2, uBase1: 13.5, uTop0: -5.2, uTop1: 2.4, zBase: 28.4, zTop: 4.6, yBase: 11, yTop: 298.5, hasSpireExtension: true },
    { sideAngle: Math.PI, uBase0: 9.0, uBase1: 28.2, uTop0: 1.6, uTop1: 6.9, zBase: 29.4, zTop: 6.2, yBase: 11, yTop: 282.0, hasSpireExtension: true },

    // -X West facade (primary shard to 292.0 m + secondary shard to 256 m)
    { sideAngle: (3 * Math.PI) / 2, uBase0: -28.0, uBase1: 13.0, uTop0: -5.0, uTop1: 2.6, zBase: 28.4, zTop: 4.9, yBase: 11, yTop: 292.0, hasSpireExtension: true },
    { sideAngle: (3 * Math.PI) / 2, uBase0: 8.8, uBase1: 27.8, uTop0: 1.8, uTop1: 7.8, zBase: 29.3, zTop: 7.8, yBase: 11, yTop: 256.0, hasSpireExtension: true },
  ];

  const addPlanarQuad = (
    parent: THREE.Object3D,
    p00: THREE.Vector3,
    p10: THREE.Vector3,
    p11: THREE.Vector3,
    p01: THREE.Vector3,
    v0: number,
    v1: number,
    mat: THREE.Material,
  ) => {
    const pos = new Float32Array([
      p00.x, p00.y, p00.z,
      p10.x, p10.y, p10.z,
      p11.x, p11.y, p11.z,
      p00.x, p00.y, p00.z,
      p11.x, p11.y, p11.z,
      p01.x, p01.y, p01.z,
    ]);
    const uvs = new Float32Array([
      0, v0, 1, v0, 0.92, v1,
      0, v0, 0.92, v1, 0.08, v1,
    ]);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    geo.setAttribute("uv", new THREE.BufferAttribute(uvs, 2));
    geo.computeVertexNormals();
    const m = new THREE.Mesh(geo, mat);
    m.userData.keepUv = true;
    parent.add(m);
  };

  for (const s of shardSpecs) {
    const sg = new THREE.Group();
    sg.rotation.y = s.sideAngle;

    const splitY = Math.min(244.3, s.yTop);
    const tSplit = (splitY - s.yBase) / (s.yTop - s.yBase);
    const uMid0 = THREE.MathUtils.lerp(s.uBase0, s.uTop0, tSplit);
    const uMid1 = THREE.MathUtils.lerp(s.uBase1, s.uTop1, tSplit);
    const zMid = THREE.MathUtils.lerp(s.zBase, s.zTop, tSplit);

    const b0 = new THREE.Vector3(s.uBase0, s.yBase, s.zBase);
    const b1 = new THREE.Vector3(s.uBase1, s.yBase, s.zBase);
    const m0 = new THREE.Vector3(uMid0, splitY, zMid);
    const m1 = new THREE.Vector3(uMid1, splitY, zMid);
    const t0 = new THREE.Vector3(s.uTop0, s.yTop, s.zTop);
    const t1 = new THREE.Vector3(s.uTop1, s.yTop - 5.2, s.zTop);

    // Lower occupied curtain-wall shard (11 m -> 244.3 m)
    addPlanarQuad(sg, b0, b1, m1, m0, s.yBase / 309.6, splitY / 309.6, shardFacetMat);

    // Upper open translucent glass spire blade (244.3 m -> yTop)
    if (s.yTop > 244.5) {
      addPlanarQuad(sg, m0, m1, t1, t0, splitY / 309.6, s.yTop / 309.6, spireGlassMat);
    }

    // Crisp silver-white structural edge ribs flanking each shard (outlining the signature fractures and staggered peaks)
    for (const [pA, pB] of [
      [b0, t0],
      [b1, t1],
    ]) {
      const rib = new THREE.Mesh(
        new THREE.TubeGeometry(new THREE.LineCurve3(pA, pB), 1, 0.42, 4, false),
        finMat,
      );
      rib.userData.skipLines = true;
      sg.add(rib);
    }
    // Sloped silver-white top edge trim
    const topEdge = new THREE.Mesh(
      new THREE.TubeGeometry(new THREE.LineCurve3(t0, t1), 1, 0.36, 4, false),
      finMat,
    );
    topEdge.userData.skipLines = true;
    sg.add(topEdge);

    root.add(sg);
  }

  // 5. Internal steel diagrid structure inside the open Levels 72-87 spire (244.3 m -> 296 m)
  const diagridPts: Array<[THREE.Vector3, THREE.Vector3]> = [];
  const spireLevels = 5;
  for (let i = 0; i < spireLevels; i++) {
    const y0 = 244.3 + (i / spireLevels) * 52;
    const y1 = 244.3 + ((i + 1) / spireLevels) * 52;
    const r0 = THREE.MathUtils.lerp(7.8, 3.0, i / spireLevels);
    const r1 = THREE.MathUtils.lerp(7.8, 3.0, (i + 1) / spireLevels);

    for (let k = 0; k < 4; k++) {
      const a0 = (k / 4) * Math.PI * 2 + Math.PI / 4;
      const a1 = ((k + 1) / 4) * Math.PI * 2 + Math.PI / 4;
      const p00 = new THREE.Vector3(Math.cos(a0) * r0, y0, Math.sin(a0) * r0);
      const p10 = new THREE.Vector3(Math.cos(a1) * r0, y0, Math.sin(a1) * r0);
      const p01 = new THREE.Vector3(Math.cos(a0) * r1, y1, Math.sin(a0) * r1);
      const p11 = new THREE.Vector3(Math.cos(a1) * r1, y1, Math.sin(a1) * r1);
      diagridPts.push([p01, p11], [p00, p11], [p10, p01]);
    }
  }
  const unitCyl = new THREE.CylinderGeometry(0.28, 0.28, 1, 5);
  const diagInst = new THREE.InstancedMesh(unitCyl, steelDiagridMat, diagridPts.length);
  const dummy = new THREE.Object3D();
  const up = new THREE.Vector3(0, 1, 0);
  const dir = new THREE.Vector3();
  diagridPts.forEach(([a, b], idx) => {
    dir.subVectors(b, a);
    const len = dir.length();
    dummy.position.addVectors(a, b).multiplyScalar(0.5);
    dummy.quaternion.setFromUnitVectors(up, dir.normalize());
    dummy.scale.set(1, len, 1);
    dummy.updateMatrix();
    diagInst.setMatrixAt(idx, dummy.matrix);
  });
  diagInst.instanceMatrix.needsUpdate = true;
  root.add(diagInst);

  // Rooftop aviation warning beacon
  const beaconMat = new THREE.MeshStandardMaterial({
    color: 0xff3b30,
    emissive: 0xff2211,
    emissiveIntensity: 0.35,
    roughness: 0.2,
  });
  const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.45, 8, 6), beaconMat);
  beacon.position.set(-1.5, 310.6, 4.0);
  beacon.userData.skipLines = true;
  root.add(beacon);

  root.userData.setNightMode = (isNight: boolean) => {
    bodyGlassMat.color.setHex(isNight ? 0x162436 : 0xdff1ff);
    bodyGlassMat.emissiveIntensity = isNight ? 1.18 : 0.0;
    shardFacetMat.color.setHex(isNight ? 0x1a2a3e : 0xe4f3ff);
    shardFacetMat.emissiveIntensity = isNight ? 1.12 : 0.0;
    backpackMat.color.setHex(isNight ? 0x182636 : 0xdceeff);
    backpackMat.emissiveIntensity = isNight ? 1.05 : 0.0;
    spireGlassMat.emissiveIntensity = isNight ? 1.35 : 0.0;
    spireGlassMat.opacity = isNight ? 0.72 : 0.62;
    steelDiagridMat.emissiveIntensity = isNight ? 1.1 : 0.0;
    beaconMat.emissiveIntensity = isNight ? 2.4 : 0.35;
  };

  return root;
}
