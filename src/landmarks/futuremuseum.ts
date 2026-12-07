import * as THREE from "three";
import { type SurfaceKit } from "../surfaces";
import { box, cyl, stone } from "./_shared";

/**
 * Museum of the Future (Dubai) outer silhouette sampling (Y-Z plane):
 * Matches the asymmetric "Eye of the Future" profile: pointed on the left, fuller on the right,
 * tilting slightly upward to the right. Total length ~112m (Z: -54 ~ +58), height ~77m
 * (Y: 8 ~ 77m, seated smoothly atop the green mound).
 */
function eyeOuterPoint(u: number): [number, number] {
  const cu = Math.cos(u);
  const su = Math.sin(u);
  // Streamlined "Eye of the Future" profile: almond-elliptical taper at both ends (sharper on the left, fuller yet crisp on the right)
  const asymY = 1.0 - 0.17 * cu;
  const sharpZ = Math.sign(cu) * Math.pow(Math.abs(cu), 0.86);
  const z = 57.5 * sharpZ;
  const y = 42.5 + 30.5 * su * asymY;
  return [z, y];
}

/**
 * Central "Unknown Future" elliptical void sampling:
 * Concentric with the outer ring at y = 42.5m, maintaining a smooth horizontal ellipse
 * shifted slightly left to accentuate the slender left nose and thicker right calligraphic wall.
 */
function eyeHolePoint(u: number): [number, number] {
  const cu = Math.cos(u);
  const su = Math.sin(u);
  const z = 11.5 + 29.5 * cu;
  const y = 42.5 + 16.5 * su;
  return [z, y];
}

