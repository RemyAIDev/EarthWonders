import * as THREE from "three";
import { type SurfaceKit } from "../surfaces";
import { box, cyl, stone } from "./_shared";

/**
 * 程序化生成 CN Tower 346m 主观景圆盘与 447m 太空舱的全景玻璃窗格贴图
 */
function makePodWindowTexture(isNight: boolean): THREE.CanvasTexture {
  const w = 512;
  const h = 128;
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const g = c.getContext("2d")!;

  g.fillStyle = isNight ? "#0d1624" : "#4b789f";
  g.fillRect(0, 0, w, h);

  const cols = 32;
  const cw = w / cols;
  for (let i = 0; i < cols; i++) {
    const x = i * cw;
    if (isNight) {
      const lit = (i * 7 + 3) % 5 !== 0;
      g.fillStyle = lit ? (i % 3 === 0 ? "#ffe599" : "#ffd27a") : "#132033";
    } else {
      const grad = g.createLinearGradient(0, 0, 0, h);
      grad.addColorStop(0, "#b8d9f4");
      grad.addColorStop(0.55, "#5486b0");
      grad.addColorStop(1, "#325878");
      g.fillStyle = grad;
    }
    g.fillRect(x + 2, 8, cw - 4, h - 16);
    g.fillStyle = isNight ? "#1c2b40" : "#dce6f0";
    g.fillRect(x, 0, 2, h);
  }
  g.fillStyle = isNight ? "#162233" : "#e5ebf2";
  g.fillRect(0, 0, w, 8);
  g.fillRect(0, h - 8, w, 8);
  g.fillRect(0, h * 0.5 - 3, w, 6);

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.repeat.set(2, 1);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * 构造单翼连续光滑收分的滑模混凝土扶壁（Lofted BufferGeometry，32 层平滑放样，彻底消除锯齿阶梯）
 * 截面为带斜切倒角的外凸翼墙，沿高度 y = 0 -> 342 m 平滑收分
 */
function buildSmoothButtressGeometry(
  yStart: number,
  yEnd: number,
  outreachFn: (t: number) => number,
  halfThickFn: (t: number) => number,
  vSegs = 32,
): THREE.BufferGeometry {
  // 6 顶点闭合截面环（顺时针/逆时针一致）：内根左 -> 外肩左 -> 外鼻左 -> 外鼻右 -> 外肩右 -> 内根右
  const rings: THREE.Vector3[][] = [];
  for (let i = 0; i <= vSegs; i++) {
    const t = i / vSegs;
    const y = yStart + t * (yEnd - yStart);
    const out = outreachFn(t);
    const ht = halfThickFn(t);
    const noseHt = ht * 0.62;
    const shoulderZ = out - ht * 0.55;
    rings.push([
      new THREE.Vector3(-ht, y, 0),
      new THREE.Vector3(-ht, y, shoulderZ),
      new THREE.Vector3(-noseHt, y, out),
      new THREE.Vector3(noseHt, y, out),
      new THREE.Vector3(ht, y, shoulderZ),
      new THREE.Vector3(ht, y, 0),
    ]);
  }

  const pos: number[] = [];
  const idx: number[] = [];
  const ringPts = 6;

  for (let i = 0; i <= vSegs; i++) {
    for (let j = 0; j < ringPts; j++) {
      const p = rings[i][j];
      pos.push(p.x, p.y, p.z);
    }
  }

  for (let i = 0; i < vSegs; i++) {
    for (let j = 0; j < ringPts; j++) {
      const jNext = (j + 1) % ringPts;
      const a = i * ringPts + j;
      const b = i * ringPts + jNext;
      const c = (i + 1) * ringPts + j;
      const d = (i + 1) * ringPts + jNext;
      // 修正为外法线严格朝外绕序（此前顺时针环配 a,c,b 导致法线朝内被背面剔除）
      idx.push(a, b, c, b, d, c);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  return geo;
}

/**
 * 加拿大国家电视塔（CN Tower · 加拿大多伦多）
 * 1:1 真实比例与光滑滑模混凝土重构版（总高 553.3 米）：
 * - 连续平滑放样（Lofted）Y 形三翼收分混凝土主塔身（0–342 m），彻底消除分段锯齿阶梯
 * - 三座外挂透明玻璃观光电梯竖井与轿厢 + 紧贴平滑外脊曲线的夜间垂直 LED 灯带
 * - 346 m 光滑圆润弧面七层主观景圆盘（Main Pod / 360 旋转餐厅 / 白色雷达罩弧底）
 * - 447 m 太空舱（SkyPod）+ 102 m 银白流线型广播发射钢天线与航空红灯
 */
export function createCnTower(_kit: SurfaceKit): THREE.Group {
  const root = new THREE.Group();
  root.name = "cntower";

  const concreteMat = stone(0xcfd4da, 0.72, 0.06);
  const concreteDark = stone(0x9aa3ae, 0.78, 0.08);
  const podWhiteMat = new THREE.MeshStandardMaterial({
    color: 0xf4f7fa,
    roughness: 0.36,
    metalness: 0.12,
  });
  const podWinDayTex = makePodWindowTexture(false);
  const podWinNightTex = makePodWindowTexture(true);
  const glassMat = new THREE.MeshStandardMaterial({
    map: podWinDayTex,
    color: 0xdbeeff,
    roughness: 0.18,
    metalness: 0.35,
    emissive: 0x000000,
    emissiveIntensity: 0.0,
  });
  const shaftGlassMat = new THREE.MeshStandardMaterial({
    color: 0x7cb6de,
    roughness: 0.16,
    metalness: 0.32,
    transparent: true,
    opacity: 0.76,
    emissive: 0x1e40af,
    emissiveIntensity: 0.0,
  });
  const cabMat = new THREE.MeshStandardMaterial({
    color: 0xf8fafc,
    emissive: 0xffe49e,
    emissiveIntensity: 0.0,
    roughness: 0.35,
    metalness: 0.3,
  });
  const antennaMat = new THREE.MeshStandardMaterial({
    color: 0xf3f6fa,
    roughness: 0.30,
    metalness: 0.45,
  });
  const antennaAccentMat = new THREE.MeshStandardMaterial({
    color: 0xcbd5e1,
    roughness: 0.36,
    metalness: 0.50,
  });

  // 1. 贴地底层环形玻璃入口裙房（去除多余巨型灰圆底盘，直接植根 y = 0）
  cyl(root, concreteDark, 24, 27, 6.2, 0, 0, 0, 24);
  const baseGlass = cyl(root, glassMat, 25.2, 26.2, 4.8, 0, 0.6, 0, 28);
  baseGlass.userData.keepUv = true;
  cyl(root, podWhiteMat, 26.5, 25.8, 1.1, 0, 6.2, 0, 28);

  // 2. 核心光滑收分六边形混凝土主筒（0 -> 446 m）
  cyl(root, concreteMat, 6.0, 11.8, 446, 0, 0, 0, 12);

  // 3. 标志性 Y 形三翼连续光滑滑模混凝土扶壁（0 -> 342 m）+ 外挂玻璃电梯竖井 + 贴脊平滑 LED 灯带
  const ledMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    emissive: 0x38bdf8,
    emissiveIntensity: 0.0,
    roughness: 0.25,
    metalness: 0.2,
  });
  const ledWarmMat = new THREE.MeshStandardMaterial({
    color: 0xf1f5f9,
    emissive: 0xc084fc,
    emissiveIntensity: 0.0,
    roughness: 0.25,
    metalness: 0.2,
  });

  // 平滑双曲线收分函数：底部外伸 26.5 m，随高度柔顺连续收拢至 342 m 处的 8.4 m
  const wingOutreach = (t: number) => 8.4 + 18.1 * Math.pow(1 - t, 1.55);
  const wingHalfThick = (t: number) => 3.2 - t * 1.35;
  const smoothWingGeo = buildSmoothButtressGeometry(0, 342, wingOutreach, wingHalfThick, 36);

  // 构造紧贴平滑外脊曲线的上下两段无缝 LED 灯带几何
  const makeSpineLedTube = (tStart: number, tEnd: number, radius: number) => {
    const pts: THREE.Vector3[] = [];
    const steps = 16;
    for (let s = 0; s <= steps; s++) {
      const t = tStart + (s / steps) * (tEnd - tStart);
      const y = t * 342;
      const z = wingOutreach(t) + 0.25;
      pts.push(new THREE.Vector3(0, y, z));
    }
    return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, radius, 6, false);
  };
  const ledLowerGeo = makeSpineLedTube(0.03, 0.52, 0.42);
  const ledUpperGeo = makeSpineLedTube(0.52, 0.985, 0.38);

  const cabHeights = [115, 225, 290];
  for (let i = 0; i < 3; i++) {
    const ang = (i / 3) * Math.PI * 2 + Math.PI / 6;
    const armGroup = new THREE.Group();
    armGroup.rotation.y = ang;

    // 单体连续光滑混凝土翼墙（零阶梯锯齿）
    const wingMesh = new THREE.Mesh(smoothWingGeo, concreteMat);
    wingMesh.userData.skipLines = true;
    armGroup.add(wingMesh);

    // 紧贴三翼外脊曲线的垂直 LED 灯带
    const ledLower = new THREE.Mesh(ledLowerGeo, ledMat);
    ledLower.userData.skipLines = true;
    const ledUpper = new THREE.Mesh(ledUpperGeo, ledWarmMat);
    ledUpper.userData.skipLines = true;
    armGroup.add(ledLower, ledUpper);

    // 外挂玻璃观光电梯竖井（嵌于三翼之间）
    const shaftGroup = new THREE.Group();
    shaftGroup.rotation.y = Math.PI / 3;
    const shaftFrame = box(shaftGroup, concreteDark, 3.4, 336, 2.4, 0, 4, 8.2);
    shaftFrame.userData.skipLines = true;
    const shaftGlass = box(shaftGroup, shaftGlassMat, 2.4, 334, 1.3, 0, 5, 9.4);
    shaftGlass.userData.skipLines = true;
    box(shaftGroup, cabMat, 2.0, 5.2, 1.6, 0, cabHeights[i], 9.5);
    armGroup.add(shaftGroup);

    root.add(armGroup);
  }

  // 4. 346 m 光滑圆润主观景圆盘（Main Pod：平滑白色弧形雷达罩底碗 + 玻璃观景环 + 白色顶盖）
  const podY = 336;
  // 平滑弧形白色底部托碗与雷达罩（LatheGeometry 连续曲面，完全还原实景顺滑圆盘轮廓）
  const underBowlPts = [
    new THREE.Vector2(8.8, 0),
    new THREE.Vector2(10.8, 2.5),
    new THREE.Vector2(14.5, 6.2),
    new THREE.Vector2(19.2, 10.0),
    new THREE.Vector2(23.4, 13.0),
    new THREE.Vector2(24.6, 15.2),
  ];
  const underBowlGeo = new THREE.LatheGeometry(underBowlPts, 40);
  const underBowlMesh = new THREE.Mesh(underBowlGeo, podWhiteMat);
  underBowlMesh.position.y = podY;
  underBowlMesh.userData.skipLines = true;
  root.add(underBowlMesh);

  // 下观景层与 360° 旋转餐厅玻璃环
  const mainGlass1 = cyl(root, glassMat, 25.0, 24.4, 8.8, 0, podY + 15.0, 0, 40);
  mainGlass1.userData.keepUv = true;
  // 中腰平滑白色环带（EdgeWalk 室外空中漫步环道）
  cyl(root, podWhiteMat, 25.6, 25.4, 3.4, 0, podY + 23.8, 0, 40);
  // 上层玻璃观景带
  const mainGlass2 = cyl(root, glassMat, 23.2, 24.8, 5.8, 0, podY + 27.2, 0, 40);
  mainGlass2.userData.keepUv = true;
  // 圆盘顶部光滑弧面白色穹盖
  const topCapPts = [
    new THREE.Vector2(23.4, 0),
    new THREE.Vector2(22.4, 2.2),
    new THREE.Vector2(18.0, 5.4),
    new THREE.Vector2(11.6, 8.2),
    new THREE.Vector2(8.2, 9.2),
  ];
  const topCapGeo = new THREE.LatheGeometry(topCapPts, 40);
  const topCapMesh = new THREE.Mesh(topCapGeo, podWhiteMat);
  topCapMesh.position.y = podY + 33.0;
  topCapMesh.userData.skipLines = true;
  root.add(topCapMesh);

  // 5. 447 m 太空舱（SkyPod，光滑圆润造型）
  cyl(root, podWhiteMat, 9.4, 6.4, 4.8, 0, 441.2, 0, 28);
  const skyGlass = cyl(root, glassMat, 9.5, 9.5, 5.0, 0, 446.0, 0, 28);
  skyGlass.userData.keepUv = true;
  cyl(root, podWhiteMat, 4.6, 9.5, 4.8, 0, 451.0, 0, 28);

  // 6. 102 m 流线型银白广播电视发射钢天线（455.8 m -> 553.3 m，对照实景洁白银灰分段）
  const antennaSegs: Array<[number, number, number, number, THREE.Material]> = [
    [455.8, 28, 3.2, 4.4, antennaMat],
    [483.8, 24, 2.1, 3.2, antennaAccentMat],
    [507.8, 22, 1.35, 2.1, antennaMat],
    [529.8, 14, 0.75, 1.35, antennaAccentMat],
    [543.8, 9.5, 0.28, 0.75, antennaMat],
  ];
  for (const [y0, h, rt, rb, mat] of antennaSegs) {
    cyl(root, mat, rt, rb, h, 0, y0, 0, 16);
  }

  // 塔尖及天线中段航空障碍红灯
  const beaconMat = new THREE.MeshStandardMaterial({
    color: 0xff3b30,
    emissive: 0xff2d20,
    emissiveIntensity: 0.4,
    roughness: 0.2,
  });
  const beacon = new THREE.Mesh(new THREE.SphereGeometry(1.5, 10, 8), beaconMat);
  beacon.position.set(0, 554.0, 0);
  beacon.userData.skipLines = true;
  root.add(beacon);

  // 观景圆盘外缘动态 LED 环带（346m EdgeWalk 环道上下沿）
  const podRingLedMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    emissive: 0x38bdf8,
    emissiveIntensity: 0.0,
    roughness: 0.22,
    metalness: 0.2,
  });
  for (const ry of [podY + 14.8, podY + 25.5]) {
    const rMesh = new THREE.Mesh(new THREE.TorusGeometry(25.3, 0.45, 6, 48), podRingLedMat);
    rMesh.rotation.x = Math.PI / 2;
    rMesh.position.y = ry;
    rMesh.userData.skipLines = true;
    root.add(rMesh);
  }

  // CN 塔标志性夜间动态渐变灯效（青蓝 -> 幻紫 -> 翡翠 -> 珊瑚金缓慢流动）
  const cnPalette = [
    new THREE.Color(0x38bdf8),
    new THREE.Color(0xc084fc),
    new THREE.Color(0x2dd4bf),
    new THREE.Color(0xf43f5e),
  ];
  const cnColA = new THREE.Color();
  const cnColB = new THREE.Color();
  let cnAnimTime = 0;

  const updateCnLeds = () => {
    const sample = (t: number, out: THREE.Color) => {
      const c = ((t % cnPalette.length) + cnPalette.length) % cnPalette.length;
      const i0 = Math.floor(c);
      const i1 = (i0 + 1) % cnPalette.length;
      const f = c - i0;
      const smooth = f * f * (3 - 2 * f);
      return out.copy(cnPalette[i0]).lerp(cnPalette[i1], smooth);
    };
    const base = cnAnimTime / 5.0;
    sample(base, cnColA);
    sample(base + 0.65, cnColB);
    ledMat.emissive.copy(cnColA);
    ledWarmMat.emissive.copy(cnColB);
    podRingLedMat.emissive.copy(cnColB).lerp(cnColA, 0.35);
    const pulse = 0.88 + 0.12 * Math.sin(cnAnimTime * 1.4);
    ledMat.emissiveIntensity = 2.35 * pulse;
    ledWarmMat.emissiveIntensity = 2.15 * pulse;
    podRingLedMat.emissiveIntensity = 1.95 * pulse;
  };

  root.userData.setNightMode = (isNight: boolean) => {
    if (isNight) {
      updateCnLeds();
    } else {
      ledMat.emissiveIntensity = 0.0;
      ledWarmMat.emissiveIntensity = 0.0;
      podRingLedMat.emissiveIntensity = 0.0;
    }
    glassMat.map = isNight ? podWinNightTex : podWinDayTex;
    glassMat.color.setHex(isNight ? 0x162233 : 0xdbeeff);
    glassMat.emissive.setHex(isNight ? 0xffc66d : 0x000000);
    glassMat.emissiveIntensity = isNight ? 0.75 : 0.0;
    glassMat.needsUpdate = true;
    shaftGlassMat.emissiveIntensity = isNight ? 0.80 : 0.0;
    cabMat.emissiveIntensity = isNight ? 1.8 : 0.0;
    beaconMat.emissiveIntensity = isNight ? 3.2 : 0.4;
  };

  root.userData.updateAnimation = (dt: number, isNight: boolean) => {
    if (!isNight) return;
    cnAnimTime += dt;
    updateCnLeds();
  };

  return root;
}
