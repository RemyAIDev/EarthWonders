import * as THREE from "three";
import { type SurfaceKit } from "../surfaces";
import { box, cyl, column, gableRoofGeo } from "./_shared";

/**
 * 程序化生成佩特拉纳巴泰玫瑰红砂岩层理贴图（丰富地质沉积条带 + 垂直风化裂隙）
 */
function makeRoseSandstoneTexture(): THREE.CanvasTexture {
  const w = 512;
  const h = 512;
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const g = c.getContext("2d")!;

  // 温暖玫瑰赭红基调
  const base = g.createLinearGradient(0, 0, 0, h);
  base.addColorStop(0.0, "#bf7056");
  base.addColorStop(0.32, "#d18266");
  base.addColorStop(0.66, "#b8644c");
  base.addColorStop(1.0, "#944d39");
  g.fillStyle = base;
  g.fillRect(0, 0, w, h);

  // 有机波浪状沙漠砂岩沉积层理（玫瑰粉、浅米黄、深红褐交替）
  const bandColors = [
    "rgba(236, 178, 146, 0.36)",
    "rgba(142, 68, 50, 0.34)",
    "rgba(222, 148, 116, 0.30)",
    "rgba(116, 52, 38, 0.30)",
    "rgba(244, 200, 170, 0.26)",
  ];
  for (let b = 0; b < 40; b++) {
    const y0 = (b / 40) * h;
    const bh = 6 + (b % 5) * 4;
    g.fillStyle = bandColors[b % bandColors.length];
    g.beginPath();
    g.moveTo(0, y0);
    for (let x = 0; x <= w; x += 32) {
      const wave = Math.sin(x * 0.018 + b * 1.1) * 5 + Math.cos(x * 0.042 - b * 0.7) * 2.5;
      g.lineTo(x, y0 + wave);
    }
    g.lineTo(w, y0 + bh);
    g.lineTo(0, y0 + bh);
    g.closePath();
    g.fill();
  }

  // 垂直水蚀与风化暗影岩隙
  for (let v = 0; v < 28; v++) {
    const x = (v * 53) % w;
    const vw = 2 + (v % 4);
    g.fillStyle = "rgba(62, 24, 16, 0.20)";
    g.fillRect(x, 0, vw, h);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * 纳巴泰宝库中央圆亭（Tholos）标志性的内凹曲线圆锥屋顶（Ogee Conical Roof）
 */
function makeTholosRoofGeo(radius: number, height: number, segments = 24): THREE.LatheGeometry {
  const pts = [
    [radius * 1.04, 0.0],
    [radius * 0.96, height * 0.12],
    [radius * 0.72, height * 0.34],
    [radius * 0.46, height * 0.60],
    [radius * 0.24, height * 0.84],
    [radius * 0.10, height * 0.98],
    [0.0, height],
  ].map(([r, y]) => new THREE.Vector2(r, y));
  return new THREE.LatheGeometry(pts, segments);
}

/**
 * 上层翼楼的真正“断山花（Broken Pediment）”向内倾斜三角半山花几何体
 * dir = -1 为左翼（右高左低或左高右低：佩特拉卡兹尼为外侧高、向中央圆亭内侧斜降）
 */
function makeBrokenPedimentGeo(width: number, rise: number, depth: number, sx: number): THREE.ExtrudeGeometry {
  const hw = width / 2;
  const shape = new THREE.Shape();
  if (sx < 0) {
    // 左翼：外侧（-hw）高起，内侧（+hw）低落指向中央圆亭
    shape.moveTo(-hw, 0);
    shape.lineTo(hw, 0);
    shape.lineTo(-hw, rise);
  } else {
    // 右翼：外侧（+hw）高起，内侧（-hw）低落指向中央圆亭
    shape.moveTo(-hw, 0);
    shape.lineTo(hw, 0);
    shape.lineTo(hw, rise);
  }
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false });
  geo.translate(0, 0, -depth / 2);
  return geo;
}

