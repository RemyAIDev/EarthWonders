import * as THREE from "three";
import { mapped, type SurfaceKit } from "../surfaces";

/**
 * Procedurally generates The Pentagon's 5-story Indiana limestone facade diffuse + bump maps:
 * - Day: warm buff Indiana limestone piers, classic cross-mullion windows, deep reveals, and synced bumpMap
 * - Night: soft warm-gold Washington federal wall-wash uplighting + ~18% non-periodic occupied office window clusters
 */
function makePentagonFacadeMaps(isNight: boolean): {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture | null;
} {
  const floors = 5;
  const cols = 24; // Tiled every 74 m -> ~91 windows per 281 m outer wall (~3.08 m spacing, matching the real 92-96 windows)
  const cellW = 32;
  const cellH = 48;
  const w = cols * cellW; // 768
  const h = floors * cellH; // 240
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const g = c.getContext("2d")!;

  const bc = !isNight ? document.createElement("canvas") : null;
  if (bc) {
    bc.width = w;
    bc.height = h;
  }
  const bg = bc ? bc.getContext("2d") : null;

  if (isNight) {
    const grad = g.createLinearGradient(0, h, 0, 0);
    grad.addColorStop(0, "#4c4234");
    grad.addColorStop(0.45, "#332e29");
    grad.addColorStop(0.88, "#25262c");
    grad.addColorStop(1, "#38342d");
    g.fillStyle = grad;
    g.fillRect(0, 0, w, h);
  } else {
    g.fillStyle = "#c8bca6";
    g.fillRect(0, 0, w, h);
    if (bg) {
      bg.fillStyle = "#c8c8c8";
      bg.fillRect(0, 0, w, h);
    }
  }

  const litMask: boolean[][] = Array.from({ length: floors }, () => Array(cols).fill(false));
  const warmMask: boolean[][] = Array.from({ length: floors }, () => Array(cols).fill(true));
  if (isNight) {
    let seed = 5173;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };
    for (let f = 0; f < floors; f++) {
      const clusters = 1 + Math.floor(rand() * 2);
      for (let cl = 0; cl < clusters; cl++) {
        const start = Math.floor(rand() * cols);
        const span = 2 + Math.floor(rand() * 2);
        const isWarm = rand() < 0.72;
        for (let k = 0; k < span; k++) {
          const ci = (start + k) % cols;
          litMask[f][ci] = true;
          warmMask[f][ci] = isWarm;
        }
      }
      for (let i = 0; i < cols; i++) {
        if (!litMask[f][i] && rand() < 0.05) {
          litMask[f][i] = true;
          warmMask[f][i] = rand() < 0.7;
        }
      }
    }
  }

  for (let f = 0; f < floors; f++) {
    const y0 = f * cellH;
    g.fillStyle = isNight ? "#242220" : "#ab9f89";
    g.fillRect(0, y0 + cellH - 6, w, 6);
    g.fillStyle = isNight ? "#4a4338" : "#d6cbb6";
    g.fillRect(0, y0 + 2, w, 3);
    if (bg) {
      bg.fillStyle = "#e6e6e6";
      bg.fillRect(0, y0 + cellH - 6, w, 6);
      bg.fillRect(0, y0 + 2, w, 3);
    }

    for (let i = 0; i < cols; i++) {
      const x0 = i * cellW;
      const padX = 7;
      const padY = 10;
      const wx = x0 + padX;
      const wy = y0 + padY;
      const ww = cellW - padX * 2;
      const wh = cellH - padY - 12;

      g.fillStyle = isNight ? "#17181d" : "#5e574c";
      g.fillRect(wx - 2, wy - 2, ww + 4, wh + 4);
      if (bg) {
        bg.fillStyle = "#666666";
        bg.fillRect(wx - 2, wy - 2, ww + 4, wh + 4);
      }

      if (isNight) {
        if (litMask[f][i]) {
          g.fillStyle = warmMask[f][i] ? "#ffd98a" : "#cce2ff";
        } else {
          g.fillStyle = "#101520";
        }
      } else {
        const shade = 74 + ((i * 13 + f * 19) % 18);
        g.fillStyle = `rgb(${shade - 10},${shade - 4},${shade + 4})`;
      }
      g.fillRect(wx, wy, ww, wh);
      if (bg) {
        bg.fillStyle = "#262626";
        bg.fillRect(wx, wy, ww, wh);
      }

      g.fillStyle = isNight ? "rgba(18, 22, 30, 0.48)" : "rgba(224, 219, 208, 0.48)";
      g.fillRect(wx + ww * 0.5 - 1, wy, 2, wh);
      g.fillRect(wx, wy + wh * 0.48, ww, 1.5);
    }
  }

  if (isNight) {
    g.fillStyle = "#5a5040";
    g.fillRect(0, 0, w, 5);
  }

  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.ClampToEdgeWrapping;

  const bumpMap = bc ? new THREE.CanvasTexture(bc) : null;
  if (bumpMap) {
    bumpMap.wrapS = THREE.RepeatWrapping;
    bumpMap.wrapT = THREE.ClampToEdgeWrapping;
  }
  return { map, bumpMap };
}

