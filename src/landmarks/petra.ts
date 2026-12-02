import * as THREE from "three";
import { type SurfaceKit } from "../surfaces";
import { box, cyl } from "./_shared";

/**
 * 程序化生成佩特拉纳巴泰玫瑰红砂岩层理贴图（丰富地质沉积条带 + 垂直风化裂隙，彻底告别平色板）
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
  base.addColorStop(0.0, "#b86b52");
  base.addColorStop(0.3, "#c97a5e");
  base.addColorStop(0.65, "#b35f48");
  base.addColorStop(1.0, "#8f4936");
  g.fillStyle = base;
  g.fillRect(0, 0, w, h);

  // 有机波浪状沙漠砂岩沉积层理（玫瑰粉、浅米黄、深红褐交替）
  const bandColors = [
    "rgba(228, 166, 134, 0.34)",
    "rgba(142, 68, 50, 0.36)",
    "rgba(214, 140, 108, 0.28)",
    "rgba(116, 52, 38, 0.32)",
    "rgba(238, 192, 162, 0.24)",
  ];
  for (let b = 0; b < 38; b++) {
    const y0 = (b / 38) * h;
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
  for (let v = 0; v < 26; v++) {
    const x = ((v * 53) % w);
    const vw = 2 + (v % 4);
    g.fillStyle = "rgba(62, 24, 16, 0.22)";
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
 * 佩特拉古城 · 卡兹尼宝库与蜿蜒蛇道峡谷（Petra · Al-Khazneh & Winding Siq）
 * - 开阔前庭广场让 40m×25m 玫瑰红宝库立面在主视角中无遮挡占据视觉焦点（~50% 画面）
 * - 真正 S 形蜿蜒曲折的蛇道峡谷（非直槽、非平色崖板），全岩面采用分层玫瑰砂岩沉积纹理与有机起伏岩块
 * - 夜景模式（Petra by Night）：暖橙烛火自下而上柔和打亮宝库神柱与玫瑰岩龛（绝不纯黑），
 *   广场与蛇道口自然错落散落纸袋烛灯，告别呆板整齐黄点阵。
 */
