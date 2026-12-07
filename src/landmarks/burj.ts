import * as THREE from "three";
import { type SurfaceKit } from "../surfaces";

/**
 * Deterministic pseudo-random helper (avoids cross-session rendering jitter)
 */
function seededRand(seed: number): number {
  const x = Math.sin(seed * 127.1 + 311.7) * 43758.5453123;
  return x - Math.floor(x);
}

/**
 * Procedurally generate Burj Khalifa large-scale non-periodic glass curtain-wall texture (with synced bump map):
 * - A single 1024x1024 texture spans 16 floors (~57.6 m) x 24 glass bays (~36.0 m) to eliminate visible tiling
 * - Day: reflective silver-blue low-E glass + horizontal aluminum spandrel bands + vertical brushed stainless-steel tubular fins
 * - Night: deep night-blue glass + ~19% naturally clustered warm-gold/soft-white suite and office windows (no harsh horizontal bands)
 */
function makeBurjFacadeMaps(isNight: boolean): {
  map: THREE.CanvasTexture;
  emissiveMap?: THREE.CanvasTexture;
  bumpMap?: THREE.CanvasTexture;
} {
  const w = 1024;
  const h = 1024;
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const g = c.getContext("2d")!;

  const emCanvas = isNight ? document.createElement("canvas") : null;
  if (emCanvas) {
    emCanvas.width = w;
    emCanvas.height = h;
  }
  const eg = emCanvas ? emCanvas.getContext("2d")! : null;

  const bumpCanvas = !isNight ? document.createElement("canvas") : null;
  if (bumpCanvas) {
    bumpCanvas.width = w;
    bumpCanvas.height = h;
  }
  const bg = bumpCanvas ? bumpCanvas.getContext("2d")! : null;

  const floors = 16;
  const cols = 24;
  const floorH = h / floors; // 64 px
  const colW = w / cols; // ~42.67 px

  if (isNight) {
    const baseGrad = g.createLinearGradient(0, 0, 0, h);
    baseGrad.addColorStop(0, "#081120");
    baseGrad.addColorStop(0.5, "#0d1a2e");
    baseGrad.addColorStop(1, "#070f1d");
    g.fillStyle = baseGrad;
    g.fillRect(0, 0, w, h);

    if (eg) {
      eg.fillStyle = "#000000";
      eg.fillRect(0, 0, w, h);
    }
  } else {
    const baseGrad = g.createLinearGradient(0, 0, w, h);
    baseGrad.addColorStop(0, "#9abbd6");
    baseGrad.addColorStop(0.32, "#c6dff2");
    baseGrad.addColorStop(0.65, "#9ec0dc");
    baseGrad.addColorStop(1, "#85aac9");
    g.fillStyle = baseGrad;
    g.fillRect(0, 0, w, h);

    if (bg) {
      bg.fillStyle = "#707070";
      bg.fillRect(0, 0, w, h);
    }
  }

  for (let f = 0; f < floors; f++) {
    const y = f * floorH;
    const spandrelH = Math.round(floorH * 0.24);
    const glassY = y + spandrelH;
    const glassH = floorH - spandrelH - 3;

    // Horizontal spandrel band
    g.fillStyle = isNight ? "#0a1322" : "#6b8299";
    g.fillRect(0, y, w, spandrelH);
    g.fillStyle = isNight ? "rgba(148, 184, 218, 0.14)" : "rgba(226, 238, 248, 0.72)";
    g.fillRect(0, y + spandrelH - 2, w, 2);

    if (bg) {
      bg.fillStyle = "#a8a8a8";
      bg.fillRect(0, y, w, spandrelH);
      bg.fillStyle = "#d8d8d8";
      bg.fillRect(0, y + spandrelH - 2, w, 2);
    }

    // Clustered nighttime lighting by suite/office bay (1 to 3 adjacent lit panes per cluster)
    let col = 0;
    while (col < cols) {
      const clusterSeed = f * 97 + col * 13 + 7;
      const rCluster = seededRand(clusterSeed);
      const span = rCluster < 0.45 ? 1 : rCluster < 0.8 ? 2 : 3;
      const endCol = Math.min(cols, col + span);

      const litRoll = seededRand(clusterSeed + 503);
      const isLit = isNight && litRoll < 0.19;
      const toneRoll = seededRand(clusterSeed + 1009);
      const brightness = 0.55 + seededRand(clusterSeed + 1511) * 0.42;

      for (let cIdx = col; cIdx < endCol; cIdx++) {
        const x = cIdx * colW + 4;
        const paneW = colW - 8;

        if (isNight) {
          if (isLit && eg) {
            let topCol: string;
            let botCol: string;
            if (toneRoll < 0.58) {
              topCol = `rgba(255, 226, 162, ${brightness.toFixed(2)})`;
              botCol = `rgba(242, 184, 102, ${(brightness * 0.58).toFixed(2)})`;
            } else if (toneRoll < 0.84) {
              topCol = `rgba(255, 242, 214, ${(brightness * 0.92).toFixed(2)})`;
              botCol = `rgba(232, 206, 162, ${(brightness * 0.52).toFixed(2)})`;
            } else {
              topCol = `rgba(210, 234, 255, ${(brightness * 0.86).toFixed(2)})`;
              botCol = `rgba(148, 194, 240, ${(brightness * 0.46).toFixed(2)})`;
            }
            const wg = g.createLinearGradient(x, glassY, x, glassY + glassH);
            wg.addColorStop(0, topCol);
            wg.addColorStop(1, botCol);
            g.fillStyle = wg;
            g.fillRect(x + 1, glassY + 2, paneW - 2, glassH - 4);

            const ewg = eg.createLinearGradient(x, glassY, x, glassY + glassH);
            ewg.addColorStop(0, topCol);
            ewg.addColorStop(1, botCol);
            eg.fillStyle = ewg;
            eg.fillRect(x + 1, glassY + 2, paneW - 2, glassH - 4);

            if (seededRand(f * 53 + cIdx * 29) > 0.65) {
              eg.fillStyle = "rgba(0, 0, 0, 0.28)";
              eg.fillRect(x + 1, glassY + 2, paneW * 0.35, glassH - 4);
            }
          } else {
            const v = 0.14 + seededRand(f * 41 + cIdx * 19) * 0.12;
            g.fillStyle = `rgba(26, 52, 86, ${v.toFixed(2)})`;
            g.fillRect(x + 1, glassY + 2, paneW - 2, glassH - 4);
          }
        } else {
          const shift = (seededRand(f * 37 + cIdx * 17) - 0.5) * 0.14;
          const pg = g.createLinearGradient(x, glassY, x + paneW, glassY + glassH);
          pg.addColorStop(0, `rgba(218, 238, 252, ${(0.44 + shift).toFixed(2)})`);
          pg.addColorStop(0.48, `rgba(126, 170, 206, ${(0.26 + shift).toFixed(2)})`);
          pg.addColorStop(1, `rgba(74, 110, 146, ${(0.38 + shift).toFixed(2)})`);
          g.fillStyle = pg;
          g.fillRect(x, glassY, paneW, glassH);

          g.fillStyle = "rgba(255, 255, 255, 0.26)";
          g.beginPath();
          g.moveTo(x, glassY + glassH * 0.22);
          g.lineTo(x + paneW * 0.62, glassY);
          g.lineTo(x + paneW, glassY);
          g.lineTo(x + paneW * 0.38, glassY + glassH * 0.26);
          g.closePath();
          g.fill();

          if (bg) {
            bg.fillStyle = "#565656";
            bg.fillRect(x, glassY, paneW, glassH);
          }
        }
      }
      col = endCol;
    }
  }

  // Tubular brushed stainless-steel vertical fins
  for (let cIdx = 0; cIdx < cols; cIdx++) {
    const x = Math.round(cIdx * colW);
    g.fillStyle = isNight ? "rgba(130, 152, 178, 0.22)" : "rgba(236, 243, 250, 0.92)";
    g.fillRect(x, 0, 3, h);
    g.fillStyle = isNight ? "rgba(6, 12, 22, 0.82)" : "rgba(52, 70, 92, 0.42)";
    g.fillRect(x + 3, 0, 2, h);

    if (bg) {
      bg.fillStyle = "#f2f2f2";
      bg.fillRect(x, 0, 3, h);
      bg.fillStyle = "#323232";
      bg.fillRect(x + 3, 0, 2, h);
    }
  }

  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.anisotropy = 8;

  const result: {
    map: THREE.CanvasTexture;
    emissiveMap?: THREE.CanvasTexture;
    bumpMap?: THREE.CanvasTexture;
  } = { map };

  if (emCanvas) {
    const emTex = new THREE.CanvasTexture(emCanvas);
    emTex.colorSpace = THREE.SRGBColorSpace;
    emTex.wrapS = THREE.RepeatWrapping;
    emTex.wrapT = THREE.RepeatWrapping;
    emTex.anisotropy = 8;
    result.emissiveMap = emTex;
  }

  if (bumpCanvas) {
    const bTex = new THREE.CanvasTexture(bumpCanvas);
    bTex.colorSpace = THREE.NoColorSpace;
    bTex.wrapS = THREE.RepeatWrapping;
    bTex.wrapT = THREE.RepeatWrapping;
    bTex.anisotropy = 8;
    result.bumpMap = bTex;
  }

  return result;
}

