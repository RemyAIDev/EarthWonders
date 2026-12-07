import * as THREE from "three";
import { type SurfaceKit } from "../surfaces";
import { box } from "./_shared";

/**
 * Himeji Castle - White Heron Castle (Authentic Architectural Fidelity)
 * Reconstructed from Japanese castle architecture references and photography (Nishinomaru & Bizenmaru views):
 *
 * Authentic gable (hafu) rhythm across tiers and elevations:
 *
 * [South Facade (Front / Due-South View)] top to bottom:
 * - 5th tier (top watchtower): 1 refined central Nokikarahafu (curved bargeboard), flanked by 5 renji lattice windows
 * - 4th tier: 2 symmetric independent Chidori-hafu (paired triangular dormer gables)
 * - 3rd tier: 1 rare monumental central Hiyoku Chidori-hafu (conjoined twin-peak triangular gables)
 * - 2nd tier: 1 broad central Nokikarahafu above projecting pure-white vertical-slat degoshi windows and corner ishi-otoshi
 *
 * [West Facade (Side / Nishinomaru View)] top to bottom:
 * - 5th tier: Grand irimoya hip-and-gable triangular pediment crowned with twin golden Shachihoko at north/south ridge ends
 * - 4th tier: 1 sharp central Chidori-hafu
 * - 3rd tier: 1 large two-story-spanning central Chidori-hafu with white plaster pediment, dark timber beams, twin square windows, and carved white gegyo
 * - 2nd tier: Massive east/west O-irimoya-hafu slicing diagonally through the 3rd-tier roof
 *
 * [Left-Wing Small Keeps & Connecting Turrets]:
 * - Nishi-kotenshu (West Small Keep): 1 prominent south-facing Chidori-hafu on the 2nd tier; twin golden Shachihoko atop the 3rd tier
 * - Wataru-yagura galleries: central small Chidori-hafu and continuous defensive sama embrasures
 *
 * [White Heron Aesthetic Hallmarks]:
 * - Shira-meji sumimune: all 4 hip ridges and main ridges per tier coated in pure-white plaster mortar joints, with pure-white plastered eaves soffits
 * - Ogi-no-kobai high stone ramparts: ~15m granite walls curving from a gentle base to a near-vertical razor-sharp parabolic fan slope
 */

// ─────────────────────────────────────────────────────────────
// 1. Procedural materials and textures
// ─────────────────────────────────────────────────────────────