export function createPetra(_kit: SurfaceKit): THREE.Group {
  const root = new THREE.Group();

  const rockTex = makeRoseSandstoneTexture();
  const cliffMat = new THREE.MeshStandardMaterial({
    map: rockTex,
    color: 0xd99379,
    roughness: 0.9,
    metalness: 0.03,
    emissive: 0x000000,
    emissiveIntensity: 0.0,
  });
  const cliffDeepMat = new THREE.MeshStandardMaterial({
    map: rockTex,
    color: 0xb56d55,
    roughness: 0.92,
    metalness: 0.03,
    emissive: 0x000000,
    emissiveIntensity: 0.0,
  });
  const facadeMat = new THREE.MeshStandardMaterial({
    map: rockTex,
    color: 0xe6a68d, // 宝库正面雕凿面色泽更温润明亮，突出雕凿层次
    roughness: 0.82,
    metalness: 0.04,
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
    color: 0x24120c,
    roughness: 0.95,
    metalness: 0.02,
  });

  // 辅助函数：生成带有机起伏岩面的雕凿岩块（非平滑盒子）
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
      // 底部保持贴地平稳，上部与侧面有机起伏
      const heightFactor = Math.max(0, (vy + h / 2) / h);
      const n1 = Math.sin(vx * 0.24 + vy * 0.19 + seed * 2.1) * 1.35;
      const n2 = Math.cos(vz * 0.27 - vy * 0.15 + seed * 3.7) * 1.15;
      pos.setX(i, vx + n1 * (0.35 + 0.65 * heightFactor));
      pos.setZ(i, vz + n2 * (0.35 + 0.65 * heightFactor));
      // 顶部自然收窄成自然岩峰脊线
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
    root.add(mesh);
    return mesh;
  };

  // 1. 峡谷砂石地面与前庭广场
  const floor = new THREE.Mesh(new THREE.CylinderGeometry(54, 62, 1.4, 28), sandFloorMat);
  floor.position.set(0, 0.2, 12);
  floor.userData.skipLines = true;
  root.add(floor);

  // 2. 宝库背后的主体玫瑰砂岩绝壁与内凹岩龛（仅在宝库后方与两侧环抱，绝不遮挡正面视线！）
  addSculptedCrag(52, 56, 20, 0, 0.5, -13, 0, cliffMat, 11);
  // 左侧内凹岩壁翼（柔和向后退让，让正面宝库完全敞亮）
  addSculptedCrag(18, 50, 22, -23, 0.5, -2, 0.28, cliffDeepMat, 22);
  addSculptedCrag(15, 42, 16, -31, 0.5, 11, 0.48, cliffMat, 25);
  // 右侧内凹岩壁翼（衔接蜿蜒蛇道峡谷出口）
  addSculptedCrag(18, 51, 20, 23, 0.5, -3, -0.24, cliffDeepMat, 33);

  // 3. 真正 S 形蜿蜒蛇道峡谷（向侧前方优雅弯曲延伸，不挡住相机正视宝库！）
  const siqRightWall: Array<[number, number, number, number, number]> = [
    // [x, z, w, h, rotY] — 右岸外侧岩壁沿 S 曲线蜿蜒
    [32, 10, 14, 38, -0.45],
    [37, 22, 13, 34, -0.78],
    [33, 35, 14, 32, -0.25],
    [25, 46, 13, 28, 0.35],
  ];
  siqRightWall.forEach(([x, z, w, h, ry], idx) => {
    addSculptedCrag(w, h, 14, x, 0.5, z, ry, idx % 2 === 0 ? cliffMat : cliffDeepMat, 40 + idx);
  });

  // 蛇道左岸内弯矮岩脊（低矮蜿蜒，形成 S 形峡谷入口感且绝不遮挡 40m 高的宝库正面！）
  const siqLeftWall: Array<[number, number, number, number, number]> = [
    [16, 29, 10, 16, -0.72],
    [12, 41, 10, 15, -0.2],
    [6, 51, 11, 13, 0.32],
  ];
  siqLeftWall.forEach(([x, z, w, h, ry], idx) => {
    addSculptedCrag(w, h, 11, x, 0.5, z, ry, cliffDeepMat, 60 + idx);
  });

  // 4. 卡兹尼宝库神殿立面（Al-Khazneh，真实比例：高 39.5m × 宽 25.3m，坐落于 z = -2 ~ +2，面朝 +Z）
  const F = new THREE.Group();
  F.position.set(0, 0.9, 0);

  // 台基与仪式石阶
  box(F, facadeMat, 26.5, 2.2, 6.2, 0, 0, 0.5);
  box(F, facadeMat, 10.5, 0.7, 2.6, 0, 0, 4.4);
  box(F, facadeMat, 8.8, 0.7, 1.8, 0, 0.7, 3.8);
  box(F, facadeMat, 7.2, 0.7, 1.2, 0, 1.4, 3.3);

  // 下层背景岩壁与深邃神殿大门
  box(F, cliffDeepMat, 25.0, 16.5, 4.2, 0, 2.2, -1.6);
  // 门框雕饰与幽暗内室门洞
  box(F, facadeMat, 6.6, 10.6, 1.4, 0, 2.2, 0.4);
  box(F, darkChamberMat, 4.4, 8.6, 2.4, 0, 2.2, 0.2);
  // 门楣三角小山花
  const doorPed = new THREE.Mesh(new THREE.ConeGeometry(4.2, 2.1, 3), facadeMat);
  doorPed.rotation.y = Math.PI;
  doorPed.scale.set(1.2, 1, 0.35);
  doorPed.position.set(0, 13.7, 0.8);
  F.add(doorPed);

  // 下层 6 根高大科林斯柱（柱基 + 柱身 + 柱头）
  const colXs = [-10.8, -6.8, -3.4, 3.4, 6.8, 10.8];
  for (const cx of colXs) {
    box(F, facadeMat, 1.85, 1.1, 1.85, cx, 2.2, 2.1);
    cyl(F, facadeMat, 0.62, 0.74, 13.6, cx, 3.3, 2.1, 14);
    cyl(F, facadeMat, 1.08, 0.68, 1.4, cx, 16.9, 2.1, 12);
    box(F, facadeMat, 1.95, 0.45, 1.95, cx, 18.3, 2.1);
  }

  // 下层精雕额枋与檐口 + 中央古典三角山花
  box(F, facadeMat, 26.2, 2.4, 3.6, 0, 18.7, 1.2);
  box(F, cliffDeepMat, 26.8, 0.85, 4.2, 0, 21.1, 1.4);

  const mainPedShape = new THREE.Shape();
  mainPedShape.moveTo(-7.6, 0);
  mainPedShape.lineTo(7.6, 0);
  mainPedShape.lineTo(0, 3.6);
  mainPedShape.closePath();
  const mainPedGeo = new THREE.ExtrudeGeometry(mainPedShape, { depth: 2.2, bevelEnabled: false });
  mainPedGeo.translate(0, 0, -1.1);
  const mainPed = new THREE.Mesh(mainPedGeo, facadeMat);
  mainPed.position.set(0, 21.9, 1.6);
  F.add(mainPed);

  // 上层高台基座
  box(F, facadeMat, 25.6, 2.6, 4.6, 0, 21.9, -0.6);

  // 上层中央标志性圆柱亭（Tholos Rotunda）+ 锥顶 + 纳巴泰宝瓶（Urn）
  cyl(F, cliffDeepMat, 3.2, 3.3, 10.6, 0, 24.5, 0.4, 18);
  for (let i = 0; i < 6; i++) {
    const a = ((i - 2.5) / 5) * Math.PI * 0.92;
    cyl(F, facadeMat, 0.42, 0.48, 10.4, Math.sin(a) * 4.1, 24.5, 0.4 + Math.cos(a) * 4.1, 10);
  }
  cyl(F, facadeMat, 4.5, 4.5, 1.1, 0, 34.9, 0.4, 18);
  const tholosCone = new THREE.Mesh(new THREE.ConeGeometry(4.4, 4.4, 18), facadeMat);
  tholosCone.position.set(0, 38.2, 0.4);
  F.add(tholosCone);
  // 顶部传说藏宝的石雕大宝瓶（Urn）
  const urn = new THREE.Mesh(new THREE.SphereGeometry(1.15, 12, 10), facadeMat);
  urn.scale.set(0.85, 1.45, 0.85);
  urn.position.set(0, 41.2, 0.4);
  F.add(urn);

  // 上层左右对称断山花翼楼（Broken Pediment Wings）
  for (const sx of [-1, 1]) {
    const wx = sx * 9.6;
    box(F, cliffDeepMat, 6.2, 10.6, 3.8, wx, 24.5, -0.6);
    cyl(F, facadeMat, 0.46, 0.54, 10.4, wx - sx * 1.9, 24.5, 1.6, 10);
    cyl(F, facadeMat, 0.46, 0.54, 10.4, wx + sx * 1.9, 24.5, 1.6, 10);
    box(F, facadeMat, 6.8, 1.4, 3.4, wx, 34.9, 0.4);
    // 向内倾斜的断山花斜檐
    const wingRoof = new THREE.Mesh(new THREE.BoxGeometry(6.8, 1.1, 3.4), facadeMat);
    wingRoof.position.set(wx - sx * 0.4, 37.2, 0.5);
    wingRoof.rotation.z = sx * 0.34;
    F.add(wingRoof);
  }

  root.add(F);

  // 5. “佩特拉之夜（Petra by Night）”有机错落纸袋烛灯 + 温暖琥珀岩壁泛光（绝不纯黑、绝不整齐点阵）
  const lanternCoords: Array<[number, number, number]> = [];
  let seed = 707;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  // 前庭广场自然散布 34 盏（错落有致，贴合宝库台阶与半圆赏灯区）
  for (let i = 0; i < 34; i++) {
    const angle = (rand() - 0.5) * Math.PI * 0.92;
    const radius = 7.5 + rand() * 17.5;
    const lx = Math.sin(angle) * radius + (rand() - 0.5) * 2.2;
    const lz = 6.2 + Math.cos(angle) * radius * 0.72 + (rand() - 0.5) * 2.0;
    const sc = 0.72 + rand() * 0.58;
    lanternCoords.push([lx, lz, sc]);
  }
  // 蜿蜒蛇道峡谷路径散布 14 盏引路烛灯
  const siqPath: Array<[number, number]> = [
    [16, 17], [19, 20], [22, 23], [24, 27], [23, 31], [21, 35], [19, 39],
    [17, 42], [20, 26], [25, 29], [22, 33], [18, 37], [15, 45], [13, 48],
  ];
  for (const [px, pz] of siqPath) {
    lanternCoords.push([px + (rand() - 0.5) * 1.8, pz + (rand() - 0.5) * 1.8, 0.75 + rand() * 0.45]);
  }

  // 纸袋灯体（半透明暖琥珀纸袋）+ 柔和暖光光晕球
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

  // 夜间温暖烛火向上泛光（两盏暖橙光温柔照亮宝库立面、岩龛与前庭地面，避免黑洞感）
  const facadeWarmLight = new THREE.PointLight(0xff9b42, 0, 120, 1.35);
  facadeWarmLight.position.set(0, 14, 12);
  const upperWarmLight = new THREE.PointLight(0xffb566, 0, 95, 1.45);
  upperWarmLight.position.set(0, 32, 16);
  const siqWarmLight = new THREE.PointLight(0xff8e3c, 0, 75, 1.5);
  siqWarmLight.position.set(20, 9, 28);
  root.add(facadeWarmLight, upperWarmLight, siqWarmLight);

  root.userData.setNightMode = (isNight: boolean) => {
    bagInst.visible = isNight;
    haloInst.visible = isNight;
    bagMat.emissiveIntensity = isNight ? 2.2 : 0.0;
    facadeWarmLight.intensity = isNight ? 3.8 : 0.0;
    upperWarmLight.intensity = isNight ? 2.2 : 0.0;
    siqWarmLight.intensity = isNight ? 1.8 : 0.0;

    // 夜间保留玫瑰砂岩受烛火漫反射的暖陶红微光（既深沉又清晰可见雕凿细节，绝不纯黑）
    facadeMat.emissive.setHex(isNight ? 0x6b2f16 : 0x000000);
    facadeMat.emissiveIntensity = isNight ? 0.42 : 0.0;
    cliffMat.emissive.setHex(isNight ? 0x451e10 : 0x000000);
    cliffMat.emissiveIntensity = isNight ? 0.28 : 0.0;
    cliffDeepMat.emissive.setHex(isNight ? 0x33150b : 0x000000);
    cliffDeepMat.emissiveIntensity = isNight ? 0.24 : 0.0;
    sandFloorMat.emissive.setHex(isNight ? 0x4a2210 : 0x000000);
    sandFloorMat.emissiveIntensity = isNight ? 0.25 : 0.0;
  };

  return root;
}
