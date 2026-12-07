import * as THREE from "three";
import { mapped, type SurfaceKit } from "../surfaces";

/**
 * 程序化生成五角大楼印第安纳石灰岩 5 层立面贴图与同步凹凸贴图：
 * - 日间：暖米色印第安纳石灰岩墙墩 + 经典十字窗棂 + 深凹窗套 + 同步 bumpMap
 * - 夜间：模拟华盛顿联邦建筑外立面底部柔和暖金洗墙泛光（由底向上自然衰减）+ 约 18% 非周期值班办公室连窗亮灯
 */
function makePentagonFacadeMaps(isNight: boolean): {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture | null;
} {
  const floors = 5;
  const cols = 24; // 搭配每 74m 平铺 -> 外环 281m 单边约 91 扇窗（窗距 ~3.08m，贴合实景 92~96 扇窗）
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
    // 实景夜间外立面底部向上柔和暖色洗墙泛光（让石灰岩建筑实体与轮廓清晰可读，绝不一片漆黑）
    const grad = g.createLinearGradient(0, h, 0, 0);
    grad.addColorStop(0, "#4c4234");
    grad.addColorStop(0.45, "#332e29");
    grad.addColorStop(0.88, "#25262c");
    grad.addColorStop(1, "#38342d");
    g.fillStyle = grad;
    g.fillRect(0, 0, w, h);
  } else {
    g.fillStyle = "#cfc6b4";
    g.fillRect(0, 0, w, h);
    if (bg) {
      bg.fillStyle = "#c8c8c8";
      bg.fillRect(0, 0, w, h);
    }
  }

  // 非周期值班办公室连窗组团亮灯掩码（每层 1~2 组 2~3 连窗 + 零星单窗，总亮灯率约 18%）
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
    // 印第安纳石灰岩水平腰线与窗台线脚
    g.fillStyle = isNight ? "#242220" : "#b3aa98";
    g.fillRect(0, y0 + cellH - 6, w, 6);
    g.fillStyle = isNight ? "#4a4338" : "#ded7c7";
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

      // 深凹石灰岩窗套
      g.fillStyle = isNight ? "#17181d" : "#706a61";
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
        const shade = 108 + ((i * 13 + f * 19) % 24);
        g.fillStyle = `rgb(${shade - 20},${shade - 6},${shade + 12})`;
      }
      g.fillRect(wx, wy, ww, wh);
      if (bg) {
        bg.fillStyle = "#262626";
        bg.fillRect(wx, wy, ww, wh);
      }

      // 经典五角大楼十字窗棂
      g.fillStyle = isNight ? "rgba(18, 22, 30, 0.48)" : "rgba(224, 219, 208, 0.48)";
      g.fillRect(wx + ww * 0.5 - 1, wy, 2, wh);
      g.fillRect(wx, wy + wh * 0.48, ww, 1.5);
    }
  }

  // 顶部挑檐暖色轮廓微光（夜间勾勒五边形建筑边缘）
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
 * 五角大楼（The Pentagon）实景精修版：
 * - 5 层印第安纳石灰岩外立面（真实 ~3.08m 窗距、十字窗棂、同步 bumpMap）
 * - 外环 E 环与内环 A 环还原实景浅青灰坡屋顶（Sloped Slate Roof），中环 B/C/D 环配屋顶设备机房群（Mechanical Penthouses）
 * - 补全河滨入口（River Entrance）与广场入口（Mall Entrance）两座标志性新古典主义十柱门廊（Neoclassical Porticos）与礼仪台阶
 * - 还原 5 英亩中央庭院（Ground Zero）放射状五角步道、中心五角咖啡亭与庭院绿树丛
 * - 夜间实景华盛顿联邦建筑洗墙泛光：外立面与门廊柱列柔和暖金洗墙、屋檐轮廓与庭院步道微光，告别死黑轮廓
 */
