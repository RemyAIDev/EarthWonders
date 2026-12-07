import * as THREE from "three";
import { type SurfaceKit } from "../surfaces";

/**
 * Procedurally generates a Kuala Lumpur tropical sky-cloud-skyline equirectangular environment map
 * Enhances sky brightness gradients so Merdeka 118's angled diamond facets catch crisp cool/warm silver-blue contrast
 */
function makeKLGlassEnvMap(): THREE.CanvasTexture {
  const w = 512;
  const h = 256;
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const g = c.getContext("2d")!;

  const grad = g.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0.0, "#0f2d6b");
  grad.addColorStop(0.18, "#2563eb");
  grad.addColorStop(0.36, "#93c5fd");
  grad.addColorStop(0.47, "#f0f9ff");
  grad.addColorStop(0.51, "#ffffff");
  grad.addColorStop(0.55, "#94a3b8");
  grad.addColorStop(0.68, "#334155");
  grad.addColorStop(0.85, "#1e293b");
  grad.addColorStop(1.0, "#0f172a");
  g.fillStyle = grad;
  g.fillRect(0, 0, w, h);

  const sun = g.createRadialGradient(w * 0.28, h * 0.22, 6, w * 0.28, h * 0.22, 120);
  sun.addColorStop(0.0, "rgba(255, 255, 255, 0.98)");
  sun.addColorStop(0.32, "rgba(224, 242, 254, 0.62)");
  sun.addColorStop(1.0, "rgba(224, 242, 254, 0.0)");
  g.fillStyle = sun;
  g.fillRect(0, 0, w, h);

  g.fillStyle = "rgba(255, 255, 255, 0.38)";
  for (let i = 0; i < 6; i++) {
    const cx = (i * 92 + 40) % w;
    const cy = h * (0.37 + (i % 2) * 0.05);
    g.beginPath();
    g.ellipse(cx, cy, 48 + (i % 3) * 18, 9 + (i % 2) * 5, 0, 0, Math.PI * 2);
    g.fill();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.mapping = THREE.EquirectangularReflectionMapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Procedurally generates Merdeka 118 Songket diamond-facet glass curtain wall textures
 * - Day: high-contrast blue-silver glazing, dark horizontal spandrel bands, and subtle Malay Songket diamond weave pattern
 * - Night: deep obsidian glass with sparse office/hotel pinpoint interior window lights
 */
function makeMerdekaFacadeTextures(): {
  dayMap: THREE.CanvasTexture;
  nightEmissiveMap: THREE.CanvasTexture;
} {
  const sz = 512;

  const dc = document.createElement("canvas");
  dc.width = sz;
  dc.height = sz;
  const dg = dc.getContext("2d")!;

  const baseGrad = dg.createLinearGradient(0, 0, sz, sz);
  baseGrad.addColorStop(0, "#6898c8");
  baseGrad.addColorStop(0.5, "#4271a0");
  baseGrad.addColorStop(1, "#294d78");
  dg.fillStyle = baseGrad;
  dg.fillRect(0, 0, sz, sz);

  const floors = 10;
  const fh = sz / floors;
  let seed = 1180118;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  for (let f = 0; f < floors; f++) {
    const y0 = f * fh;
    const shade = 0.90 + rand() * 0.20;
    dg.fillStyle = `rgba(${Math.round(122 * shade)}, ${Math.round(176 * shade)}, ${Math.round(226 * shade)}, 0.34)`;
    dg.fillRect(0, y0 + 10, sz, fh - 12);

    // Dark horizontal shadow spandrel bands
    dg.fillStyle = "rgba(15, 32, 54, 0.68)";
    dg.fillRect(0, y0, sz, 9);
    dg.fillStyle = "rgba(224, 240, 255, 0.42)";
    dg.fillRect(0, y0 + 9, sz, 2);
  }

  // Vertical anodized silver-aluminum mullions
  for (let x = 0; x < sz; x += 16) {
    dg.fillStyle = x % 64 === 0 ? "rgba(232, 242, 252, 0.48)" : "rgba(186, 212, 235, 0.24)";
    dg.fillRect(x, 0, x % 64 === 0 ? 2 : 1, sz);
  }

  // Traditional Malay Songket diamond/diagonal woven motif overlay (4x4 diamond grid + nested silver-white diamonds)
  const cell = sz / 4;
  for (let r = 0; r < 4; r++) {
    for (let c = 0; c < 4; c++) {
      const cx = (c + 0.5) * cell;
      const cy = (r + 0.5) * cell;
      const rx = cell * 0.48;
      const ry = cell * 0.48;

      // Subtle alternating reflective diamond sheen (evoking woven Songket luster)
      dg.fillStyle = (r + c) % 2 === 0 ? "rgba(218, 238, 255, 0.16)" : "rgba(14, 34, 62, 0.16)";
      dg.beginPath();
      dg.moveTo(cx, cy - ry);
      dg.lineTo(cx + rx, cy);
      dg.lineTo(cx, cy + ry);
      dg.lineTo(cx - rx, cy);
      dg.closePath();
      dg.fill();

      // Outer diamond silver-white diagonal ribs
      dg.strokeStyle = "rgba(230, 244, 255, 0.44)";
      dg.lineWidth = 2.4;
      dg.stroke();

      // Nested double Songket inner diamond motif
      dg.strokeStyle = "rgba(210, 232, 252, 0.30)";
      dg.lineWidth = 1.4;
      dg.beginPath();
      dg.moveTo(cx, cy - ry * 0.52);
      dg.lineTo(cx + rx * 0.52, cy);
      dg.lineTo(cx, cy + ry * 0.52);
      dg.lineTo(cx - rx * 0.52, cy);
      dg.closePath();
      dg.stroke();
    }
  }

  const dayMap = new THREE.CanvasTexture(dc);
  dayMap.wrapS = THREE.RepeatWrapping;
  dayMap.wrapT = THREE.RepeatWrapping;
  dayMap.colorSpace = THREE.SRGBColorSpace;

  // Nighttime interior window lights (sparse office/hotel pinpoint glow)
  const nc = document.createElement("canvas");
  nc.width = sz;
  nc.height = sz;
  const ng = nc.getContext("2d")!;
  ng.fillStyle = "#000000";
  ng.fillRect(0, 0, sz, sz);

  for (let f = 0; f < floors; f++) {
    const y0 = f * fh;
    for (let col = 0; col < 16; col++) {
      if (rand() < 0.16) {
        const span = rand() < 0.68 ? 1 : rand() < 0.85 ? 2 : 3;
        const warm = rand() < 0.72;
        const alpha = 0.48 + rand() * 0.46;
        ng.fillStyle = warm
          ? `rgba(255, 224, 172, ${alpha.toFixed(2)})`
          : `rgba(204, 232, 255, ${alpha.toFixed(2)})`;
        for (let s = 0; s < span && col + s < 16; s++) {
          const wx = (col + s) * 32 + 4;
          ng.fillRect(wx, y0 + 15, 24, fh - 24);
        }
        col += span - 1;
      }
    }
  }

  const nightEmissiveMap = new THREE.CanvasTexture(nc);
  nightEmissiveMap.wrapS = THREE.RepeatWrapping;
  nightEmissiveMap.wrapT = THREE.RepeatWrapping;
  nightEmissiveMap.colorSpace = THREE.SRGBColorSpace;

  return { dayMap, nightEmissiveMap };
}

/** Lightweight structural ridge accumulator: merges all diamond-facet metal ribs and night LED edge strips into a single draw call */
class RidgeAccumulator {
  private positions: number[] = [];
  private normals: number[] = [];
  private indices: number[] = [];
  private static readonly BASE_BOX = new THREE.BoxGeometry(1, 1, 1);
  private static readonly UP = new THREE.Vector3(0, 1, 0);

  addSegment(a: THREE.Vector3, b: THREE.Vector3, width: number, depth = width) {
    const dir = new THREE.Vector3().subVectors(b, a);
    const len = dir.length();
    if (len < 0.05) return;
    dir.multiplyScalar(1 / len);
    const mid = new THREE.Vector3().addVectors(a, b).multiplyScalar(0.5);
    const q = new THREE.Quaternion().setFromUnitVectors(RidgeAccumulator.UP, dir);
    const m = new THREE.Matrix4().compose(mid, q, new THREE.Vector3(1, 1, 1));
    const nm = new THREE.Matrix3().getNormalMatrix(m);

    const base = RidgeAccumulator.BASE_BOX;
    const pos = base.getAttribute("position") as THREE.BufferAttribute;
    const norm = base.getAttribute("normal") as THREE.BufferAttribute;
    const idx = base.getIndex()!;
    const offset = this.positions.length / 3;
    const v = new THREE.Vector3();
    const n = new THREE.Vector3();

    for (let i = 0; i < pos.count; i++) {
      v.set(pos.getX(i) * width, pos.getY(i) * len, pos.getZ(i) * depth).applyMatrix4(m);
      this.positions.push(v.x, v.y, v.z);
      n.set(norm.getX(i), norm.getY(i), norm.getZ(i)).applyMatrix3(nm).normalize();
      this.normals.push(n.x, n.y, n.z);
    }
    for (let i = 0; i < idx.count; i++) {
      this.indices.push(offset + idx.getX(i));
    }
  }

  toMesh(mat: THREE.Material): THREE.Mesh {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(this.positions, 3));
    geo.setAttribute("normal", new THREE.Float32BufferAttribute(this.normals, 3));
    geo.setIndex(this.indices);
    return new THREE.Mesh(geo, mat);
  }
}

