import * as THREE from "three";
import { type SurfaceKit } from "../surfaces";

/**
 * New Century Global Center (Chengdu) undulating cornice height curve (uniform on all 4 faces: high center, upturned corners):
 * - u = 0 (facade midpoint): ~82m full crest
 * - |u| = 0.5 (mid-wing trough): ~69.4m graceful valley
 * - |u| = 1.0 (four upturned corners): ~100m soaring wingtip peaks
 */
function eaveWaveY(u: number): number {
  const a = Math.min(1, Math.abs(u));
  const w = 0.5 + 0.5 * Math.cos(a * Math.PI * 2);
  return 66.0 + 16.0 * w + 18.0 * Math.pow(a, 2.4);
}

/**
 * Generates daytime silver-blue diagrid glass curtain-wall texture (diagonal steel lattice shadows + 18 horizontal floor slabs)
 */
function makeGlobalCenterDayTexture(): THREE.CanvasTexture {
  const w = 1024;
  const h = 512;
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const g = c.getContext("2d")!;

  // Clear-sky silver-blue reflective insulated glass base
  const bg = g.createLinearGradient(0, 0, 0, h);
  bg.addColorStop(0.0, "#b8d6ea");
  bg.addColorStop(0.45, "#7fa9c9");
  bg.addColorStop(1.0, "#567e9e");
  g.fillStyle = bg;
  g.fillRect(0, 0, w, h);

  // 18 crisp horizontal floor spandrels and reflective glass bands
  const floors = 18;
  const fh = h / floors;
  for (let f = 0; f < floors; f++) {
    const y = f * fh;
    g.fillStyle = "rgba(236, 244, 250, 0.72)";
    g.fillRect(0, y, w, 3.2);
    g.fillStyle = "rgba(26, 52, 78, 0.24)";
    g.fillRect(0, y + 3.2, w, 2.0);
  }

  // Spaced vertical curtain-wall mullion divisions
  g.fillStyle = "rgba(230, 240, 248, 0.36)";
  for (let x = 0; x < w; x += 24) {
    g.fillRect(x, 0, 1.5, h);
  }

  // Iconic large-scale exterior diagonal steel diagrid shadow bands
  g.strokeStyle = "rgba(38, 62, 86, 0.34)";
  g.lineWidth = 4.5;
  const step = 128;
  for (let x = -h; x < w + h; x += step) {
    g.beginPath();
    g.moveTo(x, 0);
    g.lineTo(x + h, h);
    g.stroke();

    g.beginPath();
    g.moveTo(x + h, 0);
    g.lineTo(x, h);
    g.stroke();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.anisotropy = 4;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Generates sparse nighttime office & InterContinental Hotel interior window-light texture for north/south/west facades:
 * - Deep obsidian glass base
 * - Restrained sparse warm-white/champagne office suites and guest rooms (~12-14% lit ratio)
 */
function makeGlobalCenterNightOfficeTexture(): THREE.CanvasTexture {
  const w = 1024;
  const h = 512;
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const g = c.getContext("2d")!;

  g.fillStyle = "#040811";
  g.fillRect(0, 0, w, h);

  let seed = 141414;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  const floors = 18;
  const fh = h / floors;
  const cols = 48;
  const cw = w / cols;

  for (let f = 1; f < floors - 1; f++) {
    const y = f * fh;
    // ~35% of floors completely dark for realistic late-night office tower contrast
    if (rand() < 0.35) continue;

    // Only 2-4 scattered lit office suites or guest rooms per floor (1-3 windows wide each, ~12% overall lit ratio)
    const suites = 2 + Math.floor(rand() * 3);
    for (let s = 0; s < suites; s++) {
      const startCol = Math.floor(rand() * cols);
      const span = 1 + Math.floor(rand() * 3);
      const toneRoll = rand();
      const colStr =
        toneRoll < 0.65
          ? "rgba(255, 224, 166, 0.85)"
          : toneRoll < 0.90
            ? "rgba(255, 244, 214, 0.78)"
            : "rgba(210, 234, 255, 0.68)";
      g.fillStyle = colStr;
      for (let k = 0; k < span; k++) {
        const col = (startCol + k) % cols;
        g.fillRect(col * cw + 3, y + 7, cw - 6, fh - 13);
      }
    }
  }

  // Dark horizontal floor spandrel bands and vertical mullions preserving clean architectural proportions
  g.fillStyle = "#040811";
  for (let f = 0; f < floors; f++) {
    g.fillRect(0, f * fh, w, 6);
  }
  for (let col = 0; col < cols; col++) {
    g.fillRect(Math.round(col * cw), 0, 2.5, h);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.anisotropy = 4;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Generates full-facade giant LED media light-show texture for the east Tianfu Avenue facade:
 * - Deep night-blue/indigo dynamic media canvas + flowing ocean-wave ribbons + bold "I heart CD" landmark lettering + LED matrix grid
 */
function makeEastLedScreenTexture(): THREE.CanvasTexture {
  const w = 1024;
  const h = 512;
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const g = c.getContext("2d")!;

  // Deep urban night blue-violet media canvas
  const bg = g.createLinearGradient(0, 0, w, h);
  bg.addColorStop(0.0, "#050b1d");
  bg.addColorStop(0.28, "#0f1e4f");
  bg.addColorStop(0.55, "#1d2b73");
  bg.addColorStop(0.80, "#102157");
  bg.addColorStop(1.0, "#050b1d");
  g.fillStyle = bg;
  g.fillRect(0, 0, w, h);

  // Flowing luminous wave ribbons (echoing the marine theme and wave roof)
  for (let band = 0; band < 4; band++) {
    g.beginPath();
    const baseY = h * (0.28 + band * 0.16);
    g.moveTo(0, baseY);
    for (let x = 0; x <= w; x += 32) {
      const wave = Math.sin((x / w) * Math.PI * 4 + band * 1.1) * 28;
      g.lineTo(x, baseY + wave);
    }
    g.strokeStyle =
      band % 2 === 0 ? "rgba(56, 189, 248, 0.58)" : "rgba(168, 85, 247, 0.48)";
    g.lineWidth = 10 - band * 1.5;
    g.stroke();
  }

  // Sparkling starfield light dots
  let seed = 8899;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  for (let i = 0; i < 90; i++) {
    const px = rand() * w;
    const py = rand() * h * 0.85;
    const r = 2 + rand() * 5;
    const rad = g.createRadialGradient(px, py, 0, px, py, r * 3);
    rad.addColorStop(0, "rgba(224, 242, 254, 0.88)");
    rad.addColorStop(1, "rgba(56, 189, 248, 0.0)");
    g.fillStyle = rad;
    g.fillRect(px - r * 3, py - r * 3, r * 6, r * 6);
  }

  // Giant east-facade LED lettering "I heart CD" (horizontally pre-compressed for the 500m x 75m ultra-wide facade so rendered proportions stay crisp)
  const drawScaledText = (text: string, cx: number, cy: number) => {
    g.save();
    g.translate(cx, cy);
    g.scale(0.38, 1.0);
    g.font = "bold 148px sans-serif";
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.shadowColor = "#38bdf8";
    g.shadowBlur = 20;
    g.fillStyle = "rgba(240, 249, 255, 0.96)";
    g.fillText(text, 0, 0);
    g.restore();
  };
  drawScaledText("I", w * 0.21, h * 0.48);
  drawScaledText("CD", w * 0.76, h * 0.48);

  // Vector glowing red heart (matching horizontal pre-compression for balanced proportions)
  g.save();
  g.translate(w * 0.30, h * 0.475);
  g.scale(0.38, 1.0);
  const hs = 70;
  g.shadowColor = "#ff2d55";
  g.shadowBlur = 26;
  g.fillStyle = "#ff2d55";
  g.beginPath();
  g.moveTo(0, hs * 0.78);
  g.bezierCurveTo(-hs * 1.15, hs * 0.08, -hs * 1.05, -hs * 0.85, 0, -hs * 0.3);
  g.bezierCurveTo(hs * 1.05, -hs * 0.85, hs * 1.15, hs * 0.08, 0, hs * 0.78);
  g.closePath();
  g.fill();
  g.restore();

  // Horizontal LED light-strip raster texture aligning the giant media screen with curtain-wall floors
  g.fillStyle = "rgba(4, 9, 22, 0.42)";
  for (let y = 0; y < h; y += 8) {
    g.fillRect(0, y, w, 3);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.anisotropy = 4;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Generates two-story white horizontal-overhang podium window ribbon texture
 */
function makePodiumTexture(isNight: boolean): THREE.CanvasTexture {
  const w = 512;
  const h = 128;
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const g = c.getContext("2d")!;

  g.fillStyle = isNight ? "#0d1320" : "#eef2f6";
  g.fillRect(0, 0, w, h);

  // Two-story retail podium window ribbons (~34% non-periodic lit storefronts/lobbies at night)
  let pSeed = 8842;
  const pRand = () => {
    pSeed = (pSeed * 16807) % 2147483647;
    return (pSeed - 1) / 2147483646;
  };
  for (const wy of [22, 74]) {
    g.fillStyle = isNight ? "#111927" : "#26496b";
    g.fillRect(0, wy, w, 34);
    for (let x = 0; x < w; x += 32) {
      if (isNight) {
        const r = pRand();
        if (r < 0.34) {
          g.fillStyle = r < 0.24 ? "rgba(255, 222, 162, 0.78)" : "rgba(202, 228, 255, 0.62)";
        } else {
          g.fillStyle = "#080d16";
        }
        g.fillRect(x + 2.5, wy + 4, 27, 26);
      } else {
        g.fillStyle = "rgba(186, 224, 248, 0.35)";
        g.fillRect(x + 2.5, wy + 2, 26, 28);
      }
    }
  }
  // Crisp white horizontal floor coping strips
  g.fillStyle = isNight ? "#263144" : "#ffffff";
  g.fillRect(0, 0, w, 16);
  g.fillRect(0, 56, w, 16);
  g.fillRect(0, 112, w, 16);

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.repeat.set(6, 1);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * 14. New Century Global Center (Chengdu) high-precision reconstruction:
 * 1. Four outward-sloping inverted-trapezoid glass curtain walls rising from the 2-story podium (352x452m base flaring to 410x510m eaves)
 * 2. Gull-wing undulating wave roof on all four faces (82m center crest / 69m troughs / 100m upturned corners) + 5-tier stepped white streamlined eaves
 * 3. East Tianfu Avenue broad arched horizontal-louvered entrance shell (96m wide x 52m tall, bulging outward and blending into the sloped facade)
 * 4. Night mode: full east-facade LED media wall + sparse office/hotel window lights on north/south/west + 5-tier ice-blue streamlined roof rim lights
 * 5. Central open-span Paradise Island Water Park glass barrel-vault dome (with white space-frame ribs, wave pool, and sandy beach)
 */
export function createChengduGlobalCenter(_kit: SurfaceKit): THREE.Group {
  const group = new THREE.Group();
  group.name = "ChengduGlobalCenter";

  // Real-world dimensions (meters):
  // -X east Tianfu Ave (500m along Z), +X west Yizhou Ave, +Z north Jincheng Ave, -Z south Jincheng Lake (400m along X)
  const PODIUM_H = 14.0;
  const BASE_HX = 176.0;        // Base east-west half-width (352m total)
  const BASE_HZ = 226.0;        // Base north-south half-length (452m total)
  const MID_TOP_HX = 190.0;     // Central main-face cornice east-west half-width (+14m flare, steeper ~77 deg angle)
  const MID_TOP_HZ = 240.0;     // Central main-face cornice north-south half-length (+14m flare, steeper ~77 deg angle)
  const CORNER_TOP_HX = 218.0;  // Corner wingtip cornice east-west half-width (+42m wide flare, shallower ~64 deg angle)
  const CORNER_TOP_HZ = 268.0;  // Corner wingtip cornice north-south half-length (+42m wide flare, shallower ~64 deg angle)
  const U_FOLD = 0.46;          // Top crease inflection point for the three-facet facade (near the wave trough)

  const ATRIUM_HX = 78.0; // Central atrium east-west half-width (156m)
  const ATRIUM_HZ = 122.0; // Central atrium north-south half-length (244m)

  const dayFacadeTex = makeGlobalCenterDayTexture();
  const nightOfficeTex = makeGlobalCenterNightOfficeTexture();
  const eastLedTex = makeEastLedScreenTexture();
  const podiumDayTex = makePodiumTexture(false);
  const podiumNightTex = makePodiumTexture(true);

  // Soft sky-reflection boost on outward-sloping curtain walls under midday eave shadows for clear-sky silver-blue glass
  const wallMatDay = new THREE.MeshPhysicalMaterial({
    map: dayFacadeTex,
    color: 0xf4f8fc,
    emissive: new THREE.Color(0x6b9bc2),
    emissiveMap: dayFacadeTex,
    emissiveIntensity: 0.42,
    roughness: 0.22,
    metalness: 0.18,
    clearcoat: 0.85,
    clearcoatRoughness: 0.12,
  });
  const wallMatNightOffice = new THREE.MeshStandardMaterial({
    map: nightOfficeTex,
    color: 0x0b1220,
    emissive: new THREE.Color(0xffffff),
    emissiveMap: nightOfficeTex,
    emissiveIntensity: 1.15,
    roughness: 0.28,
    metalness: 0.28,
  });
  const eastWallMatNightLed = new THREE.MeshStandardMaterial({
    map: eastLedTex,
    color: 0x0b1428,
    emissive: new THREE.Color(0xffffff),
    emissiveMap: eastLedTex,
    emissiveIntensity: 1.25,
    roughness: 0.24,
    metalness: 0.22,
  });

  const podiumMatDay = new THREE.MeshStandardMaterial({
    map: podiumDayTex,
    roughness: 0.45,
    metalness: 0.08,
  });
  const podiumMatNight = new THREE.MeshStandardMaterial({
    map: podiumNightTex,
    color: 0x162032,
    emissive: new THREE.Color(0xffe4a8),
    emissiveMap: podiumNightTex,
    emissiveIntensity: 0.65,
    roughness: 0.45,
    metalness: 0.1,
  });

  const whiteTrimMat = new THREE.MeshStandardMaterial({
    color: 0xf8fafc,
    roughness: 0.28,
    metalness: 0.1,
  });
  const roofMat = new THREE.MeshStandardMaterial({
    color: 0xd8e2ec,
    roughness: 0.48,
    metalness: 0.14,
    side: THREE.DoubleSide,
  });
  const eaveDarkNightMat = new THREE.MeshStandardMaterial({
    color: 0x222c3c,
    roughness: 0.35,
    metalness: 0.22,
  });
  const eaveLedNightMat = new THREE.MeshStandardMaterial({
    color: 0xe0f2fe,
    emissive: new THREE.Color(0x60a5fa),
    emissiveIntensity: 1.15,
    roughness: 0.22,
    metalness: 0.15,
  });

  // =========================================================================
  // 1. Ground-level two-story white horizontal-overhang podium base (y = 0 ~ 14m)
  // =========================================================================
  const podiumMesh = new THREE.Mesh(
    new THREE.BoxGeometry(BASE_HX * 2, PODIUM_H, BASE_HZ * 2),
    podiumMatDay,
  );
  podiumMesh.position.set(0, PODIUM_H / 2, 0);
  podiumMesh.userData.keepUv = true;
  podiumMesh.userData.skipLines = true;
  group.add(podiumMesh);

  // =========================================================================
  // 2. Four-sided tri-faceted outward-sloping glass curtain walls (steeper ~77 deg center + shallower ~64 deg corner wings + crisp straight creases)
  // =========================================================================
  // Compute top cornice flare point along any facade u in [-1, 1]:
  // - |u| <= U_FOLD: along steeper central main face (flaring to midOut)
  // - |u| >  U_FOLD: along shallower corner wing face (flaring linearly to cornerOut)
  const sampleTopEdgePoint = (
    u: number,
    outDir: THREE.Vector3,
    alongDir: THREE.Vector3,
    midOut: number,
    cornerOut: number,
    cornerAlong: number,
    yOffset = 0,
    expand = 0,
  ): THREE.Vector3 => {
    const a = Math.abs(u);
    const wingT = a <= U_FOLD ? 0 : (a - U_FOLD) / (1 - U_FOLD);
    const outDist = THREE.MathUtils.lerp(midOut, cornerOut, wingT) + expand;
    const alongDist = u * (cornerAlong + expand);
    return new THREE.Vector3(
      outDir.x * outDist + alongDir.x * alongDist,
      eaveWaveY(u) + yOffset,
      outDir.z * outDist + alongDir.z * alongDist,
    );
  };

  // Build tri-faceted curtain wall with sharp straight crease lines (three separate sub-faces without shared crease normals)
  const buildThreeFacetFacade = (
    outDir: THREE.Vector3,
    alongDir: THREE.Vector3,
    baseOut: number,
    baseAlong: number,
    midOut: number,
    cornerOut: number,
    cornerAlong: number,
    uTiles: number,
    mat: THREE.Material,
  ): THREE.Mesh => {
    const positions: number[] = [];
    const uvs: number[] = [];
    const indices: number[] = [];

    const pushTri = (
      p0: THREE.Vector3, uv0: [number, number],
      p1: THREE.Vector3, uv1: [number, number],
      p2: THREE.Vector3, uv2: [number, number],
    ) => {
      const baseIdx = positions.length / 3;
      positions.push(p0.x, p0.y, p0.z, p1.x, p1.y, p1.z, p2.x, p2.y, p2.z);
      uvs.push(uv0[0], uv0[1], uv1[0], uv1[1], uv2[0], uv2[1]);
      indices.push(baseIdx, baseIdx + 1, baseIdx + 2);
    };

    const botPt = (u: number) =>
      new THREE.Vector3(
        outDir.x * baseOut + alongDir.x * (u * baseAlong),
        PODIUM_H,
        outDir.z * baseOut + alongDir.z * (u * baseAlong),
      );

    // (A) Steeper central main face (base u in [-1, +1] -> top u in [-U_FOLD, +U_FOLD], strictly straight diagonal side edges)
    const centerSegs = 28;
    const rows = 4;
    const cStart = positions.length / 3;
    for (let r = 0; r <= rows; r++) {
      const vf = r / rows;
      for (let i = 0; i <= centerSegs; i++) {
        const s = i / centerSegs;
        const uBot = s * 2 - 1;
        const uTop = THREE.MathUtils.lerp(-U_FOLD, U_FOLD, s);
        const pb = botPt(uBot);
        const pt = sampleTopEdgePoint(uTop, outDir, alongDir, midOut, cornerOut, cornerAlong);
        const px = THREE.MathUtils.lerp(pb.x, pt.x, vf);
        const py = THREE.MathUtils.lerp(pb.y, pt.y, vf);
        const pz = THREE.MathUtils.lerp(pb.z, pt.z, vf);
        const uTex = ((THREE.MathUtils.lerp(uBot, uTop, vf) + 1) * 0.5) * uTiles;
        positions.push(px, py, pz);
        uvs.push(uTex, vf);
      }
    }
    const cStride = centerSegs + 1;
    for (let r = 0; r < rows; r++) {
      for (let i = 0; i < centerSegs; i++) {
        const a = cStart + r * cStride + i;
        const b = a + 1;
        const c = a + cStride;
        const d = c + 1;
        indices.push(a, b, d, a, d, c);
      }
    }

    // (B) Shallower left and right corner triangular wing facets (pivoting from podium base corners to top U_FOLD..+-1)
    const wingSegs = 14;
    for (const side of [-1, 1]) {
      const pCornerBot = botPt(side);
      const uCornerTex = ((side + 1) * 0.5) * uTiles;
      for (let i = 0; i < wingSegs; i++) {
        const t0 = i / wingSegs;
        const t1 = (i + 1) / wingSegs;
        // Maintain consistent CCW outward-facing winding order with central face
        const u0 = side < 0
          ? THREE.MathUtils.lerp(-1, -U_FOLD, t0)
          : THREE.MathUtils.lerp(U_FOLD, 1, t0);
        const u1 = side < 0
          ? THREE.MathUtils.lerp(-1, -U_FOLD, t1)
          : THREE.MathUtils.lerp(U_FOLD, 1, t1);
        const pt0 = sampleTopEdgePoint(u0, outDir, alongDir, midOut, cornerOut, cornerAlong);
        const pt1 = sampleTopEdgePoint(u1, outDir, alongDir, midOut, cornerOut, cornerAlong);
        const ut0 = ((u0 + 1) * 0.5) * uTiles;
        const ut1 = ((u1 + 1) * 0.5) * uTiles;
        pushTri(pCornerBot, [uCornerTex, 0], pt1, [ut1, 1], pt0, [ut0, 1]);
      }

      // Sleek silver-white structural crease ribs along the straight facet boundaries (podium corners -> top +-U_FOLD)
      const pFoldTop = sampleTopEdgePoint(side * U_FOLD, outDir, alongDir, midOut, cornerOut, cornerAlong);
      const creaseGeo = new THREE.TubeGeometry(new THREE.LineCurve3(pCornerBot, pFoldTop), 1, 0.72, 6, false);
      const creaseMesh = new THREE.Mesh(creaseGeo, whiteTrimMat);
      creaseMesh.userData.skipLines = true;
      group.add(creaseMesh);
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
    geo.setIndex(indices);
    geo.computeVertexNormals();

    const mesh = new THREE.Mesh(geo, mat);
    mesh.userData.keepUv = true;
    mesh.userData.skipLines = true;
    group.add(mesh);
    return mesh;
  };

  // Four soaring outward-leaning corner spine ribs (from podium corners up to the 100m upturned wingtips)
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const pBot = new THREE.Vector3(sx * BASE_HX, PODIUM_H, sz * BASE_HZ);
      const pTop = new THREE.Vector3(sx * CORNER_TOP_HX, eaveWaveY(1), sz * CORNER_TOP_HZ);
      const cornerRib = new THREE.Mesh(
        new THREE.TubeGeometry(new THREE.LineCurve3(pBot, pTop), 1, 1.05, 6, false),
        whiteTrimMat,
      );
      cornerRib.userData.skipLines = true;
      group.add(cornerRib);
    }
  }

  // East facade (-X, facing Tianfu Ave): alongDir = +Z
  const eastFacade = buildThreeFacetFacade(
    new THREE.Vector3(-1, 0, 0),
    new THREE.Vector3(0, 0, 1),
    BASE_HX, BASE_HZ, MID_TOP_HX, CORNER_TOP_HX, CORNER_TOP_HZ,
    1.0,
    wallMatDay,
  );
  const eastWallMatDay = wallMatDay.clone();
  const eastDayTex = dayFacadeTex.clone();
  eastDayTex.needsUpdate = true;
  eastDayTex.repeat.set(4, 1);
  eastWallMatDay.map = eastDayTex;
  eastWallMatDay.emissiveMap = eastDayTex;
  eastFacade.material = eastWallMatDay;

  // North facade (+Z): alongDir = +X
  const northFacade = buildThreeFacetFacade(
    new THREE.Vector3(0, 0, 1),
    new THREE.Vector3(1, 0, 0),
    BASE_HZ, BASE_HX, MID_TOP_HZ, CORNER_TOP_HZ, CORNER_TOP_HX,
    3.2,
    wallMatDay,
  );
  // West facade (+X): alongDir = -Z
  const westFacade = buildThreeFacetFacade(
    new THREE.Vector3(1, 0, 0),
    new THREE.Vector3(0, 0, -1),
    BASE_HX, BASE_HZ, MID_TOP_HX, CORNER_TOP_HX, CORNER_TOP_HZ,
    4.0,
    wallMatDay,
  );
  // South facade (-Z): alongDir = -X
  const southFacade = buildThreeFacetFacade(
    new THREE.Vector3(0, 0, -1),
    new THREE.Vector3(-1, 0, 0),
    BASE_HZ, BASE_HX, MID_TOP_HZ, CORNER_TOP_HZ, CORNER_TOP_HX,
    3.2,
    wallMatDay,
  );
  const sideFacades = [northFacade, westFacade, southFacade];

  // =========================================================================
  // 3. 5-tier stepped undulating white streamlined roof eaves (conforming tightly to the tri-faceted cornice)
  // =========================================================================
  const buildPerimeterLoop = (
    expandXZ: number,
    yOffset: number,
    segsX = 36,
    segsZ = 44,
  ): THREE.Vector3[] => {
    const pts: THREE.Vector3[] = [];
    // East eave (-X, along +Z)
    for (let i = 0; i < segsZ; i++) {
      const u = (i / segsZ) * 2 - 1;
      pts.push(sampleTopEdgePoint(u, new THREE.Vector3(-1, 0, 0), new THREE.Vector3(0, 0, 1), MID_TOP_HX, CORNER_TOP_HX, CORNER_TOP_HZ, yOffset, expandXZ));
    }
    // North eave (+Z, along +X)
    for (let i = 0; i < segsX; i++) {
      const u = (i / segsX) * 2 - 1;
      pts.push(sampleTopEdgePoint(u, new THREE.Vector3(0, 0, 1), new THREE.Vector3(1, 0, 0), MID_TOP_HZ, CORNER_TOP_HZ, CORNER_TOP_HX, yOffset, expandXZ));
    }
    // West eave (+X, along -Z)
    for (let i = 0; i < segsZ; i++) {
      const u = (i / segsZ) * 2 - 1;
      pts.push(sampleTopEdgePoint(u, new THREE.Vector3(1, 0, 0), new THREE.Vector3(0, 0, -1), MID_TOP_HX, CORNER_TOP_HX, CORNER_TOP_HZ, yOffset, expandXZ));
    }
    // South eave (-Z, along -X)
    for (let i = 0; i < segsX; i++) {
      const u = (i / segsX) * 2 - 1;
      pts.push(sampleTopEdgePoint(u, new THREE.Vector3(0, 0, -1), new THREE.Vector3(-1, 0, 0), MID_TOP_HZ, CORNER_TOP_HZ, CORNER_TOP_HX, yOffset, expandXZ));
    }
    return pts;
  };

  // Build 5 progressively overhanging flat streamlined white roof eave tiers with sharp upturned corners
  const eaveLayerMeshes: Array<{ mesh: THREE.Mesh; isLed: boolean }> = [];
  for (let layer = 0; layer < 5; layer++) {
    const expand = 1.2 + layer * 1.15;
    const yOff = -2.2 + layer * 2.55;
    const loopPts = buildPerimeterLoop(expand, yOff, 36, 44);
    const nPts = loopPts.length;
    const bandH = layer === 4 ? 1.8 : 1.45;
    const bandDepth = 3.2;

    // Constructed as segmented straight-edge flat bands to preserve crisp corner wingtips without spline rounding
    const positions: number[] = [];
    const indices: number[] = [];
    for (let i = 0; i < nPts; i++) {
      const p = loopPts[i];
      // Inset 3.2m inward for soffit width
      const inX = p.x - Math.sign(p.x) * bandDepth;
      const inZ = p.z - Math.sign(p.z) * bandDepth;
      // 0: outer bottom, 1: outer top, 2: inner top, 3: inner bottom
      positions.push(
        p.x, p.y - bandH * 0.5, p.z,
        p.x, p.y + bandH * 0.5, p.z,
        inX, p.y + bandH * 0.5, inZ,
        inX, p.y - bandH * 0.5, inZ,
      );
    }
    for (let i = 0; i < nPts; i++) {
      const next = (i + 1) % nPts;
      const a = i * 4;
      const b = next * 4;
      // Outer fascia
      indices.push(a, b, b + 1, a, b + 1, a + 1);
      // Top surface
      indices.push(a + 1, b + 1, b + 2, a + 1, b + 2, a + 2);
      // Bottom soffit
      indices.push(a + 3, b + 3, b, a + 3, b, a);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
    geo.setIndex(indices);
    geo.computeVertexNormals();

    const mesh = new THREE.Mesh(geo, whiteTrimMat);
    mesh.userData.skipLines = true;
    group.add(mesh);
    // At night, tiers 1, 3, and 5 glow with signature ice-blue streamlined roof light bands while tiers 2 and 4 stay dark for contrast
    eaveLayerMeshes.push({ mesh, isLed: layer === 0 || layer === 2 || layer === 4 });
  }

  // =========================================================================
  // 4. Sweeping annular curved roof (sloping smoothly from outer undulating cornice inward to central atrium)
  // =========================================================================
  const outerRoofLoop = buildPerimeterLoop(0.8, 0.2, 36, 44);
  const innerRoofLoop: THREE.Vector3[] = [];
  for (const p of outerRoofLoop) {
    const scaleX = Math.abs(p.x) > 1 ? ATRIUM_HX / (CORNER_TOP_HX + 0.8) : 1;
    const scaleZ = Math.abs(p.z) > 1 ? ATRIUM_HZ / (CORNER_TOP_HZ + 0.8) : 1;
    // Map proportionally to central rectangular atrium rim (y = 66m)
    const ix = THREE.MathUtils.clamp(p.x * scaleX, -ATRIUM_HX, ATRIUM_HX);
    const iz = THREE.MathUtils.clamp(p.z * scaleZ, -ATRIUM_HZ, ATRIUM_HZ);
    innerRoofLoop.push(new THREE.Vector3(ix, 66.0, iz));
  }
  const roofPositions: number[] = [];
  const roofIndices: number[] = [];
  const nLoop = outerRoofLoop.length;
  for (let i = 0; i < nLoop; i++) {
    const po = outerRoofLoop[i];
    const pi = innerRoofLoop[i];
    roofPositions.push(po.x, po.y, po.z, pi.x, pi.y, pi.z);
  }
  for (let i = 0; i < nLoop; i++) {
    const next = (i + 1) % nLoop;
    const a = i * 2;
    const b = next * 2;
    roofIndices.push(a, b, b + 1, a, b + 1, a + 1);
  }
  const roofGeo = new THREE.BufferGeometry();
  roofGeo.setAttribute("position", new THREE.Float32BufferAttribute(roofPositions, 3));
  roofGeo.setIndex(roofIndices);
  roofGeo.computeVertexNormals();
  const roofMesh = new THREE.Mesh(roofGeo, roofMat);
  roofMesh.userData.skipLines = true;
  group.add(roofMesh);

  // =========================================================================
  // 5. Central Paradise Island Water Park glass barrel-vault dome + space-frame ribs + wave pool and beach
  // =========================================================================
  const glassVaultMatDay = new THREE.MeshPhysicalMaterial({
    color: 0x5cc4f5,
    roughness: 0.16,
    metalness: 0.22,
    opacity: 0.78,
    transparent: true,
    side: THREE.DoubleSide,
  });
  const glassVaultMatNight = new THREE.MeshStandardMaterial({
    color: 0x102033,
    emissive: new THREE.Color(0x164e63),
    emissiveIntensity: 0.22,
    roughness: 0.24,
    metalness: 0.30,
    opacity: 0.74,
    transparent: true,
    side: THREE.DoubleSide,
  });

  const domeGeo = new THREE.CylinderGeometry(ATRIUM_HX, ATRIUM_HX, ATRIUM_HZ * 2, 36, 8, true, -Math.PI / 2, Math.PI);
  domeGeo.rotateX(-Math.PI / 2);
  domeGeo.scale(1.0, 0.46, 1.0);
  domeGeo.translate(0, 66.0, 0);
  const glassVault = new THREE.Mesh(domeGeo, glassVaultMatDay);
  glassVault.userData.skipLines = true;
  group.add(glassVault);

  const tympanumShape = new THREE.Shape();
  tympanumShape.moveTo(-ATRIUM_HX, 0);
  tympanumShape.absarc(0, 0, ATRIUM_HX, Math.PI, 0, false);
  tympanumShape.lineTo(-ATRIUM_HX, 0);
  const tympanumGeo = new THREE.ShapeGeometry(tympanumShape);
  tympanumGeo.scale(1.0, 0.46, 1.0);
  const vaultMeshes: THREE.Mesh[] = [glassVault];
  for (const side of [-1, 1]) {
    const tympanum = new THREE.Mesh(tympanumGeo, glassVaultMatDay);
    tympanum.position.set(0, 66.0, side * ATRIUM_HZ);
    tympanum.userData.skipLines = true;
    vaultMeshes.push(tympanum);
    group.add(tympanum);
  }

  for (let rz = -100; rz <= 100; rz += 25) {
    const ribGeo = new THREE.CylinderGeometry(ATRIUM_HX + 0.6, ATRIUM_HX + 0.6, 1.4, 36, 1, true, -Math.PI / 2, Math.PI);
    ribGeo.rotateX(-Math.PI / 2);
    ribGeo.scale(1.0, 0.465, 1.0);
    ribGeo.translate(0, 66.0, rz);
    const rib = new THREE.Mesh(ribGeo, whiteTrimMat);
    rib.userData.skipLines = true;
    group.add(rib);
  }

  // Indoor wave pool and golden sandy beach
  const pool = new THREE.Mesh(
    new THREE.BoxGeometry(92, 1.5, 150),
    new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.14, metalness: 0.2 }),
  );
  pool.position.set(0, 0.8, -16);
  group.add(pool);

  const beach = new THREE.Mesh(
    new THREE.BoxGeometry(110, 1.2, 46),
    new THREE.MeshStandardMaterial({ color: 0xfde047, roughness: 0.92 }),
  );
  beach.position.set(0, 0.6, 76);
  group.add(beach);

  // =========================================================================
  // 6. East Tianfu Avenue main entrance -- broad arched horizontal-louvered shell
  //    98m wide x 52m tall, bulging ~20m outward at the base and tapering smoothly into the sloped east facade
  // =========================================================================
  const crabGroup = new THREE.Group();
  const crabRows = 18;
  const crabCols = 24;
  const crabMaxH = 52.0;
  const crabBaseHalfZ = 49.0; // 98m base width
  const crabMaxOutX = 21.0;   // Bulging 21m eastward (-X)

  // Baseline X coordinate of sloped east facade at height y (y=0..14 at -BASE_HX, y=14..82 flaring linearly to -TOP_HX)
  const eastWallXAtY = (y: number): number => {
    if (y <= PODIUM_H) return -BASE_HX;
    const t = Math.min(1, (y - PODIUM_H) / (eaveWaveY(0) - PODIUM_H));
    return THREE.MathUtils.lerp(-BASE_HX, -MID_TOP_HX, t);
  };

  // Entrance shell half-width profile (broad rounded base, full mid-section, arched crest)
  const crabHalfWidthAtV = (v: number): number => {
    // v in [0, 1]: 0 at ground, 1 at arch crown
    return crabBaseHalfZ * Math.pow(Math.max(0, 1 - Math.pow(v, 1.65)), 0.58);
  };

  const crabPositions: number[] = [];
  const crabIndices: number[] = [];
  for (let r = 0; r <= crabRows; r++) {
    const v = r / crabRows;
    const y = v * crabMaxH;
    const halfW = crabHalfWidthAtV(v);
    const wallX = eastWallXAtY(y);
    // Eastward bulge depth tapers smoothly to 0 at the crown (embedding flush into the sloped east curtain wall)
    const bulgeDepth = crabMaxOutX * Math.pow(Math.cos(v * Math.PI * 0.5), 0.72);
    for (let c = 0; c <= crabCols; c++) {
      const s = c / crabCols; // 0 .. 1
      const theta = (s - 0.5) * Math.PI; // -π/2 .. +π/2
      const z = Math.sin(theta) * halfW;
      const x = wallX - Math.cos(theta) * bulgeDepth;
      crabPositions.push(x, y, z);
    }
  }
  const cStride = crabCols + 1;
  for (let r = 0; r < crabRows; r++) {
    for (let c = 0; c < crabCols; c++) {
      const a = r * cStride + c;
      const b = a + 1;
      const d = (r + 1) * cStride + c + 1;
      const e = (r + 1) * cStride + c;
      crabIndices.push(a, b, d, a, d, e);
    }
  }
  const crabShellGeo = new THREE.BufferGeometry();
  crabShellGeo.setAttribute("position", new THREE.Float32BufferAttribute(crabPositions, 3));
  crabShellGeo.setIndex(crabIndices);
  crabShellGeo.computeVertexNormals();

  const crabGlassMatDay = new THREE.MeshPhysicalMaterial({
    color: 0x8ec5e8,
    roughness: 0.18,
    metalness: 0.25,
    clearcoat: 0.9,
    side: THREE.DoubleSide,
  });
  const crabGlassMatNight = new THREE.MeshStandardMaterial({
    color: 0x172538,
    emissive: new THREE.Color(0xffdfa6),
    emissiveIntensity: 0.34,
    roughness: 0.28,
    metalness: 0.2,
    side: THREE.DoubleSide,
  });
  const crabShellMesh = new THREE.Mesh<THREE.BufferGeometry, THREE.Material>(crabShellGeo, crabGlassMatDay);
  crabShellMesh.userData.skipLines = true;
  crabGroup.add(crabShellMesh);

  // Signature dense horizontal white louver ribs across the entrance shell (16 horizontal curved ribs)
  for (let r = 1; r <= 15; r++) {
    const v = r / 16;
    const y = v * crabMaxH;
    const halfW = crabHalfWidthAtV(v);
    const wallX = eastWallXAtY(y);
    const bulgeDepth = crabMaxOutX * Math.pow(Math.cos(v * Math.PI * 0.5), 0.72) + 0.65;
    if (halfW < 3.0) continue;
    const ribPts: THREE.Vector3[] = [];
    for (let k = 0; k <= 20; k++) {
      const theta = (k / 20 - 0.5) * Math.PI;
      ribPts.push(new THREE.Vector3(wallX - Math.cos(theta) * bulgeDepth, y, Math.sin(theta) * halfW));
    }
    const ribGeo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(ribPts), 24, 0.62, 6, false);
    const ribMesh = new THREE.Mesh(ribGeo, whiteTrimMat);
    ribMesh.userData.skipLines = true;
    crabGroup.add(ribMesh);
  }

  // Warm welcoming entrance-portal light strip at ground level
  const entryGlowMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    emissive: new THREE.Color(0xffe0a3),
    emissiveIntensity: 0.0,
    roughness: 0.25,
  });
  const entryPortal = new THREE.Mesh(new THREE.BoxGeometry(2.4, 8.5, 42), entryGlowMat);
  entryPortal.position.set(-BASE_HX - crabMaxOutX + 1.2, 4.25, 0);
  entryPortal.userData.skipLines = true;
  crabGroup.add(entryPortal);
  group.add(crabGroup);

  // =========================================================================
  // 7. Day/night switcher and dynamic east-facade giant LED media wall animation
  // =========================================================================
  let ledAnimTime = 0;

  group.userData.hasInspection = true;
  group.userData.setNightMode = (night: boolean) => {
    eastFacade.material = night ? eastWallMatNightLed : eastWallMatDay;
    for (const sf of sideFacades) {
      sf.material = night ? wallMatNightOffice : wallMatDay;
    }
    podiumMesh.material = night ? podiumMatNight : podiumMatDay;
    crabShellMesh.material = night ? crabGlassMatNight : crabGlassMatDay;
    for (const vm of vaultMeshes) {
      vm.material = night ? glassVaultMatNight : glassVaultMatDay;
    }
    for (const item of eaveLayerMeshes) {
      item.mesh.material = night
        ? item.isLed
          ? eaveLedNightMat
          : eaveDarkNightMat
        : whiteTrimMat;
    }
    roofMat.color.setHex(night ? 0x162030 : 0xd8e2ec);
    whiteTrimMat.color.setHex(night ? 0x3b485c : 0xf8fafc);
    entryGlowMat.emissiveIntensity = night ? 1.85 : 0.0;
  };

  group.userData.updateAnimation = (dt: number, isNight: boolean) => {
    if (!isNight) return;
    ledAnimTime += dt;
    // Subtle breathing shimmer on the east LED media wall simulating a live urban landmark facade
    const pulse = 0.92 + 0.14 * Math.sin(ledAnimTime * 1.1);
    eastWallMatNightLed.emissiveIntensity = 1.25 * pulse;
    eaveLedNightMat.emissiveIntensity = 1.05 + 0.20 * Math.sin(ledAnimTime * 0.8);
  };

  return group;
}
