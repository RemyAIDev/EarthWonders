import * as THREE from "three";
import { mapped, type SurfaceKit } from "../surfaces";
import { box, cyl, stone } from "./_shared";

/**
 * 程序化生成五棱郭塔展望台蓝银玻璃幕墙网格贴图（密集深灰窗格 + 晴空冷蓝玻璃）
 */
function makeTowerGlassTextures(): { dayMap: THREE.CanvasTexture; nightMap: THREE.CanvasTexture } {
  const sz = 256;
  const dc = document.createElement("canvas");
  dc.width = sz;
  dc.height = sz;
  const dg = dc.getContext("2d")!;
  const grad = dg.createLinearGradient(0, 0, 0, sz);
  grad.addColorStop(0, "#75a8cc");
  grad.addColorStop(0.5, "#4d82a8");
  grad.addColorStop(1, "#325b78");
  dg.fillStyle = grad;
  dg.fillRect(0, 0, sz, sz);
  dg.strokeStyle = "rgba(24, 34, 46, 0.76)";
  dg.lineWidth = 3;
  for (let x = 0; x <= sz; x += 24) {
    dg.beginPath();
    dg.moveTo(x, 0);
    dg.lineTo(x, sz);
    dg.stroke();
  }
  for (let y = 0; y <= sz; y += 42) {
    dg.beginPath();
    dg.moveTo(0, y);
    dg.lineTo(sz, y);
    dg.stroke();
  }

  const nc = document.createElement("canvas");
  nc.width = sz;
  nc.height = sz;
  const ng = nc.getContext("2d")!;
  ng.fillStyle = "#122030";
  ng.fillRect(0, 0, sz, sz);
  ng.fillStyle = "rgba(255, 228, 175, 0.72)";
  ng.fillRect(0, 44, sz, 78);
  ng.fillStyle = "rgba(210, 232, 255, 0.55)";
  ng.fillRect(0, 140, sz, 66);
  ng.strokeStyle = "#0f172a";
  ng.lineWidth = 4;
  for (let x = 0; x <= sz; x += 24) {
    ng.beginPath();
    ng.moveTo(x, 0);
    ng.lineTo(x, sz);
    ng.stroke();
  }

  const dayMap = new THREE.CanvasTexture(dc);
  dayMap.wrapS = THREE.RepeatWrapping;
  dayMap.wrapT = THREE.ClampToEdgeWrapping;
  dayMap.colorSpace = THREE.SRGBColorSpace;
  const nightMap = new THREE.CanvasTexture(nc);
  nightMap.wrapS = THREE.RepeatWrapping;
  nightMap.wrapT = THREE.ClampToEdgeWrapping;
  nightMap.colorSpace = THREE.SRGBColorSpace;
  return { dayMap, nightMap };
}

/**
 * 局部坐标系约定（fortGrp 内与实景航拍图完全一致）：
 * - -Z = 正上方（12 点钟主棱堡尖端）
 * - +Z = 正下方（6 点钟大手门缺口 + 三角形半月堡水湾）
 * - -X = 左侧（西侧：一之桥来向、兵粮库、11 点钟裏门桥）
 * - +X = 右侧（东侧：开阔大草坪、东北/东南外岸深绿松林带）
 */

/**
 * 1. 25 顶点沃邦式内收棱堡五角星（尖端 -> 宽阔外肩 -> 明显向内折收的颈部侧翼 -> 平直幕墙）
 * 对照实景航拍图：棱堡双肩宽阔挺拔，颈部向内深收，五角星比例饱满锐利
 */
function makeVaubanIslandPoints(scale = 1.0): Array<[number, number]> {
  const pts: Array<[number, number]> = [];
  const tipR = 206 * scale;
  const shoulderR = 148 * scale;
  const neckR = 113 * scale;
  const shoulderAng = 0.285; // ~16.3° 宽肩外展
  const neckAng = 0.212;     // ~12.1° 颈部显著内收

  for (let i = 0; i < 5; i++) {
    const baseA = -Math.PI / 2 + (i * Math.PI * 2) / 5;
    pts.push([Math.cos(baseA - neckAng) * neckR, Math.sin(baseA - neckAng) * neckR]);
    pts.push([Math.cos(baseA - shoulderAng) * shoulderR, Math.sin(baseA - shoulderAng) * shoulderR]);
    pts.push([Math.cos(baseA) * tipR, Math.sin(baseA) * tipR]);
    pts.push([Math.cos(baseA + shoulderAng) * shoulderR, Math.sin(baseA + shoulderAng) * shoulderR]);
    pts.push([Math.cos(baseA + neckAng) * neckR, Math.sin(baseA + neckAng) * neckR]);
  }
  return pts;
}

/**
 * 2. 外护城河等宽星形轮廓（10 边笔直河岸 + 底部 6 点钟直边三角半月堡水湾 + 外尖角微倒角）
 * 严格保持护城河道约 28~32 m 均匀宽度，外岸线条笔直凌厉
 */