function createFutureTorusGeometry(
  radialSegments = 160,
  tubularSegments = 72,
): THREE.BufferGeometry {
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  const ringPts: THREE.Vector3[][] = [];
  const uArcDist: number[] = [0];
  let prevMid = new THREE.Vector3();

  for (let i = 0; i <= radialSegments; i++) {
    const u = (i / radialSegments) * Math.PI * 2;
    const cu = Math.cos(u);
    const [zOut, yOut] = eyeOuterPoint(u);
    const [zIn, yIn] = eyeHolePoint(u);

    const mz = (zOut + zIn) * 0.5;
    const my = (yOut + yIn) * 0.5;
    const hz = (zOut - zIn) * 0.5;
    const hy = (yOut - yIn) * 0.5;

    // Thicker right flank (~36m) tapering smoothly to a slimmer left arch (~25m) for sculptural flow
    const halfD = 18.2 - 6.8 * cu;

    const mid = new THREE.Vector3(0, my, mz);
    if (i > 0) {
      uArcDist.push(uArcDist[i - 1] + mid.distanceTo(prevMid));
    }
    prevMid = mid;

    const slice: THREE.Vector3[] = [];
    for (let j = 0; j <= tubularSegments; j++) {
      const v = (j / tubularSegments) * Math.PI * 2;
      const cv = Math.cos(v);
      const sv = Math.sin(v);
      // Slight superellipse fullness (n ~= 1.85), keeping mirror smoothness while providing broad front/back calligraphy surfaces
      const sgnC = Math.sign(cv);
      const sgnS = Math.sign(sv);
      const radialFactor = sgnC * Math.pow(Math.abs(cv), 0.94);
      const depthFactor = sgnS * Math.pow(Math.abs(sv), 0.88);
      const py = my + radialFactor * hy;
      const pz = mz + radialFactor * hz;
      const px = depthFactor * halfD;
      slice.push(new THREE.Vector3(px, py, pz));
    }
    ringPts.push(slice);
  }

  const totalU = Math.max(uArcDist[uArcDist.length - 1], 1);
  const uTiles = 2.0; // Lower UV repeat frequency so each Arabic calligraphy passage reads at monumental real-world scale (15-28m)
  const vTiles = 2.0;

  for (let i = 0; i <= radialSegments; i++) {
    const uCoord = (uArcDist[i] / totalU) * uTiles;
    const slice = ringPts[i];

    const vArc: number[] = [0];
    for (let j = 1; j <= tubularSegments; j++) {
      vArc.push(vArc[j - 1] + slice[j].distanceTo(slice[j - 1]));
    }
    const totalV = Math.max(vArc[vArc.length - 1], 1);

    for (let j = 0; j <= tubularSegments; j++) {
      const p = slice[j];
      positions.push(p.x, p.y, p.z);
      uvs.push(uCoord, (vArc[j] / totalV) * vTiles);
    }
  }

  for (let i = 0; i < radialSegments; i++) {
    for (let j = 0; j < tubularSegments; j++) {
      const a = i * (tubularSegments + 1) + j;
      const b = (i + 1) * (tubularSegments + 1) + j;
      const c = (i + 1) * (tubularSegments + 1) + (j + 1);
      const d = i * (tubularSegments + 1) + (j + 1);
      indices.push(a, d, b);
      indices.push(b, d, c);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Draws monumental Thuluth Arabic calligraphy window ribbons mimicking reed-pen (Qalam) stroke variation:
 * Combines authentic Arabic quotes by Sheikh Mohammed with sweeping interlocking curves, tall Alif/Lam
 * strokes, crescent bowls, and diamond diacritical dots.
 */
function drawMonumentalArabicCalligraphy(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  mode: "day" | "night-diff" | "night-emissive" | "roughness" | "bump",
): void {
  const isRough = mode === "roughness";
  const isBump = mode === "bump";
  const isEmissive = mode === "night-emissive";

  const glassFill =
    mode === "day"
      ? "#151d28"
      : mode === "night-diff"
        ? "#182438"
        : isEmissive
          ? "#e6f6ff"
          : isRough
            ? "#121212" // Ultra-smooth glass glazing
            : "#1c1c1c"; // Recessed glass window glazing

  const rimStroke =
    mode === "day"
      ? "#f8fafc"
      : mode === "night-diff"
        ? "#64748b"
        : isEmissive
          ? "#ffffff"
          : isRough
            ? "#444444"
            : "#ffffff";

  // 1. Render authentic monumental Arabic poetic inscriptions (Museum of the Future facade quotes, overlapping large-scale text)
  const quotes = [
    "لن نعيش مئات السنين ولكن يمكن أن نبدع شيئاً يستمر لمئات السنين",
    "المستقبل سيكون لمن يستطيع تخيله وتصميمه وتنفيذه",
    "إن الابتكار ليس ترفاً فكرياً بل هو سر بقاء وتجدد الدول والشعوب",
    "المستقبل لا يُنتظر بل يُصنع اليوم بالخيال والإرادة",
  ];

  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.lineJoin = "round";
  ctx.lineCap = "round";

  const bands = 4;
  const bandH = h / bands;

  for (let b = 0; b < bands; b++) {
    const cy = (b + 0.5) * bandH;
    const text = quotes[b % quotes.length];
    const fontSize = b % 2 === 0 ? 116 : 104;
    ctx.font = `700 ${fontSize}px "Amiri", "Geeza Pro", "Traditional Arabic", "Noto Naskh Arabic", serif`;

    // Seamless wrap-around tiling (drawn at -w, 0, +w to eliminate horizontal seams)
    for (const shiftX of [-w, 0, w]) {
      const xPos = w * 0.5 + ((b * 370) % w) - w * 0.5 + shiftX;

      if (mode === "day") {
        // Silver metallic beveled window-frame highlights
        ctx.strokeStyle = rimStroke;
        ctx.lineWidth = 6.5;
        ctx.strokeText(text, xPos, cy);
      } else if (isEmissive) {
        // At night, only warm champagne light glows through the Arabic calligraphy windows without harsh white bleed
        ctx.shadowColor = "rgba(255, 224, 150, 0.45)";
        ctx.shadowBlur = 6;
      }

      ctx.fillStyle = glassFill;
      ctx.fillText(text, xPos, cy);
    }
  }

  // 2. Overlay bold vector Thuluth calligraphy strokes (ensuring unmistakable silhouette even if system Arabic fonts are missing)
  const drawQalamStroke = (
    pts: Array<[number, number, number]>, // [x, y, width]
    shiftX: number,
  ) => {
    for (let i = 0; i < pts.length - 1; i++) {
      const [x0, y0, w0] = pts[i];
      const [x1, y1, w1] = pts[i + 1];
      const mx = (x0 + x1) * 0.5 + shiftX;
      const my = (y0 + y1) * 0.5;
      const lw = (w0 + w1) * 0.5;

      if (mode === "day") {
        ctx.strokeStyle = "rgba(248, 250, 252, 0.85)";
        ctx.lineWidth = lw + 5.5;
        ctx.beginPath();
        ctx.moveTo(x0 + shiftX, y0);
        ctx.quadraticCurveTo(mx, my - 10, x1 + shiftX, y1);
        ctx.stroke();
      } else if (isEmissive) {
        ctx.strokeStyle = "rgba(255, 226, 165, 0.72)";
        ctx.lineWidth = lw * 0.88;
        ctx.shadowColor = "rgba(255, 214, 130, 0.4)";
        ctx.shadowBlur = 5;
        ctx.beginPath();
        ctx.moveTo(x0 + shiftX, y0);
        ctx.quadraticCurveTo(mx, my - 10, x1 + shiftX, y1);
        ctx.stroke();
        ctx.shadowBlur = 0;
      }

      ctx.strokeStyle = isEmissive ? "#ffe8b6" : glassFill;
      ctx.lineWidth = isEmissive ? lw * 0.68 : lw;
      ctx.beginPath();
      ctx.moveTo(x0 + shiftX, y0);
      ctx.quadraticCurveTo(mx, my - 10, x1 + shiftX, y1);
      ctx.stroke();
    }
  };

  // 4 monumental multi-row Thuluth compositions (sweeping crescent bowls + tall diagonal Alif/Lam strokes)
  const clusters = 6;
  const clusterW = w / clusters;
  for (let b = 0; b < bands; b++) {
    const baseY = (b + 0.5) * bandH;
    for (let c = 0; c < clusters; c++) {
      const ox = c * clusterW + (b % 2) * (clusterW * 0.45);
      const tilt = ((c * 3 + b * 2) % 3 - 1) * 24;

      for (const wrapX of [-w, 0, w]) {
        // Broad crescent lower bowl (Nun / Sin / Ya sweeping bowl)
        drawQalamStroke(
          [
            [ox + 18, baseY - 22 + tilt, 10],
            [ox + clusterW * 0.28, baseY + 52 + tilt, 28],
            [ox + clusterW * 0.65, baseY + 38 + tilt, 24],
            [ox + clusterW * 0.94, baseY - 34 + tilt, 9],
          ],
          wrapX,
        );

        // Crisp diagonal tall vertical strokes (Alif / Lam slicing across bands)
        drawQalamStroke(
          [
            [ox + clusterW * 0.36, baseY - 96, 18],
            [ox + clusterW * 0.33, baseY - 12, 22],
            [ox + clusterW * 0.29, baseY + 62, 11],
          ],
          wrapX,
        );

        // Interlocking rounded letter-head loops (Waw / Mim / Qaf loop)
        const lx = ox + clusterW * 0.68 + wrapX;
        const ly = baseY - 36 + tilt * 0.5;
        const r = 24 + ((c + b) % 3) * 6;
        if (mode === "day") {
          ctx.strokeStyle = "rgba(248, 250, 252, 0.85)";
          ctx.lineWidth = 20;
          ctx.beginPath();
          ctx.arc(lx, ly, r, 0.15 * Math.PI, 1.72 * Math.PI);
          ctx.stroke();
        }
        ctx.strokeStyle = isEmissive ? "#ffe8b6" : glassFill;
        ctx.lineWidth = isEmissive ? 11 : 14;
        ctx.beginPath();
        ctx.arc(lx, ly, r, 0.15 * Math.PI, 1.72 * Math.PI);
        ctx.stroke();

        // Classic diamond diacritical dots (Nuqta diamonds, in pairs or clusters of three)
        const dotCount = (c + b) % 3 === 0 ? 2 : 1;
        for (let d = 0; d < dotCount; d++) {
          const dx = ox + clusterW * 0.5 + d * 24 + wrapX;
          const dy = baseY + ((c + b) % 2 === 0 ? -68 : 74);
          const dr = 10.5;
          ctx.fillStyle = isEmissive ? "#ffe8b6" : glassFill;
          ctx.beginPath();
          ctx.moveTo(dx, dy - dr);
          ctx.lineTo(dx + dr * 1.15, dy);
          ctx.lineTo(dx, dy + dr);
          ctx.lineTo(dx - dr * 1.15, dy);
          ctx.closePath();
          ctx.fill();
        }
      }
    }
  }

  // 3. Subtle interior floor-slab silhouette lines inside daytime glazing for architectural depth
  if (mode === "day" && !isBump) {
    ctx.strokeStyle = "rgba(180, 198, 218, 0.14)";
    ctx.lineWidth = 2;
    for (let y = 32; y < h; y += 64) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }
  }
}

function drawStainlessPanelGrid(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  strokeStyle: string,
  lineWidth = 1.6,
): void {
  // 1,024 diamond diagrid stainless-steel composite panel seams
  ctx.strokeStyle = strokeStyle;
  ctx.lineWidth = lineWidth;
  const stepX = 64;
  const stepY = 96;
  for (let y = -stepY; y <= h + stepY; y += stepY) {
    for (let x = -stepX; x <= w + stepX; x += stepX) {
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + stepX * 0.5, y + stepY);
      ctx.lineTo(x + stepX, y);
      ctx.stroke();
    }
  }
}

function makeMuseumTexturePack(): {
  diffDay: THREE.CanvasTexture;
  diffNight: THREE.CanvasTexture;
  emissiveNight: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
} {
  const w = 2048;
  const h = 1024;

  const build = (mode: "day" | "night-diff" | "night-emissive" | "roughness" | "bump") => {
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d")!;

    if (mode === "day") {
      // Soft Dubai clear-sky metallic reflection gradient (cool sky silver on top + bright chrome mid-belly + warm desert bounce below)
      const bg = ctx.createLinearGradient(0, 0, 0, h);
      bg.addColorStop(0.0, "#eef3f8");
      bg.addColorStop(0.25, "#d8e0ea");
      bg.addColorStop(0.5, "#f1f4f8");
      bg.addColorStop(0.75, "#cfd6de");
      bg.addColorStop(1.0, "#e6dfd5");
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);
      drawStainlessPanelGrid(ctx, w, h, "rgba(71, 85, 105, 0.24)", 1.3);
      drawMonumentalArabicCalligraphy(ctx, w, h, "day");
    } else if (mode === "night-diff") {
      const bg = ctx.createLinearGradient(0, 0, 0, h);
      bg.addColorStop(0, "#101827");
      bg.addColorStop(0.5, "#1b263b");
      bg.addColorStop(1, "#0d1421");
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);
      drawStainlessPanelGrid(ctx, w, h, "rgba(148, 163, 184, 0.16)", 1.2);
      drawMonumentalArabicCalligraphy(ctx, w, h, "night-diff");
    } else if (mode === "night-emissive") {
      ctx.fillStyle = "#000000";
      ctx.fillRect(0, 0, w, h);
      drawMonumentalArabicCalligraphy(ctx, w, h, "night-emissive");
    } else if (mode === "roughness") {
      // Fine brushed stainless-steel panels (~0.24 roughness) vs. mirror-smooth calligraphy glass (~0.08)
      ctx.fillStyle = "#424242";
      ctx.fillRect(0, 0, w, h);
      drawStainlessPanelGrid(ctx, w, h, "#787878", 1.8);
      drawMonumentalArabicCalligraphy(ctx, w, h, "roughness");
    } else {
      // Bump map: slightly raised stainless panels, recessed panel seams and calligraphy window bands
      ctx.fillStyle = "#d8d8d8";
      ctx.fillRect(0, 0, w, h);
      drawStainlessPanelGrid(ctx, w, h, "#969696", 2.0);
      drawMonumentalArabicCalligraphy(ctx, w, h, "bump");
    }

    const tex = new THREE.CanvasTexture(canvas);
    if (mode === "day" || mode === "night-diff" || mode === "night-emissive") {
      tex.colorSpace = THREE.SRGBColorSpace;
    }
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    return tex;
  };

  return {
    diffDay: build("day"),
    diffNight: build("night-diff"),
    emissiveNight: build("night-emissive"),
    roughnessMap: build("roughness"),
    bumpMap: build("bump"),
  };
}

