import * as THREE from "three";
import { type SurfaceKit } from "../surfaces";

function makeSydneyTileTexture(): THREE.CanvasTexture {
  const sz = 1024;
  const c = document.createElement("canvas");
  c.width = sz;
  c.height = sz;
  const g = c.getContext("2d")!;

  // Swedish Höganäs self-cleaning ceramic tile base: pearlescent off-white
  g.fillStyle = "#fafaf9";
  g.fillRect(0, 0, sz, sz);

  // Draw signature chevron tile-lid grid pattern
  const lidW = 32;
  const lidH = 64;
  for (let y = 0; y < sz; y += lidH) {
    const row = Math.floor(y / lidH);
    for (let x = 0; x < sz; x += lidW) {
      const col = Math.floor(x / lidW);
      const isMatte = (row + col) % 3 === 0;
      g.fillStyle = isMatte ? "#ede7dc" : "#ffffff";
      g.fillRect(x + 1, y + 1, lidW - 2, lidH - 2);

      g.strokeStyle = "rgba(180, 168, 145, 0.28)";
      g.lineWidth = 1;
      g.beginPath();
      if ((row + col) % 2 === 0) {
        g.moveTo(x + 1, y + 1);
        g.lineTo(x + lidW - 1, y + lidH - 1);
      } else {
        g.moveTo(x + lidW - 1, y + 1);
        g.lineTo(x + 1, y + lidH - 1);
      }
      g.stroke();
    }
  }

  g.strokeStyle = "rgba(150, 138, 120, 0.4)";
  g.lineWidth = 1.5;
  for (let y = 0; y <= sz; y += lidH) {
    g.beginPath();
    g.moveTo(0, y);
    g.lineTo(sz, y);
    g.stroke();
  }
  for (let x = 0; x <= sz; x += lidW) {
    g.beginPath();
    g.moveTo(x, 0);
    g.lineTo(x, sz);
    g.stroke();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(8, 8);
  return tex;
}

interface UtzonVaultOptions {
  spanW: number;
  peakH: number;
  depthD: number;
  facing: 1 | -1;
  /** Spherical ridge start/apex angles and forward lean: models the progressive lift from low forward-leaning outer shells to tall steep main vaults. */
  thetaBase?: number;
  thetaTip?: number;
  tipOverhangRatio?: number;
  hasGlass?: boolean;
  glassCantilever?: number;
  glassBaseY?: number;
  tileMat: THREE.Material;
  ridgeMat: THREE.Material;
  archRimMat: THREE.Material;
  glassMat: THREE.Material;
  mullionMat: THREE.Material;
}

// Utzon pointed spherical-triangle sail shell builder
function makeUtzonSphericalVault(opts: UtzonVaultOptions): THREE.Group {
  const vault = new THREE.Group();
  const {
    spanW,
    peakH,
    depthD,
    facing,
    thetaBase = 0.14,
    thetaTip = 1.10,
    tipOverhangRatio = 0.30,
    hasGlass = true,
    glassCantilever = 12,
    glassBaseY = 0,
    tileMat,
    ridgeMat,
    archRimMat,
    glassMat,
    mullionMat,
  } = opts;

  // Dual-offset-center Gothic pointed arch profile (wings meet at a crisp central ridge, never a flat dome)
  const cArc = 0.85;
  const rArc = Math.hypot(cArc, 1 + cArc);
  const aTop = Math.atan2(1 + cArc, cArc);
  const aBot = Math.atan2(cArc, 1 + cArc);

  // Longitudinal main-ridge spherical arc (rising progressively: low forward outer -> lifted middle -> steep main peak)
  const sinBase = Math.sin(thetaBase);
  const sinSpan = Math.sin(thetaTip) - sinBase;
  const cosBase = Math.cos(thetaBase);
  const cosSpan = cosBase - Math.cos(thetaTip);

  const tipOverhang = depthD * tipOverhangRatio;
  const cornerSweepBack = depthD * 0.24;
  const zRear = -facing * depthD;
  const zTip = facing * tipOverhang;

  function evalPoint(u: number, v: number, side: 1 | -1, withFlute = true): THREE.Vector3 {
    const tau = Math.max(0, Math.min(1, 1 - u));
    const theta = thetaBase + tau * (thetaTip - thetaBase);
    const spineYFrac = (Math.sin(theta) - sinBase) / sinSpan;
    const spineZFrac = (cosBase - Math.cos(theta)) / cosSpan;

    const ry = peakH * spineYFrac;
    const rz = zRear + spineZFrac * (zTip - zRear);

    // Spherical triangle fan width: broad at mouth, smoothly converging to rear hinged pedestal
    const halfW = (spanW * 0.5) * Math.pow(Math.max(0, 1 - u), 0.82) + 0.55;

    // Pointed-arch cross-section dual-arc coords (v=0 at central ridge, v=1 at side springings)
    const a = aTop + v * (aBot - aTop);
    const xFrac = -cArc + rArc * Math.cos(a);
    const yFrac = Math.max(0, -cArc + rArc * Math.sin(a));

    const cx0 = side * halfW * xFrac;
    const cy0 = ry * yFrac;

    // Mouth edge sweeps steeply back from the projecting beak toward both corners for the signature soaring profile
    const sweepRatio = Math.pow(Math.max(0, v), 1.15);
    const mouthDeltaZ = -facing * sweepRatio * (tipOverhang + cornerSweepBack) * (1 - u);
    const cz0 = rz + mouthDeltaZ;

    if (!withFlute) {
      return new THREE.Vector3(cx0, cy0, cz0);
    }

    // Precast concrete radiating fan-rib fluting (zero perturbation along central ridge v=0)
    const ribEnvelope = Math.sin(v * Math.PI * 0.5) * (1 - u * 0.85);
    const flute = Math.cos(v * Math.PI * 14.0) * 0.12 * ribEnvelope;
    const cx = cx0 + side * flute * Math.cos(v * Math.PI * 0.5);
    const cy = Math.max(0, cy0 + flute * Math.sin(v * Math.PI * 0.5));
    return new THREE.Vector3(cx, cy, cz0);
  }

  const segsU = 30;
  const segsV = 20;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (const side of [-1, 1] as const) {
    const startIdx = positions.length / 3;

    for (let i = 0; i <= segsU; i++) {
      const u = i / segsU;
      for (let j = 0; j <= segsV; j++) {
        const v = j / segsV;
        const p = evalPoint(u, v, side, true);
        positions.push(p.x, p.y, p.z);
        uvs.push(side > 0 ? v : 1.0 - v, u);
      }
    }

    const outwardCCW = side * facing > 0;
    for (let i = 0; i < segsU; i++) {
      for (let j = 0; j < segsV; j++) {
        const p0 = startIdx + i * (segsV + 1) + j;
        const p1 = p0 + 1;
        const p2 = p0 + (segsV + 1);
        const p3 = p2 + 1;
        if (outwardCCW) {
          indices.push(p0, p1, p2, p1, p3, p2);
        } else {
          indices.push(p0, p2, p1, p1, p2, p3);
        }
      }
    }
  }

  const shellGeo = new THREE.BufferGeometry();
  shellGeo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  shellGeo.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  shellGeo.setIndex(indices);
  shellGeo.computeVertexNormals();

  const shellMesh = new THREE.Mesh(shellGeo, tileMat);
  shellMesh.userData.isShell = true;
  shellMesh.userData.keepUv = true;
  vault.add(shellMesh);

  // 1. Crisp pointed precast concrete arch rim
  const rimPositions: number[] = [];
  const rimIndices: number[] = [];
  for (const side of [-1, 1] as const) {
    const rStart = rimPositions.length / 3;
    for (let j = 0; j <= segsV; j++) {
      const v = j / segsV;
      const outer = evalPoint(0, v, side, false);
      const inner = evalPoint(0.03, v, side, false);
      const inwardScale = 0.945;
      inner.x *= inwardScale;
      inner.y *= inwardScale;

      rimPositions.push(outer.x, outer.y, outer.z);
      rimPositions.push(inner.x, inner.y, inner.z);
    }
    const outwardCCW = side * facing > 0;
    for (let j = 0; j < segsV; j++) {
      const a = rStart + j * 2;
      const b = a + 1;
      const c = a + 2;
      const d = a + 3;
      if (outwardCCW) {
        rimIndices.push(a, c, b, b, c, d);
      } else {
        rimIndices.push(a, b, c, b, d, c);
      }
    }
  }
  const rimGeo = new THREE.BufferGeometry();
  rimGeo.setAttribute("position", new THREE.Float32BufferAttribute(rimPositions, 3));
  rimGeo.setIndex(rimIndices);
  rimGeo.computeVertexNormals();
  const rimMesh = new THREE.Mesh(rimGeo, archRimMat);
  vault.add(rimMesh);

  // 2. Sharp beveled diamond spine cap accentuating the pointed ridge
  const spineHalfW = 0.42;
  const spineApexH = 0.65;
  const spineSteps = 26;
  const spinePos: number[] = [];
  const spineIdx: number[] = [];
  for (let i = 0; i <= spineSteps; i++) {
    const u = i / spineSteps;
    const c = evalPoint(u, 0, 1, false);
    const wScale = 1 - u * 0.55;
    // 3-vertex V-shaped ridge cap: left shoulder, crest, right shoulder
    spinePos.push(
      c.x - spineHalfW * wScale, Math.max(0, c.y - 0.12), c.z,
      c.x, c.y + spineApexH * wScale, c.z + facing * 0.18 * (1 - u),
      c.x + spineHalfW * wScale, Math.max(0, c.y - 0.12), c.z,
    );
  }
  for (let i = 0; i < spineSteps; i++) {
    const a = i * 3;
    const b = (i + 1) * 3;
    if (facing > 0) {
      spineIdx.push(a, a + 1, b, a + 1, b + 1, b);
      spineIdx.push(a + 1, a + 2, b + 1, a + 2, b + 2, b + 1);
    } else {
      spineIdx.push(a, b, a + 1, a + 1, b, b + 1);
      spineIdx.push(a + 1, b + 1, a + 2, a + 2, b + 1, b + 2);
    }
  }
  const spineGeo = new THREE.BufferGeometry();
  spineGeo.setAttribute("position", new THREE.Float32BufferAttribute(spinePos, 3));
  spineGeo.setIndex(spineIdx);
  spineGeo.computeVertexNormals();
  const spineMesh = new THREE.Mesh(spineGeo, ridgeMat);
  vault.add(spineMesh);

  // 3. Peter Hall faceted cantilevered amber glass curtain wall (hugging arch mouth; clerestory type tucks into the forward shell back)
  if (hasGlass) {
    const folds = 6;
    const glassPos: number[] = [];
    const glassInd: number[] = [];

    const topPts: THREE.Vector3[] = [];
    const midPts: THREE.Vector3[] = [];
    const botPts: THREE.Vector3[] = [];
    const isClerestory = glassBaseY > 0.5;

    for (let k = 0; k <= folds; k++) {
      const alpha = (k / folds) * 2.0 - 1.0; // [-1, 1]
      const side: 1 | -1 = alpha >= 0 ? 1 : -1;
      // For upper clerestory glass, narrow the sweep angle so the base lands inside the lower shell crown without overhanging
      const vFrac = Math.abs(alpha) * (isClerestory ? 0.58 : 1.0);

      // Match the pointed arch leading edge slightly recessed inside the shell for a tight apex fit
      const archPt = evalPoint(0.035, vFrac, side, false);
      const ty = Math.max(glassBaseY + 1.5, archPt.y * 0.96);
      const tx = archPt.x * 0.93;
      const tz = archPt.z;
      topPts.push(new THREE.Vector3(tx, ty, tz));

      if (isClerestory) {
        // Clerestory base tucks smoothly into the preceding shell spine
        const bx = tx * 0.96;
        const by = Math.max(0, glassBaseY - 4.0);
        const bz = tz - facing * 1.4;
        botPts.push(new THREE.Vector3(bx, by, bz));

        const my = by + (ty - by) * 0.5;
        const mx = (tx + bx) * 0.5 + (k % 2 === 1 ? alpha * 0.8 : 0);
        const mz = (tz + bz) * 0.5 + facing * (k % 2 === 1 ? 1.2 : 0.3);
        midPts.push(new THREE.Vector3(mx, my, mz));
      } else {
        // Main front hall: lower glass flares outward overlooking the harbor
        const bx = alpha * (spanW * 0.47);
        const by = 0;
        const bz = zTip + facing * (glassCantilever - vFrac * (tipOverhang + cornerSweepBack * 0.8));
        botPts.push(new THREE.Vector3(bx, by, bz));

        const my = by + (ty - by) * 0.44;
        const mx = (tx + bx) * 0.5 + (k % 2 === 1 ? alpha * 1.4 : 0);
        const mz = (tz + bz) * 0.5 + facing * (k % 2 === 1 ? 2.0 : 0.5);
        midPts.push(new THREE.Vector3(mx, my, mz));
      }
    }

    for (let k = 0; k < folds; k++) {
      const t0 = topPts[k];
      const t1 = topPts[k + 1];
      const m0 = midPts[k];
      const m1 = midPts[k + 1];
      const b0 = botPts[k];
      const b1 = botPts[k + 1];

      const idx0 = glassPos.length / 3;
      glassPos.push(t0.x, t0.y, t0.z, t1.x, t1.y, t1.z, m1.x, m1.y, m1.z, m0.x, m0.y, m0.z);
      if (facing > 0) {
        glassInd.push(idx0, idx0 + 2, idx0 + 1, idx0, idx0 + 3, idx0 + 2);
      } else {
        glassInd.push(idx0, idx0 + 1, idx0 + 2, idx0, idx0 + 2, idx0 + 3);
      }

      const idx1 = glassPos.length / 3;
      glassPos.push(m0.x, m0.y, m0.z, m1.x, m1.y, m1.z, b1.x, b1.y, b1.z, b0.x, b0.y, b0.z);
      if (facing > 0) {
        glassInd.push(idx1, idx1 + 2, idx1 + 1, idx1, idx1 + 3, idx1 + 2);
      } else {
        glassInd.push(idx1, idx1 + 1, idx1 + 2, idx1, idx1 + 2, idx1 + 3);
      }
    }

    const gGeo = new THREE.BufferGeometry();
    gGeo.setAttribute("position", new THREE.Float32BufferAttribute(glassPos, 3));
    gGeo.setIndex(glassInd);
    gGeo.computeVertexNormals();

    const gMesh = new THREE.Mesh(gGeo, glassMat);
    gMesh.userData.isGlass = true;
    vault.add(gMesh);

    // Dark bronze vertical mullions
    for (let k = 0; k <= folds; k++) {
      const pts = [topPts[k], midPts[k], botPts[k]];
      const mCurve = new THREE.CatmullRomCurve3(pts);
      const mGeo = new THREE.TubeGeometry(mCurve, 12, 0.28, 6, false);
      const mMul = new THREE.Mesh(mGeo, mullionMat);
      vault.add(mMul);
    }
  }

  return vault;
}

// Side louvre shells between main vaults
function makeSideLouvreShell(
  spanW: number,
  peakH: number,
  depthD: number,
  facing: 1 | -1,
  tileMat: THREE.Material,
  ridgeMat: THREE.Material,
  archRimMat: THREE.Material,
  mullionMat: THREE.Material,
): THREE.Group {
  const g = new THREE.Group();
  const vault = makeUtzonSphericalVault({
    spanW,
    peakH,
    depthD,
    facing,
    hasGlass: false,
    tileMat,
    ridgeMat,
    archRimMat,
    glassMat: mullionMat,
    mullionMat,
  });
  g.add(vault);

  const louvreCount = 5;
  for (let k = 1; k < louvreCount; k++) {
    const frac = (k / louvreCount) * 2 - 1;
    const x = frac * (spanW * 0.34);
    const lH = peakH * 0.5 * (1 - Math.abs(frac) * 0.65);
    const louvre = new THREE.Mesh(new THREE.BoxGeometry(0.3, lH, 1.2), mullionMat);
    louvre.position.set(x, lH * 0.5, -facing * depthD * 0.28);
    g.add(louvre);
  }
  return g;
}

export function createSydneyOperaHouse(_kit: SurfaceKit): THREE.Group {
  const group = new THREE.Group();
  group.name = "SydneyOperaHouse";

  const tileTex = makeSydneyTileTexture();

  const shellMatDay = new THREE.MeshStandardMaterial({
    map: tileTex,
    color: 0xfcfcfc,
    roughness: 0.22,
    metalness: 0.05,
    side: THREE.DoubleSide,
  });
  const shellMatNight = new THREE.MeshStandardMaterial({
    map: tileTex,
    color: 0xffeedd,
    emissive: new THREE.Color(0x5c4224),
    emissiveIntensity: 0.22,
    roughness: 0.28,
    metalness: 0.08,
    side: THREE.DoubleSide,
  });

  const ridgeMat = new THREE.MeshStandardMaterial({
    color: 0xf8fafc,
    roughness: 0.18,
    metalness: 0.08,
    side: THREE.DoubleSide,
  });

  const archRimMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    roughness: 0.45,
    metalness: 0.05,
    side: THREE.DoubleSide,
  });

  const amberGlassMatDay = new THREE.MeshStandardMaterial({
    color: 0xd9923b,
    metalness: 0.28,
    roughness: 0.20,
    opacity: 0.82,
    transparent: true,
    side: THREE.DoubleSide,
  });
  const amberGlassMatNight = new THREE.MeshStandardMaterial({
    color: 0xffedd5,
    emissive: new THREE.Color(0xf59e0b),
    emissiveIntensity: 1.15,
    metalness: 0.25,
    roughness: 0.18,
    side: THREE.DoubleSide,
  });

  const mullionMat = new THREE.MeshStandardMaterial({
    color: 0x22150c,
    metalness: 0.85,
    roughness: 0.32,
  });

  const podiumMat = new THREE.MeshStandardMaterial({
    color: 0xad9e8d,
    roughness: 0.82,
    metalness: 0.04,
  });


  // ==========================================
  // 1. Bennelong Point monumental granite podium (183 m x 120 m true scale hugging the peninsula contour)
  // ==========================================
  const PODIUM_H = 11.5;

  const mainPodiumShape = new THREE.Shape();
  const mw = 54;
  const mzNorth = 80;
  const mzSouth = -76;
  mainPodiumShape.moveTo(-mw + 14, mzNorth);
  mainPodiumShape.lineTo(mw - 14, mzNorth);
  mainPodiumShape.lineTo(mw, mzNorth - 16);
  mainPodiumShape.lineTo(mw, mzSouth);
  mainPodiumShape.lineTo(-mw, mzSouth);
  mainPodiumShape.lineTo(-mw, mzNorth - 16);
  mainPodiumShape.closePath();

  const mainPodiumGeo = new THREE.ExtrudeGeometry(mainPodiumShape, { depth: PODIUM_H, bevelEnabled: false });
  mainPodiumGeo.rotateX(Math.PI * 0.5);
  const mainPodiumMesh = new THREE.Mesh(mainPodiumGeo, podiumMat);
  mainPodiumMesh.position.set(0, PODIUM_H, 0);
  group.add(mainPodiumMesh);

  // Signature pink-granite treads, dark risers, and nighttime step strip lights for crisp step definition
  const stepTreadMat = new THREE.MeshStandardMaterial({
    color: 0xcabaa5,
    roughness: 0.78,
    metalness: 0.04,
  });
  const stepRiserMat = new THREE.MeshStandardMaterial({
    color: 0x766858,
    roughness: 0.88,
    metalness: 0.04,
  });
  const stepLightMat = new THREE.MeshStandardMaterial({
    color: 0xfff3d6,
    emissive: 0xffc670,
    emissiveIntensity: 0.0,
    roughness: 0.3,
  });

  // 1A. South 94 m Monumental Steps (3 stair flights + 2 viewing landings + stepped granite cheek walls)
  const stairW = 94;
  const flights = 3;
  const stepsPerFlight = 7;
  const landingDepth = 3.6;
  const stepD = 1.45;
  const totalSteps = flights * stepsPerFlight;
  const rise = PODIUM_H / totalSteps;
  let curZ = mzSouth;
  let curTopY = PODIUM_H;

  for (let f = 0; f < flights; f++) {
    for (let st = 0; st < stepsPerFlight; st++) {
      curTopY -= rise;
      curZ -= stepD;
      const h = Math.max(0.35, curTopY);
      // Light pink-granite tread
      const tread = new THREE.Mesh(new THREE.BoxGeometry(stairW, h, stepD + 0.08), stepTreadMat);
      tread.position.set(0, h * 0.5, curZ);
      group.add(tread);
      // Dark riser shadow line for clear step rhythm at all distances
      const riser = new THREE.Mesh(new THREE.BoxGeometry(stairW + 0.1, rise * 0.72, 0.16), stepRiserMat);
      riser.position.set(0, curTopY + rise * 0.36, curZ - stepD * 0.5);
      riser.userData.skipLines = true;
      group.add(riser);
    }
    // Broad landing at the base of each flight with concealed warm night light strip
    if (f < flights - 1) {
      curZ -= landingDepth * 0.5;
      const landH = Math.max(0.4, curTopY);
      const landing = new THREE.Mesh(new THREE.BoxGeometry(stairW + 1.0, landH, landingDepth), podiumMat);
      landing.position.set(0, landH * 0.5, curZ);
      group.add(landing);

      const ledBar = new THREE.Mesh(new THREE.BoxGeometry(stairW - 4, 0.22, 0.24), stepLightMat);
      ledBar.position.set(0, curTopY + 0.12, curZ - landingDepth * 0.48);
      ledBar.userData.skipLines = true;
      group.add(ledBar);
      curZ -= landingDepth * 0.5;
    }
  }
  // Stepped granite cheek walls flanking the monumental stairs
  const stairTotalLen = mzSouth - curZ + 1.2;
  for (const side of [-1, 1] as const) {
    const cx = side * (stairW * 0.5 + 1.4);
    for (let k = 0; k < 5; k++) {
      const frac = 1 - k / 5;
      const segLen = stairTotalLen / 5;
      const segH = PODIUM_H * frac + 1.1;
      const cheek = new THREE.Mesh(new THREE.BoxGeometry(2.6, segH, segLen + 0.2), podiumMat);
      cheek.position.set(cx, segH * 0.5, mzSouth - (k + 0.5) * segLen);
      group.add(cheek);
    }
  }

  // 1B. North harborfront stepped viewing terrace below the Concert Hall and Theatre glass walls
  for (let nt = 0; nt < 5; nt++) {
    const h = PODIUM_H * (1 - (nt + 1) * 0.17);
    const zPos = mzNorth + (nt + 0.5) * 2.2;
    const wNorth = 78 - nt * 3.5;
    const nStep = new THREE.Mesh(new THREE.BoxGeometry(wNorth, h, 2.25), nt % 2 === 0 ? stepTreadMat : podiumMat);
    nStep.position.set(0, h * 0.5, zPos);
    group.add(nStep);
    const nRiser = new THREE.Mesh(new THREE.BoxGeometry(wNorth + 0.1, 0.55, 0.18), stepRiserMat);
    nRiser.position.set(0, h - 0.3, zPos + 1.12);
    nRiser.userData.skipLines = true;
    group.add(nRiser);
  }

  // ==========================================
  // 2. West Main Hall: Concert Hall (Hall A on +X west, 3 north-facing stepped sails + 1 south-facing sail, peak 67 m)
  // ==========================================
  const hallA = new THREE.Group();
  hallA.position.set(14, PODIUM_H, 4);
  hallA.rotation.y = 0.04; // Slight axis rotation matching satellite imagery

  // 3 stepped north-facing harbor sails (facing = +1, climbing south to 55.5 m peak)
  const vA_n1 = makeUtzonSphericalVault({
    spanW: 38,
    peakH: 31,
    depthD: 34,
    facing: 1,
    thetaBase: 0.06,
    thetaTip: 1.28,
    tipOverhangRatio: 0.44,
    hasGlass: true,
    glassCantilever: 11,
    glassBaseY: 0,
    tileMat: shellMatDay,
    ridgeMat,
    archRimMat,
    glassMat: amberGlassMatDay,
    mullionMat,
  });
  vA_n1.position.set(0, 0, 44);
  hallA.add(vA_n1);

  const vA_n2 = makeUtzonSphericalVault({
    spanW: 44,
    peakH: 45,
    depthD: 35,
    facing: 1,
    thetaBase: 0.18,
    thetaTip: 1.04,
    tipOverhangRatio: 0.27,
    hasGlass: true,
    glassCantilever: 8,
    glassBaseY: 16,
    tileMat: shellMatDay,
    ridgeMat,
    archRimMat,
    glassMat: amberGlassMatDay,
    mullionMat,
  });
  vA_n2.position.set(0, 0, 26);
  hallA.add(vA_n2);

  const vA_n3 = makeUtzonSphericalVault({
    spanW: 48,
    peakH: 56.5,
    depthD: 36,
    facing: 1,
    thetaBase: 0.30,
    thetaTip: 0.84,
    tipOverhangRatio: 0.14,
    hasGlass: true,
    glassCantilever: 8,
    glassBaseY: 24,
    tileMat: shellMatDay,
    ridgeMat,
    archRimMat,
    glassMat: amberGlassMatDay,
    mullionMat,
  });
  vA_n3.position.set(0, 0, 4);
  hallA.add(vA_n3);

  // Back-to-back south-facing sail (facing = -1, opening toward the Monumental Steps)
  const vA_s1 = makeUtzonSphericalVault({
    spanW: 42,
    peakH: 44,
    depthD: 40,
    facing: -1,
    thetaBase: 0.24,
    thetaTip: 0.92,
    tipOverhangRatio: 0.18,
    hasGlass: true,
    glassCantilever: 10,
    glassBaseY: 0,
    tileMat: shellMatDay,
    ridgeMat,
    archRimMat,
    glassMat: amberGlassMatDay,
    mullionMat,
  });
  vA_s1.position.set(0, 0, -28);
  hallA.add(vA_s1);

  const sideA_out = makeSideLouvreShell(16, 19, 20, -1, shellMatDay, ridgeMat, archRimMat, mullionMat);
  sideA_out.position.set(18, 0, -10);
  hallA.add(sideA_out);

  const sideA_in = makeSideLouvreShell(14, 16, 18, 1, shellMatDay, ridgeMat, archRimMat, mullionMat);
  sideA_in.position.set(-18, 0, -10);
  hallA.add(sideA_in);
  group.add(hallA);

  // ==========================================
  // 3. East Hall: Joan Sutherland Theatre (Hall B on -X east, rotated ~11° NE)
  // ==========================================
  const hallB = new THREE.Group();
  hallB.position.set(-30, PODIUM_H, -2);
  hallB.rotation.y = -0.19; // Reproduce the ~11° splay angle between east and west halls seen in satellite imagery

  const vB_n1 = makeUtzonSphericalVault({
    spanW: 31,
    peakH: 26,
    depthD: 29,
    facing: 1,
    thetaBase: 0.06,
    thetaTip: 1.28,
    tipOverhangRatio: 0.44,
    hasGlass: true,
    glassCantilever: 9,
    glassBaseY: 0,
    tileMat: shellMatDay,
    ridgeMat,
    archRimMat,
    glassMat: amberGlassMatDay,
    mullionMat,
  });
  vB_n1.position.set(0, 0, 36);
  hallB.add(vB_n1);

  const vB_n2 = makeUtzonSphericalVault({
    spanW: 36,
    peakH: 38,
    depthD: 31,
    facing: 1,
    thetaBase: 0.18,
    thetaTip: 1.04,
    tipOverhangRatio: 0.27,
    hasGlass: true,
    glassCantilever: 7,
    glassBaseY: 14,
    tileMat: shellMatDay,
    ridgeMat,
    archRimMat,
    glassMat: amberGlassMatDay,
    mullionMat,
  });
  vB_n2.position.set(0, 0, 18);
  hallB.add(vB_n2);

  const vB_n3 = makeUtzonSphericalVault({
    spanW: 39,
    peakH: 46.5,
    depthD: 31,
    facing: 1,
    thetaBase: 0.30,
    thetaTip: 0.84,
    tipOverhangRatio: 0.14,
    hasGlass: true,
    glassCantilever: 7,
    glassBaseY: 20,
    tileMat: shellMatDay,
    ridgeMat,
    archRimMat,
    glassMat: amberGlassMatDay,
    mullionMat,
  });
  vB_n3.position.set(0, 0, -2);
  hallB.add(vB_n3);

  const vB_s1 = makeUtzonSphericalVault({
    spanW: 34,
    peakH: 34,
    depthD: 33,
    facing: -1,
    thetaBase: 0.24,
    thetaTip: 0.92,
    tipOverhangRatio: 0.18,
    hasGlass: true,
    glassCantilever: 8,
    glassBaseY: 0,
    tileMat: shellMatDay,
    ridgeMat,
    archRimMat,
    glassMat: amberGlassMatDay,
    mullionMat,
  });
  vB_s1.position.set(0, 0, -28);
  hallB.add(vB_s1);

  const sideB_out = makeSideLouvreShell(14, 17, 18, 1, shellMatDay, ridgeMat, archRimMat, mullionMat);
  sideB_out.position.set(-15, 0, -12);
  hallB.add(sideB_out);
  group.add(hallB);

  // ==========================================
  // 4. SW Forecourt: Bennelong Restaurant twin-shell group (Hall C, opposing diamond sails at x = +38, z = -56)
  // ==========================================
  const restGroup = new THREE.Group();
  restGroup.position.set(38, PODIUM_H, -56);
  restGroup.rotation.y = 0.08;

  const vC_n = makeUtzonSphericalVault({
    spanW: 22,
    peakH: 20,
    depthD: 22,
    facing: 1,
    hasGlass: true,
    glassCantilever: 6,
    glassBaseY: 0,
    tileMat: shellMatDay,
    ridgeMat,
    archRimMat,
    glassMat: amberGlassMatDay,
    mullionMat,
  });
  vC_n.position.set(0, 0, 5);
  restGroup.add(vC_n);

  const vC_s = makeUtzonSphericalVault({
    spanW: 20,
    peakH: 17,
    depthD: 20,
    facing: -1,
    hasGlass: true,
    glassCantilever: 5,
    glassBaseY: 0,
    tileMat: shellMatDay,
    ridgeMat,
    archRimMat,
    glassMat: amberGlassMatDay,
    mullionMat,
  });
  vC_s.position.set(0, 0, -5);
  restGroup.add(vC_s);

  group.add(restGroup);

  // Soft nighttime Sydney Harbour architectural uplighting (Three.js r184 physical intensities)
  const harborLightW = new THREE.PointLight(0xfff1d6, 0, 220, 1.65);
  harborLightW.position.set(42, 34, 24);
  const harborLightE = new THREE.PointLight(0xfff1d6, 0, 220, 1.65);
  harborLightE.position.set(-48, 32, 12);
  group.add(harborLightW, harborLightE);

  // Night mode toggle
  group.userData.setNightMode = (night: boolean) => {
    harborLightW.intensity = night ? 950 : 0;
    harborLightE.intensity = night ? 850 : 0;
    stepLightMat.emissiveIntensity = night ? 1.6 : 0.0;
    group.traverse((c) => {
      if ((c as THREE.Mesh).userData?.isGlass) {
        (c as THREE.Mesh).material = night ? amberGlassMatNight : amberGlassMatDay;
      }
      if ((c as THREE.Mesh).userData?.isShell) {
        (c as THREE.Mesh).material = night ? shellMatNight : shellMatDay;
      }
    });
  };

  return group;
}
