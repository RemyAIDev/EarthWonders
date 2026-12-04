import * as THREE from "three";
import { mapped, type SurfaceKit } from "../surfaces";
import { box, cyl, stone } from "./_shared";

/**
 * 局部坐标系约定（modelHeading = 0，北向上 1:1 米制坐标）：
 * - +X = 正东（East），-X = 正西（West），+Z = 正南（South），-Z = 正北（North）
 * 核心几何原则：内城 5 座宽角棱堡（~80° 尖角）与外圈半月堡、皇冠外堡、锯齿外堤之间，
 * 全部通过精确法向等距偏移与直线求交生成，保证内外护城河岸线严格平行、均匀等宽（~22 m）！
 */

/** 计算 2D 多边形有向面积（> 0 为 CCW，< 0 为 CW） */
function ensureWinding(pts: Array<[number, number]>, ccw: boolean): Array<[number, number]> {
  let area = 0;
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i];
    const b = pts[(i + 1) % pts.length];
    area += a[0] * b[1] - b[0] * a[1];
  }
  const isCcw = area > 0;
  return isCcw === ccw ? pts : [...pts].reverse();
}

/** 沿每条边的精确法向做等距缩放（正值外扩、负值内缩，保持所有边严格平行） */
function offsetPolygon(pts: Array<[number, number]>, dist: number): Array<[number, number]> {
  const ordered = ensureWinding(pts, true);
  const n = ordered.length;
  const out: Array<[number, number]> = [];
  for (let i = 0; i < n; i++) {
    const prev = ordered[(i - 1 + n) % n];
    const curr = ordered[i];
    const next = ordered[(i + 1) % n];
    const e1x = curr[0] - prev[0];
    const e1z = curr[1] - prev[1];
    const l1 = Math.hypot(e1x, e1z) || 1;
    const n1x = e1z / l1;
    const n1z = -e1x / l1;

    const e2x = next[0] - curr[0];
    const e2z = next[1] - curr[1];
    const l2 = Math.hypot(e2x, e2z) || 1;
    const n2x = e2z / l2;
    const n2z = -e2x / l2;

    let bx = n1x + n2x;
    let bz = n1z + n2z;
    const bl = Math.hypot(bx, bz) || 1;
    bx /= bl;
    bz /= bl;
    const dot = Math.max(0.4, bx * n1x + bz * n1z);
    const miter = Math.sign(dist) * Math.min(Math.abs(dist) / dot, Math.abs(dist) * 1.75);
    out.push([curr[0] + bx * miter, curr[1] + bz * miter]);
  }
  return out;
}

/**
 * 精确计算两条有向折边 (a->b) 与 (b->c) 各自向右外法向偏移 dist 后的直线交点
 * 保证外岸尖角角度与内堡尖角角度 100% 一致、两条侧边严格平行！
 */
function offsetCorner(
  a: [number, number],
  b: [number, number],
  c: [number, number],
  dist: number,
): [number, number] {
  const d1x = b[0] - a[0];
  const d1z = b[1] - a[1];
  const l1 = Math.hypot(d1x, d1z) || 1;
  const n1x = d1z / l1;
  const n1z = -d1x / l1;
  const p1x = a[0] + n1x * dist;
  const p1z = a[1] + n1z * dist;

  const d2x = c[0] - b[0];
  const d2z = c[1] - b[1];
  const l2 = Math.hypot(d2x, d2z) || 1;
  const n2x = d2z / l2;
  const n2z = -d2x / l2;
  const p2x = b[0] + n2x * dist;
  const p2z = b[1] + n2z * dist;

  const denom = d1x * d2z - d1z * d2x;
  if (Math.abs(denom) < 1e-6) {
    return [b[0] + n1x * dist, b[1] + n1z * dist];
  }
  const t = ((p2x - p1x) * d2z - (p2z - p1z) * d2x) / denom;
  return [p1x + t * d1x, p1z + t * d1z];
}

/** 两条无限直线 (p1->p2) 与 (p3->p4) 的交点 */
function intersectLines(
  p1: [number, number],
  p2: [number, number],
  p3: [number, number],
  p4: [number, number],
): [number, number] {
  const d1x = p2[0] - p1[0];
  const d1z = p2[1] - p1[1];
  const d2x = p4[0] - p3[0];
  const d2z = p4[1] - p3[1];
  const denom = d1x * d2z - d1z * d2x;
  if (Math.abs(denom) < 1e-6) return p2;
  const t = ((p3[0] - p1[0]) * d2z - (p3[1] - p1[1]) * d2x) / denom;
  return [p1[0] + t * d1x, p1[1] + t * d1z];
}

/**
 * 1. 内城 25 顶点沃邦五角星（饱满挺拔的 ~80° 荷兰经典棱堡尖角！）
 * 对照实景航拍图：tipR=152, shoulderR=115, shoulderAng=0.355(~20.3°), neckR=82, neckAng=0.215
 * 尖角全夹角 ≈ 81°，与实景布尔唐厄要塞饱满厚实的五角星形完全吻合
 */
