import * as THREE from "three";
import { mapped, type SurfaceKit } from "../surfaces";
import { box, cyl } from "./_shared";

/**
 * Procedurally generate weathered Khmer sandstone masonry and bas-relief texture (warm gray-brown sandstone + horizontal courses + tropical moss mottling)
 */
function makeKhmerCarvedStoneMaps(): { map: THREE.CanvasTexture; bumpMap: THREE.CanvasTexture } {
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

  ctx.fillStyle = "#6b675a";
  ctx.fillRect(0, 0, w, h);
  btx.fillStyle = "#808080";
  btx.fillRect(0, 0, w, h);

  // 1. Rough dry-laid sandstone courses (color + bump depth drawn together)
  const rows = 20;
  const rowH = h / rows;
  for (let r = 0; r < rows; r++) {
    const y = r * rowH;
    const cols = 7 + (r % 2);
    const colW = w / cols;
    const off = (r % 2) * (colW * 0.45);
    for (let col = -1; col <= cols; col++) {
      const seed = (r * 19 + col * 31 + 120) % 23;
      const tone = 112 + (seed - 11) * 2.8;
      ctx.fillStyle = `rgb(${Math.round(tone)}, ${Math.round(tone - 4)}, ${Math.round(tone - 14)})`;
      ctx.fillRect(col * colW + off, y, colW - 2, rowH - 2);

      const bv = 122 + (seed - 11) * 3;
      btx.fillStyle = `rgb(${bv},${bv},${bv})`;
      btx.fillRect(col * colW + off, y, colW - 2, rowH - 2);
    }
    ctx.fillStyle = "rgba(24, 24, 18, 0.62)";
    ctx.fillRect(0, y, w, 3);
    btx.fillStyle = "#222222";
    btx.fillRect(0, y, w, 3);
  }

  // 2. Classic multi-tier Khmer carved molding bands: lotus-petal reliefs + floral diamond scroll + Devata pointed-arch niches
  const drawCarvedBand = (bandY: number, bandH: number) => {
    // Recessed groove shadow
    ctx.fillStyle = "rgba(32, 30, 24, 0.56)";
    ctx.fillRect(0, bandY, w, bandH);
    btx.fillStyle = "#363636";
    btx.fillRect(0, bandY, w, bandH);

    // Upper and lower raised bead moldings
    for (const edgeY of [bandY + 4, bandY + bandH - 12]) {
      for (let x = 6; x < w; x += 18) {
        ctx.fillStyle = "rgba(182, 174, 152, 0.62)";
        ctx.beginPath();
        ctx.arc(x, edgeY + 4, 4.5, 0, Math.PI * 2);
        ctx.fill();
        btx.fillStyle = "#e4e4e4";
        btx.beginPath();
        btx.arc(x, edgeY + 4, 4.5, 0, Math.PI * 2);
        btx.fill();
      }
    }

    // Central dense Khmer double-petal lotus relief
    const petalW = 32;
    for (let x = 0; x < w; x += petalW) {
      ctx.fillStyle = "rgba(156, 148, 128, 0.68)";
      ctx.strokeStyle = "rgba(26, 25, 20, 0.78)";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(x + 3, bandY + bandH - 14);
      ctx.quadraticCurveTo(x + petalW * 0.5, bandY + 12, x + petalW - 3, bandY + bandH - 14);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Inner small lotus petals and central ridge
      ctx.fillStyle = "rgba(190, 182, 160, 0.45)";
      ctx.beginPath();
      ctx.moveTo(x + 10, bandY + bandH - 16);
      ctx.quadraticCurveTo(x + petalW * 0.5, bandY + 24, x + petalW - 10, bandY + bandH - 16);
      ctx.closePath();
      ctx.fill();

      btx.fillStyle = "#dcdcdc";
      btx.strokeStyle = "#181818";
      btx.lineWidth = 2.5;
      btx.beginPath();
      btx.moveTo(x + 3, bandY + bandH - 14);
      btx.quadraticCurveTo(x + petalW * 0.5, bandY + 12, x + petalW - 3, bandY + bandH - 14);
      btx.closePath();
      btx.fill();
      btx.stroke();
    }
  };

  drawCarvedBand(28, 64);
  drawCarvedBand(342, 68);
  drawCarvedBand(668, 66);
  drawCarvedBand(930, 62);

  // 3. Mid-section ornate Khmer niches and floral scrollwork (Devata Arch Niches + Kala Scrollwork)
  for (const rowY of [118, 436, 756]) {
    const nicheH = 154;
    const step = 128;
    for (let x = 12; x < w; x += step) {
      const nw = step - 24;
      // Flame pointed-arch niche frame
      ctx.fillStyle = "rgba(38, 36, 28, 0.52)";
      ctx.fillRect(x, rowY, nw, nicheH);
      btx.fillStyle = "#3c3c3c";
      btx.fillRect(x, rowY, nw, nicheH);

      // Flanking carved colonnettes and flame arch hood
      ctx.strokeStyle = "rgba(176, 168, 146, 0.72)";
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(x + 10, rowY + nicheH - 6);
      ctx.lineTo(x + 10, rowY + 54);
      ctx.quadraticCurveTo(x + nw * 0.5, rowY + 6, x + nw - 10, rowY + 54);
      ctx.lineTo(x + nw - 10, rowY + nicheH - 6);
      ctx.stroke();

      btx.strokeStyle = "#eaeaea";
      btx.lineWidth = 6;
      btx.beginPath();
      btx.moveTo(x + 10, rowY + nicheH - 6);
      btx.lineTo(x + 10, rowY + 54);
      btx.quadraticCurveTo(x + nw * 0.5, rowY + 6, x + nw - 10, rowY + 54);
      btx.lineTo(x + nw - 10, rowY + nicheH - 6);
      btx.stroke();

      // Abstract bas-relief standing figure and lotus pedestal silhouette inside niche
      ctx.fillStyle = "rgba(154, 146, 126, 0.62)";
      ctx.beginPath();
      ctx.ellipse(x + nw * 0.5, rowY + 62, 10, 14, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillRect(x + nw * 0.5 - 12, rowY + 78, 24, 58);

      btx.fillStyle = "#d0d0d0";
      btx.beginPath();
      btx.ellipse(x + nw * 0.5, rowY + 62, 10, 14, 0, 0, Math.PI * 2);
      btx.fill();
      btx.fillRect(x + nw * 0.5 - 12, rowY + 78, 24, 58);

      // Spandrel floral scrollwork detail
      for (const sx of [-1, 1]) {
        ctx.strokeStyle = "rgba(164, 156, 134, 0.45)";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(x + nw * 0.5 + sx * 34, rowY + 26, 11, 0, Math.PI * 1.6);
        ctx.stroke();
      }
    }
  }

  // 4. Uneven tropical black lichen rain streaks and moss weathering patches (overlaid on carvings while preserving relief texture)
  for (let i = 0; i < 42; i++) {
    const sx = ((i * 137 + 31) % 980) + 12;
    const sy = (i * 89) % 520;
    const sw = 18 + (i % 6) * 10;
    const sh = 180 + (i % 7) * 80;
    const grad = ctx.createLinearGradient(sx, sy, sx, sy + sh);
    grad.addColorStop(0, "rgba(22, 24, 19, 0.62)");
    grad.addColorStop(0.55, "rgba(30, 32, 25, 0.34)");
    grad.addColorStop(1, "rgba(30, 32, 25, 0.0)");
    ctx.fillStyle = grad;
    ctx.fillRect(sx, sy, sw, sh);
  }

  const mossClusters: Array<[number, number, number, string]> = [
    [136, 840, 124, "rgba(56, 78, 34, 0.54)"],
    [240, 910, 96, "rgba(72, 96, 42, 0.46)"],
    [580, 780, 112, "rgba(50, 72, 30, 0.50)"],
    [836, 880, 140, "rgba(60, 82, 36, 0.56)"],
    [390, 330, 84, "rgba(58, 80, 36, 0.40)"],
    [744, 236, 100, "rgba(48, 68, 30, 0.46)"],
    [904, 536, 76, "rgba(68, 90, 40, 0.42)"],
  ];
  for (const [mx, my, mr, col] of mossClusters) {
    const rad = ctx.createRadialGradient(mx, my, mr * 0.12, mx, my, mr);
    rad.addColorStop(0, col);
    rad.addColorStop(0.65, col.replace(/0\.\d+\)/, "0.24)"));
    rad.addColorStop(1, "rgba(50, 72, 30, 0)");
    ctx.fillStyle = rad;
    ctx.beginPath();
    ctx.ellipse(mx, my, mr * 1.25, mr * 0.85, (mx % 7) * 0.25, 0, Math.PI * 2);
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
 * Procedurally generate Angkor gallery interior 'Churning of the Ocean of Milk' epic bas-relief texture (for shaded relief walls behind real 3D colonnades)
 */
function makeKhmerBasReliefTexture(): THREE.CanvasTexture {
  const w = 512;
  const h = 256;
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d")!;

  ctx.fillStyle = "#48443b";
  ctx.fillRect(0, 0, w, h);

  // Top and bottom decorative cornice moldings
  ctx.fillStyle = "#2d2a24";
  ctx.fillRect(0, 0, w, 26);
  ctx.fillRect(0, h - 28, w, 28);
  ctx.fillStyle = "#6e6859";
  ctx.fillRect(0, 26, w, 8);
  ctx.fillRect(0, h - 36, w, 8);

  // Continuous Khmer relief figure and lotus motif rhythm
  for (let x = 8; x < w; x += 28) {
    ctx.fillStyle = "rgba(182, 168, 144, 0.34)";
    ctx.fillRect(x, 48, 16, h - 96);
    ctx.fillStyle = "rgba(52, 44, 34, 0.42)";
    ctx.fillRect(x + 16, 48, 8, h - 96);
    // Fine horizontal relief striations in the mid-section
    ctx.fillStyle = "rgba(206, 192, 166, 0.25)";
    ctx.fillRect(x + 2, 74, 12, 18);
    ctx.fillRect(x + 3, 108, 10, 42);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Procedurally generate Khmer corbelled stone-tile curved roof texture (fine stone tile ridges + dark gray weathering)
 */
function makeKhmerRoofTileTexture(): THREE.CanvasTexture {
  const w = 256;
  const h = 256;
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d")!;

  ctx.fillStyle = "#4d4136";
  ctx.fillRect(0, 0, w, h);

  // Longitudinal curved stone tile ridges
  for (let x = 0; x < w; x += 12) {
    ctx.fillStyle = "rgba(22, 18, 14, 0.54)";
    ctx.fillRect(x, 0, 3, h);
    ctx.fillStyle = "rgba(128, 108, 86, 0.26)";
    ctx.fillRect(x + 4, 0, 4, h);
  }
  // Horizontal tile overlap seams
  for (let y = 0; y < h; y += 20) {
    ctx.fillStyle = "rgba(40, 35, 29, 0.28)";
    ctx.fillRect(0, y, w, 2);
  }

  // Uneven heavy tropical moss and black lichen weathering in roof tile crevices
  const roofMoss: Array<[number, number, number, string]> = [
    [44, 62, 54, "rgba(54, 82, 30, 0.78)"],
    [98, 178, 62, "rgba(70, 98, 38, 0.74)"],
    [186, 88, 52, "rgba(50, 72, 30, 0.66)"],
    [214, 204, 44, "rgba(66, 88, 38, 0.58)"],
    [138, 42, 36, "rgba(38, 42, 32, 0.52)"],
  ];
  for (const [mx, my, mr, col] of roofMoss) {
    const rad = ctx.createRadialGradient(mx, my, mr * 0.1, mx, my, mr);
    rad.addColorStop(0, col);
    rad.addColorStop(0.65, col.replace(/0\.\d+\)/, "0.28)"));
    rad.addColorStop(1, "rgba(50, 72, 30, 0)");
    ctx.fillStyle = rad;
    ctx.beginPath();
    ctx.ellipse(mx, my, mr * 1.3, mr * 0.8, (mx % 5) * 0.4, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Create Khmer signature 12-corner redented Greek-cross plan:
 * Compared to a simple cross box, redented corners catch raking sunlight to reveal the rich vertical fluting of real Angkor lotus towers.
 */
function createRedentedCrossShape(radius: number): THREE.Shape {
  const r = radius;
  const a = r * 0.42; // Protruding main arm half-width
  const b = r * 0.72; // Secondary redented shoulder width
  const s = new THREE.Shape();
  s.moveTo(-a, -r);
  s.lineTo(a, -r);
  s.lineTo(a, -b);
  s.lineTo(b, -b);
  s.lineTo(b, -a);
  s.lineTo(r, -a);
  s.lineTo(r, a);
  s.lineTo(b, a);
  s.lineTo(b, b);
  s.lineTo(a, b);
  s.lineTo(a, r);
  s.lineTo(-a, r);
  s.lineTo(-a, b);
  s.lineTo(-b, b);
  s.lineTo(-b, a);
  s.lineTo(-r, a);
  s.lineTo(-r, -a);
  s.lineTo(-b, -a);
  s.lineTo(-b, -b);
  s.lineTo(-a, -b);
  s.closePath();
  return s;
}

/**
 * Create a single tier of a redented Khmer lotus tower (vertical, base at y = 0, top at y = height)
 */
function scaleWorldUvs(geo: THREE.BufferGeometry, metersPerTile: number) {
  const uv = geo.getAttribute("uv");
  if (!uv) return;
  const inv = 1 / metersPerTile;
  for (let i = 0; i < uv.count; i++) {
    uv.setXY(i, uv.getX(i) * inv, uv.getY(i) * inv);
  }
  uv.needsUpdate = true;
}

function createRedentedTierGeometry(radius: number, height: number): THREE.ExtrudeGeometry {
  const geo = new THREE.ExtrudeGeometry(createRedentedCrossShape(radius), {
    depth: height,
    bevelEnabled: false,
    curveSegments: 1,
  });
  geo.rotateX(-Math.PI / 2);
  scaleWorldUvs(geo, 8.5);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Create a classic Khmer corbelled ogee barrel roof profile (extruded along Z by len, centered at origin)
 */
function createKhmerBarrelRoofGeometry(spanW: number, roofH: number, length: number): THREE.ExtrudeGeometry {
  const hw = spanW / 2;
  const s = new THREE.Shape();
  s.moveTo(-hw, 0);
  s.bezierCurveTo(-hw * 0.92, roofH * 0.56, -hw * 0.42, roofH * 0.88, 0, roofH);
  s.bezierCurveTo(hw * 0.42, roofH * 0.88, hw * 0.92, roofH * 0.56, hw, 0);
  s.closePath();
  const geo = new THREE.ExtrudeGeometry(s, {
    depth: length,
    bevelEnabled: false,
    curveSegments: 12,
  });
  geo.translate(0, 0, -length / 2);
  scaleWorldUvs(geo, 7.5);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Create a Khmer carved flame pediment (fronton)
 */
function createKhmerPedimentGeometry(width: number, height: number, depth: number): THREE.ExtrudeGeometry {
  const hw = width / 2;
  const s = new THREE.Shape();
  s.moveTo(-hw, 0);
  s.bezierCurveTo(-hw * 0.84, height * 0.44, -hw * 0.34, height * 0.78, 0, height);
  s.bezierCurveTo(hw * 0.34, height * 0.78, hw * 0.84, height * 0.44, hw, 0);
  s.closePath();
  const geo = new THREE.ExtrudeGeometry(s, {
    depth,
    bevelEnabled: false,
    curveSegments: 10,
  });
  geo.translate(0, 0, -depth / 2);
  scaleWorldUvs(geo, 6.5);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Create a Khmer seven-headed Naga fan hood (flanking the western causeway and cruciform terrace entrances)
 */
function createNagaHoodGeometry(width: number, height: number, depth: number): THREE.ExtrudeGeometry {
  const hw = width / 2;
  const s = new THREE.Shape();
  s.moveTo(-hw * 0.35, 0);
  s.bezierCurveTo(-hw * 1.05, height * 0.36, -hw * 0.95, height * 0.85, 0, height);
  s.bezierCurveTo(hw * 0.95, height * 0.85, hw * 1.05, height * 0.36, hw * 0.35, 0);
  s.closePath();
  const geo = new THREE.ExtrudeGeometry(s, {
    depth,
    bevelEnabled: false,
    curveSegments: 12,
  });
  geo.translate(0, 0, -depth / 2);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Collect colonnade stone pillar transforms for InstancedMesh batching (hundreds of true 3D square sandstone pillars with zero extra draw calls)
 */

/**
 * Build Angkor's iconic ruin-embracing strangler fig / ancient silk-cotton tree (Tetrameles / Ficus):
 * - Silver-gray gnarled buttress roots (TubeGeometry) cascading down stone walls from roofs/ruined towers to the ground
 * - Slightly leaning weathered trunk with layered irregular tropical broadleaf canopy clusters + hanging vines
 */
function buildSymbioticAncientTree(
  parent: THREE.Object3D,
  barkMat: THREE.Material,
  canopyDarkMat: THREE.Material,
  canopyBrightMat: THREE.Material,
  vineMat: THREE.Material,
  opts: {
    x: number;
    baseY: number; // Elevation where the trunk roots into the roof/cornice
    groundY: number; // Ground elevation
    z: number;
    trunkH: number;
    leanX: number;
    leanZ: number;
    rootSpreads: Array<Array<[number, number, number]>>; // World-height control points for roots relative to (x, 0, z)
    canopyScale?: number;
  },
) {
  const g = new THREE.Group();
  g.position.set(opts.x, 0, opts.z);
  const cScale = opts.canopyScale ?? 1.0;

  // 1. Thick silver-gray buttress roots wrapping stone masonry (CatmullRomCurve3 hugging the building profile down to the ground)
  for (let i = 0; i < opts.rootSpreads.length; i++) {
    const pts = opts.rootSpreads[i].map(([rx, ry, rz]) => new THREE.Vector3(rx, ry, rz));
    const curve = new THREE.CatmullRomCurve3(pts);
    const radius = i % 2 === 0 ? 0.62 * cScale : 0.42 * cScale;
    const rootMesh = new THREE.Mesh(new THREE.TubeGeometry(curve, 18, radius, 7, false), barkMat);
    rootMesh.userData.skipLines = true;
    g.add(rootMesh);

    // Fine branching rootlets clinging to the stonework
    if (pts.length >= 3) {
      const mid = pts[Math.floor(pts.length / 2)].clone();
      const end = pts[pts.length - 1].clone();
      const subCurve = new THREE.CatmullRomCurve3([
        mid,
        mid.clone().lerp(end, 0.55).add(new THREE.Vector3((i % 2 ? 1 : -1) * 1.4, -0.4, 1.1)),
        end.clone().add(new THREE.Vector3((i % 2 ? 1.8 : -1.8), 0, 1.4)),
      ]);
      const subRoot = new THREE.Mesh(new THREE.TubeGeometry(subCurve, 10, radius * 0.48, 6, false), barkMat);
      subRoot.userData.skipLines = true;
      g.add(subRoot);
    }
  }

  // 2. Weathered, slightly leaning main trunk rising from the roof
  const topX = opts.leanX;
  const topY = opts.baseY + opts.trunkH;
  const topZ = opts.leanZ;
  const trunkCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, opts.baseY - 0.6, 0),
    new THREE.Vector3(topX * 0.25, opts.baseY + opts.trunkH * 0.38, topZ * 0.25),
    new THREE.Vector3(topX * 0.68, opts.baseY + opts.trunkH * 0.72, topZ * 0.68),
    new THREE.Vector3(topX, topY, topZ),
  ]);
  const trunkMesh = new THREE.Mesh(new THREE.TubeGeometry(trunkCurve, 14, 1.05 * cScale, 8, false), barkMat);
  trunkMesh.userData.skipLines = true;
  g.add(trunkMesh);

  // 3. 4 spreading primary boughs + layered asymmetric broadleaf canopy clusters + hanging vines
  const branchOffsets: Array<[number, number, number, number]> = [
    [5.8 * cScale, 4.6 * cScale, 3.2 * cScale, 5.4 * cScale],
    [-5.4 * cScale, 5.2 * cScale, -2.6 * cScale, 5.0 * cScale],
    [2.4 * cScale, 6.2 * cScale, -5.2 * cScale, 4.8 * cScale],
    [-3.2 * cScale, 3.8 * cScale, 5.4 * cScale, 4.6 * cScale],
  ];
  for (let b = 0; b < branchOffsets.length; b++) {
    const [bx, by, bz, rLeaf] = branchOffsets[b];
    const start = new THREE.Vector3(topX * 0.85, topY - 1.2 * cScale, topZ * 0.85);
    const mid = new THREE.Vector3(topX + bx * 0.55, topY + by * 0.62, topZ + bz * 0.55);
    const tip = new THREE.Vector3(topX + bx, topY + by, topZ + bz);
    const bCurve = new THREE.CatmullRomCurve3([start, mid, tip]);
    const bMesh = new THREE.Mesh(new THREE.TubeGeometry(bCurve, 10, 0.45 * cScale, 6, false), barkMat);
    bMesh.userData.skipLines = true;
    g.add(bMesh);

    // Multiple small staggered tropical foliage clusters (4 varied leaf clusters per bough to avoid a big green ball look)
    const puffs: Array<[number, number, number, number, boolean]> = [
      [0, -0.2, 0, 0.62, false],
      [1.9, 0.9, 1.2, 0.52, true],
      [-1.7, 0.7, -1.1, 0.48, false],
      [0.4, 1.8, -0.8, 0.44, true],
    ];
    for (let k = 0; k < puffs.length; k++) {
      const [px, py, pz, sr, isBright] = puffs[k];
      const puff = new THREE.Mesh(
        new THREE.DodecahedronGeometry(rLeaf * sr, 1),
        isBright ? canopyBrightMat : canopyDarkMat,
      );
      puff.scale.set(1.28, 0.64, 1.18);
      puff.position.copy(tip).add(new THREE.Vector3(px * cScale, py * cScale, pz * cScale));
      puff.rotation.set((b + k) * 0.6, k * 1.3, 0.25);
      puff.userData.skipLines = true;
      g.add(puff);
    }

    // Hanging aerial roots / jungle vines
    const vStart = mid.clone();
    const vEnd = new THREE.Vector3(mid.x + (b % 2 ? 0.5 : -0.5), Math.max(opts.groundY + 1.5, opts.baseY - 2.5), mid.z);
    const vCurve = new THREE.CatmullRomCurve3([
      vStart,
      vStart.clone().lerp(vEnd, 0.5).add(new THREE.Vector3(0.35, 0, -0.35)),
      vEnd,
    ]);
    const vine = new THREE.Mesh(new THREE.TubeGeometry(vCurve, 8, 0.11 * cScale, 5, false), vineMat);
    vine.userData.skipLines = true;
    g.add(vine);
  }

  // Staggered central crown foliage clusters
  for (const [ox, oy, oz, rr, mat] of [
    [0, 6.0, 0, 3.3, canopyBrightMat],
    [2.1, 5.2, -1.4, 2.7, canopyDarkMat],
    [-2.0, 5.4, 1.6, 2.6, canopyBrightMat],
  ] as const) {
    const ct = new THREE.Mesh(new THREE.DodecahedronGeometry(rr * cScale, 1), mat);
    ct.scale.set(1.25, 0.58, 1.18);
    ct.position.set(topX + ox * cScale, topY + oy * cScale, topZ + oz * cScale);
    ct.userData.skipLines = true;
    g.add(ct);
  }

  parent.add(g);
}

interface PillarSpec {
  x: number;
  y: number;
  z: number;
  w: number;
  h: number;
}

/**
 * Build the 5 sculptural Khmer lotus-bud quincunx towers (Prasat) atop the Bakan sanctuary:
 * - 12-corner redented stepped base + four-way flame pediments (frontons) and deep recessed shrine doorways
 * - 9 tiers of 12-corner corbelled lotus-petal tiers (authentic parabolic lotus-bud profile) + upturned corner antefixes
 * - Smooth lathe-turned multi-ring lotus-bud finial (LatheGeometry)
 */
function buildLotusTower(
  parent: THREE.Object3D,
  carvedStone: THREE.Material,
  roofStone: THREE.Material,
  darkStone: THREE.Material,
  doorGlow: THREE.Material,
  x: number,
  y: number,
  z: number,
  baseW: number,
  totalH: number,
) {
  const g = new THREE.Group();
  g.position.set(x, y, z);

  const baseR = baseW * 0.52;
  const baseH = totalH * 0.24;

  // 1. Three-tier redented stone plinth and lower shrine walls
  const plinth = new THREE.Mesh(createRedentedTierGeometry(baseR * 1.08, baseH * 0.18), roofStone);
  plinth.userData.keepUv = true;
  g.add(plinth);
  const body = new THREE.Mesh(createRedentedTierGeometry(baseR * 0.96, baseH * 0.82), carvedStone);
  body.position.y = baseH * 0.18;
  body.userData.keepUv = true;
  g.add(body);
  // Projecting plinth top cornice molding
  const cornice = new THREE.Mesh(createRedentedTierGeometry(baseR * 1.04, baseH * 0.13), roofStone);
  cornice.position.y = baseH * 0.87;
  cornice.userData.keepUv = true;
  g.add(cornice);

  // Four-way shrine porticos + Khmer flame pediments + deep dark entrance niches
  const doorW = baseW * 0.24;
  const doorH = baseH * 0.56;
  const pedGeo = createKhmerPedimentGeometry(baseW * 0.44, baseH * 0.46, 0.85);
  for (const yaw of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) {
    const portal = new THREE.Group();
    portal.rotation.y = yaw;
    const pz = baseR * 0.96;
    // Door jambs and lintel
    box(portal, roofStone, doorW + 1.1, doorH + 0.6, 0.95, 0, baseH * 0.18, pz + 0.25);
    // Deep doorway shadow and nighttime warm candlelight
    const doorPlane = box(portal, doorGlow, doorW, doorH, 0.45, 0, baseH * 0.18, pz + 0.55);
    doorPlane.userData.skipLines = true;
    // Lintel flame pediment
    const ped = new THREE.Mesh(pedGeo, roofStone);
    ped.position.set(0, baseH * 0.72, pz + 0.35);
    portal.add(ped);
    g.add(portal);
  }

  // 2. 9-tier 12-corner corbelled lotus-bud tower body (full mid-belly + graceful inward taper, with upturned corner antefixes per tier)
  const tiers = 9;
  let curY = baseH;
  const spireH = totalH - baseH - totalH * 0.095;
  for (let i = 0; i < tiers; i++) {
    const t = i / tiers;
    // Classic Angkor parabolic lotus-bud taper (slight base taper, full midsection, graceful convergence at top)
    const profile = Math.pow(1 - t * 0.82, 0.56);
    const r = baseR * 0.88 * profile;
    const h = (spireH / tiers) * (1.1 - t * 0.2);

    const tierMesh = new THREE.Mesh(
      createRedentedTierGeometry(r, h * 0.76),
      carvedStone,
    );
    tierMesh.position.y = curY;
    tierMesh.userData.keepUv = true;
    g.add(tierMesh);

    // Corbelled projecting eave course (creates crisp horizontal shadow lines)
    const eaveMesh = new THREE.Mesh(createRedentedTierGeometry(r * 1.07, h * 0.24), roofStone);
    eaveMesh.position.y = curY + h * 0.76;
    eaveMesh.userData.keepUv = true;
    g.add(eaveMesh);

    // Upturned lotus-petal antefixes on cardinal axes and corners (Angkor's signature serrated silhouette)
    const petalH = h * 0.65;
    const petalR = Math.max(0.24, r * 0.16);
    for (let k = 0; k < 4; k++) {
      const a = (k * Math.PI) / 2 + Math.PI / 4;
      const px = Math.cos(a) * r * 0.88;
      const pz = Math.sin(a) * r * 0.88;
      const petal = new THREE.Mesh(new THREE.ConeGeometry(petalR, petalH, 4), darkStone);
      petal.position.set(px, curY + h * 0.88 + petalH * 0.35, pz);
      petal.rotation.y = Math.PI / 4;
      petal.userData.skipLines = true;
      g.add(petal);
    }

    curY += h;
  }

  // 3. Lathe-turned smooth lotus-bud finial at the apex
  const finialH = totalH * 0.105;
  const finialR = baseR * 0.24;
  const pts = [
    new THREE.Vector2(finialR * 1.05, 0),
    new THREE.Vector2(finialR * 0.95, finialH * 0.22),
    new THREE.Vector2(finialR * 1.02, finialH * 0.42),
    new THREE.Vector2(finialR * 0.76, finialH * 0.64),
    new THREE.Vector2(finialR * 0.42, finialH * 0.82),
    new THREE.Vector2(finialR * 0.15, finialH * 0.94),
    new THREE.Vector2(0, finialH),
  ];
  const finial = new THREE.Mesh(new THREE.LatheGeometry(pts, 16), roofStone);
  finial.position.y = curY - 0.15;
  finial.userData.keepUv = true;
  finial.userData.skipLines = true;
  g.add(finial);

  parent.add(g);
}

/**
 * Build the weathered flat-topped redented corner towers characteristic of the second enclosure corners
 */
function buildTruncatedCornerTower(
  parent: THREE.Object3D,
  carvedStone: THREE.Material,
  roofStone: THREE.Material,
  x: number,
  y: number,
  z: number,
  baseW: number,
  totalH: number,
) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  const baseR = baseW * 0.54;
  const steps = 5;
  let curY = 0;
  for (let i = 0; i < steps; i++) {
    const t = i / steps;
    const r = baseR * (1 - t * 0.26);
    const h = (totalH / steps) * (1.14 - t * 0.16);
    const tier = new THREE.Mesh(createRedentedTierGeometry(r, h * 0.78), carvedStone);
    tier.position.y = curY;
    g.add(tier);
    const rim = new THREE.Mesh(createRedentedTierGeometry(r * 1.06, h * 0.22), roofStone);
    rim.position.y = curY + h * 0.78;
    g.add(rim);
    curY += h;
  }
  parent.add(g);
}

/**
 * Build a Khmer cruciform tiered gateway (Cruciform Gopura):
 * - Cruciform pitched barrel stone-tile roofs + four-way carved flame pediments + recessed dark doorways + redented upper roof tiers
 */
function buildCruciformGopura(
  parent: THREE.Object3D,
  carvedStone: THREE.Material,
  roofStone: THREE.Material,
  darkStone: THREE.Material,
  x: number,
  y: number,
  z: number,
  span: number,
  h: number,
) {
  const g = new THREE.Group();
  g.position.set(x, y, z);

  const wallH = h * 0.52;
  const armW = span * 0.42;
  const roofH = h * 0.26;

  // Cruciform main walls (0.04 m height offset prevents coplanar Z-fighting)
  box(g, carvedStone, span, wallH, armW, 0, 0, 0);
  box(g, carvedStone, armW, wallH - 0.04, span, 0, 0, 0);

  // East-west and north-south pitched curved Khmer stone-tile roofs
  const roofNS = new THREE.Mesh(createKhmerBarrelRoofGeometry(armW * 1.08, roofH, span * 0.98), roofStone);
  roofNS.position.set(0, wallH, 0);
  g.add(roofNS);

  const roofEW = new THREE.Mesh(createKhmerBarrelRoofGeometry(armW * 1.06, roofH - 0.04, span * 0.98), roofStone);
  roofEW.rotation.y = Math.PI / 2;
  roofEW.position.set(0, wallH, 0);
  g.add(roofEW);

  // Two-tier redented roof crown at the crossing
  const midCrown = new THREE.Mesh(createRedentedTierGeometry(armW * 0.56, h * 0.16), carvedStone);
  midCrown.position.y = wallH + roofH * 0.72;
  g.add(midCrown);
  const topCrown = new THREE.Mesh(createRedentedTierGeometry(armW * 0.36, h * 0.12), roofStone);
  topCrown.position.y = wallH + roofH * 0.72 + h * 0.16;
  g.add(topCrown);

  // Four-way flame pediments and deep recessed doorways
  const pedGeo = createKhmerPedimentGeometry(armW * 1.14, roofH * 1.15, 0.7);
  for (const yaw of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) {
    const arm = new THREE.Group();
    arm.rotation.y = yaw;
    const ped = new THREE.Mesh(pedGeo, roofStone);
    ped.position.set(0, wallH - 0.05, span * 0.5 + 0.12);
    arm.add(ped);
    const door = box(arm, darkStone, armW * 0.44, wallH * 0.74, 0.4, 0, 0, span * 0.5 + 0.06);
    door.userData.skipLines = true;
    g.add(arm);
  }

  parent.add(g);
}

/**
 * Build a classic Khmer Library (Bannalai):
 * Stepped stone plinth + colonnaded vestibule + curved corbelled stone-tile roof + twin flame pediments
 */
function buildKhmerLibrary(
  parent: THREE.Object3D,
  warmPlinth: THREE.Material,
  carvedStone: THREE.Material,
  roofStone: THREE.Material,
  darkStone: THREE.Material,
  x: number,
  y: number,
  z: number,
  lenX: number,
  widZ: number,
  wallH: number,
) {
  const g = new THREE.Group();
  g.position.set(x, y, z);

  // Stepped plinth
  box(g, warmPlinth, lenX + 3.0, 0.9, widZ + 2.6, 0, 0, 0);
  box(g, carvedStone, lenX + 1.6, 0.85, widZ + 1.4, 0, 0.9, 0);

  const baseTop = 1.75;
  // Library main walls and side aisles
  box(g, carvedStone, lenX, wallH, widZ, 0, baseTop, 0);
  // Curved Khmer stone-tile roof (spanning along X)
  const roofH = wallH * 0.52;
  const roof = new THREE.Mesh(createKhmerBarrelRoofGeometry(widZ * 1.08, roofH, lenX + 0.8), roofStone);
  roof.rotation.y = Math.PI / 2;
  roof.position.set(0, baseTop + wallH, 0);
  g.add(roof);

  // Upper stepped arched ridge
  const upperRoof = new THREE.Mesh(createKhmerBarrelRoofGeometry(widZ * 0.58, roofH * 0.55, lenX * 0.76), roofStone);
  upperRoof.rotation.y = Math.PI / 2;
  upperRoof.position.set(0, baseTop + wallH + roofH * 0.68, 0);
  g.add(upperRoof);

  // East and west flame pediments and entrance doorways
  const pedGeo = createKhmerPedimentGeometry(widZ * 1.12, roofH * 1.15, 0.65);
  for (const sx of [-1, 1]) {
    const ped = new THREE.Mesh(pedGeo, roofStone);
    ped.rotation.y = Math.PI / 2;
    ped.position.set(sx * (lenX / 2 + 0.25), baseTop + wallH - 0.05, 0);
    g.add(ped);
    const door = box(g, darkStone, 0.35, wallH * 0.72, widZ * 0.36, sx * (lenX / 2 + 0.08), baseTop, 0);
    door.userData.skipLines = true;
  }

  parent.add(g);
}

/**
 * Build a true 3D open-colonnade Khmer gallery:
 * - Exterior: continuous 3D square sandstone pillar row (InstancedMesh batched for real colonnade shadow rhythm)
 * - Interior: recessed 'Churning of the Ocean of Milk' bas-relief wall
 * - Roof: pitched Khmer corbelled stone-tile barrel roof (ExtrudeGeometry) + projecting eaves
 */
function buildKhmerColonnadeRing(
  parent: THREE.Object3D,
  pillars: PillarSpec[],
  basReliefMat: THREE.Material,
  carvedStone: THREE.Material,
  roofMat: THREE.Material,
  cx: number,
  cz: number,
  sizeX: number,
  sizeZ: number,
  baseY: number,
  wallH: number,
  thick: number,
  pillarSpacing: number,
) {
  const hx = sizeX / 2;
  const hz = sizeZ / 2;
  const roofH = wallH * 0.44;
  const innerWallThick = thick * 0.34;
  const colOffset = thick * 0.38;
  const colW = Math.max(0.55, thick * 0.14);

  // North and south galleries (along X)
  for (const side of [-1, 1]) {
    const sz = cz + side * hz;
    // Recessed interior relief wall (set back toward courtyard to leave a true 3D outer colonnade walkway)
    const innerZ = sz - side * (thick * 0.22);
    const wall = box(parent, basReliefMat, sizeX - thick * 0.4, wallH, innerWallThick, cx, baseY, innerZ);
    wall.userData.keepUv = true;

    // Eave architrave beam connecting all outer pillar tops
    box(parent, carvedStone, sizeX, 0.65, thick * 0.96, cx, baseY + wallH - 0.65, sz);

    // Curved Khmer stone-tile roof (along X)
    const roof = new THREE.Mesh(createKhmerBarrelRoofGeometry(thick * 1.12, roofH, sizeX + 0.6), roofMat);
    roof.rotation.y = Math.PI / 2;
    roof.position.set(cx, baseY + wallH, sz);
    parent.add(roof);

    // Outer row of true 3D stone pillars
    const count = Math.max(4, Math.floor((sizeX - thick) / pillarSpacing));
    const step = (sizeX - thick) / count;
    const colZ = sz + side * colOffset;
    for (let i = 0; i <= count; i++) {
      pillars.push({
        x: cx - (sizeX - thick) / 2 + i * step,
        y: baseY,
        z: colZ,
        w: colW,
        h: wallH - 0.65,
      });
    }
  }

  // East and west galleries (along Z, 0.04 m height offset eliminates corner roof coplanar Z-fighting)
  for (const side of [-1, 1]) {
    const sx = cx + side * hx;
    const innerX = sx - side * (thick * 0.22);
    const spanZ = sizeZ - thick * 1.6;
    const wall = box(parent, basReliefMat, innerWallThick, wallH - 0.04, spanZ, innerX, baseY, cz);
    wall.userData.keepUv = true;

    box(parent, carvedStone, thick * 0.96, 0.65, spanZ + thick * 0.5, sx, baseY + wallH - 0.69, cz);

    const roof = new THREE.Mesh(createKhmerBarrelRoofGeometry(thick * 1.1, roofH - 0.04, spanZ + thick * 0.8), roofMat);
    roof.position.set(sx, baseY + wallH - 0.02, cz);
    parent.add(roof);

    const count = Math.max(4, Math.floor(spanZ / pillarSpacing));
    const step = spanZ / count;
    const colX = sx + side * colOffset;
    for (let i = 0; i <= count; i++) {
      pillars.push({
        x: colX,
        y: baseY,
        z: cz - spanZ / 2 + i * step,
        w: colW,
        h: wallH - 0.69,
      });
    }
  }
}

/**
 * Angkor Wat (Siem Reap, Cambodia)
 * Reconstructed to match the authentic eccentric nested layout from reference photos and satellite imagery (modelHeading = 0, +X = West, -X = East):
 * - Third Outer Gallery (215 x 187 m, x = +20 m): true 3D sandstone colonnades (InstancedMesh) + corbelled stone-tile barrel roofs + bas-relief walls + cruciform gopuras
 * - Western Cruciform Cloister (Preah Poan, x = +66 to +127 m): barrel-roofed galleries and 4 sunken courtyards
 * - Second Enclosure (116 x 100 m, x = +8 m): true 3D colonnades + weathered flat-topped corner towers + twin libraries
 * - Upper Bakan Sanctuary (60 x 60 m, x = 0): three-tier terrace + 12 steep Khmer stairways + 5 nine-tier redented lotus-bud towers (65 m central + 48 m corners)
 * - Western Cruciform Terrace + 210 m Naga causeway (with seven-headed Naga hoods) + 4 carved libraries + iconic tall sugar palms
 */
export function createAngkorWat(kit: SurfaceKit): THREE.Group {
  const root = new THREE.Group();
  root.name = "angkorwat";

  const { map: carvedTex, bumpMap: carvedBump } = makeKhmerCarvedStoneMaps();
  const basReliefTex = makeKhmerBasReliefTexture();
  basReliefTex.repeat.set(10, 1);
  const roofTileTex = makeKhmerRoofTileTexture();

  const carvedStone = new THREE.MeshStandardMaterial({
    map: carvedTex,
    bumpMap: carvedBump,
    bumpScale: 1.75, // Strong relief bump depth so lotus petals, Devata niches, and scrollwork catch side light
    color: 0xc2baa6,
    roughness: 0.88,
    metalness: 0.02,
  });
  carvedStone.userData.metersPerTile = 9.5;
  const roofStone = new THREE.MeshStandardMaterial({
    map: roofTileTex,
    bumpMap: roofTileTex,
    bumpScale: 0.85,
    color: 0xa69482,
    roughness: 0.91,
    metalness: 0.02,
  });
  roofStone.userData.metersPerTile = 7.5;
  const towerCorniceMat = new THREE.MeshStandardMaterial({
    map: carvedTex,
    bumpMap: carvedBump,
    bumpScale: 1.45,
    color: 0x8c8676,
    roughness: 0.92,
    metalness: 0.02,
  });
  towerCorniceMat.userData.metersPerTile = 8.5;
  const warmPlinth = mapped(kit.colosseum, {
    color: 0x736f61, // Monsoon-weathered dark gray stone plinths and causeway
    roughness: 0.92,
    bumpScale: 0.34,
    metersPerTile: 6,
  });
  const basReliefMat = new THREE.MeshStandardMaterial({
    map: basReliefTex,
    color: 0xa29b8a,
    roughness: 0.92,
    metalness: 0.02,
  });
  const darkStone = mapped(kit.colosseum, {
    color: 0x4b4338,
    roughness: 0.92,
    metersPerTile: 5,
  });
  const doorGlowMat = new THREE.MeshStandardMaterial({
    color: 0x261f18,
    emissive: new THREE.Color(0xffb454),
    emissiveIntensity: 0.0,
    roughness: 0.85,
  });

  const pillars: PillarSpec[] = [];

  // 1. Third Outer Gallery (215 m x 187 m, shifted west to x = +20 m)
  const g3X = 20;
  // Two-tier sandstone outer gallery plinth (0.04 m N/S vs E/W height offset prevents coplanar flicker)
  for (const sz of [-94.5, 94.5]) {
    box(root, warmPlinth, 219, 1.1, 10.6, g3X, 0, sz);
    box(root, carvedStone, 217, 0.9, 8.6, g3X, 1.1, sz);
  }
  for (const sx of [g3X - 108.5, g3X + 108.5]) {
    box(root, warmPlinth, 10.6, 1.06, 189, sx, 0, 0);
    box(root, carvedStone, 8.6, 0.86, 187, sx, 1.06, 0);
  }
  buildKhmerColonnadeRing(root, pillars, basReliefMat, carvedStone, roofStone, g3X, 0, 215, 187, 2.0, 5.8, 6.4, 4.4);

  // Four cardinal cruciform tiered gopuras and corner pavilions of the outer gallery
  buildCruciformGopura(root, carvedStone, roofStone, darkStone, g3X + 107.5, 2.0, 0, 26, 14.5); // West main gopura
  buildCruciformGopura(root, carvedStone, roofStone, darkStone, g3X - 107.5, 2.0, 0, 20, 12.0); // East gopura
  buildCruciformGopura(root, carvedStone, roofStone, darkStone, g3X, 2.0, 93.5, 20, 12.0);      // North gopura
  buildCruciformGopura(root, carvedStone, roofStone, darkStone, g3X, 2.0, -93.5, 20, 12.0);     // South gopura
  for (const sx of [g3X - 107.5, g3X + 107.5]) {
    for (const sz of [-93.5, 93.5]) {
      buildCruciformGopura(root, carvedStone, roofStone, darkStone, sx, 2.0, sz, 15.5, 11.2);
    }
  }

  // Outer courtyard SW/NW twin libraries (full colonnaded pedimented Khmer libraries)
  for (const sz of [-64, 64]) {
    buildKhmerLibrary(root, warmPlinth, carvedStone, roofStone, darkStone, 96, 0, sz, 16, 9.6, 4.8);
  }

  // 2. Western Cruciform Cloister (Preah Poan, bridging the third and second western gopuras)
  const cloisterX = 96.5;
  box(root, warmPlinth, 62, 3.2, 46, cloisterX, 0, 0);
  buildKhmerColonnadeRing(root, pillars, basReliefMat, carvedStone, roofStone, cloisterX, 0, 60, 44, 3.2, 4.8, 4.4, 3.8);
  // Interior crossing barrel-roofed colonnade
  box(root, carvedStone, 59, 4.8, 4.6, cloisterX, 3.2, 0);
  const clRoofEW = new THREE.Mesh(createKhmerBarrelRoofGeometry(5.2, 2.2, 59), roofStone);
  clRoofEW.rotation.y = Math.PI / 2;
  clRoofEW.position.set(cloisterX, 8.0, 0);
  root.add(clRoofEW);

  box(root, carvedStone, 4.6, 4.76, 43, cloisterX, 3.2, 0);
  const clRoofNS = new THREE.Mesh(createKhmerBarrelRoofGeometry(5.1, 2.16, 43), roofStone);
  clRoofNS.position.set(cloisterX, 7.98, 0);
  root.add(clRoofNS);

  // 3. Second Enclosure (116 m x 100 m, slightly shifted west to x = +8 m)
  const g2X = 8;
  box(root, warmPlinth, 120, 3.2, 104, g2X, 0, 0);
  box(root, warmPlinth, 118, 2.8, 102, g2X, 3.2, 0);
  buildKhmerColonnadeRing(root, pillars, basReliefMat, carvedStone, roofStone, g2X, 0, 114, 98, 6.0, 6.2, 5.8, 4.2);

  // Four signature weathered flat-topped redented corner towers of the second enclosure
  for (const sx of [g2X - 57, g2X + 57]) {
    for (const sz of [-49, 49]) {
      buildTruncatedCornerTower(root, carvedStone, towerCorniceMat, sx, 6.0, sz, 11.8, 17.5);
    }
  }
  buildCruciformGopura(root, carvedStone, roofStone, darkStone, g2X + 57, 6.0, 0, 19, 13.5);
  buildCruciformGopura(root, carvedStone, roofStone, darkStone, g2X - 57, 6.0, 0, 17, 12.2);

  // Twin small north/south libraries in the second-enclosure western courtyard
  for (const sz of [-30, 30]) {
    buildKhmerLibrary(root, warmPlinth, carvedStone, roofStone, darkStone, 45, 6.0, sz, 11.5, 7.6, 4.2);
  }

  // 4. Upper Bakan Sanctuary Terrace (60 m x 60 m, centered at x = 0, rising in 3 steep tiers to y = 19.5 m)
  box(root, roofStone, 70, 4.5, 70, 0, 6.0, 0);
  box(root, carvedStone, 65.5, 4.5, 65.5, 0, 10.5, 0);
  box(root, roofStone, 61, 4.5, 61, 0, 15.0, 0);
  buildKhmerColonnadeRing(root, pillars, basReliefMat, carvedStone, roofStone, 0, 0, 56, 56, 19.5, 5.2, 4.4, 3.6);

  // Bakan sanctuary cruciform barrel-roofed inner gallery
  box(root, carvedStone, 53, 4.8, 4.8, 0, 19.5, 0);
  const bkRoofEW = new THREE.Mesh(createKhmerBarrelRoofGeometry(5.2, 2.0, 53), roofStone);
  bkRoofEW.rotation.y = Math.PI / 2;
  bkRoofEW.position.set(0, 24.3, 0);
  root.add(bkRoofEW);

  box(root, carvedStone, 4.8, 4.76, 53, 0, 19.5, 0);
  const bkRoofNS = new THREE.Mesh(createKhmerBarrelRoofGeometry(5.1, 1.96, 53), roofStone);
  bkRoofNS.position.set(0, 24.28, 0);
  root.add(bkRoofNS);

  // Four-way steep Khmer stairways with flanking stone balustrades
  for (const [dx, dz, rot] of [
    [35, 0, 0],
    [-35, 0, Math.PI],
    [0, 35, Math.PI / 2],
    [0, -35, -Math.PI / 2],
  ] as const) {
    const stGrp = new THREE.Group();
    for (let s = 0; s < 10; s++) {
      const sy = 6.0 + (9 - s) * 1.35;
      const sx = s * 1.15 - 5.2;
      box(stGrp, warmPlinth, 1.4, 1.35, 7.2, sx, sy, 0);
      // Stairway flanking balustrade piers
      box(stGrp, roofStone, 1.45, 2.0, 0.75, sx, sy, 3.8);
      box(stGrp, roofStone, 1.45, 2.0, 0.75, sx, sy, -3.8);
    }
    stGrp.position.set(dx, 0, dz);
    stGrp.rotation.y = rot;
    root.add(stGrp);
  }

  // 5. Five central Mount Meru redented lotus-bud towers (Quincunx: 65 m central + 48 m corners)
  buildLotusTower(root, carvedStone, towerCorniceMat, towerCorniceMat, doorGlowMat, 0, 19.5, 0, 19.2, 45.5); // 65.0 m
  for (const sx of [-28, 28]) {
    for (const sz of [-28, 28]) {
      buildLotusTower(root, carvedStone, towerCorniceMat, towerCorniceMat, doorGlowMat, sx, 19.5, sz, 13.8, 28.5); // 48.0 m
    }
  }

  // 6. Western Cruciform Terrace + 210 m Naga Causeway + outer courtyard twin libraries
  box(root, warmPlinth, 24, 1.8, 28, 146, 0, 0);
  box(root, warmPlinth, 32, 1.76, 14, 146, 0, 0);
  box(root, warmPlinth, 210, 1.25, 11.2, 260, 0, 0);
  box(root, roofStone, 210, 0.75, 0.85, 260, 1.25, 5.2);
  box(root, roofStone, 210, 0.75, 0.85, 260, 1.25, -5.2);

  // Iconic seven-headed Naga hood sculptures flanking the cruciform terrace and causeway
  const nagaGeo = createNagaHoodGeometry(2.6, 3.8, 0.7);
  for (const [nx, nz, ry] of [
    [134, 6.2, Math.PI / 2],
    [134, -6.2, Math.PI / 2],
    [160, 6.2, Math.PI / 2],
    [160, -6.2, Math.PI / 2],
    [362, 5.4, Math.PI / 2],
    [362, -5.4, Math.PI / 2],
  ] as const) {
    const naga = new THREE.Mesh(nagaGeo, carvedStone);
    naga.position.set(nx, 1.85, nz);
    naga.rotation.y = ry;
    root.add(naga);
  }

  // Grand twin libraries flanking the outer courtyard reflection ponds
  for (const sz of [-44, 44]) {
    buildKhmerLibrary(root, warmPlinth, carvedStone, roofStone, darkStone, 288, 0, sz, 18.5, 11.5, 5.4);
  }

  // 7. Batch-instance hundreds of true 3D sandstone pillars (InstancedMesh, zero extra draw calls)
  if (pillars.length > 0) {
    const pGeo = new THREE.BoxGeometry(1, 1, 1);
    const pInst = new THREE.InstancedMesh(pGeo, carvedStone, pillars.length);
    const dummy = new THREE.Object3D();
    pillars.forEach((p, idx) => {
      dummy.position.set(p.x, p.y + p.h / 2, p.z);
      dummy.scale.set(p.w, p.h, p.w);
      dummy.updateMatrix();
      pInst.setMatrixAt(idx, dummy.matrix);
    });
    pInst.instanceMatrix.needsUpdate = true;
    pInst.userData.skipLines = true;
    root.add(pInst);
  }

  // 8. Iconic tall Cambodian sugar palms (10 radial fan fronds, flanking north/south without blocking the central axis)
  const palmSpots: Array<[number, number, number]> = [
    [146, -74, 24],
    [146, 74, 25],
    [156, -46, 19],
    [158, 48, 20],
    [224, -56, 22],
    [224, 56, 23],
  ];
  const palmTrunkMat = mapped(kit.colosseum, { color: 0x766754, roughness: 0.94 });
  const palmLeafMat = mapped(kit.grass, { color: 0x3b602d, roughness: 0.86 });
  for (const [px, pz, ph] of palmSpots) {
    const pGrp = new THREE.Group();
    pGrp.position.set(px, 0, pz);
    cyl(pGrp, palmTrunkMat, 0.24, 0.44, ph, 0, 0, 0, 7);
    // 10 radiating fan fronds (staggered upper/lower tiers for authentic starburst sugar-palm silhouettes)
    for (let f = 0; f < 10; f++) {
      const ang = (f / 10) * Math.PI * 2;
      const isUpper = f % 2 === 0;
      const frond = new THREE.Mesh(new THREE.ConeGeometry(0.95, 4.4, 4), palmLeafMat);
      frond.scale.set(1.0, 1.0, 0.26);
      frond.position.set(Math.cos(ang) * 1.9, ph + (isUpper ? 1.1 : 0.3), Math.sin(ang) * 1.9);
      frond.rotation.y = -ang;
      frond.rotation.z = isUpper ? -0.95 : -1.32;
      frond.userData.skipLines = true;
      pGrp.add(frond);
    }
    root.add(pGrp);
  }

  // 8.5 Ruin moss growth, fallen weathered boulders, and tree-architecture symbiosis (unevenly distributed for jungle-ruin realism)
  const barkSilverMat = mapped(kit.colosseum, {
    color: 0x766e5f, // Weathered tropical gray-brown bark (blends naturally with sandstone and moss)
    roughness: 0.94,
    bumpScale: 0.34,
    metersPerTile: 3,
  });
  const mossDeepMat = mapped(kit.grass, { color: 0x3f5829, roughness: 0.95, metersPerTile: 3 });
  const mossOliveMat = mapped(kit.grass, { color: 0x587035, roughness: 0.93, metersPerTile: 3 });
  const canopyDarkMat = mapped(kit.grass, { color: 0x2d4e21, roughness: 0.9, metersPerTile: 5 });
  const canopyBrightMat = mapped(kit.grass, { color: 0x497330, roughness: 0.88, metersPerTile: 5 });
  const vineMat = mapped(kit.grass, { color: 0x495f30, roughness: 0.92 });

  // (a) 4 massive strangler figs / ancient trees entwining the masonry (asymmetrically placed, keeping the classic western five-tower sightline clear)
  // 1) SW outer gallery roof & colonnade tree: thick silver-gray buttress roots cascading over barrel tiles, pillars, and plinth
  buildSymbioticAncientTree(root, barkSilverMat, canopyDarkMat, canopyBrightMat, vineMat, {
    x: 127.5,
    baseY: 9.8,
    groundY: 0,
    z: -56,
    trunkH: 13.5,
    leanX: 2.6,
    leanZ: -2.2,
    canopyScale: 1.15,
    rootSpreads: [
      [[0, 10.2, 0], [2.2, 9.4, 0.8], [3.1, 7.6, 1.4], [3.2, 2.2, 1.8], [5.0, 0.2, 2.4]],
      [[0, 10.1, 0], [2.1, 9.2, -1.6], [3.1, 7.5, -2.5], [3.2, 2.1, -3.2], [4.9, 0.2, -4.2]],
      [[0, 10.0, 0], [-2.0, 9.3, 1.8], [-3.0, 7.6, 2.8], [-3.1, 2.2, 3.4], [-4.6, 0.2, 4.6]],
      [[0, 9.9, 0], [-1.8, 9.4, -3.4], [-2.9, 7.5, -4.4], [-3.1, 2.1, -5.0], [-4.4, 0.2, -6.4]],
      [[0, 9.9, 0], [2.0, 9.2, 3.2], [3.1, 7.4, 4.2], [3.2, 2.0, 4.8], [4.8, 0.2, 6.2]],
    ],
  });

  // 2) Second-enclosure NW weathered corner tower tree: roots gripping the redented steps and spilling down the walls
  buildSymbioticAncientTree(root, barkSilverMat, canopyDarkMat, canopyBrightMat, vineMat, {
    x: 65,
    baseY: 22.8,
    groundY: 6.0,
    z: 49,
    trunkH: 10.8,
    leanX: -1.8,
    leanZ: 2.2,
    canopyScale: 0.95,
    rootSpreads: [
      [[0, 23.2, 0], [4.2, 18.0, 2.2], [5.6, 12.2, 3.2], [7.2, 6.2, 4.8]],
      [[0, 23.0, 0], [2.4, 17.6, 4.6], [3.8, 11.8, 5.8], [5.2, 6.2, 7.2]],
      [[0, 22.8, 0], [-4.0, 18.2, 2.8], [-5.2, 12.4, 4.2], [-6.8, 6.2, 5.5]],
      [[0, 22.6, 0], [3.6, 17.4, -3.4], [5.4, 11.6, -4.6], [6.8, 6.2, -5.8]],
    ],
  });

  // 3) SW outer courtyard library tree: leaning against the south roof ridge with buttress roots spreading along the wall base
  buildSymbioticAncientTree(root, barkSilverMat, canopyDarkMat, canopyBrightMat, vineMat, {
    x: 91,
    baseY: 9.2,
    groundY: 0,
    z: -68,
    trunkH: 11.5,
    leanX: -2.4,
    leanZ: -1.8,
    canopyScale: 0.92,
    rootSpreads: [
      [[0, 9.6, 0], [3.6, 6.8, 3.2], [5.2, 3.2, 4.4], [7.0, 0.2, 5.8]],
      [[0, 9.4, 0], [-2.8, 6.4, 3.6], [-4.2, 2.8, 4.8], [-5.8, 0.2, 6.2]],
      [[0, 9.2, 0], [1.6, 6.2, -3.2], [2.8, 2.6, -4.6], [4.4, 0.2, -6.4]],
      [[0, 9.0, 0], [-3.4, 6.0, -2.4], [-4.8, 2.5, -3.8], [-6.4, 0.2, -5.2]],
    ],
  });

  // 4) NE outer gallery corner pavilion tree (echoes jungle-reclaimed ruins in aerial views)
  buildSymbioticAncientTree(root, barkSilverMat, canopyDarkMat, canopyBrightMat, vineMat, {
    x: -85,
    baseY: 10.6,
    groundY: 0,
    z: 92,
    trunkH: 14.5,
    leanX: -2.2,
    leanZ: 2.5,
    canopyScale: 1.2,
    rootSpreads: [
      [[0, 11.2, 0], [-3.8, 8.0, 2.6], [-5.2, 4.2, 3.8], [-7.0, 0.2, 5.4]],
      [[0, 11.0, 0], [3.6, 8.2, 2.8], [5.0, 4.4, 4.2], [6.8, 0.2, 5.6]],
      [[0, 10.8, 0], [-2.6, 7.8, -3.8], [-4.0, 3.8, -5.4], [-5.8, 0.2, -7.2]],
      [[0, 10.6, 0], [2.4, 7.6, -3.6], [3.8, 3.6, -5.2], [5.4, 0.2, -6.8]],
    ],
  });

  // (b) Uneven 3D tropical moss/fern clusters (InstancedMesh on ruined tower tops, gallery eaves, libraries, and damp stair corners)
  const mossSpots: Array<[number, number, number, number, number, number]> = [
    // Second-enclosure ruined tower tops and steps
    [65, 23.4, -49, 4.2, 0.9, 3.8], [62, 16.2, -46, 3.2, 0.7, 2.8],
    [-49, 23.4, 49, 4.6, 1.0, 4.0], [-49, 23.4, -49, 3.8, 0.85, 3.5],
    [65, 23.2, 47, 3.6, 0.85, 3.2],
    // Outer gallery roof and eave moss patches (randomized asymmetric distribution)
    [127.5, 10.1, -68, 4.5, 0.8, 9.5], [127.5, 10.1, -34, 3.8, 0.75, 7.2],
    [127.5, 10.1, 42, 4.2, 0.8, 8.4], [127.5, 10.1, 78, 4.8, 0.9, 10.2],
    [76, 10.1, -93.5, 11.5, 0.85, 4.2], [-18, 10.1, -93.5, 13.0, 0.9, 4.4],
    [-64, 10.1, 93.5, 12.2, 0.85, 4.5], [44, 10.1, 93.5, 9.8, 0.75, 4.0],
    [-87.5, 10.1, -24, 4.4, 0.85, 12.5], [-87.5, 10.1, 52, 4.6, 0.9, 11.0],
    // Second gallery and Preah Poan barrel-roof moss
    [96, 10.1, -22, 9.5, 0.7, 3.4], [96, 10.1, 22, 8.2, 0.65, 3.2],
    [66, 14.8, -26, 3.8, 0.75, 8.5], [-50, 14.8, 18, 4.2, 0.8, 11.2],
    [14, 14.8, -49, 10.5, 0.75, 3.8], [-12, 14.8, 49, 9.0, 0.75, 3.8],
    // Bakan terrace stair edges and library roof moss
    [32, 15.2, -16, 4.2, 0.7, 6.4], [-31, 15.2, 22, 4.5, 0.75, 7.2],
    [96, 9.2, -62, 6.2, 0.85, 4.2], [96, 9.2, 66, 5.4, 0.75, 3.8],
    [45, 13.6, -29, 4.4, 0.7, 3.2], [288, 9.8, -43, 6.8, 0.8, 4.4],
    // Main gopura roof ridges and shaded base corners
    [129, 2.2, -14, 3.2, 0.75, 5.4], [129, 2.2, 15, 2.8, 0.7, 4.8],
  ];
  const mossGeo = new THREE.DodecahedronGeometry(1, 1);
  const mossDeepInst = new THREE.InstancedMesh(mossGeo, mossDeepMat, Math.ceil(mossSpots.length / 2));
  const mossOliveInst = new THREE.InstancedMesh(mossGeo, mossOliveMat, Math.floor(mossSpots.length / 2));
  const mDummy = new THREE.Object3D();
  let di = 0;
  let oi = 0;
  mossSpots.forEach(([mx, my, mz, sx, sy, sz], idx) => {
    mDummy.position.set(mx, my - sy * 0.42, mz);
    mDummy.scale.set(sx * 0.55, sy * 0.28, sz * 0.55);
    mDummy.rotation.set(0, (idx * 1.37) % Math.PI, 0);
    mDummy.updateMatrix();
    if (idx % 2 === 0) {
      mossDeepInst.setMatrixAt(di++, mDummy.matrix);
    } else {
      mossOliveInst.setMatrixAt(oi++, mDummy.matrix);
    }
  });
  mossDeepInst.instanceMatrix.needsUpdate = true;
  mossOliveInst.instanceMatrix.needsUpdate = true;
  mossDeepInst.userData.skipLines = true;
  mossOliveInst.userData.skipLines = true;
  root.add(mossDeepInst, mossOliveInst);

  // (c) Collapsed weathered sandstone blocks scattered around ruined towers, libraries, and gallery bases
  const rubbleSpots: Array<[number, number, number, number, number, number, number]> = [
    [134, 0.45, -52, 1.8, 0.9, 1.3, 0.3], [136, 0.35, -55, 1.4, 0.7, 1.1, 1.1],
    [133, 0.4, -60, 2.1, 0.85, 1.4, -0.5], [104, 0.45, -71, 1.9, 0.9, 1.2, 0.8],
    [88, 0.38, -72, 1.5, 0.75, 1.3, -0.9], [92, 0.42, 72, 1.7, 0.85, 1.2, 0.4],
    [71, 6.45, 54, 1.6, 0.9, 1.2, 0.6], [68, 6.4, 56, 1.3, 0.8, 1.0, -0.7],
    [70, 6.45, -54, 1.8, 0.9, 1.3, 0.2], [-55, 6.4, 53, 1.7, 0.85, 1.2, 1.2],
    [-92, 0.45, 86, 2.2, 0.95, 1.5, 0.5], [-94, 0.38, 90, 1.6, 0.75, 1.2, -0.4],
    [135, 0.4, 24, 1.5, 0.8, 1.1, 0.7], [137, 0.35, -24, 1.4, 0.7, 1.2, -0.6],
  ];
  const rubbleGeo = new THREE.BoxGeometry(1, 1, 1);
  const rubbleInst = new THREE.InstancedMesh(rubbleGeo, carvedStone, rubbleSpots.length);
  rubbleSpots.forEach(([rx, ry, rz, sx, sy, sz, rotY], idx) => {
    mDummy.position.set(rx, ry, rz);
    mDummy.scale.set(sx, sy, sz);
    mDummy.rotation.set((idx % 3 - 1) * 0.08, rotY, ((idx + 1) % 3 - 1) * 0.06);
    mDummy.updateMatrix();
    rubbleInst.setMatrixAt(idx, mDummy.matrix);
  });
  rubbleInst.instanceMatrix.needsUpdate = true;
  rubbleInst.userData.skipLines = true;
  root.add(rubbleInst);

  // 9. Low-angle warm amber wall-grazing light highlighting the central five lotus towers and western causeway, leaving outer galleries in atmospheric silhouette
  const meruTarget = new THREE.Object3D();
  meruTarget.position.set(0, 38, 0);
  root.add(meruTarget);

  const meruSpotW = new THREE.SpotLight(0xffa947, 0, 165, 0.56, 0.55, 1.5);
  meruSpotW.position.set(62, 10, 18);
  meruSpotW.target = meruTarget;

  const meruSpotS = new THREE.SpotLight(0xffb55a, 0, 155, 0.56, 0.55, 1.55);
  meruSpotS.position.set(22, 10, -58);
  meruSpotS.target = meruTarget;

  const causewayLight = new THREE.PointLight(0xffb357, 0, 105, 1.7);
  causewayLight.position.set(160, 10, 0);
  root.add(meruSpotW, meruSpotS, causewayLight);

  root.userData.setNightMode = (isNight: boolean) => {
    meruSpotW.intensity = isNight ? 1450 : 0.0;
    meruSpotS.intensity = isNight ? 1100 : 0.0;
    causewayLight.intensity = isNight ? 320 : 0.0;
    doorGlowMat.emissiveIntensity = isNight ? 1.75 : 0.0;
    for (const m of [carvedStone, roofStone, basReliefMat]) {
      m.emissive.setHex(0x000000);
      m.emissiveIntensity = 0.0;
    }
  };

  return root;
}
