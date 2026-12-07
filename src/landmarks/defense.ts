import * as THREE from "three";
import { type SurfaceKit } from "../surfaces";
import { box, cyl } from "./_shared";

/** Batched rectangular geometry accumulator (for recessed inner 3D window grid ribs and coffered ceiling beams, reducing draw calls while preserving crisp edges) */
class BoxBatchAccumulator {
  private positions: number[] = [];
  private normals: number[] = [];
  private uvs: number[] = [];
  private indices: number[] = [];

  private static readonly UNIT_BOX = new THREE.BoxGeometry(1, 1, 1);
  private static readonly V = new THREE.Vector3();
  private static readonly N = new THREE.Vector3();
  private static readonly UP = new THREE.Vector3(0, 1, 0);
  private static readonly M = new THREE.Matrix4();
  private static readonly Q = new THREE.Quaternion();
  private static readonly S = new THREE.Vector3(1, 1, 1);
  private static readonly DIR = new THREE.Vector3();
  private static readonly MID = new THREE.Vector3();
  private static readonly NM = new THREE.Matrix3();

  addBoxMatrix(matrix: THREE.Matrix4, sx: number, sy: number, sz: number) {
    const base = BoxBatchAccumulator.UNIT_BOX;
    const posAttr = base.getAttribute("position") as THREE.BufferAttribute;
    const normAttr = base.getAttribute("normal") as THREE.BufferAttribute;
    const uvAttr = base.getAttribute("uv") as THREE.BufferAttribute;
    const idxAttr = base.getIndex()!;

    const offset = this.positions.length / 3;
    const v = BoxBatchAccumulator.V;
    const n = BoxBatchAccumulator.N;
    const nm = BoxBatchAccumulator.NM.getNormalMatrix(matrix);

    for (let i = 0; i < posAttr.count; i++) {
      v.set(posAttr.getX(i) * sx, posAttr.getY(i) * sy, posAttr.getZ(i) * sz).applyMatrix4(matrix);
      this.positions.push(v.x, v.y, v.z);

      n.set(normAttr.getX(i), normAttr.getY(i), normAttr.getZ(i)).applyMatrix3(nm).normalize();
      this.normals.push(n.x, n.y, n.z);

      this.uvs.push(uvAttr.getX(i), uvAttr.getY(i));
    }

    for (let i = 0; i < idxAttr.count; i++) {
      this.indices.push(offset + idxAttr.getX(i));
    }
  }

  addBox(cx: number, cy: number, cz: number, sx: number, sy: number, sz: number) {
    const m = BoxBatchAccumulator.M.compose(
      new THREE.Vector3(cx, cy, cz),
      BoxBatchAccumulator.Q.identity(),
      BoxBatchAccumulator.S,
    );
    this.addBoxMatrix(m, sx, sy, sz);
  }

  addStrut(a: THREE.Vector3, b: THREE.Vector3, w: number, d = w) {
    const dir = BoxBatchAccumulator.DIR.subVectors(b, a);
    const len = dir.length();
    if (len < 1e-4) return;
    dir.multiplyScalar(1 / len);
    const mid = BoxBatchAccumulator.MID.addVectors(a, b).multiplyScalar(0.5);
    const q = BoxBatchAccumulator.Q.setFromUnitVectors(BoxBatchAccumulator.UP, dir);
    const m = BoxBatchAccumulator.M.compose(mid, q, BoxBatchAccumulator.S);
    this.addBoxMatrix(m, w, len, d);
  }

  toMesh(material: THREE.Material): THREE.Mesh {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(this.positions, 3));
    geo.setAttribute("normal", new THREE.Float32BufferAttribute(this.normals, 3));
    geo.setAttribute("uv", new THREE.Float32BufferAttribute(this.uvs, 2));
    geo.setIndex(this.indices);
    return new THREE.Mesh(geo, material);
  }
}

function makeGrandeArcheWindowTexture(
  isNight: boolean,
  floors: number = 17,
  cols: number = 20,
  dayTint: string = "#9db3c6",
  dayHighlight: string = "#b8cada",
): THREE.CanvasTexture {
  const w = 512;
  const h = 512;
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const g = c.getContext("2d")!;

  // Bright silver-blue light grey for daytime inner and side facade glass, matching sunlit diffuse reflections
  g.fillStyle = isNight ? "#121a29" : dayTint;
  g.fillRect(0, 0, w, h);

  const floorH = h / floors;
  const colW = w / cols;

  // Pseudo-random clusters of lit late-night Paris business-district office suites (~24% occupancy, avoiding a harsh 75% lightbox look)
  const litSuite: number[][] = Array.from({ length: floors }, () => Array(cols).fill(0));
  if (isNight) {
    let seed = floors * 911 + cols * 353 + 17;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };
    for (let f = 0; f < floors; f++) {
      const groups = rand() < 0.78 ? 1 + Math.floor(rand() * 2) : 0;
      for (let gp = 0; gp < groups; gp++) {
        const start = Math.floor(rand() * cols);
        const span = 2 + Math.floor(rand() * 3);
        const tone = rand() < 0.58 ? 1 : rand() < 0.85 ? 2 : 3; // 1: warm white, 2: soft gold, 3: cool white office
        for (let k = 0; k < span; k++) {
          litSuite[f][(start + k) % cols] = tone;
        }
      }
      for (let col = 0; col < cols; col++) {
        if (litSuite[f][col] === 0 && rand() < 0.05) {
          litSuite[f][col] = rand() < 0.7 ? 2 : 3;
        }
      }
    }
  }

  for (let f = 0; f < floors; f++) {
    const y = f * floorH;
    for (let col = 0; col < cols; col++) {
      const x = col * colW;
      if (isNight) {
        const tone = litSuite[f][col];
        if (tone > 0) {
          g.fillStyle = tone === 1 ? "#fce7a2" : tone === 2 ? "#f6c98e" : "#cfe4ff";
          g.fillRect(x + 2.2, y + 2.2, colW - 4.4, floorH - 4.4);
        } else {
          g.fillStyle = "#111927";
          g.fillRect(x + 2.2, y + 2.2, colW - 4.4, floorH - 4.4);
        }
      } else {
        g.fillStyle = (f + col) % 5 === 0 ? dayHighlight : dayTint;
        g.fillRect(x + 2.0, y + 2.0, colW - 4.0, floorH - 4.0);
        g.strokeStyle = "#cbd5e1";
        g.lineWidth = 1.2;
        g.strokeRect(x + 1.0, y + 1.0, colW - 2.0, floorH - 2.0);
      }
    }
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, 1);
  return tex;
}