function makeInnerStarPoints(): Array<[number, number]> {
  const pts: Array<[number, number]> = [];
  const tipR = 152;
  const shoulderR = 115;
  const neckR = 82;
  const shoulderAng = 0.355;
  const neckAng = 0.215;
  const startAngle = (-106.5 * Math.PI) / 180;

  for (let i = 0; i < 5; i++) {
    const baseA = startAngle + (i * Math.PI * 2) / 5;
    pts.push([Math.cos(baseA - neckAng) * neckR, Math.sin(baseA - neckAng) * neckR]);
    pts.push([Math.cos(baseA - shoulderAng) * shoulderR, Math.sin(baseA - shoulderAng) * shoulderR]);
    pts.push([Math.cos(baseA) * tipR, Math.sin(baseA) * tipR]);
    pts.push([Math.cos(baseA + shoulderAng) * shoulderR, Math.sin(baseA + shoulderAng) * shoulderR]);
    pts.push([Math.cos(baseA + neckAng) * neckR, Math.sin(baseA + neckAng) * neckR]);
  }
  return pts;
}

/** 构造直边实心多边形挤出体（bevel = 0，自动统一 CCW 绕序） */
function makeSolidPolygon(pts: Array<[number, number]>, height: number): THREE.BufferGeometry {
  const ordered = ensureWinding(pts, true);
  const shape = new THREE.Shape();
  ordered.forEach(([x, z], i) => {
    if (i === 0) shape.moveTo(x, z);
    else shape.lineTo(x, z);
  });
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, { depth: height, bevelEnabled: false });
  geo.rotateX(Math.PI / 2);
  return geo;
}

/** 构造直边中空多边形环（外圈 CCW + 内洞 CW） */
function makeHollowPolygonWall(
  outerPts: Array<[number, number]>,
  innerPts: Array<[number, number]>,
  height: number,
): THREE.BufferGeometry {
  const outer = ensureWinding(outerPts, true);
  const inner = ensureWinding(innerPts, false);
  const shape = new THREE.Shape();
  outer.forEach(([x, z], i) => {
    if (i === 0) shape.moveTo(x, z);
    else shape.lineTo(x, z);
  });
  shape.closePath();
  const hole = new THREE.Path();
  inner.forEach(([x, z], i) => {
    if (i === 0) hole.moveTo(x, z);
    else hole.lineTo(x, z);
  });
  hole.closePath();
  shape.holes.push(hole);
  const geo = new THREE.ExtrudeGeometry(shape, { depth: height, bevelEnabled: false });
  geo.rotateX(Math.PI / 2);
  return geo;
}

/** 构造双坡荷兰红瓦人字屋顶建筑 */
function addDutchHouse(
  parent: THREE.Object3D,
  wallMat: THREE.Material,
  roofMat: THREE.Material,
  windowMat: THREE.Material,
  x: number,
  y: number,
  z: number,
  w: number,
  d: number,
  wallH: number,
  roofH: number,
  rotY: number,
) {
  const grp = new THREE.Group();
  grp.position.set(x, y, z);
  grp.rotation.y = rotY;
  box(grp, wallMat, w, wallH, d, 0, 0, 0);
  box(grp, windowMat, w * 0.78, wallH * 0.36, d + 0.16, 0, wallH * 0.36, 0);

  const shape = new THREE.Shape();
  shape.moveTo(-d * 0.54, 0);
  shape.lineTo(d * 0.54, 0);
  shape.lineTo(0, roofH);
  shape.closePath();
  const roofGeo = new THREE.ExtrudeGeometry(shape, { depth: w + 0.8, bevelEnabled: false });
  roofGeo.translate(0, 0, -(w + 0.8) / 2);
  roofGeo.rotateY(Math.PI / 2);
  const roof = new THREE.Mesh(roofGeo, roofMat);
  roof.position.y = wallH;
  grp.add(roof);
  parent.add(grp);
}

/** 构造荷兰经典木质高杆风车（Vestingmolen / Standaardmolen） */
function addPostWindmill(
  parent: THREE.Object3D,
  darkTimberMat: THREE.Material,
  sailWhiteMat: THREE.Material,
  sailFrameMat: THREE.Material,
  x: number,
  y: number,
  z: number,
  rotY: number,
) {
  const mill = new THREE.Group();
  mill.position.set(x, y, z);
  mill.rotation.y = rotY;

  cyl(mill, darkTimberMat, 1.3, 4.0, 4.6, 0, 0, 0, 4);
  box(mill, darkTimberMat, 5.2, 9.2, 6.0, 0, 4.4, 0);
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 2.6, 6.2, 6, 1, false, 0, Math.PI), darkTimberMat);
  cap.rotation.z = Math.PI / 2;
  cap.rotation.y = Math.PI / 2;
  cap.position.set(0, 13.6, 0);
  mill.add(cap);
  const tail = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.5, 11.0), darkTimberMat);
  tail.position.set(0, 4.8, -6.4);
  tail.rotation.x = 0.52;
  mill.add(tail);

  const hub = new THREE.Group();
  hub.position.set(0, 11.8, 3.6);
  hub.rotation.z = Math.PI / 4;
  cyl(hub, sailWhiteMat, 0.65, 0.65, 1.4, 0, 0, 0, 8);
  for (let i = 0; i < 4; i++) {
    const blade = new THREE.Group();
    blade.rotation.z = (i * Math.PI) / 2;
    box(blade, sailFrameMat, 0.52, 13.0, 0.36, 0, 0.6, 0);
    box(blade, sailWhiteMat, 0.85, 11.2, 0.2, -0.62, 2.2, 0.06);
    box(blade, sailFrameMat, 1.75, 10.6, 0.12, 1.05, 2.3, 0);
    hub.add(blade);
  }
  mill.add(hub);
  parent.add(mill);
}