function makeWarmStoneTexture(): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d")!;

  ctx.fillStyle = "#5c5448";
  ctx.fillRect(0, 0, size, size);

  const colors = [
    "#948b7d", "#857c6f", "#a3998a", "#787063",
    "#9c9385", "#aba192", "#6e6659", "#827a6d", "#5c5447"
  ];

  const rows = 18;
  const rowH = size / rows;

  for (let r = 0; r < rows; r++) {
    const y = r * rowH;
    let x = (r % 2 === 0 ? 0 : -rowH * 0.45);

    while (x < size + 60) {
      const stoneW = 24 + ((r * 13 + x * 7) % 32);
      const col = colors[Math.abs(Math.floor(x * 5 + r * 17)) % colors.length];
      ctx.fillStyle = col;

      ctx.beginPath();
      ctx.roundRect(x + 2, y + 2, stoneW - 4, rowH - 4, 3);
      ctx.fill();

      // Dark stone mortar joints
      ctx.strokeStyle = "#322c24";
      ctx.lineWidth = 2.2;
      ctx.stroke();

      // Natural sunlit highlight along upper stone edges
      ctx.strokeStyle = "rgba(255, 255, 255, 0.16)";
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(x + 3, y + 3);
      ctx.lineTo(x + stoneW - 3, y + 3);
      ctx.stroke();

      x += stoneW;
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

function makePlasterTexture(): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d")!;

  // Ultra-fine pure-white slaked-lime plaster base
  ctx.fillStyle = "#fcfdfe";
  ctx.fillRect(0, 0, size, size);

  ctx.fillStyle = "rgba(203, 213, 225, 0.12)";
  for (let i = 0; i < 900; i++) {
    ctx.fillRect(Math.random() * size, Math.random() * size, 2, 2);
  }

  // Geometric defensive embrasures (sama)
  const samas = [
    { x: 90, y: 150, type: "circle" },
    { x: 250, y: 150, type: "triangle" },
    { x: 410, y: 150, type: "rect" },
    { x: 170, y: 350, type: "circle" },
    { x: 330, y: 350, type: "triangle" },
  ];

  ctx.fillStyle = "#181d24";
  ctx.strokeStyle = "#e2e8f0";
  ctx.lineWidth = 1.5;

  for (const s of samas) {
    if (s.type === "circle") {
      ctx.beginPath();
      ctx.arc(s.x, s.y, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else if (s.type === "triangle") {
      ctx.beginPath();
      ctx.moveTo(s.x, s.y - 8);
      ctx.lineTo(s.x - 7, s.y + 6);
      ctx.lineTo(s.x + 7, s.y + 6);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else {
      ctx.fillRect(s.x - 4, s.y - 7, 8, 14);
      ctx.strokeRect(s.x - 4, s.y - 7, 8, 14);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

function makeKawaraTexture(): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d")!;

  ctx.fillStyle = "#333842";
  ctx.fillRect(0, 0, size, size);

  const tiles = 20;
  const step = size / tiles;

  for (let i = 0; i < tiles; i++) {
    const x = i * step;
    const grad = ctx.createLinearGradient(x, 0, x + step, 0);
    grad.addColorStop(0.0, "#222730");
    grad.addColorStop(0.4, "#4b5362");
    grad.addColorStop(0.7, "#383f4d");
    grad.addColorStop(1.0, "#1e232b");

    ctx.fillStyle = grad;
    ctx.fillRect(x + 1, 0, step - 2, size);

    // Himeji Castle signature white plaster tile-joint mortar (shira-meji shikkui)
    ctx.fillStyle = "rgba(248, 250, 252, 0.42)";
    ctx.fillRect(x + step * 0.4, 0, 1.8, size);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

function makeDegoshiTexture(): THREE.CanvasTexture {
  const w = 256;
  const h = 256;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d")!;

  ctx.fillStyle = "#0d1117";
  ctx.fillRect(0, 0, w, h);

  // Pure-white slaked-lime vertical degoshi window mullions
  const bars = 16;
  const bw = w / bars;
  ctx.fillStyle = "#f8fafc";
  ctx.strokeStyle = "#cbd5e1";
  ctx.lineWidth = 1;

  for (let i = 0; i < bars; i++) {
    const x = i * bw + 2;
    ctx.fillRect(x, 6, bw - 5, h - 12);
    ctx.strokeRect(x, 6, bw - 5, h - 12);
  }

  const tex = new THREE.CanvasTexture(canvas);
  return tex;
}

// ─────────────────────────────────────────────────────────────
// 2. Parametric component builders (with white-mortared hip ridges and upturned eaves)
// ─────────────────────────────────────────────────────────────

/**
 * Builds a four-sided hipped eaves roof with 4 pure-white hip ridges (sumimune) and gentle upward sori curvature
 */
function createEavesRoof(
  width: number,
  depth: number,
  height: number,
  overhang: number,
  ridgeW: number,
  ridgeD: number,
  tileMat: THREE.Material,
  whiteTrimMat: THREE.Material
): THREE.Group {
  const g = new THREE.Group();

  const totalW = width + overhang * 2;
  const totalD = depth + overhang * 2;
  const hw = totalW / 2;
  const hd = totalD / 2;
  const hrw = ridgeW / 2;
  const hrd = ridgeD / 2;

  const pos: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  const segX = 10;
  const segZ = 10;

  for (let iz = 0; iz <= segZ; iz++) {
    const tz = iz / segZ;
    const factorZ = Math.abs(tz - 0.5) * 2;
    const signZ = tz >= 0.5 ? 1 : -1;

    for (let ix = 0; ix <= segX; ix++) {
      const tx = ix / segX;
      const factorX = Math.abs(tx - 0.5) * 2;
      const signX = tx >= 0.5 ? 1 : -1;

      const t = Math.max(factorX, factorZ);
      const curHalfW = THREE.MathUtils.lerp(hrw, hw, t);
      const curHalfD = THREE.MathUtils.lerp(hrd, hd, t);

      const px = signX * (factorX * curHalfW);
      const pz = signZ * (factorZ * curHalfD);

      // Natural concave sag curving upward at the four corners (Sori Curve)
      let py = height * (1 - Math.pow(t, 0.88));
      const cornerWeight = Math.pow(factorX * factorZ, 2.2);
      py += 0.55 * cornerWeight;

      pos.push(px, py, pz);
      uvs.push(tx * 4.0, tz * 4.0);
    }
  }

  for (let iz = 0; iz < segZ; iz++) {
    for (let ix = 0; ix < segX; ix++) {
      const a = iz * (segX + 1) + ix;
      const b = a + 1;
      const c = (iz + 1) * (segX + 1) + ix;
      const d = c + 1;
      indices.push(a, c, b);
      indices.push(b, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();

  const roofMesh = new THREE.Mesh(geo, tileMat);
  roofMesh.userData.isTile = true;
  roofMesh.userData.keepUv = true;
  g.add(roofMesh);

  // Perimeter pure-white shikkui plaster fascia boards (shira-shikkui so-nurigome)
  const trimBoxS = new THREE.Mesh(new THREE.BoxGeometry(totalW + 0.25, 0.32, 0.38), whiteTrimMat);
  trimBoxS.position.set(0, 0.08, hd);
  g.add(trimBoxS);

  const trimBoxN = new THREE.Mesh(new THREE.BoxGeometry(totalW + 0.25, 0.32, 0.38), whiteTrimMat);
  trimBoxN.position.set(0, 0.08, -hd);
  g.add(trimBoxN);

  const trimBoxE = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.32, totalD + 0.25), whiteTrimMat);
  trimBoxE.position.set(hw, 0.08, 0);
  g.add(trimBoxE);

  const trimBoxW = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.32, totalD + 0.25), whiteTrimMat);
  trimBoxW.position.set(-hw, 0.08, 0);
  g.add(trimBoxW);

  // Pure-white shikkui eaves soffit panel (pure-white heron-wing effect from below)
  const soffit = new THREE.Mesh(new THREE.PlaneGeometry(totalW * 0.96, totalD * 0.96), whiteTrimMat);
  soffit.rotation.x = Math.PI / 2;
  soffit.position.y = -0.05;
  g.add(soffit);

  // Pure-white main ridge (Omune)
  if (ridgeW > 0.4) {
    const ridgeCrest = new THREE.Mesh(new THREE.BoxGeometry(ridgeW + 0.4, 0.5, 0.55), whiteTrimMat);
    ridgeCrest.position.set(0, height + 0.18, 0);
    g.add(ridgeCrest);
  } else if (ridgeD > 0.4) {
    const ridgeCrest = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.5, ridgeD + 0.4), whiteTrimMat);
    ridgeCrest.position.set(0, height + 0.18, 0);
    g.add(ridgeCrest);
  }

  // Himeji Castle signature aesthetic: four pure-white hip ridges (Sumimune)
  const topCorners = [
    new THREE.Vector3(-hrw, height + 0.12, -hrd),
    new THREE.Vector3(hrw, height + 0.12, -hrd),
    new THREE.Vector3(hrw, height + 0.12, hrd),
    new THREE.Vector3(-hrw, height + 0.12, hrd),
  ];
  const botCorners = [
    new THREE.Vector3(-hw, 0.25, -hd),
    new THREE.Vector3(hw, 0.25, -hd),
    new THREE.Vector3(hw, 0.25, hd),
    new THREE.Vector3(-hw, 0.25, hd),
  ];

  for (let k = 0; k < 4; k++) {
    const p1 = topCorners[k];
    const p2 = botCorners[k];
    const mid = new THREE.Vector3().addVectors(p1, p2).multiplyScalar(0.5);
    mid.y -= 0.15;
    const len = p1.distanceTo(p2);

    const hipRidge = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.36, len), whiteTrimMat);
    hipRidge.position.copy(mid);
    hipRidge.lookAt(p2);
    g.add(hipRidge);
  }

  return g;
}

/**
 * Builds a standard triangular Chidori-hafu gable
 */
function createChidoriGable(
  width: number,
  depth: number,
  height: number,
  tileMat: THREE.Material,
  whiteTrimMat: THREE.Material,
  woodMat: THREE.Material
): THREE.Group {
  const g = new THREE.Group();
  const hw = width / 2;

  const slopeL = Math.sqrt(hw * hw + height * height) + 0.35;
  const angle = Math.atan2(height, hw);

  const sL = new THREE.Mesh(new THREE.BoxGeometry(slopeL, 0.3, depth), tileMat);
  sL.userData.isTile = true;
  sL.rotation.set(0, 0, angle);
  sL.position.set(-hw / 2, height / 2, depth / 2);
  g.add(sL);

  const sR = new THREE.Mesh(new THREE.BoxGeometry(slopeL, 0.3, depth), tileMat);
  sR.userData.isTile = true;
  sR.rotation.set(0, 0, -angle);
  sR.position.set(hw / 2, height / 2, depth / 2);
  g.add(sR);

  // White ridge line
  const ridge = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.38, depth + 0.1), whiteTrimMat);
  ridge.position.set(0, height + 0.1, depth / 2);
  g.add(ridge);

  // Pure-white outer bargeboard edges
  const trimL = new THREE.Mesh(new THREE.BoxGeometry(slopeL, 0.26, 0.24), whiteTrimMat);
  trimL.rotation.set(0, 0, angle);
  trimL.position.set(-hw / 2, height / 2, depth + 0.06);
  g.add(trimL);

  const trimR = new THREE.Mesh(new THREE.BoxGeometry(slopeL, 0.26, 0.24), whiteTrimMat);
  trimR.rotation.set(0, 0, -angle);
  trimR.position.set(hw / 2, height / 2, depth + 0.06);
  g.add(trimR);

  // Triangular white-plaster pediment backing
  const shape = new THREE.Shape();
  shape.moveTo(-hw + 0.1, 0);
  shape.lineTo(hw - 0.1, 0);
  shape.lineTo(0, height - 0.1);
  shape.closePath();
  const tympanum = new THREE.Mesh(new THREE.ShapeGeometry(shape), whiteTrimMat);
  tympanum.position.z = depth - 0.05;
  g.add(tympanum);

  // Dark timber tie-beams and king post inside the pediment
  const post = new THREE.Mesh(new THREE.BoxGeometry(0.25, height * 0.85, 0.1), woodMat);
  post.position.set(0, height * 0.45, depth);
  g.add(post);

  // Carved pendant ornament (Gegyo)
  const gegyo = new THREE.Mesh(new THREE.BoxGeometry(0.42, height * 0.58, 0.14), whiteTrimMat);
  gegyo.position.set(0, height * 0.52, depth + 0.12);
  g.add(gegyo);

  return g;
}

/**
 * Builds a Hiyoku Chidori-hafu (conjoined twin-peak triangular gables)
 * Himeji Castle's most recognizable twin-gable composition on the 3rd tier south facade
 */
function createHiyokuChidoriGable(
  totalWidth: number,
  depth: number,
  height: number,
  tileMat: THREE.Material,
  whiteTrimMat: THREE.Material,
  woodMat: THREE.Material
): THREE.Group {
  const g = new THREE.Group();

  const peakW = totalWidth * 0.52;
  const leftX = -totalWidth * 0.25;
  const rightX = totalWidth * 0.25;

  const leftGable = createChidoriGable(peakW, depth, height, tileMat, whiteTrimMat, woodMat);
  leftGable.position.set(leftX, 0, 0);
  g.add(leftGable);

  const rightGable = createChidoriGable(peakW, depth, height, tileMat, whiteTrimMat, woodMat);
  rightGable.position.set(rightX, 0, 0);
  g.add(rightGable);

  // Pure-white shikkui transition plate in the valley joining the twin peaks
  const valley = new THREE.Mesh(new THREE.BoxGeometry(0.5, height * 0.6, depth), whiteTrimMat);
  valley.position.set(0, height * 0.3, depth / 2);
  g.add(valley);

  return g;
}

/**
 * Builds an undulating curved Kara-hafu gable
 */
function createKaraGable(
  width: number,
  depth: number,
  rise: number,
  tileMat: THREE.Material,
  whiteTrimMat: THREE.Material,
  woodMat: THREE.Material
): THREE.Group {
  const g = new THREE.Group();
  const hw = width / 2;

  const shape = new THREE.Shape();
  const segs = 28;
  shape.moveTo(-hw, 0);
  for (let i = 0; i <= segs; i++) {
    const x = -hw + (i / segs) * width;
    const nx = x / hw;
    const y = rise * Math.pow(Math.cos(nx * (Math.PI / 2)), 1.32);
    shape.lineTo(x, Math.max(0, y));
  }
  shape.lineTo(hw, 0);
  shape.closePath();

  const roof = new THREE.Mesh(
    new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: true, bevelThickness: 0.12, bevelSize: 0.12 }),
    tileMat
  );
  roof.userData.isTile = true;
  g.add(roof);

  // Front pure-white shikkui trim molding
  const frontTrim = new THREE.Mesh(new THREE.ShapeGeometry(shape), whiteTrimMat);
  frontTrim.position.z = depth + 0.14;
  g.add(frontTrim);

  // Pure-white pediment backing
  const backFill = new THREE.Mesh(new THREE.ShapeGeometry(shape), whiteTrimMat);
  backFill.position.z = depth - 0.02;
  g.add(backFill);

  // Pendant gegyo ornament
  const pendant = new THREE.Mesh(new THREE.BoxGeometry(0.36, rise * 0.65, 0.16), woodMat);
  pendant.position.set(0, rise * 0.4, depth + 0.16);
  g.add(pendant);

  return g;
}

