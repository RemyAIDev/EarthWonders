import * as THREE from "three";
import { type SurfaceKit } from "../surfaces";
import { box, column, cyl, onionLathe, pyramidGeo } from "./_shared";

/**
 * 程序化玫瑰红砂岩层理纹理（带约旦佩特拉标志性的波浪状粉红/赭红/赭黄沉积岩带）
 */
function makeRoseSandstoneTexture(): THREE.CanvasTexture {
  const w = 512;
  const h = 512;
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const g = c.getContext("2d")!;

  const palette = ["#c87d65", "#b4624c", "#d69478", "#9e4d3b", "#c57a5f", "#8a3f30"];
  const bands = 18;
  const bandH = h / bands;
  for (let i = 0; i < bands; i++) {
    g.fillStyle = palette[i % palette.length];
    g.fillRect(0, i * bandH, w, bandH + 2);
  }

  // 波浪状天然砂岩沉积层理
  for (let y = 0; y < h; y += 14) {
    g.strokeStyle = y % 28 === 0 ? "rgba(72, 28, 20, 0.28)" : "rgba(255, 214, 190, 0.24)";
    g.lineWidth = 3 + (y % 5);
    g.beginPath();
    for (let x = 0; x <= w; x += 32) {
      const wy = y + Math.sin((x / w) * Math.PI * 4 + y * 0.05) * 6;
      if (x === 0) g.moveTo(x, wy);
      else g.lineTo(x, wy);
    }
    g.stroke();
  }

  // 风蚀颗粒质感
  for (let i = 0; i < 4500; i++) {
    const rx = Math.random() * w;
    const ry = Math.random() * h;
    g.fillStyle = Math.random() > 0.5 ? "rgba(255,230,210,0.08)" : "rgba(50,20,15,0.1)";
    g.fillRect(rx, ry, 2, 2);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
  return tex;
}

/**
 * 构建有机风化雕凿的砂岩绝壁岩块（非生硬积木盒，表面按正弦层理与裂隙扰动）
 */
function createOrganicCliffGeometry(
  width: number,
  height: number,
  depth: number,
  seed: number,
  taperTop = 0.72,
): THREE.BufferGeometry {
  const geo = new THREE.BoxGeometry(width, height, depth, 14, 16, 8);
  const pos = geo.attributes.position as THREE.BufferAttribute;

  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    let z = pos.getZ(i);

    const ny = (y + height / 2) / height; // 0 (bottom) -> 1 (top)
    // 顶部自然风化收分与山脊起伏
    const topFactor = 1 - (1 - taperTop) * Math.pow(ny, 1.4);
    x *= topFactor;
    z *= topFactor;

    const ridge =
      Math.sin(x * 0.14 + seed) * Math.cos(y * 0.11 + seed * 1.7) * 2.4 +
      Math.sin(y * 0.28 + z * 0.12 + seed * 0.7) * 1.1;

    if (ny > 0.85) {
      y += Math.sin(x * 0.18 + seed) * 3.2 + Math.cos(z * 0.2 + seed) * 2.1;
    }

    // 底部贴地不动，避免悬空
    if (ny > 0.05) {
      x += ridge * 0.55;
      z += ridge * 0.75;
    }

    pos.setXYZ(i, x, y + height / 2, z);
  }

  geo.computeVertexNormals();
  return geo;
}

/**
 * 3. 约旦佩特拉古城 · 玫瑰红砂岩宝库 (Al-Khazneh) 与蛇道峡谷 (The Siq)
 * 彻底重塑为嵌于有机层理红砂岩绝壁中的深凹雕凿立面，并支持 "Petra by Night" 烛光夜景。
 */