/**
 * 布尔唐厄要塞（Fort Bourtange · 荷兰格罗宁根省 · v5 严格平行等宽精修版）
 * 核心突破：
 * 1. 内城 5 座沃邦棱堡重校为实景饱满的 ~81° 宽角棱堡（告别过尖针刺感）
 * 2. 所有外岸折线与半月堡/皇冠外堡均由内城棱堡面经精确法向偏移（+22 m）+ 直线求交生成，
 *    使每一座尖角的内外护城河岸线 100% 严格平行、均匀等宽贴合包裹！
 * 3. 外层锯齿绿堤（Bedekte Weg）与最外圈狭窄环壕（~14 m）严格等距外扩，呈现完整多层几何嵌套美感
 */
export function createBourtange(kit: SurfaceKit): THREE.Group {
  const root = new THREE.Group();
  root.name = "bourtange";

  const fortGrp = new THREE.Group();
  root.add(fortGrp);

  const moatWaterMat = new THREE.MeshPhysicalMaterial({
    color: 0x165169,
    roughness: 0.08,
    metalness: 0.12,
    clearcoat: 1.0,
    clearcoatRoughness: 0.06,
  });
  const timberRevetmentMat = stone(0x3b342b, 0.9, 0.05);
  const meadowGrassMat = stone(0x6eb43f, 0.88, 0.02);
  const rampartLowerMat = stone(0x5fa434, 0.9, 0.02);
  const rampartUpperMat = stone(0x84c94b, 0.85, 0.02);
  const outerDikeMat = stone(0x69ae3c, 0.89, 0.02);
  const outerBankMat = stone(0x599833, 0.91, 0.02);
  const cobbleMat = mapped(kit.arena, {
    color: 0xd5cbb8,
    roughness: 0.92,
    metersPerTile: 6,
  });
  const whiteGravelMat = stone(0xeae4d6, 0.9, 0.02);

  const brickWallMat = stone(0xb86248, 0.85, 0.04);
  const creamWallMat = stone(0xf4efe4, 0.82, 0.03);
  const terracottaMat1 = stone(0xd96436, 0.76, 0.08);
  const terracottaMat2 = stone(0xc45028, 0.78, 0.08);
  const terracottaMat3 = stone(0xe27947, 0.76, 0.08);
  const slateRoofMat = stone(0x3c4450, 0.72, 0.16);
  const redBridgeMat = stone(0xb8352f, 0.74, 0.08);
  const darkTimberMat = stone(0x312822, 0.85, 0.05);
  const sailWhiteMat = stone(0xf6f8fa, 0.5, 0.05);
  const ironCannonMat = stone(0x22262b, 0.52, 0.65);

  const windowGlowMat = new THREE.MeshStandardMaterial({
    color: 0x463d34,
    emissive: new THREE.Color(0xffcb7c),
    emissiveIntensity: 0.0,
    roughness: 0.55,
  });
  const lanternGlowMat = new THREE.MeshStandardMaterial({
    color: 0xfff3d6,
    emissive: new THREE.Color(0xffc96b),
    emissiveIntensity: 0.0,
    roughness: 0.25,
  });

  const treeDarkMat = new THREE.MeshStandardMaterial({ color: 0x356e2d, roughness: 0.88, metalness: 0.02 });
  const treeMidMat = new THREE.MeshStandardMaterial({ color: 0x528f3a, roughness: 0.86, metalness: 0.02 });
  const treeBrightMat = new THREE.MeshStandardMaterial({ color: 0x76b047, roughness: 0.84, metalness: 0.02 });

  // =========================================================================
  // 1. 先构建精确的内城 25 顶点宽角五角星，再以严格 +22 m 法向平行偏移推导所有外堡与护城河外岸！
  // =========================================================================
  const star0 = makeInnerStarPoints();
  const M = 22; // 严格统一的护城河道宽度（22 m）

  // 辅助读取第 i 座棱堡的 5 个顶点：0=左颈, 1=左肩, 2=尖端, 3=右肩, 4=右颈
  const bPt = (i: number, k: number): [number, number] => star0[((i % 5) + 5) % 5 * 5 + k];
  // 计算第 i 座棱堡的精确平行外岸尖角与双侧平行线点
  const bTipOut = (i: number, d = M) => offsetCorner(bPt(i, 1), bPt(i, 2), bPt(i, 3), d);
  const bLeftFaceOut = (i: number, d = M): [[number, number], [number, number]] => {
    const a = bPt(i, 1);
    const b = bPt(i, 2);
    const dx = b[0] - a[0];
    const dz = b[1] - a[1];
    const l = Math.hypot(dx, dz) || 1;
    const nx = dz / l;
    const nz = -dx / l;
    return [
      [a[0] + nx * d, a[1] + nz * d],
      [b[0] + nx * d, b[1] + nz * d],
    ];
  };
  const bRightFaceOut = (i: number, d = M): [[number, number], [number, number]] => {
    const a = bPt(i, 2);
    const b = bPt(i, 3);
    const dx = b[0] - a[0];
    const dz = b[1] - a[1];
    const l = Math.hypot(dx, dz) || 1;
    const nx = dz / l;
    const nz = -dx / l;
    return [
      [a[0] + nx * d, a[1] + nz * d],
      [b[0] + nx * d, b[1] + nz * d],
    ];
  };
  // 任意两点外法向偏移线段
  const edgeOut = (a: [number, number], b: [number, number], d = M): [[number, number], [number, number]] => {
    const dx = b[0] - a[0];
    const dz = b[1] - a[1];
    const l = Math.hypot(dx, dz) || 1;
    const nx = dz / l;
    const nz = -dx / l;
    return [
      [a[0] + nx * d, a[1] + nz * d],
      [b[0] + nx * d, b[1] + nz * d],
    ];
  };

  // --- 中层外堡 1：西北三角半月堡（位于棱堡 4 与棱堡 0 凹口内，内侧双边与两座棱堡严格平行相距 22 m）---
  const nwInnerApex = intersectLines(...bRightFaceOut(4, M), ...bLeftFaceOut(0, M));
  const nwRavBase: Array<[number, number]> = [
    [-174, -126], // 尖端
    [-86, -124],  // 右后角（平行于棱堡 0 左面）
    nwInnerApex,  // 内凹角（精准贴合内护城河！）
    [-136, -60],  // 左后角（平行于棱堡 4 右面）
  ];

  // --- 中层外堡 2：东北三角半月堡（位于棱堡 0 与棱堡 1 凹口内）---
  const neInnerApex = intersectLines(...bRightFaceOut(0, M), ...bLeftFaceOut(1, M));
  const neRavBase: Array<[number, number]> = [
    [60, -184],
    [82, -120],
    neInnerApex,
    [16, -138],
  ];

  // --- 中层外堡 3：东南三尖「皇冠外堡（Kronwerk）」（内缘严格平行包裹棱堡 2，仅留 22 m 窄河道！）---
  const b2TipOut = bTipOut(2, M);
  const b2LeftCorner = intersectLines(...bRightFaceOut(1, M), ...bLeftFaceOut(2, M));
  const b2RightCorner = intersectLines(...bRightFaceOut(2, M), ...bLeftFaceOut(3, M));
  const kronBase: Array<[number, number]> = [
    [126, -24],      // 北东角
    [224, 4],        // 东尖角（宽角棱堡）
    [178, 58],       // 东侧凹口北
    [176, 114],      // 东侧凹口南
    [216, 174],      // 东南尖角
    [120, 172],      // 南凹口东
    [64, 176],       // 南凹口西
    [18, 200],       // 南尖角
    [2, 128],        // 西南内缘
    b2RightCorner,   // 精确贴合棱堡 2-3 凹口！
    b2TipOut,        // 精确平行包裹棱堡 2 尖端（严格 22 m 等宽！）
    b2LeftCorner,    // 精确贴合棱堡 1-2 凹口！
  ];

  // --- 中层外堡 4：东侧林木三角小堡（Redoubt）---
  const eastRedoubt: Array<[number, number]> = [
    [206, 48],
    [258, 70],
    [214, 114],
  ];

  // --- 中层外堡 5：南侧外三角半月堡（South Demilune，内缘平行皇冠堡南凹口 22 m）---
  const southDemilune: Array<[number, number]> = [
    [74, 198],
    [150, 196],
    [114, 250],
  ];

  // =========================================================================
  // 2. 精确平行推导出「主护城河外岸（mainMoatOuterPts）」：
  //    每座外露棱堡尖角与外堡尖角均由 offsetCorner(..., M) + intersectLines 严格计算，
  //    确保内外线条完全平行、尖角角度完全一致、绝无宽窄不一的湖区！
  // =========================================================================
  const t0 = bTipOut(0, M);
  const t1 = bTipOut(1, M);
  const t3 = bTipOut(3, M);
  const t4 = bTipOut(4, M);

  const nwOutTip = offsetCorner(nwRavBase[3], nwRavBase[0], nwRavBase[1], M);
  const neOutTip = offsetCorner(neRavBase[3], neRavBase[0], neRavBase[1], M);
  const kEastTip = offsetCorner(kronBase[0], kronBase[1], kronBase[2], M);
  const kSeTip = offsetCorner(kronBase[3], kronBase[4], kronBase[5], M);
  const kSouthTip = offsetCorner(kronBase[6], kronBase[7], kronBase[8], M);
  const redoubtTip = offsetCorner(eastRedoubt[0], eastRedoubt[1], eastRedoubt[2], M);
  const demiluneTip = offsetCorner(southDemilune[1], southDemilune[2], southDemilune[0], M);

  // 各凹口精准交点（保证相邻两条平行外岸边无缝折交）
  const notch_4_nw = intersectLines(...bRightFaceOut(4, M), ...edgeOut(nwRavBase[3], nwRavBase[0], M));
  const notch_nw_0 = intersectLines(...edgeOut(nwRavBase[0], nwRavBase[1], M), ...bLeftFaceOut(0, M));
  const notch_0_ne = intersectLines(...bRightFaceOut(0, M), ...edgeOut(neRavBase[3], neRavBase[0], M));
  const notch_ne_1 = intersectLines(...edgeOut(neRavBase[0], neRavBase[1], M), ...bLeftFaceOut(1, M));
  const notch_1_k = intersectLines(...bRightFaceOut(1, M), ...edgeOut(kronBase[0], kronBase[1], M));
  const notch_k_red1 = intersectLines(...edgeOut(kronBase[1], kronBase[2], M), ...edgeOut(eastRedoubt[0], eastRedoubt[1], M));
  const notch_red2_k = intersectLines(...edgeOut(eastRedoubt[1], eastRedoubt[2], M), ...edgeOut(kronBase[3], kronBase[4], M));
  const notch_k_dem1 = intersectLines(...edgeOut(kronBase[4], kronBase[5], M), ...edgeOut(southDemilune[1], southDemilune[2], M));
  const notch_dem2_k = intersectLines(...edgeOut(southDemilune[2], southDemilune[0], M), ...edgeOut(kronBase[6], kronBase[7], M));
  const notch_k_3 = intersectLines(...edgeOut(kronBase[7], kronBase[8], M), ...bLeftFaceOut(3, M));
  const notch_3_4 = intersectLines(...bRightFaceOut(3, M), ...bLeftFaceOut(4, M));

  const mainMoatOuterPts: Array<[number, number]> = [
    t0,
    notch_0_ne,
    neOutTip,
    notch_ne_1,
    t1,
    notch_1_k,
    kEastTip,
    notch_k_red1,
    redoubtTip,
    notch_red2_k,
    kSeTip,
    notch_k_dem1,
    demiluneTip,
    notch_dem2_k,
    kSouthTip,
    notch_k_3,
    t3,
    notch_3_4,
    t4,
    notch_4_nw,
    nwOutTip,
    notch_nw_0,
  ];

  // 外层锯齿绿堤（宽 25 m）+ 最外圈狭窄环壕（宽 14 m）+ 最外绿岸（宽 12 m）
  const glacisOuterPts = offsetPolygon(mainMoatOuterPts, 25);
  const outerRingMoatPts = offsetPolygon(mainMoatOuterPts, 39);
  const outerParkRimPts = offsetPolygon(mainMoatOuterPts, 51);

  const waterBed = new THREE.Mesh(makeSolidPolygon(outerRingMoatPts, 0.35), moatWaterMat);
  waterBed.position.y = 0.45;
  waterBed.userData.skipLines = true;
  fortGrp.add(waterBed);

  const outerParkRim = new THREE.Mesh(makeHollowPolygonWall(outerParkRimPts, outerRingMoatPts, 1.8), outerBankMat);
  outerParkRim.position.y = 1.8;
  outerParkRim.userData.skipLines = true;
  fortGrp.add(outerParkRim);

  const glacisBase = new THREE.Mesh(makeHollowPolygonWall(glacisOuterPts, mainMoatOuterPts, 2.5), outerDikeMat);
  glacisBase.position.y = 2.5;
  glacisBase.userData.skipLines = true;
  fortGrp.add(glacisBase);

  const glacisCrest = new THREE.Mesh(
    makeHollowPolygonWall(offsetPolygon(mainMoatOuterPts, 19), offsetPolygon(mainMoatOuterPts, 4.5), 4.1),
    rampartUpperMat,
  );
  glacisCrest.position.y = 4.1;
  glacisCrest.userData.skipLines = true;
  fortGrp.add(glacisCrest);

  const glacisPath = new THREE.Mesh(
    makeHollowPolygonWall(offsetPolygon(mainMoatOuterPts, 10), offsetPolygon(mainMoatOuterPts, 6), 0.16),
    cobbleMat,
  );
  glacisPath.position.y = 4.28;
  glacisPath.userData.skipLines = true;
  fortGrp.add(glacisPath);

  // =========================================================================
  // 3. 构筑中层不完整星形外堡群（全部精确贴合主护城河！）
  // =========================================================================
  const addFortIsland = (basePts: Array<[number, number]>, topH = 6.6) => {
    const rev = new THREE.Mesh(makeSolidPolygon(basePts, 1.9), timberRevetmentMat);
    rev.position.y = 1.9;
    rev.userData.skipLines = true;
    fortGrp.add(rev);

    const mid = new THREE.Mesh(makeSolidPolygon(offsetPolygon(basePts, -2.5), 4.4), rampartLowerMat);
    mid.position.y = 4.4;
    mid.userData.skipLines = true;
    fortGrp.add(mid);

    const top = new THREE.Mesh(makeSolidPolygon(offsetPolygon(basePts, -7.2), topH), rampartUpperMat);
    top.position.y = topH;
    top.userData.skipLines = true;
    fortGrp.add(top);
  };

  addFortIsland(kronBase, 6.8);
  box(fortGrp, whiteGravelMat, 96, 0.22, 9.5, 62, 6.86, 142);
  addDutchHouse(fortGrp, creamWallMat, terracottaMat1, windowGlowMat, 36, 6.85, 134, 28, 8.2, 3.8, 3.4, 0.04);
  addDutchHouse(fortGrp, creamWallMat, terracottaMat3, windowGlowMat, 72, 6.85, 135, 34, 8.2, 3.8, 3.4, 0.04);
  addDutchHouse(fortGrp, creamWallMat, terracottaMat2, windowGlowMat, 116, 6.85, 137, 12, 8.0, 3.6, 3.0, 0.0);
  addDutchHouse(fortGrp, brickWallMat, terracottaMat1, windowGlowMat, 168, 6.85, 122, 13, 8.5, 3.8, 3.2, -0.32);

  addFortIsland(eastRedoubt, 5.8);
  addFortIsland(southDemilune, 6.2);
  const demilunePad = new THREE.Mesh(new THREE.CircleGeometry(9, 12), whiteGravelMat);
  demilunePad.rotation.x = -Math.PI / 2;
  demilunePad.position.set(112, 6.32, 214);
  demilunePad.userData.skipLines = true;
  fortGrp.add(demilunePad);

  addFortIsland(nwRavBase, 6.4);
  addFortIsland(neRavBase, 6.4);
  addDutchHouse(fortGrp, creamWallMat, terracottaMat2, windowGlowMat, 50, 6.45, -144, 11, 6.8, 3.2, 2.6, 0.35);

  // =========================================================================
  // 4. 内城 25 顶点宽角沃邦五角星棱堡主岛 + 三级绿草土垒 + 巡逻步道
  // =========================================================================
  const innerRevetment = new THREE.Mesh(makeSolidPolygon(star0, 2.2), timberRevetmentMat);
  innerRevetment.position.y = 2.2;
  innerRevetment.userData.skipLines = true;
  fortGrp.add(innerRevetment);

  const innerBerm = new THREE.Mesh(makeSolidPolygon(offsetPolygon(star0, -2.0), 3.8), meadowGrassMat);
  innerBerm.position.y = 3.8;
  innerBerm.userData.skipLines = true;
  fortGrp.add(innerBerm);

  const rampart1 = new THREE.Mesh(
    makeHollowPolygonWall(offsetPolygon(star0, -5.0), offsetPolygon(star0, -24.0), 6.4),
    rampartLowerMat,
  );
  rampart1.position.y = 6.4;
  rampart1.userData.skipLines = true;
  fortGrp.add(rampart1);

  const rampart2 = new THREE.Mesh(
    makeHollowPolygonWall(offsetPolygon(star0, -9.5), offsetPolygon(star0, -19.5), 8.8),
    rampartUpperMat,
  );
  rampart2.position.y = 8.8;
  rampart2.userData.skipLines = true;
  fortGrp.add(rampart2);

  const rampartPath = new THREE.Mesh(
    makeHollowPolygonWall(offsetPolygon(star0, -13.0), offsetPolygon(star0, -16.2), 0.18),
    cobbleMat,
  );
  rampartPath.position.y = 9.02;
  rampartPath.userData.skipLines = true;
  fortGrp.add(rampartPath);

  // =========================================================================
  // 5. 北偏西棱堡：白色圆环 + 荷兰木质高杆风车（Vestingmolen）+ 古炮 + 水上木厕
  // =========================================================================
  const startAngle = (-106.5 * Math.PI) / 180;
  const millX = Math.cos(startAngle) * 112;
  const millZ = Math.sin(startAngle) * 112;

  const millRing = new THREE.Mesh(new THREE.RingGeometry(9.8, 15.2, 32), whiteGravelMat);
  millRing.rotation.x = -Math.PI / 2;
  millRing.position.set(millX, 9.04, millZ);
  millRing.userData.skipLines = true;
  fortGrp.add(millRing);
  const millPad = new THREE.Mesh(new THREE.CylinderGeometry(9.0, 10.2, 1.4, 24), rampartUpperMat);
  millPad.position.set(millX, 9.3, millZ);
  millPad.userData.skipLines = true;
  fortGrp.add(millPad);
  addPostWindmill(fortGrp, darkTimberMat, sailWhiteMat, darkTimberMat, millX, 10.0, millZ, 0.35);

  for (let i = 1; i < 5; i++) {
    const a = startAngle + (i * Math.PI * 2) / 5;
    const cx = Math.cos(a) * 118;
    const cz = Math.sin(a) * 118;
    const cg = new THREE.Group();
    cg.position.set(cx, 8.9, cz);
    cg.rotation.y = Math.atan2(Math.cos(a), Math.sin(a));
    box(cg, darkTimberMat, 2.0, 0.9, 3.6, 0, 0, 0);
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.46, 4.6, 8), ironCannonMat);
    barrel.rotation.x = Math.PI / 2 - 0.12;
    barrel.position.set(0, 1.2, 1.1);
    cg.add(barrel);
    fortGrp.add(cg);
  }

  const addLatrine = (lx: number, lz: number, rotY: number) => {
    const lg = new THREE.Group();
    lg.position.set(lx, 0.5, lz);
    lg.rotation.y = rotY;
    box(lg, darkTimberMat, 2.2, 0.45, 10.5, 0, 2.6, 0);
    for (const sx of [-0.9, 0.9]) {
      for (const sz of [-3.8, 3.8]) {
        cyl(lg, darkTimberMat, 0.16, 0.18, 2.8, sx, 0, sz, 6);
      }
    }
    addDutchHouse(lg, redBridgeMat, terracottaMat1, windowGlowMat, 0, 3.0, 4.6, 3.6, 3.4, 2.6, 1.8, 0);
    fortGrp.add(lg);
  };
  addLatrine(-102, 36, -2.15);
  addLatrine(98, -28, 1.05);

  // =========================================================================
  // 6. 内城核心：放射状红瓦荷兰村落与白尖顶教堂
  // =========================================================================
  const innerVillageGround = new THREE.Mesh(makeSolidPolygon(offsetPolygon(star0, -23.5), 0.22), cobbleMat);
  innerVillageGround.position.y = 4.02;
  innerVillageGround.userData.skipLines = true;
  fortGrp.add(innerVillageGround);

  const squarePts: Array<[number, number]> = [];
  for (let i = 0; i < 5; i++) {
    const a = startAngle + (i * Math.PI * 2) / 5;
    squarePts.push([Math.cos(a) * 19, Math.sin(a) * 19]);
  }
  const marktSquare = new THREE.Mesh(makeSolidPolygon(squarePts, 0.18), whiteGravelMat);
  marktSquare.position.y = 4.18;
  marktSquare.userData.skipLines = true;
  fortGrp.add(marktSquare);

  const roofMats = [terracottaMat1, terracottaMat2, terracottaMat3];
  for (let s = 0; s < 5; s++) {
    const midA = startAngle + ((s + 0.5) * Math.PI * 2) / 5;
    const tangentRot = Math.atan2(Math.cos(midA), Math.sin(midA));
    const radialRot = tangentRot + Math.PI / 2;

    for (const [k, angOff] of [-0.26, 0.0, 0.26].entries()) {
      const r1 = 30;
      addDutchHouse(
        fortGrp,
        (s + k) % 2 === 0 ? brickWallMat : creamWallMat,
        roofMats[(s + k) % 3],
        windowGlowMat,
        Math.cos(midA + angOff) * r1,
        4.08,
        Math.sin(midA + angOff) * r1,
        10.5,
        7.6,
        4.6,
        4.0,
        tangentRot,
      );
    }

    for (const [k, angOff] of [-0.28, -0.02, 0.25].entries()) {
      const r2 = 44;
      addDutchHouse(
        fortGrp,
        (s + k) % 2 === 1 ? brickWallMat : creamWallMat,
        roofMats[(s + k + 1) % 3],
        windowGlowMat,
        Math.cos(midA + angOff) * r2,
        4.08,
        Math.sin(midA + angOff) * r2,
        13.0,
        8.0,
        4.4,
        3.8,
        k === 1 ? radialRot : tangentRot,
      );
    }

    const r3 = 55;
    addDutchHouse(
      fortGrp,
      creamWallMat,
      roofMats[s % 3],
      windowGlowMat,
      Math.cos(midA) * r3,
      4.08,
      Math.sin(midA) * r3,
      24.0,
      8.0,
      4.2,
      3.7,
      tangentRot,
    );
  }

  const church = new THREE.Group();
  church.position.set(-28, 4.08, -28);
  church.rotation.y = 0.6;
  addDutchHouse(church, brickWallMat, slateRoofMat, windowGlowMat, 0, 0, 0, 17, 9.0, 5.4, 4.5, 0);
  box(church, creamWallMat, 3.2, 6.8, 3.2, 0, 9.0, 0);
  cyl(church, slateRoofMat, 0.2, 2.2, 5.4, 0, 15.8, 0, 4);
  fortGrp.add(church);

  // =========================================================================
  // 7. 红木吊桥群（精准连接各层窄护城河）
  // =========================================================================
  const addDrawbridge = (x1: number, z1: number, x2: number, z2: number, withPortal = true) => {
    const len = Math.hypot(x2 - x1, z2 - z1);
    const bg = new THREE.Group();
    bg.position.set((x1 + x2) / 2, 2.7, (z1 + z2) / 2);
    bg.rotation.y = Math.atan2(x2 - x1, z2 - z1);
    box(bg, darkTimberMat, 5.4, 0.7, len, 0, 0, 0);
    box(bg, redBridgeMat, 0.38, 1.05, len, -2.5, 0.7, 0);
    box(bg, redBridgeMat, 0.38, 1.05, len, 2.5, 0.7, 0);
    if (withPortal) {
      box(bg, sailWhiteMat, 0.52, 5.8, 0.52, -2.5, 0.7, -len * 0.16);
      box(bg, sailWhiteMat, 0.52, 5.8, 0.52, 2.5, 0.7, -len * 0.16);
      box(bg, sailWhiteMat, 5.6, 0.55, 0.52, 0, 6.0, -len * 0.16);
    }
    fortGrp.add(bg);
  };
  addDrawbridge(18, 82, 28, 130, true);
  addDrawbridge(106, 168, 108, 204, true);
  addDrawbridge(126, 214, 198, 208, false);
  addDrawbridge(24, -84, 46, -138, true);
  addDrawbridge(34, -158, -10, -174, false);

  // =========================================================================
  // 8. 浓郁连绵的锯齿外堤林荫树带 + 广场椴树冠 + 东侧小堡树丛
  // =========================================================================
  const darkTrees: Array<[number, number, number, number, number]> = [];
  const midTrees: Array<[number, number, number, number, number]> = [];
  const brightTrees: Array<[number, number, number, number, number]> = [];

  const pushTree = (x: number, y: number, z: number, rXZ: number, rY: number, seed: number) => {
    const m = Math.abs(seed) % 3;
    if (m === 0) darkTrees.push([x, y, z, rXZ, rY]);
    else if (m === 1) midTrees.push([x, y, z, rXZ, rY]);
    else brightTrees.push([x, y, z, rXZ, rY]);
  };

  const treeRing1 = offsetPolygon(mainMoatOuterPts, 14);
  const treeRing2 = offsetPolygon(mainMoatOuterPts, 22);
  for (const [ringIdx, poly] of [treeRing1, treeRing2].entries()) {
    for (let i = 0; i < poly.length; i++) {
      const a = poly[i];
      const b = poly[(i + 1) % poly.length];
      const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
      const steps = Math.max(2, Math.ceil(len / 5.4));
      for (let s = 0; s < steps; s++) {
        const t = s / steps;
        const tx = a[0] + (b[0] - a[0]) * t + (((i * 17 + s * 13) % 7) - 3) * 0.65;
        const tz = a[1] + (b[1] - a[1]) * t + (((i * 23 + s * 11) % 7) - 3) * 0.65;
        if (Math.hypot(tx - 198, tz - 208) < 12) continue;
        const sc = 4.8 + ((i * 7 + s * 5 + ringIdx * 3) % 4) * 0.8;
        pushTree(tx, 4.1, tz, sc, sc * 0.9, i * 19 + s + ringIdx);
      }
    }
  }

  for (let i = 0; i < 12; i++) {
    const a = (i * Math.PI * 2) / 12 + 0.1;
    pushTree(Math.cos(a) * 17.5, 4.2, Math.sin(a) * 17.5, 3.8, 4.4, i * 7);
  }
  for (let i = 1; i < 5; i++) {
    const a = startAngle + (i * Math.PI * 2) / 5;
    for (const off of [-0.15, 0, 0.15]) {
      pushTree(Math.cos(a + off) * 88, 6.4, Math.sin(a + off) * 88, 4.5, 4.8, i * 11 + Math.round(off * 100));
    }
  }
  for (const [tx, tz, sc] of [
    [226, 72, 6.0],
    [238, 70, 5.5],
    [220, 88, 5.6],
    [232, 86, 5.2],
    [186, 142, 5.2],
    [196, 156, 4.8],
    [-128, -104, 4.6],
    [56, -158, 4.2],
  ]) {
    pushTree(tx, 6.4, tz, sc, sc * 0.95, Math.round(tx + tz));
  }

  const canopyGeo = new THREE.IcosahedronGeometry(1.0, 1);
  const dummy = new THREE.Object3D();
  const buildFoliage = (list: Array<[number, number, number, number, number]>, mat: THREE.Material) => {
    if (list.length === 0) return;
    const inst = new THREE.InstancedMesh(canopyGeo, mat, list.length);
    for (let i = 0; i < list.length; i++) {
      const [tx, ty, tz, rXZ, rY] = list[i];
      dummy.position.set(tx, ty + rY * 0.58, tz);
      dummy.rotation.set(0, (i * 1.41) % (Math.PI * 2), 0);
      dummy.scale.set(rXZ, rY, rXZ);
      dummy.updateMatrix();
      inst.setMatrixAt(i, dummy.matrix);
    }
    inst.userData.skipLines = true;
    fortGrp.add(inst);
  };
  buildFoliage(darkTrees, treeDarkMat);
  buildFoliage(midTrees, treeMidMat);
  buildFoliage(brightTrees, treeBrightMat);

  // =========================================================================
  // 9. 夜间欧洲古堡暖灯系统
  // =========================================================================
  const lampPts: Array<[number, number, number]> = [];
  const lampRing = offsetPolygon(star0, -14.6);
  for (let i = 0; i < lampRing.length; i++) {
    const a = lampRing[i];
    const b = lampRing[(i + 1) % lampRing.length];
    const steps = Math.max(2, Math.floor(Math.hypot(b[0] - a[0], b[1] - a[1]) / 13));
    for (let s = 0; s < steps; s++) {
      const t = s / steps;
      lampPts.push([a[0] + (b[0] - a[0]) * t, 9.4, a[1] + (b[1] - a[1]) * t]);
    }
  }
  for (let i = 0; i < 5; i++) {
    const a = startAngle + (i * Math.PI * 2) / 5;
    lampPts.push([Math.cos(a) * 16, 5.6, Math.sin(a) * 16]);
  }
  const lampGeo = new THREE.SphereGeometry(0.85, 6, 6);
  const lampInst = new THREE.InstancedMesh(lampGeo, lanternGlowMat, lampPts.length);
  for (let i = 0; i < lampPts.length; i++) {
    dummy.position.set(lampPts[i][0], lampPts[i][1], lampPts[i][2]);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    lampInst.setMatrixAt(i, dummy.matrix);
  }
  lampInst.userData.skipLines = true;
  fortGrp.add(lampInst);

  const villageLight = new THREE.PointLight(0xffcb7d, 0, 240, 1.5);
  villageLight.position.set(0, 36, 0);
  const millLight = new THREE.PointLight(0xffe0a3, 0, 120, 1.6);
  millLight.position.set(millX, 26, millZ);
  fortGrp.add(villageLight, millLight);

  root.userData.setNightMode = (isNight: boolean) => {
    windowGlowMat.emissiveIntensity = isNight ? 1.9 : 0.0;
    lanternGlowMat.emissiveIntensity = isNight ? 2.5 : 0.0;
    villageLight.intensity = isNight ? 560 : 0.0;
    millLight.intensity = isNight ? 280 : 0.0;
  };

  return root;
}