/**
 * 佩特拉古城 · 卡兹尼宝库与蜿蜒蛇道峡谷（Petra · Al-Khazneh & Winding Siq）
 *
 * 坐标系约定：
 * - 宝库正面朝向 -Z（与 modelHeading=-100 / flyHeading=252 及 hotspots.ts 严格对齐），
 *   相机位于 -Z 前庭广场侧面向 +Z 仰望宝库立面，确保默认视角正面无遮挡完整呈现。
 * - 精细复刻下层 6 根凹槽科林斯柱、10 级仪式石阶、深邃门洞与三角门楣、左右浮雕壁龛、
 *   15 组额枋雕饰与 25 枚齿饰檐口、中央大三角山花、上层中央 Tholos 圆柱亭（8 柱 + 曲线锥顶 + 皇家宝瓮）
 *   以及左右对称断山花翼楼与神龛。
 * - 背后与两侧环抱分层玫瑰砂岩有机峭壁，右前方延伸出 S 形蜿蜒蛇道峡谷。
 * - 夜景模式（Petra by Night）：广场与蛇道错落纸袋烛灯 + 暖琥珀岩壁泛光。
 */
export function createPetra(_kit: SurfaceKit): THREE.Group {
  const root = new THREE.Group();

  const rockTex = makeRoseSandstoneTexture();
  const cliffMat = new THREE.MeshStandardMaterial({
    map: rockTex,
    color: 0xd0836a,
    roughness: 0.92,
    metalness: 0.03,
    emissive: 0x000000,
    emissiveIntensity: 0.0,
  });
  const cliffDeepMat = new THREE.MeshStandardMaterial({
    map: rockTex,
    color: 0xa65c47,
    roughness: 0.94,
    metalness: 0.03,
    emissive: 0x000000,
    emissiveIntensity: 0.0,
  });
  // 宝库立面多层次玫瑰砂岩色阶（突出柱列、浮雕、凹槽与阴影的立体雕刻感）
  const facadeMainMat = new THREE.MeshStandardMaterial({
    map: rockTex,
    color: 0xe39c82,
    roughness: 0.84,
    metalness: 0.04,
    emissive: 0x000000,
    emissiveIntensity: 0.0,
  });
  const facadeLightMat = new THREE.MeshStandardMaterial({
    map: rockTex,
    color: 0xf4bda6, // 高光精雕构件：柱身、柱头、额枋、山花、圆亭、宝瓮
    roughness: 0.78,
    metalness: 0.05,
    emissive: 0x000000,
    emissiveIntensity: 0.0,
  });
  const facadeBandMat = new THREE.MeshStandardMaterial({
    map: rockTex,
    color: 0xc26e55, // 柱身竖槽、额枋浮雕块、线脚阴影带
    roughness: 0.88,
    metalness: 0.03,
    emissive: 0x000000,
    emissiveIntensity: 0.0,
  });
  const sandFloorMat = new THREE.MeshStandardMaterial({
    map: rockTex,
    color: 0xd8a888,
    roughness: 0.95,
    metalness: 0.01,
    emissive: 0x000000,
    emissiveIntensity: 0.0,
  });
  const darkChamberMat = new THREE.MeshStandardMaterial({
    color: 0x26110b,
    roughness: 0.96,
    metalness: 0.02,
  });

  // 辅助函数：生成带有机起伏岩面的雕凿岩块（保留 CanvasTexture UV）
  const addSculptedCrag = (
    w: number,
    h: number,
    d: number,
    x: number,
    y: number,
    z: number,
    rotY = 0,
    mat: THREE.Material = cliffMat,
    seed = 1,
  ) => {
    const geo = new THREE.BoxGeometry(w, h, d, 5, 6, 4);
    const pos = geo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < pos.count; i++) {
      const vx = pos.getX(i);
      const vy = pos.getY(i);
      const vz = pos.getZ(i);
      const heightFactor = Math.max(0, (vy + h / 2) / h);
      const n1 = Math.sin(vx * 0.24 + vy * 0.19 + seed * 2.1) * 1.35;
      const n2 = Math.cos(vz * 0.27 - vy * 0.15 + seed * 3.7) * 1.15;
      pos.setX(i, vx + n1 * (0.35 + 0.65 * heightFactor));
      pos.setZ(i, vz + n2 * (0.35 + 0.65 * heightFactor));
      if (heightFactor > 0.72) {
        const taper = 1 - (heightFactor - 0.72) * 0.55;
        pos.setX(i, pos.getX(i) * taper);
        pos.setZ(i, pos.getZ(i) * taper);
      }
    }
    geo.computeVertexNormals();
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(x, y + h / 2, z);
    mesh.rotation.y = rotY;
    mesh.userData.skipLines = true;
    mesh.userData.keepUv = true;
    root.add(mesh);
    return mesh;
  };

  // =========================================================================
  // 1. 峡谷砂石地面与前庭广场（向 -Z 方向展开，承接正面视线）
  // =========================================================================
  const floor = new THREE.Mesh(new THREE.CylinderGeometry(54, 62, 1.4, 28), sandFloorMat);
  floor.position.set(0, 0.2, -12);
  floor.userData.skipLines = true;
  floor.userData.keepUv = true;
  root.add(floor);

  // =========================================================================
  // 2. 宝库背后与两侧的玫瑰砂岩绝壁（位于 +Z 后方及左右翼，绝不遮挡 -Z 正面）
  // =========================================================================
  addSculptedCrag(54, 58, 20, 0, 0.5, 13, 0, cliffMat, 11);
  // 顶部自然岩峰层次
  addSculptedCrag(34, 14, 14, -4, 51, 16, 0.12, cliffDeepMat, 14);
  addSculptedCrag(26, 12, 12, 14, 49, 14, -0.18, cliffMat, 17);
  // 左侧内凹岩壁翼（柔和退让，留出开阔采光与视角）
  addSculptedCrag(18, 52, 22, -24, 0.5, 2, -0.28, cliffDeepMat, 22);
  addSculptedCrag(15, 42, 16, -32, 0.5, -11, -0.48, cliffMat, 25);
  // 右侧内凹岩壁翼（衔接蜿蜒蛇道峡谷出口）
  addSculptedCrag(18, 52, 20, 24, 0.5, 3, 0.24, cliffDeepMat, 33);

  // =========================================================================
  // 3. S 形蜿蜒蛇道峡谷（向 -Z 右前方优雅延伸，形成峡谷入口感且不挡正面）
  // =========================================================================
  const siqOuterWall: Array<[number, number, number, number, number]> = [
    [33, -10, 14, 38, 0.45],
    [38, -22, 13, 34, 0.78],
    [34, -35, 14, 32, 0.25],
    [26, -46, 13, 28, -0.35],
  ];
  siqOuterWall.forEach(([x, z, w, h, ry], idx) => {
    addSculptedCrag(w, h, 14, x, 0.5, z, ry, idx % 2 === 0 ? cliffMat : cliffDeepMat, 40 + idx);
  });

  const siqInnerRidge: Array<[number, number, number, number, number]> = [
    [18, -30, 10, 15, 0.72],
    [14, -42, 10, 14, 0.2],
    [8, -52, 11, 12, -0.32],
  ];
  siqInnerRidge.forEach(([x, z, w, h, ry], idx) => {
    addSculptedCrag(w, h, 11, x, 0.5, z, ry, cliffDeepMat, 60 + idx);
  });

  // =========================================================================
  // 4. 卡兹尼宝库神殿立面（Al-Khazneh，真实比例：高 39.5m × 宽 25.3m，面朝 -Z）
  // =========================================================================
  const F = new THREE.Group();
  F.position.set(0, 0.9, 0);

  // 4.1 仪式台基与 10 级宽阔石阶（面朝 -Z）
  box(F, facadeMainMat, 27.6, 2.2, 7.2, 0, 0, -1.0);
  box(F, facadeBandMat, 28.0, 0.32, 7.5, 0, 2.05, -1.1);
  for (let i = 0; i < 10; i++) {
    const stepW = 14.4 - i * 0.35;
    const stepZ = -6.8 + i * 0.28;
    box(F, facadeLightMat, stepW, 0.22, 0.55, 0, i * 0.22, stepZ);
  }
  // 台阶两侧低矮护栏石墩
  for (const sx of [-1, 1]) {
    box(F, facadeMainMat, 1.1, 1.6, 3.0, sx * 7.6, 0, -5.6);
    box(F, facadeLightMat, 1.3, 0.28, 3.2, sx * 7.6, 1.6, -5.6);
  }

  // 4.2 下层背景岩壁、深邃中央门洞与左右浮雕壁龛
  box(F, cliffDeepMat, 26.0, 16.8, 4.8, 0, 2.2, 1.6);
  // 内凹门廊背景墙（比最深岩壁略浅，增加进深层次）
  box(F, facadeMainMat, 24.4, 16.4, 1.6, 0, 2.2, -0.4);

  // 中央神殿大门（层叠门框 + 幽暗内室 + 经典三角门楣）
  box(F, facadeLightMat, 6.8, 10.6, 1.1, 0, 2.2, -1.5);
  box(F, facadeBandMat, 5.6, 9.8, 1.2, 0, 2.2, -1.65);
  box(F, darkChamberMat, 4.4, 8.8, 2.4, 0, 2.2, -1.35);
  // 门楣横向线脚与清晰三角小山花
  box(F, facadeLightMat, 7.6, 0.65, 1.4, 0, 12.8, -1.7);
  const doorPed = new THREE.Mesh(gableRoofGeo(7.8, 1.1, 2.2), facadeLightMat);
  doorPed.position.set(0, 13.45, -1.75);
  F.add(doorPed);
  const doorTympanum = new THREE.Mesh(gableRoofGeo(5.8, 0.45, 1.55), facadeBandMat);
  doorTympanum.position.set(0, 13.6, -2.18);
  F.add(doorTympanum);

  // 下层左右两侧凹入壁龛（卡斯托耳与波吕丢刻斯马神浮雕位）
  for (const sx of [-1, 1]) {
    const nx = sx * 8.6;
    // 外框壁柱与浅浮雕基座
    box(F, facadeLightMat, 4.0, 7.6, 0.7, nx, 3.4, -1.25);
    box(F, darkChamberMat, 2.9, 6.2, 1.1, nx, 4.0, -1.15);
    // 壁龛内抽象石刻浮雕立像（基座 + 躯干 + 顶部浅拱额）
    box(F, facadeBandMat, 1.8, 0.9, 0.5, nx, 4.0, -1.35);
    cyl(F, facadeMainMat, 0.46, 0.58, 3.4, nx, 4.9, -1.35, 10);
    const figHead = new THREE.Mesh(new THREE.SphereGeometry(0.42, 10, 8), facadeLightMat);
    figHead.position.set(nx, 8.75, -1.35);
    F.add(figHead);
    // 壁龛上方小三角楣饰
    const nichePed = new THREE.Mesh(gableRoofGeo(4.3, 0.75, 1.15), facadeLightMat);
    nichePed.position.set(nx, 11.0, -1.35);
    F.add(nichePed);
  }

  // 4.3 下层 6 根高大凹槽科林斯柱（柱墩 + column 柱身与柱头 + 5 道立体竖槽）
  const colXs = [-11.2, -7.0, -3.5, 3.5, 7.0, 11.2];
  for (const cx of colXs) {
    // 方形双层阿提卡柱墩
    box(F, facadeMainMat, 2.05, 0.85, 2.05, cx, 2.2, -3.6);
    box(F, facadeLightMat, 1.75, 0.45, 1.75, cx, 3.05, -3.6);
    // 经典科林斯柱体（含柱基环、略收分柱身、层叠柱头与顶板）
    column(F, facadeLightMat, 14.8, 0.78, cx, 3.5, -3.6);
    // 5 条正面立体竖向凹槽棱筋，增强侧光与正午明暗刻画
    for (let flute = -2; flute <= 2; flute++) {
      const ang = flute * 0.34;
      const fx = cx + Math.sin(ang) * 0.73;
      const fz = -3.6 - Math.cos(ang) * 0.73;
      box(F, facadeBandMat, 0.08, 11.4, 0.08, fx, 4.7, fz);
    }
    // 科林斯茛苕叶柱头环饰
    cyl(F, facadeBandMat, 1.02, 0.82, 0.75, cx, 16.7, -3.6, 12);
    box(F, facadeLightMat, 2.1, 0.38, 2.1, cx, 18.0, -3.6);
  }

  // 4.4 下层精细额枋、15 组浮雕壁带、25 枚齿饰（Dentils）与突檐
  box(F, facadeLightMat, 26.8, 1.15, 4.4, 0, 18.35, -2.1);
  box(F, facadeMainMat, 26.4, 1.35, 4.2, 0, 19.5, -2.0);
  // 15 组竖向三槽板 / 玫瑰花饰浮雕块
  for (let i = 0; i < 15; i++) {
    const fx = -11.9 + i * 1.7;
    box(F, facadeBandMat, 0.72, 0.95, 0.38, fx, 19.7, -4.18);
    box(F, facadeLightMat, 0.96, 0.22, 0.48, fx, 20.68, -4.22);
  }
  // 25 枚经典希腊化齿饰（Dentils）
  for (let i = 0; i < 25; i++) {
    const dx = -12.6 + i * 1.05;
    box(F, facadeLightMat, 0.44, 0.42, 0.48, dx, 20.92, -4.35);
  }
  // 突出宽檐口
  box(F, facadeLightMat, 27.6, 0.72, 4.9, 0, 21.35, -2.2);
  box(F, facadeBandMat, 27.2, 0.28, 4.6, 0, 22.07, -2.1);

  // 4.5 下层中央古典大三角山花（含凹入山花心、斜檐线脚与山花顶饰）
  const mainPedOuter = new THREE.Mesh(gableRoofGeo(15.2, 1.8, 3.85), facadeLightMat);
  mainPedOuter.position.set(0, 22.1, -3.65);
  F.add(mainPedOuter);
  const mainPedInner = new THREE.Mesh(gableRoofGeo(12.2, 0.6, 2.85), facadeBandMat);
  mainPedInner.position.set(0, 22.35, -4.35);
  F.add(mainPedInner);
  // 山花中央太阳圆盘雕饰
  const sunDisc = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.85, 0.35, 16), facadeLightMat);
  sunDisc.rotation.x = Math.PI / 2;
  sunDisc.position.set(0, 23.6, -4.62);
  F.add(sunDisc);

  // 4.6 上层高台基座（Attic Plinth）
  box(F, facadeMainMat, 26.2, 2.45, 5.2, 0, 22.35, -0.4);
  box(F, facadeLightMat, 26.8, 0.45, 5.5, 0, 24.75, -0.5);

  // 4.7 上层中央标志性圆柱亭（Tholos Rotunda）+ 内凹曲线锥顶 + 皇家大宝瓮（Urn）
  const tholosZ = -2.2;
  // 圆亭核心石鼓
  cyl(F, cliffDeepMat, 3.05, 3.15, 9.8, 0, 25.2, tholosZ, 20);
  // 圆亭正面 3 处浅浮雕女神像装饰（蒂刻-伊西斯）
  for (const ang of [-0.62, 0, 0.62]) {
    const sx = Math.sin(ang) * 3.12;
    const sz = tholosZ - Math.cos(ang) * 3.12;
    box(F, darkChamberMat, 1.15, 4.4, 0.45, sx, 27.0, sz);
    cyl(F, facadeLightMat, 0.28, 0.36, 3.2, sx, 27.3, sz - 0.12, 8);
  }
  // 环绕圆亭前方的 6 根独立纤细科林斯柱 + 后侧 2 根半柱
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const px = Math.cos(a) * 4.05;
    const pz = tholosZ - Math.sin(a) * 3.85;
    column(F, facadeLightMat, 9.6, 0.42, px, 25.2, pz);
  }
  // 圆亭环形额枋与齿饰檐口
  cyl(F, facadeMainMat, 4.45, 4.35, 0.95, 0, 34.8, tholosZ, 24);
  cyl(F, facadeLightMat, 4.78, 4.55, 0.58, 0, 35.75, tholosZ, 24);
  // 标志性纳巴泰内凹曲线锥顶（Ogee Conical Roof）
  const tholosRoof = new THREE.Mesh(makeTholosRoofGeo(4.65, 5.2, 24), facadeLightMat);
  tholosRoof.position.set(0, 36.3, tholosZ);
  F.add(tholosRoof);
  // 顶部皇家大宝瓮（四段式精细雕琢：基座 + 细颈 + 宝瓮腹 + 莲蕾顶饰）
  cyl(F, facadeBandMat, 0.62, 0.92, 1.0, 0, 41.2, tholosZ, 12);
  cyl(F, facadeLightMat, 0.42, 0.58, 0.65, 0, 42.2, tholosZ, 12);
  const urnBody = new THREE.Mesh(new THREE.SphereGeometry(1.12, 14, 12), facadeLightMat);
  urnBody.scale.set(0.88, 1.28, 0.88);
  urnBody.position.set(0, 43.8, tholosZ);
  F.add(urnBody);
  cyl(F, facadeLightMat, 0.18, 0.42, 0.9, 0, 45.0, tholosZ, 10);

  // 4.8 上层左右对称断山花翼楼（Broken Pediment Wings + 凹入神龛 + 小山花）
  for (const sx of [-1, 1]) {
    const wx = sx * 9.5;
    // 翼楼退入墙体
    box(F, facadeMainMat, 7.2, 9.8, 4.4, wx, 25.2, -0.5);
    // 翼楼凹入暗影壁龛 + 胜利女神浮雕 + 三角小神龛楣
    box(F, facadeLightMat, 3.2, 6.2, 0.6, wx, 26.2, -2.65);
    box(F, darkChamberMat, 2.3, 5.0, 0.9, wx, 26.7, -2.55);
    cyl(F, facadeLightMat, 0.34, 0.42, 3.1, wx, 27.1, -2.72, 8);
    const wingAedicula = new THREE.Mesh(gableRoofGeo(3.5, 0.65, 1.15), facadeLightMat);
    wingAedicula.position.set(wx, 32.4, -2.72);
    F.add(wingAedicula);

    // 每侧翼楼 3 根立柱（外侧双柱 + 内侧收边柱）
    column(F, facadeLightMat, 9.6, 0.46, wx + sx * 2.55, 25.2, -3.15);
    column(F, facadeLightMat, 9.6, 0.46, wx - sx * 2.35, 25.2, -3.15);
    column(F, facadeBandMat, 9.6, 0.42, wx + sx * 0.1, 25.2, -3.45);

    // 翼楼额枋与檐口
    box(F, facadeMainMat, 7.6, 1.0, 4.2, wx, 34.8, -1.6);
    box(F, facadeLightMat, 8.1, 0.58, 4.6, wx, 35.8, -1.7);

    // 真正的三角半山花（断山花：外高内低向中央圆亭斜降）
    const brokenPed = new THREE.Mesh(makeBrokenPedimentGeo(7.8, 3.4, 3.6, sx), facadeLightMat);
    brokenPed.position.set(wx, 36.35, -1.85);
    F.add(brokenPed);
    // 断山花外角顶饰（Acroterion）
    cyl(F, facadeLightMat, 0.32, 0.48, 1.1, wx + sx * 3.5, 39.7, -2.8, 10);
  }

  // 保留宝库立面 CanvasTexture UV，不被全局 finishSurfaces 覆盖拉伸
  F.traverse((obj) => {
    if (obj instanceof THREE.Mesh) {
      obj.userData.keepUv = true;
    }
  });
  root.add(F);

  // =========================================================================
  // 5. “佩特拉之夜（Petra by Night）”有机错落纸袋烛灯 + 温暖琥珀岩壁泛光
  // =========================================================================
  const lanternCoords: Array<[number, number, number]> = [];
  let seed = 707;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  // 前庭广场（-Z 侧）自然散布 36 盏纸袋烛灯
  for (let i = 0; i < 36; i++) {
    const angle = (rand() - 0.5) * Math.PI * 0.92;
    const radius = 8.2 + rand() * 17.5;
    const lx = Math.sin(angle) * radius + (rand() - 0.5) * 2.2;
    const lz = -7.2 - Math.cos(angle) * radius * 0.72 + (rand() - 0.5) * 2.0;
    const sc = 0.72 + rand() * 0.58;
    lanternCoords.push([lx, lz, sc]);
  }
  // 蜿蜒蛇道峡谷路径（-Z 右侧）散布 14 盏引路烛灯
  const siqPath: Array<[number, number]> = [
    [16, -17], [19, -20], [22, -23], [24, -27], [23, -31], [21, -35], [19, -39],
    [17, -42], [20, -26], [25, -29], [22, -33], [18, -37], [15, -45], [13, -48],
  ];
  for (const [px, pz] of siqPath) {
    lanternCoords.push([px + (rand() - 0.5) * 1.8, pz + (rand() - 0.5) * 1.8, 0.75 + rand() * 0.45]);
  }

  const bagMat = new THREE.MeshStandardMaterial({
    color: 0xffd7a1,
    emissive: 0xff8c2b,
    emissiveIntensity: 0.0,
    roughness: 0.7,
    transparent: true,
    opacity: 0.92,
  });
  const bagGeo = new THREE.BoxGeometry(0.42, 0.58, 0.34);
  const bagInst = new THREE.InstancedMesh(bagGeo, bagMat, lanternCoords.length);
  bagInst.visible = false;

  const haloMat = new THREE.MeshBasicMaterial({
    color: 0xff9e44,
    transparent: true,
    opacity: 0.34,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const haloGeo = new THREE.SphereGeometry(1.15, 10, 8);
  const haloInst = new THREE.InstancedMesh(haloGeo, haloMat, lanternCoords.length);
  haloInst.visible = false;

  const dummy = new THREE.Object3D();
  lanternCoords.forEach(([lx, lz, sc], idx) => {
    dummy.position.set(lx, 0.92 + 0.28 * sc, lz);
    dummy.rotation.set(0, rand() * Math.PI * 2, 0);
    dummy.scale.set(sc, sc, sc);
    dummy.updateMatrix();
    bagInst.setMatrixAt(idx, dummy.matrix);

    dummy.position.set(lx, 1.15 + 0.32 * sc, lz);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(sc * 1.25, sc * 0.85, sc * 1.25);
    dummy.updateMatrix();
    haloInst.setMatrixAt(idx, dummy.matrix);
  });
  bagInst.instanceMatrix.needsUpdate = true;
  haloInst.instanceMatrix.needsUpdate = true;
  root.add(bagInst, haloInst);

  // 夜间温暖烛火向上泛光（置于 -Z 广场前方打亮整个立面、柱列与圆亭）
  const facadeWarmLight = new THREE.PointLight(0xff9b42, 0, 125, 1.3);
  facadeWarmLight.position.set(0, 14, -14);
  const upperWarmLight = new THREE.PointLight(0xffb566, 0, 100, 1.4);
  upperWarmLight.position.set(0, 33, -18);
  const siqWarmLight = new THREE.PointLight(0xff8e3c, 0, 80, 1.45);
  siqWarmLight.position.set(20, 9, -28);
  root.add(facadeWarmLight, upperWarmLight, siqWarmLight);

  root.userData.setNightMode = (isNight: boolean) => {
    bagInst.visible = isNight;
    haloInst.visible = isNight;
    bagMat.emissiveIntensity = isNight ? 2.2 : 0.0;
    facadeWarmLight.intensity = isNight ? 4.2 : 0.0;
    upperWarmLight.intensity = isNight ? 2.6 : 0.0;
    siqWarmLight.intensity = isNight ? 1.9 : 0.0;

    facadeLightMat.emissive.setHex(isNight ? 0x7c381a : 0x000000);
    facadeLightMat.emissiveIntensity = isNight ? 0.48 : 0.0;
    facadeMainMat.emissive.setHex(isNight ? 0x622a13 : 0x000000);
    facadeMainMat.emissiveIntensity = isNight ? 0.38 : 0.0;
    facadeBandMat.emissive.setHex(isNight ? 0x4b1e0e : 0x000000);
    facadeBandMat.emissiveIntensity = isNight ? 0.30 : 0.0;
    cliffMat.emissive.setHex(isNight ? 0x451e10 : 0x000000);
    cliffMat.emissiveIntensity = isNight ? 0.28 : 0.0;
    cliffDeepMat.emissive.setHex(isNight ? 0x33150b : 0x000000);
    cliffDeepMat.emissiveIntensity = isNight ? 0.24 : 0.0;
    sandFloorMat.emissive.setHex(isNight ? 0x4a2210 : 0x000000);
    sandFloorMat.emissiveIntensity = isNight ? 0.25 : 0.0;
  };

  return root;
}