export function createPetra(_kit: SurfaceKit): THREE.Group {
  const root = new THREE.Group();
  root.name = "PetraTreasury";

  const rockTex = makeRoseSandstoneTexture();

  const cliffMat = new THREE.MeshStandardMaterial({
    map: rockTex,
    color: 0xc26e58,
    roughness: 0.94,
    metalness: 0.02,
  });
  const cliffDeepMat = new THREE.MeshStandardMaterial({
    map: rockTex,
    color: 0x8f4535,
    roughness: 0.96,
    metalness: 0.02,
  });
  const facadeMat = new THREE.MeshStandardMaterial({
    map: rockTex,
    color: 0xe39c82,
    roughness: 0.84,
    metalness: 0.03,
  });
  const facadeHighlightMat = new THREE.MeshStandardMaterial({
    map: rockTex,
    color: 0xf2b9a2,
    roughness: 0.8,
    metalness: 0.04,
  });
  const recessedDarkMat = new THREE.MeshStandardMaterial({
    color: 0x26120e,
    roughness: 0.95,
    metalness: 0.0,
    emissive: new THREE.Color(0x000000),
    emissiveIntensity: 0,
  });
  const canyonFloorMat = new THREE.MeshStandardMaterial({
    color: 0xc9967a,
    roughness: 0.95,
    metalness: 0.01,
  });
  const candleMat = new THREE.MeshStandardMaterial({
    color: 0xd97706,
    roughness: 0.5,
    emissive: new THREE.Color(0x000000),
    emissiveIntensity: 0,
  });

  // =========================================================================
  // 1. 蛇道峡谷 (The Siq) 两侧有机风化红砂岩绝壁与背后高耸母岩山体
  // =========================================================================
  // 宝库背后巨型雕凿绝壁（高 68m，左右环抱形成深凹崖龛）
  const backCliff = new THREE.Mesh(createOrganicCliffGeometry(64, 68, 28, 1.2, 0.78), cliffMat);
  backCliff.position.set(0, 0, 12);
  backCliff.userData.skipLines = true;
  root.add(backCliff);

  // 宝库上方突出的天然岩檐（Overhang rock ledge），强化“从绝壁中掏凿而出”的纵深感
  const topOverhang = new THREE.Mesh(createOrganicCliffGeometry(44, 16, 14, 3.7, 0.82), cliffDeepMat);
  topOverhang.position.set(0, 42.5, 0.5);
  topOverhang.userData.skipLines = true;
  root.add(topOverhang);

  // 左侧（西）蜿蜒蛇道峡谷绝壁群
  const leftWalls: Array<[number, number, number, number, number, number, number]> = [
    [-25, 0, -2, 22, 62, 26, 2.1],
    [-30, 0, -22, 20, 56, 28, 4.3],
    [-22, 0, -44, 18, 52, 26, 6.4],
    [-14, 0, -64, 16, 46, 24, 8.2],
  ];
  for (const [x, y, z, w, h, d, seed] of leftWalls) {
    const m = new THREE.Mesh(createOrganicCliffGeometry(w, h, d, seed, 0.76), seed > 4 ? cliffDeepMat : cliffMat);
    m.position.set(x, y, z);
    m.userData.skipLines = true;
    root.add(m);
  }

  // 右侧（东）蜿蜒蛇道峡谷绝壁群（与左侧交错收窄成真正的蛇道出口）
  const rightWalls: Array<[number, number, number, number, number, number, number]> = [
    [25, 0, -2, 22, 60, 26, 1.9],
    [30, 0, -22, 20, 55, 28, 5.1],
    [22, 0, -44, 18, 50, 26, 7.3],
    [15, 0, -64, 16, 44, 24, 9.5],
  ];
  for (const [x, y, z, w, h, d, seed] of rightWalls) {
    const m = new THREE.Mesh(createOrganicCliffGeometry(w, h, d, seed, 0.76), seed > 4 ? cliffDeepMat : cliffMat);
    m.position.set(x, y, z);
    m.userData.skipLines = true;
    root.add(m);
  }

  // 峡谷谷底砂石地面（沿蛇道自然延伸，不做突兀大圆盘）
  const canyonFloor = new THREE.Mesh(new THREE.BoxGeometry(36, 0.8, 76), canyonFloorMat);
  canyonFloor.position.set(0, -0.35, -34);
  canyonFloor.userData.skipLines = true;
  root.add(canyonFloor);

  // =========================================================================
  // 2. 佩特拉宝库 (Al-Khazneh) 深凹崖壁雕凿立面（高 39.5m × 宽 26m）
  // =========================================================================
  // 深凹岩壁背槽（在崖壁中凿出 5m 深的矩形暗影壁龛，令柱廊和圆亭立体浮出）
  const alcoveBack = box(root, cliffDeepMat, 27.5, 42.5, 3.0, 0, 0, -1.2);
  alcoveBack.userData.skipLines = true;

  // 下层台阶基座（10 级精致雕凿阶梯）
  for (let i = 0; i < 8; i++) {
    box(root, facadeHighlightMat, 25.5 - i * 0.2, 0.28, 4.6 - i * 0.35, 0, i * 0.28, -7.2 + i * 0.12);
  }

  // 下层立面主墙体与 6 根高耸科林斯柱廊
  box(root, facadeMat, 25.8, 17.5, 4.4, 0, 2.2, -3.6);
  for (let i = 0; i < 6; i++) {
    const cx = -10.5 + i * 4.2;
    // 柱础方墩
    box(root, facadeHighlightMat, 1.85, 1.4, 1.85, cx, 2.2, -6.9);
    // 科林斯立柱
    column(root, facadeHighlightMat, 13.8, 0.78, cx, 3.6, -6.9);
  }

  // 下层门廊正中神庙入口（深邃暗影门洞 + 雕花三角门楣）
  box(root, recessedDarkMat, 5.2, 9.6, 2.4, 0, 2.6, -5.8);
  const doorPed = new THREE.Mesh(pyramidGeo(7.6, 2.4), facadeHighlightMat);
  doorPed.position.set(0, 13.4, -6.4);
  doorPed.scale.set(1, 1, 0.18);
  root.add(doorPed);

  // 两侧雕像壁龛
  box(root, recessedDarkMat, 2.6, 6.2, 1.2, -8.4, 4.2, -5.8);
  box(root, recessedDarkMat, 2.6, 6.2, 1.2, 8.4, 4.2, -5.8);

  // 下层厚重檐口与齿饰浮雕带
  box(root, facadeHighlightMat, 26.8, 1.4, 5.8, 0, 17.6, -4.6);
  box(root, facadeMat, 26.2, 1.0, 5.2, 0, 19.0, -4.6);
  for (let i = 0; i < 15; i++) {
    const dx = -11.9 + i * 1.7;
    box(root, cliffDeepMat, 0.55, 0.75, 0.35, dx, 18.1, -7.55);
  }

  // 中央主三角山花（Pediment）
  const mainPed = new THREE.Mesh(pyramidGeo(14.8, 4.2), facadeHighlightMat);
  mainPed.position.set(0, 20.0, -5.6);
  mainPed.scale.set(1, 1, 0.22);
  root.add(mainPed);

  // 上层标志性“断山花双翼亭”（Broken Pediment Wings）
  for (const side of [-1, 1]) {
    const wx = side * 8.9;
    box(root, facadeMat, 7.6, 10.2, 4.4, wx, 20.2, -4.0);
    // 翼亭前双细柱
    column(root, facadeHighlightMat, 9.4, 0.52, wx - 2.6, 20.4, -6.5);
    column(root, facadeHighlightMat, 9.4, 0.52, wx + 2.6, 20.4, -6.5);
    // 翼亭暗影雕像壁龛
    box(root, recessedDarkMat, 2.8, 6.4, 1.2, wx, 21.8, -5.8);
    // 断山花斜檐（向内高耸、向外倾斜的标志性对称半山花）
    const brokenWing = new THREE.Mesh(pyramidGeo(8.2, 3.6), facadeHighlightMat);
    brokenWing.position.set(wx, 30.4, -4.8);
    brokenWing.scale.set(1, 1, 0.22);
    root.add(brokenWing);
  }

  // 上层中央圆柱形圣亭（Tholos Rotunda）与 39.5m 顶冠宝瓮（Urn）
  cyl(root, facadeMat, 3.6, 3.6, 9.4, 0, 20.4, -5.4, 20);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    column(root, facadeHighlightMat, 9.2, 0.42, Math.cos(a) * 3.85, 20.4, -5.4 + Math.sin(a) * 1.6);
  }
  const tholosRoof = new THREE.Mesh(onionLathe(4.3, 6.2, 22), facadeHighlightMat);
  tholosRoof.position.set(0, 29.8, -5.4);
  root.add(tholosRoof);

  // 宝瓮基座与传说藏宝的玫瑰砂岩巨瓮
  cyl(root, facadeHighlightMat, 0.55, 0.88, 2.0, 0, 35.8, -5.4, 10);
  const urn = new THREE.Mesh(new THREE.SphereGeometry(1.15, 14, 12), facadeHighlightMat);
  urn.scale.set(0.95, 1.22, 0.95);
  urn.position.set(0, 38.4, -5.4);
  root.add(urn);

  // =========================================================================
  // 3. Petra by Night 峡谷广场烛光灯阵（InstancedMesh，夜间点亮温暖琥珀光）
  // =========================================================================
  const candleGeo = new THREE.CylinderGeometry(0.18, 0.22, 0.42, 6);
  const candleCoords: Array<[number, number]> = [];
  for (let row = 0; row < 5; row++) {
    for (let col = -4; col <= 4; col++) {
      candleCoords.push([col * 2.6 + (row % 2) * 0.6, -12.5 - row * 3.8]);
    }
  }
  const candles = new THREE.InstancedMesh(candleGeo, candleMat, candleCoords.length);
  const dummy = new THREE.Object3D();
  candleCoords.forEach(([cx, cz], i) => {
    dummy.position.set(cx, 0.25, cz);
    dummy.updateMatrix();
    candles.setMatrixAt(i, dummy.matrix);
  });
  candles.instanceMatrix.needsUpdate = true;
  candles.userData.skipLines = true;
  root.add(candles);

  const nightUplight = new THREE.PointLight(0xffa73b, 0, 75, 1.6);
  nightUplight.position.set(0, 12, -13);
  root.add(nightUplight);

  // 昼夜照明切换（22:30 真正压暗岩壁并点亮“佩特拉之夜”暖琥珀烛光）
  root.userData.hasInspection = true;
  root.userData.setNightMode = (night: boolean) => {
    cliffMat.color.setHex(night ? 0x3b1f1a : 0xc26e58);
    cliffDeepMat.color.setHex(night ? 0x24120f : 0x8f4535);
    facadeMat.color.setHex(night ? 0x6b3c2e : 0xe39c82);
    facadeHighlightMat.color.setHex(night ? 0x8a513e : 0xf2b9a2);
    canyonFloorMat.color.setHex(night ? 0x2b1915 : 0xc9967a);

    recessedDarkMat.emissive.setHex(night ? 0x7c2d12 : 0x000000);
    recessedDarkMat.emissiveIntensity = night ? 0.55 : 0;

    candleMat.color.setHex(night ? 0xfef08a : 0xd97706);
    candleMat.emissive.setHex(night ? 0xf59e0b : 0x000000);
    candleMat.emissiveIntensity = night ? 2.8 : 0;

    nightUplight.intensity = night ? 3.2 : 0;
  };

  return root;
}