/**
 * Three-story earth-covered undulating green mound (with subtle turf texture and asymmetric slopes)
 */
function createSculptedGreenMoundGeometry(): THREE.BufferGeometry {
  const radialSegs = 72;
  const ringSegs = 26;
  const radiusZ = 88.0;
  const radiusX = 58.0;
  const peakH = 21.8;

  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let r = 0; r <= ringSegs; r++) {
    const t = r / ringSegs;
    const baseY = Math.max(0, peakH * Math.pow(Math.cos(t * Math.PI * 0.5), 1.32));
    const rx = t * radiusX;
    const rz = t * radiusZ;

    for (let s = 0; s <= radialSegs; s++) {
      const a = (s / radialSegs) * Math.PI * 2;
      // Gentle organic hill undulation matching the softly rolling landscaped terraces
      const undulation = Math.sin(a * 3.0 + 0.6) * 1.15 * Math.sin(t * Math.PI);
      const y = Math.max(0, baseY + undulation);
      positions.push(Math.cos(a) * rx, y, Math.sin(a) * rz);
      uvs.push(s / radialSegs, t);
    }
  }

  for (let r = 0; r < ringSegs; r++) {
    for (let s = 0; s < radialSegs; s++) {
      const a = r * (radialSegs + 1) + s;
      const b = (r + 1) * (radialSegs + 1) + s;
      const c = (r + 1) * (radialSegs + 1) + (s + 1);
      const d = r * (radialSegs + 1) + (s + 1);
      indices.push(a, d, b);
      indices.push(b, d, c);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Iconic white parabolic glass gallery arch embedded in the green mound slope (with vertical mullions)
 */
function createEmbeddedHillsideArch(
  width: number,
  height: number,
  rimDepth: number,
  frameMat: THREE.Material,
  glassMat: THREE.Material,
  mullionMat: THREE.Material,
): THREE.Group {
  const g = new THREE.Group();
  const outerR = width * 0.5;
  const shape = new THREE.Shape();
  shape.moveTo(-outerR, 0);
  shape.absarc(0, 0, outerR, Math.PI, 0, true);
  shape.lineTo(outerR - 0.9, 0);
  shape.absarc(0, 0, outerR - 0.9, 0, Math.PI, false);
  shape.closePath();

  const rimGeo = new THREE.ExtrudeGeometry(shape, { depth: rimDepth, bevelEnabled: false });
  rimGeo.translate(0, 0, -rimDepth * 0.5);
  rimGeo.scale(1.0, height / outerR, 1.0);
  const rim = new THREE.Mesh(rimGeo, frameMat);
  rim.rotation.y = Math.PI / 2;
  g.add(rim);

  const paneShape = new THREE.Shape();
  paneShape.moveTo(-(outerR - 0.8), 0);
  paneShape.absarc(0, 0, outerR - 0.8, Math.PI, 0, true);
  paneShape.closePath();
  const paneGeo = new THREE.ShapeGeometry(paneShape, 28);
  paneGeo.scale(1.0, height / outerR, 1.0);
  const pane = new THREE.Mesh(paneGeo, glassMat);
  pane.rotation.y = Math.PI / 2;
  pane.position.x = rimDepth * 0.18;
  pane.userData.isLobbyGlass = true;
  pane.userData.skipLines = true;
  g.add(pane);

  // Vertical aluminum curtain-wall mullions replicating the segmented glazing inside the arch
  const mullionCount = Math.max(4, Math.floor(width / 3.4));
  for (let i = 1; i < mullionCount; i++) {
    const t = (i / mullionCount) * 2 - 1; // -1 .. 1
    const zLocal = t * (outerR - 1.2);
    const maxY = Math.sqrt(Math.max(0.01, 1 - t * t)) * (height - 0.8);
    const mullion = new THREE.Mesh(new THREE.BoxGeometry(0.28, maxY, 0.2), mullionMat);
    mullion.position.set(rimDepth * 0.24, maxY * 0.5, zLocal);
    mullion.userData.skipLines = true;
    g.add(mullion);
  }
  return g;
}

/**
 * Realistic multi-frond Dubai date palm tree
 */
function addDubaiDatePalm(
  parent: THREE.Group,
  trunkMat: THREE.Material,
  frondMat: THREE.Material,
  x: number,
  y: number,
  z: number,
  height = 8.5,
): void {
  const palm = new THREE.Group();
  palm.position.set(x, y, z);

  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.42, height, 8), trunkMat);
  trunk.position.y = height * 0.5;
  trunk.userData.skipLines = true;
  palm.add(trunk);

  const frondCount = 9;
  for (let i = 0; i < frondCount; i++) {
    const ang = (i / frondCount) * Math.PI * 2;
    const frond = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.14, 3.6), frondMat);
    frond.position.set(Math.sin(ang) * 1.45, height + 0.15, Math.cos(ang) * 1.45);
    frond.rotation.set(0.32, ang, 0);
    frond.userData.skipLines = true;
    palm.add(frond);
  }
  parent.add(palm);
}