function makeMoatContourWithBay(offset: number): Array<[number, number]> {
  const tipR = 246 + offset;
  const notchR = 166 + offset;
  const raw: Array<{ p: [number, number]; round: boolean }> = [];

  for (let i = 0; i < 5; i++) {
    const tipA = -Math.PI / 2 + (i * Math.PI * 2) / 5;
    const notchA = tipA + Math.PI / 5;
    // 5 座外尖角（微圆角处理，还原实景护城河外转角自然弯弧）
    raw.push({ p: [Math.cos(tipA) * tipR, Math.sin(tipA) * tipR], round: true });

    if (i === 2) {
      // 6 点钟底部缺口（notchA = +90°）：护城河直线外扩围合三角形半月堡水湾
      const bayShoulderX = 64 + offset * 0.9;
      const bayShoulderZ = 178 + offset * 0.45;
      raw.push({ p: [bayShoulderX, bayShoulderZ], round: false });
      raw.push({ p: [0, 264 + offset * 1.15], round: true });
      raw.push({ p: [-bayShoulderX, bayShoulderZ], round: false });
    } else {
      raw.push({ p: [Math.cos(notchA) * notchR, Math.sin(notchA) * notchR], round: false });
    }
  }

  // 仅对外尖角施加轻微 11 m 圆角过渡，其余所有长边保持绝对笔直
  const out: Array<[number, number]> = [];
  const fillet = 11;
  for (let i = 0; i < raw.length; i++) {
    const prev = raw[(i - 1 + raw.length) % raw.length].p;
    const curr = raw[i].p;
    const next = raw[(i + 1) % raw.length].p;
    if (!raw[i].round) {
      out.push(curr);
      continue;
    }
    const v1x = prev[0] - curr[0];
    const v1z = prev[1] - curr[1];
    const l1 = Math.hypot(v1x, v1z);
    const v2x = next[0] - curr[0];
    const v2z = next[1] - curr[1];
    const l2 = Math.hypot(v2x, v2z);
    const d = Math.min(fillet, l1 * 0.2, l2 * 0.2);
    const pA: [number, number] = [curr[0] + (v1x / l1) * d, curr[1] + (v1z / l1) * d];
    const pB: [number, number] = [curr[0] + (v2x / l2) * d, curr[1] + (v2z / l2) * d];
    const pM: [number, number] = [
      curr[0] * 0.35 + (pA[0] + pB[0]) * 0.325,
      curr[1] * 0.35 + (pA[1] + pB[1]) * 0.325,
    ];
    out.push(pA, pM, pB);
  }
  return out;
}

/** 构造直边实心多边形挤出体 */
function makeSolidPolygon(pts: Array<[number, number]>, height: number, bevel = 0): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  pts.forEach(([x, z], i) => {
    if (i === 0) shape.moveTo(x, z);
    else shape.lineTo(x, z);
  });
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: height,
    bevelEnabled: bevel > 0,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 1,
  });
  geo.rotateX(Math.PI / 2);
  return geo;
}

/** 构造直边中空多边形环 */
function makeHollowPolygonWall(
  outerPts: Array<[number, number]>,
  innerPts: Array<[number, number]>,
  height: number,
  bevel = 0,
): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  outerPts.forEach(([x, z], i) => {
    if (i === 0) shape.moveTo(x, z);
    else shape.lineTo(x, z);
  });
  shape.closePath();
  const hole = new THREE.Path();
  innerPts.forEach(([x, z], i) => {
    if (i === 0) hole.moveTo(x, z);
    else hole.lineTo(x, z);
  });
  hole.closePath();
  shape.holes.push(hole);
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: height,
    bevelEnabled: bevel > 0,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 1,
  });
  geo.rotateX(Math.PI / 2);
  return geo;
}

/**
 * 构造带缺口的分段式梯形土垒（在 6 点钟大手门与 11 点钟裏门处干脆断开，不挡道路）
 */
function buildOpenRampartStrip(
  outerPts: Array<[number, number]>,
  innerPts: Array<[number, number]>,
  startIdx: number,
  endIdx: number,
  height: number,
  bevel = 0.12,
): THREE.BufferGeometry {
  const n = outerPts.length;
  const poly: Array<[number, number]> = [];
  let idx = startIdx;
  while (true) {
    poly.push(outerPts[idx]);
    if (idx === endIdx) break;
    idx = (idx + 1) % n;
  }
  idx = endIdx;
  while (true) {
    poly.push(innerPts[idx]);
    if (idx === startIdx) break;
    idx = (idx - 1 + n) % n;
  }
  return makeSolidPolygon(poly, height, bevel);
}

/** 构造和风入母屋造（歇山）屋顶 */
function addIrimoyaRoof(
  parent: THREE.Object3D,
  tileMat: THREE.Material,
  ridgeMat: THREE.Material,
  x: number,
  y: number,
  z: number,
  w: number,
  d: number,
  h: number,
) {
  const cone = new THREE.Mesh(new THREE.ConeGeometry(Math.max(w, d) * 0.74, h, 4), tileMat);
  cone.rotation.y = Math.PI / 4;
  cone.scale.set(w / Math.max(w, d), 1, d / Math.max(w, d));
  cone.position.set(x, y + h / 2, z);
  parent.add(cone);
  box(parent, ridgeMat, w * 0.62, 0.55, 0.72, x, y + h - 0.22, z);
  box(parent, ridgeMat, 0.85, 0.85, 0.85, x - w * 0.31, y + h - 0.08, z);
  box(parent, ridgeMat, 0.85, 0.85, 0.85, x + w * 0.31, y + h - 0.08, z);
}