function makeCarraraMarbleTexture(): THREE.CanvasTexture {
  const w = 1024;
  const h = 1024;
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const g = c.getContext("2d")!;

  g.fillStyle = "#f7f8fa";
  g.fillRect(0, 0, w, h);

  g.strokeStyle = "rgba(203, 213, 225, 0.35)";
  g.lineWidth = 3.0;
  g.beginPath();
  g.moveTo(0, 180);
  g.bezierCurveTo(320, 240, 580, 110, 1024, 380);
  g.stroke();

  g.beginPath();
  g.moveTo(0, 680);
  g.bezierCurveTo(420, 520, 710, 890, 1024, 750);
  g.stroke();

  // Iconic Carrara white marble precast square panel joints
  const panels = 16;
  const step = w / panels;
  g.strokeStyle = "rgba(148, 163, 184, 0.42)";
  g.lineWidth = 1.6;
  for (let i = 0; i <= panels; i++) {
    g.beginPath();
    g.moveTo(i * step, 0);
    g.lineTo(i * step, h);
    g.stroke();
    g.beginPath();
    g.moveTo(0, i * step);
    g.lineTo(w, i * step);
    g.stroke();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 4);
  return tex;
}

// 45-degree chamfered grand arch geometry (side slopes meet the forecourt ground y = baseY directly, no floating supports)
function createChamferPortalGeometry(
  voidW: number = 70.0,
  innerTopY: number = 88.0,
  outerW: number = 105.0,
  outerTopY: number = 109.4,
  baseY: number = 2.0,
  bevelD: number = 15.0,
  isRear: boolean = false,
): THREE.BufferGeometry {
  const halfW = voidW / 2;
  const outerHalfW = outerW / 2;

  const zOuter = isRear ? -56.0 : 56.0;
  const zInner = isRear ? (-56.0 + bevelD) : (56.0 - bevelD);

  const vertices = [
    -outerHalfW, baseY, zOuter,     // 0: Left-bottom outer (grounded!)
    -halfW, baseY, zInner,          // 1: Left-bottom inner
    -outerHalfW, innerTopY, zOuter, // 2: Left-junction outer
    -halfW, innerTopY, zInner,      // 3: Left-junction inner
    -outerHalfW, outerTopY, zOuter, // 4: Left-top miter outer
    -halfW, outerTopY, zOuter,      // 5: Top-left outer
    +halfW, outerTopY, zOuter,      // 6: Top-right outer
    +outerHalfW, outerTopY, zOuter, // 7: Right-top miter outer
    +halfW, innerTopY, zInner,      // 8: Right-junction inner
    +outerHalfW, innerTopY, zOuter, // 9: Right-junction outer
    +halfW, baseY, zInner,          // 10: Right-bottom inner
    +outerHalfW, baseY, zOuter,     // 11: Right-bottom outer (grounded!)
  ];

  const indices = !isRear
    ? [
        0, 1, 3,  0, 3, 2,
        2, 3, 4,
        4, 3, 5,
        5, 3, 8,  5, 8, 6,
        6, 8, 7,
        7, 8, 9,
        8, 10, 11,  8, 11, 9,
      ]
    : [
        0, 3, 1,  0, 2, 3,
        2, 4, 3,
        4, 5, 3,
        5, 8, 3,  5, 6, 8,
        6, 7, 8,
        7, 9, 8,
        8, 11, 10,  8, 9, 11,
      ];

  const uvs: number[] = [];
  for (let i = 0; i < vertices.length; i += 3) {
    uvs.push((vertices[i] + 55) / 110, vertices[i + 1] / 110);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(vertices, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function makeCloudCanopyTexture(): THREE.CanvasTexture {
  const w = 1024;
  const h = 512;
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const g = c.getContext("2d")!;

  // Teflon-coated fiberglass white membrane base color
  g.fillStyle = "#f9fafb";
  g.fillRect(0, 0, w, h);

  const cols = 8;
  const rows = 4;
  const cw = w / cols;
  const ch = h / rows;

  // Signature diamond cross-seams and cable-net rib lines
  g.strokeStyle = "rgba(100, 116, 139, 0.42)";
  g.lineWidth = 2.0;
  for (let i = 0; i <= cols; i++) {
    g.beginPath();
    g.moveTo(i * cw, 0);
    g.lineTo(i * cw, h);
    g.stroke();
  }
  for (let j = 0; j <= rows; j++) {
    g.beginPath();
    g.moveTo(0, j * ch);
    g.lineTo(w, j * ch);
    g.stroke();
  }
  g.strokeStyle = "rgba(148, 163, 184, 0.35)";
  g.lineWidth = 1.4;
  for (let i = 0; i < cols; i++) {
    for (let j = 0; j < rows; j++) {
      const x0 = i * cw;
      const y0 = j * ch;
      g.beginPath();
      g.moveTo(x0, y0);
      g.lineTo(x0 + cw, y0 + ch);
      g.moveTo(x0 + cw, y0);
      g.lineTo(x0, y0 + ch);
      g.stroke();

      // Circular translucent aperture rings on the canopy (matching interior top-down view)
      const cx = x0 + cw * 0.5;
      const cy = y0 + ch * 0.5;
      const r = Math.min(cw, ch) * 0.16;
      g.fillStyle = "rgba(203, 213, 225, 0.48)";
      g.beginPath();
      g.arc(cx, cy, r, 0, Math.PI * 2);
      g.fill();
      g.strokeStyle = "rgba(100, 116, 139, 0.5)";
      g.lineWidth = 1.6;
      g.stroke();
      g.strokeStyle = "rgba(148, 163, 184, 0.35)";
      g.lineWidth = 1.4;
    }
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  return tex;
}

/**
 * Builds one wing of the two-sheet sculpted "Les Nuages" tensile membrane canopy.
 * Consists of two symmetric hyperbolic white sheets (front/back, east-west) leaving a central
 * leaf-shaped opening overlooking the entrance hall, pulled high along inner cable points and
 * draping outward in four scalloped arcs toward the plaza.
 */
function createWingCanopyGeometry(
  zSign: 1 | -1,
  halfSpanX: number = 30.5,
  subdivsX: number = 36,
  subdivsZ: number = 18,
): { geometry: THREE.BufferGeometry; peakLeft: THREE.Vector3; peakRight: THREE.Vector3; outerLeft: THREE.Vector3; outerRight: THREE.Vector3 } {
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  function evalWing(u: number, v: number): THREE.Vector3 {
    // u in [-1, 1] along north-south width; v in [0, 1] from central opening (v=0) to outer edge (v=1)
    const absU = Math.abs(u);
    const x = u * halfSpanX * (0.94 + 0.06 * v);

    // Inner edge zInner(u): symmetric +-9.5m leaf-shaped oculus at u=0, tapering to twin peaks near u~=+-0.26 with swept outer wings
    const diamondEye = 8.2 * Math.exp(-Math.pow(u / 0.24, 2));
    const flankSweep = 5.2 * Math.pow(absU, 2.0);
    const zInner = 1.4 + diamondEye + flankSweep;

    // Outer edge zOuter(u): 4 scalloped tensile concave arcs across the span
    const scallop = Math.abs(Math.sin(u * Math.PI * 2.0));
    const zOuter = 27.5 - 3.6 * scallop - 2.4 * absU * absU;

    const absZ = zInner + v * (zOuter - zInner);
    const z = zSign * absZ;

    // Taut cable-stayed wing profile: rising sharply at ~25-32 deg from side walls (y~=18.5m) to central peak (y~=31m)
    const centralPeakFocus = Math.exp(-Math.pow((absU - 0.18) / 0.36, 2));
    const linearSlope = (1 - 0.72 * absU) * 11.2 + centralPeakFocus * 2.4;
    const radialTaut = Math.pow(1 - v, 0.85);
    const edgeScallopDip = 1.6 * Math.sin(u * Math.PI * 2.0) * Math.sin(u * Math.PI * 2.0) * v;
    const cornerTieLift = 3.2 * Math.pow(absU, 2.8) * v;
    const y = 18.2 + linearSlope * radialTaut - edgeScallopDip + cornerTieLift;

    return new THREE.Vector3(x, y, z);
  }

  for (let iv = 0; iv <= subdivsZ; iv++) {
    const v = iv / subdivsZ;
    for (let iu = 0; iu <= subdivsX; iu++) {
      const u = (iu / subdivsX) * 2 - 1;
      const p = evalWing(u, v);
      positions.push(p.x, p.y, p.z);
      uvs.push(iu / subdivsX, v);
    }
  }

  const stride = subdivsX + 1;
  for (let iv = 0; iv < subdivsZ; iv++) {
    for (let iu = 0; iu < subdivsX; iu++) {
      const a = iv * stride + iu;
      const b = a + 1;
      const c = a + stride;
      const d = c + 1;
      if (zSign > 0) {
        indices.push(a, c, b, b, c, d);
      } else {
        indices.push(a, b, c, b, d, c);
      }
    }
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();

  return {
    geometry,
    peakLeft: evalWing(-0.28, 0),
    peakRight: evalWing(0.28, 0),
    outerLeft: evalWing(-1, 1),
    outerRight: evalWing(1, 1),
  };
}

export function createGrandeArche(_kit: SurfaceKit) {
  const root = new THREE.Group();
  root.name = "GrandeArche";

  const marbleTex = makeCarraraMarbleTexture();
  const marbleWhite = new THREE.MeshStandardMaterial({
    map: marbleTex,
    color: 0xfafbfc,
    roughness: 0.28,
    metalness: 0.04,
  });
  const marbleBevel = new THREE.MeshStandardMaterial({
    map: marbleTex,
    color: 0xf3f6fa,
    roughness: 0.30,
    metalness: 0.05,
  });
  // Light-grey concrete for recessed inner-wall grid members and coffered ceiling beams, avoiding dark shading
  const cofferConcrete = new THREE.MeshStandardMaterial({
    color: 0xe2e7ee,
    roughness: 0.55,
    metalness: 0.06,
  });
  const roofStoneMat = new THREE.MeshStandardMaterial({
    map: marbleTex,
    color: 0xe6ebf2,
    roughness: 0.45,
    metalness: 0.04,
  });
  const bambooDeckMat = new THREE.MeshStandardMaterial({
    color: 0xc4ad8e,
    roughness: 0.72,
    metalness: 0.03,
  });

  const winDayTex = makeGrandeArcheWindowTexture(false);
  const winNightTex = makeGrandeArcheWindowTexture(true);

  const glassDay = new THREE.MeshStandardMaterial({
    map: winDayTex,
    color: 0xeef6fc,
    roughness: 0.22,
    metalness: 0.34,
  });
  const glassNight = new THREE.MeshStandardMaterial({
    map: winNightTex,
    color: 0xffffff,
    roughness: 0.25,
    metalness: 0.1,
    emissiveMap: winNightTex,
    emissive: 0xffffff,
    emissiveIntensity: 0.82,
  });

  const steelMat = new THREE.MeshStandardMaterial({
    color: 0x64748b,
    roughness: 0.38,
    metalness: 0.85,
  });
  const chromeMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    roughness: 0.22,
    metalness: 0.92,
  });
  const roofGlassMat = new THREE.MeshStandardMaterial({
    color: 0x9ec5e6,
    roughness: 0.15,
    metalness: 0.45,
    transparent: true,
    opacity: 0.68,
    side: THREE.DoubleSide,
  });
  const podGlassDay = new THREE.MeshStandardMaterial({
    color: 0xdbeafe,
    roughness: 0.08,
    metalness: 0.15,
    opacity: 0.78,
    transparent: true,
  });
  const podGlassNight = new THREE.MeshStandardMaterial({
    color: 0xfef08a,
    roughness: 0.15,
    metalness: 0.1,
    opacity: 0.92,
    transparent: true,
    emissive: 0xfbbf24,
    emissiveIntensity: 0.85,
  });

  const cloudTex = makeCloudCanopyTexture();
  const cloudMatDay = new THREE.MeshStandardMaterial({
    map: cloudTex,
    color: 0xffffff,
    roughness: 0.34,
    metalness: 0.03,
    opacity: 0.96,
    transparent: true,
    side: THREE.DoubleSide,
  });
  const cloudMatNight = new THREE.MeshStandardMaterial({
    map: cloudTex,
    color: 0xfef3e2,
    roughness: 0.34,
    metalness: 0.04,
    opacity: 0.95,
    transparent: true,
    emissive: 0xffedd5,
    emissiveIntensity: 0.56,
    side: THREE.DoubleSide,
  });

  const stepsMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.44 });

  // 1. Core hypercube superstructure (no artificial perimeter plaza base; main body and grand stairs sit directly on satellite ground y = 0)
  const archCore = new THREE.Group();
  archCore.name = "ArcheCubeSuperstructure";
  archCore.position.y = -2.0;
  root.add(archCore);

  // A. North/south solid tower cores and hypercube outer-wall wings (y = 2.0 ~ 110.9m)
  // Narrow 2.8m white marble perimeter frame on sides, framing the 106.4m x 103.5m full-glass 5x5 megagrid facade
  for (const wallSide of [-1, 1]) {
    // Narrow white stone outer frame on side walls (front/back columns Z=+-53.2..+-56m + top beam Y=108.1..110.9m + bottom sill Y=2.0..4.6m)
    for (const zSign of [-1, 1]) {
      const edgePier = box(archCore, marbleWhite, 1.5, 107.28, 2.8, wallSide * 53.25, 2.0, zSign * 54.6);
      edgePier.userData.keepUv = true;
    }
    const topFrame = box(archCore, marbleWhite, 1.5, 1.18, 106.4, wallSide * 53.25, 108.1, 0);
    topFrame.userData.keepUv = true;
    const botFrame = box(archCore, marbleWhite, 1.5, 2.6, 106.4, wallSide * 53.25, 2.0, 0);
    botFrame.userData.keepUv = true;

    // White stone backing plate behind the glass curtain wall (X = +-52.5..+-53.35m, strictly outside the 45-deg chamfered frame)
    const sideBacking = box(archCore, marbleWhite, 0.85, 103.5, 106.4, wallSide * 52.925, 4.6, 0);
    sideBacking.userData.keepUv = true;
  }
  // Main office tower inner core (X = +-35..+-52.5m, Z = -41..+41m)
  const southInner = box(archCore, marbleWhite, 17.5, 86.0, 82.0, -43.75, 2.0, 0);
  southInner.userData.keepUv = true;
  const northInner = box(archCore, marbleWhite, 17.5, 86.0, 82.0, +43.75, 2.0, 0);
  northInner.userData.keepUv = true;

  // B. Top skybridge span box (y = 88m ~ 110.9m)
  const roofUpper = box(archCore, marbleWhite, 108.0, 1.6, 112.0, 0, 109.3, 0);
  roofUpper.userData.keepUv = true;
  const roofLower = box(archCore, marbleWhite, 70.0, 21.3, 82.0, 0, 88.0, 0);
  roofLower.userData.keepUv = true;
  const roofFlankL = box(archCore, marbleWhite, 17.5, 21.3, 82.0, -43.75, 88.0, 0);
  roofFlankL.userData.keepUv = true;
  const roofFlankR = box(archCore, marbleWhite, 17.5, 21.3, 82.0, +43.75, 88.0, 0);
  roofFlankR.userData.keepUv = true;

  // C. Iconic 45-degree chamfered grand portal (sloped walls reach ground y = 2.0m, clean pure-white ridges with no black edge strips)
  const frontChamfer = new THREE.Mesh(
    createChamferPortalGeometry(70.0, 88.0, 105.0, 109.4, 2.0, 15.0, false),
    marbleBevel,
  );
  frontChamfer.userData.keepUv = true;
  archCore.add(frontChamfer);

  const rearChamfer = new THREE.Mesh(
    createChamferPortalGeometry(70.0, 88.0, 105.0, 109.4, 2.0, 15.0, true),
    marbleBevel,
  );
  rearChamfer.userData.keepUv = true;
  archCore.add(rearChamfer);

  // D. Inner portal 3D recessed coffered curtain wall (light-grey precast grid ribs + recessed silver-blue glass, brightened to avoid dark shadows)
  const leftGlass = new THREE.Mesh(new THREE.BoxGeometry(0.6, 74.0, 82.0), glassDay);
  leftGlass.position.set(-34.85, 51.0, 0);
  leftGlass.userData.isOfficeGlass = true;
  leftGlass.userData.keepUv = true;
  archCore.add(leftGlass);

  const rightGlass = new THREE.Mesh(new THREE.BoxGeometry(0.6, 74.0, 82.0), glassDay);
  rightGlass.position.set(+34.85, 51.0, 0);
  rightGlass.userData.isOfficeGlass = true;
  rightGlass.userData.keepUv = true;
  archCore.add(rightGlass);

  // 3D precast recessed coffer grid with 1.25m real depth (17 floors x 19 bays)
  const cofferAcc = new BoxBatchAccumulator();
  const rowsY = 17;
  const colsZ = 20;
  const wallMinY = 14.0;
  const wallH = 74.0;
  const wallD = 82.0;
  const cofferDepth = 1.25;

  for (const wallSide of [-1, 1]) {
    const cx = wallSide * (35.0 - cofferDepth / 2);
    // Continuous horizontal spandrel beams (projecting into atrium for deep coffer shadows)
    for (let r = 0; r <= rowsY; r++) {
      const fy = wallMinY + (r / rowsY) * wallH;
      cofferAcc.addBox(cx, fy, 0, cofferDepth, 0.72, wallD);
    }
    // Vertical grid mullions (separating recessed square coffer bays every 4.3m)
    for (let c = 0; c <= colsZ; c++) {
      const fz = -wallD / 2 + (c / colsZ) * wallD;
      cofferAcc.addBox(cx, wallMinY + wallH / 2, fz, cofferDepth, wallH, 0.72);
    }
  }

  // E. Light-grey 3D coffered arch ceiling (y = 87.2 ~ 88.0m)
  const ceilingPlate = box(archCore, cofferConcrete, 70.0, 0.45, 82.0, 0, 87.55, 0);
  ceilingPlate.userData.skipLines = true;
  for (let rx = -4; rx <= 4; rx++) {
    cofferAcc.addBox((rx / 4) * 34.5, 87.15, 0, 0.65, 0.85, 81.8);
  }
  for (let rz = -5; rz <= 5; rz++) {
    cofferAcc.addBox(0, 87.15, (rz / 5) * 40.5, 69.8, 0.85, 0.65);
  }

  const cofferGridMesh = cofferAcc.toMesh(cofferConcrete);
  archCore.add(cofferGridMesh);

  // F. Full-span 5x5 white-stone megagrid lateral curtain wall (matching aerial view)
  // North/south facades are almost entirely sky-reflective glass (106.4m x 103.5m), divided by a bold 5x5 white stone megagrid with a ~2.8m perimeter frame
  const extWinDayTex = makeGrandeArcheWindowTexture(false, 15, 15, "#879eb5", "#a8bdd1");
  const extWinNightTex = makeGrandeArcheWindowTexture(true, 15, 15);
  const exteriorWinDay = new THREE.MeshStandardMaterial({
    map: extWinDayTex,
    color: 0xdbeafe,
    roughness: 0.16,
    metalness: 0.45,
  });
  const exteriorWinNight = new THREE.MeshStandardMaterial({
    map: extWinNightTex,
    color: 0xffffff,
    roughness: 0.25,
    metalness: 0.2,
    emissiveMap: extWinNightTex,
    emissive: 0xffffff,
    emissiveIntensity: 0.90,
  });
  const exteriorWindows: THREE.Mesh[] = [];
  const megaGridAcc = new BoxBatchAccumulator();
  const fineMullionAcc = new BoxBatchAccumulator();

  const extMinY = 4.6;
  const extH = 103.5; // up to 108.1m
  const extSpanZ = 106.4; // -53.2 ~ +53.2m
  const megaCount = 5;
  const subPerMega = 3;

  for (const wallSide of [-1, 1]) {
    const sideGlass = new THREE.Mesh(new THREE.BoxGeometry(0.4, extH, extSpanZ), exteriorWinDay);
    sideGlass.position.set(wallSide * 53.55, extMinY + extH / 2, 0);
    sideGlass.userData.keepUv = true;
    archCore.add(sideGlass);
    exteriorWindows.push(sideGlass);

    // 5x5 bold pure-white Carrara marble primary megagrid frame (4 vertical + 4 horizontal inner ribs)
    for (let i = 1; i < megaCount; i++) {
      const fy = extMinY + (i / megaCount) * extH;
      const fz = -extSpanZ / 2 + (i / megaCount) * extSpanZ;
      megaGridAcc.addBox(wallSide * 53.88, fy, 0, 0.55, 1.35, extSpanZ);
      megaGridAcc.addBox(wallSide * 53.88, extMinY + extH / 2, fz, 0.55, extH, 1.35);
    }

    // Fine 3x3 aluminum window mullions inside each megagrid bay (skipLines avoids dark clutter at distance)
    const totalSub = megaCount * subPerMega;
    for (let j = 1; j < totalSub; j++) {
      if (j % subPerMega === 0) continue;
      const fy = extMinY + (j / totalSub) * extH;
      const fz = -extSpanZ / 2 + (j / totalSub) * extSpanZ;
      fineMullionAcc.addBox(wallSide * 53.76, fy, 0, 0.3, 0.34, extSpanZ);
      fineMullionAcc.addBox(wallSide * 53.76, extMinY + extH / 2, fz, 0.3, extH, 0.34);
    }
  }
  archCore.add(megaGridAcc.toMesh(marbleWhite));
  const fineMullionMesh = fineMullionAcc.toMesh(cofferConcrete);
  fineMullionMesh.userData.skipLines = true;
  archCore.add(fineMullionMesh);

  // Pure-white marble exterior corner trim strips
  for (const ex of [-54.0, +54.0]) {
    for (const ez of [-56.0, +56.0]) {
      box(archCore, marbleBevel, 0.45, 108.9, 0.45, ex, 2.0, ez);
    }
  }
  box(archCore, marbleBevel, 108.0, 0.5, 0.5, 0, 110.65, 56.0);
  box(archCore, marbleBevel, 108.0, 0.5, 0.5, 0, 110.65, -56.0);

  // 3. Suspended Teflon "Les Nuages" twin-wing tensile membrane canopy
  // Two large sculpted white wing membranes leaving a central leaf-shaped skylight slot, with minimal clean primary tension cables
  const cloudGroup = new THREE.Group();
  cloudGroup.name = "LesNuagesCanopy";

  const cableAcc = new BoxBatchAccumulator();
  for (const zSign of [1, -1] as const) {
    const wing = createWingCanopyGeometry(zSign, 30.5, 36, 18);
    const sailMesh = new THREE.Mesh(wing.geometry, cloudMatDay);
    sailMesh.userData.isCloud = true;
    sailMesh.userData.keepUv = true;
    sailMesh.userData.skipLines = true;
    cloudGroup.add(sailMesh);

    // Clean high-altitude primary tension cables only (4 main suspension cables per sheet + central tie cables)
    cableAcc.addStrut(wing.peakLeft, new THREE.Vector3(-34.2, 56.0, zSign * 14.0), 0.11);
    cableAcc.addStrut(wing.peakRight, new THREE.Vector3(+34.2, 56.0, zSign * 14.0), 0.11);
    cableAcc.addStrut(wing.outerLeft, new THREE.Vector3(-34.2, 34.0, zSign * 30.0), 0.11);
    cableAcc.addStrut(wing.outerRight, new THREE.Vector3(+34.2, 34.0, zSign * 30.0), 0.11);
  }
  const cableMesh = cableAcc.toMesh(steelMat);
  cableMesh.userData.skipLines = true;
  cloudGroup.add(cableMesh);
  archCore.add(cloudGroup);

  // 4. Offset freestanding panoramic glass elevator shaft (at x = -17.0m, z = 0m, rising beside the central skylight slot and anchored to the left inner wall)
  const elevX = -17.0;
  const elevZ = 0.0;
  const elevatorGroup = new THREE.Group();
  elevatorGroup.position.set(elevX, 0, elevZ);

  const elevAcc = new BoxBatchAccumulator();
  for (const ex of [-1.45, 1.45]) {
    for (const ez of [-1.45, 1.45]) {
      elevAcc.addStrut(new THREE.Vector3(ex, 14.0, ez), new THREE.Vector3(ex, 88.2, ez), 0.18);
    }
  }
  for (let ey = 14.0; ey < 88.0; ey += 4.2) {
    const ey2 = Math.min(88.0, ey + 4.2);
    elevAcc.addBox(0, ey, -1.45, 2.95, 0.12, 0.12);
    elevAcc.addBox(0, ey, 1.45, 2.95, 0.12, 0.12);
    elevAcc.addBox(-1.45, ey, 0, 0.12, 0.12, 2.95);
    elevAcc.addBox(1.45, ey, 0, 0.12, 0.12, 2.95);

    elevAcc.addStrut(new THREE.Vector3(-1.45, ey, 1.45), new THREE.Vector3(1.45, ey2, 1.45), 0.08);
    elevAcc.addStrut(new THREE.Vector3(1.45, ey, 1.45), new THREE.Vector3(-1.45, ey2, 1.45), 0.08);
    elevAcc.addStrut(new THREE.Vector3(-1.45, ey, -1.45), new THREE.Vector3(1.45, ey2, -1.45), 0.08);
    elevAcc.addStrut(new THREE.Vector3(1.45, ey, -1.45), new THREE.Vector3(-1.45, ey2, -1.45), 0.08);
  }

  // Horizontal triangular steel stabilizing arms anchored to the left inner wall (x = -34.2m)
  const wallDeltaX = -34.2 - elevX; // -17.2m
  for (const braceY of [30.0, 48.0, 66.0]) {
    elevAcc.addStrut(new THREE.Vector3(-1.45, braceY, 1.2), new THREE.Vector3(wallDeltaX, braceY, 3.2), 0.12);
    elevAcc.addStrut(new THREE.Vector3(-1.45, braceY, -1.2), new THREE.Vector3(wallDeltaX, braceY, -3.2), 0.12);
  }
  const elevMesh = elevAcc.toMesh(steelMat);
  elevMesh.userData.skipLines = true;
  elevatorGroup.add(elevMesh);

  // Twin transparent panoramic cylindrical elevator cars
  const podMeshes: THREE.Mesh[] = [];
  const elevatorLights: THREE.PointLight[] = [];
  for (const py of [38.0, 68.0]) {
    const pod = new THREE.Mesh(new THREE.CylinderGeometry(1.75, 1.75, 4.4, 16), podGlassDay);
    pod.position.set(0, py + 2.2, 0);
    pod.userData.keepUv = true;
    elevatorGroup.add(pod);
    podMeshes.push(pod);

    cyl(elevatorGroup, chromeMat, 1.82, 1.82, 0.35, 0, py, 0, 16);
    cyl(elevatorGroup, chromeMat, 1.82, 1.82, 0.35, 0, py + 4.2, 0, 16);

    const pLight = new THREE.PointLight(0xfef08a, 0, 18, 1.6);
    pLight.position.set(0, py + 2.2, 0);
    elevatorGroup.add(pLight);
    elevatorLights.push(pLight);
  }

  // Ground-level circular glass elevator lobby (matching the circular pavilion at the top of the grand stairs, with a bright glass skylight roof)
  const lobbyPavilion = new THREE.Mesh(new THREE.CylinderGeometry(5.2, 5.2, 4.0, 20), roofGlassMat);
  lobbyPavilion.position.set(0, 16.0, 0);
  elevatorGroup.add(lobbyPavilion);
  cyl(elevatorGroup, marbleBevel, 5.4, 5.4, 0.35, 0, 18.0, 0, 20);
  archCore.add(elevatorGroup);

  // 5. 100m marble Grand Escalier (flaring outward along the 45-deg chamfered frame at Z = +-41..+-56m with no side gaps)
  // Central under-arch landing platform (y = 2 ~ 14m, Z = -20..+20m)
  box(archCore, stepsMat, 70.0, 12.0, 40.0, 0, 2.0, 0);

  const stairSteps = 24;
  const stairRise = 12.0;
  const stairStartZ = 20.0;
  const stairEndZ = 56.0;
  const stairRun = stairEndZ - stairStartZ;

  // Symmetric broad front and rear grand staircases (z: 20..56 and -20..-56)
  for (const dirSign of [1, -1]) {
    for (let s = 0; s < stairSteps; s++) {
      const frac = s / stairSteps; // 0 = bottom (z=56), 1 = top (z=20)
      const absZ = stairEndZ - frac * stairRun;
      const sz = dirSign * absZ;
      const stepH = (frac + 1 / stairSteps) * stairRise;
      // Flare outward along the 45-deg chamfer when absZ > 41m so steps meet the sloped marble inner wall flush
      const extraFlare = absZ > 41.0 ? ((absZ - 41.0) / 15.0) * 17.5 : 0;
      const stepW = 70.0 + 2 * extraFlare;
      const stepDepth = stairRun / stairSteps + 0.35;
      box(archCore, stepsMat, stepW, stepH, stepDepth, 0, 2.0, sz);
    }
  }

  // 6. Rooftop terrace and skywalk (Le Toit de la Grande Arche - Valode & Pistre renovation: central bamboo skybridge + stepped grandstands + sunken patios + offset elevator pavilion)
  const roofY = 110.9;
  // A) Perimeter white marble cornice parapet and clear glass windbreak railings
  box(archCore, marbleWhite, 108.0, 1.3, 1.4, 0, roofY, 55.3);
  box(archCore, marbleWhite, 108.0, 1.3, 1.4, 0, roofY, -55.3);
  box(archCore, marbleWhite, 1.4, 1.3, 112.0, 53.3, roofY, 0);
  box(archCore, marbleWhite, 1.4, 1.3, 112.0, -53.3, roofY, 0);

  box(archCore, roofGlassMat, 101.0, 1.1, 0.2, 0, roofY + 1.3, 52.6);
  box(archCore, roofGlassMat, 101.0, 1.1, 0.2, 0, roofY + 1.3, -52.6);
  box(archCore, roofGlassMat, 0.2, 1.1, 105.0, 50.5, roofY + 1.3, 0);
  box(archCore, roofGlassMat, 0.2, 1.1, 105.0, -50.5, roofY + 1.3, 0);

  // B) Light-grey stone-paved rooftop plaza with north/south bamboo boardwalk decks
  box(archCore, roofStoneMat, 105.2, 0.25, 109.2, 0, roofY, 0);
  box(archCore, bambooDeckMat, 26.0, 0.28, 76.0, -34.0, roofY + 0.05, 0);
  box(archCore, bambooDeckMat, 26.0, 0.28, 76.0, +34.0, roofY + 0.05, 0);

  // C) Iconic 100m central skywalk (La Passerelle: spanning north-south along the Paris Historical Axis to both roof edges)
  box(archCore, bambooDeckMat, 13.5, 0.55, 108.0, 0, roofY + 0.25, 0);
  box(archCore, marbleBevel, 14.5, 0.35, 108.0, 0, roofY, 0);
  // High-clarity glass windscreens and stainless-steel handrails along both sides of the skywalk
  box(archCore, roofGlassMat, 0.22, 1.8, 106.0, -6.6, roofY + 0.8, 0);
  box(archCore, roofGlassMat, 0.22, 1.8, 106.0, +6.6, roofY + 0.8, 0);
  box(archCore, chromeMat, 0.3, 0.18, 106.0, -6.6, roofY + 2.6, 0);
  box(archCore, chromeMat, 0.3, 0.18, 106.0, +6.6, roofY + 2.6, 0);

  // East-side twin stepped viewing grandstands overlooking the Historical Axis (flanking the central glass walkway)
  for (const sideX of [-17.5, +17.5]) {
    for (let i = 0; i < 6; i++) {
      box(archCore, marbleBevel, 18.0, 0.55, 2.2, sideX, roofY + 0.3 + i * 0.55, 42.0 - i * 2.2);
    }
  }

  // D) Offset rooftop panoramic elevator arrival glass pavilion (x = -15.5, z = +6.0, white stone cap + glass cylinder)
  const roofElevPav = new THREE.Mesh(new THREE.CylinderGeometry(4.8, 4.8, 3.6, 18), roofGlassMat);
  roofElevPav.position.set(elevX, roofY + 1.8, elevZ);
  archCore.add(roofElevPav);
  cyl(archCore, marbleBevel, 5.1, 5.1, 0.45, elevX, roofY + 3.6, elevZ, 18);
  // Bamboo walkway linking the elevator pavilion to the central skybridge
  box(archCore, bambooDeckMat, 14.0, 0.35, 7.5, elevX / 2, roofY + 0.25, elevZ);

  // E) Sunken square patios and flat linear gallery skylights
  for (const sx of [-28.0, +28.0]) {
    for (const sz of [-24.0, +16.0]) {
      // Low-profile sunken patio frames with horizontal gridded glass skylights
      box(archCore, marbleBevel, 15.0, 0.65, 15.0, sx, roofY + 0.25, sz);
      box(archCore, roofGlassMat, 12.8, 0.55, 12.8, sx, roofY + 0.45, sz);
      box(archCore, chromeMat, 13.0, 0.18, 0.28, sx, roofY + 1.0, sz - 3.2);
      box(archCore, chromeMat, 13.0, 0.18, 0.28, sx, roofY + 1.0, sz + 3.2);
      box(archCore, chromeMat, 0.28, 0.18, 13.0, sx - 3.2, roofY + 1.0, sz);
      box(archCore, chromeMat, 0.28, 0.18, 13.0, sx + 3.2, roofY + 1.0, sz);
    }
  }
  // East-side glass-roofed exhibition gallery hall (matching renovated rooftop massing)
  const skyGallery = box(archCore, roofGlassMat, 18.0, 3.2, 30.0, 26.0, roofY + 0.25, -4.0);
  skyGallery.userData.keepUv = true;
  box(archCore, marbleBevel, 18.6, 0.5, 30.6, 26.0, roofY + 3.45, -4.0);

  // 7. Nighttime architectural floodlighting for the chamfered portal and "Les Nuages" canopy
  const frontChamferSpot = new THREE.SpotLight(0xffeedd, 0, 120, 0.75, 0.45, 1.2);
  frontChamferSpot.position.set(0, 16.0, 48.0);
  frontChamferSpot.target.position.set(0, 65.0, 52.0);
  archCore.add(frontChamferSpot);
  archCore.add(frontChamferSpot.target);

  const cloudSpot = new THREE.SpotLight(0xfff1dc, 0, 110, 0.72, 0.5, 1.3);
  cloudSpot.position.set(0, 16.0, 0);
  cloudSpot.target.position.set(0, 42.0, 0);
  archCore.add(cloudSpot);
  archCore.add(cloudSpot.target);

  const voidSpot = new THREE.PointLight(0xfef3e2, 0, 95, 1.5);
  voidSpot.position.set(0, 22.0, 0);
  archCore.add(voidSpot);

  // 8. Day/Night mode switcher
  root.userData.setNightMode = (night: boolean) => {
    leftGlass.material = night ? glassNight : glassDay;
    rightGlass.material = night ? glassNight : glassDay;
    for (const ew of exteriorWindows) {
      ew.material = night ? exteriorWinNight : exteriorWinDay;
    }
    for (const pod of podMeshes) {
      pod.material = night ? podGlassNight : podGlassDay;
    }
    cloudGroup.traverse((c) => {
      const mesh = c as THREE.Mesh;
      if (mesh.userData?.isCloud) {
        mesh.material = night ? cloudMatNight : cloudMatDay;
      }
    });
    // Keep outer frame subtly dark at night to highlight the neutral warm-white "Les Nuages" canopy and tower interior glow
    frontChamferSpot.intensity = night ? 520 : 0;
    cloudSpot.intensity = night ? 680 : 0;
    voidSpot.intensity = night ? 360 : 0;
    for (const el of elevatorLights) {
      el.intensity = night ? 576 : 0;
    }
  };

  return root;
}

// ─────────────────────────────────────────────────────────
// Eiffel Tower (Paris)
// ─────────────────────────────────────────────────────────