/**
 * Procedurally generates a Dubai clear-sky / horizon / warm-sand equirectangular reflection map,
 * giving the high-metalness (0.88) brushed stainless torus realistic mirror sheen and horizon bands
 * even without a global HDRI.
 */
function makeDubaiStainlessEnvMap(): THREE.CanvasTexture {
  const w = 512;
  const h = 256;
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const g = c.getContext("2d")!;

  // Upper hemisphere: pale blue Dubai sky to bright silver-white horizon band; lower hemisphere: warm sand grey and green-mound bounce
  const grad = g.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0.0, "#7ea6d0");
  grad.addColorStop(0.28, "#b9d4ec");
  grad.addColorStop(0.45, "#eef5fc");
  grad.addColorStop(0.50, "#ffffff"); // Crisp bright horizon reflection band
  grad.addColorStop(0.54, "#d8d2c6");
  grad.addColorStop(0.70, "#8f8a7d");
  grad.addColorStop(0.86, "#5b694f"); // Soft green-mound bounce reflection
  grad.addColorStop(1.0, "#3b4238");
  g.fillStyle = grad;
  g.fillRect(0, 0, w, h);

  // Overlay bright Dubai sun glint and soft urban glass-tower reflection pillars to enhance curved metallic flow
  const sun = g.createRadialGradient(w * 0.28, h * 0.26, 4, w * 0.28, h * 0.26, 72);
  sun.addColorStop(0, "rgba(255, 253, 245, 1.0)");
  sun.addColorStop(0.35, "rgba(255, 248, 232, 0.65)");
  sun.addColorStop(1, "rgba(255, 248, 232, 0.0)");
  g.fillStyle = sun;
  g.fillRect(0, 0, w, h);

  for (const [bx, bw, alpha] of [
    [0.12, 0.04, 0.22],
    [0.58, 0.05, 0.26],
    [0.74, 0.03, 0.20],
    [0.86, 0.06, 0.24],
  ]) {
    g.fillStyle = `rgba(255, 255, 255, ${alpha})`;
    g.fillRect(w * bx, h * 0.34, w * bw, h * 0.22);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.mapping = THREE.EquirectangularReflectionMapping;
  tex.needsUpdate = true;
  return tex;
}