/**
 * 函馆五棱郭（Goryōkaku · 日本北海道函馆）
 * 对照春季航拍实景图 1:1 精细重校布局与比例：
 * 1. 等宽深青色星形护城河（~30 m 均匀河宽、笔直外岸、微圆外尖角）与底部直边三角形半月堡水湾
 * 2. 25 顶点沃邦内收棱堡石垣 + 三级明快橄榄绿梯形土垒堤坝 + 堤顶米色步道 + 大手门/裏门真实缺口与目隠し土垒
 * 3. 连续饱满的环堡染井吉野樱花海（紧贴石垣外平台与西/南外岸）+ 东侧两段浓密深绿松林防风带
 * 4. 紧凑考究的中央「箱馆奉行所」与左侧白墙「兵粮库」、大面积明亮东南草坪与米色砂石广场步径
 * 5. 三座真实桥梁布局（西侧斜入「一之桥」、正中直通「二之桥」、11 点钟「裏门桥」）与南侧 107 m 纤细五棱郭塔
 */
export function createGoryokaku(kit: SurfaceKit): THREE.Group {
  const root = new THREE.Group();
  root.name = "goryokaku";

  // 整体对齐至函馆实景方位（使 +Z 对齐西南半月堡轴线，与默认视角完美契合）
  const fortGrp = new THREE.Group();
  fortGrp.rotation.y = (4 * Math.PI) / 5; // +144°
  root.add(fortGrp);

  const towerTex = makeTowerGlassTextures();

  // 材质：明快真实的春季航拍色调（拒绝过暗发黑草地）
  const moatWaterMat = new THREE.MeshPhysicalMaterial({
    color: 0x164e5f,
    roughness: 0.09,
    metalness: 0.1,
    clearcoat: 1.0,
    clearcoatRoughness: 0.07,
  });
  const stoneWallMat = mapped(kit.colosseum, {
    color: 0x909499,
    roughness: 0.88,
    bumpScale: 0.3,
    metersPerTile: 4.5,
  });
  const outerParkMat = mapped(kit.grass, {
    color: 0x5c7f43,
    roughness: 0.92,
    metersPerTile: 14,
  });
  const innerLawnMat = mapped(kit.grass, {
    color: 0x6ea641,
    roughness: 0.9,
    metersPerTile: 12,
  });
  const seBrightLawnMat = mapped(kit.grass, {
    color: 0x77b046,
    roughness: 0.88,
    metersPerTile: 10,
  });
  const rampartSlopeMat = mapped(kit.grass, {
    color: 0x7d964b,
    roughness: 0.9,
    metersPerTile: 10,
  });
  const rampartUpperMat = mapped(kit.grass, {
    color: 0x8da157,
    roughness: 0.9,
    metersPerTile: 8,
  });
  const gravelMat = mapped(kit.arena, {
    color: 0xcbc0ab,
    roughness: 0.94,
    metersPerTile: 7,
  });

  // 丰富层次的樱花与松林材质（紧密叠合呈饱满林带而非散点）
  const sakuraBaseMat = new THREE.MeshStandardMaterial({ color: 0xedb8cb, roughness: 0.86, metalness: 0.02 });
  const sakuraLightMat = new THREE.MeshStandardMaterial({ color: 0xf7d7e2, roughness: 0.84, metalness: 0.02 });
  const sakuraDeepMat = new THREE.MeshStandardMaterial({ color: 0xdca0b7, roughness: 0.88, metalness: 0.02 });
  const pineDarkMat = new THREE.MeshStandardMaterial({ color: 0x244726, roughness: 0.91, metalness: 0.02 });
  const pineMidMat = new THREE.MeshStandardMaterial({ color: 0x335d31, roughness: 0.9, metalness: 0.02 });

  // 箱馆奉行所与兵粮库材质
  const charredWoodMat = stone(0x282624, 0.88, 0.04);
  const hinokiWoodMat = stone(0x9e7248, 0.82, 0.05);
  const plasterMat = stone(0xf3f0ea, 0.84, 0.02);
  const bugyoTileMat = stone(0x7e6f6a, 0.7, 0.14);
  const ridgeCharcoalMat = stone(0x2c3038, 0.78, 0.16);
  const shojiGlowMat = new THREE.MeshStandardMaterial({
    color: 0xdcc7aa,
    emissive: new THREE.Color(0xffc978),
    emissiveIntensity: 0.0,
    roughness: 0.7,
  });
  const bridgeWoodMat = stone(0xc9bda9, 0.85, 0.04);
  const redRoofMat = stone(0xc83737, 0.72, 0.08);

  // 五棱郭塔实景材质
  const towerWhiteMat = new THREE.MeshPhysicalMaterial({
    color: 0xf5f7fa,
    roughness: 0.28,
    metalness: 0.16,
    clearcoat: 0.42,
  });
  const towerBaseDarkMat = stone(0x4f5661, 0.76, 0.12);
  const towerGlassMat = new THREE.MeshPhysicalMaterial({
    map: towerTex.dayMap,
    emissiveMap: towerTex.nightMap,
    emissive: new THREE.Color(0xffffff),
    emissiveIntensity: 0.0,
    color: 0xffffff,
    roughness: 0.14,
    metalness: 0.28,
    clearcoat: 1.0,
  });

  // =========================================================================
  // 1. 等宽星形护城河 + 笔直石砌外堤 + 公园外缘绿带
  // =========================================================================
  const waterPts = makeMoatContourWithBay(0);
  const bankStonePts = makeMoatContourWithBay(6.5);
  const outerBeltPts = makeMoatContourWithBay(22);

  const outerBelt = new THREE.Mesh(makeHollowPolygonWall(outerBeltPts, bankStonePts, 1.35, 0), outerParkMat);
  outerBelt.position.y = 1.35;
  outerBelt.userData.skipLines = true;
  fortGrp.add(outerBelt);

  const outerBank = new THREE.Mesh(makeHollowPolygonWall(bankStonePts, waterPts, 1.65, 0), stoneWallMat);
  outerBank.position.y = 1.65;
  outerBank.userData.skipLines = true;
  fortGrp.add(outerBank);

  const moatWater = new THREE.Mesh(makeSolidPolygon(waterPts, 0.35, 0), moatWaterMat);
  moatWater.position.y = 0.45;
  moatWater.userData.skipLines = true;
  fortGrp.add(moatWater);

  // =========================================================================
  // 2. 25 顶点沃邦内收棱堡石垣 + 明快郭内草坪 + 梯形星形土垒（含双门真实缺口）
  // =========================================================================
  const islandPts = makeVaubanIslandPoints(1.0);
  const stoneIsland = new THREE.Mesh(makeSolidPolygon(islandPts, 4.5, 0.12), stoneWallMat);
  stoneIsland.position.y = 4.5;
  stoneIsland.userData.skipLines = true;
  fortGrp.add(stoneIsland);

  const parkLawn = new THREE.Mesh(makeSolidPolygon(makeVaubanIslandPoints(0.985), 0.3, 0), innerLawnMat);
  parkLawn.position.y = 4.82;
  parkLawn.userData.skipLines = true;
  fortGrp.add(parkLawn);

  // 梯形星形土垒：在 6 点钟大手门（点 14 -> 15 之间）与 11 点钟裏门（点 24 -> 0 之间）干脆断开
  // 段 A：从索引 0（11 点钟右缘）顺时针绕经 12/2/4 点钟棱堡至索引 14（6 点钟大手门右缘）
  // 段 B：从索引 15（6 点钟大手门左缘）顺时针绕经 7/9 点钟棱堡至索引 24（11 点钟左缘）
  const rOuter1 = makeVaubanIslandPoints(0.90);
  const rInner1 = makeVaubanIslandPoints(0.715);
  const rOuter2 = makeVaubanIslandPoints(0.865);
  const rInner2 = makeVaubanIslandPoints(0.755);
  const rOuter3 = makeVaubanIslandPoints(0.835);
  const rInner3 = makeVaubanIslandPoints(0.785);
  const pathOuter = makeVaubanIslandPoints(0.822);
  const pathInner = makeVaubanIslandPoints(0.798);

  for (const [sIdx, eIdx] of [
    [0, 14],
    [15, 24],
  ] as const) {
    const tier1 = new THREE.Mesh(buildOpenRampartStrip(rOuter1, rInner1, sIdx, eIdx, 2.1, 0), rampartSlopeMat);
    tier1.position.y = 6.9;
    tier1.userData.skipLines = true;
    fortGrp.add(tier1);

    const tier2 = new THREE.Mesh(buildOpenRampartStrip(rOuter2, rInner2, sIdx, eIdx, 3.7, 0), rampartUpperMat);
    tier2.position.y = 8.5;
    tier2.userData.skipLines = true;
    fortGrp.add(tier2);

    const tier3 = new THREE.Mesh(buildOpenRampartStrip(rOuter3, rInner3, sIdx, eIdx, 4.7, 0), rampartUpperMat);
    tier3.position.y = 9.5;
    tier3.userData.skipLines = true;
    fortGrp.add(tier3);

    // 堤顶连续米色步道（航拍图上极清晰的浅色星形折线，严格高于顶面杜绝闪烁）
    const crestPath = new THREE.Mesh(buildOpenRampartStrip(pathOuter, pathInner, sIdx, eIdx, 0.22, 0), gravelMat);
    crestPath.position.y = 9.76;
    crestPath.userData.skipLines = true;
    fortGrp.add(crestPath);
  }

  // 大手门石砌门颊与郭内正门后方标志性「目隠し土垒（遮蔽屏风墙）」
  box(fortGrp, stoneWallMat, 7.5, 4.6, 15, -13, 4.8, 94);
  box(fortGrp, stoneWallMat, 7.5, 4.6, 15, 13, 4.8, 94);
  box(fortGrp, stoneWallMat, 25, 2.2, 7.2, 1, 4.8, 72);
  box(fortGrp, rampartUpperMat, 23, 2.0, 5.4, 1, 7.0, 72);

  // =========================================================================
  // 3. 郭内精细布局：东南开阔大草坪、米色砂石广场与步径、紧凑箱馆奉行所、左侧兵粮库
  // =========================================================================
  // 东南大草坪（航拍图右下角标志性明亮绿地）
  const seLawnPts: Array<[number, number]> = [
    [10, 62],
    [42, 60],
    [60, 32],
    [54, -10],
    [22, -4],
    [12, 30],
  ];
  const seLawn = new THREE.Mesh(makeSolidPolygon(seLawnPts, 0.16, 0), seBrightLawnMat);
  seLawn.position.y = 5.04;
  seLawn.userData.skipLines = true;
  fortGrp.add(seLawn);

  // 主入口笔直砂石轴道 -> 中央奉行所砂石前庭 -> 西北裏门桥轴道 + 环草坪步道
  box(fortGrp, gravelMat, 11.5, 0.2, 40, 0, 5.02, 92);
  const plazaPts: Array<[number, number]> = [
    [-26, 62],
    [12, 62],
    [18, 12],
    [12, -26],
    [-22, -24],
    [-30, 18],
  ];
  const plaza = new THREE.Mesh(makeSolidPolygon(plazaPts, 0.18, 0), gravelMat);
  plaza.position.y = 5.14;
  plaza.userData.skipLines = true;
  fortGrp.add(plaza);

  // 环绕东南大草坪的弧形游步道
  const curvePathPts: Array<[number, number]> = [
    [12, 66],
    [45, 63],
    [64, 34],
    [58, -14],
    [46, -34],
  ];
  for (let i = 0; i < curvePathPts.length - 1; i++) {
    const [x1, z1] = curvePathPts[i];
    const [x2, z2] = curvePathPts[i + 1];
    const len = Math.hypot(x2 - x1, z2 - z1);
    const seg = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.18, len + 2), gravelMat);
    seg.position.set((x1 + x2) / 2, 5.12, (z1 + z2) / 2);
    seg.rotation.y = Math.atan2(x2 - x1, z2 - z1);
    seg.userData.skipLines = true;
    fortGrp.add(seg);
  }

  // 通往 11 点钟裏门桥的笔直西北步道
  const nwAngle = -Math.PI / 2 - Math.PI / 5; // -126°
  const nwPath = new THREE.Mesh(new THREE.BoxGeometry(6.5, 0.18, 108), gravelMat);
  nwPath.position.set(Math.cos(nwAngle) * 62 - 6, 5.12, Math.sin(nwAngle) * 62 - 4);
  nwPath.rotation.y = Math.atan2(Math.cos(nwAngle), Math.sin(nwAngle));
  nwPath.userData.skipLines = true;
  fortGrp.add(nwPath);

  // 紧凑考究的中央「箱馆奉行所」（对照航拍图：比例精巧、略呈斜向坐落于中央砂石庭院北侧）
  const office = new THREE.Group();
  office.position.set(-4, 5.14, -10);
  office.rotation.y = 0.48; // ~27° 斜向布局，贴合实景
  // 主厅（34 × 20 m，炭黑下墙 + 桧木格窗 + 白漆喰上墙 + 褐灰歇山顶）
  box(office, charredWoodMat, 34, 2.2, 20, 0, 0, 0);
  box(office, hinokiWoodMat, 34.2, 1.4, 20.2, 0, 2.2, 0);
  box(office, shojiGlowMat, 30, 1.2, 20.4, 0, 2.3, 0);
  box(office, plasterMat, 34, 1.4, 20, 0, 3.6, 0);
  addIrimoyaRoof(office, bugyoTileMat, ridgeCharcoalMat, 0, 5.0, 0, 39, 25, 6.2);
  // 前玄关与车寄廊檐
  box(office, hinokiWoodMat, 12, 3.4, 7, 0, 0, 12);
  box(office, plasterMat, 11.4, 1.2, 6.4, 0, 3.4, 12);
  addIrimoyaRoof(office, bugyoTileMat, ridgeCharcoalMat, 0, 4.4, 12, 15, 10, 3.8);
  box(office, bugyoTileMat, 14, 0.5, 5.5, 0, 2.8, 16);
  // 中央双层「太鼓橹」
  box(office, charredWoodMat, 7.6, 2.6, 7.6, 0, 9.5, 0);
  box(office, bugyoTileMat, 9.8, 0.6, 9.8, 0, 12.0, 0);
  box(office, plasterMat, 5.8, 2.5, 5.8, 0, 12.6, 0);
  box(office, shojiGlowMat, 4.2, 1.5, 6.0, 0, 13.0, 0);
  box(office, shojiGlowMat, 6.0, 1.5, 4.2, 0, 13.0, 0);
  addIrimoyaRoof(office, bugyoTileMat, ridgeCharcoalMat, 0, 15.0, 0, 9.4, 9.4, 2.6);
  // 东侧配殿
  box(office, charredWoodMat, 15, 2.0, 11, 21, 0, -3);
  box(office, plasterMat, 15, 1.7, 11, 21, 2.0, -3);
  addIrimoyaRoof(office, bugyoTileMat, ridgeCharcoalMat, 21, 3.7, -3, 18, 14, 3.8);
  fortGrp.add(office);

  // 左侧（西侧）细长深色瓦顶「兵粮库 / 附属长屋」（对照航拍图中庭左侧细长深灰屋顶建筑）
  const storehouse = new THREE.Group();
  storehouse.position.set(-46, 5.12, 22);
  storehouse.rotation.y = 0.24;
  box(storehouse, plasterMat, 8.8, 4.4, 36, 0, 0, 0);
  box(storehouse, charredWoodMat, 9.0, 1.2, 36.2, 0, 0, 0);
  addIrimoyaRoof(storehouse, ridgeCharcoalMat, plasterMat, 0, 4.4, 0, 11.4, 39, 3.6);
  fortGrp.add(storehouse);

  // =========================================================================
  // 4. 半月堡（馬出塁）与三座实景桥梁（一之桥、二之桥、11 点钟裏门桥）
  // =========================================================================
  const ravPts: Array<[number, number]> = [
    [-34, 178],
    [34, 178],
    [0, 238],
  ];
  const ravStone = new THREE.Mesh(makeSolidPolygon(ravPts, 4.4, 0.12), stoneWallMat);
  ravStone.position.y = 4.4;
  ravStone.userData.skipLines = true;
  fortGrp.add(ravStone);

  const ravGrassPts: Array<[number, number]> = [
    [-25, 188],
    [25, 188],
    [0, 230],
  ];
  const ravGrass = new THREE.Mesh(makeSolidPolygon(ravGrassPts, 2.6, 0.14), rampartSlopeMat);
  ravGrass.position.y = 7.0;
  ravGrass.userData.skipLines = true;
  fortGrp.add(ravGrass);

  // 半月堡北缘米色广场与右上角小红顶休憩亭（航拍图半月堡右上清晰可见一抹亮红）
  box(fortGrp, gravelMat, 56, 0.2, 11, 0, 4.48, 183);
  box(fortGrp, plasterMat, 7.5, 3.2, 5.5, 21, 4.5, 182);
  addIrimoyaRoof(fortGrp, redRoofMat, ridgeCharcoalMat, 21, 7.7, 182, 9.5, 7.5, 2.4);

  const addBridge = (x1: number, z1: number, x2: number, z2: number, width = 6.8) => {
    const len = Math.hypot(x2 - x1, z2 - z1);
    const bg = new THREE.Group();
    bg.position.set((x1 + x2) / 2, 3.7, (z1 + z2) / 2);
    bg.rotation.y = Math.atan2(x2 - x1, z2 - z1);
    box(bg, bridgeWoodMat, width, 0.85, len, 0, 0, 0);
    box(bg, plasterMat, 0.42, 0.95, len, -width / 2 + 0.3, 0.85, 0);
    box(bg, plasterMat, 0.42, 0.95, len, width / 2 - 0.3, 0.85, 0);
    fortGrp.add(bg);
  };
  // 二之桥：从半月堡正中笔直向北跨河入 6 点钟大手门
  addBridge(0, 179, 0, 110, 7.2);
  // 一之桥：从左侧（西岸）略斜向右上方跨过左支河道，与二之桥在半月堡入口处衔接
  addBridge(-66, 195, -10, 181, 6.8);
  // 裏门桥：11 点钟方向笔直跨越护城河连接西北门
  addBridge(Math.cos(nwAngle) * 110, Math.sin(nwAngle) * 110, Math.cos(nwAngle) * 172, Math.sin(nwAngle) * 172, 5.4);

  // =========================================================================
  // 5. 连续饱满的环堡樱花海 + 东侧深绿松林带 + 中央松柏林（紧密叠合，拒绝孤立圆点！）
  // =========================================================================
  const sakuraBase: Array<[number, number, number, number, number]> = [];
  const sakuraLight: Array<[number, number, number, number, number]> = [];
  const sakuraDeep: Array<[number, number, number, number, number]> = [];
  const pineDark: Array<[number, number, number, number, number]> = [];
  const pineMid: Array<[number, number, number, number, number]> = [];

  const pushSakura = (x: number, y: number, z: number, rXZ: number, rY: number, seed: number) => {
    const mod = Math.abs(seed) % 3;
    if (mod === 0) sakuraBase.push([x, y, z, rXZ, rY]);
    else if (mod === 1) sakuraLight.push([x, y, z, rXZ, rY]);
    else sakuraDeep.push([x, y, z, rXZ, rY]);
  };

  // (a) 沿 25 顶点石垣外平台（护城河水岸与绿土垒之间）紧密叠合的双层连续樱花花海
  const bermPts = makeVaubanIslandPoints(0.955);
  const slopeSakuraPts = makeVaubanIslandPoints(0.915);
  const sampleDenseRibbon = (
    poly: Array<[number, number]>,
    yBase: number,
    spacing: number,
    baseR: number,
    skipGate = true,
  ) => {
    for (let i = 0; i < poly.length; i++) {
      // 避开 6 点钟大手门与 11 点钟裏门桥头
      if (skipGate && (i === 14 || i === 24)) continue;
      const a = poly[i];
      const b = poly[(i + 1) % poly.length];
      const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
      const steps = Math.max(2, Math.ceil(len / spacing));
      for (let s = 0; s <= steps; s++) {
        const t = s / steps;
        const jx = (((i * 19 + s * 11) % 7) - 3) * 0.65;
        const jz = (((i * 23 + s * 13) % 7) - 3) * 0.65;
        const tx = a[0] + (b[0] - a[0]) * t + jx;
        const tz = a[1] + (b[1] - a[1]) * t + jz;
        const sc = baseR * (0.85 + ((i * 7 + s * 5) % 5) * 0.08);
        pushSakura(tx, yBase, tz, sc, sc * 0.68, i * 17 + s);
      }
    }
  };
  sampleDenseRibbon(bermPts, 4.7, 4.4, 5.2, true);
  sampleDenseRibbon(slopeSakuraPts, 6.4, 5.4, 4.4, true);

  // (b) 沿护城河外岸的分区绿化（严格对照航拍图：西/南/西北为茂密樱花带，东北/东南为浓密深绿松林防风带！）
  const outerPlantPts = makeMoatContourWithBay(12);
  const outerPlantPts2 = makeMoatContourWithBay(18.5);
  const sampleOuterBank = (poly: Array<[number, number]>, spacing: number, baseR: number) => {
    for (let i = 0; i < poly.length; i++) {
      const a = poly[i];
      const b = poly[(i + 1) % poly.length];
      const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
      const steps = Math.max(2, Math.ceil(len / spacing));
      for (let s = 0; s < steps; s++) {
        const t = s / steps;
        const tx = a[0] + (b[0] - a[0]) * t;
        const tz = a[1] + (b[1] - a[1]) * t;
        // 避开一之桥西侧桥头与裏门桥北侧桥头
        if (Math.hypot(tx + 66, tz - 195) < 12) continue;
        if (Math.hypot(tx - Math.cos(nwAngle) * 172, tz - Math.sin(nwAngle) * 172) < 10) continue;
        // 东侧（右上 NE 与右下 E/SE）：厚重浓密的深绿松林带
        const isEastPineBelt = tx > 48 && tz > -210 && tz < 150;
        const sc = baseR * (0.88 + ((i * 11 + s * 7) % 5) * 0.08);
        if (isEastPineBelt) {
          if ((i + s) % 2 === 0) pineDark.push([tx, 1.5, tz, sc * 1.18, sc * 1.05]);
          else pineMid.push([tx, 1.5, tz, sc * 1.12, sc * 0.98]);
        } else {
          pushSakura(tx, 1.5, tz, sc * 1.05, sc * 0.72, i * 13 + s);
        }
      }
    }
  };
  sampleOuterBank(outerPlantPts, 5.2, 5.4);
  sampleOuterBank(outerPlantPts2, 6.2, 5.8);

  // (c) 郭内中央松柏林（紧贴奉行所北侧与右侧，与右下开阔大草坪形成鲜明对比）
  const groveCenters: Array<[number, number, number]> = [
    [-6, -42, 24],
    [16, -34, 22],
    [28, -14, 18],
    [12, 8, 16],
    [-22, -46, 15],
    [-26, 26, 12],
  ];
  for (let g = 0; g < groveCenters.length; g++) {
    const [cx, cz, rad] = groveCenters[g];
    for (let dx = -rad; dx <= rad; dx += 6.2) {
      for (let dz = -rad; dz <= rad; dz += 6.2) {
        if (Math.hypot(dx, dz) > rad) continue;
        const tx = cx + dx + (((g * 7 + Math.round(dx)) % 5) - 2) * 0.9;
        const tz = cz + dz + (((g * 11 + Math.round(dz)) % 5) - 2) * 0.9;
        // 避免遮挡奉行所主体与中央前庭
        if (tx > -22 && tx < 16 && tz > -26 && tz < 6) continue;
        const sc = 4.6 + (Math.abs(Math.round(tx + tz)) % 4) * 0.85;
        if ((Math.round(tx) + Math.round(tz)) % 2 === 0) pineDark.push([tx, 4.9, tz, sc, sc * 1.05]);
        else pineMid.push([tx, 4.9, tz, sc * 0.95, sc * 0.95]);
      }
    }
  }

  // 半月堡点缀樱花簇
  pushSakura(-10, 7.0, 206, 5.2, 3.8, 1);
  pushSakura(10, 7.0, 198, 4.6, 3.4, 2);
  pushSakura(0, 7.0, 222, 4.2, 3.2, 3);

  const canopyGeo = new THREE.IcosahedronGeometry(1.0, 1);
  const dummy = new THREE.Object3D();
  const buildFoliage = (list: Array<[number, number, number, number, number]>, mat: THREE.Material) => {
    if (list.length === 0) return;
    const inst = new THREE.InstancedMesh(canopyGeo, mat, list.length);
    for (let i = 0; i < list.length; i++) {
      const [tx, ty, tz, rXZ, rY] = list[i];
      dummy.position.set(tx, ty + rY * 0.55, tz);
      dummy.rotation.set(0, (i * 1.37) % (Math.PI * 2), 0);
      dummy.scale.set(rXZ, rY, rXZ);
      dummy.updateMatrix();
      inst.setMatrixAt(i, dummy.matrix);
    }
    inst.userData.skipLines = true;
    fortGrp.add(inst);
  };
  buildFoliage(sakuraBase, sakuraBaseMat);
  buildFoliage(sakuraLight, sakuraLightMat);
  buildFoliage(sakuraDeep, sakuraDeepMat);
  buildFoliage(pineDark, pineDarkMat);
  buildFoliage(pineMid, pineMidMat);

  // =========================================================================
  // 6. 107 m 纤细修长五棱郭塔（位于西南一之桥入口广场外侧，严格校准真实高宽比）
  // =========================================================================
  const towerGrp = new THREE.Group();
  towerGrp.position.set(-48, 0, 326);
  // 现代白色低层中庭裙楼（32 × 28 × 13.5 m）
  box(towerGrp, towerBaseDarkMat, 32, 3.2, 28, 0, 0, 0);
  box(towerGrp, towerWhiteMat, 30.5, 10.5, 26.5, 0, 3.2, 0);
  box(towerGrp, towerGlassMat, 11, 9.6, 27.0, 8, 3.6, 0);
  // 纤细锐利的正五边形纯白塔身（y = 13.5 ~ 78 m，半径 4.3 m 收分至 3.7 m）
  cyl(towerGrp, towerWhiteMat, 3.7, 4.3, 64.5, 0, 13.5, 0, 5);
  // 五瓣折面白色支撑领（y = 77 ~ 85 m）
  cyl(towerGrp, towerWhiteMat, 10.4, 4.1, 8.0, 0, 77.0, 0, 5);
  // 上宽下窄倒五棱台蓝银玻璃展望台（y = 85 ~ 96.5 m）
  const obsGeo = new THREE.CylinderGeometry(16.2, 10.6, 11.5, 5);
  const obsMesh = new THREE.Mesh(obsGeo, towerGlassMat);
  obsMesh.position.y = 90.75;
  obsMesh.userData.keepUv = true;
  towerGrp.add(obsMesh);
  // 展望台屋顶与 107 m 避雷针尖塔
  cyl(towerGrp, towerWhiteMat, 13.2, 16.4, 2.0, 0, 96.5, 0, 5);
  cyl(towerGrp, towerWhiteMat, 0.28, 1.2, 8.5, 0, 98.5, 0, 8);
  const beaconMat = new THREE.MeshStandardMaterial({
    color: 0xff3b30,
    emissive: new THREE.Color(0xff2d20),
    emissiveIntensity: 0.35,
    roughness: 0.2,
  });
  const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.85, 8, 6), beaconMat);
  beacon.position.set(0, 107.2, 0);
  beacon.userData.skipLines = true;
  towerGrp.add(beacon);
  fortGrp.add(towerGrp);

  // =========================================================================
  // 7. 夜间「五棱星之梦（Goryōsei no Yume）」沿 25 顶点石垣精准勾勒的暖金星形灯链
  // =========================================================================
  const starBulbMat = new THREE.MeshStandardMaterial({
    color: 0xfff7ed,
    emissive: new THREE.Color(0xffd27d),
    emissiveIntensity: 0.0,
    roughness: 0.2,
  });
  const bulbPts: Array<[number, number]> = [];
  const bulbRing = makeVaubanIslandPoints(1.008);
  for (let i = 0; i < bulbRing.length; i++) {
    const a = bulbRing[i];
    const b = bulbRing[(i + 1) % bulbRing.length];
    const segLen = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const steps = Math.max(3, Math.floor(segLen / 9));
    for (let s = 0; s < steps; s++) {
      const t = s / steps;
      bulbPts.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);
    }
  }
  const bulbGeo = new THREE.SphereGeometry(0.95, 6, 6);
  const bulbInst = new THREE.InstancedMesh(bulbGeo, starBulbMat, bulbPts.length);
  for (let i = 0; i < bulbPts.length; i++) {
    dummy.position.set(bulbPts[i][0], 4.95, bulbPts[i][1]);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    bulbInst.setMatrixAt(i, dummy.matrix);
  }
  bulbInst.userData.skipLines = true;
  fortGrp.add(bulbInst);

  // 护城河岸线柔和低位暖黄连续轮廓灯带（与星形灯珠共同勾勒冬季「五棱星之梦」星形光环）
  const moatRibbonMat = new THREE.MeshStandardMaterial({
    color: 0xfef3c7,
    emissive: new THREE.Color(0xffc966),
    emissiveIntensity: 0.0,
    roughness: 0.25,
  });
  const moatEdgePts = makeVaubanIslandPoints(1.012).map(([x, z]) => new THREE.Vector3(x, 4.35, z));
  const moatRibbonGeo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(moatEdgePts, true, "catmullrom", 0.05), 220, 0.38, 5, true);
  const moatRibbon = new THREE.Mesh(moatRibbonGeo, moatRibbonMat);
  moatRibbon.userData.skipLines = true;
  fortGrp.add(moatRibbon);

  const officeLight = new THREE.PointLight(0xffd48f, 0, 150, 1.65);
  officeLight.position.set(-4, 24, 6);
  const towerLight = new THREE.PointLight(0xdbeafe, 0, 155, 1.65);
  towerLight.position.set(-48, 92, 308);
  fortGrp.add(officeLight, towerLight);

  root.userData.setNightMode = (isNight: boolean) => {
    starBulbMat.emissiveIntensity = isNight ? 2.6 : 0.0;
    moatRibbonMat.emissiveIntensity = isNight ? 1.65 : 0.0;
    shojiGlowMat.emissiveIntensity = isNight ? 1.65 : 0.0;
    towerGlassMat.emissiveIntensity = isNight ? 1.25 : 0.0;
    beaconMat.emissiveIntensity = isNight ? 3.5 : 0.35;
    officeLight.intensity = isNight ? 420 : 0.0;
    towerLight.intensity = isNight ? 380 : 0.0;
    stoneWallMat.emissive.setHex(0x000000);
    stoneWallMat.emissiveIntensity = 0.0;
  };

  return root;
}