/**
 * The Pentagon - aerial-accurate architectural edition:
 * - Rebuilds the 5 concentric rings and 4 wide lightwells to aerial proportions (~15.4 m ring depth, ~10.2 m clear lightwell width, bridged at the bottom by a continuous 2-story podium)
 * - Sloped slate hip roofs on outer Ring E, inner Ring A, and the 10 perpendicular connecting corridors
 * - Dark-gray flat roofs on middle Rings B/C/D framed by pale limestone parapets and restrained rooftop mechanical units
 * - Embedded neoclassical 10-column entrance porticos (River Entrance & Mall Entrance) + 5-acre central courtyard with radial paths, cafe pavilion, and trees
 * - Nighttime Washington federal warm-gold limestone uplighting and sparse non-periodic office window lights
 */
export function createPentagon(kit: SurfaceKit): THREE.Group {
  const group = new THREE.Group();
  group.name = "Pentagon";

  const SIN36 = Math.sin(Math.PI / 5);
  const COS36 = Math.cos(Math.PI / 5);
  const OUTER_SIDE = 281;
  const COURT_SIDE = 110;
  const OUTER_R = OUTER_SIDE / (2 * SIN36); // ~238.9m
  const COURT_R = COURT_SIDE / (2 * SIN36); // ~93.5m
  const BUILDING_H = 23.5;
  const BASE_H = 1.5;
  const PODIUM_H = 8.4; // First two floors form a continuous podium beneath the lightwells; lightwells open from floor 3 upward
  const RING_COUNT = 5;
  // Aerial proportions: 4 wide lightwells (12.6 m radial -> 10.2 m perpendicular clear width) + 5 crisp rings (19.0 m radial -> 15.4 m perpendicular depth)
  const LIGHT_COURT = 12.6;
  const usable = OUTER_R - COURT_R - LIGHT_COURT * (RING_COUNT - 1);
  const RING_W = usable / RING_COUNT; // ~19.0m

  const dayMaps = makePentagonFacadeMaps(false);
  const nightMaps = makePentagonFacadeMaps(true);

  const wallMatDay = new THREE.MeshStandardMaterial({
    map: dayMaps.map,
    bumpMap: dayMaps.bumpMap,
    bumpScale: 0.36,
    roughness: 0.90,
    metalness: 0.01,
    side: THREE.DoubleSide,
  });
  const wallMatNight = new THREE.MeshStandardMaterial({
    map: nightMaps.map,
    emissive: new THREE.Color(0xffffff),
    emissiveMap: nightMaps.map,
    emissiveIntensity: 0.92,
    roughness: 0.72,
    metalness: 0.06,
    side: THREE.DoubleSide,
  });

  const slateRoofMat = new THREE.MeshStandardMaterial({
    color: 0x73756f, // Matte warm-gray slate pitched roof (no metallic sheen, matching natural aerial stone gray)
    roughness: 0.91,
    metalness: 0.02,
  });
  const flatRoofMat = new THREE.MeshStandardMaterial({
    color: 0x5c625e, // Dark-gray flat asphalt roofs on middle Rings B/C/D (contrasting clearly with pale limestone parapets)
    roughness: 0.92,
    metalness: 0.04,
  });
  const wellFloorMat = new THREE.MeshStandardMaterial({
    color: 0xbcb5a6, // Light warm-gray paving on the 2-story podium roof at the bottom of lightwells
    roughness: 0.9,
    metalness: 0.03,
  });
  const limestoneMat = new THREE.MeshStandardMaterial({
    color: 0xc8bca6, // Natural matte buff/warm-gray Indiana limestone
    roughness: 0.90,
    metalness: 0.01,
  });
  const mechMat = new THREE.MeshStandardMaterial({
    color: 0x8a908b,
    roughness: 0.86,
    metalness: 0.12,
  });
  const lawnMat = mapped(kit.grass, { color: 0x3f6b36, roughness: 0.95, metersPerTile: 12 });
  const walkwayMat = new THREE.MeshStandardMaterial({
    color: 0xc9c2b2,
    roughness: 0.9,
  });
  const treeMat = new THREE.MeshStandardMaterial({
    color: 0x2c5628,
    roughness: 0.92,
  });

  const ROT0 = -Math.PI / 2;
  function pXZ(radius: number, rotation = ROT0) {
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i < 5; i++) {
      const a = rotation + (i * 2 * Math.PI) / 5;
      pts.push(new THREE.Vector3(Math.cos(a) * radius, 0, Math.sin(a) * radius));
    }
    return pts;
  }

  function addTrapezoidSlab(
    o0: THREE.Vector3,
    o1: THREE.Vector3,
    i1: THREE.Vector3,
    i0: THREE.Vector3,
    yBottom: number,
    thickness: number,
    material: THREE.Material,
  ) {
    const y0 = yBottom;
    const y1 = yBottom + thickness;
    const verts = new Float32Array([
      o0.x, y0, o0.z, o1.x, y0, o1.z, i1.x, y0, i1.z, i0.x, y0, i0.z,
      o0.x, y1, o0.z, o1.x, y1, o1.z, i1.x, y1, i1.z, i0.x, y1, i0.z,
    ]);
    const idx = [
      0, 2, 1, 0, 3, 2,
      4, 6, 5, 4, 7, 6,
      0, 1, 5, 0, 5, 4,
      3, 7, 6, 3, 6, 2,
      0, 4, 7, 0, 7, 3,
      1, 2, 6, 1, 6, 5,
    ];
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(verts, 3));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    const mesh = new THREE.Mesh(geo, material);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);
    return mesh;
  }

  function addPentagonRingSlabs(
    outerR: number,
    innerR: number,
    yBottom: number,
    thickness: number,
    material: THREE.Material,
  ) {
    const outerPts = pXZ(outerR);
    const innerPts = pXZ(innerR);
    for (let s = 0; s < 5; s++) {
      const n = (s + 1) % 5;
      addTrapezoidSlab(outerPts[s], outerPts[n], innerPts[n], innerPts[s], yBottom, thickness, material);
    }
  }

  // Sloped hip slate roof for outer Ring E and inner Ring A
  function addSlopedRingRoof(outerR: number, innerR: number, yBase: number, ridgeH: number) {
    const midR = (outerR + innerR) * 0.5;
    const oPts = pXZ(outerR);
    const mPts = pXZ(midR);
    const iPts = pXZ(innerR);
    for (let s = 0; s < 5; s++) {
      const n = (s + 1) % 5;
      const verts = new Float32Array([
        oPts[s].x, yBase, oPts[s].z,
        oPts[n].x, yBase, oPts[n].z,
        mPts[n].x, yBase + ridgeH, mPts[n].z,
        mPts[s].x, yBase + ridgeH, mPts[s].z,
        iPts[s].x, yBase, iPts[s].z,
        iPts[n].x, yBase, iPts[n].z,
      ]);
      // Reverse winding for clockwise outer vertices so normals point +Y, matching the slate roof material on Rings E/A and all 10 corridors
      const idx = [
        0, 2, 1, 0, 3, 2,
        3, 5, 2, 3, 4, 5,
      ];
      const geo = new THREE.BufferGeometry();
      geo.setAttribute("position", new THREE.BufferAttribute(verts, 3));
      geo.setIndex(idx);
      geo.computeVertexNormals();
      const m = new THREE.Mesh(geo, slateRoofMat);
      m.castShadow = true;
      m.receiveShadow = true;
      group.add(m);
    }
  }

  // 1. Pentagonal plinth terrace + continuous 2-story podium deck supporting the 4 open lightwells
  addPentagonRingSlabs(OUTER_R + 6.5, COURT_R - 6, 0.2, BASE_H, limestoneMat);
  addPentagonRingSlabs(OUTER_R - 1.0, COURT_R + 1.0, BASE_H, PODIUM_H, wellFloorMat);

  // 2. 5-acre central courtyard (Ground Zero): lawn, radial walkways, central cafe pavilion, and tree clusters
  const courtLawn = new THREE.Mesh(new THREE.CircleGeometry(COURT_R - 6.5, 5), lawnMat);
  courtLawn.rotation.x = -Math.PI / 2;
  courtLawn.rotation.z = Math.PI / 10;
  courtLawn.position.y = BASE_H + 0.28;
  group.add(courtLawn);

  for (let s = 0; s < 5; s++) {
    const a = ROT0 + (s * 2 * Math.PI) / 5 + Math.PI / 5;
    const walkLen = COURT_R * 0.76;
    const walk = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.16, walkLen), walkwayMat);
    walk.position.set(Math.cos(a) * (walkLen * 0.5), BASE_H + 0.36, Math.sin(a) * (walkLen * 0.5));
    walk.lookAt(0, walk.position.y, 0);
    group.add(walk);
  }
  const pavilionBase = new THREE.Mesh(new THREE.CylinderGeometry(9.2, 9.8, 4.2, 5), limestoneMat);
  pavilionBase.position.set(0, BASE_H + 2.1, 0);
  pavilionBase.rotation.y = Math.PI;
  group.add(pavilionBase);
  const pavilionGlassMat = new THREE.MeshStandardMaterial({
    color: 0x3b4d63,
    emissive: new THREE.Color(0xffd07a),
    emissiveIntensity: 0.0,
    roughness: 0.25,
  });
  const pavilionBand = new THREE.Mesh(new THREE.CylinderGeometry(9.45, 9.45, 1.8, 5), pavilionGlassMat);
  pavilionBand.position.set(0, BASE_H + 2.4, 0);
  pavilionBand.rotation.y = Math.PI;
  group.add(pavilionBand);
  const pavilionRoof = new THREE.Mesh(new THREE.ConeGeometry(11.4, 3.0, 5), slateRoofMat);
  pavilionRoof.position.set(0, BASE_H + 5.7, 0);
  pavilionRoof.rotation.y = Math.PI;
  group.add(pavilionRoof);

  const treeDummy = new THREE.Object3D();
  const treePositions: Array<[number, number, number]> = [];
  let tSeed = 911;
  const tRand = () => {
    tSeed = (tSeed * 16807) % 2147483647;
    return (tSeed - 1) / 2147483646;
  };
  for (let s = 0; s < 5; s++) {
    const aBase = ROT0 + (s * 2 * Math.PI) / 5;
    for (let k = 0; k < 8; k++) {
      const a = aBase + (0.12 + tRand() * 0.38) * ((2 * Math.PI) / 5);
      const dist = 20 + tRand() * (COURT_R * 0.58 - 20);
      treePositions.push([Math.cos(a) * dist, Math.sin(a) * dist, 0.9 + tRand() * 0.72]);
    }
  }
  const treeInst = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(4.2, 1), treeMat, treePositions.length);
  treePositions.forEach(([tx, tz, sc], idx) => {
    treeDummy.position.set(tx, BASE_H + 3.4 * sc, tz);
    treeDummy.scale.set(sc * 1.15, sc * 0.82, sc * 1.15);
    treeDummy.updateMatrix();
    treeInst.setMatrixAt(idx, treeDummy.matrix);
  });
  treeInst.instanceMatrix.needsUpdate = true;
  treeInst.userData.skipLines = true;
  group.add(treeInst);

  // 3. Five concentric 5-story pentagonal facade walls, wide lightwells, outer/inner sloped slate roofs, and middle flat roofs
  function addFacadeWall(
    a: THREE.Vector3,
    b: THREE.Vector3,
    y0: number,
    height: number,
    outward: number,
    uRepeat: number,
  ) {
    const mid = new THREE.Vector3().addVectors(a, b).multiplyScalar(0.5);
    const edge = new THREE.Vector3().subVectors(b, a);
    const len = edge.length();
    const dir = edge.clone().normalize();
    let normal = new THREE.Vector3(-dir.z, 0, dir.x);
    const radial = new THREE.Vector3(mid.x, 0, mid.z).normalize();
    if (normal.dot(radial) < 0) normal.negate();
    if (outward < 0) normal.negate();

    mid.addScaledVector(normal, 0.12);

    const geo = new THREE.PlaneGeometry(len, height, 1, 1);
    const uv = geo.attributes.uv;
    for (let i = 0; i < uv.count; i++) {
      uv.setX(i, uv.getX(i) * uRepeat);
    }
    uv.needsUpdate = true;

    const mesh = new THREE.Mesh(geo, wallMatDay);
    mesh.userData.isWall = true;
    mesh.userData.keepUv = true;
    mesh.userData.wallMatDay = wallMatDay;
    mesh.userData.wallMatNight = wallMatNight;
    mesh.position.set(mid.x, y0 + height / 2, mid.z);
    mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), normal);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);
    return mesh;
  }

  for (let r = 0; r < RING_COUNT; r++) {
    const outer = OUTER_R - r * (RING_W + LIGHT_COURT);
    const inner = outer - RING_W;
    const isSlopedRing = r === 0 || r === RING_COUNT - 1;

    // Pale limestone parapet coping around ring roofs (forming crisp light outlines against dark roofs)
    addPentagonRingSlabs(outer + 0.45, inner - 0.45, BASE_H + BUILDING_H - 0.3, 1.0, limestoneMat);

    if (isSlopedRing) {
      addSlopedRingRoof(outer - 0.25, inner + 0.25, BASE_H + BUILDING_H + 0.68, 3.8);
    } else {
      // Middle Rings B/C/D: dark-gray flat roofs (slightly lower than outer/inner pitched roofs, matching aerial depth)
      addPentagonRingSlabs(outer - 0.85, inner + 0.85, BASE_H + BUILDING_H + 0.35, 0.42, flatRoofMat);
      // Restrained, scattered small rooftop mechanical penthouses (avoiding oversized gray blocks)
      const midR = (outer + inner) * 0.5;
      const mPts = pXZ(midR);
      for (let s = 0; s < 5; s++) {
        const n = (s + 1) % 5;
        const edgeVec = new THREE.Vector3().subVectors(mPts[n], mPts[s]);
        for (const frac of [0.28, 0.72]) {
          const mPos = mPts[s].clone().addScaledVector(edgeVec, frac);
          const mech = new THREE.Mesh(new THREE.BoxGeometry(10.5, 1.6, 5.2), mechMat);
          mech.position.set(mPos.x, BASE_H + BUILDING_H + 1.55, mPos.z);
          mech.lookAt(0, mech.position.y, 0);
          group.add(mech);
        }
      }
    }

    const outPts = pXZ(outer);
    const inPts = pXZ(inner);
    const uOut = (outer * 2 * SIN36) / 74;
    const uIn = (inner * 2 * SIN36) / 74;

    for (let s = 0; s < 5; s++) {
      const n = (s + 1) % 5;
      addFacadeWall(outPts[s], outPts[n], BASE_H, BUILDING_H, 1, uOut);
      addFacadeWall(inPts[n], inPts[s], BASE_H, BUILDING_H, -1, uIn);
    }
  }

  // 4. The Pentagon's 10 true perpendicular connecting corridors (Corridors 1-10):
  //    Not diagonal spokes! Two corridors extend at 90 deg from each Ring A vertex perpendicular to the two adjacent outer facades,
  //    framing neat rectangular lightwells along each side and iconic V-shaped triangular wedges at all 5 corners
  const roofBaseY = BASE_H + BUILDING_H + 0.68;
  const spokeRidgeH = 3.68;
  const ringAMidR = COURT_R + RING_W * 0.55;
  const ringEMidR = OUTER_R - RING_W * 0.55;
  const ringAPts = pXZ(ringAMidR);
  const perpSpan = (ringEMidR - ringAMidR) * COS36; // Perpendicular span to the outer facade (~100 m)
  const wingW = 13.8;

  for (let s = 0; s < 5; s++) {
    const n = (s + 1) % 5;
    const p0 = ringAPts[s];
    const p1 = ringAPts[n];
    const edgeDir = new THREE.Vector3().subVectors(p1, p0).normalize();
    // Outward normal perpendicular to outer facade s (90-degree corridor direction)
    const outNormal = new THREE.Vector3(-edgeDir.z, 0, edgeDir.x);
    const edgeMid = new THREE.Vector3().addVectors(p0, p1).multiplyScalar(0.5);
    if (outNormal.dot(edgeMid) < 0) outNormal.negate();

    // Extend one 90-degree corridor from each of the two Ring A endpoints to the Ring E ridge centerline (2 per side x 5 sides = 10)
    for (const [anchorPt, insetSign] of [
      [p0, 1],
      [p1, -1],
    ] as const) {
      const startPt = anchorPt.clone().addScaledVector(edgeDir, insetSign * (wingW * 0.36));
      const centerPt = startPt.clone().addScaledVector(outNormal, perpSpan * 0.5);

      const corrG = new THREE.Group();
      corrG.position.set(centerPt.x, 0, centerPt.z);
      corrG.lookAt(centerPt.x + outNormal.x * 10, 0, centerPt.z + outNormal.z * 10);

      // Full-height limestone corridor body
      const body = new THREE.Mesh(new THREE.BoxGeometry(wingW, BUILDING_H + 0.35, perpSpan), limestoneMat);
      body.position.set(0, BASE_H + (BUILDING_H + 0.35) * 0.5, 0);
      body.castShadow = true;
      body.receiveShadow = true;
      corrG.add(body);

      // Gabled slate roof interlocking seamlessly with Rings E and A pitched roofs
      const roofShape = new THREE.Shape();
      roofShape.moveTo(-wingW * 0.5, 0);
      roofShape.lineTo(wingW * 0.5, 0);
      roofShape.lineTo(0, spokeRidgeH);
      roofShape.closePath();
      const roofGeo = new THREE.ExtrudeGeometry(roofShape, { depth: perpSpan, bevelEnabled: false });
      roofGeo.translate(0, 0, -perpSpan * 0.5);
      const roofMesh = new THREE.Mesh(roofGeo, slateRoofMat);
      roofMesh.position.set(0, roofBaseY, 0);
      roofMesh.castShadow = true;
      roofMesh.receiveShadow = true;
      corrG.add(roofMesh);

      group.add(corrG);
    }
  }

  // 5. Two recessed neoclassical 10-column entrance porticos (River Entrance & Mall Entrance, restrained 4.2 m projection)
  const outerPtsE = pXZ(OUTER_R);
  const porticoGlowMat = new THREE.MeshStandardMaterial({
    color: 0x38322a,
    emissive: new THREE.Color(0xffd288),
    emissiveIntensity: 0.0,
    roughness: 0.5,
  });
  for (const edgeIdx of [0, 4]) {
    const a = outerPtsE[edgeIdx];
    const b = outerPtsE[(edgeIdx + 1) % 5];
    const mid = new THREE.Vector3().addVectors(a, b).multiplyScalar(0.5);
    const outwardDir = mid.clone().setY(0).normalize();
    const porticoG = new THREE.Group();
    porticoG.position.set(mid.x, BASE_H, mid.z);
    porticoG.lookAt(mid.x + outwardDir.x * 10, BASE_H, mid.z + outwardDir.z * 10);

    const pW = 48;
    const pD = 4.5; // Flush-recessed proportions matching the aerial River Entrance
    const pH = BUILDING_H + 1.0;
    const steps = new THREE.Mesh(new THREE.BoxGeometry(pW + 6, 1.8, pD + 4.5), limestoneMat);
    steps.position.set(0, 0.2, pD * 0.5 + 0.8);
    porticoG.add(steps);
    const backWall = new THREE.Mesh(new THREE.BoxGeometry(pW - 1.5, pH - 4, 0.8), porticoGlowMat);
    backWall.position.set(0, (pH - 4) * 0.5 + 1.1, 0.6);
    porticoG.add(backWall);
    for (let c = 0; c < 10; c++) {
      const cx = -pW * 0.44 + (c / 9) * (pW * 0.88);
      const col = new THREE.Mesh(new THREE.BoxGeometry(1.55, pH - 4.0, 1.55), limestoneMat);
      col.position.set(cx, 1.1 + (pH - 4.0) * 0.5, pD - 0.8);
      porticoG.add(col);
    }
    const entablature = new THREE.Mesh(new THREE.BoxGeometry(pW + 2.0, 3.8, pD + 0.8), limestoneMat);
    entablature.position.set(0, pH - 1.4, pD * 0.5);
    porticoG.add(entablature);

    group.add(porticoG);
  }

  // 6. Nighttime landscape lighting: outer pentagonal wall floodlights, warm portico colonnade glow, and low courtyard path lights
  const courtLampMat = new THREE.MeshStandardMaterial({
    color: 0x334155,
    emissive: new THREE.Color(0xffcf78),
    emissiveIntensity: 0.0,
    roughness: 0.3,
  });
  for (let i = 0; i < 15; i++) {
    const a = ROT0 + (i / 15) * Math.PI * 2;
    const lx = Math.cos(a) * (COURT_R * 0.56);
    const lz = Math.sin(a) * (COURT_R * 0.56);
    const lamp = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.48, 2.2, 8), courtLampMat);
    lamp.position.set(lx, BASE_H + 1.1, lz);
    lamp.userData.skipLines = true;
    group.add(lamp);
  }

  const courtWarmLight = new THREE.PointLight(0xffcb78, 0, 140, 1.5);
  courtWarmLight.position.set(0, BASE_H + 16, 0);
  group.add(courtWarmLight);

  const perimeterLights: THREE.PointLight[] = [];
  for (let s = 0; s < 5; s++) {
    const a = outerPtsE[s];
    const b = outerPtsE[(s + 1) % 5];
    const mid = new THREE.Vector3().addVectors(a, b).multiplyScalar(0.5);
    const out = mid.clone().setY(0).normalize();
    const pl = new THREE.PointLight(0xffdca8, 0, 190, 1.5);
    pl.position.set(mid.x + out.x * 34, BASE_H + 22, mid.z + out.z * 34);
    group.add(pl);
    perimeterLights.push(pl);
  }

  group.userData.hasInspection = true;
  group.userData.setNightMode = (night: boolean) => {
    group.traverse((c) => {
      if ((c as THREE.Mesh).userData?.isWall) {
        (c as THREE.Mesh).material = night ? wallMatNight : wallMatDay;
      }
    });
    slateRoofMat.color.setHex(night ? 0x3b4452 : 0x73756f);
    slateRoofMat.emissive.setHex(night ? 0x161c26 : 0x000000);
    slateRoofMat.emissiveIntensity = night ? 0.42 : 0.0;

    flatRoofMat.color.setHex(night ? 0x262c36 : 0x5c625e);
    flatRoofMat.emissive.setHex(night ? 0x0e131b : 0x000000);
    flatRoofMat.emissiveIntensity = night ? 0.28 : 0.0;

    wellFloorMat.color.setHex(night ? 0x363430 : 0xbcb5a6);
    limestoneMat.color.setHex(night ? 0x7a7060 : 0xc8bca6);
    limestoneMat.emissive.setHex(night ? 0x3c3224 : 0x000000);
    limestoneMat.emissiveIntensity = night ? 0.48 : 0.0;

    mechMat.color.setHex(night ? 0x3d434d : 0x8a908b);
    lawnMat.color.setHex(night ? 0x1d3422 : 0x3f6b36);
    walkwayMat.color.setHex(night ? 0x565046 : 0xc9c2b2);
    pavilionGlassMat.emissiveIntensity = night ? 1.15 : 0.0;
    porticoGlowMat.emissiveIntensity = night ? 0.34 : 0.0;
    courtLampMat.emissiveIntensity = night ? 1.85 : 0.0;
    courtWarmLight.intensity = night ? 260 : 0.0;
    for (const pl of perimeterLights) {
      pl.intensity = night ? 320 : 0.0;
    }
  };

  return group;
}