export function createMuseumOfTheFuture(kit: SurfaceKit): THREE.Group {
  const root = new THREE.Group();
  root.name = "futuremuseum";

  const grassMat = stone(0x4a7c32, 0.92, 0.0);
  const darkFoliageMat = stone(0x365e24, 0.9, 0.0);
  const plazaStone = stone(0xdcd6cb, 0.84, 0.04);
  const concreteTrim = stone(0xf1f5f9, 0.46, 0.12);
  const darkStoneWall = stone(0x6e655a, 0.86, 0.06);
  const mullionMat = stone(0x334155, 0.4, 0.65);

  const texPack = makeMuseumTexturePack();

  // Main brushed stainless steel + monumental recessed Arabic calligraphy glazing material (clearcoat sheen for realistic reflections, soft at night)
  const dubaiEnvMap = makeDubaiStainlessEnvMap();

  const eggMatDay = new THREE.MeshPhysicalMaterial({
    map: texPack.diffDay,
    roughnessMap: texPack.roughnessMap,
    bumpMap: texPack.bumpMap,
    bumpScale: 0.28,
    envMap: dubaiEnvMap,
    envMapIntensity: 1.55,
    color: 0xf8fafc,
    roughness: 0.26,
    metalness: 0.88,
    clearcoat: 0.55,
    clearcoatRoughness: 0.12,
  });
  const eggMatNight = new THREE.MeshPhysicalMaterial({
    map: texPack.diffNight,
    roughnessMap: texPack.roughnessMap,
    bumpMap: texPack.bumpMap,
    bumpScale: 0.28,
    color: 0x64748b,
    roughness: 0.24,
    envMap: dubaiEnvMap,
    envMapIntensity: 0.28,
    metalness: 0.72,
    clearcoat: 0.5,
    clearcoatRoughness: 0.14,
    emissiveMap: texPack.emissiveNight,
    emissive: new THREE.Color(0xffdfa0),
    emissiveIntensity: 1.05,
  });

  const lobbyGlassDay = new THREE.MeshStandardMaterial({
    color: 0x355372,
    roughness: 0.18,
    metalness: 0.28,
    side: THREE.DoubleSide,
  });
  const lobbyGlassNight = new THREE.MeshStandardMaterial({
    color: 0xfef3c7,
    emissive: 0xfbbf24,
    emissiveIntensity: 1.15,
    roughness: 0.18,
    side: THREE.DoubleSide,
  });

  // 1. Left dry-hung stone retaining terrace wing and louvered colonnade (matching lower-left base complex)
  const terraceWall = box(root, darkStoneWall, 24, 11.5, 22, 42, 0, 76);
  terraceWall.userData.skipLines = true;
  for (let lz = 46; lz <= 66; lz += 3.2) {
    const fin = box(root, concreteTrim, 2.2, 7.6, 0.55, 44, 0, lz);
    fin.userData.skipLines = true;
  }

  // 2. Continuous curved three-story earth-covered green mound
  const moundGeo = createSculptedGreenMoundGeometry();
  const mound = new THREE.Mesh(moundGeo, grassMat);
  mound.userData.skipLines = true;
  mound.userData.keepUv = true;
  mound.position.set(0, 0, 3.0);
  root.add(mound);

  // Signature white concrete sloped walkway copings and double-level glass arches on the mound slope
  for (const side of [1, -1]) {
    // Taller left main-entrance parabolic glass arch
    const mainArch = createEmbeddedHillsideArch(24.0, 9.2, 4.2, concreteTrim, lobbyGlassDay, mullionMat);
    mainArch.position.set(side * 37.5, 0, 18.0);
    mainArch.rotation.z = side * 0.16;
    if (side < 0) mainArch.rotation.y = Math.PI;
    root.add(mainArch);

    // Upper-right wide low-slung elliptical viewing glass gallery arch
    const upperArch = createEmbeddedHillsideArch(28.0, 6.4, 3.8, concreteTrim, lobbyGlassDay, mullionMat);
    upperArch.position.set(side * 35.5, 5.2, -22.0);
    upperArch.rotation.z = side * 0.18;
    if (side < 0) upperArch.rotation.y = Math.PI;
    root.add(upperArch);

    // Lower-right recessed underpass portal at the base of the slope
    const underpassFrame = box(root, concreteTrim, 3.2, 4.6, 13.5, side * 49.0, 0, -28.0);
    underpassFrame.userData.skipLines = true;
    const underpassVoid = box(root, lobbyGlassDay, 3.5, 3.8, 11.8, side * 49.1, 0, -28.0);
    underpassVoid.userData.isLobbyGlass = true;
    underpassVoid.userData.skipLines = true;

    // White concrete landscaped walkway parapet ribbons ascending gracefully along the slope
    const rampRibbon = box(root, concreteTrim, 1.2, 0.9, 54.0, side * 43.0, 4.2, -4.0);
    rampRibbon.rotation.x = -0.14;
    rampRibbon.userData.skipLines = true;
  }

  // 3. High-precision asymmetric "Eye of the Future" stainless-steel torus (slender left, fuller right, monumental calligraphy window ribbons)
  const eggGeo = createFutureTorusGeometry(160, 72);
  const eggMesh = new THREE.Mesh(eggGeo, eggMatDay);
  eggMesh.userData.keepUv = true;
  eggMesh.castShadow = true;
  eggMesh.receiveShadow = true;
  root.add(eggMesh);

  // 4. Date palm groves and native UAE drought-tolerant trees/shrubs (Ghaf / Acacia) on the mound crest
  const trunkMat = stone(0x7c5c3e, 0.9, 0.02);
  const palmCoords: Array<[number, number, number]> = [
    [51, 0, 44], [50, 0, 32], [49, 0, 22], [51, 0, 4], [53, 0, -6], [54, 0, -38],
    [-48, 0, 40], [-49, 0, 18], [-49, 0, -28],
  ];
  for (const [px, py, pz] of palmCoords) {
    addDubaiDatePalm(root, trunkMat, darkFoliageMat, px, py, pz, 8.2 + ((Math.abs(px + pz) % 3) * 0.8));
  }

  // Drought-tolerant tree canopies along the right ridge of the green mound
  const crestTrees: Array<[number, number, number, number]> = [
    [26, 13.8, -42, 3.2],
    [22, 14.5, -50, 3.6],
    [16, 14.2, -58, 3.0],
    [-24, 13.8, -44, 3.1],
  ];
  for (const [tx, ty, tz, tr] of crestTrees) {
    const canopy = new THREE.Mesh(new THREE.DodecahedronGeometry(tr, 1), darkFoliageMat);
    canopy.position.set(tx, ty + tr * 0.55, tz);
    canopy.scale.set(1.15, 0.78, 1.15);
    canopy.userData.skipLines = true;
    root.add(canopy);
  }

  // 5. Dubai Metro viaduct along Sheikh Zayed Road and enclosed futuristic pedestrian skybridge
  const bridge = box(root, plazaStone, 11.5, 2.6, 192.0, 94.0, 8.5, 0);
  bridge.userData.skipLines = true;
  for (let bz = -72; bz <= 72; bz += 24.0) {
    cyl(root, concreteTrim, 0.78, 0.95, 8.5, 94.0, 0, bz, 12);
  }
  const bridgeDeckTrim = box(root, concreteTrim, 12.2, 0.65, 192.0, 94.0, 11.1, 0);
  bridgeDeckTrim.userData.skipLines = true;

  // Streamlined glass-and-metal aerial walkway linking the Metro station to the Museum of the Future
  const pedTube = box(root, concreteTrim, 32.0, 3.9, 5.4, 70.0, 9.2, 70.0);
  pedTube.userData.skipLines = true;
  const pedGlass = box(root, lobbyGlassDay, 28.0, 2.2, 5.65, 70.0, 10.0, 70.0);
  pedGlass.userData.isLobbyGlass = true;
  pedGlass.userData.skipLines = true;

  // 6. Day/night lighting switcher (soft warm-gold uplighting on the metallic shell + cool moonlight rim)
  const voidLight = new THREE.PointLight(0xdbe8ff, 0, 130, 1.65);
  voidLight.position.set(-18, 52.0, 18.0);
  root.add(voidLight);

  // Restrained low warm-amber path lights on the green mound to prevent over-bright turf at night
  const pathLampMat = new THREE.MeshStandardMaterial({
    color: 0x334155,
    emissive: new THREE.Color(0xfbbf24),
    emissiveIntensity: 0.0,
    roughness: 0.3,
  });
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 1.4 - 0.5;
    const bx = Math.cos(a) * 58;
    const bz = Math.sin(a) * 44 + 3.0;
    const bollard = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.32, 1.1, 8), pathLampMat);
    bollard.position.set(bx, 1.2, bz);
    bollard.userData.skipLines = true;
    root.add(bollard);
  }

  const hillSpot = new THREE.PointLight(0xffd28a, 0, 75, 1.8);
  hillSpot.position.set(42.0, 12.0, 12.0);
  root.add(hillSpot);

  void kit;
  root.userData.hasInspection = true;
  root.userData.setNightMode = (night: boolean) => {
    eggMesh.material = night ? eggMatNight : eggMatDay;
    grassMat.color.setHex(night ? 0x112115 : 0x4a7c32);
    pathLampMat.emissiveIntensity = night ? 1.4 : 0.0;
    root.traverse((c) => {
      const m = c as THREE.Mesh;
      if (m.userData?.isLobbyGlass) {
        m.material = night ? lobbyGlassNight : lobbyGlassDay;
      }
    });
    voidLight.intensity = night ? 260 : 0.0;
    hillSpot.intensity = night ? 75 : 0.0;
  };

  return root;
}