/**
 * Mechanical floor double-height horizontal aluminum louver texture (for the 6 refuge/MEP bands at floors 17/40/73/109/136/155)
 */
function makeMechanicalBandTexture(isNight: boolean): THREE.CanvasTexture {
  const w = 256;
  const h = 128;
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const g = c.getContext("2d")!;

  g.fillStyle = isNight ? "#0b1424" : "#445468";
  g.fillRect(0, 0, w, h);

  for (let y = 0; y < h; y += 6) {
    g.fillStyle = isNight ? "rgba(120, 148, 180, 0.22)" : "rgba(195, 210, 224, 0.42)";
    g.fillRect(0, y, w, 2);
    g.fillStyle = isNight ? "rgba(4, 8, 16, 0.72)" : "rgba(32, 44, 58, 0.45)";
    g.fillRect(0, y + 2, w, 2);
  }
  for (let x = 0; x < w; x += 32) {
    g.fillStyle = isNight ? "rgba(148, 178, 210, 0.16)" : "rgba(218, 228, 238, 0.55)";
    g.fillRect(x, 0, 3, h);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = 8;
  return tex;
}

interface ContourPoint {
  x: number;
  z: number;
  crease: boolean;
}

/**
 * Generate a single wing's scalloped multi-lobe profile from SOM's official typical floor plans:
 * - Each wing chains progressively narrower cylindrical scalloped bays along +X, terminating in a rounded ogival nose
 */
function buildScallopedWingContour(reach: number, baseHalfW: number): ContourPoint[] {
  const pts: ContourPoint[] = [];
  const startX = 2.0; // Extend deep into the central core so all three wings interlock seamlessly at the root
  const clampedReach = Math.max(9.5, reach);

  const bayLen = 9.0;
  const noseLen = Math.min(7.8, Math.max(4.8, (clampedReach - startX) * 0.34));
  const bodyLen = Math.max(0, clampedReach - startX - noseLen);
  const bayCount = Math.max(1, Math.round(bodyLen / bayLen));
  const actualBayLen = bodyLen / bayCount;

  const tipHalfW = Math.max(3.1, baseHalfW - bayCount * 1.55);

  const pushArcSide = (
    x0: number,
    x1: number,
    hw0: number,
    hw1: number,
    bulge: number,
    signZ: 1 | -1,
    segs: number,
    reverse: boolean,
  ) => {
    for (let i = 0; i <= segs; i++) {
      const t = reverse ? 1 - i / segs : i / segs;
      const x = x0 + (x1 - x0) * t;
      const baseW = hw0 + (hw1 - hw0) * t;
      const arch = Math.sin(t * Math.PI) * bulge;
      const z = signZ * (baseW + arch);
      const isEndpoint = i === 0 || i === segs;
      if (i > 0 || pts.length === 0) {
        pts.push({ x, z, crease: isEndpoint });
      }
    }
  };

  // 1. Right side (+Z): chain scalloped arc bays from core to wingtip
  for (let b = 0; b < bayCount; b++) {
    const x0 = startX + b * actualBayLen;
    const x1 = x0 + actualBayLen;
    const hw0 = baseHalfW - b * 1.55;
    const hw1 = Math.max(tipHalfW, hw0 - 1.2);
    const bulge = Math.min(1.5, actualBayLen * 0.165);
    pushArcSide(x0, x1, hw0, hw1, bulge, 1, 5, false);
  }

  // 2. Wingtip rounded/ogival nose (inspired by the Hymenocallis spider-lily petal)
  const noseStartX = startX + bodyLen;
  const noseSegs = 10;
  for (let i = 1; i <= noseSegs; i++) {
    const t = i / noseSegs;
    const ang = (0.5 - t) * Math.PI;
    const cosA = Math.cos(ang);
    const sinA = Math.sin(ang);
    const x = noseStartX + Math.pow(Math.max(0, cosA), 0.88) * noseLen;
    const z = sinA * tipHalfW;
    pts.push({ x, z, crease: i === noseSegs });
  }

  // 3. Left side (-Z): chain symmetric scalloped arc bays back from wingtip to core
  for (let b = bayCount - 1; b >= 0; b--) {
    const x0 = startX + b * actualBayLen;
    const x1 = x0 + actualBayLen;
    const hw0 = baseHalfW - b * 1.55;
    const hw1 = Math.max(tipHalfW, hw0 - 1.2);
    const bulge = Math.min(1.5, actualBayLen * 0.165);
    pushArcSide(x0, x1, hw0, hw1, bulge, -1, 5, true);
  }

  // 4. Close back to the core side
  pts.push({ x: startX, z: baseHalfW, crease: true });

  return pts;
}

/**
 * Build custom arc-length UV side-wall geometry for a single wing:
 * - U follows true arc length (meters), V follows world height Y (meters)
 * - Outward normals use strict CCW winding (a, d, b) & (a, c, d) to prevent backface culling
 * - Smooth shading across each curved lobe with crisp crease normals at lobe junctions
 */
function buildWingWallGeometry(
  contour: ContourPoint[],
  yBottom: number,
  yTop: number,
  tileWidthM = 36.0,
  tileHeightM = 57.6,
  uOffsetM = 0,
): THREE.BufferGeometry {
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  const arcLen: number[] = [0];
  for (let i = 1; i < contour.length; i++) {
    const dx = contour[i].x - contour[i - 1].x;
    const dz = contour[i].z - contour[i - 1].z;
    arcLen.push(arcLen[i - 1] + Math.hypot(dx, dz));
  }

  const vBot = yBottom / tileHeightM;
  const vTop = yTop / tileHeightM;

  let segStart = 0;
  for (let i = 1; i < contour.length; i++) {
    const isEndOfStrip = contour[i].crease || i === contour.length - 1;
    if (!isEndOfStrip) continue;

    const baseVertex = positions.length / 3;
    const count = i - segStart + 1;
    for (let k = segStart; k <= i; k++) {
      const p = contour[k];
      const u = (arcLen[k] + uOffsetM) / tileWidthM;
      positions.push(p.x, yBottom, p.z);
      uvs.push(u, vBot);
      positions.push(p.x, yTop, p.z);
      uvs.push(u, vTop);
    }

    for (let s = 0; s < count - 1; s++) {
      const a = baseVertex + s * 2;
      const b = a + 1;
      const c = a + 2;
      const d = a + 3;
      // Profile winds CCW around +Y in XZ (+Z -> +X -> -Z), so outward normals require triangles (a, d, b) and (a, c, d)
      indices.push(a, d, b, a, c, d);
    }

    segStart = i;
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Generate a horizontal setback roof cap from the scalloped wing profile (with subtle raised parapet coping)
 */
function buildContourCapGeometry(contour: ContourPoint[], thickness: number, scale = 1.0): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  for (let i = 0; i < contour.length; i++) {
    const px = contour[i].x * scale;
    const py = -contour[i].z * scale;
    if (i === 0) shape.moveTo(px, py);
    else shape.lineTo(px, py);
  }
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, { depth: thickness, bevelEnabled: false });
  geo.rotateX(-Math.PI / 2);
  return geo;
}

/**
 * 11. Burj Khalifa (Dubai, 828 m) — precision reconstruction from SOM architectural plans:
 * - Modeled after SOM's official floor plans, buttressed hexagonal core, and Tier 0-27 setback schedule:
 *   1. Buttressed hexagonal central core + three scalloped multi-lobe wings
 *   2. 18 authentic non-linear spiral main setbacks (Tier 0-17, floors 7-163, 28 m -> 586 m), shedding outermost lobes in sequence
 *   3. 6 double-height louvered mechanical/refuge bands (floors 17, 40, 73, 109, 136, 155)
 *   4. 10-tier telescopic steel spire (Tier 18-27, 586 m -> 828 m): lower 3-lobe steel transition + 6 tubular mast sections + aviation beacon
 *   5. Lower multi-tier curved podium and inter-wing glass entrance pavilions per SOM Program Axonometric
 *   6. 1024x1024 non-periodic curtain-wall texture (synced bump + stainless-steel vertical fins) + clustered night suite lighting
 */
export function createBurjKhalifa(_kit: SurfaceKit): THREE.Group {
  const group = new THREE.Group();
  group.name = "BurjKhalifa";

  const dayMaps = makeBurjFacadeMaps(false);
  const nightMaps = makeBurjFacadeMaps(true);
  const mechDayTex = makeMechanicalBandTexture(false);
  const mechNightTex = makeMechanicalBandTexture(true);

  const glassMatDay = new THREE.MeshPhysicalMaterial({
    map: dayMaps.map,
    bumpMap: dayMaps.bumpMap,
    bumpScale: 0.14,
    color: 0xebf4fc,
    metalness: 0.44,
    roughness: 0.11,
    clearcoat: 0.95,
    clearcoatRoughness: 0.06,
    reflectivity: 0.95,
    envMapIntensity: 1.68,
  });

  const glassMatNight = new THREE.MeshPhysicalMaterial({
    map: nightMaps.map,
    color: 0x162438,
    emissive: new THREE.Color(0xfff4e0),
    emissiveMap: nightMaps.emissiveMap,
    emissiveIntensity: 1.15,
    metalness: 0.24,
    roughness: 0.18,
    clearcoat: 0.9,
    clearcoatRoughness: 0.1,
  });

  const mechMatDay = new THREE.MeshStandardMaterial({
    map: mechDayTex,
    color: 0x90a3b6,
    metalness: 0.56,
    roughness: 0.32,
    envMapIntensity: 1.25,
  });

  const mechMatNight = new THREE.MeshStandardMaterial({
    map: mechNightTex,
    color: 0x182538,
    emissive: new THREE.Color(0x4b74a8),
    emissiveMap: mechNightTex,
    emissiveIntensity: 0.28,
    metalness: 0.45,
    roughness: 0.36,
  });

  const terraceRoofMatDay = new THREE.MeshStandardMaterial({
    color: 0x9aa8b6,
    metalness: 0.3,
    roughness: 0.62,
    envMapIntensity: 0.72,
  });

  const terraceRoofMatNight = new THREE.MeshStandardMaterial({
    color: 0x1e2c3e,
    emissive: new THREE.Color(0x5b7ea8),
    emissiveIntensity: 0.14,
    metalness: 0.35,
    roughness: 0.58,
  });

  const trimMatDay = new THREE.MeshStandardMaterial({
    color: 0xdde6f0,
    metalness: 0.74,
    roughness: 0.18,
    envMapIntensity: 1.48,
  });

  const trimMatNight = new THREE.MeshStandardMaterial({
    color: 0xb0c6de,
    emissive: new THREE.Color(0xb4d4f2),
    emissiveIntensity: 0.32,
    metalness: 0.52,
    roughness: 0.24,
  });

  const spireMatDay = new THREE.MeshStandardMaterial({
    color: 0xe4edf5,
    metalness: 0.78,
    roughness: 0.16,
    envMapIntensity: 1.55,
  });

  const spireMatNight = new THREE.MeshStandardMaterial({
    color: 0xbcd0e6,
    emissive: new THREE.Color(0x9abbe0),
    emissiveIntensity: 0.38,
    metalness: 0.55,
    roughness: 0.22,
  });

  const podiumStoneMatDay = new THREE.MeshStandardMaterial({
    color: 0x737d88,
    metalness: 0.12,
    roughness: 0.78,
    envMapIntensity: 0.35,
  });

  const podiumStoneMatNight = new THREE.MeshStandardMaterial({
    color: 0x202a38,
    emissive: new THREE.Color(0x4b5c74),
    emissiveIntensity: 0.14,
    metalness: 0.15,
    roughness: 0.76,
  });

  const beaconMat = new THREE.MeshStandardMaterial({
    color: 0xff204e,
    emissive: new THREE.Color(0xff1744),
    emissiveIntensity: 2.2,
    roughness: 0.2,
  });

  const wallMeshes: THREE.Mesh[] = [];
  const mechMeshes: THREE.Mesh[] = [];
  const roofMeshes: THREE.Mesh[] = [];
  const trimMeshes: THREE.Mesh[] = [];
  const spireMeshes: THREE.Mesh[] = [];
  const podiumStoneMeshes: THREE.Mesh[] = [];

  const wingAngles = [0, (2 * Math.PI) / 3, (4 * Math.PI) / 3];

  const addCustomWall = (
    contour: ContourPoint[],
    yBot: number,
    yTop: number,
    ang: number,
    isMech: boolean,
    uOffset = 0,
  ) => {
    const geo = buildWingWallGeometry(
      contour,
      yBot,
      yTop,
      isMech ? 18.0 : 36.0,
      isMech ? 10.0 : 57.6,
      uOffset,
    );
    const mesh = new THREE.Mesh(geo, isMech ? mechMatDay : glassMatDay);
    mesh.rotation.y = ang;
    mesh.userData.keepUv = true;
    if (isMech) mechMeshes.push(mesh);
    else wallMeshes.push(mesh);
    group.add(mesh);
    return mesh;
  };

  const addTerraceCap = (
    contour: ContourPoint[],
    yTop: number,
    ang: number,
    thickness = 0.75,
    yStagger = 0,
  ) => {
    const capY = yTop + yStagger;
    // Single roof cap layer (sole horizontal top surface, preventing coplanar Z-fighting flicker)
    const capGeo = buildContourCapGeometry(contour, thickness, 0.997);
    const cap = new THREE.Mesh(capGeo, terraceRoofMatDay);
    cap.position.y = capY - thickness;
    cap.rotation.y = ang;
    cap.userData.keepUv = true;
    roofMeshes.push(cap);
    group.add(cap);

    // Hollow vertical metallic parapet coping around setback edges (no horizontal top face overlapping the roof)
    const rimContour = contour.map((pt) => ({ x: pt.x * 1.005, z: pt.z * 1.005, crease: pt.crease }));
    const rimGeo = buildWingWallGeometry(rimContour, capY - 0.62, capY + 0.24, 18.0, 4.0, 0);
    const rim = new THREE.Mesh(rimGeo, trimMatDay);
    rim.rotation.y = ang;
    rim.userData.keepUv = true;
    trimMeshes.push(rim);
    group.add(rim);
  };

  // =========================================================================
  // 1. Lower multi-tier setback podium and inter-wing glass entrance pavilions (per SOM Program Axonometric)
  // =========================================================================
  const podiumSteps: Array<{ reach: number; halfW: number; yBot: number; yTop: number }> = [
    { reach: 76, halfW: 19.0, yBot: 0, yTop: 9.5 },
    { reach: 68, halfW: 17.0, yBot: 9.5, yTop: 18.5 },
    { reach: 60, halfW: 15.2, yBot: 18.5, yTop: 28.0 },
  ];

  for (let w = 0; w < 3; w++) {
    const ang = wingAngles[w];
    for (let s = 0; s < podiumSteps.length; s++) {
      const st = podiumSteps[s];
      const contour = buildScallopedWingContour(st.reach, st.halfW);
      addCustomWall(contour, st.yBot, st.yTop, ang, false, w * 11 + s * 5);
      addTerraceCap(contour, st.yTop, ang, 0.85, w * 0.08);
    }
  }

  // Three standalone curved glass entrance pavilions between wings (Armani Hotel / Residences Lobby / Office Annex)
  const valleyAngles = [Math.PI / 3, Math.PI, (5 * Math.PI) / 3];
  const pavilionSpecs = [
    { reach: 42, halfW: 13.2, h: 14.5 }, // Armani Hotel lobby wing
    { reach: 38, halfW: 12.2, h: 12.5 }, // Residences private entrance pavilion
    { reach: 50, halfW: 15.2, h: 18.5 }, // Office Annex
  ];
  valleyAngles.forEach((vAng, idx) => {
    const spec = pavilionSpecs[idx];
    const pContour = buildScallopedWingContour(spec.reach, spec.halfW);
    addCustomWall(pContour, 0, spec.h, vAng, false, idx * 17 + 3);
    addTerraceCap(pContour, spec.h, vAng, 0.75);

    // Ground-level dark-gray stone plinth terrace (1.4 m flush base)
    const plinthGeo = buildContourCapGeometry(buildScallopedWingContour(spec.reach + 4.5, spec.halfW + 2.2), 1.35 + idx * 0.08, 1.0);
    const plinth = new THREE.Mesh(plinthGeo, podiumStoneMatDay);
    plinth.position.y = 0;
    plinth.rotation.y = vAng;
    plinth.userData.keepUv = true;
    podiumStoneMeshes.push(plinth);
    group.add(plinth);
  });

  // =========================================================================
  // 2. Buttressed hexagonal central core (nested inside the three-wing junction to avoid extraneous lower-zone corners)
  // =========================================================================
  const coreSegments: Array<[number, number, number, number]> = [
    [10.8, 12.0, 280, 0],
    [8.2, 10.8, 210, 280],
    [6.6, 8.2, 95.4, 490],
  ];
  for (const [rTop, rBot, h, yBot] of coreSegments) {
    const coreGeo = new THREE.CylinderGeometry(rTop, rBot, h, 6);
    const core = new THREE.Mesh(coreGeo, glassMatDay);
    core.position.y = yBot + h / 2;
    core.userData.metersPerTile = 36;
    wallMeshes.push(core);
    group.add(core);
  }

  // =========================================================================
  // 3. 18 authentic non-linear spiral main setbacks (Tier 0-17, floors 7-163, 28 m -> 586 m)
  // =========================================================================
  interface MainTierSpec {
    yBottom: number;
    yTop: number;
    reaches: [number, number, number];
    halfWs: [number, number, number];
    mechBandH?: number;
  }

  const mainTiers: MainTierSpec[] = [
    { yBottom: 28, yTop: 70, reaches: [55.0, 50.5, 46.5], halfWs: [13.8, 13.4, 13.0], mechBandH: 6.8 }, // Tier 0
    { yBottom: 70, yTop: 98, reaches: [48.2, 50.5, 46.5], halfWs: [13.0, 13.4, 13.0] }, // Tier 1
    { yBottom: 98, yTop: 126, reaches: [48.2, 43.8, 46.5], halfWs: [13.0, 12.5, 13.0] }, // Tier 2
    { yBottom: 126, yTop: 156, reaches: [48.2, 43.8, 39.8], halfWs: [13.0, 12.5, 12.0], mechBandH: 8.4 }, // Tier 3
    { yBottom: 156, yTop: 192, reaches: [41.5, 43.8, 39.8], halfWs: [12.1, 12.5, 12.0] }, // Tier 4
    { yBottom: 192, yTop: 231, reaches: [41.5, 37.2, 39.8], halfWs: [12.1, 11.5, 12.0] }, // Tier 5
    { yBottom: 231, yTop: 274, reaches: [41.5, 37.2, 33.2], halfWs: [12.1, 11.5, 11.0], mechBandH: 8.6 }, // Tier 6
    { yBottom: 274, yTop: 313, reaches: [34.8, 37.2, 33.2], halfWs: [11.1, 11.5, 11.0] }, // Tier 7
    { yBottom: 313, yTop: 356, reaches: [34.8, 30.6, 33.2], halfWs: [11.1, 10.4, 11.0] }, // Tier 8
    { yBottom: 356, yTop: 399, reaches: [34.8, 30.6, 26.8], halfWs: [11.1, 10.4, 9.8], mechBandH: 7.8 }, // Tier 9
    { yBottom: 399, yTop: 448, reaches: [28.2, 30.6, 26.8], halfWs: [10.0, 10.4, 9.8] }, // Tier 10
    { yBottom: 448, yTop: 502, reaches: [28.2, 23.8, 26.8], halfWs: [10.0, 9.1, 9.8], mechBandH: 8.8 }, // Tier 11
    { yBottom: 502, yTop: 520, reaches: [28.2, 23.8, 20.2], halfWs: [10.0, 9.1, 8.4] }, // Tier 12
    { yBottom: 520, yTop: 536, reaches: [21.6, 23.8, 20.2], halfWs: [8.6, 9.1, 8.4] }, // Tier 13
    { yBottom: 536, yTop: 556, reaches: [21.6, 17.4, 20.2], halfWs: [8.6, 7.6, 8.4] }, // Tier 14
    { yBottom: 556, yTop: 569, reaches: [21.6, 17.4, 14.2], halfWs: [8.6, 7.6, 6.8], mechBandH: 4.5 }, // Tier 15
    { yBottom: 569, yTop: 578, reaches: [15.4, 17.4, 14.2], halfWs: [7.0, 7.6, 6.8] }, // Tier 16
    { yBottom: 578, yTop: 586, reaches: [15.4, 12.2, 14.2], halfWs: [7.0, 6.0, 6.8], mechBandH: 3.6 }, // Tier 17
  ];

  const spineLedBands: Array<{ mat: THREE.MeshStandardMaterial; phase: number }> = [];
  const spineLedMeshes: THREE.Mesh[] = [];

  for (let t = 0; t < mainTiers.length; t++) {
    const tier = mainTiers[t];
    const nextTier = mainTiers[t + 1];
    const mechH = tier.mechBandH ?? 0;
    const glassTop = tier.yTop - mechH;

    const bandMat = new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      emissive: new THREE.Color(0xc8e4ff),
      emissiveIntensity: 0.0,
      roughness: 0.25,
      metalness: 0.5,
    });
    spineLedBands.push({ mat: bandMat, phase: t / mainTiers.length });

    for (let w = 0; w < 3; w++) {
      const ang = wingAngles[w];
      const reach = tier.reaches[w];
      const halfW = tier.halfWs[w];
      const contour = buildScallopedWingContour(reach, halfW);

      addCustomWall(contour, tier.yBottom, glassTop, ang, false, w * 13.7 + t * 2.3);

      if (mechH > 0) {
        const mechContour = buildScallopedWingContour(reach + 0.14, halfW + 0.1);
        addCustomWall(mechContour, glassTop, tier.yTop, ang, true, w * 7.1);
      }

      const stepsBackNext = !nextTier || nextTier.reaches[w] < reach - 0.5;
      if (stepsBackNext) {
        addTerraceCap(contour, tier.yTop, ang, 0.7, w * 0.08);
      }

      // Subtle nighttime LED shimmer strip along the wingtip nose ridge
      const segH = tier.yTop - tier.yBottom;
      const finX = reach + 0.22;
      const fin = new THREE.Mesh(new THREE.BoxGeometry(0.45, segH * 0.96, 0.55), bandMat);
      fin.position.set(Math.cos(ang) * finX, tier.yBottom + segH * 0.5, -Math.sin(ang) * finX);
      fin.rotation.y = ang;
      fin.visible = false;
      fin.userData.skipLines = true;
      spineLedMeshes.push(fin);
      group.add(fin);
    }
  }

  // Cantilevered metallic cornice ring for the 555 m 'At The Top SKY' observation deck
  const skyDeckRing = new THREE.Mesh(new THREE.CylinderGeometry(13.2, 12.8, 1.8, 18), trimMatDay);
  skyDeckRing.position.y = 555.0;
  trimMeshes.push(skyDeckRing);
  group.add(skyDeckRing);

  // =========================================================================
  // 4. 10-tier telescopic steel spire (Tier 18-27, 586 m -> 828 m)
  // =========================================================================
  const lowerSpireTiers: Array<{ yBot: number; yTop: number; reaches: [number, number, number]; halfW: number }> = [
    { yBot: 586, yTop: 608, reaches: [11.6, 10.2, 10.8], halfW: 5.0 },
    { yBot: 608, yTop: 632, reaches: [9.4, 10.2, 8.8], halfW: 4.2 },
    { yBot: 632, yTop: 655, reaches: [8.2, 7.6, 8.8], halfW: 3.6 },
    { yBot: 655, yTop: 678, reaches: [7.0, 6.5, 6.2], halfW: 3.1 },
  ];
  for (const st of lowerSpireTiers) {
    const h = st.yTop - st.yBot;
    const coreS = new THREE.Mesh(new THREE.CylinderGeometry(st.halfW * 1.15, st.halfW * 1.3, h, 9), spireMatDay);
    coreS.position.y = st.yBot + h / 2;
    spireMeshes.push(coreS);
    group.add(coreS);

    for (let w = 0; w < 3; w++) {
      const ang = wingAngles[w];
      const lobeLen = st.reaches[w];
      const lobeGeo = new THREE.CylinderGeometry(st.halfW * 0.52, st.halfW * 0.58, h, 8);
      const lobe = new THREE.Mesh(lobeGeo, spireMatDay);
      lobe.position.set(Math.cos(ang) * (lobeLen * 0.48), st.yBot + h / 2, -Math.sin(ang) * (lobeLen * 0.48));
      spireMeshes.push(lobe);
      group.add(lobe);
    }

    const collar = new THREE.Mesh(
      new THREE.CylinderGeometry(st.halfW * 1.65, st.halfW * 1.65, 1.1, 12),
      trimMatDay,
    );
    collar.position.y = st.yTop - 0.75;
    trimMeshes.push(collar);
    group.add(collar);
  }

  const upperSpireSegments: Array<[number, number, number, number, number]> = [
    [4.4, 5.4, 24, 678, 12],
    [3.4, 4.4, 24, 702, 12],
    [2.5, 3.4, 24, 726, 12],
    [1.7, 2.5, 24, 750, 12],
    [1.0, 1.7, 24, 774, 12],
    [0.32, 1.0, 30, 798, 12],
  ];
  for (const [rTop, rBot, h, yBot, segs] of upperSpireSegments) {
    const seg = new THREE.Mesh(new THREE.CylinderGeometry(rTop, rBot, h, segs), spireMatDay);
    seg.position.y = yBot + h / 2;
    spireMeshes.push(seg);
    group.add(seg);

    const ring = new THREE.Mesh(new THREE.CylinderGeometry(rBot + 0.32, rBot + 0.32, 1.0, segs), trimMatDay);
    ring.position.y = yBot + 0.5;
    trimMeshes.push(ring);
    group.add(ring);
  }

  for (const [by, br] of [
    [678, 1.2],
    [750, 1.1],
    [829.0, 2.0],
  ]) {
    const bMesh = new THREE.Mesh(new THREE.SphereGeometry(br, 10, 10), beaconMat);
    bMesh.position.set(0, by, 0);
    bMesh.userData.skipLines = true;
    group.add(bMesh);
  }

  let burjAnimTime = 0;
  const coolWhite = new THREE.Color(0xf0f8ff);
  const iceBlue = new THREE.Color(0x60a5fa);

  const updateBurjLeds = () => {
    for (const band of spineLedBands) {
      const wave = 0.5 + 0.5 * Math.sin((band.phase * 2.2 - burjAnimTime * 0.36) * Math.PI * 2);
      const shimmer = 0.5 + 0.5 * Math.sin((band.phase * 4.5 - burjAnimTime * 0.65) * Math.PI * 2);
      band.mat.emissive.copy(iceBlue).lerp(coolWhite, wave * 0.78);
      band.mat.emissiveIntensity = 0.22 + wave * 0.72 + shimmer * 0.18;
    }
    beaconMat.emissiveIntensity = 2.4 + 1.1 * (0.5 + 0.5 * Math.sin(burjAnimTime * 3.2));
  };

  group.userData.hasInspection = true;
  group.userData.setNightMode = (night: boolean) => {
    for (const m of wallMeshes) m.material = night ? glassMatNight : glassMatDay;
    for (const m of mechMeshes) m.material = night ? mechMatNight : mechMatDay;
    for (const m of roofMeshes) m.material = night ? terraceRoofMatNight : terraceRoofMatDay;
    for (const m of trimMeshes) m.material = night ? trimMatNight : trimMatDay;
    for (const m of spireMeshes) m.material = night ? spireMatNight : spireMatDay;
    for (const m of podiumStoneMeshes) m.material = night ? podiumStoneMatNight : podiumStoneMatDay;
    for (const strip of spineLedMeshes) strip.visible = night;
    if (night) {
      updateBurjLeds();
    } else {
      for (const band of spineLedBands) band.mat.emissiveIntensity = 0.0;
      beaconMat.emissiveIntensity = 1.4;
    }
  };

  group.userData.updateAnimation = (dt: number, isNight: boolean) => {
    if (!isNight) return;
    burjAnimTime += dt;
    updateBurjLeds();
  };

  return group;
}