/**
 * Triangulates quads between adjacent profile rings into flat-shaded diamond facets,
 * baking per-facet crystalline vertexColors from true 3D face normals so adjacent facets show
 * crisp silver-blue vs. deep-cobalt contrast even under high midday sun.
 */
function buildFacetedShellGeometry(
  rings: THREE.Vector3[][],
  diagModes: number[],
  uvTileMeters = 42,
  withCrystalColors = true,
): THREE.BufferGeometry {
  const positions: number[] = [];
  const uvs: number[] = [];
  const colors: number[] = [];
  const ab = new THREE.Vector3();
  const ac = new THREE.Vector3();
  const triN = new THREE.Vector3();
  const keyDir = new THREE.Vector3(0.55, 0.72, 0.42).normalize();
  const cTmp = new THREE.Color();

  const pushOutwardTri = (
    a: THREE.Vector3,
    b: THREE.Vector3,
    c: THREE.Vector3,
    u0: number,
    u1: number,
    u2: number,
    cx: number,
    cz: number,
    facetIndex: number,
  ) => {
    ab.subVectors(b, a);
    ac.subVectors(c, a);
    triN.crossVectors(ab, ac);
    const mx = (a.x + b.x + c.x) / 3 - cx;
    const mz = (a.z + b.z + c.z) / 3 - cz;

    let flipped = false;
    if (triN.x * mx + triN.z * mz < 0) {
      flipped = true;
      triN.negate();
    }
    triN.normalize();

    if (flipped) {
      positions.push(a.x, a.y, a.z, c.x, c.y, c.z, b.x, b.y, b.z);
      uvs.push(
        u0 / uvTileMeters, a.y / uvTileMeters,
        u2 / uvTileMeters, c.y / uvTileMeters,
        u1 / uvTileMeters, b.y / uvTileMeters,
      );
    } else {
      positions.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z);
      uvs.push(
        u0 / uvTileMeters, a.y / uvTileMeters,
        u1 / uvTileMeters, b.y / uvTileMeters,
        u2 / uvTileMeters, c.y / uvTileMeters,
      );
    }

    if (withCrystalColors) {
      // Combine normal pitch (sky-facing brighter silver-white, ground-facing deeper cobalt), azimuth lighting, and alternating facet contrast
      const skyDot = THREE.MathUtils.clamp(triN.y * 2.8, -0.45, 0.45);
      const sunDot = triN.dot(keyDir);
      const altBias = (facetIndex % 2 === 0 ? 0.08 : -0.07);
      const lum = THREE.MathUtils.clamp(0.76 + skyDot * 0.55 + sunDot * 0.28 + altBias, 0.42, 1.18);
      // Bright facets shift crisp silver-blue; shaded facets shift deep ocean steel-blue for crystalline diamond relief
      const r = THREE.MathUtils.clamp(0.68 * lum + Math.max(0, lum - 0.85) * 0.45, 0.28, 1.0);
      const g = THREE.MathUtils.clamp(0.84 * lum + Math.max(0, lum - 0.85) * 0.32, 0.40, 1.0);
      const bl = THREE.MathUtils.clamp(0.98 * lum, 0.56, 1.0);
      cTmp.setRGB(r, g, bl);
      colors.push(cTmp.r, cTmp.g, cTmp.b, cTmp.r, cTmp.g, cTmp.b, cTmp.r, cTmp.g, cTmp.b);
    }
  };

  let facetCounter = 0;
  for (let r = 0; r < rings.length - 1; r++) {
    const bot = rings[r];
    const top = rings[r + 1];
    const n = bot.length;
    let cx = 0;
    let cz = 0;
    for (let k = 0; k < n; k++) {
      cx += (bot[k].x + top[k].x) / (2 * n);
      cz += (bot[k].z + top[k].z) / (2 * n);
    }
    let arcAcc = 0;

    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      const b0 = bot[i];
      const b1 = bot[j];
      const t0 = top[i];
      const t1 = top[j];
      const segW = b0.distanceTo(b1);
      const uA = arcAcc;
      const uB = arcAcc + segW;
      arcAcc = uB;

      // Alternating diagonal triangulation reproducing Merdeka 118's large Songket diamond facet rhythm
      const flip = ((i + diagModes[r]) % 2) === 0;
      if (flip) {
        pushOutwardTri(b0, b1, t1, uA, uB, uB, cx, cz, facetCounter++);
        pushOutwardTri(b0, t1, t0, uA, uB, uA, cx, cz, facetCounter++);
      } else {
        pushOutwardTri(b0, b1, t0, uA, uB, uA, cx, cz, facetCounter++);
        pushOutwardTri(b1, t1, t0, uB, uB, uA, cx, cz, facetCounter++);
      }
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  if (withCrystalColors) {
    geo.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
  }
  geo.computeVertexNormals();
  return geo;
}