export function createPentagon(kit: SurfaceKit): THREE.Group {
  const group = new THREE.Group();
  group.name = "Pentagon";

  const SIN36 = Math.sin(Math.PI / 5);
  const OUTER_SIDE = 281;
  const COURT_SIDE = 110;
  const OUTER_R = OUTER_SIDE / (2 * SIN36); // ~238.9m
  const COURT_R = COURT_SIDE / (2 * SIN36); // ~93.5m
  const BUILDING_H = 23.5;
  const BASE_H = 1.5;
  const RING_COUNT = 5;
  const LIGHT_COURT = 6.5;
  const usable = OUTER_R - COURT_R - LIGHT_COURT * (RING_COUNT - 1);
  const RING_W = usable / RING_COUNT;

  const dayMaps = makePentagonFacadeMaps(false);
  const nightMaps = makePentagonFacadeMaps(true);

  const wallMatDay = new THREE.MeshStandardMaterial({
    map: dayMaps.map,
    bumpMap: dayMaps.bumpMap,
    bumpScale: 0.34,
    roughness: 0.78,
    metalness: 0.04,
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
    color: 0x7b837f, // 外环 E 与内环 A 浅青灰斜坡石板屋顶
    roughness: 0.84,
    metalness: 0.08,
  });
  const flatRoofMat = new THREE.MeshStandardMaterial({
    color: 0x676d68, // 中环 B/C/D 平屋面
    roughness: 0.92,
    metalness: 0.04,
  });
  const limestoneMat = new THREE.MeshStandardMaterial({
    color: 0xd1c8b6, // 印第安纳石灰岩（门廊柱列、檐口压顶与台基）
    roughness: 0.82,
    metalness: 0.04,
  });
  const mechMat = new THREE.MeshStandardMaterial({
    color: 0x9aa09b,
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

  // 外环与内环斜坡石板屋顶（Sloped Hip Roof：梯形双坡折面）
  function addSlopedRingRoof(outerR: number, innerR: number, yBase: number, ridgeH: number) {
    const midR = (outerR + innerR) * 0.5;
    const oPts = pXZ(outerR);
    const mPts = pXZ(midR);
    const iPts = pXZ(innerR);
    for (let s = 0; s < 5; s++) {
      const n = (s + 1) % 5;
      const verts = new Float32Array([
        // 外坡面 (oPts -> mPts)
        oPts[s].x, yBase, oPts[s].z,
        oPts[n].x, yBase, oPts[n].z,
        mPts[n].x, yBase + ridgeH, mPts[n].z,
        mPts[s].x, yBase + ridgeH, mPts[s].z,
        // 内坡面 (mPts -> iPts)
        iPts[s].x, yBase, iPts[s].z,
        iPts[n].x, yBase, iPts[n].z,
      ]);
      const idx = [
        0, 1, 2, 0, 2, 3, // outer slope
        3, 2, 5, 3, 5, 4, // inner slope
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

  // 1. 五边形石灰岩基座台地
  addPentagonRingSlabs(OUTER_R + 6.5, COURT_R - 6, 0.2, BASE_H, limestoneMat);

  // 2. 5 英亩中央庭院（Ground Zero）：草坪 + 五条放射状步道 + 中心咖啡亭 + 庭院树丛
  const courtLawn = new THREE.Mesh(new THREE.CircleGeometry(COURT_R - 6.5, 5), lawnMat);
  courtLawn.rotation.x = -Math.PI / 2;
  courtLawn.rotation.z = Math.PI / 10;
  courtLawn.position.y = BASE_H + 0.28;
  group.add(courtLawn);

  // 五条从中央亭辐射至内环 A 的石板步道 + 环形林荫道
  for (let s = 0; s < 5; s++) {
    const a = ROT0 + (s * 2 * Math.PI) / 5 + Math.PI / 5;
    const walkLen = COURT_R * 0.76;
    const walk = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.16, walkLen), walkwayMat);
    walk.position.set(Math.cos(a) * (walkLen * 0.5), BASE_H + 0.36, Math.sin(a) * (walkLen * 0.5));
    walk.lookAt(0, walk.position.y, 0);
    group.add(walk);
  }
  // 中心 Ground Zero 五角咖啡亭（带悬挑屋檐与暖光玻璃窗带）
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

  // 中央庭院树丛（InstancedMesh 还原实景郁郁葱葱的 5 英亩庭院林荫）
  const treeDummy = new THREE.Object3D();
  const treePositions: Array<[number, number, number]> = [];
  let tSeed = 911;
  const tRand = () => {
    tSeed = (tSeed * 16807) % 2147483647;
    return (tSeed - 1) / 2147483646;
  };
  for (let s = 0; s < 5; s++) {
    const aBase = ROT0 + (s * 2 * Math.PI) / 5;
    for (let k = 0; k < 7; k++) {
      const a = aBase + (0.14 + tRand() * 0.34) * ((2 * Math.PI) / 5);
      const dist = 22 + tRand() * (COURT_R * 0.56 - 22);
      treePositions.push([Math.cos(a) * dist, Math.sin(a) * dist, 0.85 + tRand() * 0.7]);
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

  // 3. 五层同心五边形立面墙、外/内环斜坡石板屋顶与中环设备机房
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

    // 底部楼板 + 顶部石灰岩女儿墙檐口压顶
    addPentagonRingSlabs(outer, inner, BASE_H, 0.4, limestoneMat);
    addPentagonRingSlabs(outer + 0.55, inner - 0.55, BASE_H + BUILDING_H - 0.3, 1.05, limestoneMat);

    if (isSlopedRing) {
      addSlopedRingRoof(outer - 0.2, inner + 0.2, BASE_H + BUILDING_H + 0.72, 3.6);
    } else {
      addPentagonRingSlabs(outer - 0.15, inner + 0.15, BASE_H + BUILDING_H + 0.3, 0.55, flatRoofMat);
      // 中环 B/C/D 屋顶线性机电设备间（对照 pentagon.jpg 屋顶密集线性机房）
      const midR = (outer + inner) * 0.5;
      const mPts = pXZ(midR);
      for (let s = 0; s < 5; s++) {
        const n = (s + 1) % 5;
        const mPos = new THREE.Vector3().addVectors(mPts[s], mPts[n]).multiplyScalar(0.5);
        const edgeLen = mPts[s].distanceTo(mPts[n]);
        const mech = new THREE.Mesh(new THREE.BoxGeometry(edgeLen * 0.52, 2.2, RING_W * 0.38), mechMat);
        mech.position.set(mPos.x, BASE_H + BUILDING_H + 1.9, mPos.z);
        mech.lookAt(0, mech.position.y, 0);
        group.add(mech);
      }
    }

    const outPts = pXZ(outer);
    const inPts = pXZ(inner);
    const uOut = (outer * 2 * Math.sin(Math.PI / 5)) / 74;
    const uIn = (inner * 2 * Math.sin(Math.PI / 5)) / 74;

    for (let s = 0; s < 5; s++) {
      const n = (s + 1) % 5;
      addFacadeWall(outPts[s], outPts[n], BASE_H, BUILDING_H, 1, uOut);
      addFacadeWall(inPts[n], inPts[s], BASE_H, BUILDING_H, -1, uIn);
    }
  }

  // 4. 两座标志性新古典主义十柱入口门廊（River Entrance & Mall Entrance，对照 pentagon.jpg 前景中轴）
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

    const pW = 46;
    const pD = 12;
    const pH = BUILDING_H + 1.2;
    // 门廊石台阶基座
    const steps = new THREE.Mesh(new THREE.BoxGeometry(pW + 8, 2.2, pD + 6), limestoneMat);
    steps.position.set(0, 0.2, pD * 0.5);
    porticoG.add(steps);
    // 门廊后壁暖光退进面（夜间透出宏伟柱廊剪影）
    const backWall = new THREE.Mesh(new THREE.BoxGeometry(pW - 2, pH - 4, 1.0), porticoGlowMat);
    backWall.position.set(0, (pH - 4) * 0.5 + 1.2, 1.2);
    porticoG.add(backWall);
    // 十根高大古典方柱列
    for (let c = 0; c < 10; c++) {
      const cx = -pW * 0.44 + (c / 9) * (pW * 0.88);
      const col = new THREE.Mesh(new THREE.BoxGeometry(1.75, pH - 4.2, 1.75), limestoneMat);
      col.position.set(cx, 1.3 + (pH - 4.2) * 0.5, pD - 1.4);
      porticoG.add(col);
    }
    // 顶部古典楣梁与压顶山墙女儿墙
    const entablature = new THREE.Mesh(new THREE.BoxGeometry(pW + 2.4, 4.2, pD + 1.2), limestoneMat);
    entablature.position.set(0, pH - 1.6, pD * 0.5);
    porticoG.add(entablature);

    group.add(porticoG);
  }

  // 5. 10 条连接五环的放射状连廊
  for (let s = 0; s < 5; s++) {
    const a = ROT0 + (s * 2 * Math.PI) / 5;
    const dir = new THREE.Vector3(Math.cos(a), 0, Math.sin(a));
    const span = OUTER_R - COURT_R;
    const midDist = (OUTER_R + COURT_R) / 2;
    const pos = dir.clone().multiplyScalar(midDist);

    const corr = new THREE.Mesh(new THREE.BoxGeometry(7.2, BUILDING_H * 0.92, span), limestoneMat);
    corr.position.set(pos.x, BASE_H + (BUILDING_H * 0.92) / 2, pos.z);
    corr.lookAt(0, corr.position.y, 0);
    group.add(corr);

    const midA = a + Math.PI / 5;
    const midDir = new THREE.Vector3(Math.cos(midA), 0, Math.sin(midA));
    const mDist = midDist * Math.cos(Math.PI / 5);
    const mPos = midDir.clone().multiplyScalar(mDist);
    const mSpan = (OUTER_R - COURT_R) * Math.cos(Math.PI / 5);
    const corrMid = new THREE.Mesh(new THREE.BoxGeometry(6.2, BUILDING_H * 0.92, mSpan), limestoneMat);
    corrMid.position.set(mPos.x, BASE_H + (BUILDING_H * 0.92) / 2, mPos.z);
    corrMid.lookAt(0, corrMid.position.y, 0);
    group.add(corrMid);
  }

  // 6. 夜间景观照明：外围五角石墙泛光 + 门廊柱列暖光 + 中央庭院低位步道灯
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

  // 外环五条边中点温和暖白洗墙泛光，让五角大楼石灰岩主体与门廊在夜空中稳重清晰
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
    // 夜间屋顶与石灰岩保留柔和建筑泛光反光，避免边沿和五环屋顶完全黑成一片
    slateRoofMat.color.setHex(night ? 0x3b4452 : 0x7b837f);
    slateRoofMat.emissive.setHex(night ? 0x161c26 : 0x000000);
    slateRoofMat.emissiveIntensity = night ? 0.42 : 0.0;

    flatRoofMat.color.setHex(night ? 0x2d3440 : 0x676d68);
    flatRoofMat.emissive.setHex(night ? 0x10151e : 0x000000);
    flatRoofMat.emissiveIntensity = night ? 0.32 : 0.0;

    limestoneMat.color.setHex(night ? 0x7a7060 : 0xd1c8b6);
    limestoneMat.emissive.setHex(night ? 0x3c3224 : 0x000000);
    limestoneMat.emissiveIntensity = night ? 0.48 : 0.0;

    mechMat.color.setHex(night ? 0x434a54 : 0x9aa09b);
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