/**
 * Builds a pair of golden Shachihoko roof ornaments
 */
function createShachihoko(scale = 1.0, mat: THREE.Material): THREE.Group {
  const g = new THREE.Group();

  const pts = [
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0, 0.45 * scale, 0.35 * scale),
    new THREE.Vector3(0, 1.15 * scale, 0.45 * scale),
    new THREE.Vector3(0, 1.7 * scale, 0.18 * scale),
    new THREE.Vector3(0, 2.05 * scale, -0.22 * scale),
  ];
  const body = new THREE.Mesh(
    new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 16, 0.28 * scale, 8, false),
    mat
  );
  g.add(body);

  const head = new THREE.Mesh(new THREE.BoxGeometry(0.52 * scale, 0.45 * scale, 0.6 * scale), mat);
  head.position.set(0, 0.25 * scale, -0.22 * scale);
  g.add(head);

  // Upturned scalloped dorsal fin
  const fin = new THREE.Mesh(new THREE.BoxGeometry(0.09 * scale, 0.75 * scale, 0.5 * scale), mat);
  fin.rotation.x = 0.4;
  fin.position.set(0, 2.1 * scale, -0.3 * scale);
  g.add(fin);

  return g;
}

/**
 * Builds a Japanese Black Pine
 */
function createJapanesePine(height: number): THREE.Group {
  const g = new THREE.Group();
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x3d3126, roughness: 0.95 });
  const needleMat = new THREE.MeshStandardMaterial({ color: 0x1d331f, roughness: 0.88 });

  // Gnarled curved trunk
  const trunkCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0.4, height * 0.35, 0.2),
    new THREE.Vector3(-0.3, height * 0.7, -0.1),
    new THREE.Vector3(0.2, height, 0.1),
  ]);
  const trunk = new THREE.Mesh(new THREE.TubeGeometry(trunkCurve, 12, 0.42, 7, false), trunkMat);
  g.add(trunk);

  // Tiered cloud-pruned needle pads
  const clouds = [
    { x: 0.8, y: height * 0.55, z: 0.5, r: 2.2 },
    { x: -0.9, y: height * 0.72, z: -0.4, r: 2.0 },
    { x: 0.5, y: height * 0.9, z: -0.3, r: 2.4 },
    { x: -0.2, y: height * 1.05, z: 0.2, r: 2.6 },
  ];

  for (const c of clouds) {
    const pad = new THREE.Mesh(new THREE.CylinderGeometry(c.r * 0.7, c.r, 0.7, 8), needleMat);
    pad.position.set(c.x, c.y, c.z);
    g.add(pad);
  }

  return g;
}