/**
 * Merdeka 118 (Menara Merdeka 118, Kuala Lumpur, Malaysia)
 * Total height 678.9 m (world's second-tallest building, tallest in Southeast Asia):
 * - 1:1 scale: 518.2 m sculpted diamond-polyhedron glass main tower (118 floors) + 160.7 m eccentric faceted spire
 * - 6 deep Songket origami-diamond faceted tiers + per-face crystalline normal shading + crisp silver-white aluminum ridge frame
 * - Night mode: dark obsidian glass, sparse pinpoint interior lights, and restrained ridge LEDs with no external floodlights
 */
export function createMerdeka118(_kit: SurfaceKit): THREE.Group {
  const root = new THREE.Group();
  root.name = "merdeka118";

  const envMap = makeKLGlassEnvMap();
  const { dayMap, nightEmissiveMap } = makeMerdekaFacadeTextures();

  // Main diamond-facet curtain wall material (vertexColors enabled for crisp adjacent facet contrast)
  const glassMat = new THREE.MeshPhysicalMaterial({
    map: dayMap,
    emissiveMap: nightEmissiveMap,
    emissive: new THREE.Color(0xfff1d6),
    emissiveIntensity: 0.0,
    color: 0xffffff,
    vertexColors: true,
    roughness: 0.14,
    metalness: 0.36,
    clearcoat: 1.0,
    clearcoatRoughness: 0.06,
    envMap,
    envMapIntensity: 1.55,
    flatShading: true,
  });

  // Upper observation deck and dark mechanical louver glass band
  const skyDeckMat = new THREE.MeshPhysicalMaterial({
    color: 0x2d5882,
    emissive: new THREE.Color(0xdbeafe),
    emissiveIntensity: 0.0,
    roughness: 0.12,
    metalness: 0.38,
    clearcoat: 1.0,
    envMap,
    envMapIntensity: 1.5,
  });

  // Eccentric spire blue-silver faceted steel-aluminum cladding
  const spireFacetMat = new THREE.MeshPhysicalMaterial({
    color: 0xdce8f4,
    vertexColors: true,
    roughness: 0.22,
    metalness: 0.58,
    clearcoat: 0.72,
    envMap,
    envMapIntensity: 1.45,
    flatShading: true,
  });

  // Crisp anodized silver-white aluminum ridge frame (clearly defines large Songket diamond facets without darkening at distance)
  const ridgeMat = new THREE.MeshStandardMaterial({
    color: 0xf1f6fc,
    roughness: 0.24,
    metalness: 0.42,
    emissive: new THREE.Color(0xe0f2fe),
    emissiveIntensity: 0.16,
  });

  // Ground-level faceted entrance lobby canopy
  const canopyMat = new THREE.MeshPhysicalMaterial({
    color: 0x325172,
    roughness: 0.18,
    metalness: 0.35,
    clearcoat: 0.9,
    envMap,
    envMapIntensity: 1.25,
    flatShading: true,
  });

  // 1. Build 6 deeply sculpted diamond-origami profile rings (y = 0 ~ 518.2 m)
  // Amplify midPush relief (+8.2 / -5.4 / +8.5 / -5.2 / +6.2) with alternating twist so diamond facets read clearly in midday light
  interface RingSpec {
    y: number;
    hx: number;
    hz: number;
    midPushX: number;
    midPushZ: number;
    shiftX: number;
    shiftZ: number;
    twist: number;
  }

  const ringSpecs: RingSpec[] = [
    // Ground base: broad octagonal-diamond footprint grounded directly at y = 0
    { y: 0.0,   hx: 37.5, hz: 35.5, midPushX: 7.5,  midPushZ: 7.0,  shiftX: 0.0,  shiftZ: 0.0,  twist: 0.0 },
    // Lower dramatic inward diamond fold (y = 96 m)
    { y: 96.0,  hx: 34.0, hz: 32.0, midPushX: -5.2, midPushZ: 7.2,  shiftX: -0.4, shiftZ: 0.2,  twist: 0.035 },
    // Lower-mid outward diamond shoulder (y = 192 m)
    { y: 192.0, hx: 30.2, hz: 28.5, midPushX: 7.8,  midPushZ: -4.8, shiftX: -0.9, shiftZ: 0.4,  twist: -0.035 },
    // Upper-mid inward pinch facet (y = 290 m)
    { y: 290.0, hx: 27.8, hz: 26.2, midPushX: -5.0, midPushZ: 7.6,  shiftX: -1.2, shiftZ: 0.5,  twist: 0.04 },
    // Prominent upper outward diamond shoulder (y = 392 m)
    { y: 392.0, hx: 30.0, hz: 26.0, midPushX: 7.2,  midPushZ: -4.4, shiftX: -0.8, shiftZ: 0.3,  twist: -0.03 },
    // Top observation crown shoulder (y = 512 m)
    { y: 512.0, hx: 22.8, hz: 20.5, midPushX: -3.2, midPushZ: 4.5,  shiftX: -0.4, shiftZ: 0.2,  twist: 0.0 },
  ];

  const rings: THREE.Vector3[][] = ringSpecs.map((rs) => {
    const raw: Array<[number, number]> = [
      [-rs.hx, -rs.hz],
      [0, -(rs.hz + rs.midPushZ)],
      [rs.hx, -rs.hz],
      [rs.hx + rs.midPushX, 0],
      [rs.hx, rs.hz],
      [0, rs.hz + rs.midPushZ],
      [-rs.hx, rs.hz],
      [-(rs.hx + rs.midPushX), 0],
    ];
    const ct = Math.cos(rs.twist);
    const st = Math.sin(rs.twist);
    return raw.map(([px, pz]) => {
      const rx = px * ct - pz * st + rs.shiftX;
      const rz = px * st + pz * ct + rs.shiftZ;
      return new THREE.Vector3(rx, rs.y, rz);
    });
  });

  // Asymmetric sloped crown cut (west holds 518.2 m flat viewing crown; east rises to 524 m to receive the eccentric spire)
  const crownRing = rings[rings.length - 1].map((v) => {
    const dy = v.x < -10 ? 11.5 : v.x > 10 ? 4.8 : 2.2;
    return new THREE.Vector3(v.x * 0.94, v.y + dy, v.z * 0.94);
  });
  rings.push(crownRing);

  const diagModes = [0, 1, 0, 1, 0, 1];
  const shellGeo = buildFacetedShellGeometry(rings, diagModes, 58, true);
  const shellMesh = new THREE.Mesh(shellGeo, glassMat);
  shellMesh.userData.keepUv = true;
  shellMesh.userData.skipLines = true;
  root.add(shellMesh);

  // Top cap (asymmetric faceted polygonal roof)
  const capPositions: number[] = [];
  const capColors: number[] = [];
  const capCenter = new THREE.Vector3(-1.0, 519.0, 0.2);
  for (let i = 0; i < crownRing.length; i++) {
    const a = crownRing[i];
    const b = crownRing[(i + 1) % crownRing.length];
    capPositions.push(capCenter.x, capCenter.y, capCenter.z, b.x, b.y, b.z, a.x, a.y, a.z);
    const shade = i % 2 === 0 ? 0.72 : 0.56;
    capColors.push(shade * 0.85, shade * 0.94, shade, shade * 0.85, shade * 0.94, shade, shade * 0.85, shade * 0.94, shade);
  }
  const capGeo = new THREE.BufferGeometry();
  capGeo.setAttribute("position", new THREE.Float32BufferAttribute(capPositions, 3));
  capGeo.setAttribute("color", new THREE.Float32BufferAttribute(capColors, 3));
  capGeo.computeVertexNormals();
  const capMesh = new THREE.Mesh(capGeo, spireFacetMat);
  capMesh.userData.skipLines = true;
  root.add(capMesh);

  // 2. Upper double-height panoramic glass observation band (The View at 118, west crown y = 500 ~ 514 m)
  const obsBand = new THREE.Mesh(new THREE.BoxGeometry(24.5, 9.6, 34.0), skyDeckMat);
  obsBand.position.set(10.5, 507.5, 0.2);
  obsBand.userData.skipLines = true;
  root.add(obsBand);

  // 3. 8.4 km architectural ridge frame and Songket diamond aluminum ribs (1.15-1.45 m thick for crisp distant readability)
  const ridgeAcc = new RidgeAccumulator();
  for (let r = 0; r < rings.length - 1; r++) {
    const bot = rings[r];
    const top = rings[r + 1];
    const n = bot.length;
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      const isCorner = i % 2 === 0;
      ridgeAcc.addSegment(bot[i], top[i], isCorner ? 1.45 : 1.05);

      // Tiered horizontal diamond belt ridges
      if (r >= 1 && r <= 4) {
        ridgeAcc.addSegment(bot[i], bot[j], 1.15);
      }
      if (r === rings.length - 2) {
        ridgeAcc.addSegment(top[i], top[j], 1.35);
      }

      // Signature diagonal diamond fold lines (Songket V/X geometric ridges)
      const flip = ((i + diagModes[r]) % 2) === 0;
      if (flip) {
        ridgeAcc.addSegment(bot[i], top[j], 1.18);
      } else {
        ridgeAcc.addSegment(bot[j], top[i], 1.18);
      }
    }
  }
  const ridgeMesh = ridgeAcc.toMesh(ridgeMat);
  ridgeMesh.userData.skipLines = true;
  root.add(ridgeMesh);

  // 4. 160.7 m eccentric asymmetric faceted spire (y = 510 ~ 678.9 m, positioned ESE at x = -13.5, z = 2.5)
  const spX = -13.5;
  const spZ = 2.5;
  const spireRingSpecs: Array<[number, number, number, number]> = [
    [508.0, 9.2, 8.0, 0.0],
    [538.0, 6.4, 5.6, 0.22],
    [568.0, 5.1, 4.5, -0.08], // Subtle diamond bulge for the 566 m highest spire observation deck
    [604.0, 3.3, 2.9, 0.26],
    [644.0, 1.9, 1.7, 0.0],
    [678.9, 0.50, 0.50, 0.0],
  ];
  const spireRings: THREE.Vector3[][] = spireRingSpecs.map(([y, rx, rz, tw]) => {
    const pts: THREE.Vector3[] = [];
    for (let k = 0; k < 6; k++) {
      const a = (k / 6) * Math.PI * 2 + tw;
      const mod = k % 2 === 0 ? 1.0 : 0.72;
      pts.push(new THREE.Vector3(spX + Math.cos(a) * rx * mod, y, spZ + Math.sin(a) * rz * mod));
    }
    return pts;
  });
  const spireGeo = buildFacetedShellGeometry(spireRings, [0, 1, 0, 1, 0], 24, true);
  const spireMesh = new THREE.Mesh(spireGeo, spireFacetMat);
  spireMesh.userData.skipLines = true;
  root.add(spireMesh);

  // Three main silver-white LED ridge strips along the spire
  const spireRidgeAcc = new RidgeAccumulator();
  for (let r = 0; r < spireRings.length - 1; r++) {
    for (const k of [0, 2, 4]) {
      spireRidgeAcc.addSegment(spireRings[r][k], spireRings[r + 1][k], 0.75);
    }
  }
  const spireRidgeMesh = spireRidgeAcc.toMesh(ridgeMat);
  spireRidgeMesh.userData.skipLines = true;
  root.add(spireRidgeMesh);

  // Red aviation obstruction beacon at 678.9 m spire tip
  const beaconMat = new THREE.MeshStandardMaterial({
    color: 0xff3b30,
    emissive: new THREE.Color(0xff2d20),
    emissiveIntensity: 0.35,
    roughness: 0.2,
  });
  const beacon = new THREE.Mesh(new THREE.SphereGeometry(1.15, 10, 8), beaconMat);
  beacon.position.set(spX, 679.4, spZ);
  beacon.userData.skipLines = true;
  root.add(beacon);

  // 5. Ground-level triangular faceted lobby canopy (seated directly at y = 0 with no artificial base pad)
  const lobbyBase: THREE.Vector3[] = [
    new THREE.Vector3(24, 0, -28),
    new THREE.Vector3(54, 0, -14),
    new THREE.Vector3(46, 0, 22),
    new THREE.Vector3(18, 0, 24),
  ];
  const lobbyTop: THREE.Vector3[] = [
    new THREE.Vector3(28, 22, -16),
    new THREE.Vector3(38, 17, -6),
    new THREE.Vector3(34, 18, 12),
    new THREE.Vector3(22, 24, 14),
  ];
  const lobbyGeo = buildFacetedShellGeometry([lobbyBase, lobbyTop], [0], 24, false);
  const lobbyMesh = new THREE.Mesh(lobbyGeo, canopyMat);
  lobbyMesh.userData.skipLines = true;
  root.add(lobbyMesh);

  const lCapPos = [
    lobbyTop[0].x, lobbyTop[0].y, lobbyTop[0].z,
    lobbyTop[1].x, lobbyTop[1].y, lobbyTop[1].z,
    lobbyTop[2].x, lobbyTop[2].y, lobbyTop[2].z,
    lobbyTop[0].x, lobbyTop[0].y, lobbyTop[0].z,
    lobbyTop[2].x, lobbyTop[2].y, lobbyTop[2].z,
    lobbyTop[3].x, lobbyTop[3].y, lobbyTop[3].z,
  ];
  const lCapGeo = new THREE.BufferGeometry();
  lCapGeo.setAttribute("position", new THREE.Float32BufferAttribute(lCapPos, 3));
  lCapGeo.computeVertexNormals();
  canopyMat.side = THREE.DoubleSide;
  const lCapMesh = new THREE.Mesh(lCapGeo, canopyMat);
  lCapMesh.userData.skipLines = true;
  root.add(lCapMesh);

  // 6. Night mode: dark obsidian glass, sparse office/hotel pinpoint lights, and restrained ridge LEDs (no external floodlights)
  root.userData.setNightMode = (isNight: boolean) => {
    glassMat.color.setHex(isNight ? 0x0e1622 : 0xffffff);
    glassMat.emissiveIntensity = isNight ? 1.35 : 0.0;
    glassMat.envMapIntensity = isNight ? 0.10 : 1.55;
    skyDeckMat.color.setHex(isNight ? 0x121d2b : 0x2d5882);
    skyDeckMat.emissiveIntensity = isNight ? 0.65 : 0.0;
    skyDeckMat.envMapIntensity = isNight ? 0.14 : 1.5;
    spireFacetMat.color.setHex(isNight ? 0x16202e : 0xdce8f4);
    spireFacetMat.envMapIntensity = isNight ? 0.14 : 1.45;
    canopyMat.color.setHex(isNight ? 0x0f1824 : 0x325172);
    canopyMat.envMapIntensity = isNight ? 0.12 : 1.25;
    ridgeMat.color.setHex(isNight ? 0x94a3b8 : 0xf1f6fc);
    ridgeMat.emissiveIntensity = isNight ? 0.85 : 0.16;
    beaconMat.emissiveIntensity = isNight ? 3.5 : 0.35;
  };

  return root;
}