// ─────────────────────────────────────────────────────────────
// 3. Himeji Castle core complex assembly
// ─────────────────────────────────────────────────────────────

export function createHimeji(_kit: SurfaceKit): THREE.Group {
  const root = new THREE.Group();
  root.name = "himeji";

  // Material library
  const stoneTex = makeWarmStoneTexture();
  const stoneMatDay = new THREE.MeshStandardMaterial({
    color: 0xbfb6a6,
    map: stoneTex,
    roughness: 0.92,
    metalness: 0.02,
  });
  const stoneMatNight = new THREE.MeshStandardMaterial({
    color: 0x5a5347,
    map: stoneTex,
    roughness: 0.9,
    metalness: 0.05,
    emissive: 0x27241e,
    emissiveIntensity: 0.08,
  });

  const plasterTex = makePlasterTexture();
  const plasterMatDay = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: plasterTex,
    roughness: 0.88,
  });
  const plasterMatNight = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    map: plasterTex,
    roughness: 0.82,
    emissive: 0x3b4859,
    emissiveIntensity: 0.16,
  });

  const tileTex = makeKawaraTexture();
  const tileMatDay = new THREE.MeshStandardMaterial({
    color: 0x3d4452,
    map: tileTex,
    roughness: 0.72,
    metalness: 0.08,
  });
  const tileMatNight = new THREE.MeshStandardMaterial({
    color: 0x1e2430,
    map: tileTex,
    roughness: 0.7,
    metalness: 0.08,
    emissive: 0x0f172a,
    emissiveIntensity: 0.04,
  });

  const whiteTrimMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.85,
  });

  const woodMat = new THREE.MeshStandardMaterial({
    color: 0x1f1812,
    roughness: 0.88,
  });

  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xebb844,
    metalness: 0.88,
    roughness: 0.22,
    emissive: 0x925612,
    emissiveIntensity: 0.22,
  });

  const degoshiTex = makeDegoshiTexture();
  const windowMatDay = new THREE.MeshStandardMaterial({
    map: degoshiTex,
    roughness: 0.75,
  });
  const windowMatNight = new THREE.MeshStandardMaterial({
    map: degoshiTex,
    emissive: 0xf59e0b,
    emissiveIntensity: 0.65,
  });

  const swappablePlaster: THREE.Mesh[] = [];
  const swappableStone: THREE.Mesh[] = [];
  const swappableTile: THREE.Mesh[] = [];
  const swappableWindow: THREE.Mesh[] = [];

  function regP(m: THREE.Mesh) { swappablePlaster.push(m); return m; }
  function regS(m: THREE.Mesh) { swappableStone.push(m); return m; }
  function regW(m: THREE.Mesh) { m.userData.keepUv = true; swappableWindow.push(m); return m; }

  function collectTiles(obj: THREE.Object3D) {
    obj.traverse((c) => {
      if ((c as THREE.Mesh).isMesh && c.userData.isTile) {
        swappableTile.push(c as THREE.Mesh);
      }
    });
  }

  // ═════════════════════════════════════════════════════════════
  // A. Soaring curved Ogi-no-kobai Ishigaki ramparts and forecourt terraces
  // Matches authentic linked-keep compound plan (modelHeading = 180 deg: +X=East, -X=West, +Z=South, -Z=North):
  // - SE corner (+X, +Z): Daitenshu (Great Keep)
  // - SW corner (-X, +Z): Nishi-kotenshu (West Small Keep)
  // - NW corner (-X, -Z): Inui-kotenshu (Northwest Small Keep, largest of the three small keeps)
  // - NE corner (+X, -Z): Higashi-kotenshu (East Small Keep, directly north of the Great Keep)
  // - Four connecting galleries (I, Ro, Ha, Ni-no-Wataruyagura) enclosing a square courtyard plus the Daidokoro-yagura kitchen turret
  // ═════════════════════════════════════════════════════════════
  const ishigakiGroup = new THREE.Group();
  const tiers = 8;
  const tierH = 15.0 / tiers;

  // Helper: builds a parabolically curved ogi-no-kobai stone rampart plinth
  let bastionIdx = 0;
  const addCurvedBastion = (cx: number, cz: number, topW: number, topD: number, flareMax: number) => {
    const yEps = (bastionIdx++) * 0.02;
    for (let i = 0; i < tiers; i++) {
      const t = i / (tiers - 1);
      const flare = Math.pow(1 - t, 1.8) * flareMax;
      const layer = regS(box(ishigakiGroup, stoneMatDay, topW + flare * 2, tierH + 0.14, topD + flare * 2, cx, i * tierH + yEps, cz));
      layer.userData.skipLines = (i < tiers - 1);
    }
  };

  // 1. Great Keep main rampart plinth (SE corner x = +10, z = +10)
  addCurvedBastion(10, 10, 27.5, 22.5, 5.4);
  // 2. West Small Keep & Ni-no-Wataruyagura south-wing rampart (SW corner x = -19, z = +11 & south gallery)
  addCurvedBastion(-19, 11, 14.5, 13.5, 4.2);
  addCurvedBastion(-7.5, 10.5, 14.0, 9.0, 3.6);
  // 3. Northwest Small Keep & Ha-no-Wataruyagura west-wing rampart (NW corner x = -21, z = -12 & west gallery)
  addCurvedBastion(-21, -12, 16.5, 15.0, 4.6);
  addCurvedBastion(-19.5, -0.5, 10.0, 15.0, 3.8);
  // 4. East Small Keep & I/Ro-no-Wataruyagura north/east rampart (NE corner x = +15.5, z = -15.5 & north/east galleries)
  addCurvedBastion(15.5, -15.5, 14.5, 13.0, 4.2);
  addCurvedBastion(-2.5, -15.5, 28.0, 10.5, 3.8);
  addCurvedBastion(16.0, -4.5, 10.0, 15.0, 3.8);
  // 5. Enclosed inner courtyard solid podium (fills courtyard ground to y = 15.0m with stone paving)
  regS(box(ishigakiGroup, stoneMatDay, 28, 14.94, 24, -1, 0, -2));

  // 6. Front Bizenmaru & Mizunomon stepped stone rampart terraces (staggered south/SW retaining walls & parapets)
  regS(box(ishigakiGroup, stoneMatDay, 42, 7.2, 13, 2, 0, 25));
  regS(box(ishigakiGroup, stoneMatDay, 24, 10.2, 11, -12, 0, 20));
  regP(box(ishigakiGroup, plasterMatDay, 16, 2.5, 0.9, -12, 10.2, 24.5));
  const gateRoof = new THREE.Mesh(new THREE.BoxGeometry(17, 0.45, 1.5), tileMatDay);
  gateRoof.position.set(-12, 13.0, 24.5);
  gateRoof.userData.isTile = true;
  ishigakiGroup.add(gateRoof);

  // Lush Japanese black pine groves surrounding the ramparts
  const pineCoords = [
    [-28, 0, 24], [-18, 0, 31], [-2, 0, 33], [16, 0, 31], [28, 0, 22], [-30, 0, -4],
  ];
  for (const [px, py, pz] of pineCoords) {
    const pine = createJapanesePine(6.8 + ((Math.abs(px * 7 + pz * 3) % 20) / 10));
    pine.position.set(px, py, pz);
    ishigakiGroup.add(pine);
  }

  root.add(ishigakiGroup);

  // ═════════════════════════════════════════════════════════════
  // B. Daitenshu (Great Keep, SE corner x = +10, z = +10)
  // ═════════════════════════════════════════════════════════════
  const daitenshu = new THREE.Group();
  daitenshu.position.set(10, 15.0, 10);

  // -- Tier 1 (y = 0 ~ 6.0m): white plaster base walls and corner ishi-otoshi stone-drop chutes --
  const t1W = 22.0;
  const t1D = 18.0;
  const t1H = 6.0;
  regP(box(daitenshu, plasterMatDay, t1W, t1H, t1D, 0, 0, 0));

  for (const cx of [-t1W / 2 + 0.5, t1W / 2 - 0.5]) {
    for (const cz of [-t1D / 2 + 0.5, t1D / 2 - 0.5]) {
      const chute = regP(box(daitenshu, plasterMatDay, 2.5, 2.8, 2.5, cx, 0.1, cz));
      chute.rotation.y = Math.PI / 4;
    }
  }

  const roof1 = createEavesRoof(t1W, t1D, 2.5, 2.0, t1W * 0.45, t1D * 0.1, tileMatDay, whiteTrimMat);
  roof1.position.y = t1H;
  daitenshu.add(roof1);

  // -- Tier 2 (y = 6.0 ~ 11.5m): south Nokikarahafu & degoshi windows; west O-irimoya-hafu --
  const t2W = 18.4;
  const t2D = 15.2;
  const t2H = 5.5;
  const t2Y = 6.0;
  regP(box(daitenshu, plasterMatDay, t2W, t2H, t2D, 0, t2Y, 0));

  const kara2S = createKaraGable(6.2, 2.4, 2.1, tileMatDay, whiteTrimMat, woodMat);
  kara2S.position.set(0, t2Y + 1.8, t2D / 2 + 0.2);
  daitenshu.add(kara2S);

  regW(box(daitenshu, windowMatDay, 4.8, 2.2, 0.5, 0, t2Y + 1.2, t2D / 2 + 0.38));

  const grandIrimoyaW = createChidoriGable(11.2, 3.2, 4.4, tileMatDay, whiteTrimMat, woodMat);
  grandIrimoyaW.rotation.y = -Math.PI / 2;
  grandIrimoyaW.position.set(-t2W / 2 - 0.2, t2Y + 1.2, 0);
  daitenshu.add(grandIrimoyaW);

  const roof2 = createEavesRoof(t2W, t2D, 2.3, 1.8, t2W * 0.42, t2D * 0.1, tileMatDay, whiteTrimMat);
  roof2.position.y = t2Y + t2H;
  daitenshu.add(roof2);

  // -- Tier 3 (y = 11.5 ~ 17.0m): south Hiyoku Chidori-hafu; west large Chidori-hafu --
  const t3W = 15.2;
  const t3D = 12.8;
  const t3H = 5.5;
  const t3Y = t2Y + t2H;
  regP(box(daitenshu, plasterMatDay, t3W, t3H, t3D, 0, t3Y, 0));

  const hiyoku3S = createHiyokuChidoriGable(9.6, 2.6, 3.0, tileMatDay, whiteTrimMat, woodMat);
  hiyoku3S.position.set(0, t3Y + 1.5, t3D / 2 + 0.2);
  daitenshu.add(hiyoku3S);

  const grandChidoriW = createChidoriGable(8.8, 3.0, 3.8, tileMatDay, whiteTrimMat, woodMat);
  grandChidoriW.rotation.y = -Math.PI / 2;
  grandChidoriW.position.set(-t3W / 2 - 0.2, t3Y + 1.3, 0);
  daitenshu.add(grandChidoriW);

  for (const sz of [-1.3, 1.3]) {
    regW(box(daitenshu, windowMatDay, 0.25, 1.5, 1.3, -t3W / 2 - 0.12, t3Y + 2.2, sz));
  }

  const roof3 = createEavesRoof(t3W, t3D, 2.2, 1.6, t3W * 0.38, t3D * 0.1, tileMatDay, whiteTrimMat);
  roof3.position.y = t3Y + t3H;
  daitenshu.add(roof3);

  // -- Tier 4 (y = 17.0 ~ 22.2m): south paired Chidori-hafu; west single Chidori-hafu --
  const t4W = 12.6;
  const t4D = 10.4;
  const t4H = 5.2;
  const t4Y = t3Y + t3H;
  regP(box(daitenshu, plasterMatDay, t4W, t4H, t4D, 0, t4Y, 0));

  const chidori4S_Left = createChidoriGable(4.2, 2.2, 2.4, tileMatDay, whiteTrimMat, woodMat);
  chidori4S_Left.position.set(-2.8, t4Y + 1.3, t4D / 2 + 0.15);
  daitenshu.add(chidori4S_Left);

  const chidori4S_Right = createChidoriGable(4.2, 2.2, 2.4, tileMatDay, whiteTrimMat, woodMat);
  chidori4S_Right.position.set(2.8, t4Y + 1.3, t4D / 2 + 0.15);
  daitenshu.add(chidori4S_Right);

  const chidori4W = createChidoriGable(4.8, 2.3, 2.6, tileMatDay, whiteTrimMat, woodMat);
  chidori4W.rotation.y = -Math.PI / 2;
  chidori4W.position.set(-t4W / 2 - 0.15, t4Y + 1.3, 0);
  daitenshu.add(chidori4W);

  for (const sz of [-1.8, 1.8]) {
    regW(box(daitenshu, windowMatDay, 0.2, 1.4, 1.1, -t4W / 2 - 0.08, t4Y + 1.6, sz));
  }

  const roof4 = createEavesRoof(t4W, t4D, 2.2, 1.5, t4W * 0.35, t4D * 0.08, tileMatDay, whiteTrimMat);
  roof4.position.y = t4Y + t4H;
  daitenshu.add(roof4);

  // -- Tier 5 (top watchtower, y = 22.2 ~ 30.0m): south Nokikarahafu; east/west irimoya pediments & golden Shachihoko --
  const t5W = 9.6;
  const t5D = 7.8;
  const t5H = 4.6;
  const t5Y = t4Y + t4H;
  regP(box(daitenshu, plasterMatDay, t5W, t5H, t5D, 0, t5Y, 0));

  const kara5S = createKaraGable(3.8, 1.8, 1.4, tileMatDay, whiteTrimMat, woodMat);
  kara5S.position.set(0, t5Y + 1.7, t5D / 2 + 0.15);
  daitenshu.add(kara5S);

  for (let i = 0; i < 5; i++) {
    const sx = -3.2 + i * 1.6;
    regW(box(daitenshu, windowMatDay, 1.1, 1.7, 0.2, sx, t5Y + 1.4, t5D / 2 + 0.08));
  }
  for (const sz of [-2.4, 0, 2.4]) {
    regW(box(daitenshu, windowMatDay, 0.2, 1.7, 1.2, -t5W / 2 - 0.08, t5Y + 1.4, sz));
  }

  const roof5 = createEavesRoof(t5W, t5D, 3.4, 2.0, t5W * 0.68, 0.2, tileMatDay, whiteTrimMat);
  roof5.position.y = t5Y + t5H;
  daitenshu.add(roof5);

  const topGableW = createChidoriGable(t5D * 0.85, 0.8, 2.4, tileMatDay, whiteTrimMat, woodMat);
  topGableW.rotation.y = -Math.PI / 2;
  topGableW.position.set(-t5W / 2 + 0.1, t5Y + t5H + 0.35, 0);
  daitenshu.add(topGableW);

  const topGableE = createChidoriGable(t5D * 0.85, 0.8, 2.4, tileMatDay, whiteTrimMat, woodMat);
  topGableE.rotation.y = Math.PI / 2;
  topGableE.position.set(t5W / 2 - 0.1, t5Y + t5H + 0.35, 0);
  daitenshu.add(topGableE);

  const ridgeHalfLen = (t5W * 0.68) / 2 - 0.2;
  const shachiWest = createShachihoko(0.98, goldMat);
  shachiWest.position.set(-ridgeHalfLen, t5Y + t5H + 3.5, 0);
  shachiWest.rotation.y = Math.PI / 2;
  daitenshu.add(shachiWest);

  const shachiEast = createShachihoko(0.98, goldMat);
  shachiEast.position.set(ridgeHalfLen, t5Y + t5H + 3.5, 0);
  shachiEast.rotation.y = -Math.PI / 2;
  daitenshu.add(shachiEast);

  root.add(daitenshu);

  // ═════════════════════════════════════════════════════════════
  // C. Three Small Keeps (Nishi, Inui, Higashi) + Four Connecting Galleries (I, Ro, Ha, Ni) + Daidokoro-yagura
  // Reconstructs Himeji Castle's unique closed-loop linked-keep complex (Renritsu-shiki Tenshugun)
  // ═════════════════════════════════════════════════════════════
  const linkedComplex = new THREE.Group();

  // Helper: builds a 3-tier small keep (supports E-W or N-S ridge, directional gables, and golden Shachihoko)
  const createSmallKeep = (opts: {
    x: number;
    z: number;
    w1: number;
    d1: number;
    h1: number;
    h2: number;
    h3: number;
    ridgeAlongZ?: boolean;
    gableSouth?: boolean;
    gableWest?: boolean;
    gableNorth?: boolean;
    gableEast?: boolean;
    karaWest?: boolean;
  }) => {
    const keep = new THREE.Group();
    keep.position.set(opts.x, 15.0, opts.z);

    // Tier 1
    regP(box(keep, plasterMatDay, opts.w1, opts.h1, opts.d1, 0, 0, 0));
    const r1 = createEavesRoof(opts.w1, opts.d1, 1.85, 1.45, opts.w1 * 0.38, opts.d1 * 0.1, tileMatDay, whiteTrimMat);
    r1.position.y = opts.h1;
    keep.add(r1);

    // Tier 2
    const w2 = opts.w1 * 0.79;
    const d2 = opts.d1 * 0.79;
    regP(box(keep, plasterMatDay, w2, opts.h2, d2, 0, opts.h1, 0));
    if (opts.gableSouth) {
      const gS = createChidoriGable(w2 * 0.48, 1.8, 1.9, tileMatDay, whiteTrimMat, woodMat);
      gS.position.set(0, opts.h1 + opts.h2 * 0.32, d2 / 2 + 0.08);
      keep.add(gS);
    }
    if (opts.gableWest) {
      const gW = createChidoriGable(d2 * 0.52, 1.8, 2.0, tileMatDay, whiteTrimMat, woodMat);
      gW.rotation.y = -Math.PI / 2;
      gW.position.set(-w2 / 2 - 0.08, opts.h1 + opts.h2 * 0.32, 0);
      keep.add(gW);
    }
    if (opts.karaWest) {
      const kW = createKaraGable(d2 * 0.48, 1.6, 1.35, tileMatDay, whiteTrimMat, woodMat);
      kW.rotation.y = -Math.PI / 2;
      kW.position.set(-w2 / 2 - 0.1, opts.h1 + opts.h2 * 0.25, 0);
      keep.add(kW);
    }
    if (opts.gableNorth) {
      const gN = createChidoriGable(w2 * 0.48, 1.8, 1.9, tileMatDay, whiteTrimMat, woodMat);
      gN.rotation.y = Math.PI;
      gN.position.set(0, opts.h1 + opts.h2 * 0.32, -d2 / 2 - 0.08);
      keep.add(gN);
    }
    if (opts.gableEast) {
      const gE = createChidoriGable(d2 * 0.48, 1.8, 1.9, tileMatDay, whiteTrimMat, woodMat);
      gE.rotation.y = Math.PI / 2;
      gE.position.set(w2 / 2 + 0.08, opts.h1 + opts.h2 * 0.32, 0);
      keep.add(gE);
    }
    const r2 = createEavesRoof(w2, d2, 1.75, 1.35, w2 * 0.36, d2 * 0.1, tileMatDay, whiteTrimMat);
    r2.position.y = opts.h1 + opts.h2;
    keep.add(r2);

    // Tier 3 top watchtower and ridge golden Shachihoko
    const w3 = opts.w1 * 0.60;
    const d3 = opts.d1 * 0.60;
    const y3 = opts.h1 + opts.h2;
    regP(box(keep, plasterMatDay, w3, opts.h3, d3, 0, y3, 0));
    // Top-tier cusped kato-mado / renji lattice windows
    for (const sx of [-w3 * 0.26, 0, w3 * 0.26]) {
      regW(box(keep, windowMatDay, 0.9, 1.3, 0.18, sx, y3 + opts.h3 * 0.38, d3 / 2 + 0.06));
      regW(box(keep, windowMatDay, 0.9, 1.3, 0.18, sx, y3 + opts.h3 * 0.38, -d3 / 2 - 0.06));
    }
    for (const sz of [-d3 * 0.24, d3 * 0.24]) {
      regW(box(keep, windowMatDay, 0.18, 1.3, 0.9, -w3 / 2 - 0.06, y3 + opts.h3 * 0.38, sz));
      regW(box(keep, windowMatDay, 0.18, 1.3, 0.9, w3 / 2 + 0.06, y3 + opts.h3 * 0.38, sz));
    }

    const r3H = 2.05;
    const ridgeW = opts.ridgeAlongZ ? 0.15 : w3 * 0.62;
    const ridgeD = opts.ridgeAlongZ ? d3 * 0.62 : 0.15;
    const r3 = createEavesRoof(w3, d3, r3H, 1.4, ridgeW, ridgeD, tileMatDay, whiteTrimMat);
    r3.position.y = y3 + opts.h3;
    keep.add(r3);

    const shachiY = y3 + opts.h3 + r3H + 0.15;
    if (opts.ridgeAlongZ) {
      const half = ridgeD / 2 - 0.15;
      const sN = createShachihoko(0.56, goldMat);
      sN.position.set(0, shachiY, -half);
      keep.add(sN);
      const sS = createShachihoko(0.56, goldMat);
      sS.position.set(0, shachiY, half);
      sS.rotation.y = Math.PI;
      keep.add(sS);
    } else {
      const half = ridgeW / 2 - 0.15;
      const sW = createShachihoko(0.56, goldMat);
      sW.position.set(-half, shachiY, 0);
      sW.rotation.y = Math.PI / 2;
      keep.add(sW);
      const sE = createShachihoko(0.56, goldMat);
      sE.position.set(half, shachiY, 0);
      sE.rotation.y = -Math.PI / 2;
      keep.add(sE);
    }

    linkedComplex.add(keep);
  };

  // Helper: builds a 2-tier enclosed defensive Wataru-yagura gallery (E-W or N-S orientation)
  const addWatariCorridor = (opts: {
    x: number;
    z: number;
    w: number;
    d: number;
    h: number;
    alongZ?: boolean;
    gableDir?: "S" | "W" | "N" | "E";
  }) => {
    regP(box(linkedComplex, plasterMatDay, opts.w, opts.h, opts.d, opts.x, 15.0, opts.z));

    // Defensive renji lattice windows
    if (opts.alongZ) {
      const count = Math.max(2, Math.floor(opts.d / 3.2));
      for (let i = 0; i < count; i++) {
        const wz = opts.z - opts.d / 2 + 1.8 + (i / Math.max(1, count - 1)) * (opts.d - 3.6);
        regW(box(linkedComplex, windowMatDay, 0.2, 1.35, 1.2, opts.x - opts.w / 2 - 0.06, 15.0 + opts.h * 0.52, wz));
        regW(box(linkedComplex, windowMatDay, 0.2, 1.35, 1.2, opts.x + opts.w / 2 + 0.06, 15.0 + opts.h * 0.52, wz));
      }
    } else {
      const count = Math.max(2, Math.floor(opts.w / 3.2));
      for (let i = 0; i < count; i++) {
        const wx = opts.x - opts.w / 2 + 1.8 + (i / Math.max(1, count - 1)) * (opts.w - 3.6);
        regW(box(linkedComplex, windowMatDay, 1.2, 1.35, 0.2, wx, 15.0 + opts.h * 0.52, opts.z + opts.d / 2 + 0.06));
        regW(box(linkedComplex, windowMatDay, 1.2, 1.35, 0.2, wx, 15.0 + opts.h * 0.52, opts.z - opts.d / 2 - 0.06));
      }
    }

    const rW = opts.alongZ ? 0.1 : opts.w * 0.85;
    const rD = opts.alongZ ? opts.d * 0.85 : 0.1;
    const roof = createEavesRoof(opts.w, opts.d, 1.9, 1.25, rW, rD, tileMatDay, whiteTrimMat);
    roof.position.set(opts.x, 15.0 + opts.h, opts.z);
    linkedComplex.add(roof);

    if (opts.gableDir) {
      const g = createChidoriGable(3.6, 1.8, 1.65, tileMatDay, whiteTrimMat, woodMat);
      if (opts.gableDir === "S") {
        g.position.set(opts.x, 15.0 + opts.h, opts.z + opts.d / 2 - 0.3);
      } else if (opts.gableDir === "W") {
        g.rotation.y = -Math.PI / 2;
        g.position.set(opts.x - opts.w / 2 + 0.3, 15.0 + opts.h, opts.z);
      } else if (opts.gableDir === "N") {
        g.rotation.y = Math.PI;
        g.position.set(opts.x, 15.0 + opts.h, opts.z - opts.d / 2 + 0.3);
      } else {
        g.rotation.y = Math.PI / 2;
        g.position.set(opts.x + opts.w / 2 - 0.3, 15.0 + opts.h, opts.z);
      }
      linkedComplex.add(g);
    }
  };

  // 1. Nishi-kotenshu (West Small Keep, SW corner x = -19, z = +11, directly west of Great Keep)
  createSmallKeep({
    x: -19,
    z: 11,
    w1: 11.4,
    d1: 10.2,
    h1: 4.5,
    h2: 4.0,
    h3: 3.4,
    ridgeAlongZ: false,
    gableSouth: true,
    karaWest: true,
  });

  // 2. Inui-kotenshu (Northwest Small Keep, NW corner x = -21, z = -12, tallest of the three small keeps)
  createSmallKeep({
    x: -21,
    z: -12,
    w1: 13.4,
    d1: 11.8,
    h1: 5.2,
    h2: 4.6,
    h3: 4.0,
    ridgeAlongZ: false,
    gableSouth: true,
    gableWest: true,
    gableNorth: true,
  });

  // 3. Higashi-kotenshu (East Small Keep, NE corner x = +15.5, z = -15.5, directly north of Great Keep)
  createSmallKeep({
    x: 15.5,
    z: -15.5,
    w1: 11.2,
    d1: 9.8,
    h1: 4.6,
    h2: 4.1,
    h3: 3.5,
    ridgeAlongZ: true,
    gableNorth: true,
    gableEast: true,
  });

  // 4. Ni-no-Wataruyagura (south gallery: links Nishi-kotenshu <-> Daitenshu)
  addWatariCorridor({ x: -7.5, z: 10.5, w: 13.0, d: 5.6, h: 5.4, alongZ: false, gableDir: "S" });
  // 5. Ha-no-Wataruyagura (west gallery: links Nishi-kotenshu <-> Inui-kotenshu)
  addWatariCorridor({ x: -19.5, z: -0.5, w: 5.8, d: 14.0, h: 5.8, alongZ: true, gableDir: "W" });
  // 6. Ro-no-Wataruyagura (north grand gallery: links Inui-kotenshu <-> Higashi-kotenshu)
  addWatariCorridor({ x: -2.5, z: -15.5, w: 27.5, d: 6.2, h: 6.0, alongZ: false, gableDir: "N" });
  // 7. I-no-Wataruyagura (east gallery: links Daitenshu <-> Higashi-kotenshu)
  addWatariCorridor({ x: 16.0, z: -4.5, w: 5.8, d: 14.5, h: 5.6, alongZ: true, gableDir: "E" });
  // 8. Daidokoro-yagura (kitchen turret tucked into the inner NW corner of Ro and Ha galleries)
  addWatariCorridor({ x: -10.5, z: -7.0, w: 7.4, d: 10.5, h: 4.8, alongZ: true });

  root.add(linkedComplex);

  // ═════════════════════════════════════════════════════════════
  // D. White Heron ambient brightness boost and nighttime floodlighting system
  // ═════════════════════════════════════════════════════════════
  // Daytime diffuse ambient fill light
  const sunBounceLight = new THREE.HemisphereLight(0xfffdfa, 0x8d8476, 0.65);
  root.add(sunBounceLight);

  const spotSW = new THREE.PointLight(0xe0f2fe, 0, 95, 1.8);
  spotSW.position.set(-15, 8, 25);
  root.add(spotSW);

  const spotSE = new THREE.PointLight(0xfef08a, 0, 90, 1.8);
  spotSE.position.set(22, 8, 20);
  root.add(spotSE);

  const spotTop = new THREE.PointLight(0xfef08a, 0, 55, 1.5);
  spotTop.position.set(6, 52, 1);
  root.add(spotTop);

  // Inspection mode and nighttime window-glow handler
  root.userData.hasInspection = true;
  root.userData.setNightMode = (night: boolean) => {
    for (const m of swappablePlaster) m.material = night ? plasterMatNight : plasterMatDay;
    for (const m of swappableStone) m.material = night ? stoneMatNight : stoneMatDay;
    for (const m of swappableTile) m.material = night ? tileMatNight : tileMatDay;
    for (const m of swappableWindow) m.material = night ? windowMatNight : windowMatDay;

    sunBounceLight.intensity = night ? 0.12 : 0.65;
    spotSW.intensity = night ? 140 : 0;
    spotSE.intensity = night ? 120 : 0;
    spotTop.intensity = night ? 90 : 0;
  };

  collectTiles(root);
  return root;
}
